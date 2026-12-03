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
}
