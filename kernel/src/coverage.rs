//! HOW MUCH OF EACH CELL AN AREA COVERS (gis-4, 2026-12-25; the practitioner: "Both"). Under the cell-centre rule
//! (cells.rs) a cell counts whole or not at all, and at ERA5's 0.25° that leaves 2,333 of Brazil's 5,570 municipalities
//! with no cell (docs/audits/gis_audit.md, section 6). Here each cell an edge crosses gets the share of it the area
//! covers, exactly; every other cell is wholly inside or wholly outside, which the centre rule already decides.
//!
//! Coordinates are the window's cells, x from its first column and y from its first row, so cell (r, c) is the square
//! [c, c+1] × [r, r+1]. The share is Green's theorem: for the area P, the integral over P of 1 within the cell equals
//! the integral around P's boundary of Hc(x)·Gr(y) dx, with Hc the column's indicator and Gr(y) = clamp(y − r, 0, 1)
//! (up to sign). Only the pieces of edges inside the column contribute, so no ring is clipped and each edge is read
//! alone. Rings must be oriented: the caller gives outer rings positive and holes negative shoelace area in these
//! coordinates, so a hole takes its share away.

const PAGE: usize = 65_536;
static mut BASE: usize = 0;
static mut CAPACITY: usize = 0;
static mut EDGES: usize = 0;
static mut LIMIT: usize = 0;

#[cfg(target_arch = "wasm32")]
fn grow(bytes: usize) -> bool {
    // A fresh block, as zonal.rs takes one: other modules grow the same memory.
    unsafe {
        if bytes <= CAPACITY { return true; }
        let Some(pages) = bytes.checked_add(PAGE - 1).map(|b| b / PAGE) else { return false };
        let old = core::arch::wasm32::memory_grow(0, pages);
        if old == usize::MAX { return false; }
        BASE = old * PAGE;
        CAPACITY = pages * PAGE;
        true
    }
}
#[cfg(not(target_arch = "wasm32"))]
fn grow(bytes: usize) -> bool {
    unsafe {
        if bytes <= CAPACITY { return true; }
        extern crate std;
        let buffer = std::vec![0u64; bytes / 8 + 1].leak();
        BASE = buffer.as_mut_ptr() as usize;
        CAPACITY = bytes;
        true
    }
}

/// ∫ from x0 to x1 of clamp(y(x) − r, 0, 1) dx for y linear from y0 at x0 to y1 at x1 (x0 < x1).
fn clamped(x0: f64, y0: f64, x1: f64, y1: f64, r: f64) -> f64 {
    let (lo, hi) = (r, r + 1.0);
    let len = x1 - x0;
    if len <= 0.0 { return 0.0; }
    if y0 == y1 { return len * (y0 - lo).clamp(0.0, 1.0); }
    // Cut where y crosses lo and hi; on each piece the clamp is 0, linear, or 1.
    let at = |y: f64| x0 + (y - y0) / (y1 - y0) * len;
    let mut cuts = [x0, x1, x0, x0];
    let mut n = 2;
    for y in [lo, hi] {
        if (y0 - y) * (y1 - y) < 0.0 { cuts[n] = at(y); n += 1; }
    }
    let cuts = &mut cuts[..n];
    cuts.sort_unstable_by(|a, b| a.partial_cmp(b).unwrap_or(core::cmp::Ordering::Equal));
    let y = |x: f64| y0 + (y1 - y0) * (x - x0) / len;
    let mut total = 0.0;
    for w in cuts.windows(2) {
        let (a, b) = (w[0], w[1]);
        if b <= a { continue; }
        let (ya, yb) = (y(a), y(b));
        total += (b - a) * ((ya - lo).clamp(0.0, 1.0) + (yb - lo).clamp(0.0, 1.0)) / 2.0;
    }
    total
}

/// The rows [first, last] the piece of edge `e` inside column [cx0, cx0 + 1) reaches, or None where it has none.
fn piece_rows(e: &[f64], cx0: f64) -> Option<(i64, i64)> {
    let (xa, ya, xb, yb) = (e[0], e[1], e[2], e[3]);
    let cx1 = cx0 + 1.0;
    let (lx, hx) = (xa.min(xb), xa.max(xb));
    let vertical_here = lx == hx && lx >= cx0 && lx < cx1;
    if !vertical_here && (hx <= cx0 || lx >= cx1) { return None; }
    let yat = |x: f64| ya + (yb - ya) * (x - xa) / (xb - xa);
    let (pa, pb) = if vertical_here { (ya, yb) } else { (yat(lx.max(cx0)), yat(hx.min(cx1))) };
    let (ly, hy) = (pa.min(pb), pa.max(pb));
    let first = libm::floor(ly) as i64;
    let last = if hy > ly && hy == libm::floor(hy) { hy as i64 - 1 } else { libm::floor(hy) as i64 };
    Some((first, last.max(first)))
}

/// Room the sweep needs: `order` and `active` hold an edge index each, `rows` the rows one column's pieces reach, with
/// repeats. False where `rows` was too small, so the caller can give more and call again.
pub struct Scratch<'a> { pub order: &'a mut [u32], pub active: &'a mut [u32], pub rows: &'a mut [i64] }

/// Each cell an edge crosses, with the share of it the area covers. `edges` are [x0, y0, x1, y1] in cells, oriented as
/// the module says. Calls `out(row, column, share)` once per crossed cell, column by column and down each column; a
/// share is in [0, 1], rounding aside. The columns are swept left to right, each reading only the edges that reach it.
pub fn crossed_cells(edges: &[f64], scratch: Scratch, mut out: impl FnMut(i64, i64, f64)) -> bool {
    let n = edges.len() / 4;
    if n == 0 { return true; }
    let e = |i: u32| &edges[i as usize * 4..i as usize * 4 + 4];
    let left = |i: u32| { let v = e(i); v[0].min(v[2]) };
    let right = |i: u32| { let v = e(i); v[0].max(v[2]) };
    let order = &mut scratch.order[..n];
    for (k, o) in order.iter_mut().enumerate() { *o = k as u32; }
    order.sort_unstable_by(|a, b| left(*a).partial_cmp(&left(*b)).unwrap_or(core::cmp::Ordering::Equal));
    let c0 = libm::floor(left(order[0])) as i64;
    let mut c1 = i64::MIN;
    for i in 0..n as u32 { c1 = c1.max(libm::floor(right(i)) as i64); }
    let (active, rows) = (scratch.active, scratch.rows);
    let (mut held, mut next) = (0usize, 0usize);
    for c in c0..=c1 {
        let cx0 = c as f64;
        // Take in the edges starting before this column ends; let go those ending before it starts.
        while next < n && left(order[next]) < cx0 + 1.0 { active[held] = order[next]; held += 1; next += 1; }
        let mut k = 0;
        for j in 0..held { if right(active[j]) >= cx0 { active[k] = active[j]; k += 1; } }
        held = k;
        // The rows the pieces in this column reach, once each.
        let mut m = 0usize;
        for j in 0..held {
            if let Some((first, last)) = piece_rows(e(active[j]), cx0) {
                for r in first..=last { if m == rows.len() { return false; } rows[m] = r; m += 1; }
            }
        }
        let rows = &mut rows[..m];
        rows.sort_unstable();
        let mut previous = None;
        for &r in rows.iter() {
            if previous == Some(r) { continue; }
            previous = Some(r);
            let rf = r as f64;
            let mut share = 0.0;
            for j in 0..held {
                let v = e(active[j]);
                let (xa, ya, xb, yb) = (v[0], v[1], v[2], v[3]);
                if xa == xb { continue; } // a vertical edge adds nothing to the integral over x
                let (sign, x0, y0, x1, y1) = if xa < xb { (1.0, xa, ya, xb, yb) } else { (-1.0, xb, yb, xa, ya) };
                let (a, b) = (x0.max(cx0), x1.min(cx0 + 1.0));
                if b <= a { continue; }
                let y = |x: f64| y0 + (y1 - y0) * (x - x0) / (x1 - x0);
                share += sign * clamped(a, y(a), b, y(b), rf);
            }
            // Green's theorem with P = −Hc·G: the share is −∮ Hc·G dx round a ring of positive shoelace area.
            out(r, c, (-share).clamp(0.0, 1.0));
        }
    }
    true
}

static mut ROWS: usize = 0;

/// Room for `edges` edges, up to `limit` crossed cells and `rows` rows of one column's pieces. Returns 1, or 0 where
/// memory could not be had.
#[unsafe(no_mangle)]
pub extern "C" fn coverage_prepare(edges: u32, limit: u32, rows: u32) -> u32 {
    let bytes = 32 * edges as u128 + 8 * edges as u128 + 24 * limit as u128 + 8 * rows as u128 + 16;
    if !crate::fits(bytes) { return 0; }
    // THE SIZES ONLY ONCE THE MEMORY IS HAD (PR #69's review): set first, a refused grow left them larger than the block.
    if !grow(bytes as usize) { return 0; }
    unsafe { EDGES = edges as usize; LIMIT = limit as usize; ROWS = rows as usize; }
    1
}

/// Where the edges are (0, f64 ×4 each), or the crossed cells (1: row, column, share as f64 ×3 each).
#[unsafe(no_mangle)]
pub extern "C" fn coverage_ptr(which: u32) -> usize {
    unsafe { if which == 0 { BASE } else { BASE + 32 * EDGES } }
}

/// The crossed cells of the edges written at `coverage_ptr(0)`: how many; −1 where there were more than the limit, −2
/// where one column's rows did not fit. The caller gives more room and calls again. A float, as a count is: an i64 would
/// reach JavaScript as a BigInt.
#[unsafe(no_mangle)]
pub extern "C" fn coverage_cells() -> f64 {
    let (edges, limit, rows, base) = unsafe { (EDGES, LIMIT, ROWS, BASE) };
    let input = unsafe { core::slice::from_raw_parts(base as *const f64, edges * 4) };
    let at = base + 32 * edges;
    let output = unsafe { core::slice::from_raw_parts_mut(at as *mut f64, limit * 3) };
    let at = at + 24 * limit;
    let order = unsafe { core::slice::from_raw_parts_mut(at as *mut u32, edges) };
    let active = unsafe { core::slice::from_raw_parts_mut((at + 4 * edges) as *mut u32, edges) };
    let row_room = unsafe { core::slice::from_raw_parts_mut((at + 8 * edges) as *mut i64, rows) };
    let mut k = 0usize;
    let mut over = false;
    let fitted = crossed_cells(input, Scratch { order, active, rows: row_room }, |r, c, s| {
        if k < limit { output[k * 3] = r as f64; output[k * 3 + 1] = c as f64; output[k * 3 + 2] = s; k += 1; } else { over = true; }
    });
    if !fitted { -2.0 } else if over { -1.0 } else { k as f64 }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Edges of rings given as (x, y) vertices, each ring oriented to positive shoelace area, or negative for a hole.
    fn edges(rings: &[(&[(f64, f64)], bool)]) -> Vec<f64> {
        let mut out = vec![];
        for (ring, hole) in rings {
            let mut v: Vec<(f64, f64)> = ring.to_vec();
            if v.first() != v.last() { v.push(v[0]); }
            let s: f64 = v.windows(2).map(|w| w[0].0 * w[1].1 - w[1].0 * w[0].1).sum();
            if (s < 0.0) != *hole { v.reverse(); }
            for w in v.windows(2) { out.extend([w[0].0, w[0].1, w[1].0, w[1].1]); }
        }
        out
    }
    fn shares(e: &[f64]) -> Vec<(i64, i64, f64)> {
        let n = e.len() / 4;
        let (mut order, mut active, mut rows) = (vec![0u32; n], vec![0u32; n], vec![0i64; 4096]);
        let mut v = vec![];
        assert!(crossed_cells(e, Scratch { order: &mut order, active: &mut active, rows: &mut rows }, |r, c, s| v.push((r, c, s))));
        v
    }
    fn at(v: &[(i64, i64, f64)], r: i64, c: i64) -> f64 { v.iter().find(|x| x.0 == r && x.1 == c).map_or(0.0, |x| x.2) }
    fn close(a: f64, b: f64) -> bool { (a - b).abs() < 1e-12 }

    #[test]
    fn a_square_inside_one_cell_covers_its_area() {
        // 0.4 by 0.5 inside cell (2, 3): its centre may be outside the square, and the cell still gets 0.2.
        let e = edges(&[(&[(3.1, 2.2), (3.5, 2.2), (3.5, 2.7), (3.1, 2.7)], false)]);
        let v = shares(&e);
        assert!(close(at(&v, 2, 3), 0.2), "{v:?}");
        assert!(v.iter().filter(|x| x.2 > 1e-12).count() == 1, "{v:?}");
    }

    #[test]
    fn a_square_across_four_cells_shares_itself_out() {
        let e = edges(&[(&[(0.5, 0.5), (1.5, 0.5), (1.5, 1.5), (0.5, 1.5)], false)]);
        let v = shares(&e);
        for (r, c) in [(0, 0), (0, 1), (1, 0), (1, 1)] { assert!(close(at(&v, r, c), 0.25), "{r} {c}: {v:?}"); }
    }

    #[test]
    fn a_triangle_half_a_cell_and_the_shares_sum_to_the_area() {
        let e = edges(&[(&[(0.0, 0.0), (1.0, 0.0), (0.0, 1.0)], false)]);
        assert!(close(at(&shares(&e), 0, 0), 0.5));
        // An irregular pentagon over many cells: the shares, and the wholly inside cells, add to its area.
        let p = [(0.3, 0.2), (4.7, 0.9), (5.2, 3.6), (2.1, 4.4), (0.1, 2.8)];
        let area: f64 = { let mut v = p.to_vec(); v.push(p[0]); v.windows(2).map(|w| w[0].0 * w[1].1 - w[1].0 * w[0].1).sum::<f64>() / 2.0 };
        let v = shares(&edges(&[(&p, false)]));
        let crossed: f64 = v.iter().map(|x| x.2).sum();
        // Cells no edge crosses and whose centre is inside are wholly covered.
        let inside = |x: f64, y: f64| { let mut c = false; let mut j = p.len() - 1; for i in 0..p.len() {
            let (xi, yi, xj, yj) = (p[i].0, p[i].1, p[j].0, p[j].1);
            if (yi > y) != (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi { c = !c; } j = i; } c };
        let mut whole = 0.0;
        for r in 0..6 { for c in 0..6 { if !v.iter().any(|x| x.0 == r && x.1 == c) && inside(c as f64 + 0.5, r as f64 + 0.5) { whole += 1.0; } } }
        assert!((crossed + whole - area).abs() < 1e-9, "{crossed} + {whole} against {area}");
        for x in &v { assert!(x.2 >= 0.0 && x.2 <= 1.0); }
    }

    #[test]
    fn a_hole_takes_its_share_away() {
        let e = edges(&[(&[(0.0, 0.0), (2.0, 0.0), (2.0, 2.0), (0.0, 2.0)], false), (&[(0.25, 0.25), (0.75, 0.25), (0.75, 0.75), (0.25, 0.75)], true)]);
        assert!(close(at(&shares(&e), 0, 0), 0.75));
    }

    #[test]
    fn edges_on_cell_lines_and_negative_cells() {
        // A cell-sized square on the lines covers its cell whole and its neighbours not at all.
        let v = shares(&edges(&[(&[(-3.0, -2.0), (-2.0, -2.0), (-2.0, -1.0), (-3.0, -1.0)], false)]));
        assert!(close(at(&v, -2, -3), 1.0), "{v:?}");
        for x in &v { if (x.0, x.1) != (-2, -3) { assert!(close(x.2, 0.0), "{v:?}"); } }
    }
}
