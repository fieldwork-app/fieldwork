//! Generalised linear models: logistic and Poisson regression, fitted by iteratively reweighted least
//! squares, with an offset, and for Poisson optional strata absorbed as fixed effects. Experiment 167.
//!
//! The practitioner, 2026-11-03: "Let's just write our own regression for the kernel."
//!
//! THE CALLER BUILDS THE DESIGN MATRIX. Rows go in through `glm_set_*`, row by row, in the order the
//! caller wants them read: that order matters for HAC standard errors, which treat neighbouring rows as
//! neighbouring in time. Columns are whatever the caller made them, an intercept included when it wants
//! one; categorical coding and spline bases are the caller's.
//!
//! STRATA ARE ABSORBED, not added as columns. A Poisson model with one fixed effect per stratum has the
//! same coefficients for every other column as the conditional Poisson likelihood within strata, so the
//! fit works on that likelihood and never builds the hundreds of indicator columns a time-stratified
//! design needs (NYC: one per year, month and day of week). A stratum whose outcome sums to zero says
//! nothing about the coefficients; it is counted and its rows contribute nothing, as in the fit with
//! indicators, where its fitted values go to zero.

use libm::{exp, fabs, log, sqrt};

/// The table's limit, measured 2026-11-04 (experiment 175): a 250,000-row Poisson fit with strata and HAC ran in 2 s.
pub const MAX_ROWS: usize = 250_000;
/// THE DESIGN'S CELLS, rows times columns, as many as 250,000 rows of 32 columns held (64 MB). A model is limited by
/// its cells, not by a column count (2026-12-09, London's ozone: 46 columns over 1,826 days, a spline of time with 35
/// degrees of freedom and temperature in tenths, refused at 32 though it needs 84,000 cells). Read with the model's own
/// width as the stride.
pub const MAX_CELLS: usize = MAX_ROWS * 32;
/// The widest model: the information matrix and the solver's working arrays are this square, on the stack.
pub const MAX_COLS: usize = 64;
pub(crate) const NO_STRATUM: u32 = u32::MAX;

/// CONDITIONAL LOGISTIC REGRESSION (item 28, 0.237): a logistic model with strata is fitted on the conditional
/// likelihood within each matched set. Where a set holds one case, that likelihood -- the case's exp(x b) over the sum
/// of exp(x b) across the set -- is the conditional Poisson likelihood this fit already uses, so the same pass serves.
/// A set with more than one case would need the exact conditional likelihood over every way of choosing its cases;
/// it is left out and counted (`glm_multi_case_strata`), never approximated. A set with no case, or no control, says
/// nothing about the coefficients and is dropped, as a Poisson stratum without events is.
static mut CONDITIONAL_LOGISTIC: bool = false;
fn informs(cases: f64, rows: usize) -> bool {
    if unsafe { CONDITIONAL_LOGISTIC } { cases == 1.0 && rows > 1 } else { cases > 0.0 }
}

static mut X: [f64; MAX_CELLS] = [0.0; MAX_CELLS];
static mut Y: [f64; MAX_ROWS] = [0.0; MAX_ROWS];
static mut OFFSET: [f64; MAX_ROWS] = [0.0; MAX_ROWS];
// Zero, not NO_STRATUM: `glm_reset` marks every row it uses, and a non-zero start is written into the binary --
// at 250,000 rows that was 1 MB on every download (experiment 175).
static mut STRATUM: [u32; MAX_ROWS] = [0; MAX_ROWS];
static mut MU: [f64; MAX_ROWS] = [0.0; MAX_ROWS];
static mut BETA: [f64; MAX_COLS] = [0.0; MAX_COLS];
static mut INFO_INVERSE: [f64; MAX_COLS * MAX_COLS] = [0.0; MAX_COLS * MAX_COLS];
static mut SHAPE: (usize, usize) = (0, 0);
pub(crate) static mut STATS: Stats = Stats::empty();

#[derive(Clone, Copy)]
pub(crate) struct Stats {
    pub(crate) iterations: u32,
    pub(crate) loglik: f64,
    pub(crate) pearson: f64,
    pub(crate) used_rows: u32,
    pub(crate) used_strata: u32,
    pub(crate) dropped_strata: u32,
    /// Conditional logistic regression only: sets with more than one case, left out (item 28).
    pub(crate) multi_case_strata: u32,
    pub(crate) fitted: bool,
}
impl Stats {
    pub(crate) const fn empty() -> Self {
        Stats { iterations: 0, loglik: f64::NAN, pearson: f64::NAN, used_rows: 0, used_strata: 0, dropped_strata: 0, multi_case_strata: 0, fitted: false }
    }
}

#[cfg(test)]
pub static GLM_TEST_LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());

pub const BINOMIAL: u32 = 0;
pub const POISSON: u32 = 1;
/// Linear regression (the practitioner, 2026-12-08: "Add linear regression"): Gaussian, identity link, so IRLS is
/// ordinary least squares in one step. The inverse information is (X'X)^-1; the caller scales it by the residual
/// variance, the Pearson statistic (the residual sum of squares) over the residual degrees of freedom.
pub const GAUSSIAN: u32 = 2;
/// Negative binomial (NB2: variance mu + alpha mu^2), log link, alpha by maximum likelihood with the coefficients
/// (the practitioner, 2026-12-19: Hagelloch and Brazil as examples). The fit is kernel/src/negbin.rs.
pub const NEGBIN: u32 = 3;

// What a fit can answer, as numbers a caller reads without strings crossing the boundary.
pub const ERR_SHAPE: i32 = -1;
pub const ERR_DATA: i32 = -2;
pub const ERR_SINGULAR: i32 = -3;
pub const ERR_NOT_CONVERGED: i32 = -4;
pub const ERR_FAMILY: i32 = -5;
pub const ERR_NO_INFORMATION: i32 = -6;

pub(crate) fn x_ptr() -> *mut f64 { core::ptr::addr_of_mut!(X) as *mut f64 }
pub(crate) fn at(row: usize, col: usize) -> f64 { unsafe { *x_ptr().add(row * shape().1 + col) } }
pub(crate) fn y(row: usize) -> f64 { unsafe { *(core::ptr::addr_of!(Y) as *const f64).add(row) } }
pub(crate) fn offset(row: usize) -> f64 { unsafe { *(core::ptr::addr_of!(OFFSET) as *const f64).add(row) } }
pub(crate) fn stratum(row: usize) -> u32 { unsafe { *(core::ptr::addr_of!(STRATUM) as *const u32).add(row) } }
pub(crate) fn mu_ptr() -> *mut f64 { core::ptr::addr_of_mut!(MU) as *mut f64 }
pub(crate) fn beta_ptr() -> *mut f64 { core::ptr::addr_of_mut!(BETA) as *mut f64 }
pub(crate) fn inv_ptr() -> *mut f64 { core::ptr::addr_of_mut!(INFO_INVERSE) as *mut f64 }
pub(crate) fn shape() -> (usize, usize) { unsafe { SHAPE } }
/// The first `n` outcomes and offsets as slices, for a fit outside this file (glm_survey.rs).
pub(crate) fn y_slice(n: usize) -> &'static [f64] { unsafe { core::slice::from_raw_parts(core::ptr::addr_of!(Y) as *const f64, n) } }
pub(crate) fn offset_slice(n: usize) -> &'static [f64] { unsafe { core::slice::from_raw_parts(core::ptr::addr_of!(OFFSET) as *const f64, n) } }

/// Starts a design of `rows` rows and `cols` columns; every value, offset and stratum is cleared.
#[unsafe(no_mangle)]
pub extern "C" fn glm_reset(rows: u32, cols: u32) -> u32 {
    let (rows, cols) = (rows as usize, cols as usize);
    // NO COLUMNS IS A MODEL (2026-12-21, the practitioner: "Let's solve the intercept only profile"). A profile
    // interval holds one coefficient at a trial value and refits over the others; for the outcome alone there are no
    // others, so the refit is the offset by itself and there is nothing to estimate. `glm_fit` computes its
    // log-likelihood without iterating, which is the number a profile interval asks for.
    if rows == 0 || rows > MAX_ROWS || cols > MAX_COLS || rows * cols > MAX_CELLS {
        unsafe { SHAPE = (0, 0) };
        return 0;
    }
    // A NEW DESIGN FORGETS THE LAST SURVEY'S FIT (PR #69's review): its degrees of freedom were still given.
    crate::glm_survey::forget();
    unsafe {
        SHAPE = (rows, cols);
        STATS = Stats::empty();
        for r in 0..rows {
            for c in 0..cols { *x_ptr().add(r * cols + c) = 0.0; }
            *(core::ptr::addr_of_mut!(Y) as *mut f64).add(r) = 0.0;
            *(core::ptr::addr_of_mut!(OFFSET) as *mut f64).add(r) = 0.0;
            *(core::ptr::addr_of_mut!(STRATUM) as *mut u32).add(r) = NO_STRATUM;
        }
    }
    1
}

/// One cell of the design matrix.
#[unsafe(no_mangle)]
pub extern "C" fn glm_set_x(row: u32, col: u32, value: f64) -> u32 {
    let (rows, cols) = shape();
    let (row, col) = (row as usize, col as usize);
    if row >= rows || col >= cols || !value.is_finite() { return 0; }
    unsafe { *x_ptr().add(row * cols + col) = value };
    1
}

/// One row's outcome, offset (zero for none) and stratum (`u32::MAX` for none). An outcome below zero is held: a
/// linear model's outcome can be one (a temperature below 0 °C), and a count model refuses it when fitted. Refused
/// here, it was left at zero while the caller fitted on (2026-12-09).
#[unsafe(no_mangle)]
pub extern "C" fn glm_set_row(row: u32, outcome: f64, row_offset: f64, row_stratum: u32) -> u32 {
    let (rows, _) = shape();
    let row = row as usize;
    if row >= rows || !outcome.is_finite() || !row_offset.is_finite() { return 0; }
    unsafe {
        *(core::ptr::addr_of_mut!(Y) as *mut f64).add(row) = outcome;
        *(core::ptr::addr_of_mut!(OFFSET) as *mut f64).add(row) = row_offset;
        *(core::ptr::addr_of_mut!(STRATUM) as *mut u32).add(row) = row_stratum;
    }
    1
}

/// Solves `a x = b` for symmetric positive definite `a` (p x p, row-major, stride MAX_COLS) by
/// Cholesky, writing the inverse of `a` into `inverse` when asked. False when `a` is not positive
/// definite: the columns are collinear, or a level never occurs.
/// Solves with the Cholesky factor of `a`, a matrix `N` values a row, and writes its inverse at the same stride if asked.
pub(crate) fn cholesky_solve<const N: usize, const NN: usize>(a: &[f64], p: usize, b: &mut [f64], inverse: Option<&mut [f64]>) -> bool {
    const { assert!(NN == N * N) };
    let mut l = [0.0f64; NN];
    for i in 0..p {
        for j in 0..=i {
            let mut sum = a[i * N + j];
            for k in 0..j { sum -= l[i * N + k] * l[j * N + k]; }
            if i == j {
                // Relative to the diagonal, so a column measured in thousands is not mistaken for singular.
                if !(sum > 1e-12 * fabs(a[i * N + i]).max(1e-300)) { return false; }
                l[i * N + i] = sqrt(sum);
            } else {
                l[i * N + j] = sum / l[j * N + j];
            }
        }
    }
    let solve = |v: &mut [f64]| {
        for i in 0..p {
            let mut sum = v[i];
            for k in 0..i { sum -= l[i * N + k] * v[k]; }
            v[i] = sum / l[i * N + i];
        }
        for i in (0..p).rev() {
            let mut sum = v[i];
            for k in i + 1..p { sum -= l[k * N + i] * v[k]; }
            v[i] = sum / l[i * N + i];
        }
    };
    solve(b);
    if let Some(inv) = inverse {
        for c in 0..p {
            let mut e = [0.0f64; N];
            e[c] = 1.0;
            solve(&mut e);
            for r in 0..p { inv[r * N + c] = e[r]; }
        }
    }
    true
}

fn binomial_loglik(y: f64, eta: f64) -> f64 {
    // log(1 + exp(eta)) without overflow.
    let softplus = if eta > 0.0 { eta + log(1.0 + exp(-eta)) } else { log(1.0 + exp(eta)) };
    y * eta - softplus
}

/// A design the shared IRLS reads: `x` row-major with `stride` values a row, of which the first `p` are the columns.
pub(crate) struct Design<'a> {
    pub x: &'a [f64], pub stride: usize, pub rows: usize, pub p: usize, pub y: &'a [f64],
    pub offset: Option<&'a [f64]>,
    /// Prior weights, as glm's `weights`: each row's contribution to the information and the deviance.
    pub prior: Option<&'a [f64]>,
}
/// How a shared IRLS ended. The fitted values and coefficients are written however it ended.
#[derive(PartialEq, Eq, Clone, Copy, Debug)]
pub(crate) enum Ended { Converged(u32), NotConverged, Singular }

/// THE ONE IRLS (epi-kernel-1, 2026-12-11), as R's glm.fit: start from the data, solve weighted least squares on the
/// working response, and stop when the deviance changes by less than `tol` relatively. `N` is the width of its working
/// matrices, `NN` its square: 64 for regression, 12 for Farrington's model, whose few columns would otherwise pay to clear 64-wide ones.
/// Regression fits through it with
/// no prior weights; Farrington's model in surveillance.rs with its reweighting, asking for the last iteration's working
/// weights and the inverse of its information, which R's glm keeps and summary.glm and predict.glm read. Until this date
/// surveillance.rs had its own copy, with Gauss-Jordan in place of Cholesky and no step halving.
pub(crate) fn irls<const N: usize, const NN: usize>(family: u32, d: &Design, max_iter: u32, tol: f64, mu: &mut [f64], beta: &mut [f64; N],
    mut last_weights: Option<&mut [f64]>, mut last_inverse: Option<&mut [f64]>, mut eta: Option<&mut [f64]>) -> Ended {
    let (n, p) = (d.rows, d.p);
    let at = |i: usize, c: usize| d.x[i * d.stride + c];
    let off = |i: usize| d.offset.map_or(0.0, |o| o[i]);
    let prior = |i: usize| d.prior.map_or(1.0, |w| w[i]);
    let mut last_dev = f64::INFINITY;
    *beta = [0.0f64; N];
    // Starting fitted values, as glm's mustart.
    for i in 0..n {
        let yi = d.y[i];
        mu[i] = if family == POISSON { yi + 0.1 } else if family == GAUSSIAN { yi } else { (yi + 0.5) / 2.0 };
        if let Some(e) = eta.as_deref_mut() { let m = mu[i]; e[i] = if family == POISSON { log(m) } else if family == GAUSSIAN { m } else { log(m / (1.0 - m)) }; }
    }
    for iteration in 1..=max_iter {
        let mut a = [0.0f64; NN];
        let mut b = [0.0f64; N];
        for i in 0..n {
            let m = mu[i];
            // THE LINEAR PREDICTOR, kept from the last update where the caller holds it (Farrington's model, as its own
            // IRLS did), or read back from the fitted value, as the regression always has.
            let e = match eta.as_deref() { Some(held) => held[i],
                None => if family == POISSON { log(m) } else if family == GAUSSIAN { m } else { log(m / (1.0 - m)) } };
            // The variance function, and the working weight with the row's prior weight.
            let v = if family == POISSON { m } else if family == GAUSSIAN { 1.0 } else { m * (1.0 - m) };
            let w = prior(i) * v;
            if let Some(lw) = last_weights.as_deref_mut() { lw[i] = w; }
            if !(w > 0.0) || !w.is_finite() { continue; }
            let z = e - off(i) + (d.y[i] - m) / v;
            for r in 0..p {
                let xr = at(i, r);
                if xr == 0.0 { continue; }
                b[r] += w * xr * z;
                for c in 0..=r { a[r * N + c] += w * xr * at(i, c); }
            }
        }
        for r in 0..p { for c in 0..r { a[c * N + r] = a[r * N + c]; } }
        let mut next = b;
        if !cholesky_solve::<N, NN>(&a, p, &mut next, last_inverse.as_deref_mut()) { return Ended::Singular; }
        // Step halving while the deviance is not finite, as glm.fit does.
        let mut step = 1.0;
        let mut dev;
        loop {
            let mut trial = [0.0f64; N];
            for j in 0..p { trial[j] = beta[j] + step * (next[j] - beta[j]); }
            dev = 0.0;
            let mut ok = true;
            for i in 0..n {
                let mut e = off(i);
                for j in 0..p { e += at(i, j) * trial[j]; }
                let m = if family == POISSON { exp(e) } else if family == GAUSSIAN { e } else { 1.0 / (1.0 + exp(-e)) };
                if !m.is_finite() { ok = false; break; }
                if let Some(held) = eta.as_deref_mut() { held[i] = e; }
                mu[i] = if family == GAUSSIAN { m } else { m.clamp(1e-300, if family == POISSON { f64::MAX } else { 1.0 - 1e-15 }) };
                let yi = d.y[i];
                // Poisson deviance 2[y log(y/mu) - (y - mu)]; binomial -2 log-likelihood; each times its prior weight.
                dev += prior(i) * (if family == POISSON { 2.0 * ((if yi > 0.0 { yi * log(yi / mu[i]) } else { 0.0 }) - (yi - mu[i])) }
                       else if family == GAUSSIAN { (yi - mu[i]) * (yi - mu[i]) }
                       else { -2.0 * binomial_loglik(yi, e) });
            }
            if ok && dev.is_finite() { *beta = trial; break; }
            step /= 2.0;
            if step < 1e-10 { return Ended::NotConverged; }
        }
        if fabs(dev - last_dev) / (fabs(dev) + 0.1) < tol { return Ended::Converged(iteration); }
        last_dev = dev;
    }
    Ended::NotConverged
}

/// Unstratified IRLS for the regression widget, through the shared one.
pub(crate) fn fit_unstratified(family: u32, max_iter: u32, tol: f64) -> i32 {
    let (n, p) = shape();
    let x = unsafe { core::slice::from_raw_parts(x_ptr() as *const f64, n * p) };
    let ys = unsafe { core::slice::from_raw_parts(core::ptr::addr_of!(Y) as *const f64, n) };
    let offsets = unsafe { core::slice::from_raw_parts(core::ptr::addr_of!(OFFSET) as *const f64, n) };
    let mu = unsafe { core::slice::from_raw_parts_mut(mu_ptr(), n) };
    let mut beta = [0.0f64; MAX_COLS];
    let design = Design { x, stride: p, rows: n, p, y: ys, offset: Some(offsets), prior: None };
    match irls::<MAX_COLS, { MAX_COLS * MAX_COLS }>(family, &design, max_iter, tol, mu, &mut beta, None, None, None) {
        Ended::Converged(iteration) => { unsafe { STATS.iterations = iteration }; finish_unstratified(family, &beta) }
        Ended::NotConverged => ERR_NOT_CONVERGED,
        Ended::Singular => ERR_SINGULAR,
    }
}

fn finish_unstratified(family: u32, beta: &[f64; MAX_COLS]) -> i32 {
    let (n, p) = shape();
    let mut a = [0.0f64; MAX_COLS * MAX_COLS];
    let (mut loglik, mut pearson) = (0.0, 0.0);
    for i in 0..n {
        let mu = unsafe { *mu_ptr().add(i) };
        let w = if family == POISSON { mu } else if family == GAUSSIAN { 1.0 } else { mu * (1.0 - mu) };
        for r in 0..p { for c in 0..=r { a[r * MAX_COLS + c] += w * at(i, r) * at(i, c); } }
        let yi = y(i);
        loglik += if family == POISSON { yi * log(mu) - mu - lgamma1p(yi) } else if family == GAUSSIAN { 0.0 } else { yi * log(mu) + (1.0 - yi) * log(1.0 - mu) };
        pearson += (yi - mu) * (yi - mu) / w;
    }
    // The Gaussian log-likelihood at the maximum-likelihood variance, the residual sum of squares over n, as statsmodels' OLS.
    if family == GAUSSIAN { loglik = -(n as f64) / 2.0 * (log(2.0 * core::f64::consts::PI * pearson / n as f64) + 1.0); }
    for r in 0..p { for c in 0..r { a[c * MAX_COLS + r] = a[r * MAX_COLS + c]; } }
    let mut dummy = [0.0f64; MAX_COLS];
    let inv = unsafe { &mut *(inv_ptr() as *mut [f64; MAX_COLS * MAX_COLS]) };
    if !cholesky_solve::<MAX_COLS, { MAX_COLS * MAX_COLS }>(&a, p, &mut dummy, Some(inv)) { return ERR_SINGULAR; }
    for j in 0..p { unsafe { *beta_ptr().add(j) = beta[j] }; }
    unsafe {
        STATS.loglik = loglik; STATS.pearson = pearson;
        STATS.used_rows = n as u32; STATS.used_strata = 0; STATS.dropped_strata = 0; STATS.fitted = true;
    }
    STATS_ITER_OK
}
const STATS_ITER_OK: i32 = 0;

/// THE FIT WITH NOTHING TO ESTIMATE (2026-12-21): every row's linear predictor is its offset, so there is no system to
/// solve and no iteration to do. The log-likelihood is the same sum `finish_unstratified` takes, so a profile interval
/// on the one coefficient compares like with like; the Gaussian's is at its maximum-likelihood variance, as there.
/// There is no coefficient and no information matrix, so `glm_coefficient` and `glm_covariance` answer for no column.
fn fit_offset_only(family: u32) -> i32 {
    let (n, _) = shape();
    let (mut loglik, mut pearson) = (0.0, 0.0);
    for i in 0..n {
        let e = offset(i);
        let m = if family == POISSON { exp(e) } else if family == GAUSSIAN { e } else { 1.0 / (1.0 + exp(-e)) };
        if !m.is_finite() { return ERR_DATA; }
        let m = if family == GAUSSIAN { m } else { m.clamp(1e-300, if family == POISSON { f64::MAX } else { 1.0 - 1e-15 }) };
        unsafe { *mu_ptr().add(i) = m };
        let yi = y(i);
        let w = if family == POISSON { m } else if family == GAUSSIAN { 1.0 } else { m * (1.0 - m) };
        loglik += if family == POISSON { yi * log(m) - m - lgamma1p(yi) } else if family == GAUSSIAN { 0.0 } else { yi * log(m) + (1.0 - yi) * log(1.0 - m) };
        pearson += (yi - m) * (yi - m) / w;
    }
    if family == GAUSSIAN { loglik = -(n as f64) / 2.0 * (log(2.0 * core::f64::consts::PI * pearson / n as f64) + 1.0); }
    unsafe {
        STATS.loglik = loglik; STATS.pearson = pearson; STATS.iterations = 0;
        STATS.used_rows = n as u32; STATS.used_strata = 0; STATS.dropped_strata = 0; STATS.fitted = true;
    }
    STATS_ITER_OK
}

/// log(y!) for the Poisson log-likelihood, as log Γ(y + 1), so an outcome that is not whole has its own (kernel-8: a
/// sum over whole numbers had counted 2.5 as 2 and anything under 2 as 0).
pub(crate) fn lgamma1p(y: f64) -> f64 {
    libm::lgamma(y + 1.0)
}

/// Stratified Poisson: Newton on the conditional likelihood within strata, which has the same
/// coefficients as the model with one indicator per stratum.
pub(crate) fn fit_stratified(max_iter: u32, tol: f64) -> i32 {
    let (n, p) = shape();
    let mut strata = 0usize;
    for i in 0..n { let s = stratum(i); if s == NO_STRATUM { return ERR_DATA; } strata = strata.max(s as usize + 1); }
    if strata > MAX_ROWS { return ERR_DATA; }
    let mut beta = [0.0f64; MAX_COLS];
    let mut last = f64::NEG_INFINITY;
    for iteration in 1..=max_iter {
        let (score, info, loglik) = conditional_pass(&beta, strata);
        let mut step_dir = score;
        let mut a = info;
        for r in 0..p { for c in 0..r { a[c * MAX_COLS + r] = a[r * MAX_COLS + c]; } }
        if !cholesky_solve::<MAX_COLS, { MAX_COLS * MAX_COLS }>(&a, p, &mut step_dir, None) { return ERR_SINGULAR; }
        let mut step = 1.0;
        let mut trial = [0.0f64; MAX_COLS];
        loop {
            for j in 0..p { trial[j] = beta[j] + step * step_dir[j]; }
            let (_, _, l) = conditional_pass(&trial, strata);
            if l.is_finite() && l >= loglik - 1e-12 * fabs(loglik) { break; }
            step /= 2.0;
            if step < 1e-10 { return ERR_NOT_CONVERGED; }
        }
        let change = (0..p).fold(0.0f64, |m, j| m.max(fabs(trial[j] - beta[j])));
        beta = trial;
        unsafe { STATS.iterations = iteration };
        if change < tol || fabs(loglik - last) < tol * (fabs(loglik) + 0.1) {
            return finish_stratified(&beta, strata);
        }
        last = loglik;
    }
    ERR_NOT_CONVERGED
}

/// One pass over the rows in stratum order: fitted values within each stratum, the score, the
/// conditional information and the conditional log-likelihood. Rows are visited stratum by stratum by
/// scanning; strata are numbered 0.. by the caller.
fn conditional_pass(beta: &[f64; MAX_COLS], strata: usize) -> ([f64; MAX_COLS], [f64; MAX_COLS * MAX_COLS], f64) {
    let (n, p) = shape();
    let mut score = [0.0f64; MAX_COLS];
    let mut info = [0.0f64; MAX_COLS * MAX_COLS];
    let mut loglik = 0.0;
    // Per stratum accumulators in one sweep: rows are grouped by a counting sort on the stratum index.
    let order = stratum_order(strata);
    let mut start = 0;
    while start < n {
        let s = stratum(order_at(order, start));
        let mut end = start;
        while end < n && stratum(order_at(order, end)) == s { end += 1; }
        let mut n_s = 0.0; let mut max_eta = f64::NEG_INFINITY;
        for k in start..end { let i = order_at(order, k); n_s += y(i); let e = linear(i, beta); if e > max_eta { max_eta = e; } }
        if informs(n_s, end - start) {
            let mut denom = 0.0;
            for k in start..end { let i = order_at(order, k); denom += exp(linear(i, beta) - max_eta); }
            let mut mean = [0.0f64; MAX_COLS];
            for k in start..end {
                let i = order_at(order, k);
                let e = linear(i, beta);
                let prob = exp(e - max_eta) / denom;
                let mu = n_s * prob;
                unsafe { *mu_ptr().add(i) = mu };
                loglik += y(i) * (e - max_eta - log(denom));
                for r in 0..p {
                    let xr = at(i, r);
                    score[r] += xr * (y(i) - mu);
                    mean[r] += mu * xr;
                    for c in 0..=r { info[r * MAX_COLS + c] += mu * xr * at(i, c); }
                }
            }
            for r in 0..p { for c in 0..=r { info[r * MAX_COLS + c] -= mean[r] * mean[c] / n_s; } }
        } else {
            for k in start..end { unsafe { *mu_ptr().add(order_at(order, k)) = 0.0 }; }
        }
        start = end;
    }
    (score, info, loglik)
}

pub(crate) fn linear(i: usize, beta: &[f64; MAX_COLS]) -> f64 {
    let (_, p) = shape();
    let mut e = offset(i);
    for j in 0..p { e += at(i, j) * beta[j]; }
    e
}

static mut ORDER: [u32; MAX_ROWS] = [0; MAX_ROWS];
static mut COUNTS: [u32; MAX_ROWS + 1] = [0; MAX_ROWS + 1];
pub(crate) fn order_at(_grouped: (), k: usize) -> usize { unsafe { *(core::ptr::addr_of!(ORDER) as *const u32).add(k) as usize } }
/// Rows grouped by stratum, stably, by counting sort into ORDER.
pub(crate) fn stratum_order(strata: usize) {
    let (n, _) = shape();
    let counts = core::ptr::addr_of_mut!(COUNTS) as *mut u32;
    let order = core::ptr::addr_of_mut!(ORDER) as *mut u32;
    unsafe {
        for s in 0..=strata { *counts.add(s) = 0; }
        for i in 0..n { *counts.add(stratum(i) as usize + 1) += 1; }
        for s in 0..strata { *counts.add(s + 1) += *counts.add(s); }
        for i in 0..n { let s = stratum(i) as usize; *order.add(*counts.add(s) as usize) = i as u32; *counts.add(s) += 1; }
    }
}

fn finish_stratified(beta: &[f64; MAX_COLS], strata: usize) -> i32 {
    let (n, p) = shape();
    let (score, info, loglik) = conditional_pass(beta, strata);
    let _ = score;
    let mut a = info;
    for r in 0..p { for c in 0..r { a[c * MAX_COLS + r] = a[r * MAX_COLS + c]; } }
    let mut dummy = [0.0f64; MAX_COLS];
    let inv = unsafe { &mut *(inv_ptr() as *mut [f64; MAX_COLS * MAX_COLS]) };
    if !cholesky_solve::<MAX_COLS, { MAX_COLS * MAX_COLS }>(&a, p, &mut dummy, Some(inv)) { return ERR_SINGULAR; }
    // Strata that inform the fit, those that do not, and the Pearson statistic over informative rows.
    stratum_order(strata);
    let (mut used_rows, mut used_strata, mut dropped, mut multi, mut pearson) = (0u32, 0u32, 0u32, 0u32, 0.0);
    let mut start = 0;
    while start < n {
        let s = stratum(order_at((), start));
        let mut end = start; let mut n_s = 0.0;
        while end < n && stratum(order_at((), end)) == s { n_s += y(order_at((), end)); end += 1; }
        if informs(n_s, end - start) {
            used_strata += 1;
            for k in start..end {
                let i = order_at((), k); let mu = unsafe { *mu_ptr().add(i) };
                used_rows += 1; pearson += (y(i) - mu) * (y(i) - mu) / mu;
            }
        } else if unsafe { CONDITIONAL_LOGISTIC } && n_s > 1.0 { multi += 1; } else { dropped += 1; }
        start = end;
    }
    unsafe { STATS.multi_case_strata = multi };
    if used_strata == 0 { return ERR_NO_INFORMATION; }
    for j in 0..p { unsafe { *beta_ptr().add(j) = beta[j] }; }
    unsafe {
        STATS.loglik = loglik; STATS.pearson = pearson; STATS.used_rows = used_rows;
        STATS.used_strata = used_strata; STATS.dropped_strata = dropped; STATS.fitted = true;
    }
    STATS_ITER_OK
}

/// Fits the model. `family` is 0 for logistic, 1 for Poisson; `stratified` absorbs the strata set with
/// each row: for Poisson as fixed effects, for logistic as matched sets (conditional logistic regression). Returns 0 when it converged, or a negative code: -1 shape, -2 data, -3 the
/// columns are collinear, -4 no convergence, -5 family, -6 no stratum carries information.
#[unsafe(no_mangle)]
pub extern "C" fn glm_fit(family: u32, stratified: u32, max_iter: u32, tol: f64) -> i32 {
    let (n, p) = shape();
    unsafe { STATS = Stats::empty(); CONDITIONAL_LOGISTIC = false };
    if n == 0 { return ERR_SHAPE; }
    if family != BINOMIAL && family != POISSON && family != GAUSSIAN && family != NEGBIN { return ERR_FAMILY; }
    for i in 0..n {
        if family == BINOMIAL && y(i) != 0.0 && y(i) != 1.0 { return ERR_DATA; }
        if (family == POISSON || family == NEGBIN) && y(i) < 0.0 { return ERR_DATA; }
    }
    let tol = if tol > 0.0 && tol.is_finite() { tol } else { 1e-10 };
    let max_iter = if max_iter == 0 { 100 } else { max_iter };
    // NOTHING TO ESTIMATE: the linear predictor is the offset, so the fit is one pass over the rows. A stratified fit
    // has no intercept to hold in the first place, and a negative binomial fits alpha beside the coefficients, so
    // neither takes this route.
    if p == 0 {
        if family == NEGBIN { return ERR_SHAPE; }
        if stratified != 0 {
            // A STRATIFIED FIT WITH EVERY COEFFICIENT HELD (item 28, 0.237): a profile interval for the only column of a
            // conditional logistic or stratified Poisson model holds that column at each trial value, leaving nothing
            // to estimate. Its log-likelihood is the conditional one at the offset alone, and was refused as a shape
            // error, so both limits collapsed onto the estimate.
            if family != POISSON && family != BINOMIAL { return ERR_FAMILY; }
            let mut strata = 0usize;
            for i in 0..n { let s = stratum(i); if s == NO_STRATUM { return ERR_DATA; } strata = strata.max(s as usize + 1); }
            unsafe { CONDITIONAL_LOGISTIC = family == BINOMIAL };
            let code = finish_stratified(&[0.0f64; MAX_COLS], strata);
            unsafe { CONDITIONAL_LOGISTIC = false };
            return code;
        }
        return fit_offset_only(family);
    }
    if family == NEGBIN { return crate::negbin::fit(stratified != 0, max_iter, tol); }
    if stratified != 0 {
        if family != POISSON && family != BINOMIAL { return ERR_FAMILY; }
        unsafe { CONDITIONAL_LOGISTIC = family == BINOMIAL };
        let code = fit_stratified(max_iter, tol);
        unsafe { CONDITIONAL_LOGISTIC = false };
        code
    } else {
        if n <= p { return ERR_SHAPE; }
        fit_unstratified(family, max_iter, tol)
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn glm_coefficient(col: u32) -> f64 {
    let (_, p) = shape();
    if !unsafe { STATS.fitted } || col as usize >= p { return f64::NAN; }
    unsafe { *beta_ptr().add(col as usize) }
}

/// Model-based variance entry (the inverse information), before any dispersion scaling.
#[unsafe(no_mangle)]
pub extern "C" fn glm_covariance(row: u32, col: u32) -> f64 {
    let (_, p) = shape();
    if !unsafe { STATS.fitted } || row as usize >= p || col as usize >= p { return f64::NAN; }
    unsafe { *inv_ptr().add(row as usize * MAX_COLS + col as usize) }
}

/// THE VARIANCE OF A SUM OF TWO COEFFICIENTS, b_a + b_b: v_aa + v_bb + 2 v_ab, from the inverse information, or from the
/// HAC covariance with `lag` lags where `hac` is 1 (ds-7: an exposure's estimate within one level of its modifier is
/// its own coefficient plus the interaction's). Before any dispersion scaling, as `glm_covariance` is. `a` equal to `b`
/// is the variance of twice the coefficient, as the formula says.
#[unsafe(no_mangle)]
pub extern "C" fn glm_sum_variance(a: u32, b: u32, hac: u32, lag: u32, stratified: u32) -> f64 {
    let c = |r: u32, k: u32| if hac != 0 { glm_hac_covariance(r, k, lag, stratified) } else { glm_covariance(r, k) };
    c(a, a) + c(b, b) + 2.0 * c(a, b)
}

/// Student's t: the two-sided p of `t` on `df` degrees of freedom, and the value whose two-sided tail is `alpha`. For
/// linear regression's intervals and p-values, as statsmodels' OLS gives them.
#[unsafe(no_mangle)] pub extern "C" fn t_two_sided_p(t: f64, df: f64) -> f64 { crate::surveillance::t_two_sided(t, df) }
#[unsafe(no_mangle)] pub extern "C" fn t_quantile_two_sided(alpha: f64, df: f64) -> f64 { crate::pool::t_quantile_two_sided(alpha, df) }
#[unsafe(no_mangle)] pub extern "C" fn glm_iterations() -> u32 { unsafe { STATS.iterations } }
#[unsafe(no_mangle)] pub extern "C" fn glm_loglik() -> f64 { unsafe { STATS.loglik } }
#[unsafe(no_mangle)] pub extern "C" fn glm_pearson() -> f64 { unsafe { STATS.pearson } }
#[unsafe(no_mangle)] pub extern "C" fn glm_used_rows() -> u32 { unsafe { STATS.used_rows } }
#[unsafe(no_mangle)] pub extern "C" fn glm_used_strata() -> u32 { unsafe { STATS.used_strata } }
#[unsafe(no_mangle)] pub extern "C" fn glm_dropped_strata() -> u32 { unsafe { STATS.dropped_strata } }
#[unsafe(no_mangle)] pub extern "C" fn glm_multi_case_strata() -> u32 { unsafe { STATS.multi_case_strata } }
#[unsafe(no_mangle)] pub extern "C" fn glm_fitted_value(row: u32) -> f64 {
    let (n, _) = shape();
    if !unsafe { STATS.fitted } || row as usize >= n { return f64::NAN; }
    unsafe { *mu_ptr().add(row as usize) }
}

/// HAC (Newey-West, Bartlett weights) variance for the linear combination `col` and `other` of the
/// coefficients, over the rows in the order they were set, with `lag` lags. Each row's influence is its
/// column of the inverse information times the row's residual -- for a stratified fit, the row centred
/// on its stratum's fitted mean, which is the same influence the model with stratum indicators gives.
/// A row of a stratum without information has none, and keeps its place in the sequence.
#[unsafe(no_mangle)]
pub extern "C" fn glm_hac_covariance(col: u32, other: u32, lag: u32, stratified: u32) -> f64 {
    let (n, p) = shape();
    let (col, other, lag) = (col as usize, other as usize, lag as usize);
    if !unsafe { STATS.fitted } || col >= p || other >= p { return f64::NAN; }
    let inv = |r: usize, c: usize| unsafe { *inv_ptr().add(r * MAX_COLS + c) };
    // Stratum means of the columns, weighted by the fitted values, for centring.
    let mut strata = 0usize;
    if stratified != 0 { for i in 0..n { strata = strata.max(stratum(i) as usize + 1); } stratum_order(strata); }
    let influence = |i: usize, which: usize, means: &dyn Fn(usize, usize) -> f64| -> f64 {
        let mu = unsafe { *mu_ptr().add(i) };
        let resid = y(i) - mu;
        let mut g = 0.0;
        for r in 0..p { g += (at(i, r) - means(i, r)) * inv(r, which); }
        g * resid
    };
    // Two influence columns, materialised once: n x 2 values.
    static mut G: [[f64; 2]; MAX_ROWS] = [[0.0; 2]; MAX_ROWS];
    let g_ptr = core::ptr::addr_of_mut!(G) as *mut [f64; 2];
    if stratified != 0 {
        let mut start = 0;
        while start < n {
            let s = stratum(order_at((), start));
            let mut end = start; while end < n && stratum(order_at((), end)) == s { end += 1; }
            let mut mean = [0.0f64; MAX_COLS]; let mut n_s = 0.0;
            for k in start..end { let i = order_at((), k); let mu = unsafe { *mu_ptr().add(i) }; n_s += mu; for r in 0..p { mean[r] += mu * at(i, r); } }
            for k in start..end {
                let i = order_at((), k);
                let means = |_: usize, r: usize| if n_s > 0.0 { mean[r] / n_s } else { at(i, r) };
                unsafe { *g_ptr.add(i) = [influence(i, col, &means), influence(i, other, &means)] };
            }
            start = end;
        }
    } else {
        let zero = |_: usize, _: usize| 0.0;
        for i in 0..n { unsafe { *g_ptr.add(i) = [influence(i, col, &zero), influence(i, other, &zero)] }; }
    }
    let g = |i: usize| unsafe { *g_ptr.add(i) };
    let mut v = 0.0;
    for i in 0..n { let gi = g(i); v += gi[0] * gi[1]; }
    for l in 1..=lag.min(n.saturating_sub(1)) {
        let weight = 1.0 - l as f64 / (lag as f64 + 1.0);
        let mut cross = 0.0;
        for i in l..n { let a = g(i); let b = g(i - l); cross += a[0] * b[1] + b[0] * a[1]; }
        v += weight * cross;
    }
    v
}

#[cfg(test)]
mod tests {
    use super::*;

    fn load(rows: &[(f64, &[f64], f64, u32)]) {
        let p = rows[0].1.len();
        assert_eq!(glm_reset(rows.len() as u32, p as u32), 1);
        for (i, (yv, xs, off, s)) in rows.iter().enumerate() {
            for (j, v) in xs.iter().enumerate() { assert_eq!(glm_set_x(i as u32, j as u32, *v), 1); }
            assert_eq!(glm_set_row(i as u32, *yv, *off, *s), 1);
        }
    }

    /// A LINEAR OUTCOME BELOW ZERO (2026-12-09): held, not refused. The six rows above, ten lower: the slope is the same and
    /// the intercept ten less. Refused, each such row was left at zero and fitted on.
    #[test]
    fn a_linear_outcome_below_zero_is_fitted() {
        let _lock = GLM_TEST_LOCK.lock().unwrap();
        let ys = [-9.0, -7.0, -8.0, -5.0, -6.0, -4.0];
        let xs: Vec<[f64; 2]> = (1..=6).map(|x| [1.0, x as f64]).collect();
        let rows: Vec<(f64, &[f64], f64, u32)> = ys.iter().zip(&xs).map(|(y, x)| (*y, &x[..], 0.0, NO_STRATUM)).collect();
        load(&rows);
        assert_eq!(glm_fit(GAUSSIAN, 0, 0, 0.0), 0);
        assert!((glm_coefficient(0) - (0.3999999999999988 - 10.0)).abs() < 1e-9);
        assert!((glm_coefficient(1) - 0.8857142857142862).abs() < 1e-12);
        // A count below zero is still refused, when the model is fitted.
        load(&rows);
        assert_eq!(glm_fit(POISSON, 0, 0, 0.0), ERR_DATA);
    }

    /// A MODEL LIMITED BY ITS CELLS, NOT ITS COLUMNS (2026-12-09, London's ozone): 46 columns over 1,826 rows is
    /// held; 65 columns, or more cells than the buffer, is not.
    #[test]
    fn a_model_of_forty_six_columns_is_fitted() {
        let _lock = GLM_TEST_LOCK.lock().unwrap();
        let (n, p) = (1826usize, 46usize);
        assert_eq!(glm_reset(n as u32, p as u32), 1);
        for i in 0..n {
            for j in 0..p {
                let v = if j == 0 { 1.0 } else if (i + j) % p == 0 { 1.0 } else { 0.0 } + if j == 1 { i as f64 / n as f64 } else { 0.0 };
                assert_eq!(glm_set_x(i as u32, j as u32, v), 1);
            }
            assert_eq!(glm_set_row(i as u32, (3 + (i * 7) % 11) as f64, 0.0, NO_STRATUM), 1);
        }
        assert_eq!(glm_fit(POISSON, 0, 0, 0.0), 0);
        assert!(glm_coefficient(45).is_finite());
        assert_eq!(glm_reset(100, 65), 0);
        assert_eq!(glm_reset(MAX_ROWS as u32, 33), 0);
    }

    /// Linear regression is ordinary least squares: statsmodels 0.15.0's OLS on the same six rows gives these.
    #[test]
    fn a_linear_model_agrees_with_statsmodels_ols() {
        let _lock = GLM_TEST_LOCK.lock().unwrap();
        let ys = [1.0, 3.0, 2.0, 5.0, 4.0, 6.0];
        let xs: Vec<[f64; 2]> = (1..=6).map(|x| [1.0, x as f64]).collect();
        let rows: Vec<(f64, &[f64], f64, u32)> = ys.iter().zip(&xs).map(|(y, x)| (*y, &x[..], 0.0, NO_STRATUM)).collect();
        load(&rows);
        assert_eq!(glm_fit(GAUSSIAN, 0, 0, 0.0), 0);
        assert!((glm_coefficient(0) - 0.3999999999999988).abs() < 1e-12);
        assert!((glm_coefficient(1) - 0.8857142857142862).abs() < 1e-12);
        assert!((glm_pearson() - 3.771428571428572).abs() < 1e-12);
        let sigma2 = glm_pearson() / 4.0;
        assert!((sqrt(glm_covariance(1, 1) * sigma2) - 0.23211538298959905).abs() < 1e-12);
        assert!((glm_loglik() - -7.120714374834743).abs() < 1e-12);
        assert!((glm_fitted_value(0) - 1.2857142857142851).abs() < 1e-12);
        let t = t_quantile_two_sided(0.05, 4.0);
        assert!((glm_coefficient(1) - t * 0.23211538298959905 - 0.24125866677170282).abs() < 1e-9);
        assert!((t_two_sided_p(glm_coefficient(1) / 0.23211538298959905, 4.0) - 0.01884548104956269).abs() < 1e-9);
    }

    /// A two-by-two as logistic regression: the exposure's odds ratio is ad/bc, and its standard error
    /// is Woolf's, sqrt(1/a + 1/b + 1/c + 1/d).
    #[test]
    fn a_two_by_two_is_its_own_logistic_regression() {
        let _lock = GLM_TEST_LOCK.lock().unwrap();
        let (a, b, c, d) = (20usize, 80usize, 10usize, 90usize);
        let mut rows = vec![];
        for _ in 0..a { rows.push((1.0, &[1.0, 1.0][..], 0.0, NO_STRATUM)); }
        for _ in 0..b { rows.push((0.0, &[1.0, 1.0][..], 0.0, NO_STRATUM)); }
        for _ in 0..c { rows.push((1.0, &[1.0, 0.0][..], 0.0, NO_STRATUM)); }
        for _ in 0..d { rows.push((0.0, &[1.0, 0.0][..], 0.0, NO_STRATUM)); }
        load(&rows);
        assert_eq!(glm_fit(BINOMIAL, 0, 0, 0.0), 0);
        let or = exp(glm_coefficient(1));
        let woolf = sqrt(1.0 / a as f64 + 1.0 / b as f64 + 1.0 / c as f64 + 1.0 / d as f64);
        assert!((or - (20.0 * 90.0) / (80.0 * 10.0)).abs() < 1e-9, "odds ratio {or}");
        assert!((sqrt(glm_covariance(1, 1)) - woolf).abs() < 1e-9);
    }

    /// AN INTERACTION, SATURATED (ds-7): exposure, modifier and their product, two strata of a two-by-two. The exposure's
    /// estimate within the second stratum, b_x + b_x:m, is that stratum's own odds ratio, and the variance of the sum
    /// is that stratum's Woolf variance, sqrt(1/a + 1/b + 1/c + 1/d) squared.
    #[test]
    fn an_exposure_within_a_stratum_is_the_stratums_own_odds_ratio() {
        let _lock = GLM_TEST_LOCK.lock().unwrap();
        let mut rows = vec![];
        // Columns: intercept, exposure, modifier, exposure × modifier.
        let cells: [(f64, f64, usize, usize); 4] = [(0.0, 0.0, 30, 70), (1.0, 0.0, 20, 80), (0.0, 1.0, 12, 88), (1.0, 1.0, 40, 60)];
        let xs: Vec<[f64; 4]> = cells.iter().map(|&(x, m, _, _)| [1.0, x, m, x * m]).collect();
        for (k, &(_, _, cases, controls)) in cells.iter().enumerate() {
            for _ in 0..cases { rows.push((1.0, &xs[k][..], 0.0, NO_STRATUM)); }
            for _ in 0..controls { rows.push((0.0, &xs[k][..], 0.0, NO_STRATUM)); }
        }
        load(&rows);
        assert_eq!(glm_fit(BINOMIAL, 0, 0, 0.0), 0);
        let within = glm_coefficient(1) + glm_coefficient(3);
        assert!((exp(within) - (40.0 * 88.0) / (60.0 * 12.0)).abs() < 1e-8, "within {}", exp(within));
        let woolf = 1.0 / 40.0 + 1.0 / 60.0 + 1.0 / 12.0 + 1.0 / 88.0;
        assert!((glm_sum_variance(1, 3, 0, 0, 0) - woolf).abs() < 1e-9, "variance {}", glm_sum_variance(1, 3, 0, 0, 0));
        assert!((glm_sum_variance(1, 1, 0, 0, 0) - 4.0 * glm_covariance(1, 1)).abs() < 1e-12);
    }

    /// Poisson with an offset of log person-time: the exposure's rate ratio is the ratio of rates.
    #[test]
    fn an_unadjusted_poisson_model_is_the_rate_ratio() {
        let _lock = GLM_TEST_LOCK.lock().unwrap();
        load(&[(30.0, &[1.0, 1.0], log(1000.0), NO_STRATUM), (12.0, &[1.0, 0.0], log(800.0), NO_STRATUM)]);
        // Two rows and two columns fit exactly; n <= p is refused, so split each into two halves.
        load(&[(15.0, &[1.0, 1.0], log(500.0), NO_STRATUM), (15.0, &[1.0, 1.0], log(500.0), NO_STRATUM),
               (6.0, &[1.0, 0.0], log(400.0), NO_STRATUM), (6.0, &[1.0, 0.0], log(400.0), NO_STRATUM)]);
        assert_eq!(glm_fit(POISSON, 0, 0, 0.0), 0);
        let rr = exp(glm_coefficient(1));
        assert!((rr - (30.0 / 1000.0) / (12.0 / 800.0)).abs() < 1e-9, "rate ratio {rr}");
        assert!((sqrt(glm_covariance(1, 1)) - sqrt(1.0 / 30.0 + 1.0 / 12.0)).abs() < 1e-9);
    }

    /// kernel-8 (the independent review of 2026-12-02): log(y!) summed whole numbers only, so 2.5 counted as 2 and
    /// anything under 2 as 0. The reference is R's fitted means with its lgamma, -6.020761822331922.
    #[test]
    fn a_poisson_log_likelihood_holds_outcomes_that_are_not_whole() {
        let _lock = GLM_TEST_LOCK.lock().unwrap();
        load(&[(2.5, &[1.0, 0.0], 0.0, NO_STRATUM), (0.5, &[1.0, 0.0], 0.0, NO_STRATUM),
               (1.5, &[1.0, 1.0], 0.0, NO_STRATUM), (3.5, &[1.0, 1.0], 0.0, NO_STRATUM)]);
        assert_eq!(glm_fit(POISSON, 0, 0, 0.0), 0);
        assert!((exp(glm_coefficient(1)) - 2.5 / 1.5).abs() < 1e-9);
        assert!((glm_loglik() - -6.020_761_822_331_922).abs() < 1e-9, "log-likelihood {}", glm_loglik());
    }

    /// CONDITIONAL LOGISTIC REGRESSION OVER 1:1 PAIRS (item 28): the odds ratio is the case-only pairs over the
    /// control-only ones, with variance 1/b + 1/c on its logarithm. A set with two cases is left out and counted, a set
    /// with a case and no control is dropped, and neither moves the estimate.
    #[test]
    fn a_logistic_model_with_matched_sets_is_conditional() {
        let _lock = GLM_TEST_LOCK.lock().unwrap();
        let mut rows: Vec<(f64, Vec<f64>, f64, u32)> = Vec::new();
        let mut set = 0u32;
        for (count, case_x, control_x) in [(15, 1.0, 0.0), (5, 0.0, 1.0), (10, 1.0, 1.0), (20, 0.0, 0.0)] {
            for _ in 0..count { rows.push((1.0, vec![case_x], 0.0, set)); rows.push((0.0, vec![control_x], 0.0, set)); set += 1; }
        }
        rows.push((1.0, vec![1.0], 0.0, set)); rows.push((1.0, vec![0.0], 0.0, set)); rows.push((0.0, vec![0.0], 0.0, set)); set += 1;
        rows.push((1.0, vec![0.0], 0.0, set));
        let refs: Vec<(f64, &[f64], f64, u32)> = rows.iter().map(|(a, b, c, d)| (*a, &b[..], *c, *d)).collect();
        load(&refs);
        assert_eq!(glm_fit(BINOMIAL, 1, 0, 0.0), 0);
        assert!((exp(glm_coefficient(0)) - 3.0).abs() < 1e-8, "odds ratio {}", exp(glm_coefficient(0)));
        assert!((sqrt(glm_covariance(0, 0)) - sqrt(1.0 / 15.0 + 1.0 / 5.0)).abs() < 1e-8);
        assert_eq!(glm_used_strata(), 50);
        assert_eq!(glm_multi_case_strata(), 1);
        assert_eq!(glm_dropped_strata(), 1);
        // Concordant pairs inform nothing but are sets with one case and one control, so they are used.
        assert_eq!(glm_used_rows(), 100);
        // The same rows as Poisson strata still read the two-case set.
        assert_eq!(glm_fit(POISSON, 1, 0, 0.0), 0);
        assert_eq!(glm_multi_case_strata(), 0);
        assert_eq!(glm_used_strata(), 52);
    }

    /// A STRATIFIED FIT WITH NO COLUMN (item 28): the conditional log-likelihood at the offset alone, which a profile
    /// interval for a model's only column is found by. Over 1:1 pairs at offset zero each pair gives log(1/2).
    #[test]
    fn a_stratified_fit_with_no_column_is_its_conditional_log_likelihood() {
        let _lock = GLM_TEST_LOCK.lock().unwrap();
        let rows: Vec<(f64, Vec<f64>, f64, u32)> = (0..10u32).flat_map(|s| [(1.0, vec![], 0.0, s), (0.0, vec![], 0.0, s)]).collect();
        let refs: Vec<(f64, &[f64], f64, u32)> = rows.iter().map(|(a, b, c, d)| (*a, &b[..], *c, *d)).collect();
        load(&refs);
        assert_eq!(glm_fit(BINOMIAL, 1, 0, 0.0), 0);
        assert!((glm_loglik() - 10.0 * log(0.5)).abs() < 1e-12, "{}", glm_loglik());
        assert_eq!(glm_used_strata(), 10);
        assert_eq!(glm_fit(POISSON, 1, 0, 0.0), 0);
        assert!((glm_loglik() - 10.0 * log(0.5)).abs() < 1e-12);
    }

    /// Strata absorbed give the coefficient the model with one indicator per stratum gives, and a
    /// stratum with no events is counted as dropped.
    #[test]
    fn strata_absorbed_match_indicators() {
        let _lock = GLM_TEST_LOCK.lock().unwrap();
        // Three strata, a continuous exposure, counts drawn by hand.
        let data: [(f64, f64, u32); 9] = [(3.0, 0.5, 0), (5.0, 1.5, 0), (9.0, 2.5, 0),
                                          (10.0, 0.0, 1), (12.0, 1.0, 1), (20.0, 2.0, 1),
                                          (0.0, 1.0, 2), (0.0, 2.0, 2), (0.0, 0.5, 2)];
        let rows: Vec<(f64, Vec<f64>, f64, u32)> = data.iter().map(|&(yv, x, s)| (yv, vec![x], 0.0, s)).collect();
        let refs: Vec<(f64, &[f64], f64, u32)> = rows.iter().map(|(a, b, c, d)| (*a, &b[..], *c, *d)).collect();
        load(&refs);
        assert_eq!(glm_fit(POISSON, 1, 0, 0.0), 0);
        let absorbed = glm_coefficient(0);
        let absorbed_se = sqrt(glm_covariance(0, 0));
        assert_eq!(glm_dropped_strata(), 1);
        assert_eq!(glm_used_strata(), 2);
        // The same model with indicators, dropping the empty stratum (its indicator runs to minus infinity).
        let rows: Vec<(f64, Vec<f64>, f64, u32)> = data.iter().filter(|r| r.2 != 2)
            .map(|&(yv, x, s)| (yv, vec![x, if s == 0 { 1.0 } else { 0.0 }, if s == 1 { 1.0 } else { 0.0 }], 0.0, NO_STRATUM)).collect();
        let refs: Vec<(f64, &[f64], f64, u32)> = rows.iter().map(|(a, b, c, d)| (*a, &b[..], *c, *d)).collect();
        load(&refs);
        assert_eq!(glm_fit(POISSON, 0, 0, 0.0), 0);
        assert!((glm_coefficient(0) - absorbed).abs() < 1e-8, "{} vs {absorbed}", glm_coefficient(0));
        assert!((sqrt(glm_covariance(0, 0)) - absorbed_se).abs() < 1e-8);
    }

    /// Collinear columns are refused rather than fitted.
    #[test]
    fn collinear_columns_are_refused() {
        let _lock = GLM_TEST_LOCK.lock().unwrap();
        load(&[(1.0, &[1.0, 2.0], 0.0, NO_STRATUM), (0.0, &[1.0, 2.0], 0.0, NO_STRATUM), (1.0, &[1.0, 2.0], 0.0, NO_STRATUM)]);
        assert_eq!(glm_fit(BINOMIAL, 0, 0, 0.0), ERR_SINGULAR);
    }

    /// With no lags, HAC is the robust sandwich; for a saturated two-group Poisson model it equals the
    /// model-based variance, because each group's residuals sum to zero.
    #[test]
    fn hac_with_no_lag_is_the_sandwich() {
        let _lock = GLM_TEST_LOCK.lock().unwrap();
        load(&[(15.0, &[1.0, 1.0], 0.0, NO_STRATUM), (15.0, &[1.0, 1.0], 0.0, NO_STRATUM),
               (6.0, &[1.0, 0.0], 0.0, NO_STRATUM), (6.0, &[1.0, 0.0], 0.0, NO_STRATUM)]);
        assert_eq!(glm_fit(POISSON, 0, 0, 0.0), 0);
        // Equal halves: every residual is zero, so the sandwich is zero.
        assert!(glm_hac_covariance(1, 1, 0, 0).abs() < 1e-12);
    }
}
