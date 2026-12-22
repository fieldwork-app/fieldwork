# Efficiency and effectiveness gains

_Created 2026-12-03 · Updated 2026-12-21_

A running record of what each change made faster, lighter on the network or on memory, or more right. The
practitioner, 2026-12-03, re-batching the TODO: *"Let's prioritize foundational updates, e.g. kernel, etc."*, then
*"Priority is also more of efficiency (speed, less calls, less memory) and effectiveness."*, then *"let's create a
running audit of efficiency and effectiveness gains."* And on why: *"Speed on the browser, and on a browser-based
app, and the breadth of things we can do with it, convinces people of the worth of our project."* And: *"Effectiveness
and efficiency is also increasing fieldwork's ability to take on bigger datasets without having indigestion, it's about
pushing the limits."* Add a row whenever an item is done, and move a queued row up
when it is.

**Kinds:** **speed** (time to a result), **calls** (requests to a service), **memory** (held in the tab), **capacity** (the
largest input taken before the tab slows past use, runs out of memory, hangs or crashes: the brink, found by pushing,
and kept in [`widgets/caps.json`](../../widgets/caps.json)), and
**effectiveness** (a wrong result, a hang or a crash removed). The kinds are weighed together (the practitioner,
2026-12-03: *"So balance limits with efficiency and effectiveness."*): a capacity row records time, memory and
rightness at the sizes on the way to the brink, and a gain in one kind that costs another at the everyday size records
both. A gain is recorded only as measured, before and after,
on the machine and data stated in its source; a figure from a test's machine is not a figure for every laptop.

## Recorded

| Date | Item | Kind | Before | After | Measured on | Source |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-02 | gis-kernel-1: travel time over ground in the kernel | speed | 5.7 s, 0.36 µs a cell | 2.7 s, 0.17 µs a cell | 16 million cells | [231](../experiments/231-travel-time-over-ground.md), [kernel audit](kernel-coverage-audit.md) |
| 2026-12-02 | gis-kernel-1 | effectiveness | 8.6e-4 from an independent search | 1e-5 | the test's surface | [kernel audit](kernel-coverage-audit.md) |
| 2026-12-02 | gis-kernel-2: a raster's median over areas in the kernel | speed | 134 ms | 84 ms | 16 million cells, ten areas | [kernel audit](kernel-coverage-audit.md) |
| 2026-12-02 | gis-kernel-2: cell runs within an outline | speed | 14 ms | 11 ms | 50,000 vertices over 14,000 rows | [kernel audit](kernel-coverage-audit.md) |
| 2026-12-02 | gis-kernel-3: point in polygon, asked once | speed | 258 ms (turf) | 242 ms | 2,000 points, a 50,000-vertex outline | [kernel audit](kernel-coverage-audit.md) |
| 2026-12-02 | gis-kernel-3 | effectiveness | a point on a grid's line had no answer | counted inside | `point-grid` | [kernel audit](kernel-coverage-audit.md) |
| 2026-12-02 | gis-kernel-4: network shortest paths with a heap | speed | 16.9 s; 0.8 s | 26 ms; 8 ms | grids of 40,000; 10,000 junctions | [kernel audit](kernel-coverage-audit.md) |
| 2026-12-02 | gis-kernel-6: one Earth, WGS84, geodesics | effectiveness | five sizes of a degree and a sphere's areas and distances, up to about 0.6% apart | WGS84, within 3.7e-9 m of GeographicLib | 19,504 inverses, 574 rings | [kernel audit](kernel-coverage-audit.md) |
| 2026-12-02 | parser-1: decompression bounded as it runs | memory | 2,097 MB held before a limit could be checked | cancelled past the limit | an endless stream | [review](independent-review-2026-12-02.md) |
| 2026-12-02 | parser-2, parser-7: zip imports bounded | memory | a 196 KB workbook held 2 GB; `ZZZZZ1` made 12 million columns | refused past 500 MB; a cell past XFD refused | crafted files | [review](independent-review-2026-12-02.md) |
| 2026-12-02 | parser-3: GeoKey loop bounded | effectiveness | still reading after 3 s | 0 keys, at once | a crafted .tif | [review](independent-review-2026-12-02.md) |
| 2026-12-02 | parser-6: Stata counts that do not fit refused | effectiveness | 3,000,000 invented rows from a 362-byte file | refused | a crafted .dta | [review](independent-review-2026-12-02.md) |
| 2026-12-02 | worker-2: satellite lanes stop on a failure | calls | 20 of 20 files started | 3 | a 20-file run, one failing | [review](independent-review-2026-12-02.md) |
| 2026-12-02 | worker-3: a satellite read times out | effectiveness | still busy after 2 s, no end | stopped and named at 120 s | a stalled read | [review](independent-review-2026-12-02.md) |
| 2026-12-02 | encryption-3, parser-4: derivation rounds capped | effectiveness | still deriving after 2 s | refused at once | a crafted count | [review](independent-review-2026-12-02.md) |
| 2026-12-02 | service-worker-2: the street network's cache kept | calls | every release discarded the kept Overpass downloads | kept | the built `sw.js` | [review](independent-review-2026-12-02.md) |
| 2026-12-02 | kernel-1: a kernel panic traps | effectiveness | the calling thread spun, still after 3 s | a `RuntimeError` | a 65,536-square density grid | [review](independent-review-2026-12-02.md) |
| 2026-12-03 | kernel-5: the scan's memory is its own | effectiveness | 3,000 of 3,000 of another module's values written over | 0 | a 100,000-case scan prepared after density | [review](independent-review-2026-12-02.md) |
| 2026-12-03 | kernel-2: the stratified exact odds ratio in logarithms | effectiveness | 9.86e-305 (the search's bound) for the estimate and both limits | 3.947e-5 (9.89e-6 to 1.244e-4), within 1e-9 of exact integer coefficients | strata 1, 999, 999, 1 and 5, 10, 10, 5 | [review](independent-review-2026-12-02.md) |
| 2026-12-03 | kernel-2: its cost | speed | 32.6 ms; 0.9 ms | 43.9 ms; 0.7 ms | the estimate and both limits: two strata of width 1,400 (the work limit); three strata of tens. The coefficients are now computed once for the three; Node, this laptop, another run sharing the CPU | [review](independent-review-2026-12-02.md) |
| 2026-12-03 | kernel-4: an action's start in 64 bits | effectiveness | an action set to start 3e9 days on started at notification (45 never infected where 59 were without it) | never starts; the run is the run without it | measles over 60 people, seed 5 | [review](independent-review-2026-12-02.md) |
| 2026-12-03 | kernel-3: the kernel's exact tests bounded at 2^53 | effectiveness | still counting after 3 s, without end | no value, at once; 2^53 - 10 still computed | (1e16, 1, 1, 1), the compiled kernel | [review](independent-review-2026-12-02.md) |
| 2026-12-03 | kernel-6: every prepare refuses a size past 4 GiB | effectiveness | 11 of 11 prepares said yes to a size that wrapped to a few bytes, then ran past it | 11 of 11 refuse; shapes that fit still taken | the compiled kernel, one shape just over 2^32 bytes per prepare | [review](independent-review-2026-12-02.md) |
| 2026-12-03 | kernel-7: a bandwidth with no finite surface refused | effectiveness | an all-zero surface, every point counted as added | refused, and the message says why | bandwidths of infinity and 1e200 | [review](independent-review-2026-12-02.md) |
| 2026-12-03 | kernel-8: the Poisson log-likelihood for outcomes that are not whole | effectiveness | log(2.5!) taken as log 2!, and anything under 2 as 0 | log Γ(y + 1); -6.020761822331922 as R's fitted means give | outcomes 2.5, 0.5, 1.5, 3.5 over two groups | [review](independent-review-2026-12-02.md) |
| 2026-12-03 | Census example: the windows carried | effectiveness | stopped at Raster input without the four downloads; said it opened offline | Rwanda runs with none: 3 windows, 27.4 MB gzipped, fetched once; none after a reload | Chromium and WebKit, the example served from its checkout | [209](../experiments/209-three-population-rasters-and-the-census.md) |
| 2026-12-03 | The four silent cuts removed | capacity | notes past 200, a publication part past 20,000 characters, a plan part past 4,000, photos past 10 and captions past 300 lost on reading | all kept; 20,000 notes open in 2.2 s (Chromium), 5,000 in 0.8 s (both); the brink is the device store, 4.86 million characters refused in WebKit, and said | Chromium and WebKit, this laptop | [limits audit](limits-outside-the-ledger.md) |
| 2026-12-03 | `MAX_LAYER_VERTICES` pushed and set | capacity | 1,000,000 vertices, chosen | 6,000,000, the practitioner's choice below the brink: 8 million ran in both browsers (Chromium 36 s in all, 3.0 GB); WebKit crashed at 12 million, Chromium at 16 | Chromium and WebKit, this laptop, a synthetic layer | [limits audit](limits-outside-the-ledger.md) |
| 2026-12-03 | Snap to network: the nearest junction by grid cell | speed | 31.8 s; over 180 s | 0.07 s; 0.48 s | 10,000 sites over 50,000 junctions; 100,000 over 250,000. Node, synthetic grid, the same snap for every site | [limits audit](limits-outside-the-ledger.md) |
| 2026-12-03 | Reachable junctions: a network loaded once for all its origins | speed | 10.0 s; 67.2 s | 1.1 s; 3.8 s | 1,000 origins, 30 minutes on foot, over 50,000 and 250,000 junctions; the same junctions reached | [limits audit](limits-outside-the-ledger.md) |
| 2026-12-03 | Data quality's edit log replayed by version | speed | 2.4 s; 38.4 s | 6 ms; 26 ms | 50,000 and 200,000 versions, every tenth an edit taken back; the same edits in force | [limits audit](limits-outside-the-ledger.md) |
| 2026-12-03 | Three caps removed: sites snapped, reachability origins, Data quality's versions | capacity | 100 sites, 10 origins, 2,000 versions, refused past each | no cap; 10,000 origins in a Chromium tab in 40.9 s (3.9 million junctions, 1.4 GB heap) | Chromium, synthetic grid of 250,000 junctions, this laptop | [limits audit](limits-outside-the-ledger.md) |
| 2026-12-03 | Reopening the open-access example: the world boundary checked without copies, its fingerprint taken once per check, payload sizes kept by digest, a run validated once | speed, memory | usable 12.5 s, settled 37.5 s, heap 2.6 GB | usable 9.8 s, settled 26.2 s, heap 2.06 GB | Chromium, a reload with the example open, one run each, this laptop | [below](#reopening-the-open-access-example-2026-12-03) |
| 2026-12-03 | A reload shows each workflow's last run, kept on the device | speed | the workflow ran again: settled 27.6 s, 17.4 s of CPU after the page was usable | the kept run shown: settled 19.2 s, 4.4 s of CPU after usable; heap after collection 1,620 MB both ways; keeping it costs 3.1 s after each run | Chromium, the open-access example, one reload each in one session, this laptop | [below](#reopening-the-open-access-example-2026-12-03) |
| 2026-12-03 | A kept run fingerprinted from the run's own validated copy | speed | 41.9 s from Run to the page answering, a second copy validated after the run | 37.9 s and 38.1 s (37.5 s with no run kept at all) | 250,000 points, Chromium, one or two runs, the machine under other load (load average 38) | [limits audit](limits-outside-the-ledger.md) |
| 2026-12-03 | A basemap baked into a world figure drawn in bands of a degree of latitude or less (Map 0.51.1) | effectiveness | land up to 70.3 px off the countries drawn over it | every row of a tile within half a pixel of its own latitude | the world figure's tiles, `tests/basemap-tiles.test.mjs` | the practitioner's report of white shapes under the literature example's polygons |
| 2026-12-03 | Nothing runs when a workflow opens (the practitioner: *"We should probably not make workflows run automatically on project loading."*) | speed | the run began on opening: 11 s to load on the practitioner's machine; not timed here with the script below | the open-access example opened from the Project tab to "Ready to run", settled, in 8.5 s (8.4, 8.5, 8.5), heap 703 MB; a run only when Run is pressed | Chromium, three opens, this laptop (load average about 5) | the practitioner's report; the before was not measured on this laptop with the same script |
| 2026-12-04 | The study area's map dialog draws on one canvas, its visible parts as one layer (Study area 0.15.1) | speed, memory | Configure… on the open-access example held the page past 30 s, then crashed the tab; 2,180 canvases for 2,000 parts | 2.7 s to the dialog, longest task 2.0 s; one canvas | the world's countries, 31,309 parts and 1.75 million vertices, Chromium headless; `tests/study-area-many-parts.browser.mjs` | the practitioner's Edge screenshot, 2026-12-04 |
| 2026-12-04 | The open-access example on Natural Earth's countries at 1:50m (experiment 52 narrowed) | speed, memory | opened 4.3 s, longest task 1.5 s; study area selected 0.8 s; its map dialog 2.7 s; project file 32.1 MB; 1,747,868 vertices | 1.7 s, 0.5 s; 0.25 s; 0.22 s; 9.9 MB; 97,981 | Chromium headless, the example from its pinned file | [52](../experiments/52-cacheable-basemaps.md) |
| 2026-12-04 | The gate's checks run at once (`scripts/run-checks.mjs`) | speed | 37 checks one after another, 139 s | 71 s; `check:fast` end to end 51.5 s | the 14-core machine | [gating audit](gating-audit.md) |
| 2026-12-04 | Relate plans each shift once for the same two tables (Relate a column 0.16.1) | speed | Brazil from scratch, sixteen years: 29 shift clicks and fills, mean 2.6 s, 74.1 s; the test 383 s of steps | mean 1.1 s, 31.0 s; the test 348 s of steps | Chromium, one run each | [gating audit](gating-audit.md) |
| 2026-12-04 | No spread over a practitioner's values (`src/extremes.ts`) | capacity | a group, map layer, boundary, case list or junction layer past about 120,000 values (Node, Chromium) threw "Maximum call stack size exceeded" | 200,000 of each read, in 12 files; five tests failed first | Node | TODO, the 66 spreads |
| 2026-12-04 | worker-1: a NetCDF window handed over as one Float64Array, north first, not copied | memory, speed | at 20 million cells, a plain array of numbers and nulls, cloned to the page and copied again: 1,089 MB above the start, 1.07 s | built once in the worker and transferred: 161 MB, 0.03 s | Node, the three steps modelled (`structuredClone` as `postMessage`); the browser test checks every cell of a south-first, packed grid | [independent review](independent-review-2026-12-02.md) |
| 2026-12-04 | worker-5: an extract handed to its worker, not copied first (Street network, Polygon layer) | memory | the extract held twice while read, 416 MB more at the largest (the review's figure) | held once: the copy is gone, so the saving is the extract's size | by construction, not measured; 14 extract tests pass | [independent review](independent-review-2026-12-02.md) |
| 2026-12-04 | worker-6: one isochrone Preview worker at a time | memory | four quick changes of the speed on Snow's isochrone: 4 workers alive at once, each with the network | 1 | Chromium; tests/isochrone-preview-one-worker.browser.mjs failed first | [independent review](independent-review-2026-12-02.md) |
| 2026-12-04 | worker-7: a replay stops whole when one of its workers fails | memory, leak | Hagelloch's replay, one share made to fail: 7 workers left scanning | 0 | Chromium; tests/scan-replay-stops-on-failure.browser.mjs failed first | [independent review](independent-review-2026-12-02.md) |
| 2026-12-04 | parser-5: an extract block inflated no further than it declares (Polygon layer) | memory, robustness | a block declaring 10 bytes and holding 1 MB of zeros was inflated whole, then read as nothing | stopped at 10 bytes and refused, saying the file is damaged; the bound is the block's own `raw_size`, or the format's 32 MiB | Node; tests/osm-areas.test.mjs failed first | [independent review](independent-review-2026-12-02.md) |
| 2026-12-04 | payloads shared by digest in a project backup (projects) | file size, memory | the open-access example's workflow three times in one project: 151.8 MB, its search, appraisal and areas written into each | 50.6 MB, the size of one: each payload more than one step names is written once beside the workflows, and each workflow read back equals the original | Node, on the pinned example with digests given as a save gives them; tests/project-shares-payloads.browser.mjs failed first (Chromium) | [TODO](../../TODO.md) |
| 2026-12-04 | the quality file opened only where a rule reads it (Sample a raster) | calls | 48 MODIS files under "all cells": 144 files opened, a header and a window each | 96: the quality file is not opened; the table is the same. The clear-day file is read for `clear_days`, so it stays | Node, stubbed files; tests/satellite-areas.test.mjs failed first. Not timed against the live server | [TODO](../../TODO.md) |
| 2026-12-04 | CARTO's styles from its vector tiles (Map) | calls | one pan and two zooms over Rio de Janeiro, 1280 × 800: 84 raster tile requests | 32: the style, two sprites, 26 vector tiles and 3 glyph files | Chromium, scripted, without a key, so the count only; bytes not compared, as unkeyed raster tiles were one 2,049-byte picture. tests/keyed-basemaps.browser.mjs failed first | [CARTO basemap terms](https://carto.com/legal/basemap-terms/) |
| 2026-12-04 | street lengths on WGS84 (the street engine; earth-7) | effectiveness, with a speed cost | each street on a 6,371,000 m sphere: Soho 0.11% long, up to about 0.5% elsewhere, against every other distance on WGS84 | each length scaled to the WGS84 geodesic between its ends, its bends kept; to 1e-6 m of pyproj on three streets. Building 3,755,832 streets over 1,837,939 junctions: 5.6 s against 1.2 s | Node on this laptop, random positions; tests/earth-measure-standards.test.mjs failed first. The download and read of an extract that size take minutes | [earth-measure audit](earth-measure-standards.md) |
| 2026-12-04 | Overture's files chosen from its catalogue (Find health facilities, Overture Places) | calls, speed, effectiveness | every file's footer read at once: 16 files, 44.08 MB in 52 requests, 8.0 to 12.2 s over four runs, and one run of five failed part-way ("fetch failed") | the files Overture's STAC catalogue says meet the area, their footers read one at a time: 1 file, 2.85 MB in 7 requests, 2.7 to 2.9 s over three runs; the same 21,993 rows read and the same place kept | Node on this laptop, release 2026-11-18.0, the Bunia box 30.20 to 30.30 E, 1.52 to 1.62 N, minimum confidence 0; tests/overture-files-from-the-catalogue.test.mjs | [Overture audit](overture-maps-themes.md) |
| 2026-12-04 | Two extracts joined on flat arrays (Street network 0.16.0) | memory | the page’s heap at most 1,340 MB, the two extracts’ junctions joined as objects | at most 489 MB; 32 s; the same 132,728 junctions and 349,285 directed streets | Central Equatoria and Ituri from South Sudan’s (140 MB) and the DRC’s Geofabrik extracts, Chromium | `src/street-engine.ts` `joinAndCollapse`; tests/two-extracts-join-at-the-border.test.mjs |
| 2026-12-05 | An extract read in pieces (Street network 0.17.0) | memory, effectiveness, with a speed cost on small files | Africa's 7.98 GB Geofabrik extract could not be read, over any study area: the file was loaded whole and had to fit the engine's 4 GB. Rwanda's 68 MB, driving over a province box: 9.3 s in the engine, 1,582 MB of engine memory | Africa over the box of Haut-Uélé, Ituri, Western and Central Equatoria, driving: 254,499 junctions and 653,440 directed streets in 229 s, the page's heap at most 161 MB (the worker's not measured); the part sent to the engine 46 MB. Rwanda: 3.9 s to read in pieces and 6.9 s in the engine, 10.8 s against 9.3 s, 1,520 MB of engine memory, and the same nodes and edges, walking and driving. Walking over the Africa box ran the engine out of its 4 GB; built again with every node kept and collapsed by Fieldwork's join, 623,275 junctions and 1,604,406 directed streets in 327 s, the page's heap at most 477 MB | Chromium for Africa; Node for Rwanda and for reading in pieces on its own (Africa: 222 s, 2,225 MB at most); tests/extract-read-in-pieces.browser.mjs failed first | `src/pbf-thin.ts`; tests/extract-read-in-pieces.test.mjs |
| 2026-12-05 | A damaged or hostile .osm.pbf is refused (Street network 0.17.0, review of PR #22) | memory, effectiveness | A file with two negative node ids allocated 469 MB for its id buckets; a varint at the end of a block, a block header over 64 KiB or a declared size over 32 MiB was read or allocated as claimed | Refused with a message, nothing allocated for the claimed size; negative ids kept apart. Rwanda's 68.2 MB extract, the same box: median 4.06 s before, 4.09 s after, the same bytes, ways and nodes kept | Node, three runs each; tests/extract-read-guards.test.mjs | [PR #22](https://github.com/fieldwork-app/fieldwork/pull/22) |
| 2026-12-06 | A draft does not inline the scan (0.218) | speed, memory | Draft on South London: 2.0–3.3 s in Chromium, 2.7–2.9 s in WebKit, each open; 124 MB of HTML parsed, Snow's Map 2 scan as base64 text in two figures, twice each; past 15 s on Verify on WebKit (draft-products, 2 of 3 runs). The draft's parts were also built twice per open | 0.37 s in Chromium, 0.42–0.43 s in WebKit, first open included; 0.96 MB of HTML, each picture one object URL decoded natively and reused; parts built once | South London from its repository, three opens each, a MacBook | [the test](../../tests/a-draft-does-not-inline-the-scan.browser.mjs), [object-urls.ts](../../src/object-urls.ts) |
| 2026-12-06 | Verify runs WebKit over four machines (0.218) | speed | 1.8 hours on one machine, one file at a time (run 47725618675, 13e791ae): 810 passed, 4 failed | 40 minutes, the four machines 18, 25, 28 and 40 (run 47742723011, 9b0ce8d1): 813 passed, the same 4 failed | GitHub's ubuntu-24.04 runners, WebKit | [CI verification audit](ci-verification-audit.md) |
| 2026-12-07 | The Notes tab does not inline the scan (0.218, review of PR #24) | speed, memory, effectiveness | Notes on South London once run: 124 MB of HTML (1.07 MB of notes and 42 pictures as base64 text, Snow's Map 2 among them), parsed on every redraw; the next click waited past 15 s on Verify on WebKit, 4 tests failing on every run (47742723011, 47725618675). Closing Draft released every object URL, the Notes tab's included | 1.07 MB of HTML, the 42 pictures from object URLs shared with Draft; each surface holds its own and lets go of what it no longer shows; the 4 tests pass on Chromium and WebKit locally | South London from its repository, Chromium, a MacBook; Verify on WebKit, run 47802209780 (6ad7905b): all four machines passed, 39 minutes, the 4 tests among them | [the test](../../tests/a-draft-does-not-inline-the-scan.browser.mjs), [object-urls.ts](../../src/object-urls.ts) |
| 2026-12-08 | precache-1: modules only tests import are not precached | memory, calls | 638 files, 23,914,570 bytes precached | 633 files, 23,879,793 bytes | the offline asset manifest | [code review](code-review-2026-12-08.md) |
| 2026-12-09 | Regression: an outcome below zero (0.222) | effectiveness | a linear model's outcome below zero refused by the kernel row by row, unseen, and fitted as zero | held; a count below zero refused, and said, when a Poisson model is fitted | the kernel's tests, red on the old `glm.rs` | [CHANGELOG 0.222.0](../../CHANGELOG.md) |
| 2026-12-09 | Join after a regression's rows (0.222) | effectiveness | Configure… failed to open, then offered no key column | opens, and offers the municipality | the Brazil dengue manual's seventh workflow; `tests/join-after-residual-rows.browser.mjs`, red before | [CHANGELOG 0.222.0](../../CHANGELOG.md) |
| 2026-12-09 | Spatial autocorrelation below a join (0.222) | effectiveness | the column picker empty however often the workflow ran: the step could not be set up | the layer's columns offered after a run | the same workflow; `tests/autocorrelation-after-join.test.mjs`, red before | [CHANGELOG 0.222.0](../../CHANGELOG.md) |
| 2026-12-09 | Spatial autocorrelation: a tie on either tail (0.222) | effectiveness | on a low value's tail a tie was not counted: nine local p-values too small on three layers, one area labelled at 0.026 for an exact 0.076; an area at the mean given p = 0.001 | the exact count's p within the criterion on every area; an area at the mean given 1 | lab check 63, 364 of 364 figures; the kernel test, red before | [247](../experiments/247-clustered-beyond-chance-over-areas.md) |
| 2026-12-09 | Spatial autocorrelation: two islands (0.222, review of PR #39) | effectiveness | the second of two islands left without its nearest, both cut off from the rest | each joined to its nearest both ways | the kernel test, red before; lab check 63's fifth layer | [247](../experiments/247-clustered-beyond-chance-over-areas.md) |
| 2026-12-09 | Spatial autocorrelation: the lists' room (0.222, review of PR #39) | memory | fresh room each run, memory never given back: 100 runs on three squares grew the kernel by 100 pages, 6.5 MB | one room, reused while it is big enough | the kernel test, red before; the review's 100 runs | [247](../experiments/247-clustered-beyond-chance-over-areas.md) |
| 2026-12-09 | Total within groups beside a wide file's records (0.222, review of PR #39) | effectiveness | 2 records in, 4 out, each half empty | 2 in, 2 out, each with its group's values as columns | `tests/review-pr39.test.mjs`, red before | [CHANGELOG 0.222.0](../../CHANGELOG.md) |
| 2026-12-09 | Table widgets audit, wide files (0.222) | effectiveness | the column holding a wide file's column names offered as a column, and its numbers counted as values | the file's own columns, and records counted | `tests/table-widgets-audit.test.mjs` and `.browser.mjs` | [table widgets audit](table-widgets-audit-2026-12-08.md) |
| 2026-12-10 | Run validates a workflow once (0.225) | speed, memory | three whole copies of the workflow and two validations before the first step, which began inside the click; Run accepted after 3.0 s, and 8.5 to 9.0 s after a reload | one copy, one validation, a frame drawn before the first step; 1.24 s, and 4.2 s after a reload | the DRC street-networks example, 22 steps, a 119 MB street network of 433,802 junctions; Chromium on this Mac, Playwright's trace off, two runs each, back to back | `tests/a-run-copies-the-workflow-once`, `.test.mjs` and `.browser.mjs`, red before (2 validations) |
| 2026-12-10 | Opening a saved workflow validates it once (0.225) | speed, memory | validated twice, each after an extra copy: four copies | one | as above | the same count, read through `__fieldworkWorkflowCopies` |
| 2026-12-10 | A kept run holds its workflow's references, not its data (0.225) | speed, memory | the whole workflow stored with each kept run, read back in full to decide whether it applies: 1.6 s on the DRC example | references only; the data filled from the open workflow once the fingerprint matches. Reload to run complete 20.3 to 21.1 s, now 15.6 to 15.7 s, with the two rows above | as above | `tests/a-run-copies-the-workflow-once.browser.mjs`, red before |
| 2026-12-10 | Street network work in the kernel, kept by what the network is (0.225) | speed | first Run 4.07 s, a second Run 3.70 s: the network input copied the 119 MB network (586 ms), the largest part keyed every street by text (431 ms), and the check (220 ms) and the routing preparation (154 ms) were done again on every run | first Run 3.03 s, a second Run 1.78 s: no copy; the parts and OSMnx's counts in the kernel (169 ms with numbering the junctions); the check, parts and preparation kept by the network's content key | the DRC example's workflow 7, 433,802 junctions, 1,049,403 segments; Chromium, tracing off, the CPU profiler sampling every 0.5 ms on both; click to *Run complete* | [252](../experiments/252-street-network-work-in-the-kernel.md) |
| 2026-12-11 | gis-kernel-5: the area overlap check in the kernel | speed | 5.13 s; Canada 1,261 ms | 2.52 s; Canada 754 ms | geoBoundaries' 233 countries, median of five runs each, Node, the same Mac, copying each outline into the kernel included | [kernel audit](kernel-coverage-audit.md), `scripts/time-area-overlap.mjs` |
| 2026-12-11 | gis-kernel-5 | effectiveness | – | the same answer for all 233 countries and 9,000 random outlines | the TypeScript as it ran, kept as the reference | `tests/area-overlap-kernel.test.mjs` |
| 2026-12-11 | gis-kernel-5 | memory | 172,041 bytes of kernel | 217,255 bytes | the compiled kernel | the cost: allocation, sorting and vectors, which no module had used |
| 2026-12-11 | epi-kernel-1: Farrington fitted by Regression's IRLS | effectiveness | two IRLS, Gauss-Jordan and Cholesky | one, `glm.rs`'s `irls`; figures within 1.04e-12, alarms the same, R within 1e-7 | a seeded twenty-year weekly series; R's surveillance 1.25.0 fixture | [kernel audit](kernel-coverage-audit.md), `scripts/time-farrington.mjs` |
| 2026-12-11 | epi-kernel-1 | speed | 197 ms (Noufaily); 13.5 ms (defaults) | 158 ms; 16.6 ms, slower | 777 weeks judged, median of 15 runs, Node, the same Mac | `scripts/time-farrington.mjs` |
| 2026-12-11 | earth-8: buffers of lines and areas on the ellipsoid | effectiveness | a line's boundary up to 0.364% off 1,000 m at 60° N (Turf's sphere) | within 0.05% | every boundary vertex measured back to the line along Karney's geodesic | [earth audit](earth-measure-standards.md), `tests/buffer-point.test.mjs` |
| 2026-12-11 | earth-8 | speed | river by 1 km 176.3 ms; streets by 50 m 146.5 ms; an area by 10 km 1.5 ms | 176.2 ms; 168.8 ms; 2.9 ms, the last two slower | the same Mac, Node, `scripts/time-buffers.mjs` | the cost: two geodesic solutions per vertex in place of the sphere's trigonometry |
| 2026-12-11 | Convex hull in the kernel (TODO item 4) | speed | 1,000 points 0.34 ms; 100,000 32.9 ms; 1,000,000 602 ms | 0.12 ms; 7.2 ms; 80 ms | points scattered over a UTM zone, median of seven runs, Node, the same Mac, copying into the kernel included | [kernel audit](kernel-coverage-audit.md), `scripts/time-small-ports.mjs` |
| 2026-12-11 | Donut move in the kernel | speed and fewer calls | 1,000 points 0.96 ms; 100,000 65.0 ms; two kernel calls a point | 0.78 ms; 58.5 ms; one call | points near Soho moved 50 to 500 m | `scripts/time-small-ports.mjs` |
| 2026-12-11 | Convex hull and donut | effectiveness | – | the TypeScript's answers to the bit, 300 hull cases and three donut seeds | the TypeScript kept as the reference | `tests/small-ports-kernel.test.mjs` |
| 2026-12-11 | Bilinear sampling in the kernel, not kept | speed | 100 points 0.05 ms; 1,000 0.56 ms; 100,000 19.1 ms | 1.08 ms; 0.96 ms; 6.5 ms, and a 52 MB grid held in the kernel | a 0.1° world grid | [kernel audit](kernel-coverage-audit.md): slower at the sizes Sample raster meets |
| 2026-12-11 | Kernel size after item 4 | memory | 221,871 bytes | 229,164 bytes | the compiled kernel, with hull and donut | – |
| 2026-12-11 | gis-kernel-7: nearest candidate in the kernel, bounded | speed | 200 × 200 34 ms; 1,000 × 1,000 858 ms; 5,000 × 2,000 8,542 ms | 4 ms; 67 ms; 660 ms | points and candidates scattered over a 10° square in eastern DRC, median of three runs, Node, the same Mac | [kernel audit](kernel-coverage-audit.md), `scripts/time-nearest.mjs` |
| 2026-12-11 | gis-kernel-7: deduplication's pairs in the kernel | speed and fewer calls | 1,000 records 218 ms; 4,000 3,445 ms; one geodesic every pair | 31 ms; 469 ms; a geodesic only where the bound cannot settle the pair | two layers, blocked at 500 m | `scripts/time-nearest.mjs` |
| 2026-12-11 | gis-kernel-7 | effectiveness | – | the loop's answers, ties and metres included | the loop kept as the reference | `tests/nearest-kernel.test.mjs` |
| 2026-12-11 | gis-kernel-8: union in the kernel, all parts at once | speed | the Snow isochrone, four bands, 3,400 ms; Buffer point's dissolve of 50 circles 90 ms | 454 ms; 35 ms | one pump at 1, 5, 10 and 15 minutes as the example draws it; circles of 150 m in central London; median of three, Node, the same Mac, after `npm run build` | [kernel audit](kernel-coverage-audit.md), `scripts/time-union.mjs` |
| 2026-12-11 | gis-kernel-8 | effectiveness | 100, 200 and 400 overlapping circles: polyclip-ts fails, "Unable to complete output ring" | combined, within 0.2% of a 5 m grid's count at 100 | the grid counts the circles' cover with neither library | `tests/buffer-point.test.mjs` |
| 2026-12-11 | gis-kernel-8 | memory | – | the kernel 231 KB to 407 KB; about 325 bytes of kernel memory per point unioned, held after the call, on top of the 75 MiB the kernel starts with | the largest Snow band, 20,595 points | `kernel/fieldwork-kernel.wasm` |
| 2026-12-11 | Kernel size after gis-kernel-7 | memory | 229,164 bytes | 231,482 bytes | the compiled kernel | – |
| 2026-12-11 | Map 0.63.1: a street network in strokes of 500 | speed | 7,144 ms to the next frame (WebKit) | 34 ms | a story map's 174,907 segments replayed; Chromium 32 ms either way | [map_output History](../widgets/map_output.md#history), tests/street-network-strokes.browser.mjs |
| 2026-12-12 | A step's data written out as text once to be keyed on save (0.228) | speed | 890 ms | 531 ms | `assignPayloadRefs` on the DRC example's 110.2 MB street network (the pinned project file), Node on this Mac, five runs each, median; the startup migration of inline data changed the same way | tests/a-payload-is-read-once-to-key-it.test.mjs (failed first: the data written out twice) |
| 2026-12-12 | A worked example's published document kept as its verified file (0.228) | speed, memory | 1,077 ms to write the parsed document; the 110 MB network held twice on the device | about 10 ms, three opens; held once, the document 45 MB gzipped | the DRC street networks example opened in Chromium, IndexedDB `put` timed in the page | [below](#worked-examples-where-the-time-goes-0228-item-5-2026-12-12) |
| 2026-12-12 | A payload's size handed on from its key (0.228) | speed | DRC open 8,062 ms (after the row above) | 7,678 ms | profiled opens, three each, median | tests/a-payload-is-read-once-to-key-it.test.mjs |
| 2026-12-12 | Both, and the double keying, together | speed | DRC open 9,658 ms; charts 5,178; open-access 2,693 | 7,678; 4,745; 2,378 | profiled opens, three each, median, `scripts/split-example-time.mjs` | [below](#worked-examples-where-the-time-goes-0228-item-5-2026-12-12) |
| 2026-12-12 | earth-10: a long shape buffered in pieces of 200 km (0.228) | effectiveness, speed | a 50 km buffer of Cape Town to Cairo 5.26% narrow, Lisbon to Moscow 1.83%; 27 ms and 6 ms | within 0.01%; 36 ms and 10 ms. A 5,000 km quadrilateral 16 ms, now 42 ms. Shapes within 100 km of their middle unchanged | Node 22, the development Mac, three runs each; every edge vertex on the geodesic against the line at 1 km | [earth-10](earth-measure-standards.md), tests/a-long-shape-is-buffered-true-along-its-length.test.mjs |
| 2026-12-12 | A buffer's distance has no ceiling (0.228) | capacity | 50 km | none; buffers to 8,000 km in at most 22 ms (item 5), each true along a long line since earth-10 | Chromium and Node 22, the development Mac | [limits](limits-outside-the-ledger.md), tests/buffer-point.test.mjs |
| 2026-12-12 | A workflow's steps and connections, and a point record's attributes, with no ceiling (0.228) | capacity | 50 steps, 100 connections, 50 attributes, each refusing the whole file | none; 385 steps and 384 connections ran (item 5), 387 and 258 validated, a record of 200 attributes kept whole | Chromium and Node 22, the development Mac | [limits](limits-outside-the-ledger.md), tests/a-workflow-and-a-record-are-not-refused-by-their-size.test.mjs |
| 2026-12-12 | Facility records with no ceiling, and drawn lines to their measured brink (0.228) | capacity | 20,000 facility records, refused whole; 200 drawn lines | every record read (a million in 2.9 s, 2026-12-04); 10,000 lines, the drawing map open in 2.6 s | Node 22 and Chromium, the development Mac | [limits](limits-outside-the-ledger.md), tests/health-facilities.test.mjs, tests/line-draw.test.mjs |
| 2026-12-12 | Each polygon layer on a Map measured on its own, in one pass (0.228) | speed, effectiveness | Map step 310 ms at 48 layers, 5,440 ms at 192 (N layers times every vertex); a small layer beside a large one never said to be small | 158 ms at 48, 619 at 192, 1,223 at 384, 2,549 at 768; the small layer named | Node 22, the development Mac, 20 areas of 200 vertices a layer, the layer caps lifted in a scratch bundle only | [limits](limits-outside-the-ledger.md), tests/each-polygon-layer-is-measured-on-its-own.test.mjs |
| 2026-12-12 | Polygon layer reads an OpenStreetMap extract in slices (0.228 item 6) | memory, speed | the extract read whole on the page, then handed to the worker: peak 457 to 461 MB in Node; 11.8 to 11.9 s | read a block at a time where it sits: peak 218 to 231 MB, nothing of it held on the page; 12.5 to 12.6 s, 6% slower, the three passes each reading the file again; the same 136 areas | Greater London's 129,877,457-byte extract, South London's water, Node 22, two runs each, the same Mac | tests/osm-areas.test.mjs |
| 2026-12-12 | Tidy puts outputs on the right and reduces crossings (0.228 item 6a) | effectiveness | tidied: 54 of 248 outputs left of a processing step, 360 crossings | 0 outputs, 249 crossings; tidying 42 steps 60 ms, 200 steps 2.9 s | the worked examples' 137 workflows; made-up workflows for the time, Node | [canvas hygiene](canvas-hygiene.md) |
| 2026-12-13 | Traffic signals delay drivers, 2 s each and unscaled (0.229 item 1) | effectiveness, speed | no signal delayed anybody; a wait, had there been one, stretched to 2.002 s or 1.989 s; central London's network 86,345 s of driving, built in 5.03 s | 1,543 signals, 89,431 s (+3.6%); every wait 2 s; built in 4.95 s. Rwanda: 18 signals, +36 s, 9.7 to 10.1 s both | Fieldwork's two-pass build in Node on the development Mac, London (-0.16,51.49,-0.07,51.53) and Rwanda extracts; [lab check 69](https://github.com/fieldwork-app/validation-lab) | tests/engine-build.test.mjs, tests/earth-measure-standards.test.mjs |
| 2026-12-13 | choosing and running a workflow that holds a large street network | speed | 2.44 s the page held on choosing the DRC example's Uganda workflow, 2.48 s on Run | 0.23 s and 0.22 s | the DRC example, 432,381 junctions (166 MB), Chromium, the same build and machine; longest task in the page, measured twice | `validateWorkflow` shares a network instead of copying it; the canvas's description names a payload by its digest (`tests/a-plan-names-its-payload-not-its-bytes.test.mjs`) |
| 2026-12-14 | Opening the draft draws it, not Notes behind it, and once for figures that arrive together (0.231) | speed | South London's draft drawn 7 times and Notes behind it 5; the click held the page 7.2 s | drawn 3 times, Notes 0; 1.9 s | Chromium on this Mac; before on the shipped build, after on an unminified build (the shipped build after was not timed) | tests/draft-opens-once.browser.mjs |
| 2026-12-15 | The manual's pages load when a Manual is first opened, not when Fieldwork opens (0.232, experiment 215) | speed, memory | 7.34 MB at startup (scripts/audit-startup-bytes.mjs); a blank start read 5.35 MB of script in 245 files; ready in 473 ms (median of 7; 463 to 549) | 6.60 MB at startup; 4.60 MB of script in 245 files; ready in 458 ms (455 to 472). The heap after opening is unchanged, 57 MB. The cost moves to the first Manual opened: 189 ms against 130 ms for the next (median of 5), so about 60 ms once | Chromium, served from this Mac, no network delay; bytes before the network's compression | [215](../experiments/215-domain-packs-of-widgets-and-examples.md), `tests/data-files-load-on-first-use.test.mjs` |
| 2026-12-17 | sql-1: a key column declared numeric is loaded as a number by **Query tables with SQL** | effectiveness | AVG over 1000, 9 and an empty cell gave 336.33; '1000' sorted below '9' | 504.5, and ordered by size | the audit's own shapes -- no worked example reaches it (`sea-level-rise-philippines` uses `query_tables` 16 times with no `numericKeys`) | [the SQL audit](widget_sql.md), PR #63 |
| 2026-12-17 | sql-4, sql-6, sql-9, sql-11: four steps' **As SQL** against the step | effectiveness | a wide file stacked under a long one gave 2 rows of blanks where the step made 4 with values; a cell of only spaces ranked ahead of every number; tied groups left to SQLite; a query offered for a total the step refuses | each agrees with its step, or refuses as the step refuses | the audit's shapes, run through sql.js | [the SQL audit](widget_sql.md), PR #63 |
| 2026-12-17 | parity evidence read from the pinned lab commit, not the clone | effectiveness | a result file present in the working copy and absent from the pin passed: digest matched, parity recorded against a commit without the evidence | read with `git show <pin>:<path>`, so a local pass and a CI pass mean the same thing | 78 entries, lab pinned at c3c0684691f7 | 0.234 item 6 |
| 2026-12-18 | `maplibre-gl` 6.14.0 → 6.22.0, `@turf/boolean-point-in-polygon` 7.3.5 → 7.5.1 | **cost, not a gain** | precache 26,027,720 bytes; `maplibre-gl-worker.mjs` 508,314 bytes; 8 copies of `@turf/helpers` in `node_modules` | precache 26,053,842 bytes (+26,122, +0.10%); worker 524,620 bytes (+16,306, +3.2%); **1** copy of `@turf/helpers` | this machine, `build/asset-manifest.json` at 0.234.0; 3,574 unit tests and 14 map browser tests on Chromium | 0.234 item 2 |
| 2026-12-20 | `validate:fixtures` builds with the network refused (0.235 item 31) | speed, effectiveness | two builders reached Planetary Computer and raw.githubusercontent.com at gate time; three pushes held in one day by their timeouts; 61 to 63 s | none reaches out, one left to the weekly live check by name; a new one that reaches out fails naming its host; 48 s | the fast gate on this Mac, 14 checks at once | [gating audit](gating-audit.md) |
| 2026-12-20 | every gallery figure reads (TODO item 43; closes experiment 256's A1) | effectiveness | 0 of 52 figures of the charts example's gallery with their smallest text at 14 px and no labels overlapping, drawn at 620 px and shown at 314 px: median smallest text 6.7 px | 52 of 52 on the Notes tab (one to a row, 653 px) and 52 of 52 in Draft (two to a row, 549 px; tree and networks 1,102 px), each drawn at the width it is shown | the charts example, 1300 px window, Chromium | `tests/gallery-figures-are-readable.browser.mjs`; Chart 0.40.0, Map 0.65.1, Network 0.3.0 |
| 2026-12-21 | the donut's Result asked whether there is a drawing by building it (Gemini's review of PR #65, note 4) | speed, memory | the whole drawing built and thrown away on every render of the Inspector: 1.2 ms and 83 KiB at 250 points, 3.1 ms and 314 KiB at 1,000, 20.7 ms and 2,495 KiB at 8,000 | none: the same questions are asked of the layer, and the drawing is built once, on the click | Node 24 on this Mac, five renders averaged | `src/geoprivacy-ui.ts` `canDrawMoves`; Move points in a donut 0.11.3 |
| 2026-12-21 | the 500 on a layer a step computed (the practitioner, having read the measurements) | effectiveness, capacity | above 500 features the layer was not remembered at all, so every preview below it said it was waiting for a run that had already happened: 0.41 s to say so at 2,000 and at 10,000 points | the layer is remembered whatever its size and the preview counts every point: 4.3 s at 2,000 points packed into a 400 m square, of which the quadratic k comparison is 1.7 s twice over; the drawing itself is 33 ms at 2,000 and 217 ms at 20,000 | Chromium on this Mac, points through a clip into a donut | `tests/a-computed-layer-is-remembered-whatever-its-size.test.mjs`; Move points in a donut 0.11.4 |
| 2026-12-21 | matching each moved point to its nearest original, over a grid (the practitioner: "Let's build it now") | speed | every original measured against every moved point, pruned by a window of latitude only: at 10,000 points, 1,293 ms over 10 km of ground, 5,359 ms over 2 km, 21,022 ms packed into 400 m; the Preview asks twice | the originals sorted into cells a reach across: 25 ms, 454 ms and 7,946 ms, the same counts; in Chromium the dialog on the packed layer 85.8 to 19.1 s at 10,000 points and 4.3 to 1.3 s at 2,000 | Node 24 and Chromium on this Mac, the same layers before and after | `kernel/src/donut.rs` `donut_nearer`, held to a brute-force count by two kernel tests; Move points in a donut 0.11.4 |
| 2026-12-21 | a start the browser cut off (the gate's red through 0.235) | effectiveness | a module script fails as a whole, so one chunk aborted left the static shell with nothing bound, no error and nothing to press: the page `?forget-datasets` returns to failed that way 3 of 8 runs, and Chromium's net log holds no request for any chunk at all | the page asks again once and starts; a second failure says so on the page: 10 of 10, with the recovery seen firing in 5 of 12 instrumented runs | Chromium on this Mac, the gate's own test repeated | `tests/a-start-the-browser-cut-off-is-tried-again.browser.mjs`, both cases seen failing; [gating audit](gating-audit.md) |
| 2026-12-22 | the phylogenetic tree reads (0.236 item 2; the practitioner: "Yes to 1 and 3") | effectiveness | the Makona tree's 1,610 tips drawn 0.45 px apart at 2 px radius: 53% of its marks with their centre under another on the Notes tab, 43% in Draft, and no axis | summarised in 34 rows, 22 clades as wedges: 0% hidden in both, smallest text 14 px, no labels overlapping; every tip on a page of its own at 5 px, on the calendar from Dec 2013 | the charts example's gallery at its pin, Chromium, 1300 px screen | `tests/gallery-figures-are-readable.browser.mjs`, `tests/phylo-tree-summary.test.mjs` |
| 2026-12-22 | the donut's other points drawn as context (0.236 item 2; the practitioner, of the geoprivacy notebook NB01: "highlight a few donuts and render the rest as subdued", then "Yes") | effectiveness | John Snow's 250 addresses moved: every dot at full strength, 240 of 500 marks with their centre under another, Notes and Draft alike | the dots outside the three moves in full drawn see-through: the 6 marks of the three counted, none hidden; the context not counted | the charts example's gallery at its pin, Chromium, 1300 px screen | `tests/a-donut-draws-its-context-faint.test.mjs`, `tests/gallery-figures-are-readable.browser.mjs` |

## Baselines

### Worked examples, opened (0.213 item 0, 2026-12-03)

`scripts/time-examples.mjs`, Chromium, served locally from this branch (0.212.1's code with 0.213's kernel), on a
14-core arm64 Mac with 39 GB; three runs, median. Cold is a fresh browser context; warm the same context again. Times
are from the start of navigation. Requests and MB are the cold open's; heap is Chromium's JavaScript heap at the end.

| Example | Usable, cold / warm (ms) | Open, cold / warm (ms) | Requests | MB | Heap MB |
| --- | --- | --- | --- | --- | --- |
| open-access-epi-journals-2026 | 318 / 22,067 | 10,669 / 34,569 | 291 | 42.8 | 1,318 |
| population-models-census | 317 / 2,516 | 1,668 / 3,569 | 291 | 15.6 | 97 |
| nigeria-immunization-2024 | 321 / 1,086 | 2,286 / 3,049 | 291 | 18.9 | 186 |
| syndromic-surveillance-2026 | 315 / 1,722 | 1,609 / 2,928 | 291 | 13.0 | 142 |
| brazil-dengue-rj-2024 | 314 / 743 | 1,147 / 947 | 289 | 12.9 | 96 |
| sierra-leone-measles | 305 / 458 | 587 / 546 | 287 | 7.4 | 33 |
| sea-level-rise-philippines | 304 / 322 | 588 / 487 | 288 | 7.4 | 31 |
| south-london-1854 | 305 / 394 | 487 / 466 | 286 | 7.1 | 38 |
| salmonella-germany-2021 | 310 / 349 | 488 / 409 | 286 | 7.0 | 22 |
| mers-korea-2015 | 302 / 303 | 490 / 329 | 286 | 6.7 | 19 |
| workflows-rulesets | 318 / 295 | 368 / 309 | 287 | 6.6 | 16 |
| nyc-asthma-ozone-2016-2025 | 308 / 294 | 368 / 305 | 287 | 6.6 | 18 |
| oswego-1940 | 299 / 276 | 348 / 286 | 286 | 6.6 | 17 |
| los-angeles-endometrial-1976 | 322 / 296 | 352 / 285 | 286 | 6.6 | 16 |

What it shows, and what it does not yet:
- Every load is about 286 requests, nearly all JavaScript chunks; the page is usable in about 0.3 s cold.
- Warm is slower than cold for the five largest examples, and the page becomes usable later warm (22 s for the
  open-access example). Inferred, not yet measured: a warm load re-runs the workflow left open before it is usable.
  The time divided among network, reading, the kernel, runs and drawing is the next measure.
- On the live site (0.211, 2026-12-03) the same loads were about 0.9 s to usable; repeated loads from one machine met
  GitHub Pages' rate limit (HTTP 429), so the live figures are partial.
- population-models-census's warm open fails at its first raster step: its project carries none of its six raster
  windows (21 MB to 986 MB), so "opens offline" is untrue for it. Older than 0.212; found by this baseline.

### Worked examples, where the time goes (0.228 item 5, 2026-12-12)

`scripts/split-example-time.mjs`, Chromium, served locally from next-batch-0.228 (after the double keying above), on the
same 14-core arm64 Mac with 39 GB; three runs, the run with the median time kept whole. Each example in a fresh browser
context, two phases profiled on their own: **open**, from navigation to the example's "opened" message, and **run**,
from pressing Run workflow to its end. Every sample of the page's main thread is traced through the build's source maps
to the file it was written in and put in one kind by the rules in the script. **Waiting** is time the main thread was
idle: the network, the device's store, workers and decompression, which the profile cannot tell apart. **The browser's
own work** is time outside any script (style, layout, painting, native code). A profile slows a page: the DRC open was
9.7 s profiled and about 8.0 s unprofiled. Times in ms, the three largest kinds of each phase.

| Example | Open | MB fetched | Open, largest kinds | Run | Run, largest kinds |
| --- | --- | --- | --- | --- | --- |
| drc-street-networks | 9,658 | 46.1 | reading and parsing 3,864; widgets’ runs 2,463; waiting 1,650 | 3,939 | waiting 3,094; reading and parsing 406; the browser’s own work 191 |
| charts-from-the-worked-examples | 5,178 | 17.3 | reading and parsing 1,790; widgets’ runs 1,441; waiting 942 | 358 | reading and parsing 228; the browser’s own work 83; waiting 15 |
| open-access-epi-journals-2026 | 2,693 | 12.7 | reading and parsing 699; waiting 516; widgets’ runs 489 | 7,019 | widgets’ runs 2,639; kernel 1,527; reading and parsing 1,378 |
| nigeria-immunization-2024 | 1,543 | 9.4 | waiting 399; reading and parsing 366; the browser’s own work 230 | 432 | reading and parsing 182; widgets’ runs 104; the browser’s own work 84 |
| population-models-census | 1,242 | 6.2 | waiting 262; reading and parsing 257; widgets’ runs 200 | 4,462 | widgets’ runs 1,413; waiting 882; drawing and the interface 556 |
| syndromic-surveillance-2026 | 1,194 | 3.5 | reading and parsing 294; widgets’ runs 244; waiting 172 | 1,124 | drawing and the interface 338; checks and rules 295; widgets’ runs 173 |
| brazil-dengue-rj-2024 | 842 | 3.7 | reading and parsing 177; the browser’s own work 172; waiting 135 | — | waits for its table to be fetched |
| sierra-leone-measles | 559 | 1.9 | waiting 153; the browser’s own work 135; drawing and the interface 77 | — | waits for its table to be fetched |
| south-london-1854 | 544 | 1.6 | waiting 157; the browser’s own work 142; drawing and the interface 74 | 116 | the browser’s own work 66; waiting 14; drawing and the interface 10 |
| drc-ebola-2026 | 477 | 1.7 | the browser’s own work 127; waiting 105; drawing and the interface 88 | 299 | the browser’s own work 91; widgets’ runs 88; reading and parsing 40 |
| sea-level-rise-philippines | 476 | 1.3 | the browser’s own work 136; waiting 131; drawing and the interface 84 | 293 | waiting 158; the browser’s own work 81; drawing and the interface 20 |
| salmonella-germany-2021 | 427 | 1.5 | the browser’s own work 133; drawing and the interface 75; waiting 69 | 106 | the browser’s own work 65; waiting 10; widgets’ runs 10 |
| nyc-asthma-ozone-2016-2025 | 377 | 1.2 | the browser’s own work 119; drawing and the interface 81; waiting 74 | — | waits for its table to be fetched |
| mers-korea-2015 | 377 | 1.2 | the browser’s own work 123; drawing and the interface 84; other 46 | 129 | the browser’s own work 67; waiting 22; drawing and the interface 11 |
| workflows-rulesets | 362 | 1.2 | the browser’s own work 133; drawing and the interface 71; waiting 52 | — | waits for its table to be fetched |
| london-ozone-2002-2006 | 360 | 1.1 | the browser’s own work 119; drawing and the interface 75; waiting 66 | — | waits for its table to be fetched |
| los-angeles-endometrial-1976 | 360 | 1.1 | the browser’s own work 126; drawing and the interface 76; waiting 53 | 106 | the browser’s own work 64; waiting 21; widgets’ runs 10 |
| oswego-1940 | 359 | 1.1 | the browser’s own work 121; drawing and the interface 77; waiting 54 | 105 | the browser’s own work 65; waiting 17; drawing and the interface 8 |

Read with care:
- "Widgets' runs" on opening is mostly `src/core.ts`, and there it is `validateWorkflow` checking each imported
  workflow (DRC: 1.6 s of its own, 2.3 s with `validateNetwork`), not a widget running. The rule puts `core.ts` with
  the runs because that is what it holds during a run.
- Five runs were not measured: on a fresh device their table is not yet fetched, and Run stops at it (below).
- The DRC run's 3.1 s of waiting is the street engine's worker and the device's store; work in a worker is not in a
  main-thread profile.

What the DRC open was made of, by function (one profiled open, 9.7 s): `putPayload` 2.5 s, almost all IndexedDB
copying what it is given, the first item the 110 MB network kept twice, inside the published document kept for Reset
(1,077 ms) and on its own (553 ms); `validateWorkflow` 1.6 s and `validateNetwork` 0.6 s; `payloadBytes` 0.8 s, the
storage line writing the network out as text to learn its size; the key 0.8 s; idle 1.8 s.

Changed, each with a test seen failing first:
- **The published document kept as its verified file** (`src/example-document.ts`): the bytes whose digest the catalog
  pins, 45 MB gzipped for DRC, in place of the parsed document. Its write 1,077 ms to about 10 ms, and the device no
  longer holds the network twice. Reset reads the bytes back; a document kept before 0.228 still resets. A byte array
  is counted by its length (it was 353,401 for 36,451 bytes written out as text) and never written to the small store,
  where it would come back an object. Tests: tests/an-example-is-kept-as-its-verified-file.test.mjs; the catalog's
  Reset test (no second fetch) passes unchanged.
- **The size handed on from the key**: the save already has the payload as text, and tells the storage line its
  length. tests/a-payload-is-read-once-to-key-it.test.mjs.
- **Run on a table not yet fetched is not a failed run**: "Not ready to run", the step named, no failure tone; it was
  "Run failed". tests/a-table-not-yet-fetched-is-not-a-failed-run.browser.mjs.

Measured again the same way: DRC open 9,658 to 7,678 ms (all three 7,660, 7,696, 7,678); charts 5,178 to 4,745; the
open-access example 2,693 to 2,378 (one earlier try at 18,246 ms, not reproduced). Left on the DRC open: checking
the imported workflows (2.3 s), the key (0.8 s), IndexedDB writing the network once (0.6 s).

### Area overlap check, every country (gis-kernel-5, 2026-12-03)

`measurementFault` over geoBoundaries' 233 simplified countries, Node, the same Mac, five runs each, median: 6.9 s in all,
4.3 ms the median country. Slowest: Canada 1.67 s (8,145 parts, 305,323 vertices), Greenland 0.70 s (1,947 parts,
953 holes), Norway 0.44 s, Indonesia 0.35 s, Australia 0.31 s.

### Reopening the open-access example (2026-12-03)

The practitioner's tab on this example showed Chrome's "Page unresponsive". A CPU profile of a reload in Chromium
(sampled every 0.5 ms, resolved through the build's source maps), with call counts from a counted trial build:

| Work in one reload | Calls | Self time |
| --- | --- | --- |
| `validateWorkflow`, each copying the whole workflow | 4 | 4.7 s |
| `validatePublishedGeometry` over the world's countries, 1.75 million vertices, each ending in a copy | 8 | 6.0 s |
| `boundaryFingerprint`, the same outline as text | 12 | 2.9 s |
| `payloadBytes`, every held payload as text, for the storage line | 29 | 1.8 s |
| `canvasN3` | 3 | 1.3 s |
| The workflow run again, as every reload does | 1 | most of the 25 s after the page is usable |

Changed: the outline checked without the copy nobody kept; its fingerprint taken once for the check and the study
area's statements; a payload's size kept under its digest, which names its content; a run validated once and planned
from that. Usable 12.5 s to 9.8 s, settled 37.5 s to 26.2 s, heap 2.6 to 2.06 GB. Tried and taken out: keeping the
fingerprint and the check per outline object, which a vertex moved in place would leave stale
(`tests/study-area.test.mjs` caught it).

The practitioner, asked what a reload should do: keep each workflow's last results on the device and show them,
running again only when something changed or Run is pressed. Built the same day (`src/kept-runs.ts`): the run is kept
by workflow in its own device database, matched on every step's settings and connections (data by digest, a step's
place on the canvas left out) and on the build, and the run line says "kept from the run of" and when. A reload of
this example then settled in 19.2 s against 27.6 s for running it again in the same session; CPU after the page was
usable went from 17.4 s to 4.4 s; heap after a forced collection was 1,620 MB both ways.

Found on the way: Chromium refuses one stored value over 133,169,152 bytes, and this run serialized to 409,148,035
(the source tables 327 MB and the outputs 307 MB as text, the map's polygons 137 MB of that). A run is therefore kept
in parts, 76 for this one, with an object two outputs share stored once. A single part past the ceiling is still
refused, and that workflow runs again on reload as before. Writing the run takes 3.1 s after it is on screen.
`?forget-datasets` and `?forget-everything` now remove the kept runs with the data. Tests:
`tests/a-reload-shows-the-last-run.browser.mjs` (Chromium and WebKit), `tests/kept-run-parts.test.mjs`.

## Queued, with the measure each will record

*Corrected 2026-12-14 (0.230 item 4, from the [audit of audits](audit_of_audits-2026-12-11.md)): the six 0.214 rows —
satellite files per period, CARTO vector tiles, worker-1, worker-5 to 7, parser-5 and payloads shared by digest — were
measured on 2026-12-04 and are under Recorded, so they are no longer listed here; and the 0.213 row for bilinear
sampling, convex hull and donut displacement, measured on 2026-12-11 (Gemini's review of PR #51).*

| Batch | Item | Kind | Measure, before and after |
| --- | --- | --- | --- |
| 0.213 | each kind of input pushed to the brink | capacity | table rows, layer vertices, raster cells, network junctions, satellite files, works in a search, caps lifted for the trial: the size at which the tab slows past use, runs out of memory, hangs or crashes, and what gave |
| 0.215 | the review's remaining findings | effectiveness | each as the review states it |
| 0.225 | the DRC example after experiment 252 | speed | still on the page's thread: the network checked on a first run (226 ms), drawing the map (610 ms); time from a click to its answer. The double keying on save done 2026-12-12 (890 to 531 ms, above) |

## What this does not establish

That a gain measured on one machine, one dataset or one test holds on another; or that the items not yet measured
have the gains their rows expect.
