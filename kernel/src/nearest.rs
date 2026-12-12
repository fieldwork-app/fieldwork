//! THE NEAREST CANDIDATE, AND THE PAIRS WITHIN A DISTANCE, ON THE WGS84 ELLIPSOID (gis-kernel-7, 2026-12-11).
//!
//! Both asked one geodesic for every pair (`nearestOf` in src/nearest-neighbour.ts, the blocking loop in
//! src/deduplicate-points.ts): about 860 ns a pair from TypeScript. Here a pair is first given a LOWER BOUND, and the
//! geodesic is solved only where the bound cannot settle it.
//!
//! The bound: the great-circle distance between the same latitudes and longitudes on a sphere of radius a(1 − e²),
//! 6,335,439 m, the ellipsoid's least radius of curvature (the meridian's, at the equator). On the ellipsoid
//! ds² = M(φ)² dφ² + N(φ)² cos²φ dλ², with M(φ) ≥ a(1 − e²) and N(φ) ≥ a ≥ a(1 − e²); on that sphere
//! ds² = a²(1 − e²)² (dφ² + cos²φ dλ²). So every path is at least as long on the ellipsoid as on the sphere, the geodesic
//! included, and the sphere's shortest path is shorter still. Shrunk by a further part in 10⁹ for rounding.
//!
//! Answers are the TypeScript's, to the bit: the nearest is the first candidate, in the order given, with the least
//! distance in kilometres (metres / 1000, compared as the TypeScript compared them); a pair is within the distance
//! when its metres are not above it.

use crate::region::Region;

const A: f64 = 6_378_137.0;
const F: f64 = 1.0 / 298.257_223_563;
const RAD: f64 = core::f64::consts::PI / 180.0;

/// Metres on the sphere of the least radius of curvature, never more than the geodesic.
fn lower_bound(lat1: f64, lon1: f64, lat2: f64, lon2: f64) -> f64 {
    let e2 = F * (2.0 - F);
    let r = A * (1.0 - e2) * (1.0 - 1e-9);
    let (p1, p2) = (lat1 * RAD, lat2 * RAD);
    let s1 = libm::sin((p2 - p1) / 2.0);
    let s2 = libm::sin((lon2 - lon1) * RAD / 2.0);
    let h = s1 * s1 + libm::cos(p1) * libm::cos(p2) * s2 * s2;
    2.0 * r * libm::asin(libm::sqrt(if h > 1.0 { 1.0 } else { h }))
}

fn geodesic(lat1: f64, lon1: f64, lat2: f64, lon2: f64) -> f64 {
    crate::geodesic::geodesic_inverse(lat1, lon1, lat2, lon2)
}

// ── NEAREST ──────────────────────────────────────────────────────────────────────────────────────────────────────────
// Layout: the point, f64[2] (lon, lat); the candidates, f64[2m]; their bounds, f64[m]; the answer, f64[2]
// (the candidate's index, or −1 where there is none; its distance in kilometres).

static mut NEAR: Region = Region::new();
static mut CANDIDATES: usize = 0;

fn near_base() -> usize {
    unsafe { (*core::ptr::addr_of!(NEAR)).base() }
}

/// Room for `candidates` candidates; 1, or 0 where memory could not be had.
#[unsafe(no_mangle)]
pub extern "C" fn nearest_prepare(candidates: u32) -> u32 {
    let region = unsafe { &mut *core::ptr::addr_of_mut!(NEAR) };
    if region.at_least((4 + 3 * candidates as u128) * 8).is_none() {
        return 0;
    }
    unsafe { CANDIDATES = candidates as usize };
    1
}

/// Where the point (0), the candidates (1) or the answer (2) are.
#[unsafe(no_mangle)]
pub extern "C" fn nearest_ptr(which: u32) -> usize {
    let m = unsafe { CANDIDATES };
    match which {
        0 => near_base(),
        1 => near_base() + 2 * 8,
        _ => near_base() + (2 + 3 * m) * 8,
    }
}

/// The nearest candidate to the point. Returns how many geodesics were solved.
#[unsafe(no_mangle)]
pub extern "C" fn nearest_run() -> u32 {
    let m = unsafe { CANDIDATES };
    let point = unsafe { core::slice::from_raw_parts(nearest_ptr(0) as *const f64, 2) };
    let c = unsafe { core::slice::from_raw_parts(nearest_ptr(1) as *const f64, 2 * m) };
    let bounds = unsafe { core::slice::from_raw_parts_mut((nearest_ptr(1) + 2 * m * 8) as *mut f64, m) };
    let answer = unsafe { core::slice::from_raw_parts_mut(nearest_ptr(2) as *mut f64, 2) };
    let (lon, lat) = (point[0], point[1]);
    answer[0] = -1.0;
    answer[1] = f64::NAN;
    if m == 0 {
        return 0;
    }
    // Start from the candidate whose bound is least: usually the nearest, so most bounds fall past it at once.
    // A candidate whose bound is not a number (a coordinate that is not one) is never the nearest (Gemini's review of PR
    // #44, 2026-12-11): it had been taken as the first, and nothing compares below NaN.
    let mut first = usize::MAX;
    for i in 0..m {
        bounds[i] = lower_bound(lat, lon, c[2 * i + 1], c[2 * i]) / 1000.0;
        if bounds[i].is_finite() && (first == usize::MAX || bounds[i] < bounds[first]) {
            first = i;
        }
    }
    if first == usize::MAX {
        return 0;
    }
    let mut best = geodesic(lat, lon, c[2 * first + 1], c[2 * first]) / 1000.0;
    let mut index = first;
    let mut solved = 1;
    for i in 0..m {
        // A bound past the best so far cannot be nearer, nor equal; one equal to it can, and is solved.
        if i == first || !(bounds[i] <= best) {
            continue;
        }
        let km = geodesic(lat, lon, c[2 * i + 1], c[2 * i]) / 1000.0;
        solved += 1;
        if km.is_finite() && (km < best || (km == best && i < index)) {
            best = km;
            index = i;
        }
    }
    answer[0] = index as f64;
    answer[1] = best;
    solved
}

// ── PAIRS WITHIN A DISTANCE ──────────────────────────────────────────────────────────────────────────────────────────
// Layout: the points, f64[2n] (lon, lat); each point's group, f64[n] (pairs within a group are not asked); then, after
// pairs_room, the pairs found, f64[3k] (i, j, metres), i < j, in the order i then j.

static mut PAIRS: Region = Region::new();
static mut POINTS: usize = 0;
static mut ROOM: usize = 0;

fn pairs_base() -> usize {
    unsafe { (*core::ptr::addr_of!(PAIRS)).base() }
}

/// Room for `points` points; 1, or 0 where memory could not be had.
#[unsafe(no_mangle)]
pub extern "C" fn pairs_prepare(points: u32) -> u32 {
    let region = unsafe { &mut *core::ptr::addr_of_mut!(PAIRS) };
    if region.at_least(3 * points as u128 * 8).is_none() {
        return 0;
    }
    unsafe {
        POINTS = points as usize;
        ROOM = 0;
    }
    1
}

/// Where the points (0), their groups (1) or the pairs found (2) are.
#[unsafe(no_mangle)]
pub extern "C" fn pairs_ptr(which: u32) -> usize {
    let n = unsafe { POINTS };
    match which {
        0 => pairs_base(),
        1 => pairs_base() + 2 * n * 8,
        _ => pairs_base() + 3 * n * 8,
    }
}

/// How many pairs in different groups have a bound not above `metres`: at least as many as are within it, so room
/// for that many is room enough.
#[unsafe(no_mangle)]
pub extern "C" fn pairs_candidates(metres: f64) -> f64 {
    let n = unsafe { POINTS };
    let p = unsafe { core::slice::from_raw_parts(pairs_ptr(0) as *const f64, 2 * n) };
    let g = unsafe { core::slice::from_raw_parts(pairs_ptr(1) as *const f64, n) };
    let mut near = 0.0;
    for i in 0..n {
        for j in i + 1..n {
            if g[i] != g[j] && lower_bound(p[2 * i + 1], p[2 * i], p[2 * j + 1], p[2 * j]) <= metres {
                near += 1.0;
            }
        }
    }
    near
}

/// Room for `pairs` pairs found; 1, or 0 where memory could not be had.
#[unsafe(no_mangle)]
pub extern "C" fn pairs_room(pairs: u32) -> u32 {
    let n = unsafe { POINTS };
    let region = unsafe { &mut *core::ptr::addr_of_mut!(PAIRS) };
    // Growing moves the region; the points and groups are copied across.
    let old = region.base();
    let Some(base) = region.at_least((3 * n as u128 + 3 * pairs as u128) * 8) else { return 0 };
    // Nothing to carry where the region was never had (Gemini's review of PR #44: a copy from address 0 is undefined).
    if base != old && old != 0 && n > 0 {
        unsafe { core::ptr::copy_nonoverlapping(old as *const f64, base as *mut f64, 3 * n) };
    }
    unsafe { ROOM = pairs as usize };
    1
}

/// The pairs in different groups within `metres` along the geodesic, written in order. Returns how many.
#[unsafe(no_mangle)]
pub extern "C" fn pairs_within(metres: f64) -> u32 {
    let (n, room) = unsafe { (POINTS, ROOM) };
    let p = unsafe { core::slice::from_raw_parts(pairs_ptr(0) as *const f64, 2 * n) };
    let g = unsafe { core::slice::from_raw_parts(pairs_ptr(1) as *const f64, n) };
    let out = unsafe { core::slice::from_raw_parts_mut(pairs_ptr(2) as *mut f64, 3 * room) };
    let mut k = 0;
    for i in 0..n {
        for j in i + 1..n {
            // Written as "not within", so a distance that is not a number is never a pair (Gemini's review of PR #44).
            if g[i] == g[j] || !(lower_bound(p[2 * i + 1], p[2 * i], p[2 * j + 1], p[2 * j]) <= metres) {
                continue;
            }
            // Metres as the TypeScript had them, through kilometres and back, so a pair on the line falls the same side.
            let d = geodesic(p[2 * i + 1], p[2 * i], p[2 * j + 1], p[2 * j]) / 1000.0 * 1000.0;
            if !(d <= metres) || k == room {
                continue;
            }
            out[3 * k] = i as f64;
            out[3 * k + 1] = j as f64;
            out[3 * k + 2] = d;
            k += 1;
        }
    }
    k as u32
}

#[cfg(test)]
mod tests {
    #[test]
    fn a_point_that_is_not_a_number_is_in_no_pair() {
        // Gemini's review of PR #44 (2026-12-11): NaN > metres is false, so a NaN pair was written.
        assert_eq!(pairs_prepare(2), 1);
        unsafe {
            let p = core::slice::from_raw_parts_mut(pairs_ptr(0) as *mut f64, 4);
            p.copy_from_slice(&[f64::NAN, f64::NAN, 0.0, 0.0]);
            let g = core::slice::from_raw_parts_mut(pairs_ptr(1) as *mut f64, 2);
            g.copy_from_slice(&[0.0, 1.0]);
        }
        assert_eq!(pairs_candidates(100.0), 0.0);
        assert_eq!(pairs_room(1), 1);
        assert_eq!(pairs_within(100.0), 0);
    }

    use super::*;

    #[test]
    fn the_bound_is_never_above_the_geodesic() {
        let mut s: u32 = 9;
        let mut r = || {
            s = 1_664_525u32.wrapping_mul(s).wrapping_add(1_013_904_223);
            s as f64 / 4_294_967_296.0
        };
        for k in 0..200_000 {
            // Short, long, along the equator and the meridians, near the poles and across 180°.
            let (lat1, lon1) = (-90.0 + 180.0 * r(), -180.0 + 360.0 * r());
            let scale = [1e-7, 1e-4, 0.01, 1.0, 180.0][k % 5];
            let (lat2, lon2) = match k % 4 {
                0 => ((lat1 + scale * (r() - 0.5)).clamp(-90.0, 90.0), lon1),
                1 => (lat1, lon1 + scale * (r() - 0.5)),
                _ => ((lat1 + scale * (r() - 0.5)).clamp(-90.0, 90.0), lon1 + scale * (r() - 0.5)),
            };
            let (b, d) = (lower_bound(lat1, lon1, lat2, lon2), geodesic(lat1, lon1, lat2, lon2));
            assert!(b <= d, "{lat1},{lon1} to {lat2},{lon2}: bound {b} above geodesic {d}");
        }
    }

    #[test]
    fn nearest_is_the_first_least() {
        assert_eq!(nearest_prepare(4), 1);
        let p = unsafe { core::slice::from_raw_parts_mut(nearest_ptr(0) as *mut f64, 2) };
        p.copy_from_slice(&[0.0, 0.0]);
        let c = unsafe { core::slice::from_raw_parts_mut(nearest_ptr(1) as *mut f64, 8) };
        c.copy_from_slice(&[1.0, 0.0, 0.0, 0.5, 0.0, -0.5, 0.0, 0.2]);
        nearest_run();
        let a = unsafe { core::slice::from_raw_parts(nearest_ptr(2) as *const f64, 2) };
        assert_eq!(a[0], 3.0);
        c.copy_from_slice(&[1.0, 0.0, 0.0, 0.5, 0.0, -0.5, 0.0, 0.5]);
        nearest_run();
        let a = unsafe { core::slice::from_raw_parts(nearest_ptr(2) as *const f64, 2) };
        assert_eq!(a[0], 1.0, "a tie goes to the first");
    }

    #[test]
    fn pairs_in_other_groups_within_the_distance() {
        assert_eq!(pairs_prepare(3), 1);
        let p = unsafe { core::slice::from_raw_parts_mut(pairs_ptr(0) as *mut f64, 6) };
        p.copy_from_slice(&[0.0, 0.0, 0.0, 0.0001, 0.0, 0.0002]);
        let g = unsafe { core::slice::from_raw_parts_mut(pairs_ptr(1) as *mut f64, 3) };
        g.copy_from_slice(&[0.0, 1.0, 0.0]);
        let k = pairs_candidates(15.0);
        assert_eq!(k, 2.0);
        assert_eq!(pairs_room(k as u32), 1);
        assert_eq!(pairs_within(15.0), 2);
        let out = unsafe { core::slice::from_raw_parts(pairs_ptr(2) as *const f64, 6) };
        assert_eq!((out[0], out[1], out[3], out[4]), (0.0, 1.0, 1.0, 2.0));
    }
}
