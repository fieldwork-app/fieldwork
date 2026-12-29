//! WGS84 UTM, EACH WAY, AND WHAT A RASTER IN IT NEEDS (gis-2, decided 2026-12-25: every raster step reads a UTM raster;
//! the practitioner asked that the compute be in the kernel). A raster in UTM is read in its own grid, never resampled;
//! what meets it is taken into the grid, what leaves it is taken out.
//!
//! The projection is the transverse Mercator of Krüger's series as Karney (2011, "Transverse Mercator with an accuracy of
//! a few nanometers", J. Geodesy 85, 475-485; open at arXiv:1002.1417) gives it to sixth order in the third flattening,
//! the form PROJ uses for UTM: within a few nanometres inside the zone and its neighbours. Lab-checked against pyproj.
//!
//! Three uses, each an export below: points each way, in place; an outline's ring cut so that every piece lies within
//! a tolerance of the edge straight in longitude and latitude it stands for (gis-3's edges); and a drawn copy, the cells
//! gathered in their grid and then taken onto longitude and latitude by nearest gathered cell, for drawing only.

extern crate alloc;
use alloc::vec::Vec;
use libm::{atan, atan2, atanh, cos, cosh, hypot, sin, sinh, sqrt};
use crate::region::Region;

const A: f64 = 6_378_137.0;
const F: f64 = 1.0 / 298.257_223_563;
const K0: f64 = 0.9996;
const FALSE_EASTING: f64 = 500_000.0;
const FALSE_NORTHING_SOUTH: f64 = 10_000_000.0;
const DEG: f64 = core::f64::consts::PI / 180.0;

struct Series { e: f64, e2: f64, rect: f64, alpha: [f64; 6], beta: [f64; 6] }

fn series() -> Series {
    let n = F / (2.0 - F);
    let (n2, n3) = (n * n, n * n * n);
    let (n4, n5, n6) = (n2 * n2, n2 * n3, n3 * n3);
    let alpha = [
        n / 2.0 - 2.0 * n2 / 3.0 + 5.0 * n3 / 16.0 + 41.0 * n4 / 180.0 - 127.0 * n5 / 288.0 + 7891.0 * n6 / 37800.0,
        13.0 * n2 / 48.0 - 3.0 * n3 / 5.0 + 557.0 * n4 / 1440.0 + 281.0 * n5 / 630.0 - 1983433.0 * n6 / 1935360.0,
        61.0 * n3 / 240.0 - 103.0 * n4 / 140.0 + 15061.0 * n5 / 26880.0 + 167603.0 * n6 / 181440.0,
        49561.0 * n4 / 161280.0 - 179.0 * n5 / 168.0 + 6601661.0 * n6 / 7257600.0,
        34729.0 * n5 / 80640.0 - 3418889.0 * n6 / 1995840.0,
        212378941.0 * n6 / 319334400.0,
    ];
    let beta = [
        n / 2.0 - 2.0 * n2 / 3.0 + 37.0 * n3 / 96.0 - n4 / 360.0 - 81.0 * n5 / 512.0 + 96199.0 * n6 / 604800.0,
        n2 / 48.0 + n3 / 15.0 - 437.0 * n4 / 1440.0 + 46.0 * n5 / 105.0 - 1118711.0 * n6 / 3870720.0,
        17.0 * n3 / 480.0 - 37.0 * n4 / 840.0 - 209.0 * n5 / 4480.0 + 5569.0 * n6 / 90720.0,
        4397.0 * n4 / 161280.0 - 11.0 * n5 / 504.0 - 830251.0 * n6 / 7257600.0,
        4583.0 * n5 / 161280.0 - 108847.0 * n6 / 3991680.0,
        20648693.0 * n6 / 638668800.0,
    ];
    let e2 = F * (2.0 - F);
    Series { e: sqrt(e2), e2, rect: A / (1.0 + n) * (1.0 + n2 / 4.0 + n4 / 64.0 + n6 / 256.0), alpha, beta }
}

fn central(zone: u32) -> f64 { (zone as f64) * 6.0 - 183.0 }

/// Longitude and latitude in degrees to easting and northing in metres, in the zone.
pub fn forward(zone: u32, south: bool, lon: f64, lat: f64) -> (f64, f64) {
    let s = series();
    let phi = lat * DEG;
    let mut lam = (lon - central(zone)) * DEG;
    if lam > core::f64::consts::PI { lam -= 2.0 * core::f64::consts::PI; }
    if lam < -core::f64::consts::PI { lam += 2.0 * core::f64::consts::PI; }
    let sp = sin(phi);
    let t = sinh(atanh(sp) - s.e * atanh(s.e * sp));
    let xi1 = atan2(t, cos(lam));
    let eta1 = atanh(sin(lam) / sqrt(1.0 + t * t));
    let (mut xi, mut eta) = (xi1, eta1);
    for (j, a) in s.alpha.iter().enumerate() {
        let k = 2.0 * (j as f64 + 1.0);
        xi += a * sin(k * xi1) * cosh(k * eta1);
        eta += a * cos(k * xi1) * sinh(k * eta1);
    }
    (FALSE_EASTING + K0 * s.rect * eta, if south { FALSE_NORTHING_SOUTH } else { 0.0 } + K0 * s.rect * xi)
}

/// Easting and northing in metres, in the zone, to longitude and latitude in degrees.
pub fn inverse(zone: u32, south: bool, x: f64, y: f64) -> (f64, f64) {
    let s = series();
    let xi = (y - if south { FALSE_NORTHING_SOUTH } else { 0.0 }) / (K0 * s.rect);
    let eta = (x - FALSE_EASTING) / (K0 * s.rect);
    let (mut xi1, mut eta1) = (xi, eta);
    for (j, b) in s.beta.iter().enumerate() {
        let k = 2.0 * (j as f64 + 1.0);
        xi1 -= b * sin(k * xi) * cosh(k * eta);
        eta1 -= b * cos(k * xi) * sinh(k * eta);
    }
    let conformal = sin(xi1) / hypot(sinh(eta1), cos(xi1));
    let lam = atan2(sinh(eta1), cos(xi1));
    // THE LATITUDE FROM ITS CONFORMAL TANGENT, by Newton's method as Karney gives it (eq. 19-21): a few steps to 1e-15.
    let mut tau = conformal;
    for _ in 0..8 {
        let sigma = sinh(s.e * atanh(s.e * tau / sqrt(1.0 + tau * tau)));
        let t1 = tau * sqrt(1.0 + sigma * sigma) - sigma * sqrt(1.0 + tau * tau);
        let step = (conformal - t1) / sqrt(1.0 + t1 * t1) * (1.0 + (1.0 - s.e2) * tau * tau) / ((1.0 - s.e2) * sqrt(1.0 + tau * tau));
        tau += step;
        if step.abs() <= 1e-15 * tau.abs().max(1.0) { break; }
    }
    (central(zone) + lam / DEG, atan(tau) / DEG)
}

/// A UTM cell's scale on the ground at an easting, k0 (1 + E² / 2 R²): within a millionth of the exact scale across a
/// zone. Used only to weigh a drawn copy's counts, never to measure.
fn ground_scale(easting: f64) -> f64 { let e = (easting - FALSE_EASTING) / (K0 * 6_371_000.0); K0 * (1.0 + e * e / 2.0) }

// POINTS, IN PLACE: pairs of f64 at utm_ptr().
static mut POINTS: Region = Region::new();

#[unsafe(no_mangle)]
pub extern "C" fn utm_prepare(pairs: u32) -> u32 {
    unsafe { if (*core::ptr::addr_of_mut!(POINTS)).at_least(16 * pairs as u128 + 16).is_some() { 1 } else { 0 } }
}
#[unsafe(no_mangle)]
pub extern "C" fn utm_ptr() -> usize { unsafe { (*core::ptr::addr_of!(POINTS)).base() } }

/// The pairs at utm_ptr(): longitude and latitude made easting and northing (`back` 0), or the other way (`back` 1).
#[unsafe(no_mangle)]
pub extern "C" fn utm_points(pairs: u32, zone: u32, south: u32, back: u32) {
    let at = unsafe { core::slice::from_raw_parts_mut(utm_ptr() as *mut f64, 2 * pairs as usize) };
    for p in at.chunks_exact_mut(2) {
        let (a, b) = if back == 0 { forward(zone, south != 0, p[0], p[1]) } else { inverse(zone, south != 0, p[0], p[1]) };
        p[0] = a; p[1] = b;
    }
}

/// An edge from `a` to `b` in degrees, its far end and every cut point before it in the grid, so that each piece lies
/// within `tolerance` metres of the curve. `from` is `a` already in the grid.
fn cut_edge(zone: u32, south: bool, a: (f64, f64), b: (f64, f64), from: (f64, f64), tolerance: f64, depth: u32, out: &mut Vec<f64>) {
    let end = forward(zone, south, b.0, b.1);
    if depth < 24 {
        let mid = ((a.0 + b.0) / 2.0, (a.1 + b.1) / 2.0);
        let there = forward(zone, south, mid.0, mid.1);
        // HOW FAR THE CURVE STRAYS FROM THE CHORD, across it: a point further along an edge that is straight is no stray.
        let (dx, dy) = (end.0 - from.0, end.1 - from.1);
        let length = hypot(dx, dy);
        let off = if length > 0.0 { ((there.0 - from.0) * dy - (there.1 - from.1) * dx).abs() / length } else { hypot(there.0 - from.0, there.1 - from.1) };
        if off > tolerance {
            cut_edge(zone, south, a, mid, from, tolerance, depth + 1, out);
            cut_edge(zone, south, mid, b, there, tolerance, depth + 1, out);
            return;
        }
    }
    out.push(end.0); out.push(end.1);
}
/// A ring of degrees taken into the grid, each edge cut so the pieces follow it.
pub fn cut_ring(zone: u32, south: bool, ring: &[f64], tolerance: f64) -> Vec<f64> {
    let mut out = Vec::with_capacity(ring.len());
    if ring.len() < 2 { return out; }
    let first = forward(zone, south, ring[0], ring[1]);
    out.push(first.0); out.push(first.1);
    for i in 1..ring.len() / 2 {
        let from = (out[out.len() - 2], out[out.len() - 1]);
        cut_edge(zone, south, (ring[2 * i - 2], ring[2 * i - 1]), (ring[2 * i], ring[2 * i + 1]), from, tolerance, 0, &mut out);
    }
    out
}
static mut CUT: Region = Region::new();
/// The ring of `vertices` pairs at utm_ptr(), taken into the grid and cut: how many pairs, written at utm_cut_ptr();
/// 0 where memory could not be had.
#[unsafe(no_mangle)]
pub extern "C" fn utm_cut_ring(vertices: u32, zone: u32, south: u32, tolerance: f64) -> f64 {
    let ring = unsafe { core::slice::from_raw_parts(utm_ptr() as *const f64, 2 * vertices as usize) };
    let cut = cut_ring(zone, south != 0, ring, tolerance);
    let Some(at) = (unsafe { (*core::ptr::addr_of_mut!(CUT)).at_least(8 * cut.len() as u128 + 16) }) else { return 0.0 };
    unsafe { core::slice::from_raw_parts_mut(at as *mut f64, cut.len()) }.copy_from_slice(&cut);
    (cut.len() / 2) as f64
}
#[unsafe(no_mangle)]
pub extern "C" fn utm_cut_ptr() -> usize { unsafe { (*core::ptr::addr_of!(CUT)).base() } }

// A DRAWN COPY: the cells gathered in their grid, then taken onto longitude and latitude.
static mut GATHER: Region = Region::new();
static mut GATHER_SHAPE: [usize; 3] = [0; 3]; // gathered width, height, room for rows of cells
static mut DRAWN: Region = Region::new();

/// Room for a gathered grid of gw by gh, and for `room` cells at a time at utm_gather_ptr(0).
#[unsafe(no_mangle)]
pub extern "C" fn utm_gather_prepare(gw: u32, gh: u32, room: u32) -> u32 {
    let bytes = 16 * gw as u128 * gh as u128 + 8 * room as u128 + 16;
    let Some(at) = (unsafe { (*core::ptr::addr_of_mut!(GATHER)).at_least(bytes) }) else { return 0 };
    unsafe { GATHER_SHAPE = [gw as usize, gh as usize, room as usize]; }
    let sums = unsafe { core::slice::from_raw_parts_mut((at + 8 * room as usize) as *mut f64, 2 * gw as usize * gh as usize) };
    sums.fill(0.0);
    1
}
/// The rows of cells to gather (0), or the gathered sums and weights (1).
#[unsafe(no_mangle)]
pub extern "C" fn utm_gather_ptr(which: u32) -> usize {
    let base = unsafe { (*core::ptr::addr_of!(GATHER)).base() };
    if which == 0 { base } else { base + 8 * unsafe { GATHER_SHAPE[2] } }
}
/// `rows` rows of `width` cells, the first `row0` of the grid, at utm_gather_ptr(0): each cell with a value (finite, and
/// not `no_data` where `has_no_data`) added to its block of `factor` by `factor`. A count (`count` 1) is weighed by its
/// area on the ground, so the block holds a density; a value by one, so it holds a mean.
#[unsafe(no_mangle)]
pub extern "C" fn utm_gather_rows(width: u32, row0: u32, rows: u32, factor: u32, ox: f64, rx: f64, ry: f64, count: u32, no_data: f64, has_no_data: u32) {
    let [gw, gh, room] = unsafe { GATHER_SHAPE };
    let (width, factor) = (width as usize, factor.max(1) as usize);
    let cells = unsafe { core::slice::from_raw_parts(utm_gather_ptr(0) as *const f64, room) };
    let sums = unsafe { core::slice::from_raw_parts_mut(utm_gather_ptr(1) as *mut f64, 2 * gw * gh) };
    let area = (rx * ry).abs();
    // NO FURTHER THAN THE GRID AND THE ROOM (PR #69's review): a row wider than the grid indexed past the sums, and more
    // rows than the room held read past the cells.
    let width_held = width.min(gw * factor);
    for r in 0..rows as usize {
        let gr = (row0 as usize + r) / factor;
        if gr >= gh || (r + 1) * width > room { break; }
        for c in 0..width_held {
            let v = cells[r * width + c];
            if !v.is_finite() || (has_no_data != 0 && v == no_data) { continue; }
            let i = gr * gw + c / factor;
            let w = if count != 0 { let k = ground_scale(ox + (c as f64 + 0.5) * rx); area / (k * k) } else { 1.0 };
            sums[2 * i] += v;
            sums[2 * i + 1] += w;
        }
    }
}
/// The drawn copy, `width` by `height` cells from (`west`, `north`) by `dlon` and `dlat` degrees: each cell the gathered
/// block its centre falls in, NaN where none; a count given back as the block's density times the cell's area. Written
/// at utm_drawn_ptr(); 0 where memory could not be had.
#[unsafe(no_mangle)]
pub extern "C" fn utm_drawn(zone: u32, south: u32, ox: f64, oy: f64, gx: f64, gy: f64, west: f64, north: f64, dlon: f64, dlat: f64,
    width: u32, height: u32, count: u32) -> u32 {
    let [gw, gh, _] = unsafe { GATHER_SHAPE };
    let (width, height) = (width as usize, height as usize);
    let Some(at) = (unsafe { (*core::ptr::addr_of_mut!(DRAWN)).at_least(8 * width as u128 * height as u128 + 16) }) else { return 0 };
    let out = unsafe { core::slice::from_raw_parts_mut(at as *mut f64, width * height) };
    let sums = unsafe { core::slice::from_raw_parts(utm_gather_ptr(1) as *const f64, 2 * gw * gh) };
    for r in 0..height {
        let lat = north - (r as f64 + 0.5) * dlat;
        let area = if count != 0 { crate::earth::cell_area(lat - dlat / 2.0, lat + dlat / 2.0, dlon) } else { 1.0 };
        for c in 0..width {
            let (x, y) = forward(zone, south != 0, west + (c as f64 + 0.5) * dlon, lat);
            let (gc, gr) = (libm::floor((x - ox) / gx), libm::floor((y - oy) / gy));
            out[r * width + c] = if gc < 0.0 || gr < 0.0 || gc >= gw as f64 || gr >= gh as f64 { f64::NAN } else {
                let i = gr as usize * gw + gc as usize;
                if sums[2 * i + 1] > 0.0 { sums[2 * i] / sums[2 * i + 1] * area } else { f64::NAN }
            };
        }
    }
    1
}
#[unsafe(no_mangle)]
pub extern "C" fn utm_drawn_ptr() -> usize { unsafe { (*core::ptr::addr_of!(DRAWN)).base() } }

#[cfg(test)]
mod tests {
    use super::*;
    // pyproj 3.8.0 (PROJ 9.8.1), EPSG:4326 to EPSG:326zz / 327zz, run 2026-12-25.
    const PYPROJ: [(u32, bool, f64, f64, f64, f64); 6] = [
        (36, false, 33.5, 1.0, 555629.7747600193, 110534.39511881903),
        (18, false, -77.0365, 38.8977, 323394.29641189636, 4307395.633839818),
        (56, true, 151.2093, -33.8688, 334368.633648097, 6250948.345385009),
        (36, false, 36.0, 60.0, 667294.8211244507, 6655205.483634564),
        (30, false, -3.0, 0.0, 499999.999999999, 0.0),
        (37, true, 36.8, -1.29, 255196.20514514938, 9857310.150972156),
    ];
    /// A row wider than the gathered grid (PR #69's review): its columns past the grid indexed past the sums.
    #[test]
    fn a_row_wider_than_the_grid_is_gathered_only_where_the_grid_reaches() {
        assert_eq!(utm_gather_prepare(2, 1, 8), 1);
        let cells = unsafe { core::slice::from_raw_parts_mut(utm_gather_ptr(0) as *mut f64, 8) };
        cells.copy_from_slice(&[1., 2., 3., 4., 5., 6., 7., 8.]);
        utm_gather_rows(8, 0, 1, 1, 500000., 10., -10., 0, 0., 0);
        let sums = unsafe { core::slice::from_raw_parts(utm_gather_ptr(1) as *const f64, 4) };
        assert_eq!(sums, &[1., 1., 2., 1.]);
        // More rows than the room holds reads no further than the room.
        utm_gather_rows(8, 0, 3, 1, 500000., 10., -10., 0, 0., 0);
    }
    #[test]
    fn forward_agrees_with_pyproj_to_a_micrometre() {
        for (zone, south, lon, lat, x, y) in PYPROJ {
            let (a, b) = forward(zone, south, lon, lat);
            assert!((a - x).abs() < 1e-6 && (b - y).abs() < 1e-6, "{zone} {lon} {lat}: {a} {b} against {x} {y}");
        }
    }
    #[test]
    fn inverse_returns_each_point_to_a_billionth_of_a_degree() {
        for (zone, south, lon, lat, x, y) in PYPROJ {
            let (a, b) = inverse(zone, south, x, y);
            assert!((a - lon).abs() < 1e-9 && (b - lat).abs() < 1e-9, "{zone}: {a} {b} against {lon} {lat}");
        }
    }
    #[test]
    fn a_cut_edge_lies_within_the_tolerance_of_its_curve() {
        // A 0.5° edge along 1° N, 55 to 110 km east of zone 36's meridian.
        let ring = [33.5, 1.0, 34.0, 1.0];
        let cut = cut_ring(36, false, &ring, 0.001);
        assert!(cut.len() > 4);
        let mut worst: f64 = 0.0;
        for i in 1..cut.len() / 2 {
            let (_, lat) = inverse(36, false, (cut[2 * i - 2] + cut[2 * i]) / 2.0, (cut[2 * i - 1] + cut[2 * i + 1]) / 2.0);
            worst = worst.max((lat - 1.0).abs() * 110_574.0);
        }
        assert!(worst <= 0.0011, "worst {worst} m");
        // Across the chord, not along it: each cut point's distance from the parallel, in metres, is under the tolerance.
        // An edge along the central meridian is straight in UTM too: no cut.
        assert_eq!(cut_ring(36, false, &[33.0, 1.0, 33.0, 1.5], 0.001).len(), 4);
    }
    #[test]
    fn the_ground_scale_is_k0_on_the_meridian_and_grows_away_from_it() {
        assert!((ground_scale(500_000.0) - 0.9996).abs() < 1e-15);
        assert!(ground_scale(750_000.0) > 1.0 && ground_scale(250_000.0) > 1.0 && ground_scale(680_000.0) < 1.0);
    }
}
