# Audit — which computations the Rust kernel owns

_Created 2026-12-02 · Updated 2026-12-11_

The design recorded in [the directions](../directions.json) is that Rust owns the deterministic primitives and the host
(TypeScript) owns the surfaces: dialogs, words, tables, drawing. The practitioner asked on 2026-12-02 whether most
epidemiological computations had moved to the kernel, and then: *"We should probably also audit the GIS Rust kernel the
same way."* This audit answers both. A parser, a renderer or an interactive fit is host work and is not counted.

## Epidemiology

All in the kernel except Detect unusual counts, which was moved the same day (commit c465229b; experiment 228's
section of 2026-12-02). Two-by-two and its tests, strata, matched pairs, rates, frequencies, means, the trend test,
sample sizes, regression, the space-time scan and the disease models were already there. Rate, case series and group
shares are counting and division.

| Finding | What remains |
| --- | --- |
| epi-kernel-1 | Farrington's model is fitted by its own IRLS in `surveillance.rs`, beside `glm.rs`. Sharing one fit needs prior weights, hat values and quasi-Poisson dispersion added to `glm.rs`. **Fixed 2026-12-11**, below. |

## Geography

The kernel does four spatial jobs: a raster totalled over areas (`zonal.rs`), kernel density (`density.rs`), the
space-time scan's test (`scan.rs`), and travel time over a friction surface (`travel_time.rs`). Everything else is in
TypeScript, hand-written or through proj4, polyclip-ts, turf and h3-js.

| Finding | What | Evidence |
| --- | --- | --- |
| gis-kernel-1 | `travel_time.rs` is built and tested, and nothing calls it: its exports are not in `src/kernel.ts`. Travel time over ground runs `src/friction-travel.ts`, a second Dijkstra that turns degrees into metres differently (a cosine per row, 111,320 m a degree) from the Rust one (cell width linear between top and bottom rows). | `kernel/src/travel_time.rs` lines 10–11; `src/friction-travel.ts` |
| gis-kernel-2 | One rule, two copies: a cell counts for an area when its centre is inside it. `zonal.rs` ports it from `raster-areas.ts` for streamed rasters; a raster held in memory takes the TypeScript path. | `kernel/src/zonal.rs` lines 4–7; `src/run-raster.ts` lines 104–110 |
| gis-kernel-3 | Point-in-polygon and cell masks are written four ways: `point-grid.ts` (even-odd), `raster-mask.ts`, `satellite-areas.ts`, and turf in `spatial-predicates`, `spatial-coverage` and `clip-points`. | those files |
| gis-kernel-4 | Network shortest paths (`reachable-nodes.ts`, the isochrone in `catchments.ts`) find the next node by scanning every node, which is quadratic. `catchments.ts` records a 4 GB heap exhausted at 5,249 nodes. | `src/reachable-nodes.ts` lines 132–140 |
| gis-kernel-5 | `area-overlap.ts`, about 200 lines of hand-written geometry (ring crossings, holes, a band index) whose edge cases were found over six review rounds. | `src/area-overlap.ts` |
| gis-kernel-6 | The Earth is several sizes: 6,371.0088 km, 111,320 m a degree, 111,195 m a degree, and MODIS's 6,371,007.181 m sphere. 25 places in `src/`. Some are right for their source (MODIS); the rest are not reconciled. | `grep -n "111320\|111195\|6371" src/*.ts` |

Smaller hand-written candidates: bilinear sampling (`sample-raster.ts`), the convex hull (`convex-hull.ts`), haversine
nearest neighbour (`nearest-neighbour.ts`), the donut displacement (`geoprivacy.ts`). The hull and the donut moved
2026-12-11; bilinear sampling was ported, measured and left out; nearest neighbour is gis-kernel-7 in the re-run below.

**Not candidates.** Union, intersection and buffer (polyclip-ts, turf): Rust has equivalents, but changing them changes
results and the batching measured in `catchments.ts`, so that would be a project of its own. proj4 and h3-js: a port
duplicates their definitions for no gain. `@turf/area`: small and tested, worth moving only to share one Earth radius.
Georeference fitting, map insets and drawing order are interactive or drawing work.

## Fixed

| Finding | Date | How |
| --- | --- | --- |
| gis-kernel-1 | 2026-12-02 | Travel time over ground 0.2.0 calls `travel_time.rs`; `friction-travel.ts` keeps the origins, places and receipt. A test's independent search failed against the old TypeScript (8.6e-4) and passes against the kernel (1e-5). Made twice as fast as the TypeScript on the way (experiment 231's section of that date). |
| gis-kernel-2 | 2026-12-02 | `kernel/src/cells.rs` states the centre rule once; `zonal.rs` uses it, and `centreRuns` (drawing within a study area, the walkthrough) calls it. A raster held in memory is totalled by the same kernel passes as a streamed one, its median found by them too, where TypeScript had sorted its values. `raster-stream.test.mjs` now holds the kernel to an independent reference (raster-mask's cell-centre predicate, summed in the test), since comparing held with streamed would compare the kernel with itself. Same totals and medians; 16 million cells over ten areas in 43 ms as before, 84 ms with the median against 134. A first version of `cells_runs` visited every edge for every row, which over Botswana's 47,321 vertices would have repeated the 2026-11-13 slowness; it now visits each edge's own rows (50,000 vertices over 14,000 rows in 11 ms, against 14 for the TypeScript). |
| gis-kernel-3 | 2026-12-02 | `kernel/src/relation.rs` places a point inside, on the boundary of, or outside an area, by the method turf used (point-in-polygon-hao with Shewchuk's exact orientation, ported with their notices), asked once where `pointRelation` asked turf twice. `pointRelation` (clip points, coverage, facility records, the raster cell predicate and through it the satellite sampler) and `point-grid`'s `containsPoint`, which had its own even-odd test with no answer for a point on the line, both call it; a point on the line now counts as inside for a grid. Held to turf in `tests/spatial-predicates.test.mjs` over 30 outlines with holes and parts: every vertex, points on edges and 1e-12 either side, and random points, more than 5,000, the same answer each time. 2,000 points one at a time against a 50,000-vertex outline: 242 ms, against turf's 258. Code shared with workers reaches the kernel through `kernel-handle.ts`, since a worker's bundle cannot wait for it. turf stays installed, as the test's reference. |
| gis-kernel-4 | 2026-12-02 | `kernel/src/network.rs`: Dijkstra with a heap, from one junction within a budget, and to the nearest of several targets with their last legs. It replaces three copies, `costsWithin` and `nearestTargetCost` in `reachable-nodes.ts` and the isochrone's inline search in `catchments.ts`, now asked through `network-search.ts`. Held to the old search, written into `tests/network-search.test.mjs`, on 60 random networks of up to 400 junctions with one-way streets, budgets and first legs (more than 2,000 junctions compared), and on 40 nearest-target cases. A grid of 40,000 junctions: 26 ms against 16.9 s, 10,000: 8 ms against 0.8 s. The isochrone's memory at 5,249 junctions (`catchments.ts`) is its corridor's construction, not this search, and is not changed. |
| gis-kernel-6, first part | 2026-12-02 | The practitioner: *"Use WGS84 and MODIS keeps its sphere."* `kernel/src/earth.rs` gives metres in a degree at a latitude on the WGS84 ellipsoid, from its radii of curvature, and a latitude-longitude cell's exact area; held to GeographicLib 2.2.0's figures (degree lengths to 1e-9, the ellipsoid's area to 1e-12). `earth.ts` reads it for every margin, tolerance, scale bar, grid spacing, box and label that had 111,320, 111,195, 110,540, 110,570 or 111,132 m a degree, and raster cells' areas (the panels' density) that used a 6,371.0088 km sphere. Travel time over ground now takes each row's height as well as its width. Four tests had the old figures written in and now compute WGS84's; South London's read box moves under 20 m on each side. Distances between places and polygon areas (haversine, turf's spherical area and circle) wait for the geodesic port. |
| gis-kernel-6, second part | 2026-12-02 | `kernel/src/geodesic.rs`: Karney's geodesics, ported from GeographicLib 2.2.0's JavaScript (MIT; downloaded with the practitioner's agreement, its sha512 matching the registry's; licence in `kernel/licenses/`) by a delegated agent and held to it on 19,504 inverses, 13,003 directs and 574 rings of 1.05 million vertices: distances within 3.7e-9 m, ring areas within 1e-13 relative, plus GeographicLib's own published test cases. `earth.ts` gives the geodesic distance, the destination, a circle on the ground and a polygon's area. In: nearest neighbour and everything using `distanceKm` (deduplication included), photo-to-pin distance, line lengths, the shared-border tolerance, the space-time scan's distances and drawn circles, the donut geomask's displacement and its band, Calculate area and every Turf area (buffers, country overlap), the study area's circle and a point's buffer (128 points on the geodesic, where Turf buffered on a sphere). Six tests had the sphere written in; their new expected values are GeographicLib's, run separately, not Fieldwork's output. Hagelloch's scan: the same clusters and likelihood ratios, one radius 30.07 m to 30.11 m, the same 3.3 s. **Still on a sphere, said here:** Turf's buffer of a line or area (Buffer areas, the catchment corridor, country margins), a project of its own as recorded above, and MODIS's grid, by design. `npm run audit:metres` (experiment 101) was already failing: it imports `old-naledi.js`, retired; not repaired here. **Lab checks** that hold Fieldwork's distances, areas or scan radii to a sphere (haversine, SaTScan) will disagree by up to about 0.6% when their fixtures are next exported; each needs its reference moved to the ellipsoid (pyproj's Geod, which is GeographicLib), through a lab PR. |
| gis-kernel-5 | 2026-12-11 | `kernel/src/overlap.rs` is `src/area-overlap.ts` ported function by function, in the same order, so the first fault found and its message are the same. Held to the TypeScript, kept as `tests/area-overlap-reference.mjs`, over geoBoundaries' 233 countries (every answer identical; `scripts/time-area-overlap.mjs --answers`) and 9,000 random outlines that reach every answer. 2.52 s for the world against 5.13 s; Canada 754 ms against 1,261. The first build ran out of memory on a mainland with 2,800 islands: the kernel's first allocator, which this module needed for its grids and sweeps, never gave memory back, and an array per pair of parts added up. It now gives back each check's working memory. The cost: the kernel grew from 172,041 to 217,255 bytes. |
| epi-kernel-1 | 2026-12-11 | `glm.rs`'s IRLS is one routine, `irls`, taking prior weights, the iteration limit and tolerance, the design's stride and the width of its working matrices, and giving back the last iteration's working weights and inverse where asked. Regression calls it with no prior weights, its arithmetic unchanged; Farrington's model calls it with R's 25 iterations and 1e-8, in place of its own copy (a Gauss-Jordan inverse, no step halving). Farrington still agrees with R's surveillance within 1e-7; over a twenty-year series every figure moved by at most 1.04e-12 relative, the alarms the same. Speed is mixed: 158 ms against 197 with Noufaily's settings, 16.6 ms against 13.5 with the defaults, where the shared routine's checks cost more than its few columns save. |
| earth-8 | 2026-12-11 | Not a port: the widening stays JSTS's, in `src/geodesic-buffer.ts`, but the projection it runs in is now the WGS84 azimuthal equidistant one, built on the kernel's geodesic solutions (`geodesic_inverse`, `geodesic_direct`), where Turf used a sphere. A line's buffer at 60° north is within 0.05% of the distance, from 0.364%. No faster: two kernel calls per vertex cost what the sphere's trigonometry saved (streets by 50 m 169 ms against 147). |
| small ports: convex hull | 2026-12-11 | `kernel/src/hull.rs` is `hullOf` ported: the monotone chain over points sorted in place, each half its own stack. The same ring to the bit as the TypeScript, kept as `tests/small-ports-reference.mjs`, over 300 seeded cases scattered, on a line, on a grid and repeated (`tests/small-ports-kernel.test.mjs`). A thousand points in 0.12 ms against 0.34; a hundred thousand in 7.2 ms against 32.9; a million in 80 ms against 602 (`scripts/time-small-ports.mjs`, median of seven). |
| small ports: donut move | 2026-12-11 | `kernel/src/donut.rs` is `moveDonut`'s loop ported: the same generator drawn in the same order, each point sent along the geodesic in the kernel, one call for every point where there had been two a point. The same points to the bit, three seeds, one place and scattered ones. A hundred thousand points in 58.5 ms against 65.0; a thousand in 0.78 against 0.96. The geodesic is most of the time, so the gain is small. |
| small ports: bilinear sampling | 2026-12-11 | **Ported, measured and left out.** A kernel version gave the TypeScript's values to the bit, but the grid must first be copied into the kernel's memory, and that memory is kept for good: a 0.1° world grid is 52 MB and 1.6 ms to copy. Over that grid, 100 points took 1.08 ms against 0.05; 1,000 points 0.96 ms against 0.56; 100,000 points 6.5 ms against 19.1. Sample raster reads facilities and survey points, hundreds to thousands, so the kernel would be slower where it is used and hold a second copy of the grid. Worth revisiting only if a grid comes to live in the kernel's memory from the moment it is read. Measured with the module built, then removed before commit. |
| gis-kernel-7 | 2026-12-11 | `kernel/src/nearest.rs`: the nearest candidate, and the pairs within a distance that Deduplicate records blocks on, with a pair's geodesic solved only where a lower bound cannot rule it out. The bound is the great-circle distance on a sphere of radius a(1 − e²), 6,335,439 m, the ellipsoid's least radius of curvature: the ellipsoid's metric is pointwise at least that sphere's, so no path, the geodesic included, is shorter. Held below the geodesic over 200,000 random pairs, short and long, polar and across 180°. The nearest search starts from the candidate with the least bound. The same answers as the loop over every pair, kept as `tests/nearest-reference.mjs`: 400 searches and 40 deduplications, ties and metres included. Nearest of 2,000 for 5,000 points in 660 ms against 8,542; 4,000 records deduplicated in 469 ms against 3,445. Not established: the gain where candidates are all about equally far, a ring round the point, where no bound settles anything; there it is the loop's cost plus the bounds'. |
| gis-kernel-8 | 2026-12-11 | `kernel/src/union.rs`: union and intersection by i_overlay 9.3.0 (MIT OR Apache-2.0, built without the standard library and without its threads), every part at once on a 64-bit integer grid over the input's extent, so the order parts arrive in does not change the answer. `src/polygon-union.ts` is the one way in, for every union and intersection the application did with polyclip-ts: the isochrone's corridor and its gaps filled, Buffer point's and Combined area's dissolves, Clip polygons, Polygon layer's merges and cuts, Study area's countries, and an area's parts for the street engine. Areas known by hand, and polyclip-ts's pieces, holes and area to a part in a billion on 60 random sets (`tests/polygon-union-kernel.test.mjs`). The Snow isochrone in 454 ms against 3,400; 100 overlapping circles combined where polyclip-ts failed. Not established: the widening, which is still JSTS; and parts given on either side of 180°, which are unioned in plain longitude and latitude, as polyclip-ts did (a buffer across 180° comes back continuous in longitude since Gemini's review of PR #44, and unions as one). |

## Re-run, 2026-12-11

After gis-kernel-5, epi-kernel-1, earth-8 and the small ports. The kernel now owns the space-time scan, zonal totals,
density, travel time, the centre rule for cells, point in polygon, network search, the street network's parts, the
Earth's geodesics and areas, the area overlap check, the convex hull and the donut's move. turf is gone from `src/`:
JSTS, which `@turf/buffer` carries, still widens lines and areas in `geodesic-buffer.ts`, in a projection the kernel's
geodesics define. The kernel is 229,164 bytes, from 172,041 before gis-kernel-5 (231,482 with gis-kernel-7).

| Finding | What remains | Evidence |
| --- | --- | --- |
| gis-kernel-7 | Nearest neighbour compares every point with every candidate, each pair one geodesic solution through the kernel: n × m kernel calls, with no bound to skip candidates plainly farther than the best so far. **Fixed 2026-12-11.** | `src/nearest-neighbour.ts` `nearestOf` |
| gis-kernel-8 | Union and intersection are still polyclip-ts, in a UTM projection or in longitude and latitude (`buffer-point.ts` `dissolve`, `catchments.ts`), and the widening is JSTS. Both are libraries, not hand-written; listed so the next re-run checks them. **Union and intersection fixed 2026-12-11; the widening is still JSTS.** | those files |

gis-kernel-7 was fixed the same day: the Fixed table above.

## Order proposed

1. gis-kernel-1: connect `travel_time.rs` and remove `friction-travel.ts`'s search, after holding the two to each other
   on one surface. Cheapest, since the Rust side exists.
2. gis-kernel-2 and gis-kernel-3: one centre-in-polygon rule and one point-in-polygon in the kernel, used by every step
   that asks which area a point or cell is in.
3. gis-kernel-4: network shortest paths with a heap, in the kernel.
4. gis-kernel-6: one Earth radius and one metres-a-degree, said where a source fixes its own.
5. gis-kernel-5 and the smaller ones as their widgets are next touched.

## What this does not establish

That any of the TypeScript geometry is wrong. The two travel-time conversions have not been run against each other,
and the point-in-polygon copies have not been compared on boundary cases. The inventory was read from the code on
2026-12-02, partly by a delegated reader whose main claims (gis-kernel-1, -2, -4) were checked by hand.
