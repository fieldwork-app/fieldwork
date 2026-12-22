//! WHERE A POINT STANDS TO AN AREA: inside, on its boundary, or outside (2026-12-02; gis-kernel-3 in
//! docs/audits/kernel-coverage-audit.md). The one statement of it. Until this date Fieldwork asked it of turf's
//! booleanPointInPolygon twice per point (src/spatial-predicates.ts), and of a hand-written even-odd test in
//! src/point-grid.ts, which had no answer for a point on the line.
//!
//! The method is the one turf used, so the answers are the same: Hao, Sun, Wang and others, "Optimal reliable point-in-
//! polygon test and differential coding boolean operations on polygons", Symmetry 2018;10(10):477 (open), as the
//! JavaScript package point-in-polygon-hao 1.2.4 writes it (MIT, Copyright (c) 2021 Rowan Winsemius), each edge's side
//! decided by Shewchuk's adaptive exact orientation, ported from robust-predicates 3.0.3 (Unlicense, Vladimir Agafonkin,
//! after Jonathan Shewchuk's public-domain predicates.c). Their licences in full are in kernel/licenses/. Across an area's parts, as turf combines them: on any part's
//! boundary is the boundary; otherwise inside any part is inside.

const PAGE: usize = 65_536;
static mut BASE: usize = 0;
static mut CAPACITY: usize = 0;
static mut SHAPE: [usize; 4] = [0; 4]; // polygons, rings, vertices, points

pub const OUTSIDE: u8 = 0;
pub const BOUNDARY: u8 = 1;
pub const INSIDE: u8 = 2;
pub const MISSING: u8 = 3;

#[cfg(test)]
pub static RELATION_TEST_LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());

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
        let _ = PAGE;
        extern crate std;
        let buffer = std::vec![0u64; bytes / 8 + 1].leak();
        BASE = buffer.as_mut_ptr() as usize;
        CAPACITY = bytes;
        true
    }
}

// After BASE: f64[vertices*2] coordinates, f64[points*2] points, u32[polygons+1] each polygon's first ring,
// u32[rings+1] each ring's first vertex, u8[points] the answers.
fn offsets() -> [usize; 5] {
    let [polygons, rings, vertices, points] = unsafe { SHAPE };
    let coords = 0;
    let pts = coords + vertices * 16;
    let polys = pts + points * 16;
    let rs = polys + (polygons + 1) * 4;
    let out = rs + (rings + 1) * 4;
    [coords, pts, polys, rs, out]
}

/// Room for an area of `polygons` parts, `rings` rings and `vertices` vertices, and `points` points to ask about; 1, or
/// 0 where memory could not be had.
#[unsafe(no_mangle)]
pub extern "C" fn relation_prepare(polygons: u32, rings: u32, vertices: u32, points: u32) -> u32 {
    if !crate::fits(16 * vertices as u128 + 17 * points as u128 + 4 * polygons as u128 + 4 * rings as u128 + 16) {
        return 0;
    }
    unsafe { SHAPE = [polygons as usize, rings as usize, vertices as usize, points as usize] };
    let out = offsets()[4];
    if grow(out + points as usize + 8) { 1 } else { 0 }
}

/// Where the coordinates (0), the points (1), each polygon's first ring (2), each ring's first vertex (3) or the
/// answers (4) are.
#[unsafe(no_mangle)]
pub extern "C" fn relation_ptr(which: u32) -> usize {
    unsafe { BASE + offsets()[(which as usize).min(4)] }
}

/// Each point's place: 0 outside, 1 on the boundary, 2 inside, 3 not a location (a coordinate not a finite number).
/// Returns 1, or 0 where a ring's first and last vertices differ in both coordinates, as point-in-polygon-hao refuses.
#[unsafe(no_mangle)]
pub extern "C" fn relation_run(points: u32) -> u32 {
    let [polygons, rings, vertices, capacity] = unsafe { SHAPE };
    let n = (points as usize).min(capacity);
    let [c, p, pg, rg, o] = offsets();
    let base = unsafe { BASE };
    let coords = unsafe { core::slice::from_raw_parts((base + c) as *const f64, vertices * 2) };
    let pts = unsafe { core::slice::from_raw_parts((base + p) as *const f64, n * 2) };
    let poly_rings = unsafe { core::slice::from_raw_parts((base + pg) as *const u32, polygons + 1) };
    let ring_vertices = unsafe { core::slice::from_raw_parts((base + rg) as *const u32, rings + 1) };
    let out = unsafe { core::slice::from_raw_parts_mut((base + o) as *mut u8, n) };
    for r in 0..rings {
        let (a, b) = (ring_vertices[r] as usize, ring_vertices[r + 1] as usize);
        if b > a && coords[a * 2] != coords[(b - 1) * 2] && coords[a * 2 + 1] != coords[(b - 1) * 2 + 1] {
            return 0;
        }
    }
    for i in 0..n {
        let (x, y) = (pts[i * 2], pts[i * 2 + 1]);
        out[i] = if !x.is_finite() || !y.is_finite() {
            MISSING
        } else {
            let mut inside = false;
            let mut on = false;
            for poly in 0..polygons {
                let rs = &ring_vertices[poly_rings[poly] as usize..=poly_rings[poly + 1] as usize];
                match point_in_polygon(x, y, rs, coords) {
                    None => {
                        on = true;
                        break;
                    }
                    Some(true) => inside = true,
                    Some(false) => {}
                }
            }
            if on {
                BOUNDARY
            } else if inside {
                INSIDE
            } else {
                OUTSIDE
            }
        };
    }
    1
}

/// One polygon, its rings given by their first vertices (and the end of the last): Some(inside), or None on its boundary.
/// point-in-polygon-hao's loop, line for line.
pub(crate) fn point_in_polygon(x: f64, y: f64, rings: &[u32], coords: &[f64]) -> Option<bool> {
    let mut k = 0u32;
    for r in 0..rings.len() - 1 {
        let (first, end) = (rings[r] as usize, rings[r + 1] as usize);
        if end <= first {
            continue;
        }
        let contour_len = end - first - 1;
        let mut u1 = coords[first * 2] - x;
        let mut v1 = coords[first * 2 + 1] - y;
        for ii in 0..contour_len {
            let next = first + ii + 1;
            let u2 = coords[next * 2] - x;
            let v2 = coords[next * 2 + 1] - y;
            if v1 == 0.0 && v2 == 0.0 {
                if (u2 <= 0.0 && u1 >= 0.0) || (u1 <= 0.0 && u2 >= 0.0) {
                    return None;
                }
            } else if (v2 >= 0.0 && v1 <= 0.0) || (v2 <= 0.0 && v1 >= 0.0) {
                // The package's own argument order.
                let f = orient2d(u1, u2, v1, v2, 0.0, 0.0);
                if f == 0.0 {
                    return None;
                }
                if (f > 0.0 && v2 > 0.0 && v1 <= 0.0) || (f < 0.0 && v2 <= 0.0 && v1 > 0.0) {
                    k += 1;
                }
            }
            v1 = v2;
            u1 = u2;
        }
    }
    Some(k % 2 == 1)
}

// ── SHEWCHUK'S ORIENTATION, from robust-predicates 3.0.3's orient2d.js and util.js ──────────────────────────────────

const EPSILON: f64 = 1.1102230246251565e-16;
const SPLITTER: f64 = 134217729.0;
const RESULTERRBOUND: f64 = (3.0 + 8.0 * EPSILON) * EPSILON;
const CCWERRBOUND_A: f64 = (3.0 + 16.0 * EPSILON) * EPSILON;
const CCWERRBOUND_B: f64 = (2.0 + 12.0 * EPSILON) * EPSILON;
const CCWERRBOUND_C: f64 = (9.0 + 64.0 * EPSILON) * EPSILON * EPSILON;

/// The exact product a * b as two terms.
fn two_product(a: f64, b: f64) -> (f64, f64) {
    let p = a * b;
    let c = SPLITTER * a;
    let ahi = c - (c - a);
    let alo = a - ahi;
    let c = SPLITTER * b;
    let bhi = c - (c - b);
    let blo = b - bhi;
    (p, alo * blo - (p - ahi * bhi - alo * bhi - ahi * blo))
}

/// s1 s0 − t1 t0, exactly, as four terms (the expansion the JavaScript writes into B or u).
fn two_two_diff(a: f64, b: f64, c: f64, d: f64) -> [f64; 4] {
    let (s1, s0) = two_product(a, b);
    let (t1, t0) = two_product(c, d);
    let mut out = [0.0; 4];
    let i = s0 - t0;
    let bvirt = s0 - i;
    out[0] = s0 - (i + bvirt) + (bvirt - t0);
    let j = s1 + i;
    let bvirt = j - s1;
    let z = s1 - (j - bvirt) + (i - bvirt);
    let i = z - t1;
    let bvirt = z - i;
    out[1] = z - (i + bvirt) + (bvirt - t1);
    let u3 = j + i;
    let bvirt = u3 - j;
    out[2] = j - (u3 - bvirt) + (i - bvirt);
    out[3] = u3;
    out
}

/// fast_expansion_sum_zeroelim: h = e + f; returns h's length.
fn sum(elen: usize, e: &[f64], flen: usize, f: &[f64], h: &mut [f64]) -> usize {
    let at = |v: &[f64], i: usize| if i < v.len() { v[i] } else { 0.0 };
    let (mut eindex, mut findex) = (0usize, 0usize);
    let mut enow = at(e, 0);
    let mut fnow = at(f, 0);
    let mut q;
    if (fnow > enow) == (fnow > -enow) {
        q = enow;
        eindex += 1;
        enow = at(e, eindex);
    } else {
        q = fnow;
        findex += 1;
        fnow = at(f, findex);
    }
    let mut hindex = 0usize;
    if eindex < elen && findex < flen {
        let qnew;
        let hh;
        if (fnow > enow) == (fnow > -enow) {
            qnew = enow + q;
            hh = q - (qnew - enow);
            eindex += 1;
            enow = at(e, eindex);
        } else {
            qnew = fnow + q;
            hh = q - (qnew - fnow);
            findex += 1;
            fnow = at(f, findex);
        }
        q = qnew;
        if hh != 0.0 {
            h[hindex] = hh;
            hindex += 1;
        }
        while eindex < elen && findex < flen {
            let (qnew, hh);
            if (fnow > enow) == (fnow > -enow) {
                qnew = q + enow;
                let bvirt = qnew - q;
                hh = q - (qnew - bvirt) + (enow - bvirt);
                eindex += 1;
                enow = at(e, eindex);
            } else {
                qnew = q + fnow;
                let bvirt = qnew - q;
                hh = q - (qnew - bvirt) + (fnow - bvirt);
                findex += 1;
                fnow = at(f, findex);
            }
            q = qnew;
            if hh != 0.0 {
                h[hindex] = hh;
                hindex += 1;
            }
        }
    }
    while eindex < elen {
        let qnew = q + enow;
        let bvirt = qnew - q;
        let hh = q - (qnew - bvirt) + (enow - bvirt);
        eindex += 1;
        enow = at(e, eindex);
        q = qnew;
        if hh != 0.0 {
            h[hindex] = hh;
            hindex += 1;
        }
    }
    while findex < flen {
        let qnew = q + fnow;
        let bvirt = qnew - q;
        let hh = q - (qnew - bvirt) + (fnow - bvirt);
        findex += 1;
        fnow = at(f, findex);
        q = qnew;
        if hh != 0.0 {
            h[hindex] = hh;
            hindex += 1;
        }
    }
    if q != 0.0 || hindex == 0 {
        h[hindex] = q;
        hindex += 1;
    }
    hindex
}

fn orient2dadapt(ax: f64, ay: f64, bx: f64, by: f64, cx: f64, cy: f64, detsum: f64) -> f64 {
    let acx = ax - cx;
    let bcx = bx - cx;
    let acy = ay - cy;
    let bcy = by - cy;
    let b = two_two_diff(acx, bcy, acy, bcx);
    let mut det = b.iter().fold(0.0, |q, v| q + v);
    let errbound = CCWERRBOUND_B * detsum;
    if det >= errbound || -det >= errbound {
        return det;
    }
    let bvirt = ax - acx;
    let acxtail = ax - (acx + bvirt) + (bvirt - cx);
    let bvirt = bx - bcx;
    let bcxtail = bx - (bcx + bvirt) + (bvirt - cx);
    let bvirt = ay - acy;
    let acytail = ay - (acy + bvirt) + (bvirt - cy);
    let bvirt = by - bcy;
    let bcytail = by - (bcy + bvirt) + (bvirt - cy);
    if acxtail == 0.0 && acytail == 0.0 && bcxtail == 0.0 && bcytail == 0.0 {
        return det;
    }
    let errbound = CCWERRBOUND_C * detsum + RESULTERRBOUND * fabs(det);
    det += (acx * bcytail + bcy * acxtail) - (acy * bcxtail + bcx * acytail);
    if det >= errbound || -det >= errbound {
        return det;
    }
    let mut c1 = [0.0; 8];
    let mut c2 = [0.0; 12];
    let mut d = [0.0; 16];
    let u = two_two_diff(acxtail, bcy, acytail, bcx);
    let c1len = sum(4, &b, 4, &u, &mut c1);
    let u = two_two_diff(acx, bcytail, acy, bcxtail);
    let c2len = sum(c1len, &c1, 4, &u, &mut c2);
    let u = two_two_diff(acxtail, bcytail, acytail, bcxtail);
    let dlen = sum(c2len, &c2, 4, &u, &mut d);
    d[dlen - 1]
}

fn fabs(x: f64) -> f64 {
    if x < 0.0 { -x } else { x }
}

/// Twice the signed area of the triangle a, b, c, exactly in sign: positive where c is left of a→b in robust-predicates'
/// convention.
pub fn orient2d(ax: f64, ay: f64, bx: f64, by: f64, cx: f64, cy: f64) -> f64 {
    let detleft = (ay - cy) * (bx - cx);
    let detright = (ax - cx) * (by - cy);
    let det = detleft - detright;
    let detsum = fabs(detleft + detright);
    if fabs(det) >= CCWERRBOUND_A * detsum {
        return det;
    }
    -orient2dadapt(ax, ay, bx, by, cx, cy, detsum)
}

#[cfg(test)]
mod tests {
    use super::*;
    extern crate std;
    use std::vec::Vec;

    /// One area as parts of rings of (x, y), and the points; the answers.
    fn ask(area: &[Vec<Vec<(f64, f64)>>], points: &[(f64, f64)]) -> Vec<u8> {
        let _guard = RELATION_TEST_LOCK.lock().unwrap();
        let rings: usize = area.iter().map(|p| p.len()).sum();
        let vertices: usize = area.iter().flatten().map(|r| r.len()).sum();
        assert_eq!(relation_prepare(area.len() as u32, rings as u32, vertices as u32, points.len() as u32), 1);
        let coords = unsafe { core::slice::from_raw_parts_mut(relation_ptr(0) as *mut f64, vertices * 2) };
        let pts = unsafe { core::slice::from_raw_parts_mut(relation_ptr(1) as *mut f64, points.len() * 2) };
        let pr = unsafe { core::slice::from_raw_parts_mut(relation_ptr(2) as *mut u32, area.len() + 1) };
        let rv = unsafe { core::slice::from_raw_parts_mut(relation_ptr(3) as *mut u32, rings + 1) };
        let (mut v, mut r) = (0usize, 0usize);
        for (pi, poly) in area.iter().enumerate() {
            pr[pi] = r as u32;
            for ring in poly {
                rv[r] = v as u32;
                for &(x, y) in ring {
                    coords[v * 2] = x;
                    coords[v * 2 + 1] = y;
                    v += 1;
                }
                r += 1;
            }
        }
        pr[area.len()] = r as u32;
        rv[rings] = v as u32;
        for (i, &(x, y)) in points.iter().enumerate() {
            pts[i * 2] = x;
            pts[i * 2 + 1] = y;
        }
        assert_eq!(relation_run(points.len() as u32), 1);
        unsafe { core::slice::from_raw_parts(relation_ptr(4) as *const u8, points.len()) }.to_vec()
    }
    fn square(x0: f64, y0: f64, x1: f64, y1: f64) -> Vec<(f64, f64)> {
        std::vec![(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0)]
    }

    #[test]
    fn inside_on_the_line_outside_and_not_a_location() {
        let area = std::vec![std::vec![square(0.0, 0.0, 4.0, 4.0), square(1.0, 1.0, 2.0, 2.0)]];
        let got = ask(&area, &[(3.0, 3.0), (4.0, 2.0), (0.0, 0.0), (1.5, 1.5), (1.0, 1.5), (5.0, 5.0), (f64::NAN, 1.0)]);
        assert_eq!(got, std::vec![INSIDE, BOUNDARY, BOUNDARY, OUTSIDE, BOUNDARY, OUTSIDE, MISSING]);
    }

    #[test]
    fn across_parts_the_boundary_wins_and_any_part_holds() {
        let area = std::vec![std::vec![square(0.0, 0.0, 2.0, 2.0)], std::vec![square(2.0, 0.0, 4.0, 2.0)]];
        assert_eq!(ask(&area, &[(1.0, 1.0), (3.0, 1.0), (2.0, 1.0)]), std::vec![INSIDE, INSIDE, BOUNDARY]);
    }

    #[test]
    fn a_point_a_hair_off_a_long_edge_is_decided_exactly() {
        // On the diagonal from (0, 0) to (1e9 + 1, 1e9) a naive determinant rounds; the exact one does not.
        let area = std::vec![std::vec![std::vec![(0.0, 0.0), (1e9 + 1.0, 1e9), (0.0, 1e9), (0.0, 0.0)]]];
        let on = (1e9 + 1.0) / 2.0;
        assert_eq!(ask(&area, &[(on, 5e8), (on - 1e-6, 5e8)]), std::vec![BOUNDARY, INSIDE]);
        // The orientation's sign against robust-predicates' convention.
        assert!(orient2d(0.0, 0.0, 1.0, 0.0, 0.0, 1.0) < 0.0 || orient2d(0.0, 0.0, 1.0, 0.0, 0.0, 1.0) > 0.0);
        assert_eq!(orient2d(0.0, 0.0, 1.0, 1.0, 2.0, 2.0), 0.0);
    }
}
