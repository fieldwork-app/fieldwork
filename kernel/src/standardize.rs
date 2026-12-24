//! Age standardization (fepi-3, 0.236): direct and indirect, with their intervals.
//!
//! The study's strata are set one at a time beside the reference's: each stratum's events and people in the study, and
//! the reference's events and people in the same stratum. Direct standardization weights the study's stratum rates by
//! the reference's people; indirect applies the reference's stratum rates to the study's people and compares the
//! events observed with those expected.
//!
//! - Direct: DSR = sum w_i d_i / n_i, with w_i = N_i / sum N; Var = sum w_i^2 d_i / n_i^2, each stratum's events taken
//!   as Poisson. The interval is Fay and Feuer's gamma interval (Stat Med 1997;16:791-801): the lower bound the
//!   alpha/2 quantile of a gamma with mean DSR and variance Var, the upper the 1 - alpha/2 quantile of a gamma with
//!   mean DSR + w_M and variance Var + w_M^2, w_M = max w_i / n_i.
//! - Indirect: E = sum n_i D_i / N_i; SMR = O / E. The interval is the exact Poisson one on O, divided by E:
//!   chi2(alpha/2; 2 O) / 2 and chi2(1 - alpha/2; 2 O + 2) / 2, the lower 0 where O is 0.
//!
//! NaN wherever a figure cannot be read: a stratum with no people where the study's rate is needed, a reference
//! stratum with no people, a count not finite or negative, no strata, or strata set out of turn. Any number of strata.

/// RUNNING SUMS, NOT A BUFFER OF STRATA: both methods reduce to sums over the strata, so any number of strata is read and
/// none is held. Direct: sum N d/n, sum N^2 d/n^2, max N/n and sum N, divided by sum N at the end. Indirect: the events
/// observed and expected.
#[derive(Clone, Copy)]
struct Sums {
    count: usize,
    weighted: f64,
    weighted_variance: f64,
    largest: f64,
    reference_people: f64,
    direct_readable: bool,
    observed: f64,
    expected: f64,
    indirect_readable: bool,
}
const EMPTY: Sums = Sums {
    count: 0,
    weighted: 0.0,
    weighted_variance: 0.0,
    largest: 0.0,
    reference_people: 0.0,
    direct_readable: true,
    observed: 0.0,
    expected: 0.0,
    indirect_readable: true,
};
static mut SUMS: Sums = EMPTY;
#[cfg(test)]
static STANDARDIZE_TEST_LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());

/// The lower regularized incomplete gamma function's inverse: the x at which P(shape, x) = p, scale 1.
pub fn gamma_quantile(p: f64, shape: f64) -> f64 {
    if !p.is_finite() || !shape.is_finite() || shape <= 0.0 || !(0.0..=1.0).contains(&p) {
        return f64::NAN;
    }
    if p == 0.0 {
        return 0.0;
    }
    if p == 1.0 {
        return f64::INFINITY;
    }
    let lower_p = |x: f64| 1.0 - crate::regularized_gamma_q(shape, x);
    // A bracket: [0, hi] with P(hi) >= p.
    let mut lo = 0.0_f64;
    let mut hi = shape.max(1.0);
    while lower_p(hi) < p {
        lo = hi;
        hi *= 2.0;
        if hi > 1.0e300 {
            return f64::NAN;
        }
    }
    let log_gamma = libm::lgamma(shape);
    let mut x = 0.5 * (lo + hi);
    for _ in 0..400 {
        let f = lower_p(x) - p;
        if f == 0.0 {
            return x;
        }
        if f < 0.0 {
            lo = x;
        } else {
            hi = x;
        }
        // Newton's step where it stays inside the bracket, else bisection.
        let density = libm::exp((shape - 1.0) * libm::log(x) - x - log_gamma);
        let newton = if density > 0.0 && density.is_finite() { x - f / density } else { f64::NAN };
        let next = if newton.is_finite() && newton > lo && newton < hi { newton } else { 0.5 * (lo + hi) };
        if (next - x).abs() <= 1.0e-15 * x.abs().max(1.0e-300) || (hi - lo) <= 1.0e-15 * hi {
            return next;
        }
        x = next;
    }
    x
}

/// The chi-square distribution's quantile: the x below which a share p lies, on `degrees_of_freedom`.
#[unsafe(no_mangle)]
pub extern "C" fn chi_square_quantile(p: f64, degrees_of_freedom: f64) -> f64 {
    if !degrees_of_freedom.is_finite() || degrees_of_freedom <= 0.0 {
        return f64::NAN;
    }
    2.0 * gamma_quantile(p, 0.5 * degrees_of_freedom)
}

/// Clears the strata.
#[unsafe(no_mangle)]
pub extern "C" fn standardize_reset() {
    unsafe { SUMS = EMPTY };
}

/// Adds stratum `index`, in turn from 0: the study's events and people, the reference's events and people. Returns 1, or
/// 0 for a stratum out of turn or a count not finite and non-negative. The reference's events may be NaN where only
/// direct standardization is read. There is no limit on the number of strata.
#[unsafe(no_mangle)]
pub extern "C" fn standardize_set_stratum(
    index: u32,
    events: f64,
    people: f64,
    reference_events: f64,
    reference_people: f64,
) -> u32 {
    let mut sums = unsafe { SUMS };
    let counted = |v: f64| v.is_finite() && v >= 0.0;
    if index as usize != sums.count
        || !counted(events)
        || !counted(people)
        || !counted(reference_people)
        || !(reference_events.is_nan() || counted(reference_events))
    {
        return 0;
    }
    // Direct: a stratum the reference weights needs people here; one it gives no weight is left out.
    if reference_people > 0.0 {
        if people > 0.0 {
            sums.weighted += reference_people * events / people;
            sums.weighted_variance += reference_people * reference_people * events / (people * people);
            sums.largest = sums.largest.max(reference_people / people);
        } else {
            sums.direct_readable = false;
        }
    }
    sums.reference_people += reference_people;
    // Indirect: the reference's rate is needed wherever there are people here.
    if reference_events.is_nan() {
        sums.indirect_readable = false;
    } else if people > 0.0 {
        if reference_people > 0.0 {
            sums.expected += people * reference_events / reference_people;
        } else {
            sums.indirect_readable = false;
        }
    }
    sums.observed += events;
    sums.count += 1;
    unsafe { SUMS = sums };
    1
}

fn sums(count: u32) -> Option<Sums> {
    let sums = unsafe { SUMS };
    (count > 0 && count as usize == sums.count).then_some(sums)
}

/// (DSR, Var, w_M) per person, or None.
fn direct(count: u32) -> Option<(f64, f64, f64)> {
    let s = sums(count)?;
    if !s.direct_readable || !(s.reference_people > 0.0) {
        return None;
    }
    let t = s.reference_people;
    Some((s.weighted / t, s.weighted_variance / (t * t), s.largest / t))
}

fn alpha_of(level: f64) -> Option<f64> {
    (level.is_finite() && level > 0.0 && level < 1.0).then(|| 1.0 - level)
}

/// The directly standardized rate, per person.
#[unsafe(no_mangle)]
pub extern "C" fn standardize_direct_rate(count: u32) -> f64 {
    direct(count).map_or(f64::NAN, |d| d.0)
}

/// Its variance, each stratum's events as Poisson.
#[unsafe(no_mangle)]
pub extern "C" fn standardize_direct_variance(count: u32) -> f64 {
    direct(count).map_or(f64::NAN, |d| d.1)
}

/// Fay and Feuer's lower bound, `level` a fraction (0.95).
#[unsafe(no_mangle)]
pub extern "C" fn standardize_direct_lower(count: u32, level: f64) -> f64 {
    let (Some((rate, variance, _)), Some(alpha)) = (direct(count), alpha_of(level)) else {
        return f64::NAN;
    };
    if rate == 0.0 || variance == 0.0 {
        return 0.0;
    }
    gamma_quantile(alpha / 2.0, rate * rate / variance) * variance / rate
}

/// Fay and Feuer's upper bound.
#[unsafe(no_mangle)]
pub extern "C" fn standardize_direct_upper(count: u32, level: f64) -> f64 {
    let (Some((rate, variance, largest)), Some(alpha)) = (direct(count), alpha_of(level)) else {
        return f64::NAN;
    };
    let mean = rate + largest;
    let spread = variance + largest * largest;
    if !(mean > 0.0) || !(spread > 0.0) {
        return f64::NAN;
    }
    gamma_quantile(1.0 - alpha / 2.0, mean * mean / spread) * spread / mean
}

/// (observed, expected), or None.
fn indirect(count: u32) -> Option<(f64, f64)> {
    let s = sums(count)?;
    (s.indirect_readable && s.expected > 0.0).then_some((s.observed, s.expected))
}

/// The events expected in the study from the reference's stratum rates.
#[unsafe(no_mangle)]
pub extern "C" fn standardize_expected(count: u32) -> f64 {
    indirect(count).map_or(f64::NAN, |i| i.1)
}

/// The standardized ratio, observed over expected.
#[unsafe(no_mangle)]
pub extern "C" fn standardize_ratio(count: u32) -> f64 {
    indirect(count).map_or(f64::NAN, |(o, e)| o / e)
}

/// The exact Poisson lower bound on the ratio.
#[unsafe(no_mangle)]
pub extern "C" fn standardize_ratio_lower(count: u32, level: f64) -> f64 {
    let (Some((observed, expected)), Some(alpha)) = (indirect(count), alpha_of(level)) else {
        return f64::NAN;
    };
    if libm::floor(observed) != observed {
        return f64::NAN;
    }
    if observed == 0.0 {
        return 0.0;
    }
    chi_square_quantile(alpha / 2.0, 2.0 * observed) / 2.0 / expected
}

/// The exact Poisson upper bound on the ratio.
#[unsafe(no_mangle)]
pub extern "C" fn standardize_ratio_upper(count: u32, level: f64) -> f64 {
    let (Some((observed, expected)), Some(alpha)) = (indirect(count), alpha_of(level)) else {
        return f64::NAN;
    };
    if libm::floor(observed) != observed {
        return f64::NAN;
    }
    chi_square_quantile(1.0 - alpha / 2.0, 2.0 * observed + 2.0) / 2.0 / expected
}

#[cfg(test)]
mod tests {
    use super::*;

    fn near(a: f64, b: f64, rel: f64) -> bool {
        (a - b).abs() <= rel * b.abs().max(1.0e-300)
    }

    fn set(rows: &[[f64; 4]]) -> u32 {
        standardize_reset();
        for (i, r) in rows.iter().enumerate() {
            assert_eq!(standardize_set_stratum(i as u32, r[0], r[1], r[2], r[3]), 1);
        }
        rows.len() as u32
    }

    // A LARGE SHAPE (lab check 84, 2026-12-22): Western Cape's 10,318 rifampicin-resistant records over every sex give a
    // gamma of shape 10,318, and the lower bound was 6e-7 too high. The incomplete gamma's series and continued fraction
    // stopped at 256 terms, and near x = shape they need some multiple of the square root of the shape. scipy 1.18.1:
    // scipy.stats.gamma.ppf and scipy.special.gammaincc.
    #[test]
    fn a_large_shape_is_summed_to_convergence() {
        assert!(near(gamma_quantile(0.025, 10318.0), 10119.860486692005, 1.0e-12), "{}", gamma_quantile(0.025, 10318.0));
        assert!(near(gamma_quantile(0.975, 10318.0), 10518.033805987856, 1.0e-12), "{}", gamma_quantile(0.975, 10318.0));
        for (a, x, q) in [(1.0e4, 9800.0, 0.9777924561860303), (1.0e4, 10200.0, 0.023287322133598794),
            (1.0e5, 99400.0, 0.9712913161806412), (1.0e6, 998000.0, 0.9773038859932632), (1.0e6, 1002000.0, 0.02280409589876984)] {
            let got = crate::regularized_gamma_q(a, x);
            assert!(near(got, q, 1.0e-10), "Q({a}, {x}) = {got}, scipy {q}");
        }
    }

    // A MODERATE SHAPE KEEPS ITS PRECISION (2026-12-23). The large-shape scale switched on at a shape of 10, where Stirling's
    // series cut after its 1/a^7 term leaves about 1/(1188 a^9), 8e-13 at 10: Pool estimates' Cochran's Q p at 20
    // degrees of freedom was 8e-13 off where it had been exact. References from scipy 1.18.1, scipy.special.gammaincc.
    #[test]
    fn a_moderate_shape_keeps_its_precision() {
        for (a, x, q) in [(10_f64, 15_f64, 0.06985366069940986), (10.0, 5.0, 0.9681719426937951), (12.0, 6.0, 0.9799080364605552),
            (12.0, 12.5, 0.4057606888114825), (20.0, 25.0, 0.13357483408565038), (30.0, 30.0, 0.4757169861063199),
            (45.0, 50.0, 0.22104023262544467), (49.5, 40.0, 0.9191878735980902)] {
            let got = crate::regularized_gamma_q(a, x);
            assert!(near(got, q, 2.0e-14), "Q({a}, {x}) = {got}, scipy {q}");
        }
    }

    // Reference values from scipy 1.18.1: scipy.stats.chi2.ppf and scipy.stats.gamma.ppf.
    #[test]
    fn chi_square_quantiles_match_scipy() {
        assert!(near(chi_square_quantile(0.975, 1.0), 5.02388618731489, 1e-12));
        assert!(near(chi_square_quantile(0.025, 10.0), 3.246972780236841, 1e-12));
        assert!(near(chi_square_quantile(0.95, 2.0), 5.99146454710798, 1e-12));
        assert!(near(chi_square_quantile(0.025, 20.0), 9.590777392264867, 1e-12));
        assert!(near(chi_square_quantile(0.975, 22.0), 36.78071208403556, 1e-12));
        assert!(near(gamma_quantile(0.025, 0.05), 5.31566188991436e-33, 1e-9));
        assert!(near(gamma_quantile(0.975, 250.0), 281.9257646721426, 1e-12));
        assert!(chi_square_quantile(1.5, 2.0).is_nan());
        assert_eq!(chi_square_quantile(0.0, 2.0), 0.0);
    }

    #[test]
    fn exact_poisson_interval_for_ten_observed() {
        let _guard = STANDARDIZE_TEST_LOCK.lock().unwrap();
        // One stratum, 10 observed among 1,000 people where the reference has 10 per 1,000: E = 10, SMR 1.
        let n = set(&[[10.0, 1_000.0, 100.0, 10_000.0]]);
        assert!(near(standardize_expected(n), 10.0, 1e-15));
        assert!(near(standardize_ratio(n), 1.0, 1e-15));
        // chi2.ppf(0.025, 20)/2/10 and chi2.ppf(0.975, 22)/2/10.
        assert!(near(standardize_ratio_lower(n, 0.95), 0.4795388696132433, 1e-12));
        assert!(near(standardize_ratio_upper(n, 0.95), 1.839035604201778, 1e-12));
    }

    #[test]
    fn none_observed_has_a_lower_bound_of_zero() {
        let _guard = STANDARDIZE_TEST_LOCK.lock().unwrap();
        let n = set(&[[0.0, 500.0, 30.0, 1_000.0]]);
        assert_eq!(standardize_ratio(n), 0.0);
        assert_eq!(standardize_ratio_lower(n, 0.95), 0.0);
        // -ln(0.025)/15 = chi2.ppf(0.975, 2)/2/15.
        assert!(near(standardize_ratio_upper(n, 0.95), 0.24592529694092904, 1e-12));
    }

    #[test]
    fn direct_rate_and_fay_feuer_bounds_match_scipy() {
        let _guard = STANDARDIZE_TEST_LOCK.lock().unwrap();
        // Three strata; reference people 2,000, 5,000 and 3,000.
        let n = set(&[[4.0, 1_000.0, f64::NAN, 2_000.0], [30.0, 3_000.0, f64::NAN, 5_000.0], [60.0, 1_500.0, f64::NAN, 3_000.0]]);
        // 0.2*0.004 + 0.5*0.01 + 0.3*0.04 = 0.0178.
        assert!(near(standardize_direct_rate(n), 0.0178, 1e-14));
        // 0.04*4/1e6 + 0.25*30/9e6 + 0.09*60/2.25e6.
        let variance = 0.04 * 4.0 / 1.0e6 + 0.25 * 30.0 / 9.0e6 + 0.09 * 60.0 / 2.25e6;
        assert!(near(standardize_direct_variance(n), variance, 1e-14));
        // scipy.stats.gamma.ppf(0.025, a=y*y/v, scale=v/y); gamma.ppf(0.975, a=(y+wm)**2/(v+wm**2), scale=(v+wm**2)/(y+wm)),
        // wm = 0.3/1500.
        assert!(near(standardize_direct_lower(n, 0.95), 0.01437335767724225, 1e-10));
        assert!(near(standardize_direct_upper(n, 0.95), 0.021808820699769943, 1e-10));
    }

    #[test]
    fn a_weighted_stratum_with_no_people_gives_no_direct_rate() {
        let _guard = STANDARDIZE_TEST_LOCK.lock().unwrap();
        let n = set(&[[4.0, 1_000.0, f64::NAN, 2_000.0], [0.0, 0.0, f64::NAN, 5_000.0]]);
        assert!(standardize_direct_rate(n).is_nan());
        // A stratum the reference gives no weight is left out.
        let n = set(&[[4.0, 1_000.0, f64::NAN, 2_000.0], [0.0, 0.0, f64::NAN, 0.0]]);
        assert!(near(standardize_direct_rate(n), 0.004, 1e-15));
    }

    #[test]
    fn no_events_give_a_rate_of_zero_a_lower_bound_of_zero_and_an_upper_from_the_largest_weight() {
        let _guard = STANDARDIZE_TEST_LOCK.lock().unwrap();
        let n = set(&[[0.0, 1_000.0, f64::NAN, 2_000.0], [0.0, 3_000.0, f64::NAN, 5_000.0], [0.0, 1_500.0, f64::NAN, 3_000.0]]);
        assert_eq!(standardize_direct_rate(n), 0.0);
        assert_eq!(standardize_direct_lower(n, 0.95), 0.0);
        // gamma.ppf(0.975, 1) * w_M, w_M = 0.3/1500.
        assert!(near(standardize_direct_upper(n, 0.95), 0.0007377758908227871, 1e-12));
    }

    #[test]
    fn any_number_of_strata_is_read() {
        let _guard = STANDARDIZE_TEST_LOCK.lock().unwrap();
        // 2,000 strata, each 1 event in 100 people, the reference 1 in 100: the rate is 0.01 and the ratio 1.
        standardize_reset();
        for i in 0..2_000u32 {
            assert_eq!(standardize_set_stratum(i, 1.0, 100.0, 1.0, 100.0), 1);
        }
        assert!(near(standardize_direct_rate(2_000), 0.01, 1e-12));
        assert!(near(standardize_expected(2_000), 2_000.0, 1e-12));
        assert!(near(standardize_ratio(2_000), 1.0, 1e-12));
        // chi2.ppf(0.025, 4000)/2/2000 and chi2.ppf(0.975, 4002)/2/2000.
        assert!(near(standardize_ratio_lower(2_000, 0.95), 0.9566493548128152, 1e-10));
        assert!(near(standardize_ratio_upper(2_000, 0.95), 1.044808719722914, 1e-10));
        assert!(standardize_direct_rate(1_999).is_nan(), "a count other than the strata set is refused");
    }

    #[test]
    fn events_not_whole_have_no_exact_interval_and_a_reference_with_no_people_has_no_rate() {
        let _guard = STANDARDIZE_TEST_LOCK.lock().unwrap();
        let n = set(&[[2.5, 1_000.0, 10.0, 1_000.0]]);
        assert!(near(standardize_ratio(n), 0.25, 1e-15));
        assert!(standardize_ratio_lower(n, 0.95).is_nan());
        assert!(standardize_ratio_upper(n, 0.95).is_nan());
        // People here in a stratum where the reference has none: no rate to apply.
        let n = set(&[[1.0, 100.0, 5.0, 1_000.0], [1.0, 100.0, 0.0, 0.0]]);
        assert!(standardize_ratio(n).is_nan());
        // People in neither: left out.
        let n = set(&[[1.0, 100.0, 5.0, 1_000.0], [0.0, 0.0, 0.0, 0.0]]);
        assert!(near(standardize_ratio(n), 2.0, 1e-15));
        // A level of 0 or 1 is no interval.
        assert!(standardize_ratio_upper(n, 1.0).is_nan());
        assert!(standardize_direct_lower(n, 0.0).is_nan());
    }

    #[test]
    fn strata_out_of_turn_or_not_counts_are_refused() {
        let _guard = STANDARDIZE_TEST_LOCK.lock().unwrap();
        standardize_reset();
        assert_eq!(standardize_set_stratum(1, 1.0, 1.0, 1.0, 1.0), 0);
        assert_eq!(standardize_set_stratum(0, -1.0, 1.0, 1.0, 1.0), 0);
        assert_eq!(standardize_set_stratum(0, 1.0, f64::NAN, 1.0, 1.0), 0);
        assert!(standardize_direct_rate(0).is_nan());
        // Indirect needs the reference's events.
        let n = set(&[[4.0, 1_000.0, f64::NAN, 2_000.0]]);
        assert!(standardize_ratio(n).is_nan());
        assert!(standardize_direct_lower(n, 1.5).is_nan());
    }
}
