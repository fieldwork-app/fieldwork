//! NEIGHBOURS BY QUEEN CONTIGUITY (experiment 247; the practitioner, 2026-12-08: "Yes to Rust kernel"). Two areas are
//! neighbours when their outlines share a vertex, coordinates compared exactly, as libpysal 4.15.1's Queen reads them.
//! An area sharing none, an island, is joined to its nearest by centroid, great-circle distance, both ways, as
//! libpysal's attach_islands joins them.
//!
//! WITHOUT AN ALLOCATOR. Every vertex is written as (x, y, area) and sorted; a run of equal coordinates is one shared
//! point, and the areas in a run are each other's neighbours. Each area's runs are found by counting the vertices per
//! area, and a mark per area keeps a neighbour from being counted twice. Two passes: one counts the links, so the lists
//! can be given room, and one writes them, sorted.
//!
//! The centroid is the area-weighted centroid of the area's rings, holes taken away, in the layer's coordinates, as
//! shapely gives it; distances between centroids are great-circle on a sphere of 6,371.0088 km.

use libm::{asin, cos, sin, sqrt};

pub const ERR_NOT_PREPARED: i32 = -1;
pub const ERR_SHAPE: i32 = -2;
pub const ERR_MEMORY: i32 = -3;

static mut BASE: usize = 0;
static mut CAPACITY: usize = 0;
static mut OUT: usize = 0;
static mut OUT_CAPACITY: usize = 0;
static mut VERTICES: usize = 0;
static mut RINGS: usize = 0;
static mut AREAS: usize = 0;
static mut LINKS: usize = 0;
const PAGE: usize = 65_536;

#[cfg(test)]
pub static NEIGHBOURS_TEST_LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());

/// A fresh region of `bytes`, its address. Memory only grows, so a region taken earlier stays where it was.
#[cfg(target_arch = "wasm32")]
fn take(bytes: usize) -> Option<usize> {
    let pages = bytes.checked_add(PAGE - 1)? / PAGE;
    let old = core::arch::wasm32::memory_grow(0, pages.max(1));
    if old == usize::MAX { None } else { Some(old * PAGE) }
}
#[cfg(not(target_arch = "wasm32"))]
fn take(bytes: usize) -> Option<usize> {
    extern crate std;
    Some(std::vec![0u64; bytes / 8 + 1].leak().as_mut_ptr() as usize)
}

/// Inputs then working room, in eight-byte slots: coordinates (2V, x then y, ring by ring), where each ring starts in
/// the vertices (R + 1), each ring's area (R); then the sorted vertices (3V), their runs (V), where each run starts
/// (V + 1), each area's vertices (V), where each area's start (n + 1), the marks (n), centroids (2n), nearest (n).
fn offset(which: usize) -> usize {
    let (v, r, n) = unsafe { (VERTICES, RINGS, AREAS) };
    let sizes = [2 * v, r + 1, r, 3 * v, v, v + 1, v, n + 1, n, 2 * n, n];
    sizes[..which].iter().sum::<usize>() * 8
}
fn region<'a>(which: usize, len: usize) -> &'a mut [f64] {
    unsafe { core::slice::from_raw_parts_mut((BASE + offset(which)) as *mut f64, len) }
}

/// Room for `vertices` vertices in `rings` rings belonging to `areas` areas. 1, or 0 where memory could not be had.
#[unsafe(no_mangle)]
pub extern "C" fn neighbours_prepare(vertices: u32, rings: u32, areas: u32) -> u32 {
    let (v, r, n) = (vertices as u128, rings as u128, areas as u128);
    if vertices == 0 || rings == 0 || areas == 0 || !crate::fits((9 * v + 2 * r + 5 * n + 4) * 8) {
        return 0;
    }
    unsafe {
        VERTICES = vertices as usize;
        RINGS = rings as usize;
        AREAS = areas as usize;
        LINKS = 0;
        let bytes = offset(11);
        if bytes > CAPACITY {
            let Some(at) = take(bytes) else {
                AREAS = 0;
                return 0;
            };
            BASE = at;
            CAPACITY = bytes;
        }
    }
    1
}

/// Where the coordinates (0), ring starts (1) and rings' areas (2) go; after a run, where each area's list starts (3),
/// the lists (4) and, for each area, 1 where it was an island (5).
#[unsafe(no_mangle)]
pub extern "C" fn neighbours_ptr(which: u32) -> usize {
    unsafe {
        match which {
            0..=2 => BASE + offset(which as usize),
            3 => OUT,
            4 => OUT + (AREAS + 1) * 8,
            _ => OUT + (AREAS + 1 + LINKS) * 8,
        }
    }
}

fn km(a: (f64, f64), b: (f64, f64)) -> f64 {
    let r = core::f64::consts::PI / 180.0;
    let (dl, dg) = ((b.1 - a.1) * r, (b.0 - a.0) * r);
    let h = sin(dl / 2.0) * sin(dl / 2.0) + cos(a.1 * r) * cos(b.1 * r) * sin(dg / 2.0) * sin(dg / 2.0);
    // NO OUTLINE, NO DISTANCE (the review of PR #39): an area without rings has no centroid, and `NaN.min(1.0)` is
    // 1.0, which made it half the Earth away and so somebody's nearest.
    if !h.is_finite() {
        return f64::NAN;
    }
    2.0 * 6371.0088 * asin(sqrt(h).min(1.0))
}

/// For area `a`, each neighbour once, through `emit`: the areas sharing a vertex with it, its nearest if it is an
/// island, and the islands whose nearest it is. `mark` holds `a` + 1 for an area already given.
fn each_neighbour(a: usize, n: usize, emit: impl FnMut(usize)) {
    each_neighbour_by(a, n, true, emit)
}

/// As `each_neighbour`; with `joined` false, the areas sharing a vertex only, which is what says an area is an island.
fn each_neighbour_by(a: usize, n: usize, joined: bool, mut emit: impl FnMut(usize)) {
    let sorted = region(3, 3 * unsafe { VERTICES });
    let runs = region(4, unsafe { VERTICES });
    let run_start = region(5, unsafe { VERTICES } + 1);
    let by_area = region(6, unsafe { VERTICES });
    let area_start = region(7, n + 1);
    let mark = region(8, n);
    let nearest = region(10, n);
    let stamp = (a + 1) as f64;
    mark[a] = stamp;
    let mut give = |b: usize, mark: &mut [f64]| {
        if mark[b] != stamp {
            mark[b] = stamp;
            emit(b);
        }
    };
    for e in area_start[a] as usize..area_start[a + 1] as usize {
        let run = runs[by_area[e] as usize] as usize;
        for f in run_start[run] as usize..run_start[run + 1] as usize {
            give(sorted[3 * f + 2] as usize, mark);
        }
    }
    if !joined {
        return;
    }
    if nearest[a] >= 0.0 {
        give(nearest[a] as usize, mark);
    }
    for i in 0..n {
        if nearest[i] as isize == a as isize && nearest[i] >= 0.0 {
            give(i, mark);
        }
    }
}

/// Finds the neighbours. Returns the links, each counted from both ends, or a negative code.
#[unsafe(no_mangle)]
pub extern "C" fn neighbours_run() -> i32 {
    let (v, r, n) = unsafe { (VERTICES, RINGS, AREAS) };
    if n == 0 {
        return ERR_NOT_PREPARED;
    }
    let coords = region(0, 2 * v);
    let ring_start = region(1, r + 1);
    let ring_area = region(2, r);
    if ring_start[0] != 0.0 || ring_start[r] as usize != v {
        return ERR_SHAPE;
    }
    for i in 0..r {
        if ring_start[i + 1] < ring_start[i] || !(ring_area[i] >= 0.0) || ring_area[i] as usize >= n {
            return ERR_SHAPE;
        }
    }

    // CENTROIDS, from the rings in their order.
    let centroid = region(9, 2 * n);
    let weight = region(8, n);
    weight.fill(0.0);
    centroid.fill(0.0);
    for ring in 0..r {
        let a = ring_area[ring] as usize;
        let (from, to) = (ring_start[ring] as usize, ring_start[ring + 1] as usize);
        for k in from..to.saturating_sub(1) {
            let (x0, y0, x1, y1) = (coords[2 * k], coords[2 * k + 1], coords[2 * k + 2], coords[2 * k + 3]);
            let cross = x0 * y1 - x1 * y0;
            weight[a] += cross;
            centroid[2 * a] += (x0 + x1) * cross;
            centroid[2 * a + 1] += (y0 + y1) * cross;
        }
    }
    for a in 0..n {
        if weight[a] != 0.0 {
            centroid[2 * a] /= 3.0 * weight[a];
            centroid[2 * a + 1] /= 3.0 * weight[a];
        } else {
            // No area: the mean of its vertices.
            let (mut sx, mut sy, mut c) = (0.0, 0.0, 0.0);
            for ring in 0..r {
                if ring_area[ring] as usize != a {
                    continue;
                }
                for k in ring_start[ring] as usize..ring_start[ring + 1] as usize {
                    sx += coords[2 * k];
                    sy += coords[2 * k + 1];
                    c += 1.0;
                }
            }
            centroid[2 * a] = if c > 0.0 { sx / c } else { f64::NAN };
            centroid[2 * a + 1] = if c > 0.0 { sy / c } else { f64::NAN };
        }
    }

    // EVERY VERTEX, SORTED by its coordinates then its area; a run of equal coordinates is one shared point.
    let sorted = region(3, 3 * v);
    for ring in 0..r {
        for k in ring_start[ring] as usize..ring_start[ring + 1] as usize {
            sorted[3 * k] = coords[2 * k];
            sorted[3 * k + 1] = coords[2 * k + 1];
            sorted[3 * k + 2] = ring_area[ring];
        }
    }
    let triples = unsafe { core::slice::from_raw_parts_mut(sorted.as_mut_ptr() as *mut [f64; 3], v) };
    triples.sort_unstable_by(|p, q| p[0].total_cmp(&q[0]).then(p[1].total_cmp(&q[1])).then(p[2].total_cmp(&q[2])));
    let runs = region(4, v);
    let run_start = region(5, v + 1);
    let mut run = 0usize;
    run_start[0] = 0.0;
    for e in 0..v {
        if e > 0 && (triples[e][0] != triples[e - 1][0] || triples[e][1] != triples[e - 1][1]) {
            run += 1;
            run_start[run] = e as f64;
        }
        runs[e] = run as f64;
    }
    run_start[run + 1] = v as f64;

    // EACH AREA'S VERTICES, by counting.
    let area_start = region(7, n + 1);
    area_start.fill(0.0);
    for e in 0..v {
        area_start[triples[e][2] as usize + 1] += 1.0;
    }
    for a in 0..n {
        area_start[a + 1] += area_start[a];
    }
    let by_area = region(6, v);
    let mark = region(8, n);
    mark.fill(0.0);
    for e in 0..v {
        let a = triples[e][2] as usize;
        by_area[mark[a] as usize + area_start[a] as usize] = e as f64;
        mark[a] += 1.0;
    }

    // ISLANDS, joined to the nearest by centroid.
    let nearest = region(10, n);
    nearest.fill(-1.0);
    mark.fill(0.0);
    // BY SHARED VERTICES ALONE: an island's link to its nearest, made earlier in this loop, must not make the nearest
    // look joined (the review of PR #39: of two islands, the second was never given its own nearest).
    for a in 0..n {
        let mut any = false;
        each_neighbour_by(a, n, false, |_| any = true);
        if !any && n > 1 {
            let (mut best, mut best_km) = (usize::MAX, f64::INFINITY);
            let at = (centroid[2 * a], centroid[2 * a + 1]);
            for b in 0..n {
                if b == a {
                    continue;
                }
                let d = km(at, (centroid[2 * b], centroid[2 * b + 1]));
                if d < best_km {
                    best_km = d;
                    best = b;
                }
            }
            if best != usize::MAX {
                nearest[a] = best as f64;
            }
        }
    }

    // COUNT, then WRITE, each list sorted.
    mark.fill(0.0);
    let mut links = 0usize;
    for a in 0..n {
        each_neighbour(a, n, |_| links += 1);
    }
    // THE LISTS' ROOM, KEPT: taken again only when a run needs more (the review of PR #39: every run took fresh
    // room, and the kernel's memory, which only grows, grew by a page a run).
    let needed = (n + 1 + links + n) * 8;
    unsafe {
        if needed > OUT_CAPACITY {
            let Some(out) = take(needed) else { return ERR_MEMORY };
            OUT = out;
            OUT_CAPACITY = needed;
        }
        LINKS = links;
    }
    let out = unsafe { OUT };
    let starts = unsafe { core::slice::from_raw_parts_mut(out as *mut f64, n + 1) };
    let lists = unsafe { core::slice::from_raw_parts_mut((out + (n + 1) * 8) as *mut f64, links) };
    let island = unsafe { core::slice::from_raw_parts_mut((out + (n + 1 + links) * 8) as *mut f64, n) };
    mark.fill(0.0);
    let mut at = 0usize;
    for a in 0..n {
        starts[a] = at as f64;
        let from = at;
        each_neighbour(a, n, |b| {
            lists[at] = b as f64;
            at += 1;
        });
        lists[from..at].sort_unstable_by(|p, q| p.total_cmp(q));
        island[a] = if nearest[a] >= 0.0 { 1.0 } else { 0.0 };
    }
    starts[n] = at as f64;
    links as i32
}

#[cfg(test)]
mod tests {
    use super::*;

    fn square(x: f64, y: f64) -> Vec<f64> {
        vec![x, y, x + 1.0, y, x + 1.0, y + 1.0, x, y + 1.0, x, y]
    }

    /// Areas of one ring each: their lists and islands.
    fn run(areas: &[Vec<f64>]) -> (Vec<Vec<usize>>, Vec<bool>) {
        let v: usize = areas.iter().map(|a| a.len() / 2).sum();
        assert_eq!(neighbours_prepare(v as u32, areas.len() as u32, areas.len() as u32), 1);
        let (coords, starts, owner) = (region(0, 2 * v), region(1, areas.len() + 1), region(2, areas.len()));
        let mut at = 0;
        for (i, a) in areas.iter().enumerate() {
            starts[i] = (at / 2) as f64;
            coords[at..at + a.len()].copy_from_slice(a);
            at += a.len();
            owner[i] = i as f64;
        }
        starts[areas.len()] = v as f64;
        let links = neighbours_run();
        assert!(links >= 0, "{links}");
        let n = areas.len();
        let s = unsafe { core::slice::from_raw_parts(neighbours_ptr(3) as *const f64, n + 1) };
        let l = unsafe { core::slice::from_raw_parts(neighbours_ptr(4) as *const f64, links as usize) };
        let isl = unsafe { core::slice::from_raw_parts(neighbours_ptr(5) as *const f64, n) };
        ((0..n).map(|i| l[s[i] as usize..s[i + 1] as usize].iter().map(|x| *x as usize).collect()).collect(),
            isl.iter().map(|x| *x == 1.0).collect())
    }

    #[test]
    fn a_grid_and_an_island_agree_with_libpysal() {
        let _g = NEIGHBOURS_TEST_LOCK.lock().unwrap();
        let mut areas: Vec<Vec<f64>> = (0..16).map(|i| square((i % 4) as f64, (i / 4) as f64)).collect();
        areas.push(square(10.0, 1.0));
        let (lists, islands) = run(&areas);
        // libpysal 4.15.1, Queen.from_dataframe then attach_islands with KNN.from_dataframe(k=1).
        assert_eq!(lists[3], vec![2, 6, 7]);
        assert_eq!(lists[7], vec![2, 3, 6, 10, 11, 16]);
        assert_eq!(lists[16], vec![7]);
        assert_eq!(lists[5], vec![0, 1, 2, 4, 6, 8, 9, 10]);
        assert_eq!(islands.iter().filter(|x| **x).count(), 1);
        assert!(islands[16]);
    }

    #[test]
    fn two_islands_are_each_joined_to_their_nearest() {
        let _g = NEIGHBOURS_TEST_LOCK.lock().unwrap();
        // Two islands and a mainland of two (the review of PR #39, 2026-12-09). Island 0's nearest is island 1; island
        // 1's is area 2. Joined while the islands were still being found, island 0's link made island 1 look joined,
        // so it was never given its own nearest, and the two were cut off from the mainland.
        let (lists, islands) = run(&[square(0.0, 0.0), square(10.0, 0.0), square(15.0, 0.0), square(16.0, 0.0)]);
        // As libpysal's attach_islands joins them: each island to its nearest by KNN k = 1, both ways.
        assert_eq!(lists, vec![vec![1], vec![0, 2], vec![1, 3], vec![2]]);
        assert_eq!(islands, vec![true, true, false, false]);
    }

    #[test]
    fn a_run_again_reuses_its_room() {
        let _g = NEIGHBOURS_TEST_LOCK.lock().unwrap();
        // Each run took fresh room for its lists, and memory only grows: 100 runs on three squares grew the kernel's
        // memory by 100 pages (the review of PR #39). The same layer run twice uses the same room.
        let areas = [square(0.0, 0.0), square(1.0, 0.0), square(5.0, 0.0)];
        run(&areas);
        let first = neighbours_ptr(3);
        run(&areas);
        assert_eq!(neighbours_ptr(3), first);
    }

    #[test]
    fn a_corner_is_enough_and_a_gap_is_not() {
        let _g = NEIGHBOURS_TEST_LOCK.lock().unwrap();
        // Two squares meeting at one corner, and a third a hair away from the second.
        let (lists, islands) = run(&[square(0.0, 0.0), square(1.0, 1.0), square(2.000001, 1.0)]);
        assert_eq!(lists[0], vec![1]);
        assert_eq!(lists[1], vec![0, 2]);
        assert_eq!(lists[2], vec![1]);
        assert!(islands[2] && !islands[0] && !islands[1]);
    }
}
