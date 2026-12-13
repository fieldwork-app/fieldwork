# Audit — how Fieldwork measures the Earth, against the standards

_Created 2026-12-04 · Updated 2026-12-12_

_Created 2026-12-04_

The practitioner, 2026-12-02: *"There must be some standards for how earth measures are implemented."* This audit
names those standards, says where Fieldwork meets them, and lists where it did not. It follows gis-kernel-6 in
[the kernel audit](kernel-coverage-audit.md), which on 2026-12-02 moved Fieldwork from five sizes of Earth to one.

## The standards

Every source below is open.

| Standard | What it fixes | Source |
| --- | --- | --- |
| WGS84 | The ellipsoid: semi-major axis 6,378,137 m, inverse flattening 298.257223563 | NGA, *World Geodetic System 1984*, NGA.STND.0036_1.0.0_WGS84 (2014), free from NGA, [earth-info.nga.mil](https://earth-info.nga.mil/) (link to the document itself not yet confirmed) |
| EPSG:4326 | WGS84 longitudes and latitudes, **latitude first** | EPSG Geodetic Parameter Dataset, [epsg.org/crs_4326](https://epsg.org/crs_4326/WGS-84.html) |
| OGC CRS84 | The same datum, **longitude first**; the default CRS of GeoJSON and of GeoSPARQL's WKT | [opengis.net/def/crs/OGC/1.3/CRS84](http://www.opengis.net/def/crs/OGC/1.3/CRS84); RFC 7946 §4, [rfc-editor.org/rfc/rfc7946](https://www.rfc-editor.org/rfc/rfc7946#section-4) |
| IOGP Guidance Note 7-2 | The formulas for conversions and projections (Transverse Mercator, UTM) | IOGP Publication 373-7-2, free from IOGP's library, [iogp.org](https://www.iogp.org/) (link to the document itself not yet confirmed) |
| Karney 2013 | Distances, destinations and areas on the ellipsoid, to a few nanometres | C. F. F. Karney, *Algorithms for geodesics*, J. Geodesy 87:43–55, [doi:10.1007/s00190-012-0578-z](https://doi.org/10.1007/s00190-012-0578-z) (open access); GeographicLib |
| GeoSPARQL 1.1 | Geometries as WKT literals, CRS84 unless named; metric lengths and areas in metres | OGC 22-047r1, [docs.ogc.org/is/22-047r1/22-047r1.html](https://docs.ogc.org/is/22-047r1/22-047r1.html) |

Two sources fix their own Earth, and Fieldwork follows them where it reads them:

- **MODIS's sinusoidal grid** is defined on a sphere of 6,371,007.181 m (`src/satellite-areas.ts`).
- **OSMnx**, the guide for street network measures since 2026-12-03, measures a street's length as a haversine between
  its two ends on a sphere of 6,371,009 m. Its source, `osmnx/distance.py`, sets `EARTH_RADIUS_M = 6_371_009`, and
  `add_edge_lengths` uses `great_circle` (read 2026-12-04). Fieldwork follows OSMnx's definitions of network measures
  but not its sphere: the practitioner chose WGS84 for street lengths on 2026-12-04 (earth-7).

## Where Fieldwork meets them

- **The ellipsoid.** `src/earth.ts` and `kernel/src/earth.rs` hold WGS84's two figures. Metres in a degree come from its
  radii of curvature, and a latitude-longitude cell's area is exact on it.
- **Distances, destinations, circles and areas.** These use Karney's geodesics, ported from GeographicLib 2.2.0 into
  `kernel/src/geodesic.rs`. They are held to GeographicLib's figures on 19,504 inverses and 574 rings (gis-kernel-6).
- **Axis order.** Geometries are CRS84, longitude first, and every WKT literal Fieldwork writes names CRS84.
  EPSG:4326 appears only as the CRS a raster file declares, where a GeoTIFF's model space is longitude first.
- **UTM.** `src/utm.ts` uses WGS84's figures. Lab checks 01, 06 and 24 hold its projections to PROJ.

## Findings

| Finding | What was found | State |
| --- | --- | --- |
| earth-1 | Street network's Preview gave the network's total length as a haversine on a 6,371 km sphere between each street's ends (`src/network-preview.ts`), short wherever a street bends. | Fixed 2026-12-04: the total is the streets' own lengths. `tests/earth-measure-standards.test.mjs` failed first. |
| earth-2 | How far a study area reaches past a raster was 111.32 km a degree, a sphere's (`src/raster.ts`). | Fixed 2026-12-04: WGS84's metres in a degree. Same test file, failed first. |
| earth-3 | Calculate area's manual page still said Turf's sphere of 6,371,008.8 m. | Fixed 2026-12-04, drafted for the practitioner's review. |
| earth-4 | Geometry buffer's receipt said "Turf local buffer" for a point, drawn on the WGS84 geodesic since 2026-12-02. | Fixed 2026-12-04: the receipt names the method used, geodesic for a point, Turf on a sphere for a line or area. `tests/buffer-point.test.mjs` failed first. |
| earth-5 | The lab fixture exporter declared the old models. The area fixture said "WGS84 geodesic" in one field and "sphere of 6,371,008.8 m" in two others. The buffer fixture named Turf's projection. The deduplication fixture said haversine. | Fixed 2026-12-04 in `scripts/export-validation-fixture.mjs`. |
| earth-6 | Lab checks 05, 17 and 46 still held Fieldwork to a sphere, and re-exported they diverged: areas by 0.21% to 0.57%, a buffer's corners 1.58 m short of 500 m on the sphere, the scan's circles. The kernel audit had said this would happen. | Fixed 2026-12-04, validation-lab PR #4. All three agree on WGS84 through pyproj's Geod (GeographicLib). Check 26's distance criterion went from 1% to 1e-9 relative and agrees to 3e-12. |
| earth-7 | **Street lengths were on a sphere.** The street engine (Graphways, `vendor/street-engine.wasm`) measures each street on a sphere of 6,371,000 m: its constant appears 29 times in the binary, and no WGS84 figure appears. OSMnx uses a sphere of 6,371,009 m. The download from Overpass measured each segment as a haversine on a 6,371,008.8 m
sphere (`src/street-network.ts`), missed by the first search because it was written as the diameter, 12,742,017.6.
Travel distances, catchments, isochrones and snapping read these lengths. | Decided by the practitioner 2026-12-04: WGS84. Fixed that day: each length the engine gives is scaled by the WGS84 geodesic over its sphere's haversine between the street's ends, so a bend it measured is kept (`src/street-engine.ts`); a downloaded
segment, one straight run, is the geodesic itself. `tests/earth-measure-standards.test.mjs` failed first. A GraphML file's lengths stay as the file gives them: Soho's match a sphere to 0.003%, 0.11% above the ellipsoid, and are the file's. The lab's network checks against OSMnx are to convert its lengths. Cost: 4.3 s more on 3.75 million streets ([gains](efficiency-and-effectiveness-gains.md)). |
| earth-8 | Turf buffers a line or an area on a sphere (Geometry buffer for lines and areas, the catchment corridor, country margins). | **Fixed 2026-12-11.** `src/geodesic-buffer.ts` widens the shape as Turf did, with JSTS in an azimuthal equidistant projection about the bounding box's centre, but that projection is the WGS84 ellipsoid's (GeographicLib's definition, Karney's geodesics in the kernel), not a sphere's. Used by Geometry buffer, the isochrone's network buffer, the street extract's margin and the candidate countries' margin; `@turf/buffer` is no longer imported. A line buffered by 1,000 m at 60° north lies within 0.05% of the distance on the ellipsoid; Turf's was 0.364% off (tests/buffer-point.test.mjs, failed first). Not established: the projection still stretches sideways away from its centre, as Turf's did, so a buffer of a shape hundreds of kilometres across is not held to 0.05% by this test. |
| earth-9 | `npm run audit:metres` (experiment 101) fails: it imports `old-naledi.js`, retired. | **Fixed 2026-12-11.** Point grid is measured where the retired samples were, and the conversion column names what each site does now. All eight sites are within 0.04% of a Vincenty geodesic at four latitudes; Point grid's 500 m spacing is the widest, −0.02% to 0.04%. tests/audit-metres-runs.test.mjs failed first. |
| earth-10 | A buffer of a line or an area is drawn in one azimuthal equidistant projection about the shape's centre (`src/geodesic-buffer.ts`), which keeps distances true only from that centre. Found pushing `MAX_BUFFER_M` (0.228, 2026-12-12): the edge's distance from the input, every vertex measured on the WGS84 geodesic, the input densified to 5 km first. A 600 km line near the equator: within 0.03% at 50 km to 1,000 km. Lisbon to Moscow (about 4,000 km): −1.8% at every radius from 50 km to 2,000 km. Cape Town to Cairo (about 7,200 km): −5.3% at every radius, a 50 km buffer 47.4 km wide in places. The error follows the shape's extent, not the radius, and is inside the cap in force. | **Fixed 2026-12-12.** A shape reaching more than 100 km from its middle is cut along its lines (an area's boundary, every ring) into pieces of at most 200 km, edges longer than that cut straight in longitude and latitude as GeoJSON draws them. Each piece is buffered about its own centre, and the pieces are unioned in the kernel; an area is joined with them, or, for a negative distance, narrowed by them (a new `difference_run`, i_overlay's Difference). Measured against the line densified to 1 km, every edge vertex on the geodesic: Cape Town to Cairo −5.26% before, within 0.01% after, at 50 km, 500 km and 2,000 km; Lisbon to Moscow −1.83% before, within 0.01% after; a 5,000 km quadrilateral at ±50 km within 0.5% (the test's bound). Smaller shapes take the old path unchanged. Cost: Cape Town to Cairo at 50 km 27 ms before, 36 ms after; the quadrilateral 16 ms before, 42 ms after. tests/a-long-shape-is-buffered-true-along-its-length.test.mjs failed first (four of five). Not established: the poles, where pieces are not cut differently; a piece's own error at 200 km, inferred from the 600 km line's 0.04%, not measured separately. |

**Not a finding.** The nearest satellite pixel is found by comparing latitude-scaled degrees
(`src/satellite-pixels.ts`, `src/satellite-read.ts`). This ranks pixels within one tile, where the order matches the
geodesic's, and it reports no distance. Drawing code that scales longitude by the cosine of latitude sets a figure's
proportions and measures nothing.

**Not adopted.** GeoSPARQL 1.1 has `geo:hasMetricArea` and `geo:hasMetricLength`, in metres. Fieldwork states its
areas and lengths with its own terms, with a QUDT unit. Moving to GeoSPARQL's terms would be an ontology change, not a
measure, and is left to the ontology's own audits.
