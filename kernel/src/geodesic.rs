//! DISTANCES, DIRECTIONS AND AREAS ON THE EARTH'S ELLIPSOID (WGS84), as geodesics: the shortest lines on the ellipsoid,
//! not straight lines on a flat map and not great circles on a sphere. Three questions:
//! - inverse: how far apart two places are, and in which direction each sees the other (`geodesic_inverse`);
//! - direct: where you arrive going a given distance in a given direction (`geodesic_direct`);
//! - the area and perimeter of each closed ring of a polygon, many rings at once (`geodesic_ring_areas`).
//!
//! The method is Charles Karney's, "Algorithms for geodesics", J. Geodesy 2013;87:43-55 (open:
//! https://doi.org/10.1007/s00190-012-0578-z), ported line for line from the JavaScript package
//! geographiclib-geodesic 2.2.0 (src/Math.js, src/Geodesic.js, src/GeodesicLine.js, src/PolygonArea.js), so the answers
//! agree with it to rounding: series of order 6, the same exact angle reductions (AngNormalize, AngDiff, sincosd,
//! atan2d) and the same error-free sums. Only the WGS84 ellipsoid is kept (a = 6378137 m, f = 1/298.257223563), so the
//! branches GeographicLib takes only for a prolate ellipsoid (f < 0) or a very flat one (|f| > 0.01) are left out, as
//! are the outputs Fieldwork does not ask for (reduced length, geodesic scale, arc mode, longitude unrolling).
//! JavaScript's Math.round, `%`, Math.max/min, copysign and hypot are written out to behave as JavaScript's do.
//!
//! Rings: the area is GeographicLib's PolygonArea for a polygon (polyline false), Compute(reverse false, sign true):
//! counter-clockwise rings positive, clockwise negative, in square metres, in (-A/2, A/2] where A is the ellipsoid's
//! area. GeographicLib closes a ring itself, with an edge from the last vertex back to the first. A GeoJSON ring that
//! repeats its first vertex at the end is fed in as it stands, vertex for vertex, as GeographicLib would be given it:
//! the repeated vertex adds an edge of length zero and area zero, and the closing edge is then zero too, so the
//! result is the same as with the repeat left off. A ring of fewer than two vertices has area and perimeter 0.
//!
//! The licence in full is kernel/licenses/geographiclib-geodesic-2.2.0-LICENSE.txt.
//! GeographicLib: MIT licence, Copyright (c) 2011-2022 Charles Karney <karney@alum.mit.edu>,
//! https://geographiclib.sourceforge.io/. Permission is hereby granted, free of charge, to any person obtaining a copy
//! of this software and associated documentation files (the "Software"), to deal in the Software without restriction,
//! including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
//! copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following
//! conditions: The above copyright notice and this permission notice shall be included in all copies or substantial
//! portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED.

use core::f64::consts::PI;
use libm::{atan2, atanh, cbrt, cos, floor, fmod, sin};

// sqrt is exact (correctly rounded), so any implementation gives the same bits. libm 0.2.8's, without its "unstable"
// feature, works bit by bit and made an inverse four times slower than GeographicLib in JavaScript. On wasm32 the C
// symbol `sqrt` is asked for instead: LLVM knows it and emits the f64.sqrt instruction (2026-12-02: no import in the
// module, an inverse 0.73 µs against 4.2 µs). Should a toolchain ever leave it as a call, the module would gain an
// import `env.sqrt` and fail to instantiate with {} imports, so the failure would be loud, not a wrong answer.
#[cfg(target_arch = "wasm32")]
unsafe extern "C" {
    #[link_name = "sqrt"]
    fn c_sqrt(x: f64) -> f64;
}
#[cfg(target_arch = "wasm32")]
fn sqrt(x: f64) -> f64 {
    unsafe { c_sqrt(x) }
}
#[cfg(not(target_arch = "wasm32"))]
fn sqrt(x: f64) -> f64 {
    libm::sqrt(x)
}
fn fabs(x: f64) -> f64 {
    x.abs()
}

const PAGE: usize = 65_536;
static mut BASE: usize = 0;
static mut CAPACITY: usize = 0;
static mut SHAPE: [usize; 2] = [0; 2]; // vertices, rings
static mut LAST: [f64; 4] = [f64::NAN; 4]; // azi1, azi2, S12, lon2 of the last inverse or direct

#[cfg(test)]
pub static GEODESIC_TEST_LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());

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

// After BASE: f64[vertices*2] the [lon, lat] pairs, f64[rings] the areas, f64[rings] the perimeters,
// u32[rings+1] each ring's first vertex (the last entry the end of the last ring).
fn offsets() -> [usize; 4] {
    let [vertices, rings] = unsafe { SHAPE };
    let coords = 0;
    let areas = coords + vertices * 16;
    let perimeters = areas + rings * 8;
    let starts = perimeters + rings * 8;
    [coords, starts, areas, perimeters]
}

/// The distance in metres between (lat1, lon1) and (lat2, lon2), degrees, along the geodesic. The azimuths at each end
/// (degrees clockwise from north), the area between the geodesic and the equator (S12, m²) and lon2 reduced to
/// [-180, 180] follow from `geodesic_last`.
#[unsafe(no_mangle)]
pub extern "C" fn geodesic_inverse(lat1: f64, lon1: f64, lat2: f64, lon2: f64) -> f64 {
    let r = Geodesic::wgs84().inverse(lat1, lon1, lat2, lon2);
    unsafe { LAST = [r.azi1, r.azi2, r.area, r.lon2] };
    r.s12
}

/// The latitude reached going `s12` metres from (lat1, lon1) at azimuth `azi1` (degrees). The longitude (3), the
/// azimuth there (1) and S12 (2) follow from `geodesic_last`; azi1 reduced to [-180, 180] is (0).
#[unsafe(no_mangle)]
pub extern "C" fn geodesic_direct(lat1: f64, lon1: f64, azi1: f64, s12: f64) -> f64 {
    let geod = Geodesic::wgs84();
    let r = Line::new(&geod, lat1, lon1, azi1).position(s12);
    unsafe { LAST = [r.azi1, r.azi2, r.area, r.lon2] };
    r.lat2
}

/// From the last inverse or direct: azi1 (0), azi2 (1), S12 (2), lon2 (3); NaN otherwise.
#[unsafe(no_mangle)]
pub extern "C" fn geodesic_last(which: u32) -> f64 {
    let last = unsafe { LAST };
    if (which as usize) < 4 { last[which as usize] } else { f64::NAN }
}

/// Room for `vertices` [lon, lat] pairs in `rings` rings; 1, or 0 where memory could not be had.
#[unsafe(no_mangle)]
pub extern "C" fn geodesic_prepare(vertices: u32, rings: u32) -> u32 {
    if !crate::fits(16 * vertices as u128 + 20 * rings as u128 + 16) {
        return 0;
    }
    unsafe { SHAPE = [vertices as usize, rings as usize] };
    let end = offsets()[1] + (rings as usize + 1) * 4;
    if grow(end + 8) { 1 } else { 0 }
}

/// Where the [lon, lat] pairs (0), each ring's first vertex (1), the areas (2) or the perimeters (3) are.
#[unsafe(no_mangle)]
pub extern "C" fn geodesic_ptr(which: u32) -> usize {
    unsafe { BASE + offsets()[(which as usize).min(3)] }
}

/// Each ring's signed area (m², counter-clockwise positive) and perimeter (m). Returns 1, or 0 where the ring starts
/// do not rise or run past the vertices.
#[unsafe(no_mangle)]
pub extern "C" fn geodesic_ring_areas() -> u32 {
    let [vertices, rings] = unsafe { SHAPE };
    let [c, s, a, p] = offsets();
    let base = unsafe { BASE };
    let coords = unsafe { core::slice::from_raw_parts((base + c) as *const f64, vertices * 2) };
    let starts = unsafe { core::slice::from_raw_parts((base + s) as *const u32, rings + 1) };
    let areas = unsafe { core::slice::from_raw_parts_mut((base + a) as *mut f64, rings) };
    let perimeters = unsafe { core::slice::from_raw_parts_mut((base + p) as *mut f64, rings) };
    for r in 0..rings {
        if starts[r] > starts[r + 1] || starts[r + 1] as usize > vertices {
            return 0;
        }
    }
    let geod = Geodesic::wgs84();
    for r in 0..rings {
        let ring = &coords[starts[r] as usize * 2..starts[r + 1] as usize * 2];
        let (area, perimeter) = geod.ring(ring.chunks_exact(2).map(|v| (v[1], v[0])));
        areas[r] = area;
        perimeters[r] = perimeter;
    }
    1
}

/// Each ring's signed area (m², counter-clockwise positive) with its edges straight in longitude and latitude, as GeoJSON
/// draws them (gis-3, 2026-12-25): `earth::straight_ring_area`. Written where `geodesic_ring_areas` writes its areas;
/// the perimeters are left as they were. Returns 1, or 0 where the ring starts do not rise or run past the vertices.
#[unsafe(no_mangle)]
pub extern "C" fn straight_ring_areas() -> u32 {
    let [vertices, rings] = unsafe { SHAPE };
    let [c, s, a, _] = offsets();
    let base = unsafe { BASE };
    let coords = unsafe { core::slice::from_raw_parts((base + c) as *const f64, vertices * 2) };
    let starts = unsafe { core::slice::from_raw_parts((base + s) as *const u32, rings + 1) };
    let areas = unsafe { core::slice::from_raw_parts_mut((base + a) as *mut f64, rings) };
    for r in 0..rings {
        if starts[r] > starts[r + 1] || starts[r + 1] as usize > vertices {
            return 0;
        }
    }
    for r in 0..rings {
        areas[r] = crate::earth::straight_ring_area(&coords[starts[r] as usize * 2..starts[r + 1] as usize * 2]);
    }
    1
}

// ---- Math.js ----

const DEGREE: f64 = PI / 180.0;
const EPSILON: f64 = f64::EPSILON; // 0.5^(53 - 1)
const ORDER: usize = 6;
const MAXIT1: u32 = 20;
const MAXIT2: u32 = MAXIT1 + 53 + 10;
const TOL0: f64 = EPSILON;
const TOL1: f64 = 200.0 * TOL0;
const TOLB: f64 = TOL0;

fn sq(x: f64) -> f64 {
    x * x
}

/// GeographicLib's own hypot, not the library one: sqrt(x² + y²).
fn hypot(x: f64, y: f64) -> f64 {
    sqrt(x * x + y * y)
}

/// JavaScript's copysign as Math.js writes it: a NaN sign counts as positive.
fn copysign(x: f64, y: f64) -> f64 {
    if y < 0.0 || (y == 0.0 && y.is_sign_negative()) { -fabs(x) } else { fabs(x) }
}

/// JavaScript's Math.max of two: NaN if either is, +0 over -0.
fn jmax(a: f64, b: f64) -> f64 {
    if a.is_nan() || b.is_nan() {
        f64::NAN
    } else if a > b {
        a
    } else if b > a {
        b
    } else if a.is_sign_positive() {
        a
    } else {
        b
    }
}

/// JavaScript's Math.min of two: NaN if either is, -0 over +0.
fn jmin(a: f64, b: f64) -> f64 {
    if a.is_nan() || b.is_nan() {
        f64::NAN
    } else if a < b {
        a
    } else if b < a {
        b
    } else if a.is_sign_negative() {
        a
    } else {
        b
    }
}

/// JavaScript's Math.round: halves go up.
fn js_round(x: f64) -> f64 {
    let r = floor(x);
    if x - r >= 0.5 { r + 1.0 } else { r }
}

/// JavaScript's `q & 3` on a whole number held as f64 (NaN gives 0).
fn quadrant(q: f64) -> i32 {
    if q.is_nan() { 0 } else { (q as i64 as i32) & 3 }
}

/// u + v as round(u + v) and the error, exactly.
fn sum(u: f64, v: f64) -> (f64, f64) {
    let s = u + v;
    let mut up = s - v;
    let mut vpp = s - up;
    up -= u;
    vpp -= v;
    let t = if s != 0.0 && !s.is_nan() { 0.0 - (up + vpp) } else { s };
    (s, t)
}

fn polyval(n: usize, p: &[f64], s: usize, x: f64) -> f64 {
    let mut s = s;
    let mut y = p[s];
    s += 1;
    for _ in 0..n {
        y = y * x + p[s];
        s += 1;
    }
    y
}

fn ang_round(x: f64) -> f64 {
    let z = 1.0 / 16.0;
    let mut y = fabs(x);
    y = if y < z { z - (z - y) } else { y };
    copysign(y, x)
}

fn remainder(x: f64, y: f64) -> f64 {
    let x = fmod(x, y);
    if x < -y / 2.0 {
        x + y
    } else if x < y / 2.0 {
        x
    } else {
        x - y
    }
}

fn ang_normalize(x: f64) -> f64 {
    let y = remainder(x, 360.0);
    if fabs(y) == 180.0 { copysign(180.0, x) } else { y }
}

fn lat_fix(x: f64) -> f64 {
    if fabs(x) > 90.0 { f64::NAN } else { x }
}

/// y - x reduced to [-180, 180], exactly, as d + e.
fn ang_diff(x: f64, y: f64) -> (f64, f64) {
    let (s, t) = sum(remainder(-x, 360.0), remainder(y, 360.0));
    let (mut d, e) = sum(remainder(s, 360.0), t);
    if d == 0.0 || fabs(d) == 180.0 {
        d = copysign(d, if e == 0.0 { y - x } else { -e });
    }
    (d, e)
}

fn sincos_quadrant(d: f64, q: f64, sign_of: f64) -> (f64, f64) {
    let r = d * DEGREE;
    let (mut s, mut c) = (sin(r), cos(r));
    if fabs(d) == 45.0 {
        c = sqrt(0.5);
        s = copysign(c, r);
    } else if fabs(d) == 30.0 {
        c = sqrt(0.75);
        s = copysign(0.5, r);
    }
    let (mut sinx, mut cosx) = match quadrant(q) {
        0 => (s, c),
        1 => (c, -s),
        2 => (-s, -c),
        _ => (-c, s),
    };
    cosx += 0.0;
    if sinx == 0.0 {
        sinx = copysign(sinx, sign_of);
    }
    (sinx, cosx)
}

/// sin and cos of x degrees, reduced exactly to [-45, 45] first.
fn sincosd(x: f64) -> (f64, f64) {
    let mut d = fmod(x, 360.0);
    let q = js_round(d / 90.0);
    d -= 90.0 * q;
    sincos_quadrant(d, q, x)
}

/// sin and cos of x + t degrees, t a small correction.
fn sincosde(x: f64, t: f64) -> (f64, f64) {
    let d = fmod(x, 360.0);
    let q = js_round(d / 90.0);
    let d = ang_round((d - 90.0 * q) + t);
    sincos_quadrant(d, q, x + t)
}

fn atan2d(y: f64, x: f64) -> f64 {
    let (mut y, mut x) = (y, x);
    let mut q = 0;
    if fabs(y) > fabs(x) {
        core::mem::swap(&mut x, &mut y);
        q = 2;
    }
    if copysign(1.0, x) < 0.0 {
        x = -x;
        q += 1;
    }
    let ang = atan2(y, x) / DEGREE;
    match q {
        1 => copysign(180.0, y) - ang,
        2 => 90.0 - ang,
        3 => -90.0 + ang,
        _ => ang,
    }
}

/// Accumulator: a sum held to twice the precision.
#[derive(Clone, Copy)]
struct Accumulator {
    s: f64,
    t: f64,
}

impl Accumulator {
    fn new() -> Self {
        Accumulator { s: 0.0, t: 0.0 }
    }
    fn add(&mut self, y: f64) {
        let (us, ut) = sum(y, self.t);
        let (vs, vt) = sum(us, self.s);
        self.s = vs;
        self.t = vt;
        if self.s == 0.0 {
            self.s = ut;
        } else {
            self.t += ut;
        }
    }
    /// The sum plus y, the accumulator unchanged; y of 0 or NaN is ignored, as `!y` is in JavaScript.
    fn sum(&self, y: f64) -> f64 {
        if y == 0.0 || y.is_nan() {
            self.s
        } else {
            let mut b = *self;
            b.add(y);
            b.s
        }
    }
    fn negate(&mut self) {
        self.s *= -1.0;
        self.t *= -1.0;
    }
    fn remainder(&mut self, y: f64) {
        self.s = remainder(self.s, y);
        self.add(0.0);
    }
}

// ---- Geodesic.js ----

/// Clenshaw summation: sinp ? sum(c[i] sin(2 i x), i = 1..n) : sum(c[i] cos((2 i + 1) x), i = 0..n-1).
fn sin_cos_series(sinp: bool, sinx: f64, cosx: f64, c: &[f64]) -> f64 {
    let mut k = c.len();
    let mut n = k - if sinp { 1 } else { 0 };
    let ar = 2.0 * (cosx - sinx) * (cosx + sinx);
    let mut y0 = if n & 1 == 1 {
        k -= 1;
        c[k]
    } else {
        0.0
    };
    let mut y1 = 0.0;
    n /= 2;
    while n > 0 {
        n -= 1;
        k -= 1;
        y1 = ar * y0 - y1 + c[k];
        k -= 1;
        y0 = ar * y1 - y0 + c[k];
    }
    if sinp { 2.0 * sinx * cosx * y0 } else { cosx * (y0 - y1) }
}

/// The positive root k of k⁴ + 2k³ - (x² + y² - 1)k² - 2y²k - y² = 0.
fn astroid(x: f64, y: f64) -> f64 {
    let p = sq(x);
    let q = sq(y);
    let r = (p + q - 1.0) / 6.0;
    if !(q == 0.0 && r <= 0.0) {
        let s = p * q / 4.0;
        let r2 = sq(r);
        let r3 = r * r2;
        let disc = s * (s + 2.0 * r3);
        let mut u = r;
        if disc >= 0.0 {
            let mut t3 = s + r3;
            t3 += if t3 < 0.0 { -sqrt(disc) } else { sqrt(disc) };
            let t = cbrt(t3);
            u += t + if t != 0.0 { r2 / t } else { 0.0 };
        } else {
            let ang = atan2(sqrt(-disc), -(s + r3));
            u += 2.0 * r * cos(ang / 3.0);
        }
        let v = sqrt(sq(u) + q);
        let uv = if u < 0.0 { q / (v - u) } else { u + v };
        let w = (uv - q) / (2.0 * v);
        uv / (sqrt(uv + sq(w)) + w)
    } else {
        0.0
    }
}

const A1M1F_COEFF: [f64; 5] = [1.0, 4.0, 64.0, 0.0, 256.0];
fn a1m1f(eps: f64) -> f64 {
    let p = ORDER / 2;
    let t = polyval(p, &A1M1F_COEFF, 0, sq(eps)) / A1M1F_COEFF[p + 1];
    (t + eps) / (1.0 - eps)
}

#[rustfmt::skip]
const C1F_COEFF: [f64; 18] = [
    -1.0, 6.0, -16.0, 32.0,
    -9.0, 64.0, -128.0, 2048.0,
    9.0, -16.0, 768.0,
    3.0, -5.0, 512.0,
    -7.0, 1280.0,
    -7.0, 2048.0,
];
#[rustfmt::skip]
const C1PF_COEFF: [f64; 18] = [
    205.0, -432.0, 768.0, 1536.0,
    4005.0, -4736.0, 3840.0, 12288.0,
    -225.0, 116.0, 384.0,
    -7173.0, 2695.0, 7680.0,
    3467.0, 7680.0,
    38081.0, 61440.0,
];
#[rustfmt::skip]
const C2F_COEFF: [f64; 18] = [
    1.0, 2.0, 16.0, 32.0,
    35.0, 64.0, 384.0, 2048.0,
    15.0, 80.0, 768.0,
    7.0, 35.0, 512.0,
    63.0, 1280.0,
    77.0, 2048.0,
];

/// C1f, C1pf and C2f share one shape: c[l] for l = 1..6 from a polynomial in eps².
fn fourier_coeffs(coeff: &[f64], eps: f64, c: &mut [f64; ORDER + 1]) {
    let eps2 = sq(eps);
    let mut d = eps;
    let mut o = 0;
    for l in 1..=ORDER {
        let p = (ORDER - l) / 2;
        c[l] = d * polyval(p, coeff, o, eps2) / coeff[o + p + 1];
        o += p + 2;
        d *= eps;
    }
}

const A2M1F_COEFF: [f64; 5] = [-11.0, -28.0, -192.0, 0.0, 256.0];
fn a2m1f(eps: f64) -> f64 {
    let p = ORDER / 2;
    let t = polyval(p, &A2M1F_COEFF, 0, sq(eps)) / A2M1F_COEFF[p + 1];
    (t - eps) / (1.0 + eps)
}

#[rustfmt::skip]
const A3_COEFF: [f64; 18] = [
    -3.0, 128.0,
    -2.0, -3.0, 64.0,
    -1.0, -3.0, -1.0, 16.0,
    3.0, -1.0, -2.0, 8.0,
    1.0, -1.0, 2.0,
    1.0, 1.0,
];
#[rustfmt::skip]
const C3_COEFF: [f64; 45] = [
    3.0, 128.0,
    2.0, 5.0, 128.0,
    -1.0, 3.0, 3.0, 64.0,
    -1.0, 0.0, 1.0, 8.0,
    -1.0, 1.0, 4.0,
    5.0, 256.0,
    1.0, 3.0, 128.0,
    -3.0, -2.0, 3.0, 64.0,
    1.0, -3.0, 2.0, 32.0,
    7.0, 512.0,
    -10.0, 9.0, 384.0,
    5.0, -9.0, 5.0, 192.0,
    7.0, 512.0,
    -14.0, 7.0, 512.0,
    21.0, 2560.0,
];
#[rustfmt::skip]
const C4_COEFF: [f64; 77] = [
    97.0, 15015.0,
    1088.0, 156.0, 45045.0,
    -224.0, -4784.0, 1573.0, 45045.0,
    -10656.0, 14144.0, -4576.0, -858.0, 45045.0,
    64.0, 624.0, -4576.0, 6864.0, -3003.0, 15015.0,
    100.0, 208.0, 572.0, 3432.0, -12012.0, 30030.0, 45045.0,
    1.0, 9009.0,
    -2944.0, 468.0, 135135.0,
    5792.0, 1040.0, -1287.0, 135135.0,
    5952.0, -11648.0, 9152.0, -2574.0, 135135.0,
    -64.0, -624.0, 4576.0, -6864.0, 3003.0, 135135.0,
    8.0, 10725.0,
    1856.0, -936.0, 225225.0,
    -8448.0, 4992.0, -1144.0, 225225.0,
    -1440.0, 4160.0, -4576.0, 1716.0, 225225.0,
    -136.0, 63063.0,
    1024.0, -208.0, 105105.0,
    3584.0, -3328.0, 1144.0, 315315.0,
    -128.0, 135135.0,
    -2560.0, 832.0, 405405.0,
    128.0, 99099.0,
];

struct Geodesic {
    a: f64,
    f: f64,
    f1: f64,
    e2: f64,
    ep2: f64,
    n: f64,
    b: f64,
    c2: f64,
    etol2: f64,
    tiny: f64,
    tol2: f64,
    xthresh: f64,
    a3x: [f64; ORDER],
    c3x: [f64; 15],
    c4x: [f64; 21],
}

struct Inverse {
    s12: f64,
    azi1: f64,
    azi2: f64,
    area: f64,
    lon2: f64,
}

struct Start {
    sig12: f64,
    salp1: f64,
    calp1: f64,
    salp2: f64,
    calp2: f64,
    dnm: f64,
}

struct Lambda {
    lam12: f64,
    salp2: f64,
    calp2: f64,
    sig12: f64,
    ssig1: f64,
    csig1: f64,
    ssig2: f64,
    csig2: f64,
    eps: f64,
    domg12: f64,
    dlam12: f64,
}

impl Geodesic {
    fn wgs84() -> Self {
        let a = 6378137.0;
        let f = 1.0 / 298.257223563;
        let f1 = 1.0 - f;
        let e2 = f * (2.0 - f);
        let ep2 = e2 / sq(f1);
        let n = f / (2.0 - f);
        let b = a * f1;
        let c2 = (sq(a) + sq(b) * (atanh(sqrt(e2)) / sqrt(fabs(e2)))) / 2.0;
        let tol2 = sqrt(TOL0);
        let etol2 = 0.1 * tol2 / sqrt(jmax(0.001, fabs(f)) * jmin(1.0, 1.0 - f / 2.0) / 2.0);
        // Number.MIN_VALUE / Number.EPSILON, the least normal number.
        let tiny = sqrt(f64::from_bits(1) / f64::EPSILON);
        let mut g = Geodesic {
            a,
            f,
            f1,
            e2,
            ep2,
            n,
            b,
            c2,
            etol2,
            tiny,
            tol2,
            xthresh: 1000.0 * tol2,
            a3x: [0.0; ORDER],
            c3x: [0.0; 15],
            c4x: [0.0; 21],
        };
        let (mut o, mut k) = (0, 0);
        for j in (0..ORDER).rev() {
            let p = (ORDER - j - 1).min(j);
            g.a3x[k] = polyval(p, &A3_COEFF, o, n) / A3_COEFF[o + p + 1];
            k += 1;
            o += p + 2;
        }
        let (mut o, mut k) = (0, 0);
        for l in 1..ORDER {
            for j in (l..ORDER).rev() {
                let p = (ORDER - j - 1).min(j);
                g.c3x[k] = polyval(p, &C3_COEFF, o, n) / C3_COEFF[o + p + 1];
                k += 1;
                o += p + 2;
            }
        }
        let (mut o, mut k) = (0, 0);
        for l in 0..ORDER {
            for j in (l..ORDER).rev() {
                let p = ORDER - j - 1;
                g.c4x[k] = polyval(p, &C4_COEFF, o, n) / C4_COEFF[o + p + 1];
                k += 1;
                o += p + 2;
            }
        }
        g
    }

    fn a3f(&self, eps: f64) -> f64 {
        polyval(ORDER - 1, &self.a3x, 0, eps)
    }

    /// c[1] to c[5].
    fn c3f(&self, eps: f64, c: &mut [f64; ORDER]) {
        let mut mult = 1.0;
        let mut o = 0;
        for l in 1..ORDER {
            let p = ORDER - l - 1;
            mult *= eps;
            c[l] = mult * polyval(p, &self.c3x, o, eps);
            o += p + 1;
        }
    }

    /// c[0] to c[5].
    fn c4f(&self, eps: f64, c: &mut [f64; ORDER]) {
        let mut mult = 1.0;
        let mut o = 0;
        for l in 0..ORDER {
            let p = ORDER - l - 1;
            c[l] = mult * polyval(p, &self.c4x, o, eps);
            o += p + 1;
            mult *= eps;
        }
    }

    /// (s12b, m12b, m0): distance / b where `distance`, reduced length / b and its secular coefficient where
    /// `reduced`; NaN where not asked.
    #[allow(clippy::too_many_arguments)]
    fn lengths(
        &self,
        eps: f64,
        sig12: f64,
        ssig1: f64,
        csig1: f64,
        dn1: f64,
        ssig2: f64,
        csig2: f64,
        dn2: f64,
        distance: bool,
        reduced: bool,
        c1a: &mut [f64; ORDER + 1],
        c2a: &mut [f64; ORDER + 1],
    ) -> (f64, f64, f64) {
        let (mut m0x, mut j12, mut a1, mut a2) = (0.0, 0.0, 0.0, 0.0);
        let (mut s12b, mut m12b, mut m0) = (f64::NAN, f64::NAN, f64::NAN);
        if distance || reduced {
            a1 = a1m1f(eps);
            fourier_coeffs(&C1F_COEFF, eps, c1a);
            if reduced {
                a2 = a2m1f(eps);
                fourier_coeffs(&C2F_COEFF, eps, c2a);
                m0x = a1 - a2;
                a2 += 1.0;
            }
            a1 += 1.0;
        }
        if distance {
            let b1 = sin_cos_series(true, ssig2, csig2, c1a) - sin_cos_series(true, ssig1, csig1, c1a);
            s12b = a1 * (sig12 + b1);
            if reduced {
                let b2 = sin_cos_series(true, ssig2, csig2, c2a) - sin_cos_series(true, ssig1, csig1, c2a);
                j12 = m0x * sig12 + (a1 * b1 - a2 * b2);
            }
        } else if reduced {
            for l in 1..=ORDER {
                c2a[l] = a1 * c1a[l] - a2 * c2a[l];
            }
            j12 = m0x * sig12 + (sin_cos_series(true, ssig2, csig2, c2a) - sin_cos_series(true, ssig1, csig1, c2a));
        }
        if reduced {
            m0 = m0x;
            m12b = dn2 * (csig1 * ssig2) - dn1 * (ssig1 * csig2) - csig1 * csig2 * j12;
        }
        (s12b, m12b, m0)
    }

    /// A starting point for Newton's method (sig12 = -1), or the answer for a really short line (sig12 >= 0).
    #[allow(clippy::too_many_arguments)]
    fn inverse_start(
        &self,
        sbet1: f64,
        cbet1: f64,
        sbet2: f64,
        cbet2: f64,
        lam12: f64,
        slam12: f64,
        clam12: f64,
    ) -> Start {
        let mut v = Start { sig12: -1.0, salp1: 0.0, calp1: 0.0, salp2: f64::NAN, calp2: f64::NAN, dnm: f64::NAN };
        let sbet12 = sbet2 * cbet1 - cbet2 * sbet1;
        let cbet12 = cbet2 * cbet1 + sbet2 * sbet1;
        let mut sbet12a = sbet2 * cbet1;
        sbet12a += cbet2 * sbet1;
        let shortline = cbet12 >= 0.0 && sbet12 < 0.5 && cbet2 * lam12 < 0.5;
        let (mut somg12, mut comg12);
        if shortline {
            let mut sbetm2 = sq(sbet1 + sbet2);
            sbetm2 /= sbetm2 + sq(cbet1 + cbet2);
            v.dnm = sqrt(1.0 + self.ep2 * sbetm2);
            let omg12 = lam12 / (self.f1 * v.dnm);
            somg12 = sin(omg12);
            comg12 = cos(omg12);
        } else {
            somg12 = slam12;
            comg12 = clam12;
        }
        v.salp1 = cbet2 * somg12;
        v.calp1 = if comg12 >= 0.0 {
            sbet12 + cbet2 * sbet1 * sq(somg12) / (1.0 + comg12)
        } else {
            sbet12a - cbet2 * sbet1 * sq(somg12) / (1.0 - comg12)
        };
        let ssig12 = hypot(v.salp1, v.calp1);
        let csig12 = sbet1 * sbet2 + cbet1 * cbet2 * comg12;
        if shortline && ssig12 < self.etol2 {
            v.salp2 = cbet1 * somg12;
            v.calp2 = sbet12 - cbet1 * sbet2 * if comg12 >= 0.0 { sq(somg12) / (1.0 + comg12) } else { 1.0 - comg12 };
            let t = hypot(v.salp2, v.calp2);
            v.salp2 /= t;
            v.calp2 /= t;
            v.sig12 = atan2(ssig12, csig12);
        } else if fabs(self.n) > 0.1 || csig12 >= 0.0 || ssig12 >= 6.0 * fabs(self.n) * PI * sq(cbet1) {
            // the zeroth-order spherical approximation will do
        } else {
            // f >= 0 throughout: x is the longitude, y the latitude, scaled about the antipode.
            let lam12x = atan2(-slam12, -clam12);
            let k2 = sq(sbet1) * self.ep2;
            let eps = k2 / (2.0 * (1.0 + sqrt(1.0 + k2)) + k2);
            let lamscale = self.f * cbet1 * self.a3f(eps) * PI;
            let betscale = lamscale * cbet1;
            let x = lam12x / lamscale;
            let y = sbet12a / betscale;
            if y > -TOL1 && x > -1.0 - self.xthresh {
                v.salp1 = jmin(1.0, -x);
                v.calp1 = -sqrt(1.0 - sq(v.salp1));
            } else {
                let k = astroid(x, y);
                let omg12a = lamscale * (-x * k / (1.0 + k));
                somg12 = sin(omg12a);
                comg12 = -cos(omg12a);
                v.salp1 = cbet2 * somg12;
                v.calp1 = sbet12a - cbet2 * sbet1 * sq(somg12) / (1.0 - comg12);
            }
        }
        if !(v.salp1 <= 0.0) {
            let t = hypot(v.salp1, v.calp1);
            v.salp1 /= t;
            v.calp1 /= t;
        } else {
            v.salp1 = 1.0;
            v.calp1 = 0.0;
        }
        v
    }

    #[allow(clippy::too_many_arguments)]
    fn lambda12(
        &self,
        sbet1: f64,
        cbet1: f64,
        dn1: f64,
        sbet2: f64,
        cbet2: f64,
        dn2: f64,
        salp1: f64,
        calp1: f64,
        slam120: f64,
        clam120: f64,
        diffp: bool,
        c1a: &mut [f64; ORDER + 1],
        c2a: &mut [f64; ORDER + 1],
        c3a: &mut [f64; ORDER],
    ) -> Lambda {
        let mut calp1 = calp1;
        if sbet1 == 0.0 && calp1 == 0.0 {
            calp1 = -self.tiny;
        }
        let salp0 = salp1 * cbet1;
        let calp0 = hypot(calp1, salp1 * sbet1);
        let mut ssig1 = sbet1;
        let somg1 = salp0 * sbet1;
        let comg1 = calp1 * cbet1;
        let mut csig1 = comg1;
        let t = hypot(ssig1, csig1);
        ssig1 /= t;
        csig1 /= t;
        let salp2 = if cbet2 != cbet1 { salp0 / cbet2 } else { salp1 };
        let calp2 = if cbet2 != cbet1 || fabs(sbet2) != -sbet1 {
            sqrt(
                sq(calp1 * cbet1)
                    + if cbet1 < -sbet1 { (cbet2 - cbet1) * (cbet1 + cbet2) } else { (sbet1 - sbet2) * (sbet1 + sbet2) },
            ) / cbet2
        } else {
            fabs(calp1)
        };
        let mut ssig2 = sbet2;
        let somg2 = salp0 * sbet2;
        let comg2 = calp2 * cbet2;
        let mut csig2 = comg2;
        let t = hypot(ssig2, csig2);
        ssig2 /= t;
        csig2 /= t;
        let sig12 = atan2(jmax(0.0, csig1 * ssig2 - ssig1 * csig2), csig1 * csig2 + ssig1 * ssig2);
        let somg12 = jmax(0.0, comg1 * somg2 - somg1 * comg2);
        let comg12 = comg1 * comg2 + somg1 * somg2;
        let eta = atan2(somg12 * clam120 - comg12 * slam120, comg12 * clam120 + somg12 * slam120);
        let k2 = sq(calp0) * self.ep2;
        let eps = k2 / (2.0 * (1.0 + sqrt(1.0 + k2)) + k2);
        self.c3f(eps, c3a);
        let b312 = sin_cos_series(true, ssig2, csig2, c3a) - sin_cos_series(true, ssig1, csig1, c3a);
        let domg12 = -self.f * self.a3f(eps) * salp0 * (sig12 + b312);
        let lam12 = eta + domg12;
        let mut dlam12 = f64::NAN;
        if diffp {
            if calp2 == 0.0 {
                dlam12 = -2.0 * self.f1 * dn1 / sbet1;
            } else {
                let (_, m12b, _) =
                    self.lengths(eps, sig12, ssig1, csig1, dn1, ssig2, csig2, dn2, false, true, c1a, c2a);
                dlam12 = m12b;
                dlam12 *= self.f1 / (calp2 * cbet2);
            }
        }
        Lambda { lam12, salp2, calp2, sig12, ssig1, csig1, ssig2, csig2, eps, domg12, dlam12 }
    }

    /// Geodesic.Inverse with outmask STANDARD | AREA.
    #[allow(clippy::approx_constant)] // -0.7071 is GeographicLib's threshold, kept as written
    fn inverse(&self, lat1: f64, lon1: f64, lat2: f64, lon2: f64) -> Inverse {
        let mut lat1 = ang_round(lat_fix(lat1));
        let mut lat2 = ang_round(lat_fix(lat2));
        let (mut lon12, mut lon12s) = ang_diff(lon1, lon2);
        let lon2_out = ang_normalize(lon2);
        let mut lonsign = copysign(1.0, lon12);
        lon12 *= lonsign;
        lon12s *= lonsign;
        let lam12 = lon12 * DEGREE;
        let (slam12, clam12) = sincosde(lon12, lon12s);
        lon12s = (180.0 - lon12) - lon12s;
        let swapp = if fabs(lat1) < fabs(lat2) || lat2.is_nan() { -1.0 } else { 1.0 };
        if swapp < 0.0 {
            lonsign *= -1.0;
            core::mem::swap(&mut lat1, &mut lat2);
        }
        let latsign = copysign(1.0, -lat1);
        lat1 *= latsign;
        lat2 *= latsign;

        let (s, c) = sincosd(lat1);
        let (mut sbet1, mut cbet1) = (self.f1 * s, c);
        let t = hypot(sbet1, cbet1);
        sbet1 /= t;
        cbet1 /= t;
        cbet1 = jmax(self.tiny, cbet1);
        let (s, c) = sincosd(lat2);
        let (mut sbet2, mut cbet2) = (self.f1 * s, c);
        let t = hypot(sbet2, cbet2);
        sbet2 /= t;
        cbet2 /= t;
        cbet2 = jmax(self.tiny, cbet2);
        if cbet1 < -sbet1 {
            if cbet2 == cbet1 {
                sbet2 = copysign(sbet1, sbet2);
            }
        } else if fabs(sbet2) == -sbet1 {
            cbet2 = cbet1;
        }
        let dn1 = sqrt(1.0 + self.ep2 * sq(sbet1));
        let dn2 = sqrt(1.0 + self.ep2 * sq(sbet2));

        let mut c1a = [0.0; ORDER + 1];
        let mut c2a = [0.0; ORDER + 1];
        let mut c3a = [0.0; ORDER];
        let (mut salp1, mut calp1, mut salp2, mut calp2) = (f64::NAN, f64::NAN, f64::NAN, f64::NAN);
        let mut s12x = f64::NAN;
        let mut omg12 = f64::NAN;

        let mut meridian = lat1 == -90.0 || slam12 == 0.0;
        if meridian {
            calp1 = clam12;
            salp1 = slam12;
            calp2 = 1.0;
            salp2 = 0.0;
            let (ssig1, csig1) = (sbet1, calp1 * cbet1);
            let (ssig2, csig2) = (sbet2, calp2 * cbet2);
            let sig12 = atan2(jmax(0.0, csig1 * ssig2 - ssig1 * csig2), csig1 * csig2 + ssig1 * ssig2);
            let (s12b, m12b, _) =
                self.lengths(self.n, sig12, ssig1, csig1, dn1, ssig2, csig2, dn2, true, true, &mut c1a, &mut c2a);
            s12x = s12b;
            let m12x = m12b;
            if sig12 < self.tol2 || m12x >= 0.0 {
                // (a12, here sig12, is set to 0 too in GeographicLib; it is not returned)
                if sig12 < 3.0 * self.tiny || (sig12 < TOL0 && (s12x < 0.0 || m12x < 0.0)) {
                    s12x = 0.0;
                }
                s12x *= self.b;
            } else {
                meridian = false;
            }
        }

        let mut somg12 = 2.0;
        let mut comg12 = f64::NAN;
        if !meridian && sbet1 == 0.0 && (self.f <= 0.0 || lon12s >= self.f * 180.0) {
            // along the equator
            calp1 = 0.0;
            calp2 = 0.0;
            salp1 = 1.0;
            salp2 = 1.0;
            s12x = self.a * lam12;
            omg12 = lam12 / self.f1;
        } else if !meridian {
            let st = self.inverse_start(sbet1, cbet1, sbet2, cbet2, lam12, slam12, clam12);
            let mut sig12 = st.sig12;
            salp1 = st.salp1;
            calp1 = st.calp1;
            if sig12 >= 0.0 {
                salp2 = st.salp2;
                calp2 = st.calp2;
                let dnm = st.dnm;
                s12x = sig12 * self.b * dnm;
                omg12 = lam12 / (self.f1 * dnm);
            } else {
                // Newton's method on lambda12(alp1) - lam12 = 0, the root kept bracketed.
                let mut numit = 0u32;
                let (mut salp1a, mut calp1a, mut salp1b, mut calp1b) = (self.tiny, 1.0, self.tiny, -1.0);
                let (mut tripn, mut tripb) = (false, false);
                let (mut ssig1, mut csig1, mut ssig2, mut csig2, mut eps, mut domg12);
                loop {
                    let l = self.lambda12(
                        sbet1,
                        cbet1,
                        dn1,
                        sbet2,
                        cbet2,
                        dn2,
                        salp1,
                        calp1,
                        slam12,
                        clam12,
                        numit < MAXIT1,
                        &mut c1a,
                        &mut c2a,
                        &mut c3a,
                    );
                    let v = l.lam12;
                    salp2 = l.salp2;
                    calp2 = l.calp2;
                    sig12 = l.sig12;
                    ssig1 = l.ssig1;
                    csig1 = l.csig1;
                    ssig2 = l.ssig2;
                    csig2 = l.csig2;
                    eps = l.eps;
                    domg12 = l.domg12;
                    let dv = l.dlam12;
                    if tripb || !(fabs(v) >= (if tripn { 8.0 } else { 1.0 }) * TOL0) || numit == MAXIT2 {
                        break;
                    }
                    if v > 0.0 && (numit < MAXIT1 || calp1 / salp1 > calp1b / salp1b) {
                        salp1b = salp1;
                        calp1b = calp1;
                    } else if v < 0.0 && (numit < MAXIT1 || calp1 / salp1 < calp1a / salp1a) {
                        salp1a = salp1;
                        calp1a = calp1;
                    }
                    if numit < MAXIT1 && dv > 0.0 {
                        let dalp1 = -v / dv;
                        if fabs(dalp1) < PI {
                            let sdalp1 = sin(dalp1);
                            let cdalp1 = cos(dalp1);
                            let nsalp1 = salp1 * cdalp1 + calp1 * sdalp1;
                            if nsalp1 > 0.0 {
                                calp1 = calp1 * cdalp1 - salp1 * sdalp1;
                                salp1 = nsalp1;
                                let t = hypot(salp1, calp1);
                                salp1 /= t;
                                calp1 /= t;
                                tripn = fabs(v) <= 16.0 * TOL0;
                                numit += 1;
                                continue;
                            }
                        }
                    }
                    salp1 = (salp1a + salp1b) / 2.0;
                    calp1 = (calp1a + calp1b) / 2.0;
                    let t = hypot(salp1, calp1);
                    salp1 /= t;
                    calp1 /= t;
                    tripn = false;
                    tripb = fabs(salp1a - salp1) + (calp1a - calp1) < TOLB
                        || fabs(salp1 - salp1b) + (calp1 - calp1b) < TOLB;
                    numit += 1;
                }
                let (s12b, _, _) =
                    self.lengths(eps, sig12, ssig1, csig1, dn1, ssig2, csig2, dn2, true, false, &mut c1a, &mut c2a);
                s12x = s12b * self.b;
                let sdomg12 = sin(domg12);
                let cdomg12 = cos(domg12);
                somg12 = slam12 * cdomg12 - clam12 * sdomg12;
                comg12 = clam12 * cdomg12 + slam12 * sdomg12;
            }
        }
        let s12 = 0.0 + s12x;

        // the area between the geodesic and the equator
        let salp0 = salp1 * cbet1;
        let calp0 = hypot(calp1, salp1 * sbet1);
        let mut area;
        if calp0 != 0.0 && salp0 != 0.0 {
            let (mut ssig1, mut csig1) = (sbet1, calp1 * cbet1);
            let (mut ssig2, mut csig2) = (sbet2, calp2 * cbet2);
            let k2 = sq(calp0) * self.ep2;
            let eps = k2 / (2.0 * (1.0 + sqrt(1.0 + k2)) + k2);
            let a4 = sq(self.a) * calp0 * salp0 * self.e2;
            let t = hypot(ssig1, csig1);
            ssig1 /= t;
            csig1 /= t;
            let t = hypot(ssig2, csig2);
            ssig2 /= t;
            csig2 /= t;
            let mut c4a = [0.0; ORDER];
            self.c4f(eps, &mut c4a);
            let b41 = sin_cos_series(false, ssig1, csig1, &c4a);
            let b42 = sin_cos_series(false, ssig2, csig2, &c4a);
            area = a4 * (b42 - b41);
        } else {
            area = 0.0;
        }
        if !meridian && somg12 == 2.0 {
            somg12 = sin(omg12);
            comg12 = cos(omg12);
        }
        let alp12;
        if !meridian && comg12 > -0.7071 && sbet2 - sbet1 < 1.75 {
            let domg12 = 1.0 + comg12;
            let dbet1 = 1.0 + cbet1;
            let dbet2 = 1.0 + cbet2;
            alp12 = 2.0 * atan2(somg12 * (sbet1 * dbet2 + sbet2 * dbet1), domg12 * (sbet1 * sbet2 + dbet1 * dbet2));
        } else {
            let mut salp12 = salp2 * calp1 - calp2 * salp1;
            let mut calp12 = calp2 * calp1 + salp2 * salp1;
            if salp12 == 0.0 && calp12 < 0.0 {
                salp12 = self.tiny * calp1;
                calp12 = -1.0;
            }
            alp12 = atan2(salp12, calp12);
        }
        area += self.c2 * alp12;
        area *= swapp * lonsign * latsign;
        area += 0.0;

        if swapp < 0.0 {
            core::mem::swap(&mut salp1, &mut salp2);
            core::mem::swap(&mut calp1, &mut calp2);
        }
        salp1 *= swapp * lonsign;
        calp1 *= swapp * latsign;
        salp2 *= swapp * lonsign;
        calp2 *= swapp * latsign;
        Inverse { s12, azi1: atan2d(salp1, calp1), azi2: atan2d(salp2, calp2), area, lon2: lon2_out }
    }

    /// PolygonArea (polygon, not polyline) fed these (lat, lon) vertices, then Compute(reverse false, sign true):
    /// (area, perimeter).
    fn ring(&self, vertices: impl Iterator<Item = (f64, f64)>) -> (f64, f64) {
        let area0 = 4.0 * PI * self.c2;
        let mut num = 0usize;
        let mut crossings = 0i32;
        let mut areasum = Accumulator::new();
        let mut perimetersum = Accumulator::new();
        let (mut lat0, mut lon0, mut lat, mut lon) = (f64::NAN, f64::NAN, f64::NAN, f64::NAN);
        for (la, lo) in vertices {
            if num == 0 {
                lat0 = la;
                lat = la;
                lon0 = lo;
                lon = lo;
            } else {
                let t = self.inverse(lat, lon, la, lo);
                perimetersum.add(t.s12);
                areasum.add(t.area);
                crossings += transit(lon, lo);
                lat = la;
                lon = lo;
            }
            num += 1;
        }
        if num < 2 {
            return (0.0, 0.0);
        }
        let t = self.inverse(lat, lon, lat0, lon0);
        let perimeter = perimetersum.sum(t.s12);
        let mut tempsum = areasum;
        tempsum.add(t.area);
        (area_reduce_a(&mut tempsum, area0, crossings + transit(lon, lon0)), perimeter)
    }
}

// ---- GeodesicLine.js, for Direct ----

struct Line {
    lat1: f64,
    lon1: f64,
    azi1: f64,
    salp1: f64,
    calp1: f64,
    f1: f64,
    b: f64,
    c2: f64,
    tiny: f64,
    salp0: f64,
    calp0: f64,
    ssig1: f64,
    csig1: f64,
    somg1: f64,
    comg1: f64,
    a1m1: f64,
    c1pa: [f64; ORDER + 1],
    b11: f64,
    stau1: f64,
    ctau1: f64,
    c3a: [f64; ORDER],
    a3c: f64,
    b31: f64,
    c4a: [f64; ORDER],
    a4: f64,
    b41: f64,
}

struct Position {
    lat2: f64,
    lon2: f64,
    azi1: f64,
    azi2: f64,
    area: f64,
}

impl Line {
    /// GeodesicLine with caps STANDARD | DISTANCE_IN | AREA.
    fn new(geod: &Geodesic, lat1: f64, lon1: f64, azi1: f64) -> Self {
        let lat1 = lat_fix(lat1);
        let azi1 = ang_normalize(azi1);
        let (salp1, calp1) = sincosd(ang_round(azi1));
        let (s, c) = sincosd(ang_round(lat1));
        let (mut sbet1, mut cbet1) = (geod.f1 * s, c);
        let t = hypot(sbet1, cbet1);
        sbet1 /= t;
        cbet1 /= t;
        cbet1 = jmax(geod.tiny, cbet1);
        let salp0 = salp1 * cbet1;
        let calp0 = hypot(calp1, salp1 * sbet1);
        let mut ssig1 = sbet1;
        let somg1 = salp0 * sbet1;
        let comg1 = if sbet1 != 0.0 || calp1 != 0.0 { cbet1 * calp1 } else { 1.0 };
        let mut csig1 = comg1;
        let t = hypot(ssig1, csig1);
        ssig1 /= t;
        csig1 /= t;
        let k2 = sq(calp0) * geod.ep2;
        let eps = k2 / (2.0 * (1.0 + sqrt(1.0 + k2)) + k2);

        let a1m1 = a1m1f(eps);
        let mut c1a = [0.0; ORDER + 1];
        fourier_coeffs(&C1F_COEFF, eps, &mut c1a);
        let b11 = sin_cos_series(true, ssig1, csig1, &c1a);
        let (s, c) = (sin(b11), cos(b11));
        let stau1 = ssig1 * c + csig1 * s;
        let ctau1 = csig1 * c - ssig1 * s;
        let mut c1pa = [0.0; ORDER + 1];
        fourier_coeffs(&C1PF_COEFF, eps, &mut c1pa);
        let mut c3a = [0.0; ORDER];
        geod.c3f(eps, &mut c3a);
        let a3c = -geod.f * salp0 * geod.a3f(eps);
        let b31 = sin_cos_series(true, ssig1, csig1, &c3a);
        let mut c4a = [0.0; ORDER];
        geod.c4f(eps, &mut c4a);
        let a4 = sq(geod.a) * calp0 * salp0 * geod.e2;
        let b41 = sin_cos_series(false, ssig1, csig1, &c4a);
        Line {
            lat1,
            lon1,
            azi1,
            salp1,
            calp1,
            f1: geod.f1,
            b: geod.b,
            c2: geod.c2,
            tiny: geod.tiny,
            salp0,
            calp0,
            ssig1,
            csig1,
            somg1,
            comg1,
            a1m1,
            c1pa,
            b11,
            stau1,
            ctau1,
            c3a,
            a3c,
            b31,
            c4a,
            a4,
            b41,
        }
    }

    /// GenPosition(arcmode false, s12), longitude not unrolled.
    fn position(&self, s12: f64) -> Position {
        let _ = self.lat1;
        let tau12 = s12 / (self.b * (1.0 + self.a1m1));
        let (s, c) = (sin(tau12), cos(tau12));
        let b12 = -sin_cos_series(true, self.stau1 * c + self.ctau1 * s, self.ctau1 * c - self.stau1 * s, &self.c1pa);
        let sig12 = tau12 - (b12 - self.b11);
        let (ssig12, csig12) = (sin(sig12), cos(sig12));
        // |f| <= 0.01, so no Newton correction of sig12
        let ssig2 = self.ssig1 * csig12 + self.csig1 * ssig12;
        let mut csig2 = self.csig1 * csig12 - self.ssig1 * ssig12;
        let sbet2 = self.calp0 * ssig2;
        let mut cbet2 = hypot(self.salp0, self.calp0 * csig2);
        if cbet2 == 0.0 {
            cbet2 = self.tiny;
            csig2 = self.tiny;
        }
        let salp2 = self.salp0;
        let calp2 = self.calp0 * csig2;
        let somg2 = self.salp0 * ssig2;
        let comg2 = csig2;
        let omg12 = atan2(somg2 * self.comg1 - comg2 * self.somg1, comg2 * self.comg1 + somg2 * self.somg1);
        let lam12 = omg12 + self.a3c * (sig12 + (sin_cos_series(true, ssig2, csig2, &self.c3a) - self.b31));
        let lon12 = lam12 / DEGREE;
        let lon2 = ang_normalize(ang_normalize(self.lon1) + ang_normalize(lon12));
        let lat2 = atan2d(sbet2, self.f1 * cbet2);
        let azi2 = atan2d(salp2, calp2);

        let b42 = sin_cos_series(false, ssig2, csig2, &self.c4a);
        let (salp12, calp12) = if self.calp0 == 0.0 || self.salp0 == 0.0 {
            (salp2 * self.calp1 - calp2 * self.salp1, calp2 * self.calp1 + salp2 * self.salp1)
        } else {
            (
                self.calp0
                    * self.salp0
                    * if csig12 <= 0.0 {
                        self.csig1 * (1.0 - csig12) + ssig12 * self.ssig1
                    } else {
                        ssig12 * (self.csig1 * ssig12 / (1.0 + csig12) + self.ssig1)
                    },
                sq(self.salp0) + sq(self.calp0) * self.csig1 * csig2,
            )
        };
        let area = self.c2 * atan2(salp12, calp12) + self.a4 * (b42 - self.b41);
        Position { lat2, lon2, azi1: self.azi1, azi2, area }
    }
}

// ---- PolygonArea.js ----

/// 1 or -1 where the edge from lon1 to lon2 crosses the prime meridian going east or west; otherwise 0.
fn transit(lon1: f64, lon2: f64) -> i32 {
    let lon12 = ang_diff(lon1, lon2).0;
    let lon1 = ang_normalize(lon1);
    let lon2 = ang_normalize(lon2);
    if lon12 > 0.0 && ((lon1 < 0.0 && lon2 >= 0.0) || (lon1 > 0.0 && lon2 == 0.0)) {
        1
    } else if lon12 < 0.0 && lon1 >= 0.0 && lon2 < 0.0 {
        -1
    } else {
        0
    }
}

/// AreaReduceA with reverse false and sign true: counter-clockwise positive, in (-area0/2, area0/2].
fn area_reduce_a(area: &mut Accumulator, area0: f64, crossings: i32) -> f64 {
    area.remainder(area0);
    if crossings & 1 != 0 {
        area.add((if area.sum(0.0) < 0.0 { 1.0 } else { -1.0 }) * area0 / 2.0);
    }
    area.negate();
    if area.sum(0.0) > area0 / 2.0 {
        area.add(-area0);
    } else if area.sum(0.0) <= -area0 / 2.0 {
        area.add(area0);
    }
    0.0 + area.sum(0.0)
}

#[cfg(test)]
mod tests {
    use super::*;
    extern crate std;
    use std::vec::Vec;

    fn near(x: f64, y: f64, d: f64) {
        assert!((x - y).abs() <= d, "{x} = {y} +/- {d}");
    }

    // GeographicLib's testcases, test/geodesictest.js:
    // lat1, lon1, azi1, lat2, lon2, azi2, s12, a12, m12, M12, M21, S12.
    #[rustfmt::skip]
    const CASES: [[f64; 12]; 20] = [
        [35.60777, -139.44815, 111.098748429560326, -11.17491, -69.95921, 129.289270889708762,
         8935244.5604818305, 80.50729714281974, 6273170.2055303837, 0.16606318447386067, 0.16479116945612937, 12841384694976.432],
        [55.52454, 106.05087, 22.020059880982801, 77.03196, 197.18234, 109.112041110671519,
         4105086.1713924406, 36.892740690445894, 3828869.3344387607, 0.80076349608092607, 0.80101006984201008, 61674961290615.615],
        [-21.97856, 142.59065, -32.44456876433189, 41.84138, 98.56635, -41.84359951440466,
         8394328.894657671, 75.62930491011522, 6161154.5773110616, 0.24816339233950381, 0.24930251203627892, -6637997720646.717],
        [-66.99028, 112.2363, 173.73491240878403, -12.70631, 285.90344, 2.512956620913668,
         11150344.2312080241, 100.278634181155759, 6289939.5670446687, -0.17199490274700385, -0.17722569526345708, -121287239862139.744],
        [-17.42761, 173.34268, -159.033557661192928, -15.84784, 5.93557, -20.787484651536988,
         16076603.1631180673, 144.640108810286253, 3732902.1583877189, -0.81273638700070476, -0.81299800519154474, 97825992354058.708],
        [32.84994, 48.28919, 150.492927788121982, -56.28556, 202.29132, 48.113449399816759,
         16727068.9438164461, 150.565799985466607, 3147838.1910180939, -0.87334918086923126, -0.86505036767110637, -72445258525585.010],
        [6.96833, 52.74123, 92.581585386317712, -7.39675, 206.17291, 90.721692165923907,
         17102477.2496958388, 154.147366239113561, 2772035.6169917581, -0.89991282520302447, -0.89986892177110739, -1311796973197.995],
        [-50.56724, -16.30485, -105.439679907590164, -33.56571, -94.97412, -47.348547835650331,
         6455670.5118668696, 58.083719495371259, 5409150.7979815838, 0.53053508035997263, 0.52988722644436602, 41071447902810.047],
        [-58.93002, -8.90775, 140.965397902500679, -8.91104, 133.13503, 19.255429433416599,
         11756066.0219864627, 105.755691241406877, 6151101.2270708536, -0.26548622269867183, -0.27068483874510741, -86143460552774.735],
        [-68.82867, -74.28391, 93.774347763114881, -50.63005, -8.36685, 34.65564085411343,
         3956936.926063544, 35.572254987389284, 3708890.9544062657, 0.81443963736383502, 0.81420859815358342, -41845309450093.787],
        [-10.62672, -32.0898, -86.426713286747751, 5.883, -134.31681, -80.473780971034875,
         11470869.3864563009, 103.387395634504061, 6184411.6622659713, -0.23138683500430237, -0.23155097622286792, 4198803992123.548],
        [-21.76221, 166.90563, 29.319421206936428, 48.72884, 213.97627, 43.508671946410168,
         9098627.3986554915, 81.963476716121964, 6299240.9166992283, 0.13965943368590333, 0.14152969707656796, 10024709850277.476],
        [-19.79938, -174.47484, 71.167275780171533, -11.99349, -154.35109, 65.589099775199228,
         2319004.8601169389, 20.896611684802389, 2267960.8703918325, 0.93427001867125849, 0.93424887135032789, -3935477535005.785],
        [-11.95887, -116.94513, 92.712619830452549, 4.57352, 7.16501, 78.64960934409585,
         13834722.5801401374, 124.688684161089762, 5228093.177931598, -0.56879356755666463, -0.56918731952397221, -9919582785894.853],
        [-87.85331, 85.66836, -65.120313040242748, 66.48646, 16.09921, -4.888658719272296,
         17286615.3147144645, 155.58592449699137, 2635887.4729110181, -0.90697975771398578, -0.91095608883042767, 42667211366919.534],
        [1.74708, 128.32011, -101.584843631173858, -11.16617, 11.87109, -86.325793296437476,
         12942901.1241347408, 116.650512484301857, 5682744.8413270572, -0.44857868222697644, -0.44824490340007729, 10763055294345.653],
        [-25.72959, -144.90758, -153.647468693117198, -57.70581, -269.17879, -48.343983158876487,
         9413446.7452453107, 84.664533838404295, 6356176.6898881281, 0.09492245755254703, 0.09737058264766572, 74515122850712.444],
        [-41.22777, 122.32875, 14.285113402275739, -7.57291, 130.37946, 10.805303085187369,
         3812686.035106021, 34.34330804743883, 3588703.8812128856, 0.82605222593217889, 0.82572158200920196, -2456961531057.857],
        [11.01307, 138.25278, 79.43682622782374, 6.62726, 247.05981, 103.708090215522657,
         11911190.819018408, 107.341669954114577, 6070904.722786735, -0.29767608923657404, -0.29785143390252321, 17121631423099.696],
        [-29.47124, 95.14681, -163.779130441688382, -27.46601, -69.15955, -15.909335945554969,
         13487015.8381145492, 121.294026715742277, 5481428.9945736388, -0.51527225545373252, -0.51556587964721788, 104679964020340.318],
    ];

    fn inv(lat1: f64, lon1: f64, lat2: f64, lon2: f64) -> (f64, f64, f64, f64) {
        let _guard = GEODESIC_TEST_LOCK.lock().unwrap();
        let s12 = geodesic_inverse(lat1, lon1, lat2, lon2);
        (s12, geodesic_last(0), geodesic_last(1), geodesic_last(2))
    }

    fn dir(lat1: f64, lon1: f64, azi1: f64, s12: f64) -> (f64, f64, f64, f64) {
        let _guard = GEODESIC_TEST_LOCK.lock().unwrap();
        let lat2 = geodesic_direct(lat1, lon1, azi1, s12);
        (lat2, geodesic_last(3), geodesic_last(1), geodesic_last(2))
    }

    /// Rings of (lat, lon), as the Planimeter tests write them, through the exports; (area, perimeter) of each.
    fn rings(rs: &[&[(f64, f64)]]) -> Vec<(f64, f64)> {
        let _guard = GEODESIC_TEST_LOCK.lock().unwrap();
        let vertices: usize = rs.iter().map(|r| r.len()).sum();
        assert_eq!(geodesic_prepare(vertices as u32, rs.len() as u32), 1);
        let coords = unsafe { core::slice::from_raw_parts_mut(geodesic_ptr(0) as *mut f64, vertices * 2) };
        let starts = unsafe { core::slice::from_raw_parts_mut(geodesic_ptr(1) as *mut u32, rs.len() + 1) };
        let mut k = 0;
        for (i, r) in rs.iter().enumerate() {
            starts[i] = k as u32;
            for &(lat, lon) in r.iter() {
                coords[k * 2] = lon;
                coords[k * 2 + 1] = lat;
                k += 1;
            }
        }
        starts[rs.len()] = k as u32;
        assert_eq!(geodesic_ring_areas(), 1);
        let areas = unsafe { core::slice::from_raw_parts(geodesic_ptr(2) as *const f64, rs.len()) };
        let perimeters = unsafe { core::slice::from_raw_parts(geodesic_ptr(3) as *const f64, rs.len()) };
        areas.iter().zip(perimeters).map(|(&a, &p)| (a, p)).collect()
    }

    fn ring(r: &[(f64, f64)]) -> (f64, f64) {
        rings(&[r])[0]
    }

    #[test]
    fn check_inverse() {
        for l in CASES.iter() {
            let (s12, azi1, azi2, area) = inv(l[0], l[1], l[3], ang_normalize(l[4]));
            near(azi1, l[2], 1e-13);
            near(azi2, l[5], 1e-13);
            near(s12, l[6], 1e-8);
            near(area, l[11], 0.1);
        }
    }

    #[test]
    fn check_direct() {
        for l in CASES.iter() {
            let (lat2, lon2, azi2, area) = dir(l[0], l[1], l[2], l[6]);
            near(lat2, l[3], 1e-13);
            // the test file unrolls the longitude; reduced here, so compare reduced
            near(lon2, ang_normalize(l[4]), 1e-13);
            near(azi2, l[5], 1e-13);
            near(area, l[11], 0.1);
        }
    }

    #[test]
    fn geod_solve() {
        let (s12, azi1, azi2, _) = inv(40.6, -73.8, 49.01666667, 2.55);
        near(azi1, 53.47022, 0.5e-5);
        near(azi2, 111.59367, 0.5e-5);
        near(s12, 5853226.0, 0.5);
        let (lat2, lon2, azi2, _) = dir(40.63972222, -73.77888889, 53.5, 5850e3);
        near(lat2, 49.01467, 0.5e-5);
        near(lon2, 2.56106, 0.5e-5);
        near(azi2, 111.62947, 0.5e-5);
        near(inv(36.493349428792, 0.0, 36.49334942879201, 0.0000008).0, 0.072, 0.5e-3);
        let (lat2, lon2, azi2, _) = dir(0.01777745589997, 30.0, 0.0, 10e6);
        near(lat2, 90.0, 0.5e-5);
        if lon2 < 0.0 {
            near(lon2, -150.0, 0.5e-5);
            near(azi2.abs(), 180.0, 0.5e-5);
        } else {
            near(lon2, 30.0, 0.5e-5);
            near(azi2, 0.0, 0.5e-5);
        }
        near(inv(88.202499451857, 0.0, -88.202499451857, 179.981022032992859592).0, 20003898.214, 0.5e-3);
        near(inv(89.262080389218, 0.0, -89.262080389218, 179.992207982775375662).0, 20003925.854, 0.5e-3);
        near(inv(89.333123580033, 0.0, -89.333123580032997687, 179.99295812360148422).0, 20003926.881, 0.5e-3);
        near(inv(56.320923501171, 0.0, -56.320923501171, 179.664747671772880215).0, 19993558.287, 0.5e-3);
        near(inv(52.784459512564, 0.0, -52.784459512563990912, 179.634407464943777557).0, 19991596.095, 0.5e-3);
        near(inv(48.522876735459, 0.0, -48.52287673545898293, 179.599720456223079643).0, 19989144.774, 0.5e-3);
        // GeodSolve14, 55, 94: a NaN in, NaN out
        for (a, b, c, d) in [(0.0, 0.0, 1.0, f64::NAN), (f64::NAN, 0.0, 0.0, 90.0), (f64::NAN, 0.0, 90.0, 9.0), (0.0, 0.0, f64::NAN, 90.0)] {
            let (s12, azi1, azi2, _) = inv(a, b, c, d);
            assert!(s12.is_nan() && azi1.is_nan() && azi2.is_nan());
        }
        // GeodSolve17, longitude not unrolled
        let (lat2, lon2, azi2, _) = dir(40.0, -75.0, -10.0, 2e7);
        near(lat2, -39.0, 1.0);
        near(lon2, 105.0, 1.0);
        near(azi2, -170.0, 1.0);
        // GeodSolve29
        near(inv(0.0, 539.0, 0.0, 181.0).0, 222639.0, 0.5);
        // GeodSolve33, WGS84
        let (s12, azi1, azi2, _) = inv(0.0, 0.0, 0.0, 179.0);
        near(azi1, 90.0, 0.5e-5);
        near(azi2, 90.0, 0.5e-5);
        near(s12, 19926189.0, 0.5);
        let (s12, azi1, azi2, _) = inv(0.0, 0.0, 0.0, 179.5);
        near(azi1, 55.96650, 0.5e-5);
        near(azi2, 124.03350, 0.5e-5);
        near(s12, 19980862.0, 0.5);
        let (s12, azi1, azi2, _) = inv(0.0, 0.0, 0.0, 180.0);
        near(azi1, 0.0, 0.5e-5);
        near(azi2.abs(), 180.0, 0.5e-5);
        near(s12, 20003931.0, 0.5);
        let (s12, azi1, azi2, _) = inv(0.0, 0.0, 1.0, 180.0);
        near(azi1, 0.0, 0.5e-5);
        near(azi2.abs(), 180.0, 0.5e-5);
        near(s12, 19893357.0, 0.5);
        // GeodSolve59
        let (s12, azi1, azi2, _) = inv(5.0, 0.00000000000001, 10.0, 180.0);
        near(azi1, 0.000000000000035, 1.5e-14);
        near(azi2, 179.99999999999996, 1.5e-14);
        near(s12, 18345191.174332713, 5e-9);
        // GeodSolve76, Wellington to Salamanca
        let (s12, azi1, azi2, _) = inv(-(41.0 + 19.0 / 60.0), 174.0 + 49.0 / 60.0, 40.0 + 58.0 / 60.0, -(5.0 + 30.0 / 60.0));
        near(azi1, 160.39137649664, 0.5e-11);
        near(azi2, 19.50042925176, 0.5e-11);
        near(s12, 19960543.857179, 0.5e-6);
        // GeodSolve78
        let (s12, azi1, azi2, _) = inv(27.2, 0.0, -27.1, 179.5);
        near(azi1, 45.82468716758, 0.5e-11);
        near(azi2, 134.22776532670, 0.5e-11);
        near(s12, 19974354.765767, 0.5e-6);
        // GeodSolve92
        let (s12, azi1, azi2, _) = inv(37.757540000000006, -122.47018, 37.75754, -122.470177);
        near(azi1, 89.99999923, 1e-7);
        near(azi2, 90.00000106, 1e-7);
        near(s12, 0.264, 0.5e-3);
        // GeodSolve99
        let (s12, azi1, azi2, _) = inv(45.0, 0.0, -45.0, 179.572719);
        near(azi1, 90.00000028, 1e-8);
        near(azi2, 90.00000028, 1e-8);
        near(s12, 19987083.007, 0.5e-3);
    }

    #[test]
    fn planimeter() {
        let (a, p) = ring(&[(89.0, 0.0), (89.0, 90.0), (89.0, 180.0), (89.0, 270.0)]);
        near(p, 631819.8745, 1e-4);
        near(a, 24952305678.0, 1.0);
        let (a, p) = ring(&[(-89.0, 0.0), (-89.0, 90.0), (-89.0, 180.0), (-89.0, 270.0)]);
        near(p, 631819.8745, 1e-4);
        near(a, -24952305678.0, 1.0);
        let (a, p) = ring(&[(0.0, -1.0), (-1.0, 0.0), (0.0, 1.0), (1.0, 0.0)]);
        near(p, 627598.2731, 1e-4);
        near(a, 24619419146.0, 1.0);
        let (a, p) = ring(&[(90.0, 0.0), (0.0, 0.0), (0.0, 90.0)]);
        near(p, 30022685.0, 1.0);
        near(a, 63758202715511.0, 1.0);
        // Planimeter5
        let (a, p) = ring(&[(89.0, 0.1), (89.0, 90.1), (89.0, -179.9)]);
        near(p, 539297.0, 1.0);
        near(a, 12476152838.5, 1.0);
        // Planimeter6
        for r in [
            [(9.0, -0.00000000000001), (9.0, 180.0), (9.0, 0.0)],
            [(9.0, 0.00000000000001), (9.0, 0.0), (9.0, 180.0)],
            [(9.0, 0.00000000000001), (9.0, 180.0), (9.0, 0.0)],
            [(9.0, -0.00000000000001), (9.0, 0.0), (9.0, 180.0)],
        ] {
            let (a, p) = ring(&r);
            near(p, 36026861.0, 1.0);
            near(a, 0.0, 1.0);
        }
        // Planimeter12, 12r
        let (a, p) = ring(&[(66.562222222, 0.0), (66.562222222, 180.0), (66.562222222, 360.0)]);
        near(p, 10465729.0, 1.0);
        near(a, 0.0, 1.0);
        let (a, p) = ring(&[(66.562222222, -0.0), (66.562222222, -180.0), (66.562222222, -360.0)]);
        near(p, 10465729.0, 1.0);
        near(a, 0.0, 1.0);
        // Planimeter13
        let (a, p) = ring(&[(89.0, -360.0), (89.0, -240.0), (89.0, -120.0), (89.0, 0.0), (89.0, 120.0), (89.0, 240.0)]);
        near(p, 1160741.0, 1.0);
        near(a, 32415230256.0, 1.0);
        // Planimeter15, Compute(false, true)
        near(ring(&[(2.0, 1.0), (1.0, 2.0), (3.0, 3.0)]).0, 18454562325.45119, 0.5);
        // Planimeter21: three and four circuits of the pole, Compute(false, true)
        let r = 39433884866571.4277;
        for i in 3..=4 {
            let mut pts = Vec::new();
            for _ in 0..i {
                pts.extend_from_slice(&[(45.0, 60.0), (45.0, 180.0), (45.0, -60.0)]);
            }
            near(ring(&pts).0, i as f64 * r, 0.5);
        }
        // Planimeter19: degenerate rings
        assert_eq!(ring(&[]), (0.0, 0.0));
        assert_eq!(ring(&[(1.0, 1.0)]), (0.0, 0.0));
    }

    #[test]
    fn closing_vertex_repeated_changes_nothing() {
        let open: [(f64, f64); 4] = [(0.0, 0.0), (0.0, 1.0), (1.0, 1.0), (1.0, 0.0)];
        let closed: [(f64, f64); 5] = [(0.0, 0.0), (0.0, 1.0), (1.0, 1.0), (1.0, 0.0), (0.0, 0.0)];
        let both = rings(&[&open, &closed]);
        assert_eq!(both[0], both[1]);
        assert!(both[0].0 > 0.0, "counter-clockwise in (lon, lat) is positive");
    }

    #[test]
    fn bad_starts_refused() {
        let _guard = GEODESIC_TEST_LOCK.lock().unwrap();
        assert_eq!(geodesic_prepare(2, 1), 1);
        let starts = unsafe { core::slice::from_raw_parts_mut(geodesic_ptr(1) as *mut u32, 2) };
        starts[0] = 0;
        starts[1] = 3;
        assert_eq!(geodesic_ring_areas(), 0);
    }
}
