//! Design-based estimates for a survey (stat-1, 0.237): a weighted mean or proportion and a total, with Taylor-linearized
//! standard errors under a stratified cluster design, clusters taken as drawn with replacement, no finite population
//! correction (the practitioner, 2026-12-23).
//!
//! Each row carries its value, its weight, its stratum and its cluster, the stratum and cluster as codes 0, 1, 2, ... A
//! cluster is one stratum's: the caller codes (stratum, cluster) pairs, so a cluster label used in two strata is two
//! clusters. No cluster declared, each row is its own; no stratum declared, the rows are one stratum.
//!
//! - Mean: ybar = sum w y / sum w; each row's score z = w (y - ybar) / sum w. Total: Y = sum w y; z = w y.
//! - A RATIO OF EVENTS TO UNITS (Rate under a design, data-2, 2026-12-27): each row also carries its units x, and
//!   R = sum w y / sum w x, z = w (y - R x) / sum w x. A mean is the ratio over units of 1, and with no units given the
//!   kernel reads 1 for each, so the mean's figures are the ratio's to the last bit. Its design effect divides by
//!   sum w (y - R x)^2 / sum w / (n - 1) / xbar^2, xbar = sum w x / sum w, which is the mean's at x = 1 and svy
//!   2026.1.1's for a ratio.
//! - Each cluster's score total t_c = sum of its rows' z. A stratum h of n_h >= 2 clusters adds
//!   n_h / (n_h - 1) * sum_c (t_c - tbar_h)^2.
//! - A STRATUM OF ONE CLUSTER IS CENTRED ON THE GRAND MEAN and flagged (the practitioner, 2026-12-23): it adds
//!   (t_c - tbar)^2 with tbar the sum of every cluster's t over the number of clusters in all strata, and no n/(n-1).
//!   This is R survey's options(survey.lonely.psu = "adjust") and svy's Singleton "center"; the rule centres a cluster
//!   whose own stratum gives no mean to centre on, where skipping it would narrow the interval.
//! - Degrees of freedom: clusters less strata, counting those that hold a row of weight above 0. The interval:
//!   estimate +- t(df) se.
//! - A GROUP IS ESTIMATED WITHIN THE WHOLE DESIGN (stat-1, 2026-12-24): its rows carry their weights and every other row
//!   weight 0, so each cluster is still counted in the variance, the ones holding none of the group as a 0. Its degrees
//!   of freedom and its n are the group's own: the clusters and strata holding it, and its rows. svy 2026.1.1 estimates
//!   a group, its `by`, the same way, to the same figures.
//! - The design effect: the variance over simple random sampling's from the same rows,
//!   sum w (y - ybar)^2 / sum w / (n - 1), n the rows of weight above 0, as svy's deff "wr" is.
//! - A PROPORTION NEAR 0 OR 1 TAKES KORN AND GRAUBARD'S INTERVAL (Survey Methodology 1998), as NCHS applies it: the
//!   effective size n_e = p (1 - p) / se^2, the sample size over the design effect; adjusted to
//!   n* = min(n, n_e (t(n - 1) / t(df))^2); then Clopper-Pearson at x = p n* out of n*, by the beta quantile. Where p is
//!   0 or 1, n_e = n (a design effect of 1) and is adjusted the same way, as NCHS's macro does and svy follows (lab check
//!   89, 2026-12-24: n* = n here had given an upper bound of 14.25% where svy gives 15.43%). Where se is 0 and p is
//!   between, the interval is p to p, as svy gives. Lower 0 at x = 0, upper 1 at x = n*.
//!
//! - A CONTRAST OF TWO GROUPS (Two-by-two under a design, data-2, 2026-12-27): each row's group, 1 exposed, 0 unexposed,
//!   -1 in neither, and its outcome 0 or 1. Each group's risk p_g = sum w y / sum w over the group, its score
//!   s_g = w (y - p_g) / sum w over the group's rows, 0 elsewhere. The risk difference takes s_1 - s_0; the log risk
//!   ratio s_1 / p_1 - s_0 / p_0; the log odds ratio s_1 / (p_1 (1 - p_1)) - s_0 / (p_0 (1 - p_0)): the delta method
//!   on the two estimates and their covariance, as svy's contrast gives it. Each score's variance is the design's, as
//!   above. Degrees of freedom: the clusters less the strata holding a row of either group. The ratios' intervals are
//!   exp(log +- t se). A ratio is 0 with no interval where a risk it divides is 0, and has no value where it divides by 0.
//!
//! NaN where a figure cannot be read: no rows, a weight negative or not finite, a value not finite, the weights summing
//! to 0, a code outside its count, or no degrees of freedom for an interval.

#[cfg(target_arch = "wasm32")]
const PAGE: usize = 65_536;
/// Values a row carries at `survey_ptr(0)`: value, weight, stratum code, cluster code.
pub const PER_ROW: usize = 4;
/// Values the result carries at `survey_ptr(1)`, in the order of `Out`.
pub const RESULT: usize = 18;
/// Working values per cluster: its stratum, its two score totals, and 1 where a row of weight above 0 is in it.
const SLOTS: usize = 4;

pub const ERR_NOT_PREPARED: i32 = -1;
pub const ERR_ROW: i32 = -2;
pub const ERR_CODE: i32 = -3;
pub const ERR_NO_WEIGHT: i32 = -4;
pub const ERR_SETTINGS: i32 = -5;
pub const ERR_NO_DENOMINATOR: i32 = -6;

/// Where each figure sits in the result.
pub enum Out {
    Mean = 0,
    MeanSe = 1,
    MeanLower = 2,
    MeanUpper = 3,
    Total = 4,
    TotalSe = 5,
    TotalLower = 6,
    TotalUpper = 7,
    DegreesOfFreedom = 8,
    Strata = 9,
    Clusters = 10,
    LonelyStrata = 11,
    Rows = 12,
    WeightSum = 13,
    DesignEffect = 14,
    EffectiveSize = 15,
    ProportionLower = 16,
    ProportionUpper = 17,
}

static mut BASE: usize = 0;
static mut CAPACITY: usize = 0;
static mut ROWS: usize = 0;
static mut STRATA: usize = 0;
static mut CLUSTERS: usize = 0;

#[cfg(test)]
pub static SURVEY_TEST_LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());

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

/// Room for `rows` rows in `strata` strata and `clusters` clusters: the rows at `survey_ptr(0)`, the result at
/// `survey_ptr(1)`, and the clusters' and strata's working sums after it. 1, or 0 where there are none or memory could
/// not be had.
#[unsafe(no_mangle)]
pub extern "C" fn survey_prepare(rows: u32, strata: u32, clusters: u32) -> u32 {
    let (r, s, c) = (rows as u128, strata as u128, clusters as u128);
    // Rows; the result; per cluster its SLOTS; per stratum its cluster counts and sums.
    // ... and each row's units, at survey_ptr(2), last.
    if !crate::fits((r * PER_ROW as u128 + RESULT as u128 + c * SLOTS as u128 + s * 5 + r) * 8) {
        return 0;
    }
    unsafe {
        ROWS = 0;
        STRATA = 0;
        CLUSTERS = 0;
    }
    let (r, s, c) = (rows as usize, strata as usize, clusters as usize);
    if r == 0 || s == 0 || c == 0 || !grow((r * PER_ROW + RESULT + c * SLOTS + s * 5 + r) * 8) {
        return 0;
    }
    unsafe {
        ROWS = r;
        STRATA = s;
        CLUSTERS = c;
    }
    1
}

/// Where the rows (0), the result (1) or each row's units (2) are.
#[unsafe(no_mangle)]
pub extern "C" fn survey_ptr(which: u32) -> usize {
    unsafe {
        BASE + match which {
            0 => 0,
            1 => ROWS * PER_ROW * 8,
            _ => (ROWS * PER_ROW + RESULT + CLUSTERS * SLOTS + STRATA * 5) * 8,
        }
    }
}

/// The estimates at `level` per cent (e.g. 95), from the rows set at `survey_ptr(0)`. The number of rows read, or a
/// negative code.
#[unsafe(no_mangle)]
pub extern "C" fn survey_run(level: f64) -> i32 {
    run_entry(level, false)
}

/// The ratio of each row's value to its units at `survey_ptr(2)`, under the design: as `survey_run`.
#[unsafe(no_mangle)]
pub extern "C" fn survey_run_ratio(level: f64) -> i32 {
    run_entry(level, true)
}

fn run_entry(level: f64, with_units: bool) -> i32 {
    let (rows, strata, clusters) = unsafe { (ROWS, STRATA, CLUSTERS) };
    if rows == 0 {
        return ERR_NOT_PREPARED;
    }
    if !(level > 0.0 && level < 100.0) {
        return ERR_SETTINGS;
    }
    let input = unsafe { core::slice::from_raw_parts(BASE as *const f64, rows * PER_ROW) };
    let rest = unsafe {
        core::slice::from_raw_parts_mut((BASE + rows * PER_ROW * 8) as *mut f64, RESULT + clusters * SLOTS + strata * 5)
    };
    let (result, work) = rest.split_at_mut(RESULT);
    let units = if with_units {
        Some(unsafe { core::slice::from_raw_parts(survey_ptr(2) as *const f64, rows) })
    } else {
        None
    };
    match estimate_ratio(input, units, strata, clusters, level, result, work) {
        Ok(()) => rows as i32,
        Err(code) => {
            result.iter_mut().for_each(|v| *v = f64::NAN);
            code
        }
    }
}

fn code_of(v: f64, count: usize) -> Option<usize> {
    if v.is_finite() && v >= 0.0 && v == libm::floor(v) && (v as usize) < count { Some(v as usize) } else { None }
}

/// The estimates into `result`; `work` holds per cluster its stratum, its mean and total score sums and whether a row of
/// weight above 0 is in it, per stratum its cluster count and the sums of its clusters' two scores and their squares.
pub fn estimate(input: &[f64], strata: usize, clusters: usize, level: f64, result: &mut [f64], work: &mut [f64]) -> Result<(), i32> {
    estimate_ratio(input, None, strata, clusters, level, result, work)
}

/// The ratio of the rows' values to their `units` (1 each where none are given) under the design; as `estimate`, the
/// mean's figures holding the ratio. ERR_NO_DENOMINATOR where the weighted units add up to 0.
pub fn estimate_ratio(input: &[f64], units: Option<&[f64]>, strata: usize, clusters: usize, level: f64, result: &mut [f64], work: &mut [f64]) -> Result<(), i32> {
    let rows = input.len() / PER_ROW;
    let unit = |i: usize| units.map_or(1.0, |x| x[i]);
    let (cluster_work, stratum_work) = work.split_at_mut(clusters * SLOTS);
    cluster_work.iter_mut().for_each(|v| *v = 0.0);
    stratum_work.iter_mut().for_each(|v| *v = 0.0);
    for c in 0..clusters {
        cluster_work[c * SLOTS] = f64::NAN;
    }
    // FIRST PASS: the sums the estimates need, and each cluster's stratum, which must be one.
    let (mut weight_sum, mut weighted, mut weighted_units, mut positive) = (0.0_f64, 0.0_f64, 0.0_f64, 0usize);
    for i in 0..rows {
        let row = &input[i * PER_ROW..(i + 1) * PER_ROW];
        let (y, w, x) = (row[0], row[1], unit(i));
        if !y.is_finite() || !w.is_finite() || w < 0.0 || !x.is_finite() || x < 0.0 {
            return Err(ERR_ROW);
        }
        let (Some(h), Some(c)) = (code_of(row[2], strata), code_of(row[3], clusters)) else { return Err(ERR_CODE) };
        let held = cluster_work[c * SLOTS];
        if held.is_nan() {
            cluster_work[c * SLOTS] = h as f64;
        } else if held as usize != h {
            return Err(ERR_CODE);
        }
        weight_sum += w;
        weighted += w * y;
        weighted_units += w * x;
        if w > 0.0 {
            positive += 1;
            cluster_work[c * SLOTS + 3] = 1.0;
        }
    }
    if !(weight_sum > 0.0) {
        return Err(ERR_NO_WEIGHT);
    }
    if !(weighted_units > 0.0) {
        return Err(ERR_NO_DENOMINATOR);
    }
    let mean = weighted / weighted_units;
    // SECOND PASS: each cluster's score totals, for the mean and for the total; and the spread simple random sampling sees.
    let mut spread = 0.0_f64;
    for i in 0..rows {
        let row = &input[i * PER_ROW..(i + 1) * PER_ROW];
        let (y, w, c, x) = (row[0], row[1], row[3] as usize, unit(i));
        cluster_work[c * SLOTS + 1] += w * (y - mean * x) / weighted_units;
        cluster_work[c * SLOTS + 2] += w * y;
        spread += w * (y - mean * x) * (y - mean * x);
    }
    // EACH STRATUM'S CLUSTERS: their count, and the sums of their two scores; a cluster no row named is not counted.
    // The fifth of a stratum's sums counts its clusters holding a row of weight above 0, for the degrees of freedom.
    let (mut used, mut holding, mut grand_mean_score, mut grand_total_score) = (0usize, 0usize, 0.0_f64, 0.0_f64);
    for c in 0..clusters {
        let h = cluster_work[c * SLOTS];
        if h.is_nan() {
            continue;
        }
        let h = h as usize;
        used += 1;
        stratum_work[h * 5] += 1.0;
        stratum_work[h * 5 + 1] += cluster_work[c * SLOTS + 1];
        stratum_work[h * 5 + 2] += cluster_work[c * SLOTS + 2];
        if cluster_work[c * SLOTS + 3] > 0.0 {
            holding += 1;
            stratum_work[h * 5 + 4] += 1.0;
        }
        grand_mean_score += cluster_work[c * SLOTS + 1];
        grand_total_score += cluster_work[c * SLOTS + 2];
    }
    let used_strata = (0..strata).filter(|&h| stratum_work[h * 5] > 0.0).count();
    let holding_strata = (0..strata).filter(|&h| stratum_work[h * 5 + 4] > 0.0).count();
    let (grand_mean_score, grand_total_score) = (grand_mean_score / used as f64, grand_total_score / used as f64);
    // THE VARIANCE: the deviations of each cluster from its stratum's mean, or from the grand mean where it is alone.
    let (mut mean_variance, mut total_variance, mut lonely) = (0.0_f64, 0.0_f64, 0usize);
    for c in 0..clusters {
        let h = cluster_work[c * SLOTS];
        if h.is_nan() {
            continue;
        }
        let h = h as usize;
        let n_h = stratum_work[h * 5];
        let (t_mean, t_total) = (cluster_work[c * SLOTS + 1], cluster_work[c * SLOTS + 2]);
        if n_h == 1.0 {
            mean_variance += (t_mean - grand_mean_score) * (t_mean - grand_mean_score);
            total_variance += (t_total - grand_total_score) * (t_total - grand_total_score);
        } else {
            let scale = n_h / (n_h - 1.0);
            let (m, t) = (stratum_work[h * 5 + 1] / n_h, stratum_work[h * 5 + 2] / n_h);
            mean_variance += scale * (t_mean - m) * (t_mean - m);
            total_variance += scale * (t_total - t) * (t_total - t);
        }
    }
    for h in 0..strata {
        if stratum_work[h * 5] == 1.0 {
            lonely += 1;
        }
    }
    let df = holding as f64 - holding_strata as f64;
    let alpha = 1.0 - level / 100.0;
    let t = if df > 0.0 { crate::pool::t_quantile_two_sided(alpha, df) } else { f64::NAN };
    let (mean_se, total_se) = (libm::sqrt(mean_variance), libm::sqrt(total_variance));
    result[Out::Mean as usize] = mean;
    result[Out::MeanSe as usize] = mean_se;
    result[Out::MeanLower as usize] = mean - t * mean_se;
    result[Out::MeanUpper as usize] = mean + t * mean_se;
    result[Out::Total as usize] = weighted;
    result[Out::TotalSe as usize] = total_se;
    result[Out::TotalLower as usize] = weighted - t * total_se;
    result[Out::TotalUpper as usize] = weighted + t * total_se;
    result[Out::DegreesOfFreedom as usize] = df;
    result[Out::Strata as usize] = used_strata as f64;
    result[Out::Clusters as usize] = used as f64;
    result[Out::LonelyStrata as usize] = lonely as f64;
    result[Out::Rows as usize] = positive as f64;
    result[Out::WeightSum as usize] = weight_sum;
    let n = positive as f64;
    let xbar = weighted_units / weight_sum;
    let srs = if positive > 1 { spread / weight_sum / (n - 1.0) / (xbar * xbar) } else { f64::NAN };
    result[Out::DesignEffect as usize] = if srs > 0.0 { mean_variance / srs } else { f64::NAN };
    let (effective, lower, upper) = korn_graubard(mean, mean_se, n, df, alpha);
    result[Out::EffectiveSize as usize] = effective;
    result[Out::ProportionLower as usize] = lower;
    result[Out::ProportionUpper as usize] = upper;
    Ok(())
}

/// Where each figure of a contrast sits in the result.
pub enum Contrast {
    RiskExposed = 0,
    RiskUnexposed = 1,
    Difference = 2,
    DifferenceSe = 3,
    DifferenceLower = 4,
    DifferenceUpper = 5,
    Ratio = 6,
    LogRatioSe = 7,
    RatioLower = 8,
    RatioUpper = 9,
    OddsRatio = 10,
    LogOddsSe = 11,
    OddsLower = 12,
    OddsUpper = 13,
    DegreesOfFreedom = 14,
}

/// The contrast between the rows of group 1 and of group 0 at `survey_ptr(2)`, under the design: as `survey_run`.
#[unsafe(no_mangle)]
pub extern "C" fn survey_run_contrast(level: f64) -> i32 {
    let (rows, strata, clusters) = unsafe { (ROWS, STRATA, CLUSTERS) };
    if rows == 0 {
        return ERR_NOT_PREPARED;
    }
    if !(level > 0.0 && level < 100.0) {
        return ERR_SETTINGS;
    }
    let input = unsafe { core::slice::from_raw_parts(BASE as *const f64, rows * PER_ROW) };
    let groups = unsafe { core::slice::from_raw_parts(survey_ptr(2) as *const f64, rows) };
    let rest = unsafe {
        core::slice::from_raw_parts_mut((BASE + rows * PER_ROW * 8) as *mut f64, RESULT + clusters * SLOTS + strata * 5)
    };
    let (result, work) = rest.split_at_mut(RESULT);
    match contrast(input, groups, strata, clusters, level, result, work) {
        Ok(()) => rows as i32,
        Err(code) => {
            result.iter_mut().for_each(|v| *v = f64::NAN);
            code
        }
    }
}

/// The variance under the design of a score per row: each cluster's total from its stratum's mean, n_h / (n_h - 1),
/// or from the grand mean of every cluster's total where its stratum has one. `cluster_work` holds each cluster's
/// stratum at slot 0 (NaN where no row names it); slot 1 is overwritten with the score totals.
fn design_variance(input: &[f64], score: impl Fn(usize) -> f64, cluster_work: &mut [f64], stratum_work: &mut [f64], strata: usize, clusters: usize) -> f64 {
    let rows = input.len() / PER_ROW;
    for c in 0..clusters {
        cluster_work[c * SLOTS + 1] = 0.0;
    }
    for i in 0..rows {
        let c = input[i * PER_ROW + 3] as usize;
        cluster_work[c * SLOTS + 1] += score(i);
    }
    for h in 0..strata {
        stratum_work[h * 5] = 0.0;
        stratum_work[h * 5 + 1] = 0.0;
    }
    let (mut used, mut grand) = (0usize, 0.0_f64);
    for c in 0..clusters {
        let h = cluster_work[c * SLOTS];
        if h.is_nan() {
            continue;
        }
        used += 1;
        stratum_work[h as usize * 5] += 1.0;
        stratum_work[h as usize * 5 + 1] += cluster_work[c * SLOTS + 1];
        grand += cluster_work[c * SLOTS + 1];
    }
    let grand = grand / used as f64;
    let mut variance = 0.0_f64;
    for c in 0..clusters {
        let h = cluster_work[c * SLOTS];
        if h.is_nan() {
            continue;
        }
        let (n_h, t) = (stratum_work[h as usize * 5], cluster_work[c * SLOTS + 1]);
        if n_h == 1.0 {
            variance += (t - grand) * (t - grand);
        } else {
            let m = stratum_work[h as usize * 5 + 1] / n_h;
            variance += n_h / (n_h - 1.0) * (t - m) * (t - m);
        }
    }
    variance
}

/// The risks of groups 1 and 0, their difference, ratio and odds ratio with standard errors and intervals at `level`.
/// `groups[i]` is 1, 0, or -1 for a row in neither. ERR_ROW where a row of a group has an outcome other than 0 or 1;
/// ERR_NO_WEIGHT where a group's weights add up to 0.
pub fn contrast(input: &[f64], groups: &[f64], strata: usize, clusters: usize, level: f64, result: &mut [f64], work: &mut [f64]) -> Result<(), i32> {
    let rows = input.len() / PER_ROW;
    let (cluster_work, stratum_work) = work.split_at_mut(clusters * SLOTS);
    cluster_work.iter_mut().for_each(|v| *v = 0.0);
    stratum_work.iter_mut().for_each(|v| *v = 0.0);
    for c in 0..clusters {
        cluster_work[c * SLOTS] = f64::NAN;
    }
    let (mut w1, mut y1, mut w0, mut y0) = (0.0_f64, 0.0_f64, 0.0_f64, 0.0_f64);
    for i in 0..rows {
        let row = &input[i * PER_ROW..(i + 1) * PER_ROW];
        let (y, w, g) = (row[0], row[1], groups[i]);
        if !w.is_finite() || w < 0.0 || !(g == 1.0 || g == 0.0 || g == -1.0) || (g >= 0.0 && !(y == 0.0 || y == 1.0)) {
            return Err(ERR_ROW);
        }
        let (Some(h), Some(c)) = (code_of(row[2], strata), code_of(row[3], clusters)) else { return Err(ERR_CODE) };
        let held = cluster_work[c * SLOTS];
        if held.is_nan() {
            cluster_work[c * SLOTS] = h as f64;
        } else if held as usize != h {
            return Err(ERR_CODE);
        }
        if g == 1.0 {
            w1 += w;
            y1 += w * y;
        } else if g == 0.0 {
            w0 += w;
            y0 += w * y;
        }
        if g >= 0.0 && w > 0.0 {
            cluster_work[c * SLOTS + 3] = 1.0;
            stratum_work[h * 5 + 4] = 1.0;
        }
    }
    if !(w1 > 0.0) || !(w0 > 0.0) {
        return Err(ERR_NO_WEIGHT);
    }
    let (p1, p0) = (y1 / w1, y0 / w0);
    let holding = (0..clusters).filter(|&c| cluster_work[c * SLOTS + 3] > 0.0).count();
    let holding_strata = (0..strata).filter(|&h| stratum_work[h * 5 + 4] > 0.0).count();
    let df = holding as f64 - holding_strata as f64;
    let t = if df > 0.0 { crate::pool::t_quantile_two_sided(1.0 - level / 100.0, df) } else { f64::NAN };
    let s1 = |i: usize| if groups[i] == 1.0 { input[i * PER_ROW + 1] * (input[i * PER_ROW] - p1) / w1 } else { 0.0 };
    let s0 = |i: usize| if groups[i] == 0.0 { input[i * PER_ROW + 1] * (input[i * PER_ROW] - p0) / w0 } else { 0.0 };
    let difference_se = libm::sqrt(design_variance(input, |i| s1(i) - s0(i), cluster_work, stratum_work, strata, clusters));
    let log_ratio_se = if p1 > 0.0 && p0 > 0.0 {
        libm::sqrt(design_variance(input, |i| s1(i) / p1 - s0(i) / p0, cluster_work, stratum_work, strata, clusters))
    } else {
        f64::NAN
    };
    let inner = |p: f64| p > 0.0 && p < 1.0;
    let log_odds_se = if inner(p1) && inner(p0) {
        libm::sqrt(design_variance(input, |i| s1(i) / (p1 * (1.0 - p1)) - s0(i) / (p0 * (1.0 - p0)), cluster_work, stratum_work, strata, clusters))
    } else {
        f64::NAN
    };
    let difference = p1 - p0;
    let ratio = if p0 > 0.0 { p1 / p0 } else { f64::NAN };
    let odds = if p0 > 0.0 && p0 < 1.0 && p1 < 1.0 { (p1 / (1.0 - p1)) / (p0 / (1.0 - p0)) } else { f64::NAN };
    result[Contrast::RiskExposed as usize] = p1;
    result[Contrast::RiskUnexposed as usize] = p0;
    result[Contrast::Difference as usize] = difference;
    result[Contrast::DifferenceSe as usize] = difference_se;
    result[Contrast::DifferenceLower as usize] = difference - t * difference_se;
    result[Contrast::DifferenceUpper as usize] = difference + t * difference_se;
    result[Contrast::Ratio as usize] = ratio;
    result[Contrast::LogRatioSe as usize] = log_ratio_se;
    result[Contrast::RatioLower as usize] = libm::exp(libm::log(ratio) - t * log_ratio_se);
    result[Contrast::RatioUpper as usize] = libm::exp(libm::log(ratio) + t * log_ratio_se);
    result[Contrast::OddsRatio as usize] = odds;
    result[Contrast::LogOddsSe as usize] = log_odds_se;
    result[Contrast::OddsLower as usize] = libm::exp(libm::log(odds) - t * log_odds_se);
    result[Contrast::OddsUpper as usize] = libm::exp(libm::log(odds) + t * log_odds_se);
    result[Contrast::DegreesOfFreedom as usize] = df;
    Ok(())
}

/// Korn and Graubard's interval for a proportion `p` with design-based `se`, from `n` rows and `df` degrees of
/// freedom, as NCHS applies it. Its adjusted effective size, lower and upper bounds; NaN where `p` is not a proportion
/// or there are no degrees of freedom.
pub fn korn_graubard(p: f64, se: f64, n: f64, df: f64, alpha: f64) -> (f64, f64, f64) {
    if !(p >= 0.0 && p <= 1.0) || !(n >= 1.0) || !(df > 0.0) {
        return (f64::NAN, f64::NAN, f64::NAN);
    }
    let boundary = p == 0.0 || p == 1.0;
    if !boundary && !(se > 0.0) {
        return (n, p, p);
    }
    let raw = if boundary { n } else { p * (1.0 - p) / (se * se) };
    let ratio = if n > 1.0 {
        crate::pool::t_quantile_two_sided(alpha, n - 1.0) / crate::pool::t_quantile_two_sided(alpha, df)
    } else {
        1.0
    };
    let adjusted = raw * ratio * ratio;
    let effective = if adjusted < n { adjusted } else { n };
    let x = p * effective;
    let lower = if x <= 0.0 { 0.0 } else { beta_quantile(alpha / 2.0, x, effective - x + 1.0) };
    let upper = if x >= effective { 1.0 } else { beta_quantile(1.0 - alpha / 2.0, x + 1.0, effective - x) };
    (effective, lower, upper)
}

/// The `q` quantile of a beta(a, b), by bisection on the kernel's regularized incomplete beta.
pub fn beta_quantile(q: f64, a: f64, b: f64) -> f64 {
    if !(q > 0.0 && q < 1.0) || !(a > 0.0) || !(b > 0.0) {
        return f64::NAN;
    }
    let (mut lo, mut hi) = (0.0_f64, 1.0_f64);
    for _ in 0..200 {
        let mid = 0.5 * (lo + hi);
        if crate::surveillance::incomplete_beta(mid, a, b) < q { lo = mid } else { hi = mid }
        if hi - lo <= 1e-16 {
            break;
        }
    }
    0.5 * (lo + hi)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn run(rows: &[[f64; 4]], strata: usize, clusters: usize) -> std::vec::Vec<f64> {
        let input: std::vec::Vec<f64> = rows.iter().flatten().copied().collect();
        let mut result = std::vec![0.0; RESULT];
        let mut work = std::vec![0.0; clusters * SLOTS + strata * 5];
        estimate(&input, strata, clusters, 95.0, &mut result, &mut work).expect("estimates");
        result
    }
    fn close(a: f64, b: f64, tol: f64, what: &str) {
        assert!((a - b).abs() <= tol * b.abs().max(1.0), "{what}: {a} against {b}");
    }
    // Stratum A: clusters a1, a2, a3; stratum B: one cluster, b1. Columns: value, weight, stratum, cluster.
    const LONELY: [[f64; 4]; 8] = [
        [1., 1., 0., 0.], [0., 2., 0., 0.], [1., 1., 0., 1.], [1., 1., 0., 1.],
        [0., 2., 0., 2.], [0., 1., 0., 2.], [1., 3., 1., 3.], [0., 1., 1., 3.],
    ];
    // Two strata of three clusters each.
    const TWO: [[f64; 4]; 12] = [
        [1., 1., 0., 0.], [0., 2., 0., 0.], [1., 1., 0., 1.], [1., 1., 0., 1.], [0., 2., 0., 2.], [0., 1., 0., 2.],
        [1., 3., 1., 3.], [0., 1., 1., 3.], [0., 2., 1., 4.], [0., 2., 1., 4.], [0., 1., 1., 5.], [1., 1., 1., 5.],
    ];

    #[test]
    fn a_stratum_of_one_cluster_is_centred_on_the_grand_mean_and_counted() {
        // svy 2026.1.1, Singleton "center", and R survey's "adjust" worked by hand: the same figures.
        let r = run(&LONELY, 2, 4);
        close(r[Out::Mean as usize], 0.5, 1e-15, "mean");
        close(r[Out::MeanSe as usize], 0.19982631347136331, 1e-12, "se of the mean");
        close(r[Out::MeanLower as usize], -0.35978323313333305, 1e-10, "lower");
        close(r[Out::MeanUpper as usize], 1.359783233133333, 1e-10, "upper");
        close(r[Out::Total as usize], 6.0, 1e-15, "total");
        close(r[Out::TotalSe as usize], 2.29128784747792, 1e-12, "se of the total");
        close(r[Out::TotalLower as usize], -3.85861591159264, 1e-10, "total lower");
        assert_eq!(r[Out::DegreesOfFreedom as usize], 2.0);
        assert_eq!(r[Out::LonelyStrata as usize], 1.0);
        assert_eq!(r[Out::Clusters as usize], 4.0);
        assert_eq!(r[Out::Strata as usize], 2.0);
    }

    #[test]
    fn two_strata_of_three_clusters() {
        let r = run(&TWO, 2, 6);
        close(r[Out::Mean as usize], 0.3888888888888889, 1e-15, "mean");
        close(r[Out::MeanSe as usize], 0.18546789120461254, 1e-12, "se of the mean");
        close(r[Out::MeanLower as usize], -0.12605252981751452, 1e-10, "lower");
        close(r[Out::TotalSe as usize], 3.1622776601683795, 1e-12, "se of the total");
        close(r[Out::TotalLower as usize], -1.7798903308508294, 1e-10, "total lower");
        assert_eq!(r[Out::DegreesOfFreedom as usize], 4.0);
        assert_eq!(r[Out::LonelyStrata as usize], 0.0);
    }

    #[test]
    fn a_proportion_takes_korn_and_graubards_interval() {
        // svy 2026.1.1, ci_method "korn-graubard", which follows NCHS's SAS macro.
        let r = run(&TWO, 2, 6);
        close(r[Out::ProportionLower as usize], 0.03778326640682512, 1e-9, "KG lower");
        close(r[Out::ProportionUpper as usize], 0.8707566594098226, 1e-9, "KG upper");
        let r = run(&LONELY, 2, 4);
        close(r[Out::ProportionLower as usize], 0.010332636319791932, 1e-9, "KG lower, lonely");
        close(r[Out::ProportionUpper as usize], 0.989667363680208, 1e-9, "KG upper, lonely");
    }

    #[test]
    fn a_proportion_of_none_or_all_takes_its_rows_adjusted_for_the_degrees_of_freedom() {
        // svy 2026.1.1, ci_method "korn-graubard", which follows NCHS's macro: n_e = n at p = 0 or 1, then
        // n* = min(n, n (t(n - 1) / t(df))^2). Found by lab check 89, where n* = n had narrowed a bound.
        let mut none = TWO;
        none.iter_mut().for_each(|r| r[0] = 0.0);
        let r = run(&none, 2, 6);
        assert_eq!(r[Out::ProportionLower as usize], 0.0);
        assert!(r[Out::EffectiveSize as usize] < 12.0, "effective {}", r[Out::EffectiveSize as usize]);
        close(r[Out::ProportionUpper as usize], 1.0 - 0.613136910808538, 1e-9, "upper for none");
        let mut all = TWO;
        all.iter_mut().for_each(|r| r[0] = 1.0);
        let r = run(&all, 2, 6);
        assert_eq!(r[Out::ProportionUpper as usize], 1.0);
        close(r[Out::ProportionLower as usize], 0.613136910808538, 1e-9, "lower for all");
    }

    #[test]
    fn a_proportion_with_no_variance_is_its_own_interval() {
        // Every cluster one 1 and one 0 of equal weight: p = 0.5, se 0, and svy's interval 0.5 to 0.5.
        let rows = [[1., 1., 0., 0.], [0., 1., 0., 0.], [1., 1., 0., 1.], [0., 1., 0., 1.],
                    [1., 1., 1., 2.], [0., 1., 1., 2.], [1., 1., 1., 3.], [0., 1., 1., 3.]];
        let r = run(&rows, 2, 4);
        assert_eq!(r[Out::MeanSe as usize], 0.0);
        assert_eq!((r[Out::ProportionLower as usize], r[Out::ProportionUpper as usize]), (0.5, 0.5));
    }

    #[test]
    fn the_effective_size_never_exceeds_the_rows() {
        // Weights that make the design more precise than simple random sampling: the effective size is capped at n.
        let rows: std::vec::Vec<[f64; 4]> = (0..40).map(|i| [((i % 2) as f64), 1.0, (i / 20) as f64, (i / 2) as f64]).collect();
        let r = run(&rows, 2, 20);
        assert!(r[Out::EffectiveSize as usize] <= 40.0 + 1e-12, "effective {}", r[Out::EffectiveSize as usize]);
    }

    #[test]
    fn the_design_effect_is_svys() {
        // svy 2026.1.1, deff "wr": the variance over sum w (y - ybar)^2 / sum w / (n - 1).
        close(run(&LONELY, 2, 4)[Out::DesignEffect as usize], 1.1180555555555558, 1e-12, "deff, lonely");
        close(run(&TWO, 2, 6)[Out::DesignEffect as usize], 1.5921516754850094, 1e-12, "deff, two strata");
    }

    // LONELY's rows with a group, x y x y x x y x, and an age each: 30 40 55 20 61 33 47 29.
    const GROUP: [bool; 8] = [true, false, true, false, true, true, false, true];
    const AGE: [f64; 8] = [30., 40., 55., 20., 61., 33., 47., 29.];
    /// A group's rows keep their weights, every other row weighs 0: the whole design, the group's estimate.
    fn within(rows: &[[f64; 4]; 8], keep: bool, value: Option<&[f64; 8]>) -> std::vec::Vec<f64> {
        let held: std::vec::Vec<[f64; 4]> = rows.iter().enumerate().map(|(i, r)| {
            let y = value.map_or(r[0], |v| v[i]);
            [if GROUP[i] == keep { y } else { 0.0 }, if GROUP[i] == keep { r[1] } else { 0.0 }, r[2], r[3]]
        }).collect();
        run(&held, 2, 4)
    }

    #[test]
    fn a_group_is_estimated_within_the_whole_design() {
        // svy 2026.1.1, `by="g"`: the group's se from every cluster, its degrees of freedom and n its own.
        let x = within(&LONELY, true, None);
        close(x[Out::Mean as usize], 1.0 / 3.0, 1e-15, "x mean");
        close(x[Out::MeanSe as usize], 0.2832788618662658, 1e-12, "x se");
        close(x[Out::DesignEffect as usize], 1.444444444444444, 1e-12, "x deff");
        assert_eq!(x[Out::DegreesOfFreedom as usize], 2.0);
        assert_eq!(x[Out::Rows as usize], 5.0);
        close(x[Out::ProportionLower as usize], 3.362184549950862e-05, 1e-9, "x KG lower");
        close(x[Out::ProportionUpper as usize], 0.9941942873164232, 1e-9, "x KG upper");
        let y = within(&LONELY, false, None);
        close(y[Out::MeanSe as usize], 0.3042903097250923, 1e-12, "y se");
        // Group y has no row in cluster a3: three clusters in two strata, one degree of freedom, where the design has two.
        assert_eq!(y[Out::DegreesOfFreedom as usize], 1.0);
        assert!((y[Out::ProportionLower as usize] - 1.6338068906879204e-09).abs() < 1e-12, "y KG lower {}", y[Out::ProportionLower as usize]);
        // The lonely stratum is the design's: B has one cluster whichever group is estimated.
        assert_eq!(y[Out::LonelyStrata as usize], 1.0);
    }

    #[test]
    fn a_number_within_a_group() {
        let all: std::vec::Vec<[f64; 4]> = LONELY.iter().enumerate().map(|(i, r)| [AGE[i], r[1], r[2], r[3]]).collect();
        let r = run(&all, 2, 4);
        close(r[Out::Mean as usize], 42.5, 1e-14, "age mean");
        close(r[Out::MeanSe as usize], 3.4798527267687636, 1e-12, "age se");
        close(r[Out::DesignEffect as usize], 0.5501284478096268, 1e-12, "age deff");
        let x = within(&LONELY, true, Some(&AGE));
        close(x[Out::Mean as usize], 44.833333333333336, 1e-14, "x age mean");
        close(x[Out::MeanSe as usize], 5.870844997754097, 1e-12, "x age se");
        close(x[Out::MeanLower as usize], 19.573126077810695, 1e-10, "x age lower");
        close(x[Out::DesignEffect as usize], 0.6688077378011348, 1e-12, "x age deff");
        let y = within(&LONELY, false, Some(&AGE));
        close(y[Out::MeanSe as usize], 4.773576964608096, 1e-12, "y age se");
        close(y[Out::MeanLower as usize], -20.487379569531143, 1e-9, "y age lower, one degree of freedom");
    }

    // LONELY's design with counts out of a denominator per row: events Y of units X.
    const Y: [f64; 8] = [1., 0., 2., 1., 0., 1., 3., 0.];
    const X: [f64; 8] = [2., 1., 3., 1., 2., 2., 4., 1.];
    fn ratio(keep: Option<bool>) -> std::vec::Vec<f64> {
        let held = |i: usize| keep.map_or(true, |k| GROUP[i] == k);
        let input: std::vec::Vec<f64> = LONELY.iter().enumerate()
            .flat_map(|(i, r)| [if held(i) { Y[i] } else { 0.0 }, if held(i) { r[1] } else { 0.0 }, r[2], r[3]]).collect();
        let x: std::vec::Vec<f64> = (0..8).map(|i| if held(i) { X[i] } else { 0.0 }).collect();
        let mut result = std::vec![0.0; RESULT];
        let mut work = std::vec![0.0; 4 * SLOTS + 2 * 5];
        estimate_ratio(&input, Some(&x), 2, 4, 95.0, &mut result, &mut work).expect("estimates");
        result
    }

    #[test]
    fn a_ratio_of_events_to_units_is_svys() {
        // svy 2026.1.1, estimation.ratio("y", "x", deff="wr"), Singleton "center": the whole design and each group.
        let r = ratio(None);
        close(r[Out::Mean as usize], 0.5185185185185185, 1e-15, "ratio");
        close(r[Out::MeanSe as usize], 0.12964958730392717, 1e-12, "se of the ratio");
        close(r[Out::MeanLower as usize], -0.039318632205614934, 1e-10, "lower");
        close(r[Out::MeanUpper as usize], 1.076355669242652, 1e-10, "upper");
        close(r[Out::DesignEffect as usize], 1.1990144193894772, 1e-12, "deff");
        assert_eq!(r[Out::DegreesOfFreedom as usize], 2.0);
        close(r[Out::Total as usize], 14.0, 1e-15, "weighted total of the events");
        let x = ratio(Some(true));
        close(x[Out::Mean as usize], 1.0 / 3.0, 1e-15, "x ratio");
        close(x[Out::MeanSe as usize], 0.14958791130929178, 1e-12, "x se");
        close(x[Out::DesignEffect as usize], 0.9666666666666667, 1e-12, "x deff");
        assert_eq!(x[Out::Rows as usize], 5.0);
        let y = ratio(Some(false));
        close(y[Out::Mean as usize], 2.0 / 3.0, 1e-15, "y ratio");
        close(y[Out::MeanSe as usize], 0.12171612389003691, 1e-12, "y se");
        close(y[Out::DesignEffect as usize], 0.8333333333333338, 1e-12, "y deff");
        assert_eq!(y[Out::DegreesOfFreedom as usize], 1.0);
        close(y[Out::MeanUpper as usize], 2.2132166565070794, 1e-9, "y upper, one degree of freedom");
    }

    #[test]
    fn a_mean_is_the_ratio_over_units_of_one_to_the_last_bit() {
        // No denominator given, every row's is 1: the mean's figures are the ratio's exactly, not within a tolerance.
        let input: std::vec::Vec<f64> = LONELY.iter().flatten().copied().collect();
        let ones = [1.0_f64; 8];
        let (mut a, mut b) = (std::vec![0.0; RESULT], std::vec![0.0; RESULT]);
        let mut work = std::vec![0.0; 4 * SLOTS + 2 * 5];
        estimate(&input, 2, 4, 95.0, &mut a, &mut work).expect("mean");
        estimate_ratio(&input, Some(&ones), 2, 4, 95.0, &mut b, &mut work).expect("ratio");
        for (i, (p, q)) in a.iter().zip(&b).enumerate() {
            assert!(p.to_bits() == q.to_bits(), "figure {i}: {p} against {q}");
        }
    }

    #[test]
    fn a_denominator_that_cannot_be_read_is_refused() {
        let input: std::vec::Vec<f64> = LONELY.iter().flatten().copied().collect();
        let mut result = std::vec![0.0; RESULT];
        let mut work = std::vec![0.0; 4 * SLOTS + 2 * 5];
        let mut x = X;
        x[2] = -1.0;
        assert_eq!(estimate_ratio(&input, Some(&x), 2, 4, 95.0, &mut result, &mut work), Err(ERR_ROW));
        let zero = [0.0_f64; 8];
        assert_eq!(estimate_ratio(&input, Some(&zero), 2, 4, 95.0, &mut result, &mut work), Err(ERR_NO_DENOMINATOR));
    }

    #[test]
    fn the_wasm_entry_reads_its_denominators() {
        let _guard = SURVEY_TEST_LOCK.lock().unwrap();
        assert_eq!(survey_prepare(8, 2, 4), 1);
        let input = unsafe { core::slice::from_raw_parts_mut(survey_ptr(0) as *mut f64, 8 * PER_ROW) };
        input.copy_from_slice(&LONELY.iter().enumerate()
            .flat_map(|(i, r)| [Y[i], r[1], r[2], r[3]]).collect::<std::vec::Vec<f64>>());
        let x = unsafe { core::slice::from_raw_parts_mut(survey_ptr(2) as *mut f64, 8) };
        x.copy_from_slice(&X);
        assert_eq!(survey_run_ratio(95.0), 8);
        let result = unsafe { core::slice::from_raw_parts(survey_ptr(1) as *const f64, RESULT) };
        close(result[Out::MeanSe as usize], 0.12964958730392717, 1e-12, "se through the entry");
    }

    /// LONELY's outcome with each row's group, x exposed (1) and y unexposed (0): the contrast between them.
    fn contrast_of(groups: &[f64; 8]) -> Result<std::vec::Vec<f64>, i32> {
        let input: std::vec::Vec<f64> = LONELY.iter().flatten().copied().collect();
        let mut result = std::vec![0.0; RESULT];
        let mut work = std::vec![0.0; 4 * SLOTS + 2 * 5];
        contrast(&input, groups, 2, 4, 95.0, &mut result, &mut work).map(|()| result)
    }
    const EXPOSED: [f64; 8] = [1., 0., 1., 0., 1., 1., 0., 1.];

    #[test]
    fn a_contrast_of_two_groups_is_svys() {
        // svy 2026.1.1: estimation.mean("y", by="g").contrast(rd, log rr, log or), Singleton "center", design df.
        let r = contrast_of(&EXPOSED).expect("contrast");
        close(r[Contrast::RiskExposed as usize], 1.0 / 3.0, 1e-15, "risk, exposed");
        close(r[Contrast::RiskUnexposed as usize], 2.0 / 3.0, 1e-15, "risk, unexposed");
        close(r[Contrast::Difference as usize], -1.0 / 3.0, 1e-15, "difference");
        close(r[Contrast::DifferenceSe as usize], 0.4874980215217845, 1e-12, "se of the difference");
        close(r[Contrast::DifferenceLower as usize], -2.4308680263815017, 1e-10, "difference lower");
        close(r[Contrast::DifferenceUpper as usize], 1.764201359714835, 1e-10, "difference upper");
        close(r[Contrast::Ratio as usize], 0.5, 1e-15, "risk ratio");
        close(r[Contrast::LogRatioSe as usize], 1.1055415967851332, 1e-12, "se of the log ratio");
        close(r[Contrast::RatioLower as usize], libm::exp(-5.449908749819078), 1e-10, "ratio lower");
        close(r[Contrast::RatioUpper as usize], libm::exp(4.063614388699187), 1e-10, "ratio upper");
        close(r[Contrast::OddsRatio as usize], 0.25, 1e-15, "odds ratio");
        close(r[Contrast::LogOddsSe as usize], 2.1937410968480306, 1e-12, "se of the log odds ratio");
        close(r[Contrast::OddsLower as usize], libm::exp(-10.82520047983665), 1e-10, "odds lower");
        // Group y holds no row in cluster c2; the two together hold every cluster: two degrees of freedom, svy's.
        assert_eq!(r[Contrast::DegreesOfFreedom as usize], 2.0);
    }

    #[test]
    fn a_group_with_no_cases_has_a_difference_and_no_ratios() {
        let mut none = EXPOSED;
        // Rows 0, 2 and 3 are the only cases among x (rows 0 and 2) and y (row 3): x without its cases.
        none[0] = -1.0;
        none[2] = -1.0;
        let r = contrast_of(&none).expect("contrast");
        assert_eq!(r[Contrast::RiskExposed as usize], 0.0);
        assert!(r[Contrast::Difference as usize].is_finite() && r[Contrast::DifferenceSe as usize].is_finite());
        assert!(r[Contrast::Ratio as usize] == 0.0 && r[Contrast::LogRatioSe as usize].is_nan(), "ratio 0, no log interval");
        assert!(r[Contrast::OddsRatio as usize] == 0.0 && r[Contrast::LogOddsSe as usize].is_nan());
    }

    #[test]
    fn a_contrast_refuses_an_outcome_that_is_not_0_or_1_and_an_empty_group() {
        let mut input: std::vec::Vec<f64> = LONELY.iter().flatten().copied().collect();
        let mut result = std::vec![0.0; RESULT];
        let mut work = std::vec![0.0; 4 * SLOTS + 2 * 5];
        input[0] = 2.0;
        assert_eq!(contrast(&input, &EXPOSED, 2, 4, 95.0, &mut result, &mut work), Err(ERR_ROW));
        let input: std::vec::Vec<f64> = LONELY.iter().flatten().copied().collect();
        assert_eq!(contrast(&input, &[1.0; 8], 2, 4, 95.0, &mut result, &mut work), Err(ERR_NO_WEIGHT));
    }

    #[test]
    fn the_wasm_entry_reads_its_groups() {
        let _guard = SURVEY_TEST_LOCK.lock().unwrap();
        assert_eq!(survey_prepare(8, 2, 4), 1);
        let input = unsafe { core::slice::from_raw_parts_mut(survey_ptr(0) as *mut f64, 8 * PER_ROW) };
        input.copy_from_slice(&LONELY.iter().flatten().copied().collect::<std::vec::Vec<f64>>());
        let g = unsafe { core::slice::from_raw_parts_mut(survey_ptr(2) as *mut f64, 8) };
        g.copy_from_slice(&EXPOSED);
        assert_eq!(survey_run_contrast(95.0), 8);
        let result = unsafe { core::slice::from_raw_parts(survey_ptr(1) as *const f64, RESULT) };
        close(result[Contrast::DifferenceSe as usize], 0.4874980215217845, 1e-12, "se through the entry");
    }

    #[test]
    fn the_beta_quantile_inverts_the_incomplete_beta() {
        for &(q, a, b) in &[(0.025, 2.5, 7.25), (0.975, 0.5, 0.5), (0.5, 30.0, 3.0)] {
            let x = beta_quantile(q, a, b);
            close(crate::surveillance::incomplete_beta(x, a, b), q, 1e-12, "I_x(a,b) = q");
        }
    }

    #[test]
    fn what_cannot_be_read_is_refused() {
        let mut result = std::vec![0.0; RESULT];
        let mut work = std::vec![0.0; 4 * SLOTS + 2 * 5];
        let mut bad = LONELY;
        bad[0][1] = -1.0;
        let input: std::vec::Vec<f64> = bad.iter().flatten().copied().collect();
        assert_eq!(estimate(&input, 2, 4, 95.0, &mut result, &mut work), Err(ERR_ROW));
        let mut bad = LONELY;
        bad[0][2] = 1.0; // cluster 0 now in two strata
        let input: std::vec::Vec<f64> = bad.iter().flatten().copied().collect();
        assert_eq!(estimate(&input, 2, 4, 95.0, &mut result, &mut work), Err(ERR_CODE));
        let mut zero = LONELY;
        zero.iter_mut().for_each(|r| r[1] = 0.0);
        let input: std::vec::Vec<f64> = zero.iter().flatten().copied().collect();
        assert_eq!(estimate(&input, 2, 4, 95.0, &mut result, &mut work), Err(ERR_NO_WEIGHT));
    }

    #[test]
    fn no_degrees_of_freedom_gives_no_interval() {
        // One stratum of one cluster: an estimate, and no interval.
        let rows = [[1., 1., 0., 0.], [0., 1., 0., 0.]];
        let r = run(&rows, 1, 1);
        assert_eq!(r[Out::Mean as usize], 0.5);
        assert!(r[Out::MeanLower as usize].is_nan() && r[Out::ProportionLower as usize].is_nan());
    }

    #[test]
    fn the_wasm_entry_reads_its_rows_and_writes_its_result() {
        let _guard = SURVEY_TEST_LOCK.lock().unwrap();
        assert_eq!(survey_prepare(8, 2, 4), 1);
        let input = unsafe { core::slice::from_raw_parts_mut(survey_ptr(0) as *mut f64, 8 * PER_ROW) };
        input.copy_from_slice(&LONELY.iter().flatten().copied().collect::<std::vec::Vec<f64>>());
        assert_eq!(survey_run(95.0), 8);
        let result = unsafe { core::slice::from_raw_parts(survey_ptr(1) as *const f64, RESULT) };
        close(result[Out::MeanSe as usize], 0.19982631347136331, 1e-12, "se through the entry");
        assert_eq!(survey_run(0.0), ERR_SETTINGS);
    }
}
