//! THE EARTH'S SIZE, STATED ONCE: the WGS84 ellipsoid (a = 6,378,137 m, f = 1/298.257223563), on which EPSG:4326, the
//! longitude and latitude every layer in Fieldwork is held in, is defined (2026-12-02; gis-kernel-6 in
//! docs/audits/kernel-coverage-audit.md; the practitioner: "Use WGS84 and MODIS keeps its sphere"). Until this date
//! Fieldwork used 111,320 m a degree (the equator's degree of longitude, taken for latitude too), 111,195 m (a sphere of
//! mean radius), 110,540 and 110,570 m, and a 6,371.0088 km sphere, in about forty places. MODIS's sinusoidal grid is
//! defined on its own sphere (6,371,007.181 m), and a file on that grid keeps it: src/satellite-areas.ts.
//!
//! Metres per degree at a latitude φ, from the ellipsoid's radii of curvature: along the meridian M = a(1 − e²)/W³, across
//! it N cos φ with N = a/W, W = √(1 − e² sin² φ), each times π/180. The area of a cell between two latitudes and two
//! longitudes, exactly: Δλ b²/2 [q(φ₂) − q(φ₁)], q(φ) = sin φ/(1 − e² sin² φ) + atanh(e sin φ)/e, b² = a²(1 − e²).

use libm::{atanh, cos, sin, sqrt};

pub const A: f64 = 6_378_137.0;
pub const F: f64 = 1.0 / 298.257_223_563;
const E2: f64 = F * (2.0 - F);
const RAD: f64 = core::f64::consts::PI / 180.0;

/// Metres in a degree at latitude `lat` (degrees): of longitude, east (0), or of latitude, north (1).
pub fn metres_per_degree(lat: f64, which: u32) -> f64 {
    let s = sin(lat * RAD);
    let w = sqrt(1.0 - E2 * s * s);
    if which == 0 { RAD * A / w * cos(lat * RAD) } else { RAD * A * (1.0 - E2) / (w * w * w) }
}

fn q(lat: f64) -> f64 {
    let s = sin(lat * RAD);
    let e = sqrt(E2);
    s / (1.0 - E2 * s * s) + atanh(e * s) / e
}

/// The area in square metres of the cell between latitudes `south` and `north` and `width` degrees of longitude.
pub fn cell_area(south: f64, north: f64, width: f64) -> f64 {
    let b2 = A * A * (1.0 - E2);
    (width * RAD).abs() * b2 / 2.0 * (q(north) - q(south)).abs()
}

/// THE AREA OF A RING WHOSE EDGES ARE STRAIGHT IN LONGITUDE AND LATITUDE (gis-3, 2026-12-25; the practitioner: "Both"),
/// in square metres on the ellipsoid, counter-clockwise positive, in (−A/2, A/2] where A is the ellipsoid's area.
/// GeoJSON draws an edge straight in longitude and latitude (RFC 7946 §3.1.1), and so do the steps that clip and count
/// inside a polygon; Karney's geodesic area bent the same edges, which on a drawn box 5° wide moves a side 2.6 to 3 km
/// (docs/audits/gis_audit.md, section 6). Along an edge latitude changes evenly with longitude, so its area to the
/// equator is Δλ b²/2 times q's mean over the edge's latitudes, q as `cell_area` has it; the mean is exact for an
/// edge along a parallel and Gauss-Legendre's at 12 points otherwise, q being smooth. A ring round a pole adds the cap.
/// `lonlat` is the ring's vertices as longitude, latitude, longitude, latitude…, closed or not.
pub fn straight_ring_area(lonlat: &[f64]) -> f64 {
    const GL_X: [f64; 12] = [-0.9815606342467192, -0.9041172563704748, -0.7699026741943047, -0.5873179542866175, -0.3678314989981802, -0.12523340851146894, 0.12523340851146894, 0.3678314989981802, 0.5873179542866175, 0.7699026741943047, 0.9041172563704748, 0.9815606342467192];
    const GL_W: [f64; 12] = [0.04717533638651128, 0.10693932599531876, 0.16007832854334636, 0.2031674267230659, 0.2334925365383549, 0.24914704581340297, 0.24914704581340297, 0.2334925365383549, 0.2031674267230659, 0.16007832854334636, 0.10693932599531876, 0.04717533638651128];
    let n = lonlat.len() / 2;
    if n < 3 { return 0.0; }
    let at = |i: usize| (lonlat[2 * i], lonlat[2 * i + 1]);
    let (mut sum, mut turned) = (0.0, 0.0);
    for i in 0..n {
        let (lon1, lat1) = at(i);
        let (lon2, lat2) = at((i + 1) % n);
        let mut dlon = lon2 - lon1;
        if dlon > 180.0 { dlon -= 360.0 } else if dlon <= -180.0 { dlon += 360.0 }
        if dlon == 0.0 { continue; }
        let mean = if lat1 == lat2 { q(lat1) } else {
            let (mid, half) = ((lat1 + lat2) / 2.0, (lat2 - lat1) / 2.0);
            GL_X.iter().zip(GL_W.iter()).map(|(x, w)| w * q(mid + half * x)).sum::<f64>() / 2.0
        };
        sum += dlon * RAD * mean;
        turned += dlon;
    }
    let half_b2 = A * A * (1.0 - E2) / 2.0;
    let whole = 4.0 * core::f64::consts::PI * half_b2 * q(90.0);
    let winding = libm::round(turned / 360.0);
    let mut area = half_b2 * (2.0 * core::f64::consts::PI * winding * q(90.0) - sum);
    while area > whole / 2.0 { area -= whole }
    while area <= -whole / 2.0 { area += whole }
    area
}

#[unsafe(no_mangle)]
pub extern "C" fn earth_metres_per_degree(lat: f64, which: u32) -> f64 {
    metres_per_degree(lat, which)
}

#[unsafe(no_mangle)]
pub extern "C" fn earth_cell_area(south: f64, north: f64, width: f64) -> f64 {
    cell_area(south, north, width)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_ellipsoid_as_geographiclib_gives_it() {
        // Reference values from GeographicLib 2.2.0's JavaScript (Karney), 2026-12-02: a degree as the geodesic distance
        // over 1e-4 of one, divided by 1e-4, and the ellipsoid's whole area as 4π c².
        let close = |a: f64, b: f64, rel: f64| (a - b).abs() <= rel * b.abs();
        assert!(close(metres_per_degree(0.0, 1), 110_574.275821598, 1e-9));
        assert!(close(metres_per_degree(0.0, 0), 111_319.490793274, 1e-9));
        assert!(close(metres_per_degree(45.0, 1), 111_131.777419936, 1e-9));
        assert!(close(metres_per_degree(45.0, 0), 78_846.8350939731, 1e-9));
        assert!(close(metres_per_degree(89.9, 1), 111_693.976123284, 1e-9));
        assert!(close(metres_per_degree(89.9, 0), 194.942668823522, 1e-6));
        assert!(close(cell_area(-90.0, 90.0, 360.0), 510_065_621_724_088.44, 1e-12));
        // A cell's area is the same however the band is cut.
        let whole = cell_area(10.0, 12.0, 2.0);
        assert!(close(cell_area(10.0, 11.0, 2.0) + cell_area(11.0, 12.0, 2.0), whole, 1e-13));
    }

    // AN EDGE IS STRAIGHT IN LONGITUDE AND LATITUDE (gis-3, 2026-12-25; the practitioner: "Both"), as GeoJSON says
    // (RFC 7946 §3.1.1) and as the clipping and counting steps read it, so a ring's area follows the same edges.
    fn ring(points: &[(f64, f64)]) -> f64 { straight_ring_area(&points.iter().flat_map(|&(x, y)| [x, y]).collect::<Vec<_>>()) }
    fn close(a: f64, b: f64, rel: f64) -> bool { (a - b).abs() <= rel * b.abs().max(1.0) }

    #[test]
    fn a_box_of_parallels_and_meridians_is_its_cell() {
        for (s, n, w, e) in [(0.0, 1.0, 0.0, 1.0), (30.0, 31.0, 0.0, 20.0), (45.0, 46.0, 10.0, 30.0), (-60.0, -59.0, -5.0, 15.0), (60.0, 61.0, 0.0, 20.0)] {
            let ccw = ring(&[(w, s), (e, s), (e, n), (w, n), (w, s)]);
            assert!(close(ccw, cell_area(s, n, e - w), 1e-12), "{s} {n} {w} {e}: {ccw} against {}", cell_area(s, n, e - w));
            // Clockwise is the same area, negative; the closing vertex may be left off.
            assert!(close(ring(&[(w, s), (w, n), (e, n), (e, s)]), -cell_area(s, n, e - w), 1e-12));
        }
    }

    #[test]
    fn a_box_across_180_is_its_cell() {
        let a = ring(&[(170.0, -20.0), (-170.0, -20.0), (-170.0, -10.0), (170.0, -10.0), (170.0, -20.0)]);
        assert!(close(a, cell_area(-20.0, -10.0, 20.0), 1e-12), "{a}");
    }

    #[test]
    fn a_ring_round_a_pole_holds_the_cap() {
        let north: Vec<(f64, f64)> = (0..=36).map(|i| (-180.0 + 10.0 * i as f64, 80.0)).collect();
        assert!(close(ring(&north).abs(), cell_area(80.0, 90.0, 360.0), 1e-12), "{}", ring(&north));
        let south: Vec<(f64, f64)> = (0..=36).map(|i| (180.0 - 10.0 * i as f64, -75.0)).collect();
        assert!(close(ring(&south).abs(), cell_area(-90.0, -75.0, 360.0), 1e-12), "{}", ring(&south));
    }

    #[test]
    fn a_sloping_edge_against_thin_strips() {
        // A triangle under a long sloping edge, against 400,000 strips each a cell from the equator to the edge.
        let t = [(0.0, 0.0), (40.0, 0.0), (40.0, 50.0), (0.0, 0.0)];
        let steps = 400_000;
        let mut strips = 0.0;
        for i in 0..steps {
            let x0 = 40.0 * i as f64 / steps as f64;
            let x1 = 40.0 * (i + 1) as f64 / steps as f64;
            strips += cell_area(0.0, 1.25 * (x0 + x1) / 2.0, x1 - x0);
        }
        assert!(close(ring(&t), strips, 1e-9), "{} against {}", ring(&t), strips);
    }

    #[test]
    fn nothing_is_nothing() {
        assert_eq!(ring(&[]), 0.0);
        assert_eq!(ring(&[(1.0, 1.0)]), 0.0);
        assert_eq!(ring(&[(1.0, 1.0), (2.0, 2.0), (1.0, 1.0)]), 0.0);
    }
}
