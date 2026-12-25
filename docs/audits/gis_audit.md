# GIS, geodesy, spatial-analysis, and cartography audit of Fieldwork

_Created 2026-12-18 · Updated 2026-12-25_

**Status:** an audit, not a disposition. Nothing is built, gated, renamed, or scheduled by this document. Every coordinate
reference rule, ellipsoidal algorithm, vector/raster reader, routing model, geoprivacy kernel, and cartographic rule cited
below was read directly from `src/`, `kernel/src/`, `index.html`, and existing spatial audits on 2026-12-18. Any numeric
threshold or ceiling mentioned in a recommendation below requires a practitioner decision and an empirical measurement
before adoption.

The practitioner, 2026-12-18: *"One more audit from a GIS expert perspective. Can you do this?"* and *"Yes to write up
yes to commit."*

---

## 1. Scope of the spatial and cartographic surface audited

Across Fieldwork's `65` live widgets (`13` Sources, `18` Spatial operations, `1` Comparisons and checks, `5` Semantic
reasoning, `11` Epidemiology, `13` Summaries, `4` Outputs; `docs/widget-names.md`), spatial computation and cartographic
rendering span twelve Rust WebAssembly modules in `kernel/src/`, over forty TypeScript modules in `src/`, and the
Graphways `.osm.pbf` WebAssembly street engine (`vendor/street-engine.wasm`):

| GIS subsystem | Primary files inspected | Standards & external oracles |
| --- | --- | --- |
| **Geodesy & Earth model** | `src/earth.ts`, `kernel/src/earth.rs`, `kernel/src/geodesic.rs`, `src/geodesic-buffer.ts` | WGS84 (`NGA.STND.0036_1.0.0_WGS84`), Karney (2013) / GeographicLib 2.2.0 (`pyproj.Geod`); [earth-measure-standards.md](earth-measure-standards.md) |
| **CRS, projections & antimeridian** | `src/metric-crs.ts`, `src/reproject.ts`, `src/study-area.ts` | OGC `CRS84`, `EPSG:4326`, `EPSG:32601..32660` / `32701..32760`, IOGP Guidance Note 7-2, RFC 7946 §4 & §5.2, GeoSPARQL 1.1; [antimeridian-study-areas.md](antimeridian-study-areas.md) |
| **Vector I/O & topology** | `src/input-data-ui.ts`, `src/polygon-input-ui.ts`, `src/line-input-ui.ts`, `src/geopackage-polygons.ts`, `src/gps-import.ts`, `kernel/src/overlap.rs`, `kernel/src/union.rs`, `kernel/src/hull.rs`, `kernel/src/nearest.rs` | RFC 7946 GeoJSON, OGC GeoPackage 1.3 (`sql.js` + WKB), GPX 1.1, KML/KMZ, `i_overlay` planar Boolean operations |
| **Rasters, EO & zonal statistics** | `src/raster.ts`, `src/sample-raster.ts`, `src/raster-areas.ts`, `kernel/src/zonal.rs`, `kernel/src/cells.rs`, `src/contour-lines.ts` | OGC GeoTIFF / COG HTTP Range, `EPSG:4326` & `EPSG:3857`, `PixelIsArea` vs. `PixelIsPoint`, `rasterio` / GDAL |
| **Street networks & accessibility** | `src/catchments.ts`, `src/street-engine.ts`, `src/street-network.ts`, `src/street-routes.ts`, `kernel/src/travel_time.rs` | OpenStreetMap `.osm.pbf` / Overpass / GraphML, Graphways WASM, OSMnx 2.2.0 (Check 69) |
| **Georeferencing, geoprivacy & spatial stats** | `src/georeference.ts`, `src/geoprivacy.ts`, `kernel/src/donut.rs`, `kernel/src/moran.rs`, `kernel/src/scan.rs` | ESRI/GDAL 6-parameter world files, Uber H3 (`h3-js`), Anselin LISA (`moran.rs`), Kulldorff space-time permutation scan (`scan.rs`) |
| **Cartography, basemaps & conformance** | `src/map-output.ts`, `src/static-map.ts`, `src/catchment-map.ts`, `src/basemaps.ts`, `src/tile-extract.ts`, `src/presentation.ts`, `src/map-conformance.ts` | WCAG 2.2 SC 1.4.3 / 1.4.11, W3C EARL, Okabe–Ito & ColorBrewer, Protomaps `PMTiles`, Natural Earth 1:110m; [256-science-and-art-both-done-well.md](../experiments/256-science-and-art-both-done-well.md) |

---

## 2. Eight GIS and geodesy strengths

Evaluated against desktop GIS suites (QGIS, ArcGIS Pro, GRASS) and web-GIS libraries (`Turf.js`, `Leaflet`, `Mapbox`,
`OSMnx`), Fieldwork gets eight foundational geospatial engineering decisions remarkably right:

1. **One authoritative WGS84 ellipsoid across distances, polygon areas, street lengths, and wide-extent buffers (`src/earth.ts:11-53`, `kernel/src/geodesic.rs`, `src/geodesic-buffer.ts`):**
   Web-GIS tools routinely mix three or four spherical radii (`6,371,000 m`, `6,371,008.8 m`, `6,371,009 m`) with Web
   Mercator distortion. Fieldwork runs Karney's (2013) GeographicLib 2.2.0 geodesic inverse, direct, and polygon-area
   algorithms in Rust/WASM (`19,504` inverses and `574` rings verified against `pyproj.Geod`), rescales Graphways'
   spherical street edges by each edge's WGS84 geodesic ratio (`earth-7`), and cuts `> 200 km` line and area buffers into
   local WGS84 azimuthal-equidistant pieces unioned in `kernel/src/union.rs` (`earth-8`, `earth-10` — holding a `7,200 km`
   Cape Town–Cairo buffer within `0.01%` of the true ellipsoidal distance).
2. **Explicit axis-order separation (`OGC:CRS84` vs. `EPSG:4326`) and single-projection-per-workflow enforcement (`src/metric-crs.ts:47-88`, `src/reproject.ts:30-96`):**
   Internal vector coordinates are strictly longitude-first `OGC:CRS84` with standard OGC IRIs emitted in GeoSPARQL WKT
   literals (`http://www.opengis.net/def/crs/OGC/1.3/CRS84`). `reproject.ts` enforces a `±6°` UTM zone guard and a
   `0.01 m` ground-metre round-trip tolerance (`ROUND_TRIP_TOLERANCE_M`, `src/reproject.ts:10, 48, 95`), while
   `workflowMetricCRS()` (`src/metric-crs.ts:75-88`) refuses any workflow whose metric steps declare different UTM zones
   (preventing the measured `0.58%` inter-zone area discrepancy on Gaborone).
3. **RFC 7946 §5.2 antimeridian (`±180°`) extent arithmetic (`src/study-area.ts`, [antimeridian-study-areas.md](antimeridian-study-areas.md)):**
   `geometryExtent`, two-box Overpass request splitting, and circular directional longitude averaging prevent study areas
   in Fiji, New Zealand, Kiribati, Alaska, and eastern Russia from expanding into `360°` world-wrapping envelopes during
   street downloads, UTM zone selection, and Voronoi clipping.
4. **Topological validity gating before additive spatial summaries (`kernel/src/overlap.rs:1-82`):**
   Before Fieldwork sums polygon areas or zonal totals across multi-part outlines, `overlap_run` checks five topological
   faults — self-crossing rings, backtrack spikes, holes outside shells, overlapping holes, and overlapping parts — using
   latitude-band ring indexing so messy administrative polygons cannot silently double-count ground or population.
5. **Streaming national-scale raster and EO processing inside a browser tab (`src/raster.ts:14-115`, `kernel/src/zonal.rs:1-15`, `src/sample-raster.ts:51-114`):**
   Fieldwork reads remote Cloud-Optimized GeoTIFFs via HTTP Range requests, honours internal overview pyramids, separates
   `PixelIsArea` from `PixelIsPoint` registration (offering 4-cell bilinear interpolation that matches PROJ on `EGM2008`
   geoid grids, `src/sample-raster.ts:7-12, 53-62`), maps `EPSG:3857` Web Mercator rasters onto geographic windows,
   mosaics side-by-side tiles while counting `differingCells` (`src/raster.ts:77-81`), and streams 3-pass strip zonal
   statistics in `kernel/src/zonal.rs` to compute **exact medians** over `519M`-cell (`4.2 GB`) national grids.
6. **Physically honest 3-leg street accessibility (`D1 + D2 + D3`) and client-side `.osm.pbf` extraction (`src/catchments.ts:555-600`, `src/street-engine.ts`):**
   `Network isochrone` models `D1` (off-road access walk), `D2` (directed street routing with posted/class speeds and
   directional `2 s` traffic-signal delays, verified against OSMnx in Validation Lab Check 69), and `D3` (remaining-budget
   tapered walk off the network `min(bufferM, remaining)`, rather than a constant aesthetic halo that overclaims ground at
   route tips), buffered in balanced batches of `25` (`+21 MB` heap vs. `+4.6 GB`).
7. **Human-checkable archival map georeferencing (`src/georeference.ts:1-87`):**
   Supports `shift` (1 GCP), `north-up` (2+ GCPs), and `affine` (3+ GCPs) least-squares world-file fitting with east/north
   ground-metre residuals, leave-one-out `expectedFromOthers` outlier prediction, sequential `errorHistory` convergence,
   and physical sheet pixel-scale / rotation angle diagnostics across up to four layered historical plates.
8. **Executable cartographic conformance in N3 receipts (`src/map-conformance.ts:81-118`) and rich thematic classification (`src/presentation.ts:96-105, 455-555`):**
   Every map records W3C EARL conformance assertions for WCAG 2.2 text/mark contrast, Okabe–Ito colourblind safety,
   neutral missing-data fills, legend completeness, Buckley projection-aware orientation/scale rules, and ODbL credits,
   alongside `quantile`, `equal-interval`, policy/manual `at` breaks, zero-centred `diverging` ramps, GDAL 315°/45°
   hillshade, and labelled brown index contours.

---

## 3. Ten GIS, spatial-analysis, and cartographic weaknesses (`gis-1` to `gis-10`)

### `gis-1` — Missing Esri Shapefile (`.shp` / `.zip`) reader and asymmetric vector format support across the four spatial inputs
- **Evidence:**
  - Zero Shapefile (`.shp`/`.dbf`/`.shx`/`.prj` archive) reader exists in `src/`.
  - Accepted formats differ across Fieldwork's four vector input surfaces:
    - `Point data` (`src/input-data-ui.ts:144`): `.csv`, `.xlsx`, `.gpkg`, `.geojson`/`.json`, `.gpx`, `.kml`/`.kmz`.
    - `Polygon layer` (`src/polygon-input-ui.ts:189, 210`): `.geojson`/`.json`, `.gpkg`, `.pbf`/`.osm.pbf` — **no `.kml`/`.kmz`**.
    - `Line layer` (`src/line-input-ui.ts:230`): `.gpx`, `.kml`/`.kmz`, `.geojson`/`.json` — **no `.gpkg` or `.osm.pbf`**
      (even though `src/wkb.ts` already decodes `LineString` and `MultiLineString` WKB geometries).
    - `Study area -> Use a boundary file you already have` (`index.html:85`): **`.geojson`/`.json` only** — refusing
      `.gpkg` even though `src/geopackage-polygons.ts` already reads polygon GeoPackages.
- **Field GIS impact:** Zipped Esri Shapefiles remain the predominant boundary, health-zone, and facility deliverable from
  ministries of health, national census bureaus, GADM, and UN/HDX portals; field outbreak perimeters drawn in Google Earth
  arrive as polygon `.kml`/`.kmz`; and hydrological/road layers in national GIS packs arrive as `.gpkg` line tables.
- **Recommendation:** Add a bounded, `.prj`-mandatory zipped Shapefile reader (`.shp` + `.dbf` + `.prj`, refusing
  projected files whose `.prj` cannot be resolved rather than guessing WGS84) shared across all four inputs, and bring
  `.gpkg` to `Study area` and `Line layer` plus polygon `.kml`/`.kmz` to `Polygon layer` and `Study area`.

### `gis-2` — Narrow CRS and datum support (`WGS84`/`CRS84`, `WGS84 UTM` on vectors, and `EPSG:4326`/`EPSG:3857` only on rasters)
- **Evidence:**
  - `src/reproject.ts:1-2` (*"One datum only. No datum shift"*) and `src/metric-crs.ts:114-120` (`utmFromEPSGCode`) accept
    only `OGC:CRS84` / `EPSG:4326` and `EPSG:32601..32660` / `32701..32760` (`WGS84 UTM`).
  - `src/raster.ts:110-112` restricts `Raster input` to **`EPSG:4326` and `EPSG:3857` only**, and `src/sample-raster.ts:93`
    throws unless `grid.metadata.crs === 'EPSG:4326'`.
- **Field GIS impact:**
  1. **Refusal of `WGS84 UTM` GeoTIFFs (`EPSG:326xx` / `327xx`):** Sentinel-2 L2A, Landsat Collection 2, and local drone/
     flood-model rasters are natively distributed in `WGS84 UTM` — the exact projected CRS family Fieldwork's vector steps
     already understand, yet `Raster input` refuses them!
  2. **Refusal of equal-area global population grids and regional datums:** Native GHS-POP (`World Mollweide ESRI:54009`),
     European LAEA (`EPSG:3035`), CONUS Albers (`EPSG:5070`), and government files in regional datums (`NAD83`
     `EPSG:269xx`, `ETRS89` `EPSG:258xx`, `SIRGAS 2000` `EPSG:319xx`, East African `Arc 1960` `EPSG:21035..21037`,
     Philippine `PRS92` `EPSG:3121..3125` — which sits ~200 m off WGS84 if mislabelled — and British National Grid
     `EPSG:27700`) must all be pre-converted in external desktop GIS before Fieldwork can open them.
- **Recommendation:**
  1. Support **`WGS84 UTM` (`EPSG:32601..32660` / `32701..32760`) GeoTIFFs** in `Raster input` and `Sample a raster` by
     projecting vector query coordinates/rings into the raster's native UTM grid (avoiding lossy raster resampling).
  2. Add a curated, Offline-bundled EPSG definition table for high-frequency public-health national grids and equal-area
     projections (`Mollweide`, `LAEA`, `Albers`) plus explicit 7-parameter Helmert datum transforms in `proj4`, recording
     the transform parameters and stated positional accuracy in the N3 receipt.

### `gis-3` — Planar degree-space (`CRS84` Cartesian `lon, lat`) polygon clipping, intersection, and point-in-polygon vs. ellipsoidal geodesics
- **Evidence:** `clipPolygons` (`src/catchments.ts:547-549`: *"Clipped in CRS84 coordinate space"*),
  `summarize_points_to_polygon` (`src/metric-crs.ts:44-47`: *"intersect and count on longitude and latitude directly"*),
  and `where_in` (`kernel/src/overlap.rs:59-73`) treat polygon edges as straight segments in Cartesian `(lon, lat)`
  degrees, whereas `polygonAreaM2` (`src/earth.ts:38-53` -> `kernel/src/geodesic.rs`) integrates polygon area assuming
  edges are **WGS84 geodesics**.
- **GIS hazard:** On densely digitized boundaries (`< 1 km` vertex spacing), Cartesian `(lon, lat)` segments and geodesics
  agree within centimetres. On **drawn bounding boxes or long sparsely-digitized east–west borders (`> 100 km`) at
  mid-to-high latitudes**, a line of constant latitude in `CRS84` deviates north/south from the WGS84 geodesic by hundreds
  of metres to several kilometres — so `Clip polygons` and `Summarize points to polygons` include/exclude points along the
  parallel while `Calculate area` measures the curved geodesic polygon.
- **Recommendation:** Densify polygon edges longer than a chosen geodesic spacing threshold (to be decided and measured)
  along the WGS84 geodesic (`destination` / `geodesic_direct`) before planar Boolean overlay, or project overlays into a
  local equal-area / azimuthal frame so topological containment and ellipsoidal area share identical boundaries.

### `gis-4` — Centre-of-cell-only zonal raster attribution (`kernel/src/zonal.rs:5-7`) and single-band-only GeoTIFF input (`src/raster.ts:108`)
- **Evidence:**
  - `kernel/src/zonal.rs:5-7` assigns a cell to a polygon strictly when the cell's centre (`x = c + 0.5, y = r + 0.5`)
    lies inside or on the outline (matching `rasterio` `all_touched=False`).
  - `src/raster.ts:108` refuses any GeoTIFF with `samplesPerPixel !== 1` (*"Choose a single-band GeoTIFF. Multi-band
    selection is not implemented yet"*).
- **GIS hazard:**
  1. When aggregating moderate-resolution environmental and climate grids (`1`–`10 km`: `MODIS` `1 km`, `CHIRPS` rainfall
     `~5.5 km`, `Sentinel-5P`, `ERA5` `~9`–`25 km`) over urban wards, small islands, or narrow buffer corridors,
     polygons smaller than or falling between cell centres receive **`0` cells (`noData`)** despite overlapping valid
     pixels, and boundary cells receive binary `0/1` weight instead of their true spherical overlap fraction.
  2. Multi-band satellite deliveries (e.g., 2- to 12-band analytical GeoTIFF stacks) cannot be opened without splitting
     bands externally, and Fieldwork has no two-band / two-raster map-algebra step (`NDVI`, flood difference, anomaly).
- **Recommendation:**
  1. Add an **`Area-weighted fractional pixel coverage`** option (computing polygon-cell sub-intersection weights scaled
     by `earth_cell_area`, checked against Python `exactextract` in Validation Lab) alongside `Cell centre` in `Sample a
     raster` over areas.
  2. Add a band selector (`Band 1..N`) in `Raster input` and a lightweight two-band / two-raster normalized-difference and
     arithmetic step.

### `gis-5` — Missing core public-health spatial operations (point-enriching spatial join, dissolve-by-attribute, areal/dasymetric interpolation, KDE) and `Voronoi`'s `50 km` extent limit
- **Evidence:**
  1. **No point-preserving spatial join:** `Summarize points to polygons` aggregates points *up* into polygon counts,
     leaving no step that tags each **individual case point** in a line list with the attributes of the polygon it falls
     inside (`health_zone`, `flood_stratum`, `isochrone_band`) so the enriched case table can flow into `Two-by-two table`
     or `Regression`.
  2. **No polygon `Dissolve by attribute`:** `Combine areas` unions every feature into a single outline; analysts cannot
     dissolve `ADM3` communes into `ADM2` health districts by a grouping column while summing population denominators.
  3. **No areal or dasymetric population redistribution:** Health-facility catchment polygons and `Network isochrone`
     zones rarely align with census administrative units; apportioning census population from source polygons to target
     catchments (by overlap area or weighted by a `WorldPop` raster) is not directly supported.
  4. **No continuous intensity surface (`Kernel Density Estimation` / Spatial Empirical Bayes rate smoothing).**
  5. **`Voronoi` `50 km` hard extent cap (`src/catchments.ts:541`):** `voronoi` throws whenever the study-area diagonal
     exceeds `50,000 m`, preventing district- or province-scale hospital Thiessen catchment comparisons.
- **Recommendation:** Prioritize (1) a **Point-in-Polygon attribute join** option (or step), (2) **`Dissolve by column`**
  on polygon layers using `kernel/src/union.rs`, (3) **polygon-to-polygon areal / raster-dasymetric apportionment**, and
  (4) replacing `voronoi`'s fixed `50 km` planar UTM box refusal with spherical/ellipsoidal Voronoi or equal-area regional
  projection (with any remaining extent ceiling measured and decided by the practitioner).

### `gis-6` — Street-network routing realism gaps in LMIC and disaster-response settings
- **Evidence:** `src/catchments.ts:26, 45` supports `'walking'` and `'driving'` modes with dry-weather posted/class speeds
  and `2 s` signal delays (`src/street-engine.ts`), without:
  1. **Road-surface and seasonal degradation** (`surface=unpaved|dirt|sand|mud`, `smoothness=*`, `tracktype=*`), which
     dominate rural ambulance and outreach travel times in rainy-season outbreak responses;
  2. **Terrain slope impedance** (coupling a DEM raster to street edges via **Tobler's 1993 hiking function** for walking
     catchments in mountainous districts);
  3. **Dynamic barrier / closure inputs** (passing a flood-extent polygon or broken-bridge point layer into `Network
     isochrone` / `Measure distance` to measure lost clinic reachability);
  4. **Multi-cutoff concentric isochrone bands** (e.g., `15`, `30`, `60`, and `120` minutes in a single pass with non-
     overlapping ring/cumulative options).
- **Recommendation:** Expose optional **barrier geometry exclusion** and **multi-threshold travel bands** on `Network
  isochrone` first (reusing one Dijkstra search per origin), followed by OSM `surface=*` speed multipliers and optional
  DEM-derived Tobler walking speeds.

### `gis-7` — Radial-uniform (`f(x, y) ∝ 1/r`) rather than areal-uniform donut geomasking (`kernel/src/donut.rs:41`), uncontained water/border displacement, and missing Lab check
- **Evidence:** `kernel/src/donut.rs:40-44` draws `angle = 2 * pi * random()` and `distance = inner + (outer - inner) * random()`,
  then projects along `geodesic_direct`.
- **Geoprivacy & GIS impact:**
  1. **Inner-ring density concentration:** Because annular area grows as $2\pi r \, dr$, drawing radius $r$ uniformly on
     $[a, b]$ yields areal probability density $f(x, y) = \frac{1}{2\pi r (b - a)} \propto 1/r$ rather than a uniform
     spatial distribution over the ring ($r = \sqrt{a^2 + u(b^2 - a^2)}$, Hampton et al. 2010, *Int J Health Geogr* 9:56,
     Eq. 3). For a `50`–`500 m` donut, areal probability density at the inner `50 m` boundary is **`10×` higher** than at
     `500 m`, concentrating masked points closer to true household coordinates than an areal-uniform ring implies.
  2. **Geographic & administrative leakage:** `donut_run` takes no containing polygon, so shoreline or border households
     are routinely displaced into rivers/lakes/oceans or across administrative boundaries (altering district counts if
     re-aggregated, and shrinking the true feasible candidate set for an adversary).
  3. **Verification gap (`lab-4`):** `donut_geomask` has no Validation Lab check. *Corrected 2026-12-18 in the
     validation pass below: it is not the only Rust kernel estimator without one.* `npm run validate:check-coverage`
     reports **45 of 53 computing widgets checked, 8 awaiting** — `clip_points_to_area`, `donut_geomask`,
     `isochrone`, `line_input`, `point_grid`, `polygon_input`, `table_input`, `travel_over_ground` — of which
     `isochrone` and `travel_over_ground` also compute in Rust. What is true of `donut_geomask` alone among them is
     that it is a **geoprivacy** estimator, so an unverified draw is a disclosure risk rather than a wrong number.
- **Recommendation:** Offer **`Uniform over ring area`** ($r = \sqrt{a^2 + u(b^2 - a^2)}$) alongside `Uniform in distance`,
  accept an optional **containing boundary** (`Study area` or source polygon) via deterministic seeded rejection sampling,
  and add Validation Lab Check 79 verifying annular bounds, areal uniformity ($\chi^2$ / KS test), and geodesic distances.

### `gis-8` — Unwrapped antimeridian (`±180°`) rendering and `tile-extract` bounds bug, plus missing equal-area projection on continental/global static maps
- **Evidence:**
  1. [antimeridian-study-areas.md](antimeridian-study-areas.md) (`lines 50-52`) notes that `unwrapped()` exists in
     `src/study-area.ts` yet none of the three map renderers uses it, drawing Fiji or New Zealand split across the far
     left and far right edges of a `360°` world view.
  2. `drawnBounds` in `src/tile-extract.ts:49-57` computes `Math.min(west, lon)` and `Math.max(east, lon)` directly over
     raw `-180..180` coordinates instead of calling `geometryExtent` / `extentBoxes` — so importing offline `PMTiles` for
     a study area crossing `180°` sweeps a `360°` band around the entire planet!
  3. Static thematic maps use single-cosine equirectangular projection ([256-science-and-art-both-done-well.md](../experiments/256-science-and-art-both-done-well.md),
     `line 73`), with **no equal-area projection option** (`Equal Earth` or `Lambert Azimuthal Equal-Area`) for
     continental or global choropleths (such as Pan-African HIV drug resistance spanning `37° N` to `35° S`).
- **Recommendation:** Fix `drawnBounds` (`src/tile-extract.ts:49`) to use `extentBoxes` across `±180°`; wire `unwrapped`
  into the static and interactive map renderers when `west > east`; and offer an **Equal Earth / Lambert Azimuthal
  Equal-Area** projection option on static thematic maps when a study area spans continental latitudes.

### `gis-9` — Offline city-scale static basemap gap (`tile-extract` capped at zoom `11` and interactive-only) and open cartographic conformance checks (`S2`, `S5(b)`)
- **Evidence:**
  1. Fieldwork already integrates Protomaps `PMTiles` (`src/tile-extract.ts:1-18`), **but** `TILE_MAX_ZOOMS` caps imports
     at zoom `8..11` (`~76 m/px`, regional scale rather than `z13..15` street/ward scale), `tile-extract` is classified in
     `VECTOR_BASEMAP_CHOICES` (`src/basemaps.ts:29, 58`) so **static SVG/PNG publication figures cannot render it**,
     bundled `natural-earth-110m` is restricted to static figures `>= 50 km` (`src/basemaps.ts:54, 64`), and there is no
     local `.pmtiles` file picker for air-gapped USB distribution. Consequently, an **offline static map of a city or
     district outbreak (`< 50 km`)** has no offline contextual basemap unless a raster `map_image_input` is attached.
  2. While `0.231` added `equal-interval`, policy `at`, and zero-centred `diverging` polygon classing (`src/presentation.ts:99`),
     two cartographic safeguards from [256-science-and-art-both-done-well.md](../experiments/256-science-and-art-both-done-well.md)
     remain open: **small-denominator / wide-CI uncertainty cues on polygons (`S2`)** and a `src/map-conformance.ts`
     warning when **raw counts (rather than rates, shares, or densities) are shaded as a polygon choropleth (`S5(b)`)**.
- **Recommendation:** Allow local `.pmtiles` file loading and city-scale zoom extracts (with measured byte disclosure
  before download), render simplified vector `PMTiles` water/land/major-road layers into static SVG figures when offline,
  and add `RawCountOnChoropleth` (`S5(b)`) + optional low-denominator polygon hatching (`S2`) to `Map` and
  `src/map-conformance.ts`.

### `gis-10` — Asymmetric OGC spatial export (no `.gpkg` out) and affine-only historical sheet georeferencing (`src/georeference.ts:28`)
- **Evidence:**
  1. Fieldwork imports multi-layer OGC GeoPackages via `sql.js` + WKB (`src/geopackage-polygons.ts`), yet exports vector
     results only as single-layer `CRS84` GeoJSON (`index.html:48`), not as **CRS-tagged OGC GeoPackage (`.gpkg`)** files
     containing geometry + typed numeric/date attributes + provenance table for handoff to QGIS, ArcGIS, or WHO GIS teams.
  2. `src/georeference.ts:28` offers `shift`, `north-up`, and 6-parameter `affine` world files. Nonlinearly warped parish
     sheets, folded paper maps, or oblique aerial/drone photos with `>= 4`–`6` control points cannot use projective
     homography (`8`-parameter) or thin-plate-spline (TPS) warping.
- **Recommendation:** Add `Download GeoPackage (.gpkg)` (via already-bundled `sql.js` + WKB writer) for vector/map outputs,
  and add an optional 4+-point projective homography / TPS warp mode in `Georeferenced map image` when `affine` residuals
  (`rmsM`) remain high due to paper distortion or camera tilt.

---

## 4. Prioritized GIS remediation roadmap

| Priority & ID | Subsystem | GIS / public-health vulnerability | Concrete recommendation | Reference standard / oracle |
| --- | --- | --- | --- | --- |
| **1 · `gis-2` (UTM rasters) & `gis-1`** | Vector & Raster I/O | `WGS84 UTM` (`EPSG:326xx/327xx`) GeoTIFFs and `.zip` Shapefiles refused; asymmetric `.gpkg`/`.kml` across inputs | Support `WGS84 UTM` GeoTIFFs in `Raster input` / `Sample a raster` without pixel resampling; add `.prj`-checked `.zip` Shapefile reader & unify `.gpkg`/`.kml` across all 4 spatial inputs | OGC GeoTIFF 1.1, OGC GeoPackage 1.3, GDAL / `pyproj` |
| **2 · `gis-5` (spatial join & dissolve)** | Vector GIS Ops | Cannot tag case points with containing polygon attributes or dissolve polygons by column; `Voronoi` hard-capped at `50 km` | Add Point-in-Polygon attribute join, `Dissolve by column` (`union.rs`), polygon-to-polygon areal/dasymetric population apportionment, and wide-extent spherical/equal-area Voronoi | PostGIS `ST_Intersects` / `ST_Union`, Python `geopandas` / `tobler` |
| **3 · `gis-4`** | Raster & Zonal | Centre-only zonal stats drop small wards/buffers on `1`–`10 km` grids; single-band GeoTIFF limit | Add `Area-weighted fractional coverage` (`earth_cell_area`-weighted) to zonal `Sample a raster`; add multi-band selector & two-band normalized-difference/algebra step | `exactextract` (`exactextractr`), `rasterio` |
| **4 · `gis-7`** | Geoprivacy | Radial-uniform donut (`f ∝ 1/r`, up to `10×` inner concentration), water/border leakage, and no Lab check | Add `Uniform over ring area` ($\sqrt{a^2 + u(b^2 - a^2)}$, Hampton et al. 2010), optional containing-polygon constraint, and Validation Lab Check 79 | Hampton et al. (2010) Eq. 3, `pyproj.Geod`, `scipy.stats.kstest` |
| **5 · `gis-3` & `gis-8`** | Geodesy & Projections | Planar `CRS84` clipping on long edges; `tile-extract` `drawnBounds` breaks across `±180°`; split `±180°` maps; no equal-area continental static map | Geodesic edge densification before `CRS84` overlay; fix `drawnBounds` with `extentBoxes`; apply `unwrapped` on maps; add Equal Earth / LAEA static projection option | RFC 7946 §3.1.1 & §5.2, Karney (2013), `PROJ` `+proj=eqearth` |
| **6 · `gis-9`** | Cartography & Offline Ground | No offline static city basemap (`< 50 km`); no raw-count choropleth check (`S5(b)`) or low-`n` polygon hatching (`S2`) | Support local `.pmtiles` files, city zoom levels, and static SVG rendering of `PMTiles` base layers; add `RawCountOnChoropleth` to `map-conformance.ts` and low-`n` polygon hatching | Protomaps `PMTiles` v4, W3C EARL, Brewer / Monmonier |
| **7 · `gis-6` & `gis-10`** | Routing, Export & Georef | Flat dry-weather routing only; no `.gpkg` export; affine-only sheet placement | Add barrier-geometry closures, multi-band isochrones, OSM `surface=*` & DEM Tobler slope speeds; add `.gpkg` export (`sql.js` + WKB) and projective/TPS image warping | Tobler (1993), OSMnx, OGC GeoPackage 1.3, GDAL warp |

---

## 5. Validation pass, 2026-12-18

Asked for by the practitioner on the day the audit was committed: *"You can validate/revise and admit to 0.234 and
batch in 0.235."* Every claim below was re-read in the source at the cited location, in the `batch-0.234` tree.
This is a check of the **evidence**, not of the recommendations: nothing in section 4 is adopted by it.

**Confirmed, as written:**

| Claim | Checked against | Result |
| --- | --- | --- |
| `65` live widgets | `widgets/classification.json` | 91 entries, **26 retired, 65 live**, all 65 classified `standard` |
| `gis-1` four input surfaces accept different formats | `src/input-data-ui.ts:144`, `src/polygon-input-ui.ts:189, 210`, `src/line-input-ui.ts:230`, `index.html:85` | exact, including Study area at `.json,.geojson` only; the sole `.shp` string in `src/` is a prose aside in `src/fill-interior-gaps.ts:12`, so there is no reader |
| `gis-2` raster CRS refusal | `src/raster.ts:110-112` | exact: `EPSG:4326` with `GTModelTypeGeoKey===2`, or `EPSG:3857`; everything else refused with a reproject message |
| `gis-4` single-band refusal | `src/raster.ts:108` | exact, with the quoted message |
| `gis-4` centre-of-cell attribution | `kernel/src/zonal.rs:1-15` | exact, and the module says so in its own words: "a cell counts for an area when its centre is inside or on it", held by lab check 02 against `rasterio` |
| `gis-5` Voronoi extent refusal | `src/catchments.ts:541` | exact: `if(dist(corners[0],corners[2])>50000) throw` |
| `gis-7` radial-uniform donut | `kernel/src/donut.rs:40-41` | exact: `distance = inner + (outer - inner) * random()`. The `10×` figure follows from `500/50` |
| `gis-8` `drawnBounds` across `±180°` | `src/tile-extract.ts:49-57` | exact: raw `Math.min`/`Math.max` over longitude, no `extentBoxes` |
| `gis-8` `unwrapped` is unused | `src/study-area.ts:52` | exact: exported there and named by no other module in `src/`, as [antimeridian-study-areas.md](antimeridian-study-areas.md) already records |
| `gis-9` zoom cap and static exclusion | `src/tile-extract.ts:16`, `src/basemaps.ts:29, 54-64` | exact: `TILE_MAX_ZOOMS=[8,9,10,11]`, `tile-extract` in `VECTOR_BASEMAP_CHOICES`, `NATURAL_EARTH_MIN_SPAN_KM=50` |
| `gis-9` `S2` and `S5(b)` still open | [256](../experiments/256-science-and-art-both-done-well.md) `lines 165-166` | exact; no `RawCount` string exists in `src/map-conformance.ts` |

**Corrected:** `gis-7`'s third point said `donut_geomask` is *the only* Rust kernel estimator with no Validation Lab
check. `npm run validate:check-coverage` reports eight computing widgets awaiting one, two of which also compute in
Rust. The finding stands; the superlative does not, and the paragraph now says what is true of `donut_geomask`
alone. Its Check 79 is the same check `lab-4` already asks for in
[statistical_rigor_audit.md](statistical_rigor_audit.md), not a second one.

**Spelling:** `S5b` is written `S5(b)` in experiment 256, and now reads that way here.

**What this pass does not establish.** Nothing was run. Every confirmation above is that the code says what the
audit says it says — not that the consequence described follows at run time. In particular the `gis-3` planar-versus-
geodesic deviation, the `gis-4` dropped-small-polygon case and the `gis-8` `360°` tile sweep are each **unmeasured**:
they are read from the code, and `a-repair-needs-a-failing-test` means each needs a test that fails before it can be
called a defect rather than a hazard. The eight strengths in section 2 were not re-verified; only the ten findings
were.

## 6. `gis-3` and `gis-4` measured, 2026-12-25

TODO item 22 asked for both hazards to be measured before any remedy is built. Measured on the boundaries sibling repo
at `b1ebf49`: Rwanda, DR Congo, the United States and Brazil at ADM2, 9,022 units. Python in the validation lab's
environment (shapely 2.2.0, pyproj 3.8.0). The scripts and their full output are in
[gis-3-and-gis-4-measured/](gis-3-and-gis-4-measured/).

### `gis-4`: the units that get no cell

Grids aligned to the global origin, as the products are. A unit's cells are those whose centre is inside it or on its
edge, the kernel's rule (`kernel/src/zonal.rs:5`). "Area error" sets the cells' total area against the unit's own.

| Grid | Units with no cell | Median area error | Units off by more than 10% |
| --- | --- | --- | --- |
| 1 km | none, in all four | 0.3% to 0.5% | 7 of 9,022 |
| CHIRPS 0.05° | 0 of 30 RWA; 10 of 189 COD; 10 of 3,233 USA; 14 of 5,570 BRA | 0.8% to 5.0% | 1,855 |
| 0.1° | 1 RWA; 17 COD; 42 USA; 263 BRA | 1.7% to 12.7% | 4,280 |
| ERA5 0.25° | 6 RWA (20%); 38 COD (20%); 188 USA (5.8%); 2,333 BRA (42%) | 4.4% to 32.8% | 4,750 |

The largest unit left with no cell is 58 km² at 0.05° and 1,688 km² at 0.25°, both Brazilian. A unit with no cell has
no value at all, not a poor one.

### `gis-3`: straight edges against geodesics

Fieldwork clips and counts with each edge straight in longitude and latitude, as GeoJSON defines it (RFC 7946
§3.1.1), and measures area with each edge a geodesic (`src/earth.ts`). The two disagree only where an edge is long.

| Boundaries | Edges | Longest edge | Largest gap at an edge's middle | Edges more than 10 m apart | Largest area difference |
| --- | --- | --- | --- | --- | --- |
| RWA ADM2 | 149,308 | 15 km | 0.16 m | 0 | 0.0001% |
| COD ADM2 | 145,950 | 104 km | 31 m | 1 | 0.007% |
| USA ADM2 | 214,644 | 183 km | 117 m | 2,776 | 0.20% |
| BRA ADM2 | 1,637,854 | 76 km | 25 m | 4 | 0.02% |

A drawn box is different, because each side is one edge. Its north side, a parallel, lies this far from the geodesic
between its corners at its middle, and its area differs by this much:

| Box, 1° tall | 1° wide | 5° wide | 10° wide | 20° wide |
| --- | --- | --- | --- | --- |
| at the equator | 2 m, 0.003% | 53 m, 0.06% | 213 m, 0.26% | 859 m, 1.0% |
| from 30°N | 106 m, 0.001% | 2.7 km, 0.02% | 10.7 km, 0.06% | 42.9 km, 0.23% |
| from 45°N | 122 m, 0.001% | 3.0 km, 0.03% | 12.2 km, 0.13% | 48.9 km, 0.54% |
| from 60°N | 104 m, 0.003% | 2.6 km, 0.08% | 10.4 km, 0.32% | 41.8 km, 1.3% |

### What the measurements say about the remedies

- **`gis-4`:** the hazard is real at 0.1° and coarser and present at 0.05°: a ward-level analysis over ERA5 or a
  0.1° product loses whole units. Area-weighted fractional coverage, as recommended, would give every unit a value.
- **`gis-3`:** the hazard is small on administrative boundaries, 117 m at most, and large only on drawn boxes a few
  degrees wide. The recommended remedy, bending the overlay's edges to geodesics, would move clipping away from
  GeoJSON and from what a drawn box means: its sides are parallels and meridians. The measurement points the other
  way: area following the straight edges, by densifying them before the geodesic area. Either is the practitioner's
  decision; nothing is built.

**Not established:** grids aligned elsewhere (ERA5's points sit on multiples of 0.25°, not cell edges, which shifts
which units are missed but not how many by much, unmeasured); a value's error, as distinct from area's, which depends on
the field; how many points of a real data set lie in the gap of a drawn box's edge.
