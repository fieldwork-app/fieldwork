//! Time to event (data-1, 0.237; experiment 265): Kaplan–Meier, its interval, and the log-rank test between groups.
//!
//! Subjects are added one at a time: a group, a time in days from the subject's start, and whether the event happened
//! at that time (else the subject was censored then). Every choice is that of Python's `lifelines`, so the lab can hold
//! this to it at the same settings:
//!
//! - Kaplan–Meier product limit over the distinct times: S(t) = prod (1 - d_i / n_i), n_i the subjects whose time is t_i
//!   or later. At a time with both, events are counted first, so a subject censored that day is still at risk.
//! - Greenwood's sum, sum d_i / (n_i (n_i - d_i)), and the exponential Greenwood interval (lifelines' default):
//!   S^exp(+-z sqrt(sum) / |ln S|), the lower with the plus. None (NaN) where S is 0 or 1.
//! - The log-rank test between k groups: (O - E)' V^-1 (O - E) on the first k - 1 groups, V the hypergeometric
//!   covariance, as `lifelines.statistics.multivariate_logrank_test`.
//!
//! NaN wherever a figure cannot be read: no subjects, a group out of range, a covariance that cannot be inverted.

extern crate alloc;
use alloc::vec;
use alloc::vec::Vec;

static mut TIMES: Vec<f64> = Vec::new();
static mut EVENTS: Vec<u8> = Vec::new();
static mut GROUPS: Vec<u32> = Vec::new();
/// The last curve: per row the time, at risk, events, censored, survival, lower and upper.
static mut CURVE: Vec<[f64; 7]> = Vec::new();

fn subjects() -> (&'static [f64], &'static [u8], &'static [u32]) {
    unsafe { (&*core::ptr::addr_of!(TIMES), &*core::ptr::addr_of!(EVENTS), &*core::ptr::addr_of!(GROUPS)) }
}

#[unsafe(no_mangle)]
pub extern "C" fn survival_reset() {
    unsafe {
        *core::ptr::addr_of_mut!(TIMES) = Vec::new();
        *core::ptr::addr_of_mut!(EVENTS) = Vec::new();
        *core::ptr::addr_of_mut!(GROUPS) = Vec::new();
        *core::ptr::addr_of_mut!(CURVE) = Vec::new();
    }
}

/// One subject. False where the time is not a finite number of days, zero or more, or memory is short.
#[unsafe(no_mangle)]
pub extern "C" fn survival_add(group: u32, time: f64, event: u32) -> u32 {
    if !time.is_finite() || time < 0.0 { return 0; }
    unsafe {
        let (t, e, g) = (&mut *core::ptr::addr_of_mut!(TIMES), &mut *core::ptr::addr_of_mut!(EVENTS), &mut *core::ptr::addr_of_mut!(GROUPS));
        if t.try_reserve(1).is_err() || e.try_reserve(1).is_err() || g.try_reserve(1).is_err() { return 0; }
        t.push(time); e.push(u8::from(event != 0)); g.push(group);
    }
    1
}

/// The curve of one group, held for `survival_row`: how many rows it has, one per distinct time; -1 where it has none.
#[unsafe(no_mangle)]
pub extern "C" fn survival_curve(group: u32, z: f64) -> i32 {
    let (times, events, groups) = subjects();
    let mut own: Vec<(f64, u8)> = (0..times.len()).filter(|&i| groups[i] == group).map(|i| (times[i], events[i])).collect();
    let rows = curve(&mut own, z);
    let count = rows.len();
    unsafe { *core::ptr::addr_of_mut!(CURVE) = rows; }
    if count == 0 { -1 } else { count as i32 }
}

/// A cell of the last curve: column 0 time, 1 at risk, 2 events, 3 censored, 4 survival, 5 lower, 6 upper.
#[unsafe(no_mangle)]
pub extern "C" fn survival_row(row: u32, column: u32) -> f64 {
    let rows = unsafe { &*core::ptr::addr_of!(CURVE) };
    match rows.get(row as usize) { Some(r) if column < 7 => r[column as usize], _ => f64::NAN }
}

fn curve(own: &mut [(f64, u8)], z: f64) -> Vec<[f64; 7]> {
    own.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(core::cmp::Ordering::Equal));
    let mut rows = Vec::new();
    let (mut at_risk, mut survival, mut greenwood) = (own.len() as f64, 1.0f64, 0.0f64);
    let mut i = 0;
    while i < own.len() {
        let t = own[i].0;
        let (mut d, mut c) = (0.0, 0.0);
        while i < own.len() && own[i].0 == t { if own[i].1 == 1 { d += 1.0 } else { c += 1.0 } i += 1; }
        if d > 0.0 {
            survival *= 1.0 - d / at_risk;
            greenwood += if at_risk > d { d / (at_risk * (at_risk - d)) } else { f64::INFINITY };
        }
        let (lower, upper) = interval(survival, greenwood, z);
        rows.push([t, at_risk, d, c, survival, lower, upper]);
        at_risk -= d + c;
    }
    rows
}

fn interval(survival: f64, greenwood: f64, z: f64) -> (f64, f64) {
    if !(survival > 0.0 && survival < 1.0) || !greenwood.is_finite() { return (f64::NAN, f64::NAN); }
    let spread = z * libm::sqrt(greenwood) / libm::log(survival).abs();
    (libm::pow(survival, libm::exp(spread)), libm::pow(survival, libm::exp(-spread)))
}

/// The log-rank chi-square between groups 0 to `groups` - 1, on `groups` - 1 degrees of freedom; NaN where it cannot be read.
#[unsafe(no_mangle)]
pub extern "C" fn survival_logrank(groups: u32) -> f64 {
    let (times, events, owner) = subjects();
    logrank(times, events, owner, groups as usize)
}

fn logrank(times: &[f64], events: &[u8], owner: &[u32], k: usize) -> f64 {
    if k < 2 || times.is_empty() || owner.iter().any(|&g| g as usize >= k) { return f64::NAN; }
    let mut order: Vec<usize> = (0..times.len()).collect();
    order.sort_by(|&a, &b| times[a].partial_cmp(&times[b]).unwrap_or(core::cmp::Ordering::Equal));
    let mut at_risk = vec![0.0f64; k];
    for &g in owner { at_risk[g as usize] += 1.0; }
    let m = k - 1;
    let (mut observed, mut expected) = (vec![0.0f64; k], vec![0.0f64; k]);
    let mut v = vec![vec![0.0f64; m]; m];
    let mut i = 0;
    while i < order.len() {
        let t = times[order[i]];
        let (mut d, mut left) = (vec![0.0f64; k], vec![0.0f64; k]);
        while i < order.len() && times[order[i]] == t {
            let s = order[i];
            if events[s] == 1 { d[owner[s] as usize] += 1.0; }
            left[owner[s] as usize] += 1.0;
            i += 1;
        }
        let (n, dt): (f64, f64) = (at_risk.iter().sum(), d.iter().sum());
        if dt > 0.0 && n > 0.0 {
            for j in 0..k { observed[j] += d[j]; expected[j] += at_risk[j] * dt / n; }
            if n > 1.0 {
                let f = dt * (n - dt) / (n - 1.0);
                for a in 0..m { for b in 0..m {
                    let delta = if a == b { 1.0 } else { 0.0 };
                    v[a][b] += f * at_risk[a] / n * (delta - at_risk[b] / n);
                } }
            }
        }
        for j in 0..k { at_risk[j] -= left[j]; }
    }
    let u: Vec<f64> = (0..m).map(|j| observed[j] - expected[j]).collect();
    match solve(v, u.clone()) { Some(x) => u.iter().zip(&x).map(|(a, b)| a * b).sum(), None => f64::NAN }
}

/// Gaussian elimination with partial pivoting; None where the matrix is singular.
fn solve(mut a: Vec<Vec<f64>>, mut b: Vec<f64>) -> Option<Vec<f64>> {
    let n = b.len();
    for c in 0..n {
        let p = (c..n).max_by(|&x, &y| a[x][c].abs().partial_cmp(&a[y][c].abs()).unwrap_or(core::cmp::Ordering::Equal))?;
        if a[p][c].abs() < 1e-12 { return None; }
        a.swap(c, p); b.swap(c, p);
        for r in c + 1..n {
            let f = a[r][c] / a[c][c];
            for j in c..n { a[r][j] -= f * a[c][j]; }
            b[r] -= f * b[c];
        }
    }
    let mut x = vec![0.0; n];
    for r in (0..n).rev() {
        let s: f64 = (r + 1..n).map(|j| a[r][j] * x[j]).sum();
        x[r] = (b[r] - s) / a[r][r];
    }
    Some(x)
}

#[cfg(test)]
mod tests {
    use super::*;
    static LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());
    fn near(a: f64, b: f64, tol: f64) { assert!((a - b).abs() <= tol, "{a} is not {b}"); }
    const Z: f64 = 1.959963984540054;

    /// Six subjects: events at 1 and 3, a censoring at 3 and at 4, events at 5 and 6.
    fn six() { survival_reset(); for (t, e) in [(1.0, 1), (3.0, 1), (3.0, 0), (4.0, 0), (5.0, 1), (6.0, 1)] { assert_eq!(survival_add(0, t, e), 1); } }

    #[test]
    fn product_limit_counts_events_before_censorings_on_one_day() {
        let _g = LOCK.lock().unwrap();
        six();
        assert_eq!(survival_curve(0, Z), 5);
        // Day 3: one event and one censoring among 5 at risk; the censored subject is still at risk that day.
        assert_eq!(survival_row(1, 0), 3.0); assert_eq!(survival_row(1, 1), 5.0);
        assert_eq!(survival_row(1, 2), 1.0); assert_eq!(survival_row(1, 3), 1.0);
        near(survival_row(1, 4), 5.0 / 6.0 * 4.0 / 5.0, 1e-15);
        // Day 4, a censoring only: survival unchanged, 3 at risk.
        near(survival_row(2, 4), 4.0 / 6.0, 1e-15); assert_eq!(survival_row(2, 1), 3.0);
        // Day 6, the last at risk dies: survival 0, no interval.
        assert_eq!(survival_row(4, 4), 0.0); assert!(survival_row(4, 5).is_nan());
    }

    #[test]
    fn exponential_greenwood_interval_as_lifelines_gives_it() {
        let _g = LOCK.lock().unwrap();
        six();
        survival_curve(0, Z);
        // Day 1: S = 5/6, Greenwood 1/(6*5). Written out by hand from the formula, not from lifelines.
        let s = 5.0f64 / 6.0; let spread = Z * (1.0f64 / 30.0).sqrt() / s.ln().abs();
        near(survival_row(0, 5), s.powf(spread.exp()), 1e-13);
        near(survival_row(0, 6), s.powf((-spread).exp()), 1e-13);
        assert!(survival_row(0, 5) < s && s < survival_row(0, 6));
    }

    #[test]
    fn a_time_that_is_not_a_finite_day_count_is_not_added() {
        let _g = LOCK.lock().unwrap();
        survival_reset();
        assert_eq!(survival_add(0, -1.0, 1), 0); assert_eq!(survival_add(0, f64::NAN, 0), 0);
        assert_eq!(survival_curve(0, Z), -1);
    }

    #[test]
    fn logrank_of_two_groups_matches_the_two_by_two_sums_written_out() {
        let _g = LOCK.lock().unwrap();
        // Group 0 dies at 1 and 2; group 1 at 3, and one censored at 4.
        survival_reset();
        for (g, t, e) in [(0, 1.0, 1), (0, 2.0, 1), (1, 3.0, 1), (1, 4.0, 0)] { survival_add(g, t, e); }
        // t=1: n=4 (2,2), d=1: E0=0.5, V=1*3/3*0.5*0.5=0.25. t=2: n=3 (1,2), d=1: E0=1/3, V=2/2*(1/3)(2/3)=2/9.
        // t=3: n=2 (0,2), d=1: E0=0, V=0. O0=2, E0=5/6, V=0.25+2/9=17/36. chi2=(7/6)^2/(17/36)=49/17.
        near(survival_logrank(2), 49.0 / 17.0, 1e-12);
        assert!(survival_logrank(1).is_nan());
    }

    #[test]
    fn logrank_of_three_groups_does_not_depend_on_which_group_is_left_out() {
        let _g = LOCK.lock().unwrap();
        // The statistic uses k - 1 groups; it is the same whichever is dropped, so relabelling the groups cannot move it.
        let data = [(1.0, 1), (2.0, 1), (2.0, 1), (5.0, 0), (4.0, 1), (6.0, 1), (3.0, 0), (7.0, 1)];
        let labels = [[0u32, 0, 1, 1, 2, 2, 0, 1], [2, 2, 0, 0, 1, 1, 2, 0], [1, 1, 2, 2, 0, 0, 1, 2]];
        let chis: Vec<f64> = labels.iter().map(|l| {
            survival_reset();
            for (i, (t, e)) in data.iter().enumerate() { survival_add(l[i], *t, *e); }
            survival_logrank(3)
        }).collect();
        assert!(chis[0].is_finite() && chis[0] > 0.0);
        near(chis[1], chis[0], 1e-12); near(chis[2], chis[0], 1e-12);
    }
}
