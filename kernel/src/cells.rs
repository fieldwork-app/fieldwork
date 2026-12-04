//! WHICH CELLS AN AREA HOLDS: a cell counts when its centre is inside or on the area (2026-12-02; gis-kernel-2 in
//! docs/audits/kernel-coverage-audit.md). The one statement of the rule. `zonal.rs` totals a raster over areas by it;
//! `cells_runs` gives the cells themselves, to Sample a raster's walkthrough and to drawing a raster within its study
//! area (src/raster-areas.ts `centreRuns`). Until this date the rule was written twice, here in zonal.rs for streamed
//! rasters and in TypeScript for rasters held in memory, kept in step by care.
//!
//! Coordinates are cells: x from the grid's first column, y from its first row, growing downward, so a row's centre line
//! is y = r + 0.5. Each edge counts for the rows whose centre line lies in [low, high) of its ends, so a crossing at a
//! shared vertex is counted once; a horizontal edge crosses none. On a row, crossings are paired in order of x, even-odd,
//! as rings that never cross read holes and parts; a pair [x0, x1] holds the columns from ceil(x0 - 0.5) to
//! floor(x1 - 0.5), every cell whose centre lies between them, an end included.

use libm::{ceil, floor};

/// The first and last row an edge from y `ay` to `by` crosses, or None for a horizontal or non-finite one.
pub fn edge_rows(ay: f64, by: f64) -> Option<(i64, i64)> {
    let (low, high) = if ay < by { (ay, by) } else { (by, ay) };
    if ay == by || !low.is_finite() || !high.is_finite() {
        return None;
    }
    Some((ceil(low - 0.5) as i64, ceil(high - 0.5) as i64 - 1))
}

/// Where an edge crosses the centre line of row r.
pub fn crossing(ax: f64, ay: f64, bx: f64, by: f64, r: i64) -> f64 {
    let y = r as f64 + 0.5;
    ax + (y - ay) * (bx - ax) / (by - ay)
}

/// The columns whose centre lies between two paired crossings, or None where no centre does.
pub fn columns(x0: f64, x1: f64) -> Option<(i64, i64)> {
    let (c0, c1) = (ceil(x0 - 0.5) as i64, floor(x1 - 0.5) as i64);
    if c1 >= c0 { Some((c0, c1)) } else { None }
}

const PAGE: usize = 65_536;
static mut BASE: usize = 0;
static mut CAPACITY: usize = 0;
static mut EDGES: usize = 0;
static mut ROWS: usize = 0;
static mut RUNS: usize = 0;

#[cfg(test)]
pub static CELLS_TEST_LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());

/// Room for `bytes`, keeping the first `keep` bytes held: memory grows at its end, so what is held is copied there.
#[cfg(target_arch = "wasm32")]
fn grow(bytes: usize, keep: usize) -> bool {
    unsafe {
        if bytes <= CAPACITY {
            return true;
        }
        let Some(pages) = bytes.checked_add(PAGE - 1).map(|b| b / PAGE) else { return false };
        let old = core::arch::wasm32::memory_grow(0, pages);
        if old == usize::MAX {
            return false;
        }
        let base = old * PAGE;
        if keep > 0 {
            core::ptr::copy_nonoverlapping(BASE as *const u8, base as *mut u8, keep);
        }
        BASE = base;
        CAPACITY = pages * PAGE;
        true
    }
}
#[cfg(not(target_arch = "wasm32"))]
fn grow(bytes: usize, keep: usize) -> bool {
    unsafe {
        if bytes <= CAPACITY {
            return true;
        }
        let _ = PAGE;
        extern crate std;
        let buffer = std::vec![0u64; bytes / 8 + 1].leak();
        let base = buffer.as_mut_ptr() as usize;
        if keep > 0 {
            core::ptr::copy_nonoverlapping(BASE as *const u8, base as *mut u8, keep);
        }
        BASE = base;
        CAPACITY = bytes;
        true
    }
}

// After BASE: f64[edges*4] (ax, ay, bx, by in cells), then u32[rows] runs a row, then i32[runs*2] (first, last column),
// then f64[edges] crossings of one row, as working room.
fn edges_bytes() -> usize {
    unsafe { EDGES * 32 }
}

/// Room for one area's `edges` edges; 1, or 0 where memory could not be had.
#[unsafe(no_mangle)]
pub extern "C" fn cells_prepare(edges: u32) -> u32 {
    if !crate::fits(32 * edges as u128 + 8) {
        return 0;
    }
    unsafe {
        EDGES = edges as usize;
        ROWS = 0;
        RUNS = 0;
    }
    if grow(edges_bytes().max(8), 0) { 1 } else { 0 }
}

/// Where the edges (0), the runs a row (1) or the runs (2) are.
#[unsafe(no_mangle)]
pub extern "C" fn cells_ptr(which: u32) -> usize {
    unsafe {
        match which {
            0 => BASE,
            1 => BASE + edges_bytes(),
            _ => BASE + edges_bytes() + ROWS * 4 + (ROWS * 4) % 8,
        }
    }
}

/// The runs of each row from `first` for `rows` rows: how many a row has at `cells_ptr(1)`, and the runs, row after row,
/// at `cells_ptr(2)`. Returns how many runs in all, or -1 where memory could not be had. Each edge is visited for the rows
/// it crosses only, its crossings put in their row's place, so the work is the crossings, not rows times edges.
#[unsafe(no_mangle)]
pub extern "C" fn cells_runs(first: i32, rows: u32) -> i32 {
    let (n, first, last) = unsafe { (EDGES, first as i64, first as i64 + rows as i64 - 1) };
    let rows_n = rows as usize;
    let edge = unsafe { core::slice::from_raw_parts(BASE as *const f64, n * 4) };
    let within = |e: usize| -> Option<(i64, i64)> {
        let (a, b) = edge_rows(edge[e * 4 + 1], edge[e * 4 + 3])?;
        let (a, b) = (a.max(first), b.min(last));
        if b >= a { Some((a, b)) } else { None }
    };
    let mut crossings = 0usize;
    for e in 0..n {
        if let Some((a, b)) = within(e) {
            crossings += (b - a + 1) as usize;
        }
    }
    // After the edges: u32[rows] counts, then i32[runs*2] runs (at most half the crossings), then u32[rows + 1] where each
    // row's crossings start, then f64[crossings].
    let head = edges_bytes() + rows_n * 4 + (rows_n * 4) % 8;
    let runs_bytes = (crossings / 2 + 1) * 8;
    let starts_at = head + runs_bytes;
    let xs_at = starts_at + (rows_n + 1) * 4 + ((rows_n + 1) * 4) % 8;
    if !grow(xs_at + crossings.max(1) * 8, edges_bytes()) {
        return -1;
    }
    unsafe { ROWS = rows_n };
    let base = unsafe { BASE };
    let edge = unsafe { core::slice::from_raw_parts(base as *const f64, n * 4) };
    let counts = unsafe { core::slice::from_raw_parts_mut((base + edges_bytes()) as *mut u32, rows_n) };
    let runs = unsafe { core::slice::from_raw_parts_mut((base + head) as *mut i32, (crossings / 2 + 1) * 2) };
    let starts = unsafe { core::slice::from_raw_parts_mut((base + starts_at) as *mut u32, rows_n + 1) };
    let xs = unsafe { core::slice::from_raw_parts_mut((base + xs_at) as *mut f64, crossings.max(1)) };
    // Each row's share of the crossings, then their places, then the crossings put there.
    starts.fill(0);
    for e in 0..n {
        if let Some((a, b)) = edge_rows(edge[e * 4 + 1], edge[e * 4 + 3]) {
            for r in a.max(first)..=b.min(last) {
                starts[(r - first) as usize + 1] += 1;
            }
        }
    }
    for i in 0..rows_n {
        starts[i + 1] += starts[i];
    }
    counts.fill(0);
    for e in 0..n {
        let (ax, ay, bx, by) = (edge[e * 4], edge[e * 4 + 1], edge[e * 4 + 2], edge[e * 4 + 3]);
        if let Some((a, b)) = edge_rows(ay, by) {
            for r in a.max(first)..=b.min(last) {
                let i = (r - first) as usize;
                xs[starts[i] as usize + counts[i] as usize] = crossing(ax, ay, bx, by, r);
                counts[i] += 1;
            }
        }
    }
    let mut written = 0usize;
    for i in 0..rows_n {
        let row = &mut xs[starts[i] as usize..starts[i + 1] as usize];
        row.sort_unstable_by(|a, b| a.partial_cmp(b).unwrap_or(core::cmp::Ordering::Equal));
        let mut count = 0u32;
        let mut j = 0;
        while j + 1 < row.len() {
            if let Some((c0, c1)) = columns(row[j], row[j + 1]) {
                runs[written * 2] = c0 as i32;
                runs[written * 2 + 1] = c1 as i32;
                written += 1;
                count += 1;
            }
            j += 2;
        }
        counts[i] = count;
    }
    unsafe { RUNS = written };
    written as i32
}

#[cfg(test)]
mod tests {
    use super::*;

    fn runs_of(edges: &[[f64; 4]], first: i32, rows: u32) -> std::vec::Vec<std::vec::Vec<(i32, i32)>> {
        let _guard = CELLS_TEST_LOCK.lock().unwrap();
        assert_eq!(cells_prepare(edges.len() as u32), 1);
        let e = unsafe { core::slice::from_raw_parts_mut(cells_ptr(0) as *mut f64, edges.len() * 4) };
        for (i, x) in edges.iter().enumerate() {
            e[i * 4..i * 4 + 4].copy_from_slice(x);
        }
        let total = cells_runs(first, rows);
        assert!(total >= 0);
        let counts = unsafe { core::slice::from_raw_parts(cells_ptr(1) as *const u32, rows as usize) };
        let runs = unsafe { core::slice::from_raw_parts(cells_ptr(2) as *const i32, total as usize * 2) };
        let mut at = 0;
        counts
            .iter()
            .map(|&c| {
                let row = (0..c as usize).map(|j| (runs[(at + j) * 2], runs[(at + j) * 2 + 1])).collect();
                at += c as usize;
                row
            })
            .collect()
    }
    fn ring(points: &[(f64, f64)]) -> std::vec::Vec<[f64; 4]> {
        points.windows(2).map(|w| [w[0].0, w[0].1, w[1].0, w[1].1]).collect()
    }

    #[test]
    fn a_square_holds_the_cells_whose_centre_is_inside_or_on_it() {
        // From (1, 1) to (3.5, 3): centres at x 1.5, 2.5, 3.5 (on the edge) and rows 1 and 2.
        let sq = ring(&[(1.0, 1.0), (3.5, 1.0), (3.5, 3.0), (1.0, 3.0), (1.0, 1.0)]);
        let r = runs_of(&sq, 0, 4);
        assert_eq!(r, std::vec![std::vec![], std::vec![(1, 3)], std::vec![(1, 3)], std::vec![]]);
    }

    #[test]
    fn a_hole_is_left_out_and_a_shared_vertex_counted_once() {
        let mut edges = ring(&[(0.0, 0.0), (6.0, 0.0), (6.0, 6.0), (0.0, 6.0), (0.0, 0.0)]);
        edges.extend(ring(&[(2.0, 2.0), (4.0, 2.0), (4.0, 4.0), (2.0, 4.0), (2.0, 2.0)]));
        let r = runs_of(&edges, 2, 2);
        assert_eq!(r, std::vec![std::vec![(0, 1), (4, 5)], std::vec![(0, 1), (4, 5)]]);
        // A diamond whose side and top vertices lie on centre lines: each row one run.
        let diamond = ring(&[(3.0, 0.5), (5.5, 3.0), (3.0, 5.5), (0.5, 3.0), (3.0, 0.5)]);
        for row in runs_of(&diamond, 0, 6) {
            assert!(row.len() <= 1, "{:?}", row);
        }
    }

    #[test]
    fn the_shared_formulas_are_those_zonal_totals_by() {
        assert_eq!(edge_rows(0.2, 3.0), Some((0, 2)));
        assert_eq!(edge_rows(1.0, 1.0), None);
        assert_eq!(columns(1.0, 1.4), None);
        assert_eq!(columns(0.5, 2.5), Some((0, 2)));
    }
}
