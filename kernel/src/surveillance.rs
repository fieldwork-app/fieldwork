//! UNUSUAL COUNTS, DETECTED: the computations behind Detect unusual counts, moved here from src/aberration.ts and
//! src/farrington.ts on 2026-12-02 so the kernel owns them, as it owns every other epidemiological computation. The
//! host keeps the settings check, the words and the table.
//!
//! - EARS C1, C2 and C3: Hutwagner L, Thompson W, Seeman GM, Treadwell T. J Urban Health 2003;80(2 Suppl 1):i89-96.
//! - CUSUM: Page ES. Biometrika 1954;41:100-115, counts standardized as (x - m)/sqrt(m) as R's surveillance does.
//! - EWMA: Roberts SW. Technometrics 1959;1:239-250, the limits widening from the start as in Montgomery.
//! - Farrington flexible: Noufaily A and others. Statistics in Medicine 2013;32(7):1206-1222, after Farrington CP and
//!   others, JRSS A 1996;159(3):547-563. Ported from R's surveillance 1.25.0 (farringtonFlexible, algo.farrington.*),
//!   a year exactly `periods_per_year` periods back, as surveillance does for a series without dates.
//! - Historical limits: Stroup DF and others. Statistics in Medicine 1989;8(3):323-329, as surveillance's algo.cdc.
//!
//! THE CALLER lays the counts out through `detect_ptr(0)` after `detect_prepare`, runs one method, and reads seven
//! numbers a period at `detect_ptr(1)`: expected, threshold, statistic, limit, signal (1 or 0), and for Farrington
//! φ and whether the trend was kept (1 or 0). NaN is "no value"; a period whose signal is NaN is not watched. Each run
//! returns the number of periods watched, or one of the ERR_ codes below.

use libm::{ceil, exp, fabs, lgamma, log, log1p, pow, sqrt};

const PAGE: usize = 65_536;
/// Numbers written per period.
pub const ROW: usize = 7;
/// The most columns a Farrington model has: intercept, trend and 9 seasonal blocks.
const P_MAX: usize = 12;
/// The most seasonal blocks, Noufaily's 10.
pub const MAX_SEASONAL_PERIODS: u32 = 10;
/// f64 slots a period takes: the count, its row, a block mark, ten working arrays and a design row.
const PER_PERIOD: usize = 1 + ROW + 1 + 10 + P_MAX;

pub const ERR_NOT_PREPARED: i32 = -1;
pub const ERR_COUNT: i32 = -2;
pub const ERR_TOO_SHORT: i32 = -3;
pub const ERR_MEAN_ZERO: i32 = -4;
pub const ERR_NO_SPREAD: i32 = -5;
pub const ERR_SETTINGS: i32 = -6;
pub const ERR_SEASONAL_BLOCKS: i32 = -7;

static mut BASE: usize = 0;
static mut CAPACITY: usize = 0;
static mut LENGTH: usize = 0;

#[cfg(test)]
pub static SURVEILLANCE_TEST_LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());

#[cfg(target_arch = "wasm32")]
fn grow(bytes: usize) -> bool {
    unsafe {
        if bytes <= CAPACITY {
            return true;
        }
        let Some(pages) = bytes.checked_add(PAGE - 1).map(|b| b / PAGE) else { return false };
        let old = core::arch::wasm32::memory_grow(0, pages);
        if old == usize::MAX {
            return false;
        }
        BASE = old * PAGE;
        CAPACITY = pages * PAGE;
        true
    }
}
#[cfg(not(target_arch = "wasm32"))]
fn grow(bytes: usize) -> bool {
    unsafe {
        if bytes <= CAPACITY {
            return true;
        }
        let _ = PAGE;
        extern crate std;
        let buffer = std::vec![0u64; bytes / 8 + 1].leak();
        BASE = buffer.as_mut_ptr() as usize;
        CAPACITY = bytes;
        true
    }
}

/// Room for a series of `periods` counts; 1, or 0 where there are none or memory could not be had.
#[unsafe(no_mangle)]
pub extern "C" fn detect_prepare(periods: u32) -> u32 {
    if !crate::fits((periods as u128 * PER_PERIOD as u128 + 1) * 8) {
        return 0;
    }
    let n = periods as usize;
    unsafe { LENGTH = 0 };
    if n == 0 || !grow((n * PER_PERIOD + 1) * 8) {
        return 0;
    }
    unsafe { LENGTH = n };
    1
}

/// Where the counts (0) or the rows (1) are, for the caller to fill or read.
#[unsafe(no_mangle)]
pub extern "C" fn detect_ptr(which: u32) -> usize {
    unsafe { BASE + if which == 0 { 0 } else { LENGTH * 8 } }
}

type Parts = (&'static [f64], &'static mut [f64], &'static mut [f64]);

/// The counts, the rows (cleared to NaN) and the scratch, once the counts are checked.
fn begin() -> Result<Parts, i32> {
    let n = unsafe { LENGTH };
    if n == 0 {
        return Err(ERR_NOT_PREPARED);
    }
    let base = unsafe { BASE } as *mut f64;
    let (series, rows, scratch) = unsafe {
        (
            core::slice::from_raw_parts(base, n),
            core::slice::from_raw_parts_mut(base.add(n), n * ROW),
            core::slice::from_raw_parts_mut(base.add(n + n * ROW), n * (PER_PERIOD - 1 - ROW) + 1),
        )
    };
    if series.iter().any(|x| !x.is_finite() || *x < 0.0) {
        return Err(ERR_COUNT);
    }
    rows.fill(f64::NAN);
    Ok((series, rows, scratch))
}

fn put(rows: &mut [f64], t: usize, values: [f64; ROW]) {
    rows[t * ROW..t * ROW + ROW].copy_from_slice(&values);
}

fn watched(rows: &[f64]) -> i32 {
    rows.chunks(ROW).filter(|r| !r[4].is_nan()).count() as i32
}

fn flag(b: bool) -> f64 {
    if b { 1.0 } else { 0.0 }
}

/// Math.max as JavaScript has it: NaN if either is, and +0 over -0 (a CUSUM threshold of -0 was found 2026-12-02).
fn js_max(a: f64, b: f64) -> f64 {
    if a.is_nan() || b.is_nan() {
        f64::NAN
    } else if a > b {
        a
    } else if b > a {
        b
    } else if a.is_sign_positive() {
        a
    } else {
        b
    }
}

fn mean(xs: &[f64]) -> f64 {
    xs.iter().fold(0.0, |a, b| a + b) / xs.len() as f64
}

/// The sample standard deviation, n - 1, as R's sd.
fn sd(xs: &[f64]) -> f64 {
    let m = mean(xs);
    sqrt(xs.iter().fold(0.0, |t, x| t + (x - m) * (x - m)) / (xs.len() as f64 - 1.0))
}

// ── EARS ────────────────────────────────────────────────────────────────────────────────────────────────────────────

/// EARS C1 (variant 1), C2 (2) or C3 (3). C1's baseline is the `baseline` periods before; C2's and C3's those ending 3
/// periods before. C3 adds, over the period and the 2 before, how far each C2 statistic exceeds 1.
#[unsafe(no_mangle)]
pub extern "C" fn detect_ears(variant: u32, baseline: u32, alpha: f64, min_sigma: f64) -> i32 {
    let (series, rows, _) = match begin() {
        Ok(p) => p,
        Err(e) => return e,
    };
    if !(1..=3).contains(&variant) || baseline < 3 || !(alpha > 0.0 && alpha < 0.5) || !(min_sigma >= 0.0) {
        return ERR_SETTINGS;
    }
    let z = normal_quantile(1.0 - alpha);
    let lag: i64 = if variant == 1 { 1 } else { 3 };
    let b = baseline as i64;
    // The mean, the standard deviation (no less than `min_sigma`) and the standardized count; NaN for none.
    let c2 = |t: i64| -> Option<(f64, f64, f64)> {
        let start = t - lag - b + 1;
        if start < 0 {
            return None;
        }
        let window = &series[start as usize..=(t - lag) as usize];
        let m = mean(window);
        let sig = js_max(sd(window), min_sigma);
        Some((m, sig, if sig > 0.0 { (series[t as usize] - m) / sig } else { f64::NAN }))
    };
    for (t, &x) in series.iter().enumerate() {
        let t = t as i64;
        let Some((m, sig, stat)) = c2(t) else { continue };
        if variant != 3 {
            let threshold = m + z * sig;
            put(rows, t as usize, [m, threshold, stat, z, flag(if sig > 0.0 { x > threshold } else { x > m }), f64::NAN, f64::NAN]);
            continue;
        }
        let before = [c2(t - 2), c2(t - 1)];
        if before.iter().any(|p| p.map_or(true, |(_, _, s)| s.is_nan())) || stat.is_nan() {
            put(rows, t as usize, [m, f64::NAN, f64::NAN, f64::NAN, f64::NAN, f64::NAN, f64::NAN]);
            continue;
        }
        let carried = before.iter().fold(0.0, |a, p| a + js_max(0.0, p.unwrap().2 - 1.0));
        let c3 = carried + js_max(0.0, stat - 1.0);
        // Past z already from the two before, any count signals: the threshold is 0.
        let threshold = if carried > z { 0.0 } else { js_max(0.0, m + sig * (1.0 + z - carried)) };
        put(rows, t as usize, [m, threshold, c3, z, flag(c3 > z), f64::NAN, f64::NAN]);
    }
    watched(rows)
}

// ── CUSUM AND EWMA ──────────────────────────────────────────────────────────────────────────────────────────────────

/// CUSUM over the periods after the first `baseline_periods`, whose mean is the expected level: S = max(0, S + (x - m)/√m
/// - k), signalling at h, from 0 again after a signal where `reset` is 1.
#[unsafe(no_mangle)]
pub extern "C" fn detect_cusum(baseline_periods: u32, k: f64, h: f64, reset: u32) -> i32 {
    let (series, rows, _) = match begin() {
        Ok(p) => p,
        Err(e) => return e,
    };
    let bp = baseline_periods as usize;
    if bp < 2 || !(k >= 0.0) || !(h > 0.0) {
        return ERR_SETTINGS;
    }
    if series.len() <= bp {
        return ERR_TOO_SHORT;
    }
    let m = mean(&series[..bp]);
    if !(m > 0.0) {
        return ERR_MEAN_ZERO;
    }
    let mut s = 0.0;
    for (t, &x) in series.iter().enumerate() {
        if t < bp {
            put(rows, t, [m, f64::NAN, f64::NAN, f64::NAN, f64::NAN, f64::NAN, f64::NAN]);
            continue;
        }
        let previous = s;
        s = js_max(0.0, s + (x - m) / sqrt(m) - k);
        let signal = s >= h;
        let threshold = js_max(0.0, ceil(sqrt(m) * (h + k - previous) + m));
        put(rows, t, [m, threshold, s, h, flag(signal), f64::NAN, f64::NAN]);
        if signal && reset != 0 {
            s = 0.0;
        }
    }
    watched(rows)
}

/// EWMA: a level smoothed with weight `lambda` on the newest period, against the mean and standard deviation of the
/// first `baseline_periods`, signalling past `l` standard deviations, the limit widening from the start.
#[unsafe(no_mangle)]
pub extern "C" fn detect_ewma(baseline_periods: u32, lambda: f64, l: f64) -> i32 {
    let (series, rows, _) = match begin() {
        Ok(p) => p,
        Err(e) => return e,
    };
    let bp = baseline_periods as usize;
    if bp < 2 || !(lambda > 0.0 && lambda <= 1.0) || !(l > 0.0) {
        return ERR_SETTINGS;
    }
    if series.len() <= bp {
        return ERR_TOO_SHORT;
    }
    let m = mean(&series[..bp]);
    let sigma = sd(&series[..bp]);
    if !(sigma > 0.0) {
        return ERR_NO_SPREAD;
    }
    let mut level = m;
    for (t, &x) in series.iter().enumerate() {
        if t < bp {
            put(rows, t, [m, f64::NAN, f64::NAN, f64::NAN, f64::NAN, f64::NAN, f64::NAN]);
            continue;
        }
        let i = (t - bp + 1) as f64;
        level = lambda * x + (1.0 - lambda) * level;
        let limit = m + l * sigma * sqrt(lambda / (2.0 - lambda) * (1.0 - pow(1.0 - lambda, 2.0 * i)));
        put(rows, t, [m, limit, level, limit, flag(level > limit), f64::NAN, f64::NAN]);
    }
    watched(rows)
}

// ── HISTORICAL LIMITS ───────────────────────────────────────────────────────────────────────────────────────────────

/// The CDC's historical limits, as surveillance's algo.cdc: the last four weeks' count against the four-week counts
/// around the same weeks in each of the past `years` years, `m` blocks either side; the upper limit mean + z(1 - α/2)
/// sd √(1 + 1/blocks). Weekly only, as the method is defined.
#[unsafe(no_mangle)]
pub extern "C" fn detect_historical(periods_per_year: u32, years: u32, m: u32, alpha: f64) -> i32 {
    let (series, rows, scratch) = match begin() {
        Ok(p) => p,
        Err(e) => return e,
    };
    // With m up to 5 a year's twelve-week span cannot reach the next year's, so the weeks come in order unsorted.
    if periods_per_year != 52 || years < 1 || !(1..=5).contains(&m) || !(alpha > 0.0 && alpha < 0.5) {
        return ERR_SETTINGS;
    }
    let (f, b, m) = (52i64, years as i64, m as i64);
    let z = normal_quantile(1.0 - alpha / 2.0);
    let count_blocks = (b * (2 * m + 1)) as usize;
    if count_blocks > scratch.len() {
        return ERR_SETTINGS;
    }
    for i in 0..series.len() {
        let t = i as i64 + 1;
        if t - b * f - m * 4 - 3 < 1 || t < 4 {
            continue;
        }
        let blocks = &mut scratch[..count_blocks];
        let mut at = 0;
        for j in -b..=-1 {
            for block in 0..(2 * m + 1) {
                let first = t + j * f - m * 4 - 3 + block * 4;
                blocks[at] = (0..4).fold(0.0, |a, o| a + series[(first + o - 1) as usize]);
                at += 1;
            }
        }
        let mean_blocks = mean(blocks);
        let sd_blocks = sd(blocks);
        let upper = mean_blocks + z * sd_blocks * sqrt(1.0 + 1.0 / count_blocks as f64);
        let count = series[i - 3..=i].iter().fold(0.0, |a, b| a + b);
        put(rows, i, [mean_blocks, upper, count, upper, flag(count > upper), f64::NAN, f64::NAN]);
    }
    watched(rows)
}

// ── FARRINGTON FLEXIBLE ─────────────────────────────────────────────────────────────────────────────────────────────

struct Settings {
    f: i64,
    b: i64,
    w: i64,
    seasonal_periods: i64,
    recent_left_out: i64,
    reweight_above: f64,
    trend_p: f64,
}

/// The working arrays, carved from the scratch: one entry per reference week.
struct Work<'a> {
    block_of: &'a mut [f64],
    index: &'a mut [f64],
    block: &'a mut [f64],
    y: &'a mut [f64],
    prior: &'a mut [f64],
    mu: &'a mut [f64],
    eta: &'a mut [f64],
    w: &'a mut [f64],
    z: &'a mut [f64],
    hat: &'a mut [f64],
    omega: &'a mut [f64],
    x: &'a mut [f64],
}

fn carve(scratch: &mut [f64], n: usize) -> Work<'_> {
    let (block_of, rest) = scratch.split_at_mut(n + 1);
    let (index, rest) = rest.split_at_mut(n);
    let (block, rest) = rest.split_at_mut(n);
    let (y, rest) = rest.split_at_mut(n);
    let (prior, rest) = rest.split_at_mut(n);
    let (mu, rest) = rest.split_at_mut(n);
    let (eta, rest) = rest.split_at_mut(n);
    let (w, rest) = rest.split_at_mut(n);
    let (z, rest) = rest.split_at_mut(n);
    let (hat, rest) = rest.split_at_mut(n);
    let (omega, rest) = rest.split_at_mut(n);
    let (x, _) = rest.split_at_mut(n * P_MAX);
    Work { block_of, index, block, y, prior, mu, eta, w, z, hat, omega, x }
}

/// A fitted model's figures: β, the unscaled covariance, the dispersion and residual degrees of freedom.
struct Fit {
    beta: [f64; P_MAX],
    unscaled: [f64; P_MAX * P_MAX],
    dispersion: f64,
    df: f64,
}

/// A small symmetric positive-definite inverse, by Gauss-Jordan with partial pivoting; None where it is singular.
fn invert(a: &[f64; P_MAX * P_MAX], p: usize, out: &mut [f64; P_MAX * P_MAX]) -> Option<()> {
    let width = 2 * p;
    let mut m = [0.0f64; P_MAX * 2 * P_MAX];
    for r in 0..p {
        for c in 0..p {
            m[r * width + c] = a[r * P_MAX + c];
        }
        m[r * width + p + r] = 1.0;
    }
    for c in 0..p {
        let mut pivot = c;
        for r in c + 1..p {
            if fabs(m[r * width + c]) > fabs(m[pivot * width + c]) {
                pivot = r;
            }
        }
        if pivot != c {
            for j in 0..width {
                m.swap(c * width + j, pivot * width + j);
            }
        }
        let piv = m[c * width + c];
        if fabs(piv) < 1e-300 {
            return None;
        }
        for j in 0..width {
            m[c * width + j] /= piv;
        }
        for r in 0..p {
            if r != c {
                let factor = m[r * width + c];
                if factor != 0.0 {
                    for j in 0..width {
                        m[r * width + j] -= factor * m[c * width + j];
                    }
                }
            }
        }
    }
    for r in 0..p {
        for c in 0..p {
            out[r * P_MAX + c] = m[r * width + p + c];
        }
    }
    Some(())
}

/// A quasi-Poisson GLM with a log link, as R's glm.fit computes it: start at y + 0.1, iterate IRLS until the deviance
/// changes by under 1e-8 relative, at most 25 times. The working weights and the unscaled covariance are those of the
/// last iteration, as R keeps them; the dispersion is summary.glm's, Σ w (y - μ)²/μ over the residual degrees of
/// freedom, with those weights. Some(converged), or None where the information is singular.
fn quasi_poisson(work: &mut Work, rows: usize, p: usize, fit: &mut Fit) -> Option<bool> {
    let (y, prior) = (&work.y[..rows], &work.prior[..rows]);
    for i in 0..rows {
        work.mu[i] = y[i] + 0.1;
        work.eta[i] = log(work.mu[i]);
    }
    let deviance = |mu: &[f64]| -> f64 {
        2.0 * (0..rows).fold(0.0, |t, i| {
            t + prior[i] * ((if y[i] > 0.0 { y[i] * log(y[i] / mu[i]) } else { 0.0 }) - (y[i] - mu[i]))
        })
    };
    let mut dev = f64::INFINITY;
    let mut converged = false;
    for _ in 0..25 {
        let mut a = [0.0f64; P_MAX * P_MAX];
        let mut bv = [0.0f64; P_MAX];
        for i in 0..rows {
            work.z[i] = work.eta[i] + (y[i] - work.mu[i]) / work.mu[i];
            work.w[i] = prior[i] * work.mu[i];
            let row = &work.x[i * P_MAX..i * P_MAX + p];
            for r in 0..p {
                bv[r] += work.w[i] * row[r] * work.z[i];
                for c in 0..p {
                    a[r * P_MAX + c] += work.w[i] * row[r] * row[c];
                }
            }
        }
        invert(&a, p, &mut fit.unscaled)?;
        for r in 0..p {
            fit.beta[r] = (0..p).fold(0.0, |t, j| t + fit.unscaled[r * P_MAX + j] * bv[j]);
        }
        for i in 0..rows {
            let row = &work.x[i * P_MAX..i * P_MAX + p];
            work.eta[i] = (0..p).fold(0.0, |t, j| t + row[j] * fit.beta[j]);
            work.mu[i] = exp(work.eta[i]);
        }
        let d = deviance(&work.mu[..rows]);
        if fabs(d - dev) / (fabs(d) + 0.1) < 1e-8 {
            converged = true;
            break;
        }
        dev = d;
    }
    fit.df = (rows - p) as f64;
    fit.dispersion = (0..rows).fold(0.0, |t, i| {
        let r = (y[i] - work.mu[i]) / work.mu[i];
        t + work.w[i] * r * r
    }) / fit.df;
    for i in 0..rows {
        let row = &work.x[i * P_MAX..i * P_MAX + p];
        let quad = (0..p).fold(0.0, |t, a| t + row[a] * (0..p).fold(0.0, |s, b| s + fit.unscaled[a * P_MAX + b] * row[b]));
        work.hat[i] = work.w[i] * quad;
    }
    Some(converged)
}

/// The design row of a week: intercept, the week where there is a trend, and an indicator for each seasonal block
/// but the first.
fn design(index: f64, block: f64, trend: bool, levels: &[f64], out: &mut [f64]) -> usize {
    let mut p = 0;
    out[p] = 1.0;
    p += 1;
    if trend {
        out[p] = index;
        p += 1;
    }
    for &level in levels.iter().skip(1) {
        out[p] = if block == level { 1.0 } else { 0.0 };
        p += 1;
    }
    p
}

/// The weeks period k's model reads, and their seasonal blocks, as surveillance's blocks() and
/// algo.farrington.data.glm for a series without dates (indices from 1). Their count, or an error.
fn reference_data(k: i64, s: &Settings, series: &[f64], work: &mut Work) -> Result<usize, i32> {
    let n = series.len() as i64;
    let (f, b, w, p) = (s.f, s.b, s.w, s.seasonal_periods);
    work.block_of.fill(f64::NAN);
    if k - b * f - w < 1 {
        return Err(ERR_TOO_SHORT);
    }
    for i in k - w..=k {
        work.block_of[i as usize] = p as f64;
    }
    for i in 1..=b {
        let reference = k - i * f;
        for x in reference - w..=reference + w {
            work.block_of[x as usize] = p as f64;
        }
        if p != 1 {
            let period = (k - (i - 1) * f) - 2 * w - 1 - reference;
            if period < p - (2 * w + 1) {
                return Err(ERR_SEASONAL_BLOCKS);
            }
            let (len, rest) = (period / (p - 1), period % (p - 1));
            let mut cumulative = 0;
            for j in 1..=p - 1 {
                let length = len + if j - 1 < rest { 1 } else { 0 };
                for x in reference + w + 1 + cumulative..=reference + w + cumulative + length {
                    work.block_of[x as usize] = j as f64;
                }
                cumulative += length;
            }
        }
    }
    for i in (k - s.recent_left_out).max(1)..=k {
        work.block_of[i as usize] = f64::NAN;
    }
    let mut rows = 0;
    for i in 1..=n {
        let block = work.block_of[i as usize];
        if !block.is_nan() {
            work.index[rows] = i as f64;
            work.block[rows] = block;
            work.y[rows] = series[(i - 1) as usize];
            rows += 1;
        }
    }
    Ok(rows)
}

/// One fit of period k's model, then refitted with outlying weeks weighed down. The fit and φ, or None.
fn fit_once(trend: bool, rows: usize, levels: &[f64], s: &Settings, work: &mut Work, fit: &mut Fit) -> Option<f64> {
    let mut p = 0;
    for i in 0..rows {
        p = design(work.index[i], work.block[i], trend, levels, &mut work.x[i * P_MAX..(i + 1) * P_MAX]);
        work.prior[i] = 1.0;
    }
    if !quasi_poisson(work, rows, p, fit)? {
        return None;
    }
    let mut phi = js_max(fit.dispersion, 1.0);
    if s.reweight_above != f64::INFINITY {
        let mut inverse_squares = 0.0;
        for i in 0..rows {
            let (y, mu) = (work.y[i], work.mu[i]);
            let a = 1.5 * (pow(y, 2.0 / 3.0) * pow(mu, -1.0 / 6.0) - pow(mu, 0.5)) / sqrt(phi * (1.0 - work.hat[i]));
            work.omega[i] = a;
            inverse_squares += if a > s.reweight_above { pow(a, -2.0) } else { 1.0 };
        }
        let gamma = rows as f64 / inverse_squares;
        for i in 0..rows {
            let a = work.omega[i];
            work.omega[i] = if a > s.reweight_above { gamma * pow(a, -2.0) } else { gamma };
            work.prior[i] = work.omega[i];
        }
        quasi_poisson(work, rows, p, fit)?;
        phi = js_max(fit.dispersion, 1.0);
        // AS SURVEILLANCE DOES IT, a quirk kept so the two agree (found 2026-12-02): after reweighting, its fitted model's
        // working weights are replaced by ω, so summary.glm and predict.glm, which the trend test and the prediction's
        // standard error use, take the dispersion as Σ ω (y - μ)²/μ² over the residual degrees of freedom. φ, for the
        // limit, is the fitted one.
        fit.dispersion = (0..rows).fold(0.0, |t, i| {
            let r = (work.y[i] - work.mu[i]) / work.mu[i];
            t + work.omega[i] * r * r
        }) / fit.df;
    }
    Some(phi)
}

/// The prediction at period k on the link scale and its standard error.
fn predict(k: i64, trend: bool, levels: &[f64], s: &Settings, fit: &Fit) -> (f64, f64) {
    let mut x0 = [0.0f64; P_MAX];
    let p = design(k as f64, s.seasonal_periods as f64, trend, levels, &mut x0);
    let eta = (0..p).fold(0.0, |t, j| t + x0[j] * fit.beta[j]);
    let quad = (0..p).fold(0.0, |t, a| t + x0[a] * (0..p).fold(0.0, |u, b| u + fit.unscaled[a * P_MAX + b] * x0[b]));
    (eta, sqrt(fit.dispersion * quad))
}

/// Period k's model, fitted, reweighted, the trend kept or dropped: the prediction (link scale), its standard error,
/// φ and whether the trend was kept. None where no model could be fitted.
fn model_at(k: i64, s: &Settings, series: &[f64], work: &mut Work) -> Result<Option<(f64, f64, f64, bool)>, i32> {
    let rows = reference_data(k, s, series, work)?;
    let mut present = [false; MAX_SEASONAL_PERIODS as usize + 1];
    for i in 0..rows {
        present[work.block[i] as usize] = true;
    }
    let mut levels = [0.0f64; MAX_SEASONAL_PERIODS as usize];
    let mut count = 0;
    if s.seasonal_periods != 1 {
        for (level, &here) in present.iter().enumerate() {
            if here {
                levels[count] = level as f64;
                count += 1;
            }
        }
    }
    let levels = &levels[..count];
    let mut fit = Fit { beta: [0.0; P_MAX], unscaled: [0.0; P_MAX * P_MAX], dispersion: f64::NAN, df: 0.0 };
    let mut trend = true;
    let mut phi = match fit_once(true, rows, levels, s, work, &mut fit) {
        Some(phi) => phi,
        None => {
            trend = false;
            match fit_once(false, rows, levels, s, work, &mut fit) {
                Some(phi) => phi,
                None => return Ok(None),
            }
        }
    };
    if trend {
        let (eta, _) = predict(k, true, levels, s, &fit);
        let coefficient = fit.beta[1];
        let se = sqrt(fit.dispersion * fit.unscaled[P_MAX + 1]);
        let significant = t_two_sided(coefficient / se, fit.df) < s.trend_p;
        let most = work.y[..rows].iter().fold(f64::NEG_INFINITY, |a, &b| js_max(a, b));
        let no_extrapolation = exp(eta) <= most;
        if !(s.b >= 3 && significant && no_extrapolation) {
            trend = false;
            phi = match fit_once(false, rows, levels, s, work, &mut fit) {
                Some(phi) => phi,
                None => return Ok(None),
            };
        }
    }
    let (eta, se) = predict(k, trend, levels, s, &fit);
    Ok(Some((eta, se, phi, trend)))
}

/// Farrington flexible over the series. Its defaults: `seasonal_periods` 1, `recent_left_out` the window, the limit on
/// the 2/3 power scale (`nb_plugin` 0). Noufaily's settings: 10, 26 and the negative binomial quantile (1). No signal
/// unless `fewest_cases` were counted in the last `fewest_periods`; outlying weeks above `reweight_above` (an Anscombe
/// residual; infinite for none) weighed down; a trend kept where its p is under `trend_p` and it does not extrapolate.
#[unsafe(no_mangle)]
pub extern "C" fn detect_farrington(
    periods_per_year: u32,
    years: u32,
    window: u32,
    alpha: f64,
    seasonal_periods: u32,
    recent_left_out: u32,
    nb_plugin: u32,
    fewest_cases: f64,
    fewest_periods: u32,
    reweight_above: f64,
    trend_p: f64,
) -> i32 {
    let (series, rows, scratch) = match begin() {
        Ok(p) => p,
        Err(e) => return e,
    };
    if periods_per_year < 2
        || years < 1
        || 2 * window + 1 >= periods_per_year
        || !(alpha > 0.0 && alpha < 0.5)
        || !(1..=MAX_SEASONAL_PERIODS).contains(&seasonal_periods)
        || fewest_periods < 1
        || !(reweight_above > 0.0)
        || !(trend_p > 0.0 && trend_p <= 1.0)
    {
        return ERR_SETTINGS;
    }
    let s = Settings {
        f: periods_per_year as i64,
        b: years as i64,
        w: window as i64,
        seasonal_periods: seasonal_periods as i64,
        recent_left_out: recent_left_out as i64,
        reweight_above,
        trend_p,
    };
    let n = series.len();
    let mut work = carve(scratch, n);
    let z = normal_quantile(1.0 - alpha);
    let first = (s.f * s.b + s.w + 1) as usize;
    for i in 0..n {
        let k = i + 1;
        if k < first {
            continue;
        }
        let (fit, se, phi, trend) = match model_at(k as i64, &s, series, &mut work) {
            Err(e) => return e,
            Ok(None) => continue,
            Ok(Some(m)) => m,
        };
        let y = series[i];
        let (expected, upper, score) = if nb_plugin == 0 {
            let mu0 = exp(fit);
            let se = mu0 * se;
            let tau = phi + se * se / mu0;
            let spread = sqrt(4.0 / 9.0 * pow(mu0, 1.0 / 3.0) * tau);
            let upper = pow(pow(mu0, 2.0 / 3.0) + z * spread, 1.5);
            (mu0, upper, (y - mu0) / (upper - mu0))
        } else {
            let mu0 = exp(fit);
            let upper = if phi > 1.0 {
                negative_binomial_quantile(1.0 - alpha, mu0 / (phi - 1.0), 1.0 / phi)
            } else {
                poisson_quantile(1.0 - alpha, mu0)
            };
            // As surveillance computes it: the score's centre is the prediction on its own, link, scale.
            (mu0, upper, (y - fit) / (upper - fit))
        };
        let from = (i + 1).saturating_sub(fewest_periods as usize);
        let recent = series[from..=i].iter().fold(0.0, |a, b| a + b);
        let enough = recent >= fewest_cases;
        put(
            rows,
            i,
            [
                if enough { expected } else { f64::NAN },
                if enough { upper } else { f64::NAN },
                score,
                1.0,
                flag(enough && score > 1.0 && y != 0.0),
                phi,
                flag(trend),
            ],
        );
    }
    watched(rows)
}

// ── DISTRIBUTIONS, each checked against R in the tests below ────────────────────────────────────────────────────────

/// The standard normal quantile, by Wichura's AS 241 (PPND16), to about 1e-16, as R's qnorm.
pub fn normal_quantile(p: f64) -> f64 {
    let q = p - 0.5;
    if fabs(q) <= 0.425 {
        let r = 0.180625 - q * q;
        return q
            * (((((((2509.0809287301226727 * r + 33430.575583588128105) * r + 67265.770927008700853) * r
                + 45921.953931549871457)
                * r
                + 13731.693765509461125)
                * r
                + 1971.5909503065514427)
                * r
                + 133.14166789178437745)
                * r
                + 3.387132872796366608)
            / (((((((5226.495278852545925 * r + 28729.085735721942674) * r + 39307.89580009271061) * r
                + 21213.794301586595867)
                * r
                + 5394.1960214247511077)
                * r
                + 687.1870074920579083)
                * r
                + 42.313330701600911252)
                * r
                + 1.0);
    }
    let mut r = if q < 0.0 { p } else { 1.0 - p };
    r = sqrt(-log(r));
    let x = if r <= 5.0 {
        r -= 1.6;
        (((((((7.7454501427834140764e-4 * r + 0.0227238449892691845833) * r + 0.24178072517745061177) * r
            + 1.27045825245236838258)
            * r
            + 3.64784832476320460504)
            * r
            + 5.7694972214606914055)
            * r
            + 4.6303378461565452959)
            * r
            + 1.42343711074968357734)
            / (((((((1.05075007164441684324e-9 * r + 5.475938084995344946e-4) * r + 0.0151986665636164571966) * r
                + 0.14810397642748007459)
                * r
                + 0.68976733498510000455)
                * r
                + 1.6763848301838038494)
                * r
                + 2.05319162663775882187)
                * r
                + 1.0)
    } else {
        r -= 5.0;
        (((((((2.01033439929228813265e-7 * r + 2.71155556874348757815e-5) * r + 0.0012426609473880784386) * r
            + 0.026532189526576123093)
            * r
            + 0.29656057182850489123)
            * r
            + 1.7848265399172913358)
            * r
            + 5.4637849111641143699)
            * r
            + 6.6579046435011037772)
            / (((((((2.04426310338993978564e-15 * r + 1.4215117583164458887e-7) * r + 1.8463183175100546818e-5) * r
                + 7.868691311456132591e-4)
                * r
                + 0.0148753612908506148525)
                * r
                + 0.13692988092273580531)
                * r
                + 0.59983220655588793769)
                * r
                + 1.0)
    };
    if q < 0.0 { -x } else { x }
}

/// The regularized incomplete beta I_x(a, b), by Lentz's continued fraction (Numerical Recipes 6.4).
fn incomplete_beta(x: f64, a: f64, b: f64) -> f64 {
    if x <= 0.0 {
        return 0.0;
    }
    if x >= 1.0 {
        return 1.0;
    }
    let front = exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * log(x) + b * log(1.0 - x));
    let fraction = |x: f64, a: f64, b: f64| -> f64 {
        let tiny = 1e-300;
        let clamp = |v: f64| if fabs(v) < tiny { tiny } else { v };
        let mut c = 1.0;
        let mut d = 1.0 / clamp(1.0 - (a + b) * x / (a + 1.0));
        let mut h = d;
        for m in 1..=500 {
            let m = m as f64;
            let m2 = 2.0 * m;
            let num = m * (b - m) * x / ((a + m2 - 1.0) * (a + m2));
            d = 1.0 / clamp(1.0 + num * d);
            c = clamp(1.0 + num / c);
            h *= d * c;
            let num = -(a + m) * (a + b + m) * x / ((a + m2) * (a + m2 + 1.0));
            d = 1.0 / clamp(1.0 + num * d);
            c = clamp(1.0 + num / c);
            let del = d * c;
            h *= del;
            if fabs(del - 1.0) < 1e-15 {
                break;
            }
        }
        h
    };
    if x < (a + 1.0) / (a + b + 2.0) { front * fraction(x, a, b) / a } else { 1.0 - front * fraction(1.0 - x, b, a) / b }
}

/// Two-sided p of a t statistic on df degrees of freedom, as 2 * pt(-|t|, df).
pub fn t_two_sided(t: f64, df: f64) -> f64 {
    if !(df > 0.0) || !t.is_finite() {
        return f64::NAN;
    }
    incomplete_beta(df / (df + t * t), df / 2.0, 0.5)
}

/// The smallest count whose cumulative probability reaches p, with R's fuzz (1 - 64ε).
fn quantile_from_pmf(p: f64, log_pmf: impl Fn(f64) -> f64) -> f64 {
    let target = p * (1.0 - 64.0 * f64::EPSILON);
    let mut total = 0.0;
    for k in 0..10_000_000u32 {
        total += exp(log_pmf(k as f64));
        if total >= target {
            return k as f64;
        }
    }
    f64::INFINITY
}

/// qnbinom(p, size, prob).
pub fn negative_binomial_quantile(p: f64, size: f64, prob: f64) -> f64 {
    quantile_from_pmf(p, |k| lgamma(k + size) - lgamma(size) - lgamma(k + 1.0) + size * log(prob) + k * log1p(-prob))
}

/// qpois(p, lambda).
pub fn poisson_quantile(p: f64, lambda: f64) -> f64 {
    quantile_from_pmf(p, |k| k * log(lambda) - lambda - lgamma(k + 1.0))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn close(a: f64, b: f64, rel: f64) -> bool {
        fabs(a - b) <= rel * fabs(b).max(1e-12)
    }

    fn load(series: &[f64]) {
        assert_eq!(detect_prepare(series.len() as u32), 1);
        unsafe { core::slice::from_raw_parts_mut(detect_ptr(0) as *mut f64, series.len()) }.copy_from_slice(series);
    }
    fn rows(n: usize) -> &'static [f64] {
        unsafe { core::slice::from_raw_parts(detect_ptr(1) as *const f64, n * ROW) }
    }

    #[test]
    fn the_distributions_agree_with_r() {
        // Each value printed by R 4, 2026-12-02.
        assert!(close(normal_quantile(0.95), 1.6448536269514715, 1e-15));
        assert!(close(normal_quantile(0.9875), 2.2414027276049464, 1e-14));
        assert!(close(normal_quantile(0.999), 3.090232306167813, 1e-14));
        assert!(close(normal_quantile(0.975), 1.959963984540054, 1e-14));
        assert!(close(lgamma(10.5), 13.940625219403763, 1e-14));
        assert!(close(t_two_sided(-2.1, 30.0), 0.044242471262323529, 1e-10));
        assert_eq!(negative_binomial_quantile(0.95, 4.2, 0.3), 21.0);
        assert_eq!(poisson_quantile(0.95, 10.0), 15.0);
    }

    #[test]
    fn the_larger_of_zero_and_minus_zero_is_zero() {
        assert!(js_max(0.0, -0.0).is_sign_positive());
        assert!(js_max(-0.0, 0.0).is_sign_positive());
        assert!(js_max(f64::NAN, 1.0).is_nan());
    }

    #[test]
    fn a_count_below_zero_or_a_series_too_short_is_refused() {
        let _guard = SURVEILLANCE_TEST_LOCK.lock().unwrap();
        load(&[1.0, -1.0, 2.0]);
        assert_eq!(detect_ears(1, 7, 0.001, 0.0), ERR_COUNT);
        load(&[1.0, 2.0, 3.0]);
        assert_eq!(detect_cusum(7, 1.04, 2.26, 0), ERR_TOO_SHORT);
        load(&[0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0]);
        assert_eq!(detect_cusum(7, 1.04, 2.26, 0), ERR_MEAN_ZERO);
        assert_eq!(detect_ewma(7, 0.3, 3.0), ERR_NO_SPREAD);
        assert_eq!(detect_historical(12, 5, 1, 0.025), ERR_SETTINGS);
    }

    #[test]
    fn ears_c1_watches_from_its_eighth_period_and_signals_a_jump() {
        let _guard = SURVEILLANCE_TEST_LOCK.lock().unwrap();
        let series = [3.0, 4.0, 5.0, 4.0, 3.0, 4.0, 5.0, 4.0, 30.0];
        load(&series);
        assert_eq!(detect_ears(1, 7, 0.001, 0.0), 2);
        let r = rows(series.len());
        assert!(r[6 * ROW + 4].is_nan());
        assert_eq!(r[7 * ROW + 4], 0.0);
        assert_eq!(r[8 * ROW + 4], 1.0);
    }

    #[test]
    fn farrington_watches_only_after_enough_years() {
        let _guard = SURVEILLANCE_TEST_LOCK.lock().unwrap();
        let series: std::vec::Vec<f64> = (0..52 * 6 + 1).map(|t| (12 + (t * 7919) % 5) as f64).collect();
        load(&series);
        let watched = detect_farrington(52, 5, 3, 0.05, 1, 3, 0, 5.0, 4, 2.58, 0.05);
        assert_eq!(watched as usize, series.len() - (52 * 5 + 3));
        assert!(rows(series.len())[(52 * 5 + 2) * ROW + 4].is_nan());
        load(&series);
        assert!(detect_farrington(52, 5, 3, 0.05, 10, 26, 1, 5.0, 4, 2.58, 0.05) > 0);
    }
}
