//! CAN THIS OUTLINE BE MEASURED BY ADDING ITS PARTS? (gis-kernel-5, 2026-12-11; docs/audits/kernel-coverage-audit.md.)
//! Ported from src/area-overlap.ts, whose cases were found over six review rounds of PR #15 and two of PR #16; its
//! comments there say why each check is as it is. Not where two parts share ground, nor where a hole lies outside its
//! part or two holes overlap, nor where a ring crosses itself or runs back along itself. Answered by points, edges and
//! sweeps, as the TypeScript answered them, in the same order, so the first fault found, which names the message, is the
//! same one.
//!
//! The answer, from `overlap_run`: 0 measurable; 1 a ring crosses itself; 2 a ring runs back along itself; 3 a hole lies
//! outside its part; 4 two holes of a part share ground; 5 two parts share ground. -1 a ring with fewer than two
//! vertices, which the host never sends.
//!
//! ONE OF TWO MODULES THAT ALLOCATE. Its grids and sweeps are sized by the outline, so it uses `alloc`, through a bump
//! allocator that `overlap_prepare` resets: everything this module allocated is dropped by the end of `overlap_run`. The
//! other is `union.rs`, whose i_overlay allocates through the same allocator, reset at each run (gis-kernel-8,
//! 2026-12-11). The rest keep their arrays in regions they grow themselves.

extern crate alloc;
use alloc::vec;
use alloc::vec::Vec;
use core::cell::Cell;

type P = [f64; 2];
type Edge = [P; 2];
type Box4 = [f64; 4];

const TOUCH: f64 = 1e-12;

#[derive(Clone, Copy, PartialEq, Eq)]
enum Where { In, Out, On }

/// A ring indexed in bands of latitude, so a point is tested against the few edges near it.
struct RingIndex<'a> { ring: &'a [P], south: f64, band: f64, starts: Vec<u32>, items: Vec<u32> }

fn index_ring(ring: &[P]) -> RingIndex<'_> {
    let (mut south, mut north) = (f64::INFINITY, f64::NEG_INFINITY);
    for p in ring { if p[1] < south { south = p[1]; } if p[1] > north { north = p[1]; } }
    let n = core::cmp::max(1, ceil(ring.len() as f64 / 8.0) as usize);
    let span = north - south;
    let band = (if span == 0.0 || span.is_nan() { 1.0 } else { span }) / n as f64;
    let at = |y: f64| -> usize { clamp_index(floor((y - south) / band), n) };
    let mut counts = vec![0u32; n + 1];
    let edges = ring.len().saturating_sub(1);
    for i in 0..edges { let (a, b) = (ring[i][1], ring[i + 1][1]);
        for k in at(a.min(b))..=at(a.max(b)) { counts[k + 1] += 1; } }
    for k in 0..n { counts[k + 1] += counts[k]; }
    let mut fill = counts.clone();
    let mut items = vec![0u32; counts[n] as usize];
    for i in 0..edges { let (a, b) = (ring[i][1], ring[i + 1][1]);
        for k in at(a.min(b))..=at(a.max(b)) { items[fill[k] as usize] = i as u32; fill[k] += 1; } }
    RingIndex { ring, south, band, starts: counts, items }
}

/// JavaScript's Math.min(n-1, Math.max(0, x)) as an index; NaN reads as no band.
fn clamp_index(x: f64, n: usize) -> usize {
    if x.is_nan() { return usize::MAX; }
    if x <= 0.0 { 0 } else if x >= (n - 1) as f64 { n - 1 } else { x as usize }
}

fn where_in(ix: &RingIndex, p: P) -> Where {
    let n = ix.starts.len() - 1;
    let k = clamp_index(floor((p[1] - ix.south) / ix.band), n);
    if k == usize::MAX || p[1] < ix.south - TOUCH { return Where::Out; }
    let mut inside = false;
    for &i in &ix.items[ix.starts[k] as usize..ix.starts[k + 1] as usize] {
        let (a, b) = (ix.ring[i as usize], ix.ring[i as usize + 1]);
        let cross = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
        if cross.abs() <= TOUCH * hypot(b[0] - a[0], b[1] - a[1]).max(1.0)
            && p[0] >= a[0].min(b[0]) - TOUCH && p[0] <= a[0].max(b[0]) + TOUCH
            && p[1] >= a[1].min(b[1]) - TOUCH && p[1] <= a[1].max(b[1]) + TOUCH { return Where::On; }
        if (a[1] > p[1]) != (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0] { inside = !inside; }
    }
    if inside { Where::In } else { Where::Out }
}

/// A point against a part: inside its shell and in none of its holes.
fn part_where(ix: &[RingIndex], p: P) -> Where {
    let o = where_in(&ix[0], p);
    if o != Where::In { return o; }
    for h in &ix[1..] { match where_in(h, p) { Where::On => return Where::On, Where::In => return Where::Out, Where::Out => {} } }
    Where::In
}

fn probes(rings: &[&[P]]) -> Vec<P> {
    let mut out = Vec::new();
    for r in rings { for i in 0..r.len().saturating_sub(1) {
        out.push(r[i]); out.push([(r[i][0] + r[i + 1][0]) / 2.0, (r[i][1] + r[i + 1][1]) / 2.0]); } }
    out
}

fn box_of(ring: &[P]) -> Box4 {
    let (mut w, mut s, mut e, mut n) = (f64::INFINITY, f64::INFINITY, f64::NEG_INFINITY, f64::NEG_INFINITY);
    for p in ring { if p[0] < w { w = p[0]; } if p[0] > e { e = p[0]; } if p[1] < s { s = p[1]; } if p[1] > n { n = p[1]; } }
    [w, s, e, n]
}

/// A part's probes and edges in a grid over its box, built once.
struct Gridded { bx: Box4, cols: usize, w: f64, h: f64,
    point_starts: Vec<u32>, points: Vec<P>, edge_starts: Vec<u32>, edge_items: Vec<u32>, edges: Vec<Edge>, point_count: usize,
    /// Which search last took each edge, so a search takes it once without an array of its own (a fresh one per pair of
    /// parts, never freed, ran a mainland with 2,800 islands out of memory on the first build).
    stamps: Vec<Cell<u32>>, search: Cell<u32> }

fn axis_cell(v: f64, origin: f64, size: f64, n: usize) -> usize {
    let x = floor((v - origin) / size);
    if x.is_nan() || x <= 0.0 { 0 } else if x >= (n - 1) as f64 { n - 1 } else { x as usize }
}
fn col_row(g: &Gridded, x: f64, y: f64) -> (usize, usize) { (axis_cell(x, g.bx[0], g.w, g.cols), axis_cell(y, g.bx[1], g.h, g.cols)) }

fn grid_part(rings: &[&[P]], bx: Box4) -> Gridded {
    let pts = probes(rings);
    let n = core::cmp::max(1, ceil(sqrt(pts.len() as f64 / 4.0)) as usize);
    let span = |d: f64| if d == 0.0 || d.is_nan() { 1.0 } else { d };
    let mut g = Gridded { bx, cols: n, w: span(bx[2] - bx[0]) / n as f64, h: span(bx[3] - bx[1]) / n as f64,
        point_starts: Vec::new(), points: Vec::new(), edge_starts: Vec::new(), edge_items: Vec::new(), edges: Vec::new(),
        point_count: pts.len(), stamps: Vec::new(), search: Cell::new(0) };
    let cells = n * n;
    // Points, by cell, in the order they were probed.
    let mut counts = vec![0u32; cells + 1];
    let cell_of: Vec<usize> = pts.iter().map(|p| { let (c, r) = col_row(&g, p[0], p[1]); r * n + c }).collect();
    for &c in &cell_of { counts[c + 1] += 1; }
    for k in 0..cells { counts[k + 1] += counts[k]; }
    let mut fill = counts.clone();
    let mut points = vec![[0.0; 2]; pts.len()];
    for (i, &c) in cell_of.iter().enumerate() { points[fill[c] as usize] = pts[i]; fill[c] += 1; }
    g.point_starts = counts; g.points = points;
    // Edges, each in every cell its box covers.
    for r in rings { for k in 0..r.len().saturating_sub(1) { g.edges.push([r[k], r[k + 1]]); } }
    let span_of = |g: &Gridded, e: &Edge| {
        let (c0, r0) = col_row(g, e[0][0].min(e[1][0]), e[0][1].min(e[1][1]));
        let (c1, r1) = col_row(g, e[0][0].max(e[1][0]), e[0][1].max(e[1][1]));
        (c0, r0, c1, r1) };
    let mut counts = vec![0u32; cells + 1];
    for e in &g.edges { let (c0, r0, c1, r1) = span_of(&g, e);
        for y in r0..=r1 { for x in c0..=c1 { counts[y * n + x + 1] += 1; } } }
    for k in 0..cells { counts[k + 1] += counts[k]; }
    let mut fill = counts.clone();
    let mut items = vec![0u32; counts[cells] as usize];
    for (i, e) in g.edges.iter().enumerate() { let (c0, r0, c1, r1) = span_of(&g, e);
        for y in r0..=r1 { for x in c0..=c1 { let c = y * n + x; items[fill[c] as usize] = i as u32; fill[c] += 1; } } }
    g.edge_starts = counts; g.edge_items = items;
    g.stamps = (0..g.edges.len()).map(|_| Cell::new(0)).collect();
    g
}

fn within(p: P, b: &Box4) -> bool { p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3] }

fn points_in(g: &Gridded, b: &Box4) -> Vec<P> {
    let ((c0, r0), (c1, r1)) = (col_row(g, b[0], b[1]), col_row(g, b[2], b[3]));
    let mut out = Vec::new();
    for y in r0..=r1 { for x in c0..=c1 { let c = y * g.cols + x;
        for p in &g.points[g.point_starts[c] as usize..g.point_starts[c + 1] as usize] { if within(*p, b) { out.push(*p); } } } }
    out
}

/// The edges in a box, each once, sorted from west to east (stably, by the order they were first met).
fn edges_in(g: &Gridded, b: &Box4) -> Vec<Edge> {
    let ((c0, r0), (c1, r1)) = (col_row(g, b[0], b[1]), col_row(g, b[2], b[3]));
    let search = g.search.get().wrapping_add(1);
    if search == 0 { for s in &g.stamps { s.set(0); } }
    let search = search.max(1);
    g.search.set(search);
    let mut out: Vec<Edge> = Vec::new();
    for y in r0..=r1 { for x in c0..=c1 { let c = y * g.cols + x;
        for &i in &g.edge_items[g.edge_starts[c] as usize..g.edge_starts[c + 1] as usize] {
            let e = g.edges[i as usize];
            let stamp = &g.stamps[i as usize];
            if stamp.get() != search && e[0][0].max(e[1][0]) >= b[0] && e[0][0].min(e[1][0]) <= b[2]
                && e[0][1].max(e[1][1]) >= b[1] && e[0][1].min(e[1][1]) <= b[3] { stamp.set(search); out.push(e); } } } }
    sort_west(&mut out);
    out
}

fn west_of(e: &Edge) -> f64 { e[0][0].min(e[1][0]) }
fn east_of(e: &Edge) -> f64 { e[0][0].max(e[1][0]) }
/// JavaScript's stable sort by the west end: by west, then by position before sorting.
fn sort_west(edges: &mut Vec<Edge>) {
    let mut keyed: Vec<(f64, u32, Edge)> = edges.iter().enumerate().map(|(i, e)| (west_of(e), i as u32, *e)).collect();
    keyed.sort_unstable_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(core::cmp::Ordering::Equal).then(a.1.cmp(&b.1)));
    for (k, (_, _, e)) in keyed.into_iter().enumerate() { edges[k] = e; }
}
fn ring_edges(ring: &[P]) -> Vec<Edge> {
    let mut out: Vec<Edge> = (0..ring.len().saturating_sub(1)).map(|k| [ring[k], ring[k + 1]]).collect();
    sort_west(&mut out);
    out
}

fn side(p: P, q: P, r: P) -> f64 { (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) }
fn proper(a: P, b: P, c: P, d: P) -> bool {
    let (d1, d2, d3, d4) = (side(c, d, a), side(c, d, b), side(a, b, c), side(a, b, d));
    ((d1 > 0.0 && d2 < 0.0) || (d1 < 0.0 && d2 > 0.0)) && ((d3 > 0.0 && d4 < 0.0) || (d3 < 0.0 && d4 > 0.0))
}

#[derive(PartialEq, Eq)]
enum SelfFault { Crosses, Along }

fn self_crosses(ring: &[P]) -> Option<SelfFault> {
    let mut active: Vec<Edge> = Vec::new();
    for e in ring_edges(ring) {
        let x = west_of(&e);
        active.retain(|o| east_of(o) >= x);
        for o in &active {
            if proper(e[0], e[1], o[0], o[1]) { return Some(SelfFault::Crosses); }
            if run_along(&e, o) { return Some(SelfFault::Along); }
        }
        active.push(e);
    }
    if crosses_at_vertex(&vertex_index(ring), None) { Some(SelfFault::Crosses) } else { None }
}

fn run_along(e: &Edge, o: &Edge) -> bool {
    let ([a, b], [c, d]) = (*e, *o);
    if side(a, b, c) != 0.0 || side(a, b, d) != 0.0 { return false; }
    let axis = if (b[0] - a[0]).abs() >= (b[1] - a[1]).abs() { 0 } else { 1 };
    let lo = a[axis].min(b[axis]).max(c[axis].min(d[axis]));
    let hi = a[axis].max(b[axis]).min(c[axis].max(d[axis]));
    hi > lo
}

fn same(a: P, b: P) -> bool { a[0] == b[0] && a[1] == b[1] }
fn distinct(ring: &[P]) -> Vec<P> {
    let mut out: Vec<P> = Vec::new();
    for (i, p) in ring.iter().enumerate() { if i == 0 || !same(*p, ring[i - 1]) { out.push(*p); } }
    if out.len() > 1 && !same(out[0], out[out.len() - 1]) { out.push(out[0]); }
    out
}

/// A ring's distinct vertices, its edges in a grid, and its vertex indices sorted from west to east.
struct VertexIndex { ring: Vec<P>, n: usize, grid: Gridded, order: Vec<u32>, xs: Vec<f64> }
fn vertex_index(raw: &[P]) -> VertexIndex {
    let ring = distinct(raw);
    let n = ring.len().saturating_sub(1);
    let grid = grid_part(&[&ring[..]], box_of(&ring));
    let mut order: Vec<u32> = (0..n as u32).collect();
    order.sort_unstable_by(|&i, &j| ring[i as usize][0].partial_cmp(&ring[j as usize][0]).unwrap_or(core::cmp::Ordering::Equal).then(i.cmp(&j)));
    let xs = order.iter().map(|&i| ring[i as usize][0]).collect();
    VertexIndex { ring, n, grid, order, xs }
}
fn first_at_least(xs: &[f64], x: f64) -> usize { let (mut lo, mut hi) = (0, xs.len()); while lo < hi { let m = (lo + hi) >> 1; if xs[m] < x { lo = m + 1; } else { hi = m; } } lo }

/// A CROSSING THROUGH A VERTEX, within one ring (`b` none) or between a shell and its hole.
fn crosses_at_vertex(ia: &VertexIndex, b_raw: Option<&[P]>) -> bool {
    let ib_own = b_raw.map(vertex_index);
    let ib = ib_own.as_ref().unwrap_or(ia);
    let (na, nb) = (ia.n, ib.n);
    if na < 3 || nb < 3 { return false; }
    let at = |ix: &VertexIndex, i: i64| -> P { let n = ix.n as i64; ix.ring[(((i % n) + n) % n) as usize] };
    let near = |ix: &VertexIndex, bx: Option<Box4>| -> Vec<i64> {
        match bx {
            None => ix.order.iter().map(|&i| i as i64).collect(),
            Some(b) => { let mut out = Vec::new(); let mut k = first_at_least(&ix.xs, b[0]);
                while k < ix.order.len() && ix.xs[k] <= b[2] { let i = ix.order[k] as usize; let y = ix.ring[i][1];
                    if y >= b[1] && y <= b[3] { out.push(i as i64); } k += 1; }
                out }
        }
    };
    let on_edges = |indices: &[i64], of: &VertexIndex, edges: &Gridded| -> bool {
        for &i in indices {
            let (v, before, after) = (at(of, i), at(of, i - 1), at(of, i + 1));
            for [a, b] in edges_in(edges, &[v[0], v[1], v[0], v[1]]) {
                if same(a, v) || same(b, v) { continue; }
                if side(a, b, v) != 0.0 { continue; }
                if v[0] < a[0].min(b[0]) || v[0] > a[0].max(b[0]) || v[1] < a[1].min(b[1]) || v[1] > a[1].max(b[1]) { continue; }
                let (s1, s2) = (side(a, b, before), side(a, b, after));
                if (s1 > 0.0 && s2 < 0.0) || (s1 < 0.0 && s2 > 0.0) { return true; }
            }
        }
        false
    };
    let two = b_raw.is_some();
    let near_a = near(ia, if two { Some(ib.grid.bx) } else { None });
    if on_edges(&near_a, ia, &ib.grid) { return true; }
    if two && on_edges(&near(ib, Some(ia.grid.bx)), ib, &ia.grid) { return true; }
    // Where each of B's vertices is, by position: sorted, then found by binary search. -0 and 0 are one position, as
    // the TypeScript's text key made them.
    let key = |p: P| -> P { [p[0] + 0.0, p[1] + 0.0] };
    let mut by_place: Vec<(P, u32)> = (0..nb as u32).map(|j| (key(at(ib, j as i64)), j)).collect();
    let cmp = |x: &P, y: &P| x[0].partial_cmp(&y[0]).unwrap_or(core::cmp::Ordering::Equal).then(x[1].partial_cmp(&y[1]).unwrap_or(core::cmp::Ordering::Equal));
    by_place.sort_unstable_by(|x, y| cmp(&x.0, &y.0).then(x.1.cmp(&y.1)));
    let angle = |v: P, p: P| atan2(p[1] - v[1], p[0] - v[0]);
    for &i in &near_a {
        let v = at(ia, i); let kv = key(v);
        let mut k = { let (mut lo, mut hi) = (0, by_place.len());
            while lo < hi { let m = (lo + hi) >> 1; if cmp(&by_place[m].0, &kv) == core::cmp::Ordering::Less { lo = m + 1; } else { hi = m; } } lo };
        while k < by_place.len() && same(by_place[k].0, kv) {
            let j = by_place[k].1 as i64; k += 1;
            if !two && j <= i { continue; }
            let (a1, a2, b1, b2) = (angle(v, at(ia, i - 1)), angle(v, at(ia, i + 1)), angle(v, at(ib, j - 1)), angle(v, at(ib, j + 1)));
            let (lo, hi) = (a1.min(a2), a1.max(a2));
            let inside = |t: f64| t > lo && t < hi;
            if [b1, b2].iter().any(|&t| t == a1 || t == a2) { continue; }
            if inside(b1) != inside(b2) { return true; }
        }
    }
    false
}

/// Edges of two parts that properly cross, by one sweep over both lists, each sorted from west to east.
fn properly_cross(e_list: &[Edge], f_list: &[Edge]) -> bool {
    let (mut i, mut j) = (0, 0);
    let (mut active_e, mut active_f): (Vec<Edge>, Vec<Edge>) = (Vec::new(), Vec::new());
    while i < e_list.len() || j < f_list.len() {
        let from_e = j >= f_list.len() || (i < e_list.len() && west_of(&e_list[i]) <= west_of(&f_list[j]));
        let e = if from_e { i += 1; e_list[i - 1] } else { j += 1; f_list[j - 1] };
        let x = west_of(&e);
        let others = if from_e { &mut active_f } else { &mut active_e };
        others.retain(|o| east_of(o) >= x);
        for o in others.iter() { if proper(e[0], e[1], o[0], o[1]) { return true; } }
        if from_e { active_e.push(e); } else { active_f.push(e); }
    }
    false
}

/// Which of a part's rings a point lies on: 0 its shell, k its k-th hole, -1 none.
fn ring_on(ix: &[RingIndex], p: P) -> i64 { ix.iter().position(|r| where_in(r, p) == Where::On).map_or(-1, |k| k as i64) }

/// TWO OF THESE POLYGONS SHARING GROUND, by a sweep from west to east over their boxes.
fn any_share_ground(polys: &[Vec<&[P]>]) -> bool {
    let boxes: Vec<Box4> = polys.iter().map(|rings| box_of(rings[0])).collect();
    let mut indexes: Vec<Option<Vec<RingIndex>>> = (0..polys.len()).map(|_| None).collect();
    let mut grids: Vec<Option<Gridded>> = (0..polys.len()).map(|_| None).collect();
    let mut order: Vec<u32> = (0..polys.len() as u32).collect();
    order.sort_unstable_by(|&a, &b| boxes[a as usize][0].partial_cmp(&boxes[b as usize][0]).unwrap_or(core::cmp::Ordering::Equal).then(a.cmp(&b)));
    for i in 0..order.len() {
        let a = order[i] as usize; let ba = boxes[a];
        for jj in i + 1..order.len() {
            let b = order[jj] as usize; let bb = boxes[b];
            if bb[0] > ba[2] { break; }
            if bb[1] > ba[3] || ba[1] > bb[3] { continue; }
            let both: Box4 = [ba[0].max(bb[0]), ba[1].max(bb[1]), ba[2].min(bb[2]), ba[3].min(bb[3])];
            for k in [a, b] {
                if grids[k].is_none() { grids[k] = Some(grid_part(&polys[k], boxes[k])); }
                if indexes[k].is_none() { indexes[k] = Some(polys[k].iter().map(|r| index_ring(r)).collect()); }
            }
            let m = bump::mark();
            let shared = share_pair(&grids, &indexes, a, b, &both);
            bump::release(m);
            if shared { return true; }
        }
    }
    false
}

fn share_pair(grids: &[Option<Gridded>], indexes: &[Option<Vec<RingIndex>>], a: usize, b: usize, both: &Box4) -> bool {
    let (sa, sb) = (grids[a].as_ref().unwrap(), grids[b].as_ref().unwrap());
    let (ia, ib) = (indexes[a].as_ref().unwrap(), indexes[b].as_ref().unwrap());
    let (pa, pb) = (points_in(sa, both), points_in(sb, both));
    let in_b: Vec<Where> = pa.iter().map(|&p| part_where(ib, p)).collect();
    let in_a: Vec<Where> = pb.iter().map(|&p| part_where(ia, p)).collect();
    if in_b.contains(&Where::In) || in_a.contains(&Where::In) { return true; }
    let whole_on = |ix: &[RingIndex], pts: &[P], at: &[Where], g: &Gridded| -> bool {
        if pts.len() != g.point_count || !at.iter().all(|&w| w == Where::On) { return false; }
        let first = pts.first().map(|&p| ring_on(ix, p));
        let one_hole = match first { Some(r) if r > 0 => pts.iter().all(|&p| ring_on(ix, p) == r), _ => false };
        !one_hole
    };
    if whole_on(ia, &pb, &in_a, sb) || whole_on(ib, &pa, &in_b, sa) { return true; }
    if properly_cross(&edges_in(sa, both), &edges_in(sb, both)) { return true; }
    false
}

fn measurement_fault(parts: &[Vec<&[P]>]) -> i32 {
    // EACH CHECK'S WORKING MEMORY IS GIVEN BACK when it ends (bump::mark), so a part with thousands of holes, or
    // thousands of parts, uses what one check uses at a time.
    for rings in parts { for ring in rings {
        let m = bump::mark(); let fault = self_crosses(ring); bump::release(m);
        match fault { Some(SelfFault::Crosses) => return 1, Some(SelfFault::Along) => return 2, None => {} } } }
    for rings in parts {
        if rings.len() < 2 { continue; }
        let bx = box_of(rings[0]);
        let shell = index_ring(rings[0]);
        let shell_grid = grid_part(&[rings[0]], bx);
        // The shell's vertices indexed once for all its holes, as the TypeScript kept them in a WeakMap.
        let shell_vertices = vertex_index(rings[0]);
        for hole in &rings[1..] {
            let hb = box_of(hole);
            let m = bump::mark();
            let outside = hb[0] < bx[0] || hb[1] < bx[1] || hb[2] > bx[2] || hb[3] > bx[3]
                || probes(&[hole]).iter().any(|&p| where_in(&shell, p) == Where::Out)
                || properly_cross(&edges_in(&shell_grid, &hb), &ring_edges(hole))
                || crosses_at_vertex(&shell_vertices, Some(hole));
            bump::release(m);
            if outside { return 3; }
        }
        if rings.len() > 2 {
            let holes: Vec<Vec<&[P]>> = rings[1..].iter().map(|h| vec![*h]).collect();
            if any_share_ground(&holes) { return 4; }
        }
    }
    if parts.len() > 1 && any_share_ground(parts) { return 5; }
    0
}

fn floor(x: f64) -> f64 { libm::floor(x) }
fn ceil(x: f64) -> f64 { libm::ceil(x) }
fn sqrt(x: f64) -> f64 { libm::sqrt(x) }
fn hypot(x: f64, y: f64) -> f64 { libm::hypot(x, y) }
fn atan2(y: f64, x: f64) -> f64 { libm::atan2(y, x) }

// THE OUTLINE, as the host writes it: f64[vertices*2] coordinates, u32[polygons+1] each polygon's first ring, u32[rings+1]
// each ring's first vertex. Held in vectors this module allocates, so `overlap_ptr` can hand out where they are.
static mut COORDS: Vec<f64> = Vec::new();
static mut POLYGONS: Vec<u32> = Vec::new();
static mut RINGS: Vec<u32> = Vec::new();

/// Sizes the outline's arrays. False where they would not fit in memory.
#[unsafe(no_mangle)]
pub extern "C" fn overlap_prepare(polygons: u32, rings: u32, vertices: u32) -> u32 {
    let bytes = vertices as u128 * 16 + (polygons as u128 + rings as u128 + 2) * 4;
    if !crate::fits(bytes) { return 0; }
    unsafe {
        let (c, p, r) = (&mut *core::ptr::addr_of_mut!(COORDS), &mut *core::ptr::addr_of_mut!(POLYGONS), &mut *core::ptr::addr_of_mut!(RINGS));
        *c = Vec::new(); *p = Vec::new(); *r = Vec::new();
        bump::reset();
        if c.try_reserve_exact(vertices as usize * 2).is_err() || p.try_reserve_exact(polygons as usize + 1).is_err()
            || r.try_reserve_exact(rings as usize + 1).is_err() { return 0; }
        c.resize(vertices as usize * 2, 0.0); p.resize(polygons as usize + 1, 0); r.resize(rings as usize + 1, 0);
    }
    1
}

#[unsafe(no_mangle)]
pub extern "C" fn overlap_ptr(which: u32) -> usize {
    unsafe { match which {
        0 => (*core::ptr::addr_of!(COORDS)).as_ptr() as usize,
        1 => (*core::ptr::addr_of!(POLYGONS)).as_ptr() as usize,
        _ => (*core::ptr::addr_of!(RINGS)).as_ptr() as usize,
    } }
}

#[unsafe(no_mangle)]
pub extern "C" fn overlap_run() -> i32 {
    let (coords, polygons, rings) = unsafe { (&*core::ptr::addr_of!(COORDS), &*core::ptr::addr_of!(POLYGONS), &*core::ptr::addr_of!(RINGS)) };
    let points: &[P] = unsafe { core::slice::from_raw_parts(coords.as_ptr() as *const P, coords.len() / 2) };
    let mut parts: Vec<Vec<&[P]>> = Vec::new();
    for k in 0..polygons.len().saturating_sub(1) {
        let mut part = Vec::new();
        for r in polygons[k] as usize..polygons[k + 1] as usize {
            let (from, to) = (rings[r] as usize, rings[r + 1] as usize);
            if to > points.len() || to < from + 2 { return -1; }
            part.push(&points[from..to]);
        }
        if part.is_empty() { return -1; }
        parts.push(part);
    }
    measurement_fault(&parts)
}

/// THE BUMP ALLOCATOR. Memory is taken from the end of the module's memory in chunks; `reset` starts again at the
/// largest chunk held, so a repeated check of the same outline grows memory once and then reuses it.
#[cfg(not(test))]
pub(crate) mod bump {
    use core::alloc::{GlobalAlloc, Layout};
    const PAGE: usize = 65_536;
    // The largest chunk held, which `reset` starts from; and the chunk in use, from CUR to LIMIT, NEXT its first free byte.
    static mut START: usize = 0;
    static mut END: usize = 0;
    static mut CUR: usize = 0;
    static mut NEXT: usize = 0;
    static mut LIMIT: usize = 0;
    pub fn reset() { unsafe { CUR = START; NEXT = START; LIMIT = END; } }
    /// Where the allocator stands; `release` returns to it, giving back everything allocated since. Nothing allocated
    /// after a mark may be kept past its release.
    pub fn mark() -> (usize, usize, usize) { unsafe { (CUR, NEXT, LIMIT) } }
    /// GROWN PAGES SURVIVE THE RELEASE THAT FREES WHAT WAS PUT IN THEM (2026-12-21, the second review of PR #65).
    /// Nothing allocated after a mark may be kept past its release -- but the PAGES are not an allocation, and giving
    /// them back to the operating system is not something wasm can do: `memory_grow` only ever grows. Restoring the
    /// mark's limit therefore hid the pages rather than freeing them, so the next call grew the memory again and
    /// orphaned the chunk before it. Measured on 0cda504f: 500 points kept out of a 2,000-vertex water polygon grew
    /// the kernel by 768 MiB in one call, and 8,000 points reached 4 GiB and trapped.
    ///
    /// Three cases. Where the allocation stayed in this chunk (`CUR == m.0`), the limit may have been pushed out and is
    /// kept at whichever is larger: everything from the mark's `NEXT` upwards is free again. Where it moved to a new
    /// arena that begins at or above the mark's limit (`START >= m.2`), nothing live sits in that arena -- every byte
    /// live before the mark is below `m.1` -- so the allocator carries on in it from its start. Otherwise the mark is
    /// restored exactly, as before.
    pub fn release(m: (usize, usize, usize)) {
        unsafe {
            if CUR == m.0 { (CUR, NEXT, LIMIT) = (m.0, m.1, LIMIT.max(m.2)); }
            else if START >= m.2 { (CUR, NEXT, LIMIT) = (START, START, END); }
            else { (CUR, NEXT, LIMIT) = m; }
        }
    }
    #[cfg(target_arch = "wasm32")]
    fn grow(bytes: usize) -> Option<(usize, usize)> {
        let pages = bytes.checked_add(PAGE - 1)? / PAGE;
        let old = core::arch::wasm32::memory_grow(0, pages);
        if old == usize::MAX { None } else { Some((old * PAGE, old * PAGE + pages * PAGE)) }
    }
    #[cfg(not(target_arch = "wasm32"))]
    fn grow(_bytes: usize) -> Option<(usize, usize)> { None }
    fn aligned(at: usize, align: usize) -> Option<usize> { Some(at.checked_add(align - 1)? & !(align - 1)) }
    pub struct Bump;
    unsafe impl GlobalAlloc for Bump {
        unsafe fn alloc(&self, layout: Layout) -> *mut u8 {
            unsafe {
                if NEXT != 0 {
                    if let Some(at) = aligned(NEXT, layout.align()) {
                        if let Some(end) = at.checked_add(layout.size()) { if end <= LIMIT { NEXT = end; return at as *mut u8; } }
                    }
                }
                // MORE MEMORY at its end, at least as much as the chunk in use, so a growing outline doubles its chunk.
                let Some(want) = layout.size().checked_add(layout.align()).and_then(|w| w.checked_add((LIMIT - CUR).max(PAGE))) else { return core::ptr::null_mut() };
                let Some((from, to)) = grow(want) else { return core::ptr::null_mut() };
                if NEXT != 0 && from == LIMIT { LIMIT = to; } else { CUR = from; NEXT = from; LIMIT = to; }
                if LIMIT - CUR > END - START { START = CUR; END = LIMIT; }
                let Some(at) = aligned(NEXT, layout.align()) else { return core::ptr::null_mut() };
                NEXT = at + layout.size();
                at as *mut u8
            }
        }
        /// The last allocation is given back, so a vector dropped before anything newer frees its memory.
        unsafe fn dealloc(&self, ptr: *mut u8, layout: Layout) {
            unsafe { if ptr as usize + layout.size() == NEXT && ptr as usize >= CUR { NEXT = ptr as usize; } }
        }
        /// The last allocation grows where it is, so a vector pushed to does not leave its old copies behind.
        unsafe fn realloc(&self, ptr: *mut u8, layout: Layout, new_size: usize) -> *mut u8 {
            unsafe {
                let at = ptr as usize;
                if at + layout.size() == NEXT && at >= CUR {
                    if let Some(end) = at.checked_add(new_size) { if end <= LIMIT { NEXT = end; return ptr; } }
                }
                let new = self.alloc(Layout::from_size_align_unchecked(new_size, layout.align()));
                if !new.is_null() { core::ptr::copy_nonoverlapping(ptr, new, layout.size().min(new_size)); }
                new
            }
        }
    }
    #[global_allocator]
    static ALLOCATOR: Bump = Bump;
}
#[cfg(test)]
pub(crate) mod bump { pub fn reset() {} pub fn mark() {} pub fn release(_: ()) {} }

#[cfg(test)]
mod tests {
    use super::*;
    fn rect(x0: f64, y0: f64, x1: f64, y1: f64) -> Vec<P> { vec![[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]] }
    fn fault(parts: &[Vec<Vec<P>>]) -> i32 {
        let view: Vec<Vec<&[P]>> = parts.iter().map(|p| p.iter().map(|r| &r[..]).collect()).collect();
        measurement_fault(&view)
    }
    #[test]
    fn the_review_rounds_cases_answer_as_the_typescript_did() {
        assert_eq!(fault(&[vec![rect(0., 1., 4., 2.)], vec![rect(1., 0., 2., 3.)]]), 5);
        assert_eq!(fault(&[vec![rect(0., 0., 1., 1.)], vec![rect(1., 0., 2., 1.)], vec![rect(0., 1., 2., 2.)]]), 0);
        assert_eq!(fault(&[vec![rect(0., 0., 2., 2.)], vec![rect(1., 0., 3., 2.)]]), 5);
        assert_eq!(fault(&[vec![rect(0., 0., 2., 2.)], vec![rect(0., 0., 2., 2.)]]), 5);
        assert_eq!(fault(&[vec![rect(0., 0., 4., 4.), rect(5., 0., 6., 1.)]]), 3);
        assert_eq!(fault(&[vec![rect(0., 0., 4., 4.), rect(1., 1., 3., 3.)], vec![rect(1.5, 1.5, 2.5, 2.5)]]), 0);
        assert_eq!(fault(&[vec![rect(0., 0., 10., 10.), rect(1., 1., 5., 5.), rect(3., 1., 7., 5.)]]), 4);
        assert_eq!(fault(&[vec![rect(0., 0., 10., 10.), rect(1., 1., 3., 3.), rect(1., 1., 3., 3.)]]), 4);
        assert_eq!(fault(&[vec![rect(0., 0., 10., 10.), rect(1., 1., 3., 3.), rect(3., 1., 5., 3.), rect(6., 6., 8., 8.)]]), 0);
        assert_eq!(fault(&[vec![rect(0., 0., 4., 4.), rect(1., 1., 3., 3.)], vec![rect(1., 1., 3., 3.)]]), 0);
        assert_eq!(fault(&[vec![rect(0., 0., 4., 4.), rect(1., 1., 3., 3.)], vec![rect(0., 0., 4., 4.)]]), 5);
        assert_eq!(fault(&[vec![vec![[0., 0.], [4., 4.], [0., 4.], [2., 0.], [0., 0.]]]]), 1);
        assert_eq!(fault(&[vec![vec![[0., 0.], [2., 0.], [1., 1.], [2., 2.], [0., 2.], [1., 1.], [0., 0.]]]]), 0);
        assert_eq!(fault(&[vec![vec![[0., 0.], [6., 6.], [0., 6.], [3., 0.], [0., 0.]]]]), 1);
        let notched = vec![[0., 0.], [10., 0.], [10., 10.], [3., 10.], [3., 4.], [2., 4.], [2., 10.], [0., 10.], [0., 0.]];
        assert_eq!(fault(&[vec![notched.clone(), rect(1., 5., 9., 6.)]]), 3);
        assert_eq!(fault(&[vec![notched, rect(4., 5., 9., 6.)]]), 0);
        // A ring tracing the same square twice runs back along itself.
        let twice = vec![[0., 0.], [1., 0.], [1., 1.], [0., 1.], [0., 0.], [1., 0.], [1., 1.], [0., 1.], [0., 0.]];
        assert_eq!(fault(&[vec![twice]]), 2);
    }
}
