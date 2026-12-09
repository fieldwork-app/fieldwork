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
//! Lin and Chu (Epidemiology 2020;31:713-717, PMC7398826) are the reason a binomial-normal model comes next.
//!
//! The values in the tests are statsmodels 0.15.0's `combine_effects` on the same studies (the lab's reference, check
//! 62): Paule-Mandel as `iterated`, DerSimonian-Laird as `chi2`, Hartung-Knapp as its `random effect wls` row with
//! `use_t`, where its scale `scale_hksj_re` is 1 or more; statsmodels does not floor it.

use crate::surveillance::t_two_sided;
use libm::{floor, log, sqrt};

/// Values a study row carries at `pool_ptr(1)`: its logit, its variance, its share of the weight, and 1 where 0.5 was added.
pub const PER_STUDY: usize = 4;
/// Values the pooled result carries after the study rows.
pub const SUMMARY: usize = 12;

pub const ERR_NOT_PREPARED: i32 = -1;
pub const ERR_TOO_FEW: i32 = -2;
pub const ERR_STUDY: i32 = -3;
pub const ERR_SETTINGS: i32 = -4;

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
    if estimator > 1 || hartung_knapp > 1 || !(alpha > 0.0 && alpha < 1.0) || !(z > 0.0) {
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
}
