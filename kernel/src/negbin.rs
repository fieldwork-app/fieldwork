//! NEGATIVE BINOMIAL REGRESSION (NB2), log link, alpha by maximum likelihood with the coefficients. The practitioner,
//! 2026-12-19: "Let's do that for negative binomial - Hagelloch and Brazil as examples"; 2026-12-20: "The stats and epi
//! improvements should likely be in the Rust kernel."
//!
//! WHAT IT IS FOR. Counts that vary more than a Poisson model allows: Hagelloch's secondary cases per child (variance 6.9
//! against a mean of 0.98), where k = 1 / alpha is the measure of superspreading, and Brazil's weekly dengue counts,
//! whose Pearson dispersion under Poisson is over 100. Each count is Poisson about a mean that itself varies as a gamma
//! variable, so Var(y) = mu + alpha mu^2.
//!
//! THE FIT. Newton on the full log-likelihood in the coefficients, log alpha and one intercept per stratum, started
//! from the Poisson fit. Strata are fixed effects, as indicator columns would be, but never built: each stratum's
//! intercept is profiled out of every Newton step by a Schur complement, one rank-1 term per stratum, so Brazil's 92
//! municipalities cost 92 scalars and not 92 columns. A stratum without events says nothing and is dropped, as in the
//! Poisson fit. Where the observed information is not positive definite, far from the maximum, a step takes alpha apart
//! from the rest; every step is halved until the log-likelihood does not fall.
//!
//! THE STANDARD ERRORS are from the observed information in the coefficients and alpha together, with the strata
//! profiled out the same way, as statsmodels' `NegativeBinomial` gives them from its Hessian. The values in the tests
//! are statsmodels 0.15.0's on the same rows, its strata as indicator columns.

use crate::glm::{self, at, cholesky_solve, linear, mu_ptr, order_at, shape, stratum, stratum_order, y, MAX_COLS, MAX_ROWS, NO_STRATUM, STATS};
use libm::{exp, fabs, lgamma, log, log1p};

static mut GAMMA: [f64; MAX_ROWS] = [0.0; MAX_ROWS];
// Each stratum's intercept step, and the intercepts a step started from: on the heap of statics, not the stack.
static mut STEPS: [f64; MAX_ROWS] = [0.0; MAX_ROWS];
static mut SAVED: [f64; MAX_ROWS] = [0.0; MAX_ROWS];
static mut ALPHA: f64 = f64::NAN;
static mut ALPHA_VARIANCE: f64 = f64::NAN;

fn gamma_ptr() -> *mut f64 { core::ptr::addr_of_mut!(GAMMA) as *mut f64 }
fn gamma_at(s: usize) -> f64 { unsafe { *gamma_ptr().add(s) } }

/// The fitted alpha, NaN where the last fit was not a negative binomial one.
#[unsafe(no_mangle)] pub extern "C" fn glm_alpha() -> f64 { unsafe { ALPHA } }
/// Alpha's variance from the observed information, the coefficients' covariance beside it in `glm_covariance`.
#[unsafe(no_mangle)] pub extern "C" fn glm_alpha_variance() -> f64 { unsafe { ALPHA_VARIANCE } }

/// psi(x), by the recurrence up to 12 and the asymptotic series there, its first omitted term under 3e-15.
pub fn digamma(mut x: f64) -> f64 {
    let mut r = 0.0;
    while x < 12.0 { r -= 1.0 / x; x += 1.0; }
    let f = 1.0 / (x * x);
    r + log(x) - 0.5 / x - f * (1.0 / 12.0 - f * (1.0 / 120.0 - f * (1.0 / 252.0 - f * (1.0 / 240.0 - f / 132.0))))
}
/// psi'(x), the same way.
pub fn trigamma(mut x: f64) -> f64 {
    let mut r = 0.0;
    while x < 12.0 { r += 1.0 / (x * x); x += 1.0; }
    let f = 1.0 / (x * x);
    r + 1.0 / x + f / 2.0 + (1.0 / x) * f * (1.0 / 6.0 - f * (1.0 / 30.0 - f * (1.0 / 42.0 - f * (1.0 / 30.0 - f * 5.0 / 66.0))))
}

/// One row's log-likelihood and its derivatives in the linear predictor `eta` and in alpha.
struct Terms { ll: f64, g_eta: f64, h_eta: f64, g_a: f64, h_aa: f64, h_ea: f64 }
fn terms(yv: f64, eta: f64, a: f64) -> Terms {
    let mu = exp(eta);
    let r = 1.0 / a;
    let am = a * mu;
    let l1 = log1p(am);
    let d1 = digamma(yv + r) - digamma(r);
    let d2 = trigamma(yv + r) - trigamma(r);
    let q = 1.0 + am;
    Terms {
        ll: lgamma(yv + r) - lgamma(r) - lgamma(yv + 1.0) - r * l1 + yv * (log(a) + eta) - yv * l1,
        g_eta: (yv - mu) / q,
        h_eta: -mu * (1.0 + a * yv) / (q * q),
        g_a: (l1 - d1) / (a * a) + (yv - mu) / (a * q),
        h_aa: -2.0 * (l1 - d1) / (a * a * a) + (mu / q + d2 / (a * a)) / (a * a) - (yv - mu) * (1.0 + 2.0 * am) / (a * a * q * q),
        h_ea: -(yv - mu) * mu / (q * q),
    }
}

/// The rows in groups: each informative stratum in turn (its first and last position in ORDER), or every row as one
/// group with no intercept of its own.
struct Groups { stratified: bool, strata: usize }
impl Groups {
    fn each(&self, mut visit: impl FnMut(Option<usize>, &mut dyn FnMut(&mut dyn FnMut(usize)))) {
        let (n, _) = shape();
        if !self.stratified {
            visit(None, &mut |row: &mut dyn FnMut(usize)| { for i in 0..n { row(i); } });
            return;
        }
        let _ = self.strata;
        let mut start = 0;
        while start < n {
            let s = stratum(order_at((), start));
            let mut end = start;
            while end < n && stratum(order_at((), end)) == s { end += 1; }
            if gamma_at(s as usize).is_finite() {
                visit(Some(s as usize), &mut |row: &mut dyn FnMut(usize)| { for k in start..end { row(order_at((), k)); } });
            }
            start = end;
        }
    }
}

fn eta(i: usize, beta: &[f64; MAX_COLS], s: Option<usize>) -> f64 { linear(i, beta) + s.map_or(0.0, gamma_at) }

fn loglik(groups: &Groups, beta: &[f64; MAX_COLS], a: f64) -> f64 {
    let mut ll = 0.0;
    groups.each(|s, rows| rows(&mut |i| { ll += terms(y(i), eta(i, beta, s), a).ll; }));
    ll
}

/// The information in (coefficients, alpha-parameter) with every stratum's intercept profiled out, and the score the
/// same way. `log_scale` takes alpha's parameter as log alpha, for the Newton steps; otherwise alpha, for the errors.
/// `separate` leaves alpha apart from the coefficients. Also returns each stratum's score and information, for its
/// intercept's step.
fn profiled(groups: &Groups, beta: &[f64; MAX_COLS], a: f64, log_scale: bool, separate: bool,
    info: &mut [f64; MAX_COLS * MAX_COLS], score: &mut [f64; MAX_COLS]) {
    let (_, p) = shape();
    let m = p + 1;
    *info = [0.0; MAX_COLS * MAX_COLS];
    *score = [0.0; MAX_COLS];
    groups.each(|s, rows| {
        let mut g_s = 0.0;
        let mut a_ss = 0.0;
        let mut a_sm = [0.0f64; MAX_COLS];
        rows(&mut |i| {
            let t = terms(y(i), eta(i, beta, s), a);
            // Alpha's parameter: alpha, or log alpha, whose derivatives are a times and a^2 times plus a times the first.
            let (g_k, h_kk, h_ek) = if log_scale { (a * t.g_a, a * a * t.h_aa + a * t.g_a, a * t.h_ea) } else { (t.g_a, t.h_aa, t.h_ea) };
            let h_ek = if separate { 0.0 } else { h_ek };
            for r in 0..p {
                let xr = at(i, r);
                score[r] += t.g_eta * xr;
                if xr != 0.0 { for c in 0..=r { info[r * MAX_COLS + c] -= t.h_eta * xr * at(i, c); } }
                info[p * MAX_COLS + r] -= h_ek * xr;
            }
            score[p] += g_k;
            info[p * MAX_COLS + p] -= h_kk;
            if s.is_some() {
                g_s += t.g_eta;
                a_ss -= t.h_eta;
                for r in 0..p { a_sm[r] -= t.h_eta * at(i, r); }
                a_sm[p] -= h_ek;
            }
        });
        if s.is_some() && a_ss > 0.0 {
            for r in 0..m {
                score[r] -= a_sm[r] * g_s / a_ss;
                for c in 0..=r { info[r * MAX_COLS + c] -= a_sm[r] * a_sm[c] / a_ss; }
            }
        }
    });
    for r in 0..m { for c in 0..r { info[c * MAX_COLS + r] = info[r * MAX_COLS + c]; } }
}

/// Each stratum's intercept step, given the step in the coefficients and alpha's parameter: (g_s - a_sm . d) / a_ss.
fn intercept_steps(groups: &Groups, beta: &[f64; MAX_COLS], a: f64, step: &[f64; MAX_COLS], separate: bool, out: &mut [f64]) {
    let (_, p) = shape();
    groups.each(|s, rows| {
        let Some(s) = s else { return };
        let (mut g_s, mut a_ss, mut dot) = (0.0, 0.0, 0.0);
        rows(&mut |i| {
            let t = terms(y(i), eta(i, beta, Some(s)), a);
            g_s += t.g_eta;
            a_ss -= t.h_eta;
            let mut xd = 0.0;
            for r in 0..p { xd += at(i, r) * step[r]; }
            dot += -t.h_eta * xd + if separate { 0.0 } else { -a * t.h_ea * step[p] };
        });
        out[s] = if a_ss > 0.0 { (g_s - dot) / a_ss } else { 0.0 };
    });
}

pub(crate) fn fit(stratified: bool, max_iter: u32, tol: f64) -> i32 {
    let (n, p) = shape();
    unsafe { ALPHA = f64::NAN; ALPHA_VARIANCE = f64::NAN; }
    // Alpha sits beside the coefficients in the working matrices.
    if p + 1 > MAX_COLS { return glm::ERR_SHAPE; }
    let mut strata = 0usize;
    if stratified {
        for i in 0..n { let s = stratum(i); if s == NO_STRATUM { return glm::ERR_DATA; } strata = strata.max(s as usize + 1); }
    }
    // THE POISSON FIT TO START FROM: its coefficients, and each stratum's intercept from its fitted values.
    let start = if stratified { glm::fit_stratified(max_iter, tol) } else { if n <= p { return glm::ERR_SHAPE; } glm::fit_unstratified(glm::POISSON, max_iter, tol) };
    if start != 0 { return start; }
    let mut beta = [0.0f64; MAX_COLS];
    for j in 0..p { beta[j] = glm::glm_coefficient(j as u32); }
    let (mut dropped, mut used_strata) = (0u32, 0u32);
    if stratified {
        stratum_order(strata);
        for s in 0..strata { unsafe { *gamma_ptr().add(s) = f64::NEG_INFINITY } };
        let mut k = 0;
        while k < n {
            let s = stratum(order_at((), k)) as usize;
            let mut end = k; let mut events = 0.0; let mut g = f64::NEG_INFINITY;
            while end < n && stratum(order_at((), end)) == s as u32 {
                let i = order_at((), end); events += y(i);
                let mu = unsafe { *mu_ptr().add(i) };
                if mu > 0.0 && !g.is_finite() { g = log(mu) - linear(i, &beta); }
                end += 1;
            }
            if events > 0.0 { unsafe { *gamma_ptr().add(s) = g }; used_strata += 1; } else { dropped += 1; }
            k = end;
        }
        if used_strata == 0 { return glm::ERR_NO_INFORMATION; }
    }
    let groups = Groups { stratified, strata };
    // ALPHA TO START FROM, by moments over the Poisson fitted values.
    let (mut num, mut den, mut score0) = (0.0, 0.0, 0.0);
    groups.each(|s, rows| rows(&mut |i| { let mu = exp(eta(i, &beta, s)); num += (y(i) - mu) * (y(i) - mu) - mu; den += mu * mu;
        score0 += (y(i) - mu) * (y(i) - mu) - y(i); }));
    // ALPHA AT ITS BOUNDARY. At the Poisson fit the slope of the log-likelihood in alpha, at alpha = 0, is half the sum
    // of (y - mu)^2 - y (Cameron and Trivedi's score). Where it is not positive the counts vary no more than Poisson
    // allows, the maximum is at alpha = 0, and the fit is the Poisson fit already in place: said, not chased.
    if !(score0 > 0.0) {
        unsafe { ALPHA = 0.0; ALPHA_VARIANCE = f64::NAN; }
        // THE UNCONDITIONAL LIKELIHOOD, WRITTEN HERE TOO (2026-12-21, the review of PR #65). With strata absorbed the
        // Poisson fit underneath leaves the conditional multinomial log-likelihood in place, and the fit above this
        // boundary writes the unconditional one: a profile interval that crossed alpha = 0 was then computed across two
        // different likelihoods. This is the Poisson log-likelihood of the fit in place, which is what alpha = 0 means.
        let mut ll = 0.0;
        groups.each(|s, rows| rows(&mut |i| { let e = eta(i, &beta, s); ll += y(i) * e - exp(e) - glm::lgamma1p(y(i)); }));
        unsafe { STATS.loglik = ll; }
        return 0;
    }
    let mut a = if den > 0.0 { (num / den).clamp(1e-3, 1e3) } else { 1.0 };
    let mut ll = loglik(&groups, &beta, a);
    let mut info = [0.0f64; MAX_COLS * MAX_COLS];
    let mut score = [0.0f64; MAX_COLS];
    let steps = unsafe { &mut *core::ptr::addr_of_mut!(STEPS) };
    let saved = unsafe { &mut *core::ptr::addr_of_mut!(SAVED) };
    let m = p + 1;
    let mut converged = false;
    for iteration in 1..=max_iter {
        let mut separate = false;
        profiled(&groups, &beta, a, true, false, &mut info, &mut score);
        let mut step = score;
        if !cholesky_solve::<MAX_COLS, { MAX_COLS * MAX_COLS }>(&info, m, &mut step, None) {
            separate = true;
            profiled(&groups, &beta, a, true, true, &mut info, &mut score);
            // Away from the maximum alpha's own curvature can be of the wrong sign: its size is kept, its sign made right.
            info[p * MAX_COLS + p] = fabs(info[p * MAX_COLS + p]).max(1e-8);
            step = score;
            if !cholesky_solve::<MAX_COLS, { MAX_COLS * MAX_COLS }>(&info, m, &mut step, None) { return glm::ERR_SINGULAR; }
        }
        if stratified { intercept_steps(&groups, &beta, a, &step, separate, &mut steps[..strata]); }
        // Step halving until the log-likelihood does not fall.
        let mut length = 1.0;
        if stratified { for s in 0..strata { saved[s] = gamma_at(s); } }
        let (mut trial_beta, mut trial_a, mut trial_ll);
        loop {
            trial_beta = beta;
            for j in 0..p { trial_beta[j] += length * step[j]; }
            trial_a = a * exp(length * step[p]);
            if stratified { for s in 0..strata { if saved[s].is_finite() { unsafe { *gamma_ptr().add(s) = saved[s] + length * steps[s] } } } }
            trial_ll = loglik(&groups, &trial_beta, trial_a);
            if trial_ll.is_finite() && trial_ll >= ll - 1e-12 * fabs(ll) && trial_a.is_finite() && trial_a > 0.0 { break; }
            length /= 2.0;
            if length < 1e-10 { return glm::ERR_NOT_CONVERGED; }
        }
        let change = (0..m).fold(0.0f64, |c, j| c.max(fabs(length * step[j])));
        beta = trial_beta; a = trial_a;
        let gain = fabs(trial_ll - ll);
        ll = trial_ll;
        unsafe { STATS.iterations = iteration };
        if gain < tol * (fabs(ll) + 0.1) && change < 1e-8 { converged = true; break; }
    }
    if !converged { return glm::ERR_NOT_CONVERGED; }
    // THE ERRORS, from the observed information in the coefficients and alpha itself.
    profiled(&groups, &beta, a, false, false, &mut info, &mut score);
    let mut dummy = [0.0f64; MAX_COLS];
    let inv = unsafe { &mut *(glm::inv_ptr() as *mut [f64; MAX_COLS * MAX_COLS]) };
    if !cholesky_solve::<MAX_COLS, { MAX_COLS * MAX_COLS }>(&info, m, &mut dummy, Some(inv)) { return glm::ERR_SINGULAR; }
    let (mut used_rows, mut pearson) = (0u32, 0.0);
    for i in 0..n { unsafe { *mu_ptr().add(i) = 0.0 }; }
    groups.each(|s, rows| rows(&mut |i| {
        let mu = exp(eta(i, &beta, s));
        unsafe { *mu_ptr().add(i) = mu };
        used_rows += 1;
        pearson += (y(i) - mu) * (y(i) - mu) / (mu * (1.0 + a * mu));
    }));
    for j in 0..p { unsafe { *glm::beta_ptr().add(j) = beta[j] }; }
    unsafe {
        ALPHA = a;
        ALPHA_VARIANCE = inv[p * MAX_COLS + p];
        STATS.loglik = ll; STATS.pearson = pearson; STATS.used_rows = used_rows;
        STATS.used_strata = used_strata; STATS.dropped_strata = dropped; STATS.fitted = true;
    }
    0
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::glm::{glm_coefficient, glm_covariance, glm_fit, glm_loglik, glm_reset, glm_set_row, glm_set_x, GLM_TEST_LOCK, NEGBIN};
    use libm::sqrt;

    include!("negbin_reference.rs");

    fn close(a: f64, b: f64, tol: f64, what: &str) { assert!(fabs(a - b) <= tol * b.abs().max(1.0), "{what}: {a} against {b}"); }

    #[test]
    fn digamma_and_trigamma_are_right_at_known_points() {
        close(digamma(1.0), -0.5772156649015329, 1e-14, "psi(1)");
        close(digamma(0.25), -4.227453533376265, 1e-13, "psi(1/4)");
        close(trigamma(1.0), core::f64::consts::PI * core::f64::consts::PI / 6.0, 1e-13, "psi'(1)");
        close(trigamma(0.5), core::f64::consts::PI * core::f64::consts::PI / 2.0, 1e-13, "psi'(1/2)");
    }

    /// Intercept, a numeric and a binary column: statsmodels 0.15.0's NegativeBinomial (Newton, tol 1e-14).
    #[test]
    fn an_unstratified_model_agrees_with_statsmodels() {
        let _lock = GLM_TEST_LOCK.lock().unwrap();
        let n = A_Y.len();
        assert_eq!(glm_reset(n as u32, 3), 1);
        for i in 0..n {
            for (j, v) in [1.0, A_X[i], A_Z[i]].iter().enumerate() { assert_eq!(glm_set_x(i as u32, j as u32, *v), 1); }
            assert_eq!(glm_set_row(i as u32, A_Y[i], 0.0, NO_STRATUM), 1);
        }
        assert_eq!(glm_fit(NEGBIN, 0, 200, 1e-12), 0);
        for j in 0..3 {
            close(glm_coefficient(j as u32), A_PARAMS[j], 1e-7, "coefficient");
            close(sqrt(glm_covariance(j as u32, j as u32)), A_BSE[j], 1e-6, "standard error");
        }
        close(glm_alpha(), A_PARAMS[3], 1e-7, "alpha");
        close(sqrt(glm_alpha_variance()), A_BSE[3], 1e-6, "alpha's standard error");
        close(glm_loglik(), A_LLF, 1e-10, "log-likelihood");
    }

    /// COUNTS THAT VARY LESS THAN POISSON ALLOWS: the likelihood is highest at alpha = 0, which is the Poisson model.
    /// The fit is the Poisson fit, alpha 0 and its variance NaN, not a failure to converge (found 2026-12-20 on the lag
    /// fixture, Pearson dispersion 0.30 within strata).
    #[test]
    fn underdispersed_counts_give_alpha_zero_and_the_poisson_fit() {
        let _lock = GLM_TEST_LOCK.lock().unwrap();
        let ys = [5.0, 6.0, 5.0, 7.0, 6.0, 5.0, 6.0, 7.0, 6.0, 6.0, 8.0, 7.0, 8.0, 7.0, 9.0, 8.0, 8.0, 9.0, 8.0, 9.0];
        let load = || {
            assert_eq!(glm_reset(ys.len() as u32, 2), 1);
            for (i, yv) in ys.iter().enumerate() {
                assert_eq!(glm_set_x(i as u32, 0, 1.0), 1);
                assert_eq!(glm_set_x(i as u32, 1, (i / 10) as f64), 1);
                assert_eq!(glm_set_row(i as u32, *yv, 0.0, NO_STRATUM), 1);
            }
        };
        load();
        assert_eq!(glm_fit(crate::glm::POISSON, 0, 100, 1e-12), 0);
        let (b, v) = (glm_coefficient(1), glm_covariance(1, 1));
        load();
        assert_eq!(glm_fit(NEGBIN, 0, 100, 1e-12), 0);
        assert_eq!(glm_alpha(), 0.0);
        assert!(glm_alpha_variance().is_nan());
        close(glm_coefficient(1), b, 1e-12, "the Poisson coefficient");
        close(glm_covariance(1, 1), v, 1e-12, "the Poisson variance");
    }

    /// THE SAME LIKELIHOOD EITHER WAY AT ALPHA = 0 (2026-12-21, the review of PR #65). With strata absorbed, the
    /// Poisson fit underneath leaves the CONDITIONAL multinomial log-likelihood in place, and the fit above alpha = 0
    /// writes the unconditional one: so the number jumped as alpha reached its boundary, and a profile interval that
    /// crossed the boundary was computed across two different likelihoods. The model with a column per stratum is the
    /// same model, so its log-likelihood is the one to hold to, as `strata_profiled_out_...` holds its coefficients.
    #[test]
    fn at_alpha_zero_strata_absorbed_report_the_same_likelihood_as_columns() {
        let _lock = GLM_TEST_LOCK.lock().unwrap();
        // Counts that vary less than Poisson allows, in two strata, so the likelihood is highest at alpha = 0.
        let ys = [5.0, 6.0, 5.0, 7.0, 6.0, 5.0, 6.0, 7.0, 6.0, 6.0, 8.0, 7.0, 8.0, 7.0, 9.0, 8.0, 8.0, 9.0, 8.0, 9.0];
        let x = |i: usize| (i % 5) as f64 * 0.1;
        assert_eq!(glm_reset(ys.len() as u32, 1), 1);
        for (i, yv) in ys.iter().enumerate() {
            assert_eq!(glm_set_x(i as u32, 0, x(i)), 1);
            assert_eq!(glm_set_row(i as u32, *yv, 0.0, (i / 10) as u32), 1);
        }
        assert_eq!(glm_fit(NEGBIN, 1, 300, 1e-12), 0);
        assert_eq!(glm_alpha(), 0.0, "these counts are not overdispersed");
        let (absorbed, slope) = (glm_loglik(), glm_coefficient(0));
        // The same model written out: an intercept, the column, and an indicator for the second stratum.
        assert_eq!(glm_reset(ys.len() as u32, 3), 1);
        for (i, yv) in ys.iter().enumerate() {
            for (j, v) in [1.0, x(i), if i / 10 == 1 { 1.0 } else { 0.0 }].iter().enumerate() {
                assert_eq!(glm_set_x(i as u32, j as u32, *v), 1);
            }
            assert_eq!(glm_set_row(i as u32, *yv, 0.0, NO_STRATUM), 1);
        }
        assert_eq!(glm_fit(NEGBIN, 0, 300, 1e-12), 0);
        assert_eq!(glm_alpha(), 0.0);
        close(slope, glm_coefficient(1), 1e-9, "the column's coefficient");
        close(absorbed, glm_loglik(), 1e-9, "the log-likelihood at alpha = 0");
    }

    /// Five strata as fixed effects, absorbed, with an offset: the same coefficient, error and alpha as statsmodels'
    /// model with five indicator columns, and a sixth stratum with no events dropped without changing them.
    #[test]
    fn strata_profiled_out_agree_with_statsmodels_indicator_columns() {
        let _lock = GLM_TEST_LOCK.lock().unwrap();
        let n = B_Y.len();
        for extra in [0usize, 4] {
            assert_eq!(glm_reset((n + extra) as u32, 1), 1);
            for i in 0..n {
                assert_eq!(glm_set_x(i as u32, 0, B_X[i]), 1);
                assert_eq!(glm_set_row(i as u32, B_Y[i], log(B_T[i]), B_S[i]), 1);
            }
            for k in 0..extra {
                assert_eq!(glm_set_x((n + k) as u32, 0, 0.3 * k as f64), 1);
                assert_eq!(glm_set_row((n + k) as u32, 0.0, log(10.0), 5), 1);
            }
            assert_eq!(glm_fit(NEGBIN, 1, 300, 1e-12), 0);
            close(glm_coefficient(0), B_PARAMS[0], 1e-7, "coefficient");
            close(sqrt(glm_covariance(0, 0)), B_BSE[0], 1e-6, "standard error");
            close(glm_alpha(), B_PARAMS[6], 1e-7, "alpha");
            close(sqrt(glm_alpha_variance()), B_BSE[6], 1e-6, "alpha's standard error");
            close(glm_loglik(), B_LLF, 1e-10, "log-likelihood");
            assert_eq!(unsafe { STATS.used_strata }, 5);
            assert_eq!(unsafe { STATS.dropped_strata }, if extra > 0 { 1 } else { 0 });
        }
    }
}
