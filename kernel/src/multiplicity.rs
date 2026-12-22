//! ADJUSTED p, FOR MANY TESTS AT ONCE (audit finding stat-3; decided 2026-12-19; the practitioner, 2026-12-20: "The
//! stats and epi improvements should likely be in the Rust kernel"). Holm's step-down holds the chance of any false
//! positive among the tests at the level; Benjamini and Hochberg's step-up holds the expected share of false positives
//! among those labelled. A missing p (NaN) is left missing and not counted among the tests.
//!
//! The values in the tests are statsmodels 0.15.0's `multipletests` ('holm', 'fdr_bh') on the same p-values. Ties are
//! order-free: Holm's running maximum and Benjamini-Hochberg's running minimum give tied p-values one adjusted value,
//! whichever of them sorts first.

/// Holm's step-down.
pub const HOLM: u32 = 1;
/// Benjamini and Hochberg's step-up, the false discovery rate.
pub const FDR: u32 = 2;

pub const ERR_NOT_PREPARED: i32 = -1;
pub const ERR_METHOD: i32 = -2;

static mut BASE: usize = 0;
static mut CAPACITY: usize = 0;
static mut LENGTH: usize = 0;
const PAGE: usize = 65_536;

#[cfg(test)]
pub static MULTIPLICITY_TEST_LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());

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

/// Room for `tests` p-values at `multiplicity_ptr(0)`, their adjusted values at (1), and the order the kernel sorts
/// them in after those. 1, or 0 where memory could not be had.
#[unsafe(no_mangle)]
pub extern "C" fn multiplicity_prepare(tests: u32) -> u32 {
    if !crate::fits(tests as u128 * 3 * 8) {
        return 0;
    }
    unsafe { LENGTH = 0 };
    let n = tests as usize;
    if !grow(n.max(1) * 3 * 8) {
        return 0;
    }
    unsafe { LENGTH = n };
    1
}

/// Where the p-values (0) and the adjusted values (1) are.
#[unsafe(no_mangle)]
pub extern "C" fn multiplicity_ptr(which: u32) -> usize {
    unsafe { BASE + if which == 0 { 0 } else { LENGTH * 8 } }
}

/// Adjusts the p-values prepared, by `method`, into (1). Returns how many were counted as tests, or a negative code.
#[unsafe(no_mangle)]
pub extern "C" fn multiplicity_run(method: u32) -> i32 {
    if method != HOLM && method != FDR {
        return ERR_METHOD;
    }
    let n = unsafe { LENGTH };
    if unsafe { BASE } == 0 {
        return ERR_NOT_PREPARED;
    }
    let (p, q, order) = unsafe {
        let base = BASE as *mut f64;
        (
            core::slice::from_raw_parts(base, n),
            core::slice::from_raw_parts_mut(base.add(n), n),
            core::slice::from_raw_parts_mut(base.add(2 * n) as *mut u64, n),
        )
    };
    let mut m = 0;
    for i in 0..n {
        q[i] = f64::NAN;
        if p[i].is_finite() {
            order[m] = i as u64;
            m += 1;
        }
    }
    let order = &mut order[..m];
    order.sort_unstable_by(|&a, &b| p[a as usize].partial_cmp(&p[b as usize]).unwrap_or(core::cmp::Ordering::Equal));
    let mf = m as f64;
    if method == HOLM {
        // STEP DOWN: the k-th smallest times (m - k), never below the one before, never above 1.
        let mut running = 0.0_f64;
        for (k, &i) in order.iter().enumerate() {
            let v = ((mf - k as f64) * p[i as usize]).min(1.0);
            running = running.max(v);
            q[i as usize] = running;
        }
    } else {
        // STEP UP: the k-th smallest times m / k, never above the one after, never above 1.
        let mut running = 1.0_f64;
        for k in (0..m).rev() {
            let i = order[k] as usize;
            running = running.min((p[i] * mf / (k as f64 + 1.0)).min(1.0));
            q[i] = running;
        }
    }
    m as i32
}

#[cfg(test)]
mod tests {
    use super::*;

    fn adjust(p: &[f64], method: u32) -> std::vec::Vec<f64> {
        assert_eq!(multiplicity_prepare(p.len() as u32), 1);
        let at = multiplicity_ptr(0) as *mut f64;
        unsafe { core::ptr::copy_nonoverlapping(p.as_ptr(), at, p.len()) };
        assert!(multiplicity_run(method) >= 0);
        unsafe { core::slice::from_raw_parts(multiplicity_ptr(1) as *const f64, p.len()).to_vec() }
    }
    fn agrees(got: &[f64], want: &[f64], what: &str) {
        for (i, (a, b)) in got.iter().zip(want).enumerate() {
            assert!((a - b).abs() <= 1e-12, "{what} {i}: {a} against {b}");
        }
    }

    #[test]
    fn holm_and_bh_agree_with_statsmodels_ties_and_the_floor_included() {
        let _lock = MULTIPLICITY_TEST_LOCK.lock().unwrap();
        let mixed = [0.001, 0.008, 0.039, 0.041, 0.042, 0.06, 0.074, 0.205, 0.212, 0.216];
        agrees(&adjust(&mixed, HOLM), &[0.01, 0.072, 0.312, 0.312, 0.312, 0.312, 0.312, 0.615, 0.615, 0.615], "mixed holm");
        agrees(&adjust(&mixed, FDR), &[0.01, 0.04, 0.084, 0.084, 0.084, 0.1, 0.10571428571428572, 0.216, 0.216, 0.216], "mixed fdr");
        let ties = [0.01, 0.01, 0.03, 0.03, 0.5, 0.001, 0.001];
        agrees(&adjust(&ties, HOLM), &[0.05, 0.05, 0.09, 0.09, 0.5, 0.007, 0.007], "ties holm");
        agrees(&adjust(&ties, FDR), &[0.0175, 0.0175, 0.035, 0.035, 0.5, 0.0035, 0.0035], "ties fdr");
        let floor = [0.001, 0.001, 0.001, 0.001, 0.001, 0.002, 0.004, 0.5, 0.9, 1.0];
        agrees(&adjust(&floor, HOLM), &[0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.016, 1.0, 1.0, 1.0], "floor holm");
        agrees(&adjust(&floor, FDR), &[0.002, 0.002, 0.002, 0.002, 0.002, 0.0033333333333333335, 0.005714285714285715, 0.625, 1.0, 1.0], "floor fdr");
        agrees(&adjust(&[0.03], HOLM), &[0.03], "one holm");
        agrees(&adjust(&[0.03], FDR), &[0.03], "one fdr");
    }

    #[test]
    fn a_missing_p_is_left_missing_and_not_counted() {
        let _lock = MULTIPLICITY_TEST_LOCK.lock().unwrap();
        let got = adjust(&[0.01, f64::NAN, 0.04], HOLM);
        assert!(got[1].is_nan());
        agrees(&[got[0], got[2]], &[0.02, 0.04], "two tests, not three");
        assert_eq!(multiplicity_prepare(1), 1);
        assert_eq!(multiplicity_run(7), ERR_METHOD);
    }
}
