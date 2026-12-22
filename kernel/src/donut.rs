//! THE DONUT GEOMASK'S MOVE (TODO item 4, 2026-12-11), `moveDonut` in src/geoprivacy.ts ported: each point is sent a
//! seeded random bearing and a random distance in the band, along the WGS84 geodesic, the same generator (a 32-bit linear
//! congruential one, Numerical Recipes' constants) drawn in the same order, so the moved points are the same to the bit.
//! Layout after the region's start: f64[2n], each point's longitude and latitude, overwritten by where it is moved to.

extern crate alloc;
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
    // THE PAIRS, AND THE GRID OVER THE ORIGINALS (2026-12-21): f64[7n] as the comment above says, and after it the
    // grid's own two arrays, u32[cells + 1] and u32[n], with the cells held to 2n so the ask is a multiple of n.
    if region.at_least(points as u128 * 68 + 8).is_none() {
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

/// Each moved point's count of originals strictly nearer it than its own, along the WGS84 geodesic.
///
/// A GRID OVER THE ORIGINALS (2026-12-21, the practitioner: "Let's build it now"). Each moved point can only be beaten
/// by an original within its own displacement, and a ring moves a point at most 5 km, so the work belongs to the points
/// NEAR each one rather than to the layer. It was a sort by latitude and a window of the displacement in latitude,
/// which prunes nothing where the points are packed closer than the ring is wide: measured in a browser, 10,000 points
/// cost 1.3 s at 100 points a square kilometre, 5.4 s at 2,500 and 21 s at 62,500, and the preview asks for it twice.
///
/// The originals are counting-sorted into square-ish cells a reach wide, so the rectangle that must hold every candidate
/// -- the displacement in latitude, and in longitude at the highest latitude it can reach -- covers a handful of cells
/// whatever the layer's size. The rectangle is a superset of the disc, and every candidate in it is still measured with
/// the same geodesic and the same strict comparison, so the counts are the counts the brute force gives.
#[unsafe(no_mangle)]
pub extern "C" fn donut_nearer() {
    let n = unsafe { PAIRED };
    if n == 0 {
        return;
    }
    let base = donut_pairs_ptr();
    let all = unsafe { core::slice::from_raw_parts_mut(base as *mut f64, 7 * n) };
    let (points, rest) = all.split_at_mut(4 * n);
    let (work, counts) = rest.split_at_mut(2 * n);
    let (original, moved) = points.split_at(2 * n);
    // EACH POINT'S OWN DISTANCE, kept in the working space: the only thing an original has to beat.
    let (own, _spare) = work.split_at_mut(n);
    let mut reach = 0.0f64;
    for j in 0..n {
        own[j] = crate::geodesic::geodesic_inverse(original[2 * j + 1], original[2 * j], moved[2 * j + 1], moved[2 * j]);
        if own[j] > reach {
            reach = own[j];
        }
    }
    // NOTHING MOVED, NOTHING TO BEAT: an original cannot be strictly nearer than no distance at all.
    if !(reach > 0.0) {
        for c in counts.iter_mut().take(n) {
            *c = 0.0;
        }
        return;
    }
    // The least metres a degree of latitude spans, at the equator, so a window is never too narrow.
    let metres_per_degree = 110_574.0;
    // A DEGREE OF LONGITUDE AT THE HIGHEST LATITUDE IN PLAY, which is where it is shortest, so the window in longitude
    // is never too narrow either. Clamped so a layer at a pole still has a width.
    let mut top = 0.0f64;
    for j in 0..n {
        let lat = libm::fabs(original[2 * j + 1]);
        if lat > top {
            top = lat;
        }
        let lat = libm::fabs(moved[2 * j + 1]);
        if lat > top {
            top = lat;
        }
    }
    let edge = top + reach / metres_per_degree;
    let cos = {
        let c = libm::cos(edge * core::f64::consts::PI / 180.0);
        if c < 1e-6 { 1e-6 } else { c }
    };
    // 111,319.0 AND NOT 111,320.0 (2026-12-22, the Gemini review of PR #65). WGS84 spans at least
    // (pi/180) * a * cos(lat) = 111,319.4908 * cos(lat) metres in a degree of longitude, with equality at the equator.
    // A window is this many metres wide divided into the reach, so a value ABOVE the true least width makes the window
    // too narrow and drops originals that are strictly nearer -- 4.6 parts per million of it, which was enough to lose
    // one 2 mm nearer than a point's own. A strict lower bound, as 110,574.0 already is for latitude.
    let metres_per_degree_east = 111_319.0 * cos;
    let cell_lat = reach / metres_per_degree;
    let cell_lon = reach / metres_per_degree_east;
    // THE GROUND THE ORIGINALS COVER, and the grid over it: a cell a reach wide, so the rectangle around any moved point
    // spans at most three cells each way. Cells are held to 2n, because a grid with more cells than points costs more to
    // walk than it saves; where the ground needs more, the cells are widened until it fits.
    // LONGITUDE IS AN ANGLE AND THE GRID IS A PLANE (2026-12-22, the Gemini review of PR #65). Longitudes arrive in
    // [-180, 180], so a cluster either side of 180 degrees -- Taveuni, Samoa, Tuvalu, Kiribati, Chukotka -- is two
    // clusters 360 degrees apart to any planar comparison. A point moved from +179.999 to -179.999 has moved a few
    // metres and its window then sits at the far end of the number line: it held no candidate at all, so every one of
    // those points was reported with no nearer original. Where the originals themselves straddle the meridian,
    // east - west came to nearly 360 and spread the grid over the globe while still dropping the same neighbours.
    //
    // So every longitude is read relative to the first original's, turned by whole circles into the half turn either
    // side of it. Within one cluster that is the identity; across the meridian it makes the cluster contiguous again.
    // The reference is an original and not a mean, because it costs nothing and any point of the cluster will do.
    let wrap180 = |d: f64| -> f64 { d - 360.0 * libm::floor(d / 360.0 + 0.5) };
    let lon0 = original[0];
    let unwrap = |lon: f64| -> f64 { lon0 + wrap180(lon - lon0) };
    let (mut west, mut east, mut south, mut north) = (f64::INFINITY, f64::NEG_INFINITY, f64::INFINITY, f64::NEG_INFINITY);
    for i in 0..n {
        let (lon, lat) = (unwrap(original[2 * i]), original[2 * i + 1]);
        if lon < west { west = lon; }
        if lon > east { east = lon; }
        if lat < south { south = lat; }
        if lat > north { north = lat; }
    }
    let (mut cell_lon, mut cell_lat) = (cell_lon, cell_lat);
    let (mut nx, mut ny) = (1usize, 1usize);
    for _ in 0..64 {
        nx = (((east - west) / cell_lon) as usize).saturating_add(1);
        ny = (((north - south) / cell_lat) as usize).saturating_add(1);
        if nx.saturating_mul(ny) <= 2 * n + 1 {
            break;
        }
        cell_lon *= 2.0;
        cell_lat *= 2.0;
    }
    let cells = nx * ny;
    let at = |lon: f64, lat: f64| -> (usize, usize) {
        let x = ((lon - west) / cell_lon) as isize;
        let y = ((lat - south) / cell_lat) as isize;
        (x.clamp(0, nx as isize - 1) as usize, y.clamp(0, ny as isize - 1) as usize)
    };
    let starts = unsafe { core::slice::from_raw_parts_mut((base + 56 * n) as *mut u32, cells + 1) };
    let order = unsafe { core::slice::from_raw_parts_mut((base + 56 * n + 4 * (cells + 1)) as *mut u32, n) };
    for s in starts.iter_mut() {
        *s = 0;
    }
    for i in 0..n {
        let (x, y) = at(unwrap(original[2 * i]), original[2 * i + 1]);
        starts[y * nx + x + 1] += 1;
    }
    for c in 0..cells {
        starts[c + 1] += starts[c];
    }
    // The running index each cell fills from, borrowed from the next cell's start and put back by the pass below.
    for i in 0..n {
        let (x, y) = at(unwrap(original[2 * i]), original[2 * i + 1]);
        let c = y * nx + x;
        order[starts[c] as usize] = i as u32;
        starts[c] += 1;
    }
    for c in (1..=cells).rev() {
        starts[c] = starts[c - 1];
    }
    starts[0] = 0;
    for j in 0..n {
        let (lon, lat) = (moved[2 * j], moved[2 * j + 1]);
        let own = own[j];
        if !(own > 0.0) {
            counts[j] = 0.0;
            continue;
        }
        let half_lon = own / metres_per_degree_east;
        let here = unwrap(lon);
        let (south_lat, north_lat) = (lat - own / metres_per_degree, lat + own / metres_per_degree);
        let (mut x0, y0) = at(here - half_lon, south_lat);
        let (mut x1, y1) = at(here + half_lon, north_lat);
        // ACROSS THE HALF TURN FROM THE REFERENCE the window runs off one end of the unwrapped range and resumes at the
        // other, which is a seam only a layer spread over most of the globe can reach. Every column is walked there,
        // and the test below still admits only what is within the window.
        if here - half_lon < lon0 - 180.0 || here + half_lon > lon0 + 180.0 {
            x0 = 0;
            x1 = nx - 1;
        }
        let mut nearer = 0u32;
        for y in y0..=y1 {
            for x in x0..=x1 {
                let c = y * nx + x;
                for k in starts[c] as usize..starts[c + 1] as usize {
                    let i = order[k] as usize;
                    if i == j {
                        continue;
                    }
                    // THE RECTANGLE AGAIN, POINT BY POINT, before the geodesic: a cell is a whole reach wide, so most of
                    // what it holds lies outside the rectangle the candidates must be in, and a geodesic costs about
                    // 0.7 us where two comparisons cost nothing. The rectangle is a superset of the disc, so this
                    // skips only points that cannot be nearer.
                    let (clon, clat) = (original[2 * i], original[2 * i + 1]);
                    // The difference in longitude as an ANGLE, turned into the half circle either side of zero, so a
                    // candidate across the meridian is as near as it really is. Exact at a pole too, where a window
                    // half a turn or wider admits everything, as it must.
                    if clat < south_lat || clat > north_lat || libm::fabs(wrap180(clon - lon)) > half_lon {
                        continue;
                    }
                    if crate::geodesic::geodesic_inverse(clat, clon, lat, lon) < own {
                        nearer += 1;
                    }
                }
            }
        }
        counts[j] = nearer as f64;
    }
}

// ── KEEP WITHIN A BOUNDARY, AND OUT OF WATER (TODO item 41, 2026-12-20) ─────────────────────────────────────────────
// The practitioner: "Polygons or study areas but not to bodies of water within polygons or study areas", and a point that
// cannot be kept inside: "Move it anyway, flag it". Layout after the region's start: f64[2 av] the boundary's vertices,
// f64[2 wv] the water's, u32[ap + 1] each boundary polygon's first ring, u32[ar + 1] each ring's first vertex, the same
// two for the water, then, written by `donut_bounded_run`, u32[n] each point's outcome and u32[n] its redraws.

static mut BOUNDS: Region = Region::new();
static mut BSHAPE: [usize; 6] = [0; 6]; // boundary polygons, rings, vertices; water polygons, rings, vertices

/// Kept inside its original's polygon and out of water.
pub const KEPT: u32 = 0;
/// Its original lies in no polygon of the boundary, so it was moved without it.
pub const OUTSIDE_EVERY_POLYGON: u32 = 1;
/// No part of its ring is inside its polygon and out of water, so it was moved without them.
pub const RING_CANNOT_REACH: u32 = 2;
/// THE NARROWEST GROUND A RING IS SAID TO REACH, in metres (2026-12-21, measured: see
/// `measure_the_rejection_loop`). Confirming a point of allowed ground is not enough on its own --
/// the draws are uniform over the ring, so the number it takes to land on that ground is the ring's
/// area over the ground's, and the generator below offers at most 2^31 distinct draws. A strip of
/// 1 cm costs 96,216 draws (50 ms in Chromium), 0.1 mm costs 3.2 million (1.6 s), 10 um costs 47
/// million (22 s) and 1 um never ended. Ground this side of the floor costs about 1,500 draws, a
/// millisecond and a half. Narrower than this is ground the ring is not said to reach: the point is
/// moved anyway and flagged, which is what a point whose ring reaches nothing has always done.
pub const MIN_REACHABLE_SPAN_M: f64 = 0.5;
/// THE MOST DRAWS ONE POINT TAKES, as a backstop to the floor above (the same measurement). The
/// floor is measured across a few heights of each piece of allowed ground, so ground wide enough at
/// those heights and almost nowhere else can still pass it; this bounds what that costs at half a
/// second in Chromium. Reaching it flags the point as one whose ring reaches nothing, which is the
/// nearest true statement: no draw found that ground.
pub const MAX_DRAWS_PER_POINT: u32 = 1_000_000;

fn bounds_offsets() -> [usize; 9] {
    let [ap, ar, av, wp, wr, wv] = unsafe { BSHAPE };
    let n = unsafe { POINTS };
    let a_coords = 0;
    let w_coords = a_coords + av * 16;
    let a_polys = w_coords + wv * 16;
    let a_rings = a_polys + (ap + 1) * 4;
    let w_polys = a_rings + (ar + 1) * 4;
    let w_rings = w_polys + (wp + 1) * 4;
    let status = w_rings + (wr + 1) * 4;
    let redraws = status + n * 4;
    [a_coords, w_coords, a_polys, a_rings, w_polys, w_rings, status, redraws, redraws + n * 4]
}

/// Room for a boundary of `ap` polygons, `ar` rings and `av` vertices and water of `wp`, `wr` and `wv`, for the points
/// `donut_prepare` made room for; 1, or 0 where memory could not be had. Either may be empty.
#[unsafe(no_mangle)]
pub extern "C" fn donut_bounds_prepare(ap: u32, ar: u32, av: u32, wp: u32, wr: u32, wv: u32) -> u32 {
    unsafe { BSHAPE = [ap as usize, ar as usize, av as usize, wp as usize, wr as usize, wv as usize] };
    let bytes = bounds_offsets()[8] as u128 + 16;
    let region = unsafe { &mut *core::ptr::addr_of_mut!(BOUNDS) };
    if region.at_least(bytes).is_none() { 0 } else { 1 }
}

/// Where the boundary's vertices (0), the water's (1), the boundary's polygons (2) and rings (3), the water's polygons (4)
/// and rings (5), each point's outcome (6) or its redraws (7) are.
#[unsafe(no_mangle)]
pub extern "C" fn donut_bounds_ptr(which: u32) -> usize {
    unsafe { (*core::ptr::addr_of!(BOUNDS)).base() + bounds_offsets()[(which as usize).min(7)] }
}

/// Every point moved as `donut_run` moves it, each draw that lands outside its original's polygon or in water drawn
/// again from the same generator. Returns 1, or 0 where a ring's first and last vertices differ.
#[unsafe(no_mangle)]
pub extern "C" fn donut_bounded_run(inner: f64, outer: f64, seed: u32, areal: u32) -> u32 {
    let [ap, ar, av, wp, wr, wv] = unsafe { BSHAPE };
    let n = unsafe { POINTS };
    let base = unsafe { (*core::ptr::addr_of!(BOUNDS)).base() };
    let o = bounds_offsets();
    let (mut bound, mut water) = unsafe {
        (Layer::new(core::slice::from_raw_parts((base + o[0]) as *const f64, 2 * av),
            core::slice::from_raw_parts((base + o[2]) as *const u32, ap + 1), core::slice::from_raw_parts((base + o[3]) as *const u32, ar + 1)),
         Layer::new(core::slice::from_raw_parts((base + o[1]) as *const f64, 2 * wv),
            core::slice::from_raw_parts((base + o[4]) as *const u32, wp + 1), core::slice::from_raw_parts((base + o[5]) as *const u32, wr + 1)))
    };
    // RESET FIRST: the boxes `closed` measures are allocated, and in wasm a reset after them hands their memory to the
    // edge index (found 2026-12-20: every point read as outside every polygon in the browser, never natively).
    crate::overlap::bump::reset();
    if !bound.closed() || !water.closed() { return 0; }
    let edges = EdgeIndex::new(&[&bound, &water]);
    let status = unsafe { core::slice::from_raw_parts_mut((base + o[6]) as *mut u32, n) };
    let redraws = unsafe { core::slice::from_raw_parts_mut((base + o[7]) as *mut u32, n) };
    let points = unsafe { core::slice::from_raw_parts_mut(donut_ptr() as *mut f64, 2 * n) };
    let mut state = seed;
    let mut random = || {
        state = 1_664_525u32.wrapping_mul(state).wrapping_add(1_013_904_223);
        state as f64 / 4_294_967_296.0
    };
    let pi = core::f64::consts::PI;
    let bounded = ap > 0;
    for i in 0..n {
        let (lon, lat) = (points[2 * i], points[2 * i + 1]);
        // WHICH POLYGON IS ITS OWN, and whether its ring can reach ground inside it and out of water, before any draw.
        let own = if bounded { bound.containing(lon, lat) } else { None };
        let mut outcome = if bounded && own.is_none() { OUTSIDE_EVERY_POLYGON }
            else if reachable(lon, lat, inner, outer, own, &bound, &water, &edges) { KEPT } else { RING_CANNOT_REACH };
        let allowed = |x: f64, y: f64| (!bounded || own.map_or(false, |k| bound.strictly_inside(k, x, y))) && !water.covers(x, y);
        let mut again = 0u32;
        loop {
            let angle = 2.0 * pi * random();
            let u = random();
            let distance = if areal == 1 { libm::sqrt(inner * inner + u * (outer * outer - inner * inner)) } else { inner + (outer - inner) * u };
            let y = crate::geodesic::geodesic_direct(lat, lon, angle * 180.0 / pi, distance);
            let x = crate::geodesic::geodesic_last(3);
            if outcome != KEPT || allowed(x, y) || again >= MAX_DRAWS_PER_POINT {
                // THE BACKSTOP REACHED: this many draws found no allowed ground, so the ring is not
                // said to reach any, and the point is moved anyway and flagged like any other.
                if outcome == KEPT && again >= MAX_DRAWS_PER_POINT { outcome = RING_CANNOT_REACH; }
                points[2 * i] = x;
                points[2 * i + 1] = y;
                break;
            }
            again += 1;
        }
        status[i] = outcome;
        redraws[i] = again;
    }
    1
}

/// A layer of polygons as the host wrote it, each polygon's bounding box beside it.
struct Layer<'a> { coords: &'a [f64], polys: &'a [u32], rings: &'a [u32], boxes: alloc::vec::Vec<[f64; 4]> }

impl<'a> Layer<'a> {
    fn new(coords: &'a [f64], polys: &'a [u32], rings: &'a [u32]) -> Self { Layer { coords, polys, rings, boxes: alloc::vec::Vec::new() } }
    fn count(&self) -> usize { self.polys.len().saturating_sub(1) }
    fn rings_of(&self, k: usize) -> &[u32] { &self.rings[self.polys[k] as usize..=self.polys[k + 1] as usize] }
    /// Each ring's first and last vertex the same, as point-in-polygon-hao requires; and the boxes, measured once.
    fn closed(&mut self) -> bool {
        for r in 0..self.rings.len().saturating_sub(1) {
            let (a, b) = (self.rings[r] as usize, self.rings[r + 1] as usize);
            if b > a && (self.coords[2 * a] != self.coords[2 * (b - 1)] || self.coords[2 * a + 1] != self.coords[2 * (b - 1) + 1]) { return false; }
        }
        for k in 0..self.count() {
            let mut b = [f64::INFINITY, f64::INFINITY, f64::NEG_INFINITY, f64::NEG_INFINITY];
            let rs = self.rings_of(k);
            for v in rs[0] as usize..rs[rs.len() - 1] as usize {
                let (x, y) = (self.coords[2 * v], self.coords[2 * v + 1]);
                b = [b[0].min(x), b[1].min(y), b[2].max(x), b[3].max(y)];
            }
            self.boxes.push(b);
        }
        true
    }
    fn in_box(&self, k: usize, x: f64, y: f64) -> bool { let b = self.boxes[k]; x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] }
    /// The first polygon the point is inside or on the boundary of.
    fn containing(&self, x: f64, y: f64) -> Option<usize> {
        (0..self.count()).find(|&k| self.in_box(k, x, y) && crate::relation::point_in_polygon(x, y, self.rings_of(k), self.coords) != Some(false))
    }
    fn strictly_inside(&self, k: usize, x: f64, y: f64) -> bool {
        self.in_box(k, x, y) && crate::relation::point_in_polygon(x, y, self.rings_of(k), self.coords) == Some(true)
    }
    /// Inside or on the boundary of any polygon: water's edge counts as water.
    fn covers(&self, x: f64, y: f64) -> bool {
        (0..self.count()).any(|k| self.in_box(k, x, y) && crate::relation::point_in_polygon(x, y, self.rings_of(k), self.coords) != Some(false))
    }
    /// Polygon k's rings, each clipped to the box (Sutherland-Hodgman), outer anticlockwise and holes clockwise.
    fn clipped(&self, k: usize, b: [f64; 4]) -> alloc::vec::Vec<alloc::vec::Vec<[f64; 2]>> {
        let rs = self.rings_of(k);
        let mut shape = alloc::vec::Vec::new();
        for r in 0..rs.len() - 1 {
            let ring: alloc::vec::Vec<[f64; 2]> = (rs[r] as usize..rs[r + 1] as usize - 1).map(|v| [self.coords[2 * v], self.coords[2 * v + 1]]).collect();
            let mut c = clip_to_box(&ring, b);
            if c.len() < 3 { if r == 0 { return alloc::vec::Vec::new(); } continue; }
            let a = signed_area(&c);
            if (r == 0) != (a > 0.0) { c.reverse(); }
            shape.push(c);
        }
        shape
    }
}

fn signed_area(ring: &[[f64; 2]]) -> f64 {
    let mut s = 0.0;
    for i in 0..ring.len() { let (a, b) = (ring[i], ring[(i + 1) % ring.len()]); s += a[0] * b[1] - b[0] * a[1]; }
    s / 2.0
}

fn clip_to_box(ring: &[[f64; 2]], b: [f64; 4]) -> alloc::vec::Vec<[f64; 2]> {
    let mut out: alloc::vec::Vec<[f64; 2]> = ring.to_vec();
    for side in 0..4 {
        let inside = |p: [f64; 2]| match side { 0 => p[0] >= b[0], 1 => p[0] <= b[2], 2 => p[1] >= b[1], _ => p[1] <= b[3] };
        let cut = |p: [f64; 2], q: [f64; 2]| {
            let (t, fixed) = match side {
                0 => ((b[0] - p[0]) / (q[0] - p[0]), 0), 1 => ((b[2] - p[0]) / (q[0] - p[0]), 0),
                2 => ((b[1] - p[1]) / (q[1] - p[1]), 1), _ => ((b[3] - p[1]) / (q[1] - p[1]), 1),
            };
            let mut r = [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])];
            r[fixed] = match side { 0 => b[0], 1 => b[2], 2 => b[1], _ => b[3] };
            r
        };
        let input = core::mem::take(&mut out);
        if input.is_empty() { break; }
        for i in 0..input.len() {
            let (p, q) = (input[(i + input.len() - 1) % input.len()], input[i]);
            match (inside(p), inside(q)) {
                (true, true) => out.push(q),
                (true, false) => out.push(cut(p, q)),
                (false, true) => { out.push(cut(p, q)); out.push(q); }
                (false, false) => {}
            }
        }
    }
    out
}

/// Every edge of the layers, indexed in bands of latitude, so a ring's box is tested against the few edges near it.
struct EdgeIndex { south: f64, band: f64, tallest: f64, starts: alloc::vec::Vec<u32>, boxes: alloc::vec::Vec<[f64; 4]> }

impl EdgeIndex {
    fn new(layers: &[&Layer]) -> Self {
        let mut boxes = alloc::vec::Vec::new();
        for l in layers {
            for r in 0..l.rings.len().saturating_sub(1) {
                for v in l.rings[r] as usize..(l.rings[r + 1] as usize).saturating_sub(1) {
                    let (x0, y0, x1, y1) = (l.coords[2 * v], l.coords[2 * v + 1], l.coords[2 * v + 2], l.coords[2 * v + 3]);
                    boxes.push([x0.min(x1), y0.min(y1), x0.max(x1), y0.max(y1)]);
                }
            }
        }
        boxes.sort_unstable_by(|a, b| a[1].total_cmp(&b[1]));
        let south = boxes.first().map_or(0.0, |b| b[1]);
        let north = boxes.iter().fold(south, |m, b| m.max(b[3]));
        let bands = core::cmp::max(1, boxes.len() / 8);
        let band = if north > south { (north - south) / bands as f64 } else { 1.0 };
        // Each band's first edge, by southern edge. A query starts as far south as the tallest edge reaches, so no edge
        // crossing the box is missed.
        let mut starts = alloc::vec![0u32; bands + 1];
        let mut k = 0usize;
        for i in 0..=bands {
            let limit = south + band * i as f64;
            while k < boxes.len() && boxes[k][1] < limit { k += 1; }
            starts[i] = k as u32;
        }
        starts[bands] = boxes.len() as u32;
        let tallest = boxes.iter().fold(0.0f64, |m, e| m.max(e[3] - e[1]));
        EdgeIndex { south, band, tallest, starts, boxes }
    }
    /// Whether any edge's box meets the box.
    fn meets(&self, b: [f64; 4]) -> bool {
        let bands = self.starts.len() - 1;
        let at = |y: f64| -> usize { let i = libm::floor((y - self.south) / self.band); if i < 0.0 { 0 } else if i as usize > bands { bands } else { i as usize } };
        let (from, to) = (self.starts[at(b[1] - self.tallest)] as usize, self.starts[(at(b[3]) + 1).min(bands)] as usize);
        self.boxes[from..to].iter().any(|e| e[0] <= b[2] && e[2] >= b[0] && e[1] <= b[3] && e[3] >= b[1])
    }
}

/// The ring's box in degrees, a little wider than the ring.
fn ring_box(lon: f64, lat: f64, outer: f64) -> [f64; 4] {
    let dlat = outer / 110_574.0 * 1.02 + 1e-9;
    let c = libm::cos(lat * core::f64::consts::PI / 180.0).max(1e-6);
    let dlon = outer / (111_320.0 * c) * 1.02 + 1e-9;
    [lon - dlon, lat - dlat, lon + dlon, lat + dlat]
}

/// CAN ITS RING REACH ALLOWED GROUND? Where no edge of the boundary or the water lies in the ring's box, and the point is
/// inside its polygon and out of water, the whole ring is allowed. Otherwise the ring, drawn as a polygon, is met with
/// its polygon and the water near it, and a point of what remains is confirmed by the tests a draw is held to: strictly
/// inside the ring, strictly inside the polygon, out of water. Every condition is open, so ground around that point is
/// allowed too. That ground must also be wide enough to land in (MIN_REACHABLE_SPAN_M): a point of
/// allowed ground makes drawing again end with probability one, which is not the same as ending, and
/// at a millionth of a metre it did not end at all.
fn reachable(lon: f64, lat: f64, inner: f64, outer: f64, own: Option<usize>, bound: &Layer, water: &Layer, edges: &EdgeIndex) -> bool {
    let bounded = bound.count() > 0;
    let b = ring_box(lon, lat, outer);
    let at_home = (!bounded || own.map_or(false, |k| bound.strictly_inside(k, lon, lat))) && !water.covers(lon, lat);
    if at_home && !edges.meets(b) { return true; }
    let mark = crate::overlap::bump::mark();
    let answer = (|| {
        let circle = |r: f64| -> alloc::vec::Vec<[f64; 2]> {
            (0..256).map(|j| {
                let y = crate::geodesic::geodesic_direct(lat, lon, j as f64 * 360.0 / 256.0, r);
                [crate::geodesic::geodesic_last(3), y]
            }).collect()
        };
        let mut ring = alloc::vec![circle(outer)];
        if signed_area(&ring[0]) < 0.0 { ring[0].reverse(); }
        if inner > 0.0 { let mut hole = circle(inner); if signed_area(&hole) > 0.0 { hole.reverse(); } ring.push(hole); }
        let mut ground = alloc::vec![ring];
        if bounded {
            let k = match own { Some(k) => k, None => return false };
            let shape = bound.clipped(k, b);
            if shape.is_empty() { return false; }
            ground = crate::union::intersect_shapes(&ground, &alloc::vec![shape]);
        }
        let wet: alloc::vec::Vec<_> = (0..water.count())
            .filter(|&k| { let w = water.boxes[k]; w[0] <= b[2] && w[2] >= b[0] && w[1] <= b[3] && w[3] >= b[1] })
            .map(|k| water.clipped(k, b)).filter(|s| !s.is_empty()).collect();
        if !wet.is_empty() { ground = crate::union::difference_shapes(&ground, &wet); }
        // A POINT OF WHAT REMAINS, confirmed: across each piece at a few heights, the middle of the widest span inside it.
        let allowed = |x: f64, y: f64| {
            let d = crate::geodesic::geodesic_inverse(lat, lon, y, x);
            d > inner && d < outer && (!bounded || own.map_or(false, |k| bound.strictly_inside(k, x, y))) && !water.covers(x, y)
        };
        for shape in &ground {
            let (lo, hi) = shape[0].iter().fold((f64::INFINITY, f64::NEG_INFINITY), |(lo, hi), p| (lo.min(p[1]), hi.max(p[1])));
            for f in [0.5, 0.25, 0.75, 0.125, 0.375, 0.625, 0.875] {
                let y = lo + (hi - lo) * f;
                let mut xs = alloc::vec::Vec::new();
                for r in shape {
                    for i in 0..r.len() {
                        let (p, q) = (r[i], r[(i + 1) % r.len()]);
                        if (p[1] <= y) != (q[1] <= y) { xs.push(p[0] + (y - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); }
                    }
                }
                xs.sort_unstable_by(|a, b| a.total_cmp(b));
                let mut best: Option<(f64, f64)> = None;
                for pair in xs.chunks(2) {
                    if pair.len() == 2 && best.map_or(true, |(w, _)| pair[1] - pair[0] > w) { best = Some((pair[1] - pair[0], (pair[0] + pair[1]) / 2.0)); }
                }
                // WIDE ENOUGH TO LAND IN, not merely wider than nothing: see MIN_REACHABLE_SPAN_M.
                if let Some((w, x)) = best {
                    let span = crate::geodesic::geodesic_inverse(y, x - w / 2.0, y, x + w / 2.0);
                    if span >= MIN_REACHABLE_SPAN_M && allowed(x, y) { return true; }
                }
            }
        }
        false
    })();
    crate::overlap::bump::release(mark);
    answer
}

#[cfg(test)]
mod tests {
    use super::*;

    // ── KEEP WITHIN, AND OUT OF WATER (TODO item 41) ──
    /// Square rings, written to the boundary region: `boundary` and `water` are lists of polygons, each a list of rings
    /// of (lon, lat) corners; each ring is closed here.
    fn bounds(boundary: &[&[&[[f64; 2]]]], water: &[&[&[[f64; 2]]]]) {
        let count = |layer: &[&[&[[f64; 2]]]]| (layer.len(), layer.iter().map(|p| p.len()).sum::<usize>(),
            layer.iter().flat_map(|p| p.iter()).map(|r| r.len() + 1).sum::<usize>());
        let (ap, ar, av) = count(boundary);
        let (wp, wr, wv) = count(water);
        assert_eq!(donut_bounds_prepare(ap as u32, ar as u32, av as u32, wp as u32, wr as u32, wv as u32), 1);
        let write = |layer: &[&[&[[f64; 2]]]], coords: usize, polys: usize, rings: usize, v: usize, r: usize, pc: usize| unsafe {
            let c = core::slice::from_raw_parts_mut(donut_bounds_ptr(coords as u32) as *mut f64, 2 * v);
            let pg = core::slice::from_raw_parts_mut(donut_bounds_ptr(polys as u32) as *mut u32, pc + 1);
            let rg = core::slice::from_raw_parts_mut(donut_bounds_ptr(rings as u32) as *mut u32, r + 1);
            let (mut vi, mut ri) = (0usize, 0usize);
            for (pi, poly) in layer.iter().enumerate() {
                pg[pi] = ri as u32;
                for ring in poly.iter() {
                    rg[ri] = vi as u32; ri += 1;
                    for q in ring.iter().chain(core::iter::once(&ring[0])) { c[2 * vi] = q[0]; c[2 * vi + 1] = q[1]; vi += 1; }
                }
            }
            pg[pc] = ri as u32; rg[r] = vi as u32;
        };
        write(boundary, 0, 2, 3, av, ar, ap);
        write(water, 1, 4, 5, wv, wr, wp);
    }
    fn rect(w: f64, s: f64, e: f64, n: f64) -> [[f64; 2]; 4] { [[w, s], [e, s], [e, n], [w, n]] }
    fn inside(x: f64, y: f64, r: &[[f64; 2]; 4]) -> bool { x > r[0][0] && x < r[1][0] && y > r[0][1] && y < r[2][1] }
    fn outcomes(n: usize) -> (&'static [u32], &'static [u32]) {
        unsafe { (core::slice::from_raw_parts(donut_bounds_ptr(6) as *const u32, n), core::slice::from_raw_parts(donut_bounds_ptr(7) as *const u32, n)) }
    }
    /// Points beside a boundary's edge, with a lake across part of each ring: every point kept inside, none in the lake,
    /// every one inside its ring, and some redrawn. The edge runs at longitude -0.1360, about 40 m east of the points.
    #[test]
    fn points_are_kept_within_the_boundary_and_out_of_water() {
        let n = 200;
        let area = rect(-0.1400, 51.5100, -0.1360, 51.5170);
        let lake = rect(-0.1385, 51.5128, -0.1375, 51.5138);
        bounds(&[&[&area]], &[&[&lake]]);
        assert_eq!(donut_prepare(n as u32), 1);
        let p = unsafe { core::slice::from_raw_parts_mut(donut_ptr() as *mut f64, 2 * n) };
        for i in 0..n { p[2 * i] = -0.1366; p[2 * i + 1] = 51.5133 + (i % 5) as f64 * 0.00001; }
        let orig: Vec<[f64; 2]> = (0..n).map(|i| [p[2 * i], p[2 * i + 1]]).collect();
        assert_eq!(donut_bounded_run(20.0, 120.0, 7, 1), 1);
        let (status, redraws) = outcomes(n);
        for i in 0..n {
            let (x, y) = (p[2 * i], p[2 * i + 1]);
            assert_eq!(status[i], KEPT, "point {i}");
            assert!(inside(x, y, &area), "point {i} at {x}, {y} left the boundary");
            assert!(!inside(x, y, &lake), "point {i} at {x}, {y} is in the lake");
            let d = crate::geodesic::geodesic_inverse(orig[i][1], orig[i][0], y, x);
            assert!((20.0 - 1e-6..=120.0 + 1e-6).contains(&d), "point {i} moved {d} m");
        }
        assert!(redraws.iter().sum::<u32>() > 0, "the edge 40 m away was never met");
    }
    /// A boundary and water far from every ring move the points exactly where `donut_run` does: nothing redrawn.
    #[test]
    fn a_boundary_no_ring_meets_moves_points_as_before() {
        let n = 50;
        let set = |p: &mut [f64]| for i in 0..n { p[2 * i] = -0.1366 + i as f64 * 1e-4; p[2 * i + 1] = 51.5133; };
        assert_eq!(donut_prepare(n as u32), 1);
        let p = unsafe { core::slice::from_raw_parts_mut(donut_ptr() as *mut f64, 2 * n) };
        set(p); donut_run(50.0, 500.0, 7, 0);
        let free: Vec<f64> = p.to_vec();
        bounds(&[&[&rect(-1.0, 51.0, 1.0, 52.0)]], &[&[&rect(0.5, 51.0, 0.6, 51.1)]]);
        set(p);
        assert_eq!(donut_bounded_run(50.0, 500.0, 7, 0), 1);
        assert_eq!(p.to_vec(), free);
        assert!(outcomes(n).1.iter().all(|&r| r == 0));
    }
    /// A polygon smaller than the inner radius, and a point outside every polygon: each moved anyway, inside its ring,
    /// and flagged; neither redrawn.
    #[test]
    fn a_point_that_cannot_be_kept_inside_is_moved_and_flagged() {
        let n = 2;
        bounds(&[&[&rect(-0.13665, 51.51328, -0.13655, 51.51332)]], &[]);
        assert_eq!(donut_prepare(n as u32), 1);
        let p = unsafe { core::slice::from_raw_parts_mut(donut_ptr() as *mut f64, 2 * n) };
        p[0] = -0.1366; p[1] = 51.5133; p[2] = 0.5; p[3] = 51.5;
        assert_eq!(donut_bounded_run(50.0, 500.0, 7, 0), 1);
        let (status, redraws) = outcomes(n);
        assert_eq!(status.to_vec(), [RING_CANNOT_REACH, OUTSIDE_EVERY_POLYGON]);
        assert_eq!(redraws.to_vec(), [0, 0]);
        let d = crate::geodesic::geodesic_inverse(51.5133, -0.1366, p[1], p[0]);
        assert!((50.0 - 1e-6..=500.0 + 1e-6).contains(&d), "{d}");
    }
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

    /// THE GRID GIVES THE BRUTE FORCE'S COUNTS WHERE THE WINDOW GAVE NOTHING AWAY (2026-12-21): points packed closer
    /// than the ring is wide, which is the case the latitude window never pruned; a layer at 71 degrees north, where a
    /// degree of longitude is a third of a degree of latitude; and every point in one place, where no original can be
    /// strictly nearer than no distance at all.
    #[test]
    fn nearer_counts_hold_where_the_points_are_packed_and_far_north() {
        for (label, lon0, lat0, spread, inner, outer) in [
            ("packed", -0.14f64, 51.51f64, 0.0004f64, 50.0f64, 125.0f64),
            ("far north", 25.0, 71.0, 0.01, 50.0, 500.0),
            ("one place", -0.14, 51.51, 0.0, 50.0, 125.0),
        ] {
            let n = 400usize;
            let mut state = 7u32;
            let mut random = || { state = 1_664_525u32.wrapping_mul(state).wrapping_add(1_013_904_223); state as f64 / 4_294_967_296.0 };
            let mut original = [0.0f64; 800];
            for i in 0..n {
                original[2 * i] = lon0 + spread * random();
                original[2 * i + 1] = lat0 + spread * random();
            }
            assert_eq!(donut_prepare(n as u32), 1);
            let p = unsafe { core::slice::from_raw_parts_mut(donut_ptr() as *mut f64, 2 * n) };
            p.copy_from_slice(&original);
            donut_run(inner, outer, 11, 1);
            let moved: [f64; 800] = core::array::from_fn(|k| p[k]);
            assert_eq!(donut_pairs_prepare(n as u32), 1);
            let q = unsafe { core::slice::from_raw_parts_mut(donut_pairs_ptr() as *mut f64, 7 * n) };
            q[..2 * n].copy_from_slice(&original[..2 * n]);
            q[2 * n..4 * n].copy_from_slice(&moved[..2 * n]);
            donut_nearer();
            let mut highest = 0.0f64;
            for j in 0..n {
                let at = |i: usize| crate::geodesic::geodesic_inverse(original[2 * i + 1], original[2 * i], moved[2 * j + 1], moved[2 * j]);
                let own = at(j);
                let brute = (0..n).filter(|&i| i != j && at(i) < own).count() as f64;
                assert_eq!(q[6 * n + j], brute, "{label}, moved point {j}");
                if brute > highest { highest = brute; }
            }
            if label == "packed" {
                assert!(highest > 50.0, "packed: the case has points with many nearer originals, not {highest}");
            }
        }
    }

    /// NEARER ORIGINALS ACROSS THE ANTIMERIDIAN AND AT THE EQUATOR (2026-12-22, the Gemini review of PR #65,
    /// blocker 1). The grid of `a5ff9ee9` tested longitude with planar inequalities, so a cluster just east of
    /// 180 degrees -- Taveuni, Samoa, Tuvalu, Kiribati, Chukotka -- lost every original the moment a point was moved
    /// across to -179.99, where the window sits near -180 and no candidate at +179.99 falls inside it. Held to the
    /// brute-force count, as the packed and polar cases above are: these two straddle the seam, and the third puts
    /// the originals on both sides of it.
    #[test]
    fn nearer_counts_hold_across_the_antimeridian() {
        for (label, lon0, lat0, spread, inner, outer) in [
            ("just east of 180", 179.9985f64, -16.82f64, 0.0012f64, 150.0f64, 500.0f64),
            ("just west of 180", -179.9985, -16.82, 0.0012, 150.0, 500.0),
            ("straddling 180", 179.994, -16.82, 0.012, 150.0, 500.0),
        ] {
            let n = 20usize;
            let mut state = 13u32;
            let mut random = || { state = 1_664_525u32.wrapping_mul(state).wrapping_add(1_013_904_223); state as f64 / 4_294_967_296.0 };
            let mut original = [0.0f64; 40];
            for i in 0..n {
                let lon = lon0 + spread * random();
                original[2 * i] = if lon > 180.0 { lon - 360.0 } else { lon };
                original[2 * i + 1] = lat0 + spread * random();
            }
            assert_eq!(donut_prepare(n as u32), 1);
            let p = unsafe { core::slice::from_raw_parts_mut(donut_ptr() as *mut f64, 2 * n) };
            p.copy_from_slice(&original);
            donut_run(inner, outer, 11, 1);
            let moved: [f64; 40] = core::array::from_fn(|k| p[k]);
            assert_eq!(donut_pairs_prepare(n as u32), 1);
            let q = unsafe { core::slice::from_raw_parts_mut(donut_pairs_ptr() as *mut f64, 7 * n) };
            q[..2 * n].copy_from_slice(&original[..2 * n]);
            q[2 * n..4 * n].copy_from_slice(&moved[..2 * n]);
            donut_nearer();
            let mut total = 0.0f64;
            for j in 0..n {
                let at = |i: usize| crate::geodesic::geodesic_inverse(original[2 * i + 1], original[2 * i], moved[2 * j + 1], moved[2 * j]);
                let own = at(j);
                let brute = (0..n).filter(|&i| i != j && at(i) < own).count() as f64;
                assert_eq!(q[6 * n + j], brute, "{label}, moved point {j}");
                total += brute;
            }
            assert!(total > 0.0, "{label}: the case has nearer originals to find, not {total}");
        }
    }

    /// A WINDOW NARROWER THAN THE DISC DROPS AN ORIGINAL IT SHOULD HOLD (2026-12-22, the Gemini review of PR #65,
    /// blocker 1, second part). The window's width in degrees is the reach divided by the metres a degree spans, so a
    /// value above the true minimum makes it too narrow. WGS84 gives at least 111,319.4908 metres a degree of
    /// longitude at the equator, and the grid divided by 111,320.0 -- 4.6 parts per million too many, which is enough
    /// to skip an original 2 mm nearer than the point's own. Latitude was already a lower bound at 110,574.0.
    #[test]
    fn a_nearer_original_two_millimetres_east_is_counted_at_the_equator() {
        let n = 2usize;
        // Point 0 is moved 1000.0 m due north of the origin; point 1 sits due east of where it lands, 2 mm nearer.
        let original = [0.0f64, 1000.0 / 110_574.2727, (1000.000_028_3 - 0.002) / 111_319.4908, 0.0];
        let moved = [0.0f64, 0.0, 0.02, 0.0];
        assert_eq!(donut_pairs_prepare(n as u32), 1);
        let q = unsafe { core::slice::from_raw_parts_mut(donut_pairs_ptr() as *mut f64, 7 * n) };
        q[..2 * n].copy_from_slice(&original);
        q[2 * n..4 * n].copy_from_slice(&moved);
        donut_nearer();
        let at = |i: usize| crate::geodesic::geodesic_inverse(original[2 * i + 1], original[2 * i], moved[1], moved[0]);
        assert!(at(1) < at(0), "the case holds: {} is nearer than {}", at(1), at(0));
        assert_eq!(q[6 * n], 1.0, "the original 2 mm nearer is counted");
    }

    // ── MEASURING WHAT THE REJECTION LOOP COSTS (2026-12-21, the Gemini review of PR #65) ──
    /// GROUND TOO NARROW TO DRAW ONTO IS GROUND THE RING CANNOT REACH (2026-12-21, the Gemini review
    /// of PR #65). Water covers the whole ring but a strip a millionth of a metre wide, which the
    /// scan confirms as reachable and no draw ever lands in: measured at 2.1 million draws a second
    /// in Chromium, a strip of 10 um already costs 47 million draws and 22 seconds of a frozen tab,
    /// and a strip of 1 um did not end at all. The point is moved anyway and flagged, as a point
    /// whose ring reaches nothing has been since the ring was first bounded.
    /// Run in a thread with a deadline, so the defect fails this test instead of hanging the gate.
    #[test]
    fn a_ring_reaching_only_a_sliver_is_flagged_instead_of_drawn_for_ever() {
        use std::time::Duration;
        let (lon, lat) = (-0.1366f64, 51.5133f64);
        let (tx, rx) = std::sync::mpsc::channel();
        std::thread::spawn(move || {
            let span = 0.02;
            // A strip one millionth of a metre wide, at this latitude, through the point.
            let half = 1e-6 / 2.0 / 69_300.0;
            let area = rect(lon - span, lat - span, lon + span, lat + span);
            let west = rect(lon - span, lat - span, lon - half, lat + span);
            let east = rect(lon + half, lat - span, lon + span, lat + span);
            bounds(&[&[&area]], &[&[&west], &[&east]]);
            assert_eq!(donut_prepare(1), 1);
            let p = unsafe { core::slice::from_raw_parts_mut(donut_ptr() as *mut f64, 2) };
            p[0] = lon; p[1] = lat;
            let ran = donut_bounded_run(50.0, 500.0, 7, 0);
            let (status, redraws) = outcomes(1);
            let _ = tx.send((ran, status[0], redraws[0], [p[0], p[1]]));
        });
        let (ran, status, redraws, at) = rx.recv_timeout(Duration::from_secs(10))
            .expect("the draw did not end: ground too narrow to land in was taken as reachable");
        assert_eq!(ran, 1);
        assert_eq!(status, RING_CANNOT_REACH, "a sliver no draw can land in is not ground the ring reaches");
        assert_eq!(redraws, 0, "nothing is drawn again once the ring is known to reach nothing");
        let moved = crate::geodesic::geodesic_inverse(lat, lon, at[1], at[0]);
        assert!((50.0 - 1e-6..=500.0 + 1e-6).contains(&moved), "moved anyway, inside its ring: {moved} m");
    }

    /// NOT A TEST OF BEHAVIOUR, a measurement, so it is ignored by the gate: run it with
    /// `cargo test --release measure_the_rejection_loop -- --ignored --nocapture`.
    /// Water covers the whole ring but a strip of land `w` metres wide through the point, so the
    /// share of the ring a draw may land in is known from the geometry and can be made as small as
    /// we like. The question the measurement answers is where drawing again stops ending.
    #[test]
    #[ignore]
    fn measure_the_rejection_loop() {
        use std::time::{Duration, Instant};
        // One degree of longitude here, in metres, so a width in metres can be placed on the map.
        let (lon, lat) = (-0.1366f64, 51.5133f64);
        let per_degree = crate::geodesic::geodesic_inverse(lat, lon, lat, lon + 1.0);
        let (inner, outer) = (50.0f64, 500.0f64);
        println!("width_m,share_of_ring,expected_redraws,measured_redraws,seconds");
        for &w in &[200.0f64, 50.0, 10.0, 2.0, 0.5, 0.1, 0.01, 1e-3, 1e-4, 1e-5, 1e-6, 1e-7] {
            let half = w / 2.0 / per_degree;
            // The ring, with room to spare, and water either side of the strip.
            let span = 0.02;
            let area = rect(lon - span, lat - span, lon + span, lat + span);
            let west = rect(lon - span, lat - span, lon - half, lat + span);
            let east = rect(lon + half, lat - span, lon + span, lat + span);
            // A strip of width w across a ring of radii 50 and 500 m: 2 * w * (outer - inner) of
            // pi * (outer^2 - inner^2), which is the share of draws that may be kept.
            let share = 2.0 * w * (outer - inner) / (core::f64::consts::PI * (outer * outer - inner * inner));
            let (tx, rx) = std::sync::mpsc::channel();
            std::thread::spawn(move || {
                bounds(&[&[&area]], &[&[&west], &[&east]]);
                assert_eq!(donut_prepare(1), 1);
                let p = unsafe { core::slice::from_raw_parts_mut(donut_ptr() as *mut f64, 2) };
                p[0] = lon; p[1] = lat;
                let at = Instant::now();
                let ok = donut_bounded_run(inner, outer, 7, 0);
                let (status, redraws) = outcomes(1);
                let _ = tx.send((ok, status[0], redraws[0], at.elapsed()));
            });
            match rx.recv_timeout(Duration::from_secs(20)) {
                Ok((ok, status, redraws, took)) => {
                    let said = if status == KEPT { format!("{redraws}") } else { format!("not kept ({status}), {redraws}") };
                    println!("{w},{share:.3e},{:.0},{said},{:.3},ran={ok}", (1.0 - share) / share, took.as_secs_f64());
                }
                Err(_) => { println!("{w},{share:.3e},{:.0},DID NOT END IN 20 s,>20", (1.0 - share) / share); break; }
            }
        }
    }
}
