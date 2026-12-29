//! MATCHED SETS, ONE CASE AND ONE OR MORE CONTROLS (item 28 and `fepi-6`, 0.237). Each set is its own stratum: the case
//! exposed or not, and of its `m` controls, `x` exposed. The Mantel-Haenszel odds ratio over the sets, its
//! Robins-Breslow-Greenland interval and the Mantel-Haenszel chi-square are sums over the sets, so a set is added and
//! forgotten: nothing is held per set, and sets of one shape can be added at once with a count.
//!
//! Over 1:1 pairs these are the matched-pairs figures already computed: the odds ratio is the case-only pairs over the
//! control-only ones, and the chi-square is McNemar's (the tests below hold both).

use libm::{exp, fabs, log, sqrt};

/// R, S (the odds ratio's numerator and denominator), the three Robins-Breslow-Greenland sums, the observed and
/// expected exposed cases, their variance, and the sets added.
static mut SUMS: [f64; 9] = [0.0; 9];

fn sums() -> [f64; 9] { unsafe { *core::ptr::addr_of!(SUMS) } }

#[unsafe(no_mangle)]
pub extern "C" fn matched_sets_reset() { unsafe { SUMS = [0.0; 9] }; }

/// Adds `count` sets of one shape: `controls` controls, `exposed_controls` of them exposed, and the case exposed when
/// `case_exposed` is 1. Returns 0 for a shape that is not one (no control, more exposed controls than controls, a count
/// that is not a positive whole number), and adds nothing.
#[unsafe(no_mangle)]
pub extern "C" fn matched_sets_add(controls: u32, exposed_controls: u32, case_exposed: u32, count: f64) -> u32 {
    if controls == 0 || exposed_controls > controls || case_exposed > 1 || !(count > 0.0) || !count.is_finite() || libm::floor(count) != count { return 0; }
    let (m, x, e) = (controls as f64, exposed_controls as f64, case_exposed as f64);
    let n = m + 1.0;
    let (a, b, c, d) = (e, x, 1.0 - e, m - x);
    let (r, s) = (a * d / n, b * c / n);
    let (p, q) = ((a + d) / n, (b + c) / n);
    let exposed = a + b;
    let expected = exposed / n;
    let variance = exposed * (n - exposed) * m / (n * n * (n - 1.0));
    let add = [r, s, p * r, p * s + q * r, q * s, a, expected, variance, 1.0];
    unsafe {
        let sums = core::ptr::addr_of_mut!(SUMS) as *mut f64;
        for (k, v) in add.iter().enumerate() { *sums.add(k) += count * v; }
    }
    1
}

/// The Mantel-Haenszel odds ratio over the sets added: NaN where no set is discordant in the direction it divides by.
#[unsafe(no_mangle)]
pub extern "C" fn matched_sets_mh_odds_ratio() -> f64 {
    let [r, s, ..] = sums();
    if s > 0.0 { r / s } else if r > 0.0 { f64::INFINITY } else { f64::NAN }
}

/// A bound of the Robins-Breslow-Greenland interval on the log odds ratio, at the normal multiplier `z`: the upper when
/// `upper` is 1. NaN where the odds ratio is zero, infinite or undefined.
#[unsafe(no_mangle)]
pub extern "C" fn matched_sets_mh_odds_ratio_bound(z: f64, upper: u32) -> f64 {
    let [r, s, pr, psqr, qs, ..] = sums();
    if !(z > 0.0) || !z.is_finite() || !(r > 0.0) || !(s > 0.0) { return f64::NAN; }
    let se = sqrt(pr / (2.0 * r * r) + psqr / (2.0 * r * s) + qs / (2.0 * s * s));
    exp(log(r / s) + if upper == 1 { z * se } else { -z * se })
}

/// The Mantel-Haenszel chi-square over the sets, with Yates's half when `corrected` is 1: NaN where the sets carry no
/// variance (every set concordant).
#[unsafe(no_mangle)]
pub extern "C" fn matched_sets_mh_chi_square(corrected: u32) -> f64 {
    let [.., observed, expected, variance, _] = sums();
    if !(variance > 0.0) { return f64::NAN; }
    let difference = fabs(observed - expected) - if corrected == 1 { 0.5 } else { 0.0 };
    let difference = if difference < 0.0 { 0.0 } else { difference };
    difference * difference / variance
}

/// The sets added, counted with their counts.
#[unsafe(no_mangle)]
pub extern "C" fn matched_sets_count() -> f64 { sums()[8] }

#[cfg(test)]
mod tests {
    use super::*;
    static LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());
    fn near(a: f64, b: f64, tol: f64) { assert!((a - b).abs() <= tol * b.abs().max(1.0), "{a} is not {b}"); }

    #[test]
    fn over_pairs_the_odds_ratio_is_the_discordant_pairs_and_the_chi_square_is_mcnemars() {
        let _g = LOCK.lock().unwrap();
        // 15 case-only pairs, 5 control-only, 10 both, 20 neither.
        matched_sets_reset();
        assert_eq!(matched_sets_add(1, 0, 1, 15.0), 1);
        assert_eq!(matched_sets_add(1, 1, 0, 5.0), 1);
        assert_eq!(matched_sets_add(1, 1, 1, 10.0), 1);
        assert_eq!(matched_sets_add(1, 0, 0, 20.0), 1);
        near(matched_sets_mh_odds_ratio(), 3.0, 1e-12);
        near(matched_sets_mh_chi_square(0), crate::matched_mcnemar_uncorrected(15.0, 5.0), 1e-12);
        near(matched_sets_mh_chi_square(1), crate::matched_mcnemar_corrected(15.0, 5.0), 1e-12);
        // Over pairs the Robins-Breslow-Greenland variance is 1/b + 1/c.
        near(matched_sets_mh_odds_ratio_bound(1.959963984540054, 0), 3.0 * exp(-1.959963984540054 * sqrt(1.0 / 15.0 + 1.0 / 5.0)), 1e-12);
        near(matched_sets_count(), 50.0, 0.0);
    }

    #[test]
    fn one_to_four_sets_by_hand() {
        let _g = LOCK.lock().unwrap();
        // Two 1:4 sets: the case exposed with one of four controls exposed (a=1,b=1,c=0,d=3: R=3/5, S=0),
        // and the case unexposed with two of four exposed (a=0,b=2,c=1,d=2: R=0, S=2/5).
        matched_sets_reset();
        matched_sets_add(4, 1, 1, 1.0);
        matched_sets_add(4, 2, 0, 1.0);
        near(matched_sets_mh_odds_ratio(), 1.5, 1e-12);
        // Observed exposed cases 1; expected 2/5 + 2/5; variance 2*3*4/(25*4) + 2*3*4/(25*4) = 0.48.
        near(matched_sets_mh_chi_square(0), (1.0f64 - 0.8).powi(2) / 0.48, 1e-12);
    }

    #[test]
    fn a_shape_that_is_not_one_adds_nothing() {
        let _g = LOCK.lock().unwrap();
        matched_sets_reset();
        assert_eq!(matched_sets_add(0, 0, 1, 1.0), 0);
        assert_eq!(matched_sets_add(2, 3, 1, 1.0), 0);
        assert_eq!(matched_sets_add(2, 1, 2, 1.0), 0);
        assert_eq!(matched_sets_add(2, 1, 1, 1.5), 0);
        assert_eq!(matched_sets_count(), 0.0);
        assert!(matched_sets_mh_odds_ratio().is_nan());
        assert!(matched_sets_mh_chi_square(0).is_nan());
    }

    #[test]
    fn every_set_concordant_has_no_odds_ratio_and_no_test() {
        let _g = LOCK.lock().unwrap();
        matched_sets_reset();
        matched_sets_add(3, 3, 1, 4.0);
        matched_sets_add(3, 0, 0, 4.0);
        assert!(matched_sets_mh_odds_ratio().is_nan());
        assert!(matched_sets_mh_chi_square(0).is_nan());
    }
}
