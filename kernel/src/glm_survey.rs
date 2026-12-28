//! A GENERALISED LINEAR MODEL UNDER A SURVEY'S DESIGN (data-2, Regression; stat-1's order, decided 2026-12-19: "the
//! stratified cluster sandwich in the kernel, beside HAC"). The coefficients maximise the weighted pseudo-likelihood:
//! the shared IRLS with each row's sampling weight as its prior weight. Their covariance is the sandwich
//! A^-1 M A^-1, with A = sum w v(mu) x x' the weighted information and M the variance of the total of the scores
//! u = w (y - mu) x under the design: per stratum, n_h / (n_h - 1) times the sum of squared deviations of its clusters'
//! score totals from their stratum's mean, clusters taken as drawn with replacement, no finite population correction.
//! A stratum of one cluster is centred on the grand mean of every cluster's total, as `survey.rs` does. The three
//! families are canonical (logit, log, identity), so each row's score is w (y - mu) x, R's svyglm estfun.
//!
//! The design matrix, outcome and offset are `glm.rs`'s, set as for any fit; each row's weight, stratum and cluster
//! through `glm_set_design`. CLUSTERS ARE CODED IN STRATUM ORDER: cluster c's stratum never decreases as c grows, so one
//! pass over the clusters finishes each stratum before the next begins and no per-stratum matrix is held. The caller
//! codes (stratum, cluster) pairs that way; a code out of order is refused.
//!
//! The degrees of freedom are the clusters less the strata holding a row of weight above 0, R's degf; the caller takes
//! k - 1 off them for the coefficients, as svyglm does.

use crate::glm::{self, at, beta_ptr, cholesky_solve, inv_ptr, irls, mu_ptr, shape, Design, Ended, BINOMIAL, GAUSSIAN, MAX_COLS, MAX_ROWS, POISSON};
use libm::log;

static mut WEIGHT: [f64; MAX_ROWS] = [0.0; MAX_ROWS];
static mut STRATUM: [u32; MAX_ROWS] = [0; MAX_ROWS];
static mut CLUSTER: [u32; MAX_ROWS] = [0; MAX_ROWS];
/// Rows by cluster, by counting sort: START[c]..START[c + 1] index ORDER.
static mut START: [u32; MAX_ROWS + 1] = [0; MAX_ROWS + 1];
static mut ORDER: [u32; MAX_ROWS] = [0; MAX_ROWS];
static mut COVARIANCE: [f64; MAX_COLS * MAX_COLS] = [0.0; MAX_COLS * MAX_COLS];
static mut MEAT: [f64; MAX_COLS * MAX_COLS] = [0.0; MAX_COLS * MAX_COLS];
static mut RESULT: Fitted = Fitted { fitted: false, df: f64::NAN, clusters: 0, strata: 0, lonely: 0 };

#[derive(Clone, Copy)]
struct Fitted { fitted: bool, df: f64, clusters: u32, strata: u32, lonely: u32 }
/// Called by glm_reset: a new design has no survey fit until glm_fit_survey makes one.
pub(crate) fn forget() { unsafe { RESULT = Fitted { fitted: false, df: f64::NAN, clusters: 0, strata: 0, lonely: 0 }; } }

/// One row's sampling weight (0 or more), stratum and cluster codes. Set after `glm_reset` and before the fit.
#[unsafe(no_mangle)]
pub extern "C" fn glm_set_design(row: u32, weight: f64, stratum: u32, cluster: u32) -> u32 {
    let (rows, _) = shape();
    let row = row as usize;
    if row >= rows || !weight.is_finite() || weight < 0.0 || cluster as usize >= rows { return 0; }
    unsafe {
        *(core::ptr::addr_of_mut!(WEIGHT) as *mut f64).add(row) = weight;
        *(core::ptr::addr_of_mut!(STRATUM) as *mut u32).add(row) = stratum;
        *(core::ptr::addr_of_mut!(CLUSTER) as *mut u32).add(row) = cluster;
        RESULT.fitted = false;
    }
    1
}

fn weight(i: usize) -> f64 { unsafe { *(core::ptr::addr_of!(WEIGHT) as *const f64).add(i) } }
fn stratum(i: usize) -> u32 { unsafe { *(core::ptr::addr_of!(STRATUM) as *const u32).add(i) } }
fn cluster(i: usize) -> u32 { unsafe { *(core::ptr::addr_of!(CLUSTER) as *const u32).add(i) } }
fn start(c: usize) -> usize { unsafe { *(core::ptr::addr_of!(START) as *const u32).add(c) as usize } }
fn order(k: usize) -> usize { unsafe { *(core::ptr::addr_of!(ORDER) as *const u32).add(k) as usize } }

/// Fits `family` (0 logistic, 1 Poisson, 2 linear) under the design, as `glm_fit` returns: 0, or a negative code.
/// The coefficients are then `glm_coefficient`'s, the weighted information's inverse `glm_covariance`'s, and the
/// design's covariance `glm_survey_covariance`'s.
#[unsafe(no_mangle)]
pub extern "C" fn glm_fit_survey(family: u32, max_iter: u32, tol: f64) -> i32 {
    let (n, p) = shape();
    unsafe { RESULT = Fitted { fitted: false, df: f64::NAN, clusters: 0, strata: 0, lonely: 0 }; glm::STATS = glm::Stats::empty(); }
    if n == 0 || p == 0 || n <= p { return glm::ERR_SHAPE; }
    if family != BINOMIAL && family != POISSON && family != GAUSSIAN { return glm::ERR_FAMILY; }
    for i in 0..n {
        let yi = glm::y(i);
        if family == BINOMIAL && yi != 0.0 && yi != 1.0 { return glm::ERR_DATA; }
        if family == POISSON && yi < 0.0 { return glm::ERR_DATA; }
    }
    // THE CLUSTERS IN STRATUM ORDER, and each cluster's rows, by counting sort on the cluster code.
    let mut clusters = 0usize;
    for i in 0..n { clusters = clusters.max(cluster(i) as usize + 1); }
    unsafe {
        let s = core::ptr::addr_of_mut!(START) as *mut u32;
        for c in 0..=clusters { *s.add(c) = 0; }
        for i in 0..n { *s.add(cluster(i) as usize + 1) += 1; }
        for c in 0..clusters { *s.add(c + 1) += *s.add(c); }
        let o = core::ptr::addr_of_mut!(ORDER) as *mut u32;
        // Fill by a moving cursor per cluster: START is advanced, then restored.
        for i in 0..n { let c = cluster(i) as usize; *o.add(*s.add(c) as usize) = i as u32; *s.add(c) += 1; }
        for c in (1..=clusters).rev() { *s.add(c) = *s.add(c - 1); }
        *s = 0;
    }
    // Every row of a cluster is in one stratum, and the strata never decrease along the clusters.
    let mut last: Option<u32> = None;
    for c in 0..clusters {
        if start(c) == start(c + 1) { continue; }
        let h = stratum(order(start(c)));
        for k in start(c)..start(c + 1) { if stratum(order(k)) != h { return glm::ERR_DATA; } }
        if let Some(l) = last { if h < l { return glm::ERR_DATA; } }
        last = Some(h);
    }

    // THE WEIGHTED FIT, the shared IRLS with the weights as prior weights.
    let tol = if tol > 0.0 && tol.is_finite() { tol } else { 1e-10 };
    let max_iter = if max_iter == 0 { 100 } else { max_iter };
    let x = unsafe { core::slice::from_raw_parts(glm::x_ptr() as *const f64, n * p) };
    let ys = glm::y_slice(n);
    let offsets = glm::offset_slice(n);
    let weights = unsafe { core::slice::from_raw_parts(core::ptr::addr_of!(WEIGHT) as *const f64, n) };
    let mu = unsafe { core::slice::from_raw_parts_mut(mu_ptr(), n) };
    let mut beta = [0.0f64; MAX_COLS];
    let design = Design { x, stride: p, rows: n, p, y: ys, offset: Some(offsets), prior: Some(weights) };
    let iterations = match irls::<MAX_COLS, { MAX_COLS * MAX_COLS }>(family, &design, max_iter, tol, mu, &mut beta, None, None, None) {
        Ended::Converged(k) => k,
        Ended::NotConverged => return glm::ERR_NOT_CONVERGED,
        Ended::Singular => return glm::ERR_SINGULAR,
    };

    // THE BREAD: the weighted information and its inverse.
    let mut a = [0.0f64; MAX_COLS * MAX_COLS];
    let (mut loglik, mut pearson, mut used) = (0.0, 0.0, 0u32);
    for i in 0..n {
        let (w, m, yi) = (weight(i), mu[i], glm::y(i));
        if !(w > 0.0) { continue; }
        used += 1;
        let v = if family == POISSON { m } else if family == GAUSSIAN { 1.0 } else { m * (1.0 - m) };
        for r in 0..p { for c in 0..=r { a[r * MAX_COLS + c] += w * v * at(i, r) * at(i, c); } }
        loglik += w * (if family == POISSON { yi * log(m) - m - glm::lgamma1p(yi) } else if family == GAUSSIAN { -(yi - m) * (yi - m) / 2.0 }
            else { yi * log(m) + (1.0 - yi) * log(1.0 - m) });
        pearson += w * (yi - m) * (yi - m) / v;
    }
    for r in 0..p { for c in 0..r { a[c * MAX_COLS + r] = a[r * MAX_COLS + c]; } }
    let inverse = unsafe { &mut *(inv_ptr() as *mut [f64; MAX_COLS * MAX_COLS]) };
    let mut dummy = [0.0f64; MAX_COLS];
    if !cholesky_solve::<MAX_COLS, { MAX_COLS * MAX_COLS }>(&a, p, &mut dummy, Some(inverse)) { return glm::ERR_SINGULAR; }

    // THE MEAT, one pass over the clusters in stratum order. Per stratum: the sum of its clusters' score totals and of
    // their outer products; a stratum of one cluster is held apart and centred on the grand mean once every total is in.
    let meat = unsafe { &mut *(core::ptr::addr_of_mut!(MEAT)) };
    for v in meat.iter_mut().take(MAX_COLS * MAX_COLS) { *v = 0.0; }
    let mut grand = [0.0f64; MAX_COLS];
    let (mut lonely_sum, mut lonely_outer, mut lonely) = ([0.0f64; MAX_COLS], [0.0f64; MAX_COLS * MAX_COLS], 0u32);
    let (mut sum, mut outer, mut in_stratum) = ([0.0f64; MAX_COLS], [0.0f64; MAX_COLS * MAX_COLS], 0usize);
    let (mut all_clusters, mut held_clusters, mut held_strata, mut held_here) = (0u32, 0u32, 0u32, false);
    let mut current: Option<u32> = None;
    let finish = |sum: &mut [f64; MAX_COLS], outer: &mut [f64; MAX_COLS * MAX_COLS], count: usize, meat: &mut [f64; MAX_COLS * MAX_COLS],
                      lonely_sum: &mut [f64; MAX_COLS], lonely_outer: &mut [f64; MAX_COLS * MAX_COLS], lonely: &mut u32| {
        if count == 1 {
            for r in 0..p { lonely_sum[r] += sum[r]; for c in 0..p { lonely_outer[r * MAX_COLS + c] += outer[r * MAX_COLS + c]; } }
            *lonely += 1;
        } else if count > 1 {
            let k = count as f64;
            for r in 0..p { for c in 0..p {
                meat[r * MAX_COLS + c] += k / (k - 1.0) * (outer[r * MAX_COLS + c] - sum[r] * sum[c] / k);
            } }
        }
        *sum = [0.0; MAX_COLS]; *outer = [0.0; MAX_COLS * MAX_COLS];
    };
    for c in 0..clusters {
        if start(c) == start(c + 1) { continue; }
        let h = stratum(order(start(c)));
        if current != Some(h) {
            if current.is_some() {
                finish(&mut sum, &mut outer, in_stratum, meat, &mut lonely_sum, &mut lonely_outer, &mut lonely);
                if held_here { held_strata += 1; }
            }
            current = Some(h); in_stratum = 0; held_here = false;
        }
        let mut t = [0.0f64; MAX_COLS];
        let mut held = false;
        for k in start(c)..start(c + 1) {
            let i = order(k);
            let w = weight(i);
            if w > 0.0 { held = true; }
            let e = w * (glm::y(i) - mu[i]);
            for r in 0..p { t[r] += e * at(i, r); }
        }
        if held { held_clusters += 1; held_here = true; }
        all_clusters += 1; in_stratum += 1;
        for r in 0..p { sum[r] += t[r]; grand[r] += t[r]; for q in 0..p { outer[r * MAX_COLS + q] += t[r] * t[q]; } }
    }
    if current.is_some() {
        finish(&mut sum, &mut outer, in_stratum, meat, &mut lonely_sum, &mut lonely_outer, &mut lonely);
        if held_here { held_strata += 1; }
    }
    if lonely > 0 {
        let g: [f64; MAX_COLS] = core::array::from_fn(|r| grand[r] / all_clusters as f64);
        let k = lonely as f64;
        for r in 0..p { for c in 0..p {
            meat[r * MAX_COLS + c] += lonely_outer[r * MAX_COLS + c] - g[r] * lonely_sum[c] - lonely_sum[r] * g[c] + k * g[r] * g[c];
        } }
    }
    // THE SANDWICH.
    let cov = unsafe { &mut *(core::ptr::addr_of_mut!(COVARIANCE)) };
    let mut half = [0.0f64; MAX_COLS * MAX_COLS];
    for r in 0..p { for c in 0..p { let mut s = 0.0; for k in 0..p { s += inverse[r * MAX_COLS + k] * meat[k * MAX_COLS + c]; } half[r * MAX_COLS + c] = s; } }
    for r in 0..p { for c in 0..p { let mut s = 0.0; for k in 0..p { s += half[r * MAX_COLS + k] * inverse[k * MAX_COLS + c]; } cov[r * MAX_COLS + c] = s; } }

    for j in 0..p { unsafe { *beta_ptr().add(j) = beta[j] }; }
    unsafe {
        glm::STATS.iterations = iterations; glm::STATS.loglik = loglik; glm::STATS.pearson = pearson;
        glm::STATS.used_rows = used; glm::STATS.fitted = true;
        RESULT = Fitted { fitted: true, df: held_clusters as f64 - held_strata as f64, clusters: held_clusters, strata: held_strata, lonely };
    }
    0
}

/// The design's covariance of two coefficients, the sandwich.
#[unsafe(no_mangle)]
pub extern "C" fn glm_survey_covariance(row: u32, col: u32) -> f64 {
    let (_, p) = shape();
    if !unsafe { RESULT.fitted } || row as usize >= p || col as usize >= p { return f64::NAN; }
    unsafe { *(core::ptr::addr_of!(COVARIANCE) as *const f64).add(row as usize * MAX_COLS + col as usize) }
}
/// The design's degrees of freedom: clusters less strata holding a row of weight above 0, before any for the coefficients.
#[unsafe(no_mangle)] pub extern "C" fn glm_survey_df() -> f64 { unsafe { if RESULT.fitted { RESULT.df } else { f64::NAN } } }
#[unsafe(no_mangle)] pub extern "C" fn glm_survey_clusters() -> u32 { unsafe { RESULT.clusters } }
#[unsafe(no_mangle)] pub extern "C" fn glm_survey_strata() -> u32 { unsafe { RESULT.strata } }
/// Strata of one cluster, each centred on the grand mean.
#[unsafe(no_mangle)] pub extern "C" fn glm_survey_lonely() -> u32 { unsafe { RESULT.lonely } }

#[cfg(test)]
mod tests {
    use super::*;
    use crate::glm::{glm_coefficient, glm_reset, glm_set_row, glm_set_x, GLM_TEST_LOCK};

    // Twelve rows: stratum 0 holds clusters 0, 1 and 2; stratum 1 holds cluster 3 alone, a lonely stratum.
    const X: [f64; 12] = [0.5, 1.2, 2.0, 0.3, 1.8, 2.6, 0.9, 1.4, 3.1, 0.2, 2.2, 1.0];
    const B: [f64; 12] = [0., 1., 1., 0., 1., 1., 0., 0., 1., 1., 0., 1.];
    const N: [f64; 12] = [1., 2., 4., 0., 3., 5., 1., 2., 6., 0., 4., 2.];
    const Y: [f64; 12] = [1.1, 2.3, 3.9, 0.8, 3.1, 4.8, 2.0, 2.2, 5.9, 0.4, 4.1, 2.5];
    const W: [f64; 12] = [1.0, 2.0, 1.5, 1.0, 2.5, 1.0, 3.0, 1.0, 2.0, 1.5, 1.0, 2.0];
    const H: [u32; 12] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1];
    const C: [u32; 12] = [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3];

    fn fit(family: u32, y: &[f64; 12], clusters: &[u32; 12]) -> i32 {
        assert_eq!(glm_reset(12, 2), 1);
        for i in 0..12 {
            glm_set_x(i as u32, 0, 1.0);
            glm_set_x(i as u32, 1, X[i]);
            glm_set_row(i as u32, y[i], 0.0, u32::MAX);
            assert_eq!(glm_set_design(i as u32, W[i], H[i], clusters[i]), 1);
        }
        glm_fit_survey(family, 100, 1e-12)
    }

    /// A survey's fit is forgotten when the next design starts (PR #69's review): glm_reset left it answering.
    #[test]
    fn a_new_design_forgets_the_last_surveys_fit() {
        let _guard = GLM_TEST_LOCK.lock().unwrap_or_else(|e| e.into_inner());
        assert_eq!(fit(POISSON, &N, &C), 0);
        assert!(glm_survey_df().is_finite());
        assert_eq!(glm_reset(12, 2), 1);
        assert!(glm_survey_df().is_nan(), "the last survey's degrees of freedom are still given");
    }
    fn close(a: f64, b: f64, tol: f64, what: &str) {
        assert!((a - b).abs() <= tol * b.abs().max(1.0), "{what}: {a} against {b}");
    }
    fn check(family: u32, y: &[f64; 12], est: [f64; 2], se: [f64; 2]) {
        assert_eq!(fit(family, y, &C), 0);
        for j in 0..2 {
            close(glm_coefficient(j as u32), est[j], 1e-9, "coefficient");
            close(glm_survey_covariance(j as u32, j as u32).sqrt(), se[j], 1e-9, "standard error");
        }
        // Four clusters less two strata; svy then takes one off for the slope.
        assert_eq!(glm_survey_df(), 2.0);
        assert_eq!(glm_survey_lonely(), 1);
    }

    #[test]
    fn a_logistic_model_under_the_design_is_svys() {
        let _guard = GLM_TEST_LOCK.lock().unwrap_or_else(|e| e.into_inner());
        // svy 2026.1.1: sample.glm.binary("b", x=["x"]), Design(stratum, psu, wgt, singleton="center").
        check(BINOMIAL, &B, [-0.9072238991692791, 1.1275008552590622], [1.7077833389203056, 1.082067539697309]);
    }

    #[test]
    fn a_poisson_model_under_the_design_is_svys() {
        let _guard = GLM_TEST_LOCK.lock().unwrap_or_else(|e| e.into_inner());
        check(POISSON, &N, [-0.4369888477482742, 0.7746049486237088], [0.13443732352419124, 0.06848393055196268]);
    }

    #[test]
    fn a_linear_model_under_the_design_is_svys() {
        let _guard = GLM_TEST_LOCK.lock().unwrap_or_else(|e| e.into_inner());
        check(GAUSSIAN, &Y, [0.2485676349151471, 1.7705669437421574], [0.04139550564311578, 0.04502701935495271]);
    }

    #[test]
    fn clusters_coded_out_of_stratum_order_are_refused() {
        let _guard = GLM_TEST_LOCK.lock().unwrap_or_else(|e| e.into_inner());
        // Cluster 0 in stratum 1, cluster 3 in stratum 0: the one pass could not finish a stratum before the next.
        let swapped: [u32; 12] = [3, 3, 3, 1, 1, 1, 2, 2, 2, 0, 0, 0];
        assert_eq!(fit(GAUSSIAN, &Y, &swapped), glm::ERR_DATA);
        // A cluster split across two strata is refused too.
        let split: [u32; 12] = [0, 0, 0, 1, 1, 1, 2, 2, 3, 3, 3, 3];
        assert_eq!(fit(GAUSSIAN, &Y, &split), glm::ERR_DATA);
        assert!(glm_survey_covariance(0, 0).is_nan());
    }
}
