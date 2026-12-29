//! Rows of f64s held between calls, in room that grows to the table (2026-12-27).
//!
//! The browser sets a table one row at a time and then asks for its statistics, so the rows must outlive each call.
//! Fixed arrays held 1,024 strata and 1,024 trend levels and refused more; this room grows instead, doubling, at the end
//! of the module's memory. Memory in wasm only grows, so room outgrown is left behind: at most as much again as is held.

const PAGE: usize = 65_536;

pub struct Grown<const W: usize> {
    base: usize,
    rows: usize,
}

impl<const W: usize> Grown<W> {
    pub const fn new() -> Self {
        Grown { base: 0, rows: 0 }
    }

    /// Room for at least `rows` rows, keeping the first `keep` rows held. False where memory cannot grow that far.
    pub fn reserve(&mut self, rows: usize, keep: usize) -> bool {
        if rows <= self.rows {
            return true;
        }
        let Some(want) = rows.max(self.rows.saturating_mul(2)).max(64).checked_mul(W * 8) else { return false };
        let Some(base) = room(want) else { return false };
        let keep = keep.min(self.rows);
        if keep > 0 {
            unsafe { core::ptr::copy_nonoverlapping(self.base as *const [f64; W], base as *mut [f64; W], keep) };
        }
        self.base = base;
        self.rows = want / (W * 8);
        true
    }

    /// The row at `index`, for which room was reserved.
    pub fn at(&self, index: usize) -> [f64; W] {
        debug_assert!(index < self.rows);
        unsafe { *(self.base as *const [f64; W]).add(index) }
    }

    /// Sets the row at `index`, for which room was reserved.
    pub fn set(&mut self, index: usize, row: [f64; W]) {
        debug_assert!(index < self.rows);
        unsafe { *(self.base as *mut [f64; W]).add(index) = row };
    }
}

#[cfg(target_arch = "wasm32")]
fn room(bytes: usize) -> Option<usize> {
    let pages = bytes.checked_add(PAGE - 1)? / PAGE;
    let old = core::arch::wasm32::memory_grow(0, pages);
    if old == usize::MAX { None } else { Some(old * PAGE) }
}

#[cfg(not(target_arch = "wasm32"))]
fn room(bytes: usize) -> Option<usize> {
    let _ = PAGE;
    extern crate std;
    let buffer = std::vec![0u64; bytes / 8 + 1].leak();
    Some(buffer.as_mut_ptr() as usize)
}
