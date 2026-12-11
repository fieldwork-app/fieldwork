//! ONE GROWABLE REGION OF MEMORY PER MODULE (2026-12-11), the pattern density.rs and cells.rs write out for themselves:
//! a module asks for its bytes, gets the start of a region it alone uses, and keeps it while it is large enough. Memory
//! is never given back; a region grows only when a larger call comes.

const PAGE: usize = 65_536;

pub(crate) struct Region {
    base: usize,
    capacity: usize,
}

impl Region {
    pub(crate) const fn new() -> Self {
        Region { base: 0, capacity: 0 }
    }
    /// The region's start, at least `bytes` long, or None where memory could not be had.
    pub(crate) fn at_least(&mut self, bytes: u128) -> Option<usize> {
        if !crate::fits(bytes) {
            return None;
        }
        let bytes = bytes as usize;
        if bytes > self.capacity {
            let (base, capacity) = grow(bytes)?;
            self.base = base;
            self.capacity = capacity;
        }
        Some(self.base)
    }
    pub(crate) fn base(&self) -> usize {
        self.base
    }
}

#[cfg(target_arch = "wasm32")]
fn grow(bytes: usize) -> Option<(usize, usize)> {
    let pages = bytes.checked_add(PAGE - 1)? / PAGE;
    let old = core::arch::wasm32::memory_grow(0, pages);
    if old == usize::MAX { None } else { Some((old * PAGE, pages * PAGE)) }
}
#[cfg(not(target_arch = "wasm32"))]
fn grow(bytes: usize) -> Option<(usize, usize)> {
    extern crate std;
    let buffer = std::vec![0u64; bytes / 8 + 1].leak();
    let _ = PAGE;
    Some((buffer.as_mut_ptr() as usize, bytes))
}
