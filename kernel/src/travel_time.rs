//! TRAVEL TIME OVER A FRICTION SURFACE: from every cell of a grid to the nearest of a set of places (health facilities),
//! the least time over the surface (TODO, travel time to care for Nigeria microplanning, 2026-11-22). Measured here first,
//! in 64-bit arithmetic over 32-bit stores; a WebGPU path is wanted only where this is too slow.
//!
//! The method is the one the Malaria Atlas Project's travel-time maps use (Weiss et al. 2018, 2020; R's gdistance):
//! each cell joins its 8 neighbours, a step costs its length times the mean of the two cells' friction, and the least
//! total is found by Dijkstra's algorithm from all the places at once. Friction is in minutes per metre; a cell whose
//! friction is not a finite number at or above 0 cannot be crossed (water, outside the area).
//!
//! The grid is a geographic one: a row's cells are as wide and as tall as the WGS84 ellipsoid makes a degree at its
//! latitude, so the caller gives each row's width (`travel_ptr(2)`) and height (`travel_ptr(3)`) in metres (heights
//! since 2026-12-02, gis-kernel-6; before, one height for every row). A step between two rows takes the mean of their
//! widths and of their heights, so a walk costs the same either way. Until 2026-12-02 the width was linear between the top
//! and bottom rows, and nothing called this module: Travel time over ground ran its own search in TypeScript
//! (docs/audits/kernel-coverage-audit.md, gis-kernel-1).
//!
//! Memory is fixed before the run, 20 bytes a cell and 32 a row: the rows' widths and heights, and the diagonals and
//! heights between each row and
//! the next (f64, the square roots taken once, before the walk; libm takes them in software), the friction and the times (f32),
//! and an indexed heap whose entries carry their own time beside the cell (u64) with each cell's place in it (u32), so a
//! cell is in the heap once, its time is lowered in place, and a comparison reads no memory outside the heap. With the
//! heap reading the times array instead, the search was 1.6 times slower than the TypeScript one it replaced (measured
//! 2026-12-02, 4 million cells).

const PAGE: usize = 65_536;
const NOT_IN_HEAP: u32 = u32::MAX;
const DONE: u32 = u32::MAX - 1;
static mut BASE: usize = 0;
static mut CAPACITY: usize = 0;
static mut WIDTH: usize = 0;
static mut HEIGHT: usize = 0;

// After BASE: f64[height] row widths, f64[height] diagonals, f32[n] friction, f32[n] times, u64[n] heap, u32[n] positions.
fn cells() -> usize {
    unsafe { WIDTH * HEIGHT }
}
fn widths_ptr() -> *mut f64 {
    unsafe { BASE as *mut f64 }
}
fn heights_ptr() -> *mut f64 {
    unsafe { (BASE + HEIGHT * 8) as *mut f64 }
}
fn diagonals_ptr() -> *mut f64 {
    unsafe { (BASE + HEIGHT * 16) as *mut f64 }
}
fn verticals_ptr() -> *mut f64 {
    unsafe { (BASE + HEIGHT * 24) as *mut f64 }
}
fn friction_ptr() -> *mut f32 {
    unsafe { (BASE + HEIGHT * 32) as *mut f32 }
}
fn time_ptr() -> *mut f32 {
    unsafe { (BASE + HEIGHT * 32 + cells() * 4) as *mut f32 }
}
fn heap_ptr() -> *mut u64 {
    unsafe { (BASE + HEIGHT * 32 + cells() * 8) as *mut u64 }
}
fn position_ptr() -> *mut u32 {
    unsafe { (BASE + HEIGHT * 32 + cells() * 16) as *mut u32 }
}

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

/// Room for a `width` × `height` grid; 1, or 0 where memory could not be had.
#[unsafe(no_mangle)]
pub extern "C" fn travel_prepare(width: u32, height: u32) -> u32 {
    if !crate::fits(20 * width as u128 * height as u128 + 32 * height as u128) {
        return 0;
    }
    let n = width as usize * height as usize;
    if n == 0 || n >= DONE as usize || !grow(n * 20 + height as usize * 32) {
        return 0;
    }
    unsafe {
        WIDTH = width as usize;
        HEIGHT = height as usize;
    }
    1
}

/// Where the friction (0), the times (1), the rows' widths (2) or heights (3) in metres are, for the caller to fill or read.
#[unsafe(no_mangle)]
pub extern "C" fn travel_ptr(which: u32) -> usize {
    match which {
        0 => friction_ptr() as usize,
        1 => time_ptr() as usize,
        2 => widths_ptr() as usize,
        _ => heights_ptr() as usize,
    }
}

/// An entry is a time and a cell in one u64: the time's bits above, the cell's below. A time is never below 0, and the
/// bits of a float at or above 0 order as the float does, so comparing entries compares times, ties by cell.
fn entry(time: f32, cell: u32) -> u64 {
    ((time.to_bits() as u64) << 32) | cell as u64
}
fn cell_of(entry: u64) -> u32 {
    entry as u32
}

struct Heap<'a> {
    entries: &'a mut [u64],
    position: &'a mut [u32],
    len: usize,
}
impl Heap<'_> {
    fn place(&mut self, i: usize, e: u64) {
        self.entries[i] = e;
        self.position[cell_of(e) as usize] = i as u32;
    }
    fn up(&mut self, mut i: usize) {
        let e = self.entries[i];
        while i > 0 {
            let parent = (i - 1) / 2;
            let p = self.entries[parent];
            if p <= e {
                break;
            }
            self.place(i, p);
            i = parent;
        }
        self.place(i, e);
    }
    fn down(&mut self, mut i: usize) {
        let e = self.entries[i];
        loop {
            let l = 2 * i + 1;
            if l >= self.len {
                break;
            }
            let r = l + 1;
            let child = if r < self.len && self.entries[r] < self.entries[l] { r } else { l };
            let c = self.entries[child];
            if e <= c {
                break;
            }
            self.place(i, c);
            i = child;
        }
        self.place(i, e);
    }
    fn push(&mut self, time: f32, cell: u32) {
        self.entries[self.len] = entry(time, cell);
        self.len += 1;
        self.up(self.len - 1);
    }
    /// A cell already in the heap, at a lower time.
    fn lower(&mut self, time: f32, cell: u32) {
        let at = self.position[cell as usize] as usize;
        self.entries[at] = entry(time, cell);
        self.up(at);
    }
    fn pop(&mut self) -> u32 {
        let top = cell_of(self.entries[0]);
        self.len -= 1;
        if self.len > 0 {
            self.entries[0] = self.entries[self.len];
            self.down(0);
        }
        self.position[top as usize] = DONE;
        top
    }
}

/// The least time from every cell to the nearest place, into the times. Before the run the caller sets each place's cell
/// to its starting time (0, or the time already spent getting there) and every other cell to anything not finite; after
/// it, a cell nothing reaches, or reaches only past `ceiling` minutes (+∞ for none), is +∞. Returns the cells reached, or
/// u32::MAX for a cell height or a row width not above 0.
#[unsafe(no_mangle)]
pub extern "C" fn travel_run(ceiling: f64) -> u32 {
    let (w, h, n) = unsafe { (WIDTH, HEIGHT, cells()) };
    let widths = unsafe { core::slice::from_raw_parts(widths_ptr(), h) };
    let heights = unsafe { core::slice::from_raw_parts(heights_ptr(), h) };
    if widths.iter().chain(heights.iter()).any(|x| !(*x > 0.0 && x.is_finite())) || ceiling.is_nan() {
        return u32::MAX;
    }
    let friction = unsafe { core::slice::from_raw_parts(friction_ptr(), n) };
    let time = unsafe { core::slice::from_raw_parts_mut(time_ptr(), n) };
    let heap_entries = unsafe { core::slice::from_raw_parts_mut(heap_ptr(), n) };
    let position = unsafe { core::slice::from_raw_parts_mut(position_ptr(), n) };
    let passable = |f: f32| f.is_finite() && f >= 0.0;
    for p in position.iter_mut() {
        *p = NOT_IN_HEAP;
    }
    for t in time.iter_mut() {
        if !(t.is_finite() && *t >= 0.0) {
            *t = f32::INFINITY;
        }
    }
    // The places, each a start; one on a cell that cannot be crossed starts nothing.
    let time_raw = time.as_mut_ptr();
    let mut heap = Heap { entries: heap_entries, position, len: 0 };
    for i in 0..n {
        let t = unsafe { *time_raw.add(i) };
        if t.is_finite() {
            if passable(friction[i]) && (t as f64) <= ceiling {
                heap.push(t, i as u32);
            } else {
                unsafe { *time_raw.add(i) = f32::INFINITY };
            }
        }
    }
    let width_at = |row: usize| -> f64 { widths[row] };
    // Between row r and row r + 1: the step straight across, the mean of their heights, and the diagonal, with the mean
    // of their widths.
    let diagonals = unsafe { core::slice::from_raw_parts_mut(diagonals_ptr(), h) };
    let verticals = unsafe { core::slice::from_raw_parts_mut(verticals_ptr(), h) };
    for r in 0..h.saturating_sub(1) {
        let dx = 0.5 * (widths[r] + widths[r + 1]);
        let dy = 0.5 * (heights[r] + heights[r + 1]);
        verticals[r] = dy;
        diagonals[r] = libm::sqrt(dx * dx + dy * dy);
    }
    let mut reached = 0u32;
    while heap.len > 0 {
        let cell = heap.pop() as usize;
        reached += 1;
        let base = unsafe { *time_raw.add(cell) } as f64;
        let (row, col) = (cell / w, cell % w);
        let here = friction[cell] as f64;
        for dr in [-1isize, 0, 1] {
            let r = row as isize + dr;
            if r < 0 || r >= h as isize {
                continue;
            }
            // The step's width is the mean of the two rows' widths, its height the cell height; the diagonal once a row pair.
            let dx = 0.5 * (width_at(row) + width_at(r as usize));
            let pair = if dr < 0 { r as usize } else { row };
            let (diagonal, vertical) = (diagonals[pair], verticals[pair]);
            for dc in [-1isize, 0, 1] {
                if dr == 0 && dc == 0 {
                    continue;
                }
                let c = col as isize + dc;
                if c < 0 || c >= w as isize {
                    continue;
                }
                let next = r as usize * w + c as usize;
                if heap.position[next] == DONE {
                    continue;
                }
                let there = friction[next];
                if !passable(there) {
                    continue;
                }
                let length = match (dr != 0, dc != 0) {
                    (true, true) => diagonal,
                    (true, false) => vertical,
                    _ => dx,
                };
                let exact = base + length * 0.5 * (here + there as f64);
                if exact > ceiling {
                    continue;
                }
                let candidate = exact as f32;
                let held = unsafe { *time_raw.add(next) };
                if candidate < held {
                    unsafe { *time_raw.add(next) = candidate };
                    if heap.position[next] == NOT_IN_HEAP {
                        heap.push(candidate, next as u32);
                    } else {
                        heap.lower(candidate, next as u32);
                    }
                }
            }
        }
    }
    reached
}

#[cfg(test)]
mod tests {
    use super::*;
    extern crate std;
    // The kernel's memory is one static region, so the tests take turns.
    static TURN: std::sync::Mutex<()> = std::sync::Mutex::new(());
    fn run(w: u32, h: u32, friction: &[f32], starts: &[(usize, f32)], size: (f64, f64, f64)) -> (u32, std::vec::Vec<f32>) {
        run_within(w, h, friction, starts, size, f64::INFINITY)
    }
    /// `size` is the cell height and the top and bottom rows' widths, the rows between linear.
    fn run_within(w: u32, h: u32, friction: &[f32], starts: &[(usize, f32)], size: (f64, f64, f64), ceiling: f64) -> (u32, std::vec::Vec<f32>) {
        let _turn = TURN.lock().unwrap_or_else(|e| e.into_inner());
        assert_eq!(travel_prepare(w, h), 1);
        let n = (w * h) as usize;
        unsafe {
            core::slice::from_raw_parts_mut(friction_ptr(), n).copy_from_slice(friction);
            let t = core::slice::from_raw_parts_mut(time_ptr(), n);
            for v in t.iter_mut() {
                *v = f32::INFINITY;
            }
            for &(i, v) in starts {
                t[i] = v;
            }
            let widths = core::slice::from_raw_parts_mut(widths_ptr(), h as usize);
            for (row, x) in widths.iter_mut().enumerate() {
                *x = if h < 2 { size.1 } else { size.1 + (size.2 - size.1) * row as f64 / (h - 1) as f64 };
            }
            core::slice::from_raw_parts_mut(heights_ptr(), h as usize).fill(size.0);
        }
        let reached = travel_run(ceiling);
        (reached, unsafe { core::slice::from_raw_parts(time_ptr(), n) }.to_vec())
    }
    #[test]
    fn uniform_friction_gives_the_eight_neighbour_distance() {
        // 1 minute per 100 m, 100 m cells: a straight step is 1 minute, a diagonal √2.
        let f = [0.01f32; 25];
        let (reached, t) = run(5, 5, &f, &[(12, 0.0)], (100.0, 100.0, 100.0));
        assert_eq!(reached, 25);
        assert!((t[13] - 1.0).abs() < 1e-5);
        assert!((t[18] - core::f32::consts::SQRT_2).abs() < 1e-5);
        // Two cells away along a knight's line: one diagonal and one straight step.
        assert!((t[14 + 5] - (1.0 + core::f32::consts::SQRT_2)).abs() < 1e-5);
    }
    #[test]
    fn a_wall_is_gone_round_and_a_cell_nothing_reaches_is_infinite() {
        // A wall down column 2 with one gap at the bottom; an island cut off at the corner.
        let mut f = [0.01f32; 25];
        for r in 0..4 {
            f[r * 5 + 2] = f32::NAN;
        }
        let (_, t) = run(5, 5, &f, &[(0, 0.0)], (100.0, 100.0, 100.0));
        assert!(t[2].is_infinite());
        assert!(t[4] > 4.0, "round the wall, not through it: {}", t[4]);
        let mut g = [0.01f32; 9];
        g[1] = f32::NAN;
        g[3] = f32::NAN;
        g[4] = f32::NAN;
        let (reached, t) = run(3, 3, &g, &[(8, 0.0)], (100.0, 100.0, 100.0));
        assert!(t[0].is_infinite(), "the corner is cut off by the three walls");
        assert_eq!(reached, 5);
    }
    #[test]
    fn the_nearest_place_wins_and_a_start_time_carries() {
        let f = [0.01f32; 10];
        let (_, t) = run(10, 1, &f, &[(0, 0.0), (9, 5.0)], (100.0, 100.0, 100.0));
        assert!((t[4] - 4.0).abs() < 1e-5);
        assert!((t[8] - 6.0).abs() < 1e-5, "the far place started 5 minutes late: {}", t[8]);
    }
    #[test]
    fn a_walk_stops_at_its_ceiling() {
        let f = [0.01f32; 10];
        let (reached, t) = run_within(10, 1, &f, &[(0, 0.0)], (100.0, 100.0, 100.0), 4.5);
        assert_eq!(reached, 5);
        assert!((t[4] - 4.0).abs() < 1e-5);
        assert!(t[5].is_infinite(), "past the ceiling is unreached: {}", t[5]);
    }
    #[test]
    fn a_narrower_row_is_crossed_faster() {
        let f = [0.01f32; 6];
        // Bottom row 50 m wide: its far cell is two half-minute steps away; the top row's far cell is nearer by the bottom
        // row and one diagonal (0.5 + √(75² + 100²)/100 = 1.75) than by its own two 100 m steps (2).
        let (_, t) = run(3, 2, &f, &[(0, 0.0), (3, 0.0)], (100.0, 100.0, 50.0));
        assert!((t[5] - 1.0).abs() < 1e-5);
        assert!((t[2] - 1.75).abs() < 1e-5, "{}", t[2]);
    }
}
