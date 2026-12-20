//! THE DONUT GEOMASK'S MOVE (TODO item 4, 2026-12-11), `moveDonut` in src/geoprivacy.ts ported: each point is sent a
//! seeded random bearing and a random distance in the band, along the WGS84 geodesic, the same generator (a 32-bit linear
//! congruential one, Numerical Recipes' constants) drawn in the same order, so the moved points are the same to the bit.
//! Layout after the region's start: f64[2n], each point's longitude and latitude, overwritten by where it is moved to.

use crate::region::Region;

static mut REGION: Region = Region::new();
static mut POINTS: usize = 0;

/// Room for `points` points; 1, or 0 where memory could not be had.
#[unsafe(no_mangle)]
pub extern "C" fn donut_prepare(points: u32) -> u32 {
    let region = unsafe { &mut *core::ptr::addr_of_mut!(REGION) };
    if region.at_least(points as u128 * 16).is_none() {
        return 0;
    }
    unsafe { POINTS = points as usize };
    1
}

/// Where the points are.
#[unsafe(no_mangle)]
pub extern "C" fn donut_ptr() -> usize {
    unsafe { (*core::ptr::addr_of!(REGION)).base() }
}

/// Every point moved between `inner` and `outer` metres, the generator started at `seed`. With `areal` 0 the distance is
/// even over [inner, outer], the draw every masked export before 2026-12-20 used, under which areal density falls as
/// 1/r and points crowd the inner ring (gis-7). With `areal` 1 it is even over the ring's area,
/// r = sqrt(a^2 + u (b^2 - a^2)) (Hampton and others 2010, Int J Health Geogr 9:56), from the same draw u, so the
/// bearings and the order of draws are the same under both and only the distances differ (TODO item 21).
#[unsafe(no_mangle)]
pub extern "C" fn donut_run(inner: f64, outer: f64, seed: u32, areal: u32) {
    let n = unsafe { POINTS };
    let points = unsafe { core::slice::from_raw_parts_mut(donut_ptr() as *mut f64, 2 * n) };
    let mut state = seed;
    let mut random = || {
        state = 1_664_525u32.wrapping_mul(state).wrapping_add(1_013_904_223);
        state as f64 / 4_294_967_296.0
    };
    let pi = core::f64::consts::PI;
    for i in 0..n {
        let angle = 2.0 * pi * random();
        let u = random();
        let distance = if areal == 1 { libm::sqrt(inner * inner + u * (outer * outer - inner * inner)) } else { inner + (outer - inner) * u };
        let lat = crate::geodesic::geodesic_direct(points[2 * i + 1], points[2 * i], angle * 180.0 / pi, distance);
        points[2 * i] = crate::geodesic::geodesic_last(3);
        points[2 * i + 1] = lat;
    }
}

/// HOW MANY ORIGINALS LIE NEARER EACH MOVED POINT THAN ITS OWN (TODO item 21's plan (b), 2026-12-20). One more than this
/// is the moved point's spatial k: the number of original points a reader matching it to the nearest could not tell from
/// the true one. A teaching measure; it counts points, not the people living around them.
/// Layout after the region's start: f64[2n] originals, f64[2n] moved points (each the moved place of the original at
/// the same position), f64[2n] working space, then f64[n], the counts, written by `donut_nearer`.
static mut PAIRS: Region = Region::new();
static mut PAIRED: usize = 0;

/// Room for `points` originals and their moved points; 1, or 0 where memory could not be had.
#[unsafe(no_mangle)]
pub extern "C" fn donut_pairs_prepare(points: u32) -> u32 {
    let region = unsafe { &mut *core::ptr::addr_of_mut!(PAIRS) };
    if region.at_least(points as u128 * 56).is_none() {
        return 0;
    }
    unsafe { PAIRED = points as usize };
    1
}

/// Where the originals start; the moved points follow them, and the counts come after the working space.
#[unsafe(no_mangle)]
pub extern "C" fn donut_pairs_ptr() -> usize {
    unsafe { (*core::ptr::addr_of!(PAIRS)).base() }
}

/// Each moved point's count of originals strictly nearer it than its own, along the WGS84 geodesic. Originals are sorted
/// by latitude, and for each moved point only those within its own displacement in latitude are measured: an original
/// further north or south than that cannot be nearer.
#[unsafe(no_mangle)]
pub extern "C" fn donut_nearer() {
    let n = unsafe { PAIRED };
    let all = unsafe { core::slice::from_raw_parts_mut(donut_pairs_ptr() as *mut f64, 7 * n) };
    let (points, rest) = all.split_at_mut(4 * n);
    let (keys, counts) = rest.split_at_mut(2 * n);
    let (original, moved) = points.split_at(2 * n);
    for i in 0..n {
        keys[2 * i] = original[2 * i + 1];
        keys[2 * i + 1] = i as f64;
    }
    let pairs = unsafe { core::slice::from_raw_parts_mut(keys.as_mut_ptr() as *mut [f64; 2], n) };
    pairs.sort_unstable_by(|a, b| a[0].total_cmp(&b[0]));
    // The least metres a degree of latitude spans, at the equator, so the window is never too narrow.
    let metres_per_degree = 110_574.0;
    for j in 0..n {
        let (lon, lat) = (moved[2 * j], moved[2 * j + 1]);
        let own = crate::geodesic::geodesic_inverse(original[2 * j + 1], original[2 * j], lat, lon);
        let reach = own / metres_per_degree + 1e-9;
        let start = pairs.partition_point(|p| p[0] < lat - reach);
        let mut nearer = 0u32;
        for p in &pairs[start..] {
            if p[0] > lat + reach {
                break;
            }
            let i = p[1] as usize;
            if i != j && crate::geodesic::geodesic_inverse(original[2 * i + 1], original[2 * i], lat, lon) < own {
                nearer += 1;
            }
        }
        counts[j] = nearer as f64;
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn each_point_lands_in_the_band() {
        assert_eq!(donut_prepare(50), 1);
        let p = unsafe { core::slice::from_raw_parts_mut(donut_ptr() as *mut f64, 100) };
        for i in 0..50 { p[2 * i] = -0.1366; p[2 * i + 1] = 51.5133; }
        donut_run(50.0, 500.0, 7, 0);
        for i in 0..50 {
            let d = crate::geodesic::geodesic_inverse(51.5133, -0.1366, p[2 * i + 1], p[2 * i]);
            assert!((50.0 - 1e-6..=500.0 + 1e-6).contains(&d), "{d}");
        }
    }
    /// gis-7 (TODO item 21): drawn even over the ring's AREA, half the points lie inside the radius that halves the
    /// ring's area, sqrt((a^2 + b^2) / 2); drawn even over DISTANCE, about two in three do for a 50-500 m ring, which
    /// is the inner-ring crowding the audit found. Both draws, so the one kept for past exports is held to its own rule.
    #[test]
    fn the_areal_draw_halves_the_ring_by_area() {
        let (a, b, n) = (50.0f64, 500.0f64, 4000usize);
        let half = libm::sqrt((a * a + b * b) / 2.0);
        let inside = |areal: u32| {
            assert_eq!(donut_prepare(n as u32), 1);
            let p = unsafe { core::slice::from_raw_parts_mut(donut_ptr() as *mut f64, 2 * n) };
            for i in 0..n { p[2 * i] = -0.1366; p[2 * i + 1] = 51.5133; }
            donut_run(a, b, 7, areal);
            (0..n).filter(|&i| crate::geodesic::geodesic_inverse(51.5133, -0.1366, p[2 * i + 1], p[2 * i]) < half).count()
                as f64 / n as f64
        };
        let areal = inside(1);
        assert!((areal - 0.5).abs() < 0.03, "areal draw: {areal} of the points inside the area-halving radius");
        let linear = inside(0);
        let expected = (half - a) / (b - a);
        assert!((linear - expected).abs() < 0.03, "distance draw: {linear}, expected {expected}");
    }

    /// The window only skips work: on 300 points around Soho, moved 50-500 m, each count is the brute-force one.
    #[test]
    fn nearer_counts_are_the_brute_force_ones() {
        let n = 300usize;
        let mut state = 99u32;
        let mut random = || { state = 1_664_525u32.wrapping_mul(state).wrapping_add(1_013_904_223); state as f64 / 4_294_967_296.0 };
        let mut original = [0.0f64; 600];
        for i in 0..n { original[2 * i] = -0.14 + 0.01 * random(); original[2 * i + 1] = 51.51 + 0.008 * random(); }
        assert_eq!(donut_prepare(n as u32), 1);
        let p = unsafe { core::slice::from_raw_parts_mut(donut_ptr() as *mut f64, 2 * n) };
        p.copy_from_slice(&original);
        donut_run(50.0, 500.0, 7, 1);
        let moved: [f64; 600] = core::array::from_fn(|k| p[k]);
        assert_eq!(donut_pairs_prepare(n as u32), 1);
        let q = unsafe { core::slice::from_raw_parts_mut(donut_pairs_ptr() as *mut f64, 7 * n) };
        q[..600].copy_from_slice(&original);
        q[600..1200].copy_from_slice(&moved);
        donut_nearer();
        let mut some = 0;
        for j in 0..n {
            let at = |i: usize| crate::geodesic::geodesic_inverse(original[2 * i + 1], original[2 * i], moved[2 * j + 1], moved[2 * j]);
            let own = at(j);
            let brute = (0..n).filter(|&i| i != j && at(i) < own).count() as f64;
            assert_eq!(q[6 * n + j], brute, "moved point {j}");
            if brute > 0.0 { some += 1; }
        }
        assert!(some > 0, "the case reaches points with nearer originals");
    }
}
