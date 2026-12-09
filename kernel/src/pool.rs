//! POOLING PROPORTIONS ACROSS STUDIES (experiment 245, admitted 2026-12-08; the practitioner: "start with logit then
//! binomial-normal"). Each study's events and total, on the logit scale, weighted by the inverse of its variance plus the
//! variance between studies. The between-study variance by Paule-Mandel or DerSimonian-Laird, the interval by
//! the modified Hartung-Knapp (its scale floored at 1) or the normal, the prediction interval by Higgins, Thompson and Spiegelhalter's t on k - 2.
//!
//! WHY THESE. Veroniki and colleagues (Res Synth Methods 2016;7:55-79, PMC4950030) recommend Paule-Mandel for
//! dichotomous data; DerSimonian-Laird stays an option because published reviews used it. IntHout, Ioannidis and Borm
//! (BMC Med Res Methodol 2014;14:25, PMC4015721) found Hartung-Knapp's error rates more adequate, above all with few
//! studies. The double arcsine is not offered (Schwarzer and colleagues, Res Synth Methods 2019;10:476-483, PMC6767151).
//!
//! A STUDY WITH NO EVENTS, OR ALL, has no logit: 0.5 is added to its events and to its non-events, and it is marked.
//! Lin and Chu (Epidemiology 2020;31:713-717, PMC7398826) are the reason for the second model.
//!
//! THE BINOMIAL-NORMAL MODEL (estimator 2, 2026-12-09): each study's events binomial on its own logit, the logits normal
//! about the pooled one, fitted by maximum likelihood. No correction at zero. Each study's integral over its random
//! effect is by Gauss-Hermite quadrature centred on that study's mode and scaled by its curvature (adaptive, as lme4's
//! `nAGQ`); the pooled logit by Newton at each tau, tau by golden section on that profile. The standard error is from the
//! full Hessian in the pooled logit and tau², as metafor gives; at tau² = 0 it is the pooled logit's alone. I² is tau²
//! over tau² and the typical within-study variance of the logits; the heterogeneity test is the likelihood ratio of
//! each study its own proportion against one for all, on k - 1. The interval and the prediction interval are on the
//! normal, or on t with k - 1 degrees of freedom, as metafor's `test = "t"`. Checked against metafor 4.8.0's `rma.glmm`
//! (measure PLO, method ML, lme4 2.0.1).
//!
//! The values in the tests are statsmodels 0.15.0's `combine_effects` on the same studies (the lab's reference, check
//! 62): Paule-Mandel as `iterated`, DerSimonian-Laird as `chi2`, Hartung-Knapp as its `random effect wls` row with
//! `use_t`, where its scale `scale_hksj_re` is 1 or more; statsmodels does not floor it.

use crate::surveillance::t_two_sided;
use libm::{exp, fabs, floor, log, log1p, sqrt};

/// Values a study row carries at `pool_ptr(1)`: its logit, its variance, its share of the weight, and 1 where 0.5 was added.
pub const PER_STUDY: usize = 4;
/// Values the pooled result carries after the study rows.
pub const SUMMARY: usize = 12;

pub const ERR_NOT_PREPARED: i32 = -1;
pub const ERR_TOO_FEW: i32 = -2;
pub const ERR_STUDY: i32 = -3;
pub const ERR_SETTINGS: i32 = -4;
/// The binomial-normal likelihood rose without end as the between-study variance grew: no maximum to report.
pub const ERR_NO_MAXIMUM: i32 = -5;

static mut BASE: usize = 0;
static mut CAPACITY: usize = 0;
static mut LENGTH: usize = 0;
const PAGE: usize = 65_536;

#[cfg(test)]
pub static POOL_TEST_LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());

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
        extern crate std;
        let buffer = std::vec![0u64; bytes / 8 + 1].leak();
        BASE = buffer.as_mut_ptr() as usize;
        CAPACITY = bytes;
        true
    }
}

/// Room for `studies` studies: their events and totals at `pool_ptr(0)`, the rows and the summary at `pool_ptr(1)`.
/// 1, or 0 where there are none or memory could not be had.
#[unsafe(no_mangle)]
pub extern "C" fn pool_prepare(studies: u32) -> u32 {
    let n = studies as u128;
    if !crate::fits((n * 4 + n * PER_STUDY as u128 + SUMMARY as u128) * 8) {
        return 0;
    }
    unsafe { LENGTH = 0 };
    let k = studies as usize;
    // The logits and variances are worked in the kernel's own memory, after the summary: there is no allocator.
    if k == 0 || !grow((k * 4 + k * PER_STUDY + SUMMARY) * 8) {
        return 0;
    }
    unsafe { LENGTH = k };
    1
}

/// Where the events then totals (0), or the rows then the summary (1), are.
#[unsafe(no_mangle)]
pub extern "C" fn pool_ptr(which: u32) -> usize {
    unsafe { BASE + if which == 0 { 0 } else { LENGTH * 2 * 8 } }
}

/// The t quantile whose two-sided tail is `alpha`, by bisection on the distribution the kernel already has.
pub fn t_quantile_two_sided(alpha: f64, df: f64) -> f64 {
    if !(alpha > 0.0 && alpha < 1.0) || !(df > 0.0) {
        return f64::NAN;
    }
    let (mut lo, mut hi) = (0.0_f64, 1.0_f64);
    while t_two_sided(hi, df) > alpha {
        hi *= 2.0;
        if hi > 1e12 {
            return f64::NAN;
        }
    }
    for _ in 0..200 {
        let mid = 0.5 * (lo + hi);
        if t_two_sided(mid, df) > alpha { lo = mid } else { hi = mid }
        if hi - lo <= 1e-15 * hi {
            break;
        }
    }
    0.5 * (lo + hi)
}

/// The weighted mean and the sum of weights for a between-study variance.
fn weighted(y: &[f64], v: &[f64], tau2: f64) -> (f64, f64) {
    let (mut sw, mut swy) = (0.0, 0.0);
    for i in 0..y.len() {
        let w = 1.0 / (v[i] + tau2);
        sw += w;
        swy += w * y[i];
    }
    (swy / sw, sw)
}

/// The generalised Q at a between-study variance: the sum of weighted squared distances from the weighted mean.
fn q_at(y: &[f64], v: &[f64], tau2: f64) -> f64 {
    let (mu, _) = weighted(y, v, tau2);
    y.iter().zip(v).map(|(yi, vi)| (yi - mu) * (yi - mu) / (vi + tau2)).sum()
}

/// Paule-Mandel: the variance at which the generalised Q equals k - 1, or 0 where Q is below it already.
fn paule_mandel(y: &[f64], v: &[f64]) -> f64 {
    let target = (y.len() - 1) as f64;
    if q_at(y, v, 0.0) <= target {
        return 0.0;
    }
    let mut hi = 1.0_f64;
    while q_at(y, v, hi) > target {
        hi *= 2.0;
        if hi > 1e12 {
            return f64::NAN;
        }
    }
    let mut lo = 0.0_f64;
    for _ in 0..200 {
        let mid = 0.5 * (lo + hi);
        if q_at(y, v, mid) > target { lo = mid } else { hi = mid }
        if hi - lo <= 1e-15 * hi.max(1e-300) {
            break;
        }
    }
    0.5 * (lo + hi)
}

/// DerSimonian-Laird's moment estimate from the fixed-effect Q.
fn dersimonian_laird(v: &[f64], q: f64) -> f64 {
    let (mut sw, mut sw2) = (0.0, 0.0);
    for vi in v {
        sw += 1.0 / vi;
        sw2 += 1.0 / (vi * vi);
    }
    let c = sw - sw2 / sw;
    ((q - (v.len() - 1) as f64) / c).max(0.0)
}

/// Pool the prepared studies. `estimator` 0 is Paule-Mandel, 1 DerSimonian-Laird; `hartung_knapp` 1 or 0; `alpha` the
/// interval's two-sided tail (0.05 for 95%), and `z` the normal quantile for it, which the caller holds exactly. Returns the studies pooled, or a negative code: too few (under 2), a study
/// whose total is not a positive whole count or whose events are outside 0 to the total, or settings out of range.
///
/// The summary, after the study rows: the pooled logit, its standard error, its interval's two ends, the prediction
/// interval's two ends (NaN under three studies), tau², I² (as a fraction), Q, Q's degrees of freedom, Q's p value, and
/// the standard error the prediction interval used.
#[unsafe(no_mangle)]
pub extern "C" fn pool_run(estimator: u32, hartung_knapp: u32, alpha: f64, z: f64) -> i32 {
    let k = unsafe { LENGTH };
    if k == 0 {
        return ERR_NOT_PREPARED;
    }
    if estimator > 2 || hartung_knapp > 1 || !(alpha > 0.0 && alpha < 1.0) || !(z > 0.0) {
        return ERR_SETTINGS;
    }
    if k < 2 {
        return ERR_TOO_FEW;
    }
    let rows = k * PER_STUDY + SUMMARY;
    let (input, out, y, v) = unsafe {
        (
            core::slice::from_raw_parts(BASE as *const f64, k * 2),
            core::slice::from_raw_parts_mut((BASE + k * 2 * 8) as *mut f64, rows),
            core::slice::from_raw_parts_mut((BASE + (k * 2 + rows) * 8) as *mut f64, k),
            core::slice::from_raw_parts_mut((BASE + (k * 3 + rows) * 8) as *mut f64, k),
        )
    };
    for i in 0..k {
        let (mut x, mut n) = (input[i], input[k + i]);
        if !(n > 0.0) || floor(n) != n || !(x >= 0.0) || x > n || floor(x) != x {
            return ERR_STUDY;
        }
        let corrected = x == 0.0 || x == n;
        if corrected {
            x += 0.5;
            n += 1.0;
        }
        y[i] = log(x / (n - x));
        v[i] = 1.0 / x + 1.0 / (n - x);
        out[i * PER_STUDY + 3] = if corrected { 1.0 } else { 0.0 };
    }
    let q = q_at(y, v, 0.0);
    let df = (k - 1) as f64;
    if estimator == 2 {
        return binomial_normal(&input[..k], &input[k..], y, v, out, hartung_knapp == 1, alpha, z);
    }
    let tau2 = if estimator == 0 { paule_mandel(y, v) } else { dersimonian_laird(v, q) };
    let (mu, sw) = weighted(y, v, tau2);
    let se_random = sqrt(1.0 / sw);
    let (se, crit) = if hartung_knapp == 1 {
        // MODIFIED, floored at 1 (Knapp and Hartung 2003; Röver, Knapp and Friede, BMC Med Res Methodol 2015;15:99):
        // unfloored, studies that agree more than chance predicts give an interval narrower than the normal one, and
        // identical studies one of no width. Found 2026-12-08 by the review of lab check 62; the practitioner: "Floor
        // the scale at 1".
        let scale = (q_at(y, v, tau2) / df).max(1.0);
        (sqrt(scale / sw), t_quantile_two_sided(alpha, df))
    } else {
        (se_random, z)
    };
    for i in 0..k {
        out[i * PER_STUDY] = y[i];
        out[i * PER_STUDY + 1] = v[i];
        out[i * PER_STUDY + 2] = (1.0 / (v[i] + tau2)) / sw;
    }
    let s = &mut out[k * PER_STUDY..];
    s[0] = mu;
    s[1] = se;
    s[2] = mu - crit * se;
    s[3] = mu + crit * se;
    // HIGGINS, THOMPSON AND SPIEGELHALTER'S PREDICTION INTERVAL, on k - 2 degrees of freedom, from tau² and the random-effects
    // standard error of the mean; undefined under three studies.
    if k >= 3 {
        let width = t_quantile_two_sided(alpha, (k - 2) as f64) * sqrt(tau2 + se_random * se_random);
        s[4] = mu - width;
        s[5] = mu + width;
    } else {
        s[4] = f64::NAN;
        s[5] = f64::NAN;
    }
    s[6] = tau2;
    s[7] = if q > 0.0 { ((q - df) / q).max(0.0) } else { 0.0 };
    s[8] = q;
    s[9] = df;
    s[10] = crate::chi_square_p_value_df(q, df);
    s[11] = se_random;
    k as i32
}


/// Probabilists' Gauss-Hermite nodes and weights for the standard normal, by Newton on the Hermite recurrence (Golub and
/// Welsch's values, found the way Numerical Recipes' `gauher` finds them). The weights sum to 1.
const NODES: usize = 25;
fn hermite_rule() -> ([f64; NODES], [f64; NODES]) {
    let (mut x, mut w) = ([0.0; NODES], [0.0; NODES]);
    let n = NODES;
    let pim4 = 0.751_125_544_464_942_5; // pi^(-1/4)
    let m = (n + 1) / 2;
    let mut z = 0.0;
    for i in 0..m {
        z = match i {
            0 => sqrt((2 * n + 1) as f64) - 1.85575 * libm::pow((2 * n + 1) as f64, -0.16667),
            1 => z - 1.14 * libm::pow(n as f64, 0.426) / z,
            2 => 1.86 * z - 0.86 * x[0],
            3 => 1.91 * z - 0.91 * x[1],
            _ => 2.0 * z - x[i - 2],
        };
        let mut pp = 0.0;
        for _ in 0..100 {
            let (mut p1, mut p2) = (pim4, 0.0);
            for j in 0..n {
                let p3 = p2;
                p2 = p1;
                p1 = z * sqrt(2.0 / (j + 1) as f64) * p2 - sqrt(j as f64 / (j + 1) as f64) * p3;
            }
            pp = sqrt(2.0 * n as f64) * p2;
            let z1 = z;
            z = z1 - p1 / pp;
            if fabs(z - z1) <= 3e-15 {
                break;
            }
        }
        x[i] = z;
        x[n - 1 - i] = -z;
        w[i] = 2.0 / (pp * pp);
        w[n - 1 - i] = w[i];
    }
    // Physicists' to probabilists': nodes by sqrt 2, weights by 1 / sqrt pi.
    for i in 0..n {
        x[i] *= core::f64::consts::SQRT_2;
        w[i] /= sqrt(core::f64::consts::PI);
    }
    (x, w)
}

/// log(1 + e^eta), without overflow.
fn softplus(eta: f64) -> f64 {
    if eta > 0.0 { eta + log1p(exp(-eta)) } else { log1p(exp(eta)) }
}
fn expit(eta: f64) -> f64 {
    if eta >= 0.0 { 1.0 / (1.0 + exp(-eta)) } else { let e = exp(eta); e / (1.0 + e) }
}

/// One study's log marginal likelihood at (mu, tau), with its first and second derivatives in mu, the binomial
/// coefficient left out. Adaptive: the nodes are centred on the mode of its integrand and scaled by the curvature there.
fn study_terms(x: f64, n: f64, mu: f64, tau: f64, rule: &([f64; NODES], [f64; NODES])) -> (f64, f64, f64) {
    let h = |u: f64| { let eta = mu + tau * u; x * eta - n * softplus(eta) - 0.5 * u * u };
    let mut u = 0.0;
    for _ in 0..100 {
        let p = expit(mu + tau * u);
        let g = tau * (x - n * p) - u;
        let c = tau * tau * n * p * (1.0 - p) + 1.0;
        let mut step = g / c;
        let before = h(u);
        while h(u + step) < before && fabs(step) > 1e-16 {
            step *= 0.5;
        }
        u += step;
        if fabs(step) < 1e-13 {
            break;
        }
    }
    let p = expit(mu + tau * u);
    let c = tau * tau * n * p * (1.0 - p) + 1.0;
    let scale = 1.0 / sqrt(c);
    let (nodes, weights) = rule;
    let mut terms = [0.0; NODES];
    let mut top = f64::NEG_INFINITY;
    for j in 0..NODES {
        let t = nodes[j];
        terms[j] = h(u + t * scale) + 0.5 * t * t + log(weights[j]);
        top = top.max(terms[j]);
    }
    let (mut total, mut d1, mut d1sq, mut d2) = (0.0, 0.0, 0.0, 0.0);
    for j in 0..NODES {
        let a = exp(terms[j] - top);
        let eta = mu + tau * (u + nodes[j] * scale);
        let p = expit(eta);
        let g = x - n * p;
        total += a;
        d1 += a * g;
        d1sq += a * g * g;
        d2 += a * n * p * (1.0 - p);
    }
    let (mean, mean_sq, curv) = (d1 / total, d1sq / total, d2 / total);
    (top + log(total) + log(scale), mean, mean_sq - mean * mean - curv)
}

fn log_likelihood(x: &[f64], n: &[f64], mu: f64, tau: f64, rule: &([f64; NODES], [f64; NODES])) -> (f64, f64, f64) {
    let (mut l, mut g, mut h) = (0.0, 0.0, 0.0);
    for i in 0..x.len() {
        let (a, b, c) = study_terms(x[i], n[i], mu, tau, rule);
        l += a;
        g += b;
        h += c;
    }
    (l, g, h)
}

/// The pooled logit that maximises the likelihood at this tau, by Newton (the likelihood is concave in it), and the
/// maximum. At tau = 0 the start is the common proportion's logit, which is then the answer.
fn profile(x: &[f64], n: &[f64], tau: f64, start: f64, rule: &([f64; NODES], [f64; NODES])) -> (f64, f64) {
    let mut mu = start;
    for _ in 0..200 {
        let (l, g, h) = log_likelihood(x, n, mu, tau, rule);
        if !(h < 0.0) {
            break;
        }
        let mut step = -g / h;
        while log_likelihood(x, n, mu + step, tau, rule).0 < l && fabs(step) > 1e-16 {
            step *= 0.5;
        }
        mu += step;
        if fabs(step) < 1e-12 {
            break;
        }
    }
    (mu, log_likelihood(x, n, mu, tau, rule).0)
}

fn binomial_normal(x: &[f64], n: &[f64], y: &[f64], v: &[f64], out: &mut [f64], on_t: bool, alpha: f64, z: f64) -> i32 {
    let k = x.len();
    let rule = hermite_rule();
    let (sx, sn) = (x.iter().sum::<f64>(), n.iter().sum::<f64>());
    // Every study with no events, or every one with all: the pooled logit is infinite.
    if sx == 0.0 || sx == sn {
        return ERR_STUDY;
    }
    let common = log(sx / (sn - sx));
    // BRACKET tau: double it while the profile still rises. Past tau = 2^10 on the logit scale every probability is 0 or 1
    // in f64, so a likelihood still rising there has no maximum to find.
    let at = |tau: f64, start: f64| profile(x, n, tau, start, &rule);
    let (mut lo, mut hi) = (0.0_f64, 0.125_f64);
    let mut best = at(0.0, common);
    let mut next = at(hi, best.0);
    let mut mid = 0.0;
    while next.1 > best.1 {
        mid = hi;
        lo = mid / 2.0;
        if mid == 0.125 { lo = 0.0; }
        best = next;
        hi *= 2.0;
        if hi > 1024.0 {
            return ERR_NO_MAXIMUM;
        }
        next = at(hi, best.0);
    }
    if mid == 0.0 {
        hi = 0.125;
    }
    // GOLDEN SECTION on [lo, hi] for tau.
    let g = 0.5 * (sqrt(5.0) - 1.0);
    let (mut a, mut b) = (lo, hi);
    let mut c = b - g * (b - a);
    let mut d = a + g * (b - a);
    let mut fc = at(c, best.0);
    let mut fd = at(d, best.0);
    while b - a > 1e-10 * (1.0 + b) {
        if fc.1 >= fd.1 {
            b = d; d = c; fd = fc; c = b - g * (b - a); fc = at(c, fd.0);
        } else {
            a = c; c = d; fc = fd; d = a + g * (b - a); fd = at(d, fc.0);
        }
    }
    let mut tau = 0.5 * (a + b);
    let mut fit = at(tau, fc.0);
    let zero = at(0.0, common);
    if zero.1 >= fit.1 {
        tau = 0.0;
        fit = zero;
    }
    let mu = fit.0;
    let tau2 = tau * tau;
    // THE STANDARD ERROR, from the Hessian in (mu, tau²) by central differences of this likelihood, or at tau² = 0 from
    // mu's alone, where the binomial curvature is exact. STEPS OF 1e-3: the quadrature's moments are not quite the
    // derivative of the quadrature itself once tau is large (0.2% apart at tau² = 12, found 2026-12-09 by lab check 65),
    // and steps of 1e-4 meet its rounding; 1e-2 and 1e-3 agree.
    let ll = |m: f64, t2: f64| log_likelihood(x, n, m, sqrt(t2.max(0.0)), &rule).0;
    let se = if tau2 > 1e-8 {
        let (e, f) = (1e-3, (1e-3_f64).min(tau2 / 2.0));
        let l0 = ll(mu, tau2);
        let h_mu = (ll(mu + e, tau2) - 2.0 * l0 + ll(mu - e, tau2)) / (e * e);
        let htt = (ll(mu, tau2 + f) - 2.0 * l0 + ll(mu, tau2 - f)) / (f * f);
        let hmt = (ll(mu + e, tau2 + f) - ll(mu + e, tau2 - f) - ll(mu - e, tau2 + f) + ll(mu - e, tau2 - f)) / (4.0 * e * f);
        let det = h_mu * htt - hmt * hmt;
        if det > 0.0 && htt < 0.0 { sqrt(-htt / det) } else { sqrt(-1.0 / h_mu) }
    } else {
        sqrt(-1.0 / log_likelihood(x, n, mu, 0.0, &rule).2)
    };
    let df = (k - 1) as f64;
    let crit = if on_t { t_quantile_two_sided(alpha, df) } else { z };
    for i in 0..k {
        out[i * PER_STUDY] = y[i];
        out[i * PER_STUDY + 1] = v[i];
        out[i * PER_STUDY + 2] = f64::NAN;
    }
    // THE TYPICAL WITHIN-STUDY VARIANCE of the logits (Higgins and Thompson), for I².
    let (mut sw, mut sw2) = (0.0, 0.0);
    for i in 0..k {
        sw += 1.0 / v[i];
        sw2 += 1.0 / (v[i] * v[i]);
    }
    let typical = df * sw / (sw * sw - sw2);
    // THE LIKELIHOOD RATIO of each study its own proportion against one for all.
    let binomial = |x: f64, n: f64, p: f64| {
        (if x > 0.0 { x * log(p) } else { 0.0 }) + (if x < n { (n - x) * log(1.0 - p) } else { 0.0 })
    };
    let (mut own, mut one) = (0.0, 0.0);
    for i in 0..k {
        own += binomial(x[i], n[i], x[i] / n[i]);
        one += binomial(x[i], n[i], sx / sn);
    }
    let lrt = (2.0 * (own - one)).max(0.0);
    let s = &mut out[k * PER_STUDY..];
    s[0] = mu;
    s[1] = se;
    s[2] = mu - crit * se;
    s[3] = mu + crit * se;
    let width = crit * sqrt(tau2 + se * se);
    s[4] = mu - width;
    s[5] = mu + width;
    s[6] = tau2;
    s[7] = tau2 / (tau2 + typical);
    s[8] = lrt;
    s[9] = df;
    s[10] = crate::chi_square_p_value_df(lrt, df);
    s[11] = se;
    k as i32
}

#[cfg(test)]
mod tests {
    use super::*;

    fn close(a: f64, b: f64, tol: f64) -> bool {
        (a - b).abs() <= tol * b.abs().max(1.0)
    }
    /// Five made-up studies, one with no events, run once: the rows and the summary.
    fn run(estimator: u32, hk: u32) -> (std::vec::Vec<f64>, std::vec::Vec<f64>) {
        let events = [12.0, 3.0, 0.0, 25.0, 8.0];
        let totals = [100.0, 40.0, 30.0, 150.0, 60.0];
        assert_eq!(pool_prepare(5), 1);
        let input = unsafe { core::slice::from_raw_parts_mut(pool_ptr(0) as *mut f64, 10) };
        input[..5].copy_from_slice(&events);
        input[5..].copy_from_slice(&totals);
        assert_eq!(pool_run(estimator, hk, 0.05, 1.959963984540054), 5);
        let out = unsafe { core::slice::from_raw_parts(pool_ptr(1) as *const f64, 5 * PER_STUDY + SUMMARY) };
        (out[..5 * PER_STUDY].to_vec(), out[5 * PER_STUDY..].to_vec())
    }

    #[test]
    fn paule_mandel_agrees_with_statsmodels() {
        let _guard = POOL_TEST_LOCK.lock().unwrap();
        let (rows, s) = run(0, 0);
        // THE EXACT ROOT, by scipy's brentq at 1e-16 (generalised Q - (k - 1) = 9e-16 here). statsmodels' `iterated` stops
        // earlier, at 0.0659398124792 (its Q - (k - 1) is 7e-7), so it agrees only to 1e-6.
        assert!(close(s[6], 0.0659398795002609, 1e-12), "tau2 {}", s[6]);
        assert!(close(s[6], 0.0659398124792, 1e-5));
        assert!(close(s[0], -1.91686548575477, 1e-12), "mean {}", s[0]);
        assert!(close(s[1], 0.210435109060872, 1e-12), "se {}", s[1]);
        assert!(close(s[2], -2.3293107205968377, 1e-12) && close(s[3], -1.5044202509127025, 1e-12));
        assert!(close(s[8], 5.15097986594, 1e-10) && close(s[7], 0.223448721582, 1e-9));
        let weights = [0.27567109, 0.10387731, 0.0210999, 0.38865183, 0.21069988];
        for i in 0..5 {
            assert!(close(rows[i * PER_STUDY + 2], weights[i], 1e-6), "weight {i}");
        }
        // The study with no events is the one corrected.
        assert_eq!((0..5).map(|i| rows[i * PER_STUDY + 3]).collect::<std::vec::Vec<_>>(), [0.0, 0.0, 1.0, 0.0, 0.0]);
    }

    #[test]
    fn dersimonian_laird_and_hartung_knapp_agree_with_statsmodels() {
        let _guard = POOL_TEST_LOCK.lock().unwrap();
        let (_, s) = run(1, 0);
        assert!(close(s[6], 0.0424231811632, 1e-10), "tau2 {}", s[6]);
        assert!(close(s[0], -1.89607154242, 1e-10) && close(s[1], 0.193622201255, 1e-10));
        let (_, h) = run(1, 1);
        assert!(close(h[1], 0.200426062079, 1e-9), "HK se {}", h[1]);
        assert!(close(h[2], -2.45254350143, 1e-9) && close(h[3], -1.33959958341, 1e-9));
    }

    #[test]
    fn the_prediction_interval_uses_t_on_k_minus_two() {
        let _guard = POOL_TEST_LOCK.lock().unwrap();
        let (_, s) = run(0, 0);
        let width = 3.18244630528371 * (s[6] + s[11] * s[11]).sqrt();
        assert!(close(s[4], s[0] - width, 1e-9) && close(s[5], s[0] + width, 1e-9));
        assert!(close(t_quantile_two_sided(0.05, 4.0), 2.77644510519779, 1e-12));
    }

    #[test]
    fn a_study_that_cannot_be_a_proportion_or_too_few_studies_are_refused() {
        let _guard = POOL_TEST_LOCK.lock().unwrap();
        assert_eq!(pool_prepare(2), 1);
        let input = unsafe { core::slice::from_raw_parts_mut(pool_ptr(0) as *mut f64, 4) };
        input.copy_from_slice(&[5.0, 9.0, 4.0, 10.0]);
        assert_eq!(pool_run(0, 1, 0.05, 1.96), ERR_STUDY);
        input.copy_from_slice(&[2.0, 3.0, 4.0, 10.0]);
        assert_eq!(pool_run(0, 1, 0.05, 1.96), 2);
        assert!(pool_run(0, 1, 0.05, 1.96) == 2);
        // Two studies: pooled, with no prediction interval.
        let out = unsafe { core::slice::from_raw_parts(pool_ptr(1) as *const f64, 2 * PER_STUDY + SUMMARY) };
        assert!(out[2 * PER_STUDY + 4].is_nan());
        assert_eq!(pool_prepare(1), 1);
        let input = unsafe { core::slice::from_raw_parts_mut(pool_ptr(0) as *mut f64, 2) };
        input.copy_from_slice(&[1.0, 10.0]);
        assert_eq!(pool_run(0, 1, 0.05, 1.96), ERR_TOO_FEW);
    }

    /// THE BINOMIAL-NORMAL MODEL against metafor 4.8.0's `rma.glmm(measure = "PLO", method = "ML")` (lme4 2.0.1, nAGQ 7)
    /// on the same five studies: no correction at zero, the standard error from the full Hessian, I² from the typical
    /// within-study variance, and the likelihood ratio test of each study its own proportion against one for all.
    #[test]
    fn the_binomial_normal_model_agrees_with_metafor() {
        let _guard = POOL_TEST_LOCK.lock().unwrap();
        let (rows, s) = run(2, 0);
        // metafor's optimiser stops short of the maximum: at its (mu, tau²) the log likelihood, by 60-node quadrature, is
        // 1.1e-10 below this kernel's, which sits at -2.0214005. Agreement is therefore to 1e-5, not closer.
        assert!(close(s[0], -2.0213968417344, 1e-5), "mean {}", s[0]);
        assert!(close(s[6], 0.0564461121512665, 1e-5), "tau2 {}", s[6]);
        // THE STANDARD ERROR is numerical in both: metafor's, from lme4's Hessian, is 4e-5 below scipy's quad by central
        // differences (0.2656532, lab check 65), so it and the intervals built on it agree to 1e-4.
        assert!(close(s[1], 0.265643540908606, 1e-4) && close(s[1], 0.2656532351140619, 1e-5), "se {}", s[1]);
        assert!(close(s[2], -2.54204861464096, 1e-4) && close(s[3], -1.50074506882784, 1e-4), "ci {} {}", s[2], s[3]);
        assert!(close(s[4], -2.71990502640235, 1e-4) && close(s[5], -1.32288865706645, 1e-4), "pi {} {}", s[4], s[5]);
        assert!(close(s[7], 0.27686032653628, 1e-5), "I2 {}", s[7]);
        assert!(close(s[8], 11.3001816163814, 1e-9) && s[9] == 4.0 && close(s[10], 0.0233896819013656, 1e-8), "LRT {}", s[8]);
        // No weight: a mixed model has no inverse-variance weights. The zero study keeps 0.5 for its own interval only.
        assert!((0..5).all(|i| rows[i * PER_STUDY + 2].is_nan()));
        assert_eq!(rows[2 * PER_STUDY + 3], 1.0);
        // On t, k - 1 degrees of freedom, as metafor's test = "t".
        let (_, t) = run(2, 1);
        assert!(close(t[2], -2.75894155061751, 1e-4) && close(t[3], -1.28385213285129, 1e-4), "t ci {} {}", t[2], t[3]);
    }

    /// AT THE BOUNDARY, tau² is 0, the pool is the common proportion, and its standard error is the binomial one, as
    /// metafor gives for these four studies. Studies that agree exactly are pooled too, where metafor cannot fit.
    #[test]
    fn the_binomial_normal_model_at_no_heterogeneity() {
        let _guard = POOL_TEST_LOCK.lock().unwrap();
        let pool = |events: &[f64], totals: &[f64]| {
            let k = events.len();
            assert_eq!(pool_prepare(k as u32), 1);
            let input = unsafe { core::slice::from_raw_parts_mut(pool_ptr(0) as *mut f64, 2 * k) };
            input[..k].copy_from_slice(events);
            input[k..].copy_from_slice(totals);
            assert_eq!(pool_run(2, 0, 0.05, 1.959963984540054), k as i32);
            let out = unsafe { core::slice::from_raw_parts(pool_ptr(1) as *const f64, k * PER_STUDY + SUMMARY) };
            out[k * PER_STUDY..].to_vec()
        };
        let s = pool(&[0.0, 5.0, 10.0, 0.0], &[20.0, 50.0, 80.0, 15.0]);
        assert!(s[6] < 1e-8, "tau2 {}", s[6]);
        assert!(close(s[0], -2.30258509299219, 1e-6) && close(s[1], 0.270801280154326, 1e-5), "{} {}", s[0], s[1]);
        let s = pool(&[10.0, 20.0, 30.0], &[100.0, 200.0, 300.0]);
        assert!(s[6] < 1e-8 && close(s[0], log(1.0 / 9.0), 1e-6));
    }

    /// A LARGE tau² (12, a study with all events among four with few), against scipy's quad (lab check 65): metafor's
    /// seven nodes fall short of the maximum here, so scipy is the reference. The standard error was 0.1% off while it
    /// came from the quadrature's moments.
    #[test]
    fn the_binomial_normal_model_with_a_large_between_study_variance() {
        let _guard = POOL_TEST_LOCK.lock().unwrap();
        let e = [5.0, 14.0, 60.0, 2.0, 11.0];
        let n = [120.0, 90.0, 60.0, 75.0, 130.0];
        assert_eq!(pool_prepare(5), 1);
        let input = unsafe { core::slice::from_raw_parts_mut(pool_ptr(0) as *mut f64, 10) };
        input[..5].copy_from_slice(&e);
        input[5..].copy_from_slice(&n);
        assert_eq!(pool_run(2, 0, 0.05, 1.959963984540054), 5);
        let out = unsafe { core::slice::from_raw_parts(pool_ptr(1) as *const f64, 5 * PER_STUDY + SUMMARY) };
        let s = out[5 * PER_STUDY..].to_vec();
        assert!(close(s[0], -1.0998748157429885, 1e-4) && close(s[6], 12.167307282998731, 1e-4), "{} {}", s[0], s[6]);
        assert!(close(s[1], 1.6222121174604243, 1e-4), "se {}", s[1]);
    }
}
