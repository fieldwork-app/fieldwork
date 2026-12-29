# Limits outside the ledger

_Created 2026-12-03 · Updated 2026-12-28_

`widgets/caps.json` is meant to list every number that can refuse a practitioner's work, and `npm run validate:caps`
enforces it, but only over the 11 files in its `watchedFiles`. On 2026-12-03, while 0.213's item 0 was being started
(*"The ledger limits should be more about limits we discovered by pushing fieldwork to the brink not limits we set
arbitrarily"*, the practitioner, 2026-12-03), the validator was run over every file in `src/`: 81 exported numbers
outside those 11 are not in the ledger.

## What they are

| Class | Count | Meaning |
| --- | --- | --- |
| Capacity | 24 | Refuses, cuts or drops a practitioner's input or result past a size or count |
| Time | 8 | A timeout or pause that can stop a run |
| Artefact | 28 | Bounds something Fieldwork draws or controls (pixels, pages, concurrency); refuses no data |
| Not a limit | 21 | Tolerances, opacities, a standard's constant, key-derivation rounds, versions, defaults the practitioner can change |

Where the capacity and time limits come from: 2 capacity limits measured (`MAX_FRICTION_CELLS`, and
`OPENALEX_KEYLESS_LIMIT`, which is the service's own), 3 copied from another limit, the rest chosen. Of the chosen ones,
nine carry no comment saying why.

## Four that cut silently

Each drops part of what a person wrote or kept, and nothing on screen says so where they would see it.

| Limit | Value | What happens |
| --- | --- | --- |
| `MAX_NOTES` (`src/notes.ts`) | 200 | Notes past 200 are not read back; they are only counted as unreadable |
| `MAX_PUBLICATION_PART` (`src/project.ts`) | 20,000 characters | A longer publication entry is dropped when a project is read |
| `MAX_PLAN_PART` (`src/plan.ts`) | 4,000 characters | Plan text is cut, in the text box and when read |
| `MAX_PIN_PHOTOS` (`src/pin-photos.ts`) | 10 | Adding more says so; photos past 10 in a saved pin are dropped when read |

### 2026-12-03: the four cuts removed, then pushed

Each is gone from reading, so what was written is read back whole, each with a unit test that failed first. A cut not
in this list was found beside them and went too: a pin photo's caption, cut at 300 characters on reading and in its
field. The plan's text box and the caption field no longer stop at a length. Ten photos a pin stays where adding
stops, as decided on 2026-11-22; a saved pin holding more keeps them all.

Then pushed, on the census example's project, the notes all authored, 241 characters each:

| Notes | Characters stored | Notes view, Chromium | Heap, Chromium | Notes view, WebKit |
| --- | --- | --- | --- | --- |
| 200 | 48,196 | 333 ms | 199 MB | 301 ms |
| 1,000 | 240,196 | 423 ms | 212 MB | 572 ms |
| 5,000 | 1,208,196 | 790 ms | 239 MB | 816 ms |
| 20,000 | 4,858,196 | 2,246 ms | 410 MB | the store refused it |

A plan part and a publication part of a million characters each were kept whole through a reload, the Notes view
open in 315 ms (Chromium) and 464 ms (WebKit).

The brink is not the count or the length but the device's store: projects are kept in `localStorage`, which WebKit
refused at 4.86 million characters and Chromium took. Past it a save is refused and said ("Storage unavailable —
export to keep" beside the save state, and a failure message where a note or the plan is kept); nothing is cut. No
number replaces the four. Moving projects to IndexedDB, where node data already is, would move that brink; it is not
scheduled.

What this does not establish: typing in a text box holding a million characters, the write-up's own render at those
sizes, or a phone. One laptop, one run each.

### 2026-12-03: `MAX_LAYER_VERTICES` pushed

The cap lifted in a trial build only. A workflow of a study area, a Polygon layer and a Map, imported from a file; the
layer made of 500-vertex polygons, so features are vertices ÷ 500. Import is until the workflow is ready to run, run
the run itself, draw the Results map with every feature in it. One run each, this laptop.

| Vertices | File | Chromium: import, run, draw | Heap | WebKit: import, run, draw |
| --- | --- | --- | --- | --- |
| 1 million | 21 MB | 2.5 s, 1.9 s, 0.6 s | 553 MB | 1.7 s, 1.4 s, 0.9 s |
| 2 million | 42 MB | 5.1 s, 3.7 s, 1.2 s | 1.0 GB | 3.4 s, 2.7 s, 1.8 s |
| 4 million | 84 MB | 6.2 s, 8.0 s, 2.6 s | 1.4 GB | 4.7 s, 5.7 s, 3.0 s |
| 8 million | 168 MB | 11.3 s, 19.8 s, 5.2 s | 3.0 GB | 10.6 s, 12.8 s, 6.9 s |
| 12 million | 252 MB | 15.5 s, 32.1 s, 7.9 s | 3.8 GB | the tab crashed drawing the map |
| 16 million | 335 MB | the tab crashed while importing | | imported in about 40 s, then stopped answering |

Every feature was drawn at every size that finished. The brink is the tab's memory: about 370 to 550 bytes held per
vertex, where a vertex's two numbers are 16. Holding coordinates more compactly would move it; that is an efficiency
item, not scheduled. Asked the same day whether the cap should be 8 million, the largest size that ran in both
browsers, the practitioner set it at 6 million. It is in the ledger now (`layer-vertices`, platform, derived), and
`src/polygon-layer.ts` is a watched file, so a new number there cannot appear undeclared.

What this does not establish: real boundaries (uneven features, holes, many small parts), steps after the map
(joins, overlap, clipping), a project saved and reopened at these sizes, or a machine with less memory.

### 2026-12-03: `MAX_SNAP_SITES`, `MAX_ORIGINS` and `MAX_EDITS` pushed

In Node, on a synthetic street grid (junctions 80 m apart) and a 250,000-row table, each cap lifted in a trial build
only. Each went first to the code, not the brink: the time was spent repeating work, and three fixes removed it, each
giving the same answers as before (tests compare them).

| Limit | What took the time | Before | After |
| --- | --- | --- | --- |
| `MAX_SNAP_SITES` (100) | every junction measured from every site | 10,000 sites over 50,000 junctions: 31.8 s; 100,000 over 250,000: over 180 s | 0.07 s; 0.48 s |
| `MAX_ORIGINS` (10) | the whole network loaded into the kernel again for each origin | 1,000 origins over 250,000 junctions, 30 minutes: 67.2 s | 3.8 s |
| `MAX_EDITS` (2,000) | the log copied for each edit and filtered for each one taken back | 200,000 versions: 38.4 s | 26 ms |

After the fixes, what grows is what is handed on. Reachability from 10,000 origins over 250,000 junctions took 31.9 s
and returned 3.9 million junction points, 2.3 GB; 1,000 origins returned 396,000 in 3.8 s. 100,000 sites snapped in
0.5 s. A million versions of edits replay in 139 ms and their statements in the run are 106 MB.

What this does not establish: any of it in a browser tab, where the brink was found for polygon layers; the map or
table drawing 3.9 million points; Data quality's dialog listing tens of thousands of versions; how much of the store
an edit log takes. The caps are unchanged until the practitioner decides them.

**Decided 2026-12-03** (the practitioner: *"For caps, as you recommend"*): all three removed, because none was a brink.
Reachable junctions was then tried in a Chromium tab, cap lifted, over 250,000 junctions at 30 minutes on foot:

| Origins | Time | Junctions returned | Heap |
| --- | --- | --- | --- |
| 1,000 | 4.5 s | 395,707 | 342 MB |
| 3,000 | 12.5 s | 1,182,081 | 588 MB |
| 10,000 | 40.9 s | 3,935,693 | 1,440 MB |

The tab did not fail. What grows is the output, so the next brink is a map or a table drawing millions of points, not
the count of origins. `tests/caps-removed-after-the-brink.test.mjs` runs each step one past its old number; it failed
on all three before the change. Not established: the map or table drawing that output; WebKit.

**The map with many points, 2026-12-03**, Chromium, a workflow of one point layer read inline into an interactive map
and a figure (synthetic points spread over a study area):

| Points | Read | Run | Interactive map drawn | Figure drawn | Heap |
| --- | --- | --- | --- | --- | --- |
| 100,000 | 2.9 s | 10.4 s | 19.9 s, on the graphics card | 18.3 s, as one merged shape | 949 MB |
| 250,000 | 5.0 s | 21.9 s | 23.8 s, on the graphics card | 49.1 s | 1,530 MB |

Neither crashed. A point layer read from a file stops at 250,000 features, which is the ledger's `point-records`
(measured, experiment 175), and says so; 400,000 and 1 million were refused there. After the 250,000-point run the page
did not answer for about 36 s while the results and the map were prepared (one run, the machine under other load).
Not established: a computed layer past 250,000 points (Reachable junctions can give 396,000 from 1,000 origins) on the
map; WebKit.

### 2026-12-03: `RULE_CEILING` tried

In Node, through the vendored EYE reasoner, rules shaped as the compiler writes them (each a range test on one score,
so every subject is tried against every rule), the machine under heavy other load (load average 38 to 180):

| N3 rules | Subjects | Time | Memory |
| --- | --- | --- | --- |
| 64 (the ceiling) | 1,000 | 0.7 s | 192 MB |
| 64 | 10,000 | 5.8 s | 248 MB |
| 256 | 10,000 | 18.1 s | 240 MB |
| 1,024 | 10,000 | 67.7 s | 233 MB |
| 4,096 | 10,000 | 261 s | 288 MB |

Time grows with rules times subjects; memory does not. Nothing crashed: past the ceiling the cost is waiting, about
6.5 ms per thousand rule-subject pairs. A ruleset is written by hand, and the largest shipped compiles to 7. **Decided
2026-12-03: the ceiling stays** (the practitioner: *"Rule ceiling keep limits."*), as a guard on waiting, at 64. Not established: the
reasoner in a browser worker; rules that join subjects to each other, which would grow faster.

### 2026-12-04: `DRAWN_LINE_LIMIT` and `MAX_FACILITY_RECORDS` pushed

The two 0.213 left for 0.214 (the practitioner, 2026-12-03: *"For drawn line limit, etc, next batch."*). Neither is
changed here: the brink is recorded, and what each becomes is the practitioner's.

**Drawn lines.** A Line layer holding N lines drawn by hand, 20 positions each, with a Map, imported as a workflow file,
run, and its drawing map opened in Configure… with every line drawn (an SVG path for the line and one for its arrowheads).
Chromium, development Mac, 2026-12-04, against the local server. The 200-line cap refuses only a new line; a layer
holding more opens, so no cap was lifted for the trial.

| Lines | Workflow file | Import | Run | Drawing map opened | Heap |
| --- | --- | --- | --- | --- | --- |
| 200 | 0.1 MB | 0.0 s | 0.1 s | 0.6 s | 61 MB |
| 2,000 | 1.5 MB | 0.2 s | 0.1 s | 0.8 s | 133 MB |
| 10,000 | 7.4 MB | 0.6 s | 0.5 s | 2.6 s | 274 MB |
| 50,000 | 37.3 MB | 3.1 s | 2.5 s | 37.1 s | 924 MB |
| 100,000 | about 75 MB | | | the page did not answer a click within 30 s | |

So the drawing map, not the storage the TODO guessed, is where it gives: usable to about 10,000, slow at 50,000. 200
stays a judgement about drawing by hand, two orders of magnitude below that.

**Facility records.** The cap is checked on what a source returned, before the records are read. Reading and placing N
records inside a 1,000-vertex outline (`parseFacilityRecords`), Node 22, 2026-12-04: 20,000 in 0.07 s; 250,000 in 0.72 s
(154 MB); 1 million in 2.9 s (644 MB); 2 million in 6.1 s (1.0 GB). Reading is not the brink. What follows is: the
facilities are points, and the map was measured with 250,000 points in 0.213 (drawn in 23.8 s, 1.5 GB). The sources
themselves were not pushed: an Overpass answer or a country export of that size was not fetched.

**Decided 2026-12-12** (the practitioner, 0.228): `MAX_FACILITY_RECORDS` is removed, since it refused what a source
returned whole; tests/health-facilities.test.mjs reads 25,000 and failed first. `DRAWN_LINE_LIMIT` refuses only a new
line drawn by hand, so it follows the brink measured above: 10,000, where the drawing map opened in 2.6 s;
tests/line-draw.test.mjs failed first.

### 2026-12-06: `MAX_LINE_LAYERS` removed

Map 0.54.0 gave a map several line inputs and copied the polygon layers' limit of six, with no decision behind it. The
practitioner, 2026-12-06: *"Make it have no limit"*. A map takes as many line layers as are connected
(`tests/a-journey-draws-every-leg.test.mjs`: nine drawn, failed first at six). A map's whole count of layers is still
held by `MAX_MANAGED_LAYERS` (24), unchanged.

### 2026-12-12: the remaining caps pushed, and the ledger re-scanned (0.228, item 5)

Chromium, the development Mac (14 cores, 39 GB), against a trial build in its own worktree with the caps lifted; nothing
lifted here is in the product. None of these numbers is changed: what each becomes is the practitioner's.

**`MAX_BUFFER_M` (50 km).** Area around a point's buffer, called past the cap, through `bufferGeometry` and
`geodesicCircle`. Every buffer from 50 km to 8,000 km took 0 to 22 ms. A point's circle is exact to 19,000 km. A line's or
an area's edge is within 0.03% of the radius for a 600 km line and a 300 km square near the equator up to 1,000 km, and
within 0.9% to 8,000 km. The radius is not where it gives: a long shape is, at any radius, inside the cap too
([earth-10](earth-measure-standards.md)). Nothing measured was protected by 50 km.

**Lifted the same day** (the practitioner, 2026-12-12, with earth-10 fixed): a buffer's distance is any number of metres
from 0. The one-degree limit on a scope that windows a raster and the 80° latitude limit stay; neither is this cap.
tests/buffer-point.test.mjs failed first.

**A Map's polygon layers (`MAX_POLYGON_LAYERS` 6, `MAX_MANAGED_LAYERS` 24).** N Polygon layers of 20 areas of 200
vertices each into one Map, imported as a workflow file, run, and its static map drawn; three caps lifted for the trial
(the two named and the workflow's 50 steps, below).

| Layers | Areas | Vertices | Import to usable | Run | Static map drawn | Heap |
| --- | --- | --- | --- | --- | --- | --- |
| 6 | 120 | 24,000 | 0.8 s | 0.13 s | 0.56 s | 31 MB |
| 24 | 480 | 96,000 | 1.1 s | 0.26 s | 0.62 s | 120 MB |
| 48 | 960 | 192,000 | 1.6 s | 0.47 s | 0.66 s | 106 MB |
| 96 | 1,920 | 384,000 | 2.8 s | 0.90 s | 0.96 s | 405 MB |
| 144 | 2,880 | 576,000 | 4.2 s | 1.7 s | 1.2 s | 181 MB |
| 192 | 3,840 | 768,000 | 5.9 s | 2.7 s | 1.5 s | 552 MB |
| 384 | 7,680 | 1,536,000 | 9.5 s | 11.9 s | 3.0 s | 364 MB |
| 768 | 15,360 | 3,072,000 | not usable in 180 s (a 121 MB workflow file) | | | |

Every area of every layer was drawn. The run grows faster than the layers (0.47 s at 48, 11.9 s at 384), which is
worth a profile before the number is set. **Profiled 2026-12-12** (the practitioner: *"Yes to 5 profile it"*), in Node 22 on the
same layers with the two caps lifted in a scratch bundle only: the Map step was 310 ms at 48 layers and 5,440 ms at 192,
and 4,944 ms of that was `geometryBounds`, called once for each polygon layer on every area of every layer, to measure
how wide each layer is drawn. That also gave each layer the width of all of them, so a small layer beside a large one was
never said to be small. Measured once per layer in one pass now: 158 ms at 48, 619 at 192, 1,223 at 384 and 2,549 at
768, in step with the layers. What remains at 768 is copying each area as the layers are collected (`structuredClone`,
2.1 s, and the collector 1.1 s). tests/each-polygon-layer-is-measured-on-its-own.test.mjs failed first. Not measured
again in the browser, so the 384-layer run's 11.9 s above has no after; and the import of 768 layers, which did not
finish, was not profiled. `MAX_POLYGON_LAYERS` stays 6, the practitioner's number to set. Not tried: the interactive map, whose drawing order puts each layer in a pane
between Leaflet's marks (601) and the sites (640), so 39 layers is where panes would meet the sites, an obstacle in the
code rather than a brink; and the key's legibility, which is a judgement, not capacity. `MAX_AREA_INPUTS`,
`MAX_RASTER_LAYERS` and `MAX_GROUND_LAYERS` were lifted in the trial build and not pushed.

**Found on the way: each numbered port held its number twice.** `isPolygonPort` matched `polygons_[2-6]`,
`isRasterPort` `raster_[2-4]` and `isGroundPort` `ground_[2-4]`; raised alone, a cap would have dropped every port past
the old number without a word (the trial's first map drew 120 areas of 240). Each now counts to its own constant
(`numberedPort`, `src/raster-panels.ts`). And the layer list knew `ground` but not `ground_2` to `ground_4`: a second
georeferenced sheet was drawn and listed nowhere, the defect the module records for Rwanda's rasters. Fixed;
tests/every-ground-sheet-is-a-layer.test.mjs failed first.

**The ledger re-scanned.** Exported numbers outside the ledger's twelve watched files: 78 (81 on 2026-12-03). Not in the
table below and found this time, each read where it is used: `PANEL_BAR_LIMIT` (60, a chart panel's bars drawn as a line
past it, legibility), `MAX_OUTLINE_POINTS` (20,000, an outline simplified for drawing, legibility), `MAX_DRAWN_SIDE` and
`MAX_IMAGE_SIDE` (a raster drawn coarser past them, the cells unchanged, measured 0.133.0), `FIGURE_ROW_CEILING` and
`ATTACH_OVER` (50 rows, a write-up's figure; the count and caption say so), `FRAME_PAGE_ROWS` and `PREVIEW_ROWS` (pages,
not cuts), `CROSSTAB_MAX_COLUMNS` (12, no cross-tab offered past it), `FILENAME_CEILING` (48), `STOP_AFTER` (50,
Besag and Clifford's h, a method), `WIKIDATA_CANDIDATES` (10) and `REASONING_TIMEOUT_MS` (45 s, a refusing timeout:
"Reasoning exceeded 45 seconds. Reduce the dataset", added 2026-12-04 by the independent review's fixes, no decision on
record).

**`REASONING_TIMEOUT_MS` removed** (the practitioner, 2026-12-12). A call to the reasoner waits as long as it takes;
while it waits more than a second, the run's panel offers **Stop the reasoner**, which ends the worker and says "Stopped
before the reasoner answered". tests/the-reasoner-answers-each-call.test.mjs (failed first) and
tests/a-long-reasoning-is-stopped-by-the-person-running.browser.mjs.

**Limits written inline, never searched for before.** Every refusal compared with a literal number in `src/`, 68
comparisons; most are a name's length (60 or 100 characters). These refuse work by its size:

| Where | Refuses | Since |
| --- | --- | --- |
| `core.ts`, `validateWorkflow` | A workflow of more than 50 steps or 100 connections, whole. **Lifted 2026-12-12** | 2026-10-06, the first commit |
| `core.ts`, a point record | More than 50 attributes (**lifted 2026-12-12**); a text value over 1,000 characters; an attribute name over 100; an id over 80 | 2026-10-06 |
| `core.ts`, a step's place | x or y beyond ±10,000 on the canvas | |
| `case-series.ts` | More than 5,000 periods | |
| `point-grid.ts` | 2,000 sample locations or more | |
| `network-input-ui.ts` | A street network pasted as JSON over 2 MB | |
| `evidence.ts` | More than 20 evidence references a step, 100 a workflow | |
| `attribute-schema.ts` | More than 30 form fields, 50 attribute definitions, 100 allowed values | |
| `regression.ts` | More than 64 model columns: the kernel's, derived | |

Pushed: the workflow's 50 steps, by the layers table above (385 steps and 384 connections ran). The others are not yet
pushed.

**Lifted the same day** (the practitioner, 2026-12-12): the workflow's steps and connections, and a point record's
attributes, have no ceiling. tests/a-workflow-and-a-record-are-not-refused-by-their-size.test.mjs failed first. The
canvas's ±10,000 for a step's place stays and is not pushed; the trial had to lay 385 steps out in a grid to stay inside it.

### 2026-12-14: Contour lines' levels measured, not capped (Gemini's review of PR #51)

Contour lines has no limit on its levels. An interval small for the raster's range asks for more levels than a page can
hold: 1e-11 on a 0 to 1,000 m raster stopped with *Invalid array length*, in a run and in the Configure… preview, which
traces on every change. Two defects on the way were fixed with tests seen failing first: a level was rounded to ten
decimals, so an interval of 1e-11 gave each level ten times; and past 2^53 a step count stopped growing and the loop
never ended.

Measured in Node 22 (V8, Chromium's engine), the development Mac (Apple M3 Max), on the sea-level example's DeltaDTM
for Manila and on synthetic cones, intervals chosen to give the levels shown, shape smoothed at 45 m:

| Raster | Cells | 10 levels | 100 | 1,000 | 3,000 | 10,000 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Manila DeltaDTM | 517,680 | 0.13 s | 0.77 s | 8.2 s | 29 s | 150 s |
| cone, 500 × 500 | 250,000 | 0.05 s | 0.43 s | 4.5 s | 6.4 s | 21 s |
| cone, 1,000 × 1,000 | 1,000,000 | 0.08 s | 0.75 s | 8.0 s | 24 s | 82 s |
| cone, 2,000 × 2,000 | 4,000,000 | 0.29 s | 2.8 s | 30 s | 91 s | – |

The area below each level, for the same rasters: Manila 0.43 s, 3.1 s and 31 s at 10, 100 and 1,000 levels; the
cones 1.1 to 4 times their lines. Time goes with cells times levels, about 8 to 15 ns each for lines (most where the
ground makes many small lines, as Manila's does), so a level count alone is not the measure. Manila at 1,000 levels
made 618,249 lines.

**Decided 2026-12-14** (the practitioner: *"Ask when above 1 sec"*, then, the same day, *"I think we can up the 1s
to 3s"*): Configure… and a run ask before tracing whatever is estimated past three seconds. The first level is traced
and timed on the device, and what is left is its time times the levels (and bands, and rasters) still to trace, so
nothing is traced twice and a step of one level is never asked about. A first design timed a separate level before
tracing; the gate of 2026-12-14 failed on it where a one-level step over Manila, 251,865 cells, was asked about 1.3
seconds. It is a question, not a limit: Draw anyway, or OK, traces it. Not measured: in the browser, with the drawing;
on another machine.

## Capacity and time limits

| Limit | File | Value | At the limit | Origin |
| --- | --- | --- | --- | --- |
| `MAX_LAYER_VERTICES` | polygon-layer.ts | 6,000,000 | Refuses the file | Pushed 2026-12-03 (below); set at 6 million by the practitioner, declared in the ledger. Was 1,000,000, chosen |
| `MAX_FRICTION_CELLS` | friction-travel.ts | 16,000,000 | Refuses; the dialog warns first | Measured 2026-11-24, again 2026-12-02 |
| `MAX_FACILITY_RECORDS` | health-facilities.ts | 20,000 | Refuses; asks for a smaller study area | Chosen, no comment; pushed 2026-12-04 (above): reading is not the brink, the map's 250,000 points is |
| `POINT_LIMIT` | chart-points.ts | 250,000 | Refuses; asks to select rows | Copies `MAX_TABLE_ROWS` (measured, experiment 175) |
| `MAX_STRATA` | two-by-two-strata.ts | 1,024 | Adjusted estimates unavailable, with the reason | Copies the kernel's `MAX_STRATA` |
| `OPENALEX_KEYLESS_LIMIT` | literature-search.ts | 10,000 works | Stops paging; says a key gives the rest | The service's keyless limit, measured 2026-11-30 |
| `MAX_EDITS` | cell-edits.ts | | | Chosen, no comment; removed 2026-12-03 (below) |
| `MAX_SNAP_SITES` | network-snap.ts | | | Chosen, no comment; removed 2026-12-03 (below) |
| `MAX_ORIGINS` | reachable-nodes.ts | | | Chosen, no comment; removed 2026-12-03 (below) |
| `TYPED_ROWS` | data-table-ui.ts | 500 | Refuses; the field says so | Chosen with the practitioner, 2026-11-23 |
| `DRAWN_LINE_LIMIT` | line-draw.ts | 200 | Refuses; points to a file | Chosen; pushed 2026-12-04 (above): the drawing map slows past 10,000 lines |
| `RULE_CEILING` | authored-rules.ts | 64 N3 rules | Refuses | Chosen, above the largest shipped (7); kept after the trial (2026-12-03) |
| `MAX_BUFFER_M` | area-buffer.ts | 50 km | Refuses | Chosen; raised from 5 km, 2026-10-12 |
| `MAX_POLYGON_LAYERS` | polygon-layers.ts | 6 | Refuses | Chosen, 2026-11-13 |
| `MAX_AREA_INPUTS` | core.ts | 6 | No more ports; says so | Copies `MAX_POLYGON_LAYERS` |
| `MAX_LINE_LAYERS` | core.ts | | | Copied `MAX_POLYGON_LAYERS` (6), 2026-12-06; removed the same day (below) |
| `MAX_RASTER_LAYERS` | raster-panels.ts | 4 | No more ports; validation refuses | Chosen, 2026-11-13 |
| `MAX_GROUND_LAYERS` | core.ts | 4 | No more ports; validation refuses | Chosen |
| `MAX_MANAGED_LAYERS` | map-layer-list.ts | 24 | Refuses; says to split the map | Chosen, no comment |
| `LAYER_LABEL_LIMIT` | map-layer-list.ts | 60 characters | Refuses a group name; cuts other labels | Chosen, no comment |
| `MAX_EXPOSURE_LEVELS` | two-by-two-mapping.ts | 12 | A column with more levels is left out of the choices | Chosen |
| `MAX_NOTES`, `MAX_PUBLICATION_PART`, `MAX_PLAN_PART` | | | Above | Chosen; removed 2026-12-03 |
| `MAX_PIN_PHOTOS` | pin-photos.ts | 10 | Adding more says so | Decided by the practitioner, 2026-11-22; no longer cuts on reading |
| `ISOCHRONE_TIMEOUT_MS` | catchment-executor.ts | 45 s | Stops the isochrone; nothing changed | Chosen; removed 2026-12-29 (0.238 item 13), with the isochrone's 10 sites: a long run shows its sites done and Stop ends it |
| `BOOT_MS` | catchment-executor.ts | 4 s | Stops a worker that did not start | Chosen |
| `READ_TIMEOUT_MS` | satellite-sample-reader.ts | 120 s | Stops a file that does not answer | About 25 times the 4.7 s average file (experiment 182) |
| `REQUEST_TIMEOUT_MS` | satellite-catalog.ts | 20 s | Stops a catalogue request | Chosen |
| `OPEN_TIMEOUT_MS` | local-database.ts | 5 s | The device database is reported unavailable | Chosen |
| `OSM_PAUSE_MS`, `OSM_PAUSE_PER_MB_MS`, `OSM_PAUSE_MAX_MS` | network-throttle.ts | 60 s, 30 s a MB, 15 min | The next OpenStreetMap request waits | A courtesy to a public service, sized against the largest example |
| One stored value, Chromium | the browser | 133,169,152 bytes | IndexedDB refuses the write | The platform's, met 2026-12-03 keeping the open-access run (409 MB); runs are kept in parts below it (`kept-runs.ts`). A single part past it is not kept, and that workflow runs again on reload |

## Numbers written in place (2026-12-27)

This section answers TODO item 34 of 0.237, which asks for a count before anything is decided. On 2026-12-18 two
refusals were found that the ledger does not hold. `Point grid` refuses above 10,000 cells (`src/point-grid.ts:41`)
and `Voronoi catchments` refuses an area more than 50 km across (`src/catchments.ts:545`). `scripts/validate-caps.mjs`
reads only lines of the form `export const NAME = number;` in its 12 watched files. A number written where it is used
is not on such a line, so the validator cannot see it, whether or not its file is watched.

### How they were found

Every line in `src/**/*.ts` and `kernel/src/**/*.rs` was read for a comparison with a number of 2 or more, where
`throw`, `Err(` or `panic!` follows within three lines. That gives 155 lines in 56 files, and each was read and put in
one class.

| Class | Lines | Meaning |
| --- | --- | --- |
| Data refused by its size | 9 | A file, area, period count or model too large for the step |
| A setting's upper bound | 26 | A number the practitioner types, refused above a value |
| Text or list length | 47 | Labels at 60, 100 or 120 characters; 30 form fields; 20 evidence references a step |
| Not a limit | 73 | Latitude and UTM zone validity, file headers, minimums such as two tables, display cuts |

The sweep finds fewer than there are. It misses a number held in a local variable, such as Regression's
`columnCap` of 64, and one given as a default argument, such as the 100 sites a Voronoi takes (`sites(...,max=100)`,
`src/catchments.ts:534`). Four of the 73 refuse a place rather than a size, so they are recorded here and not
classed as caps. Three refuse latitudes past 80° (`src/area-buffer.ts:29`, `src/buffer-point.ts:162`,
`src/street-network.ts:308`), and one refuses an area that crosses 180° (`src/study-area.ts:307`).

### The nine that refuse data by its size

| Where | Number | What is refused | Where it came from |
| --- | --- | --- | --- |
| `src/point-grid.ts:41` | 10,000 cells | A study area's grid. At the 250 m default that is about 25 km square, and at the widest spacing allowed (1,000 m) about 100 km square | Chosen, 2026-10 (`6b796942`); no measurement |
| `src/point-grid.ts:45` | 2,000 points | Grid points inside the area, about 2,000 km² at 1,000 m. It binds before the 10,000 does | Chosen; the comment says only that refusing is better than cutting |
| `src/catchments.ts:545` | 50 km | A Voronoi's area, measured corner to corner in UTM | Chosen in the first catchment commit (`8edf2a13`); the message calls it a prototype's |
| `src/case-series.ts:279`, `:304` | 5,000 periods | A record spanning more than 5,000 periods, and a date range giving more than 5,000 | Chosen |
| `src/regression.ts:309` | 8,000,000 values | Rows × columns of a model | Copies the kernel's `MAX_CELLS` (`kernel/src/glm.rs:26`) |
| `src/app.ts:9271` | 5 MB | A GeoJSON file chosen to replace a step's data | Chosen, no comment |
| `src/network-input-ui.ts:241` | 2 MB | A network JSON pasted or loaded | Chosen, no comment |
| `src/input-data.ts:135` | 100,000 attempts | Synthetic points that cannot be placed in a narrow boundary | Chosen; a loop guard, and it says so when it stops |

### The kernel's own limits

These are declared as named numbers in Rust, and the ledger cannot read Rust. Each one sizes a fixed buffer in the
kernel's memory and refuses whatever does not fit in it. None of them is in `widgets/caps.json`.

| Constant | Value | Refuses |
| --- | --- | --- |
| `MAX_ROWS` (`glm.rs`) | 250,000 | A regression's rows; the kernel refuses and Regression says so (`src/regression.ts:333`) |
| `MAX_COLS` (`glm.rs`) | 64 | A regression's columns (63 for a negative binomial) |
| `MAX_CELLS` (`glm.rs`) | 8,000,000 | Rows × columns |
| `MAX_STRATA` (`lib.rs`) | 1,024 | Two-by-two's strata (the check TODO asked for in this item) |
| `MAX_STRATIFIED_EXACT_WIDTH`, `MAX_STRATIFIED_EXACT_WORK` (`lib.rs`) | 4,096; 2,000,000 | A stratified exact test's support and its work |
| `MAX_EXACT_SUPPORT` (`lib.rs`) | 100,000 | An exact interval's support |
| `MAX_MATCHED_DISCORDANT_PAIRS` (`lib.rs`) | 100,000 | A matched analysis's discordant pairs |
| `MAX_MEANS_VALUES` (`lib.rs`) | 65,536 | Values given to the means routine |
| `MAX_TREND_ROWS` (`lib.rs`) | 1,024 | Rows of a trend test |
| `MAX_SEASONAL_PERIODS` (`surveillance.rs`) | 10 | Seasonal periods in the aberration baseline |
| `MAX_ACTIONS` (`declared.rs`) | 16 | Responses in a declared disease model |
| `MAX_DRAWS_PER_POINT` (`donut.rs`) | 1,000,000 | Draws for one displaced point; past it the point is marked as unreachable, not refused |

### Point grid and Voronoi, measured (2026-12-27)

The practitioner decided on 2026-12-27: *"For 1, as you recommend. For 2 measure."* Both were pushed in Chromium on
the development Mac, on 4198, with each refusal raised in the code the page loaded and the tree left as it was. The
probes are in `scripts/probes/`: `point-grid-generation.mjs`, `point-grid-pushed.mjs`, `voronoi-pushed.mjs` and
`voronoi-accuracy.py`. The boundaries are real units from the boundaries repository.

**Point grid, end to end.** A study area, then Point grid, then a Map and a Table. Run is timed from pressing Run to
*Run complete*; the map and table are timed to their figure on screen; the heap is read after the map and table are
drawn.

| Area | km² | Spacing | Points | Run | Map | Table | Heap after |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Rwamagana district, Rwanda | 681 | 250 m | 10,909 | 1.1 s | 0.3 s | 0.1 s | 164 MB |
| Western Province, Rwanda | 5,879 | 500 m | 23,514 | 3.0 s | 0.5 s | 0.3 s | 223 MB |
| Western Province, Rwanda | 5,879 | 250 m | 94,075 | 10.6 s | 1.8 s | 0.9 s | 1,029 MB |
| Sierra Leone | 72,613 | 1,000 m | 72,636 | 6.8 s | 1.3 s | 0.6 s | 792 MB |
| Upper Uele, DRC | 91,450 | 1,000 m | 91,470 | 7.6 s | 1.6 s | 0.7 s | 997 MB |
| Sierra Leone | 72,613 | 500 m | 290,487 | 28.1 s | 6.6 s | 2.9 s | 2,170 MB |

Every run completed, and the page answered a click within 40 ms afterwards. Today Point grid refuses every row of
this table: each needs more than its 10,000 cells (Rwamagana at 250 m needs 16,560), and each makes more than its
2,000 points. Rwamagana at 1,000 m (1,050 cells, 682 points) is within both.

**What it costs to make the grid is not what costs memory.** Making the points alone (`point-grid-generation.mjs`,
uncapped copies of `gridPoints`) used about 15 MB of heap for Western Province at 250 m, and 200 MB for 1.16 million
points over Sierra Leone at 250 m (41 s). Passing the boundary to the kernel once for all the points, rather than once
for each point, saved only about 20%. The run as a whole holds 7 to 10 KB a point, so most of the memory is in what
the run builds around the points: the per-point facts in the receipt, the copies the Map and the Table make, and
what is kept. That is a finding for `efficiency-and-effectiveness-first`, not a reason for a limit.

**A measured limit did not apply.** `MAX_POINT_RECORDS` (250,000, measured on 2026-11-19) says it refuses *"a map or
table given more than that"*. The Map and the Table drew 290,487 points from Point grid. The constant is checked where
Point data reads a file, pins and synthetic points (`src/core.ts:762`, `src/input-data.ts`), and not on the way into
a map or a table.

**Voronoi catchments: the 50 km governs nothing measured.**

| What | Result |
| --- | --- |
| Time against extent, 2,000 sites | 177 ms at 50 km, 177 ms at 200 km, 180 ms at 600 km |
| Time against sites, 200 km | 100: 1 ms; 500: 14 ms; 2,000: 177 ms; 5,000: 1.1 s; 10,000: 4.2 s |
| A different site than the geodesically nearest, 100 sites, 20,000 places | 50 km: 0 to 2 places, the worst 0.12 m farther; 200 km: 2, 0.88 m; 400 km: 3, 11 m; 1,200 km: 3, 56 m (0.05%) |
| 1,200 km square around 3.5° N | Refused by the projection's own guard, because it crosses the equator |

The cells are drawn by straight-line distance in one UTM zone. Against the geodesic nearest site on WGS84 (pyproj's
`Geod`), that changes the site for at most 3 places in 20,000 at any extent the zone allows. The projection already
refuses a coordinate more than 6° from its central meridian or in the other hemisphere (`src/catchments.ts:427`),
which bounds the extent by what the method can do. The 100 sites (`src/catchments.ts:534`) were not reached in
time either: the cost grows with the square of the sites, 4.2 s at 10,000.

**What this does not establish.** One machine, one browser (Chromium), sites placed at random and not as clinics are.
Not a 4 GB laptop, where 2 GB of heap may not be available; not WebKit; not how a map of 290,000 points reads.
Accuracy was measured against a geodesic nearest site, which is what a straight-line catchment approximates, not
against travel on roads.

### The 20 owed, read and measured (2026-12-27)

After Point grid and Voronoi were set from measurement, 20 remained owed. Each was read where it is used. Those that
bound work were timed on the kernel's own WebAssembly in Node 24, which runs it on V8, Chromium's engine; a time in a
browser tab is not claimed. The probes are `probe_kernel_caps.mjs`, `probe_strat.mjs` and `probe_tbt.mjs`, kept in the
session's scratchpad, not the repo.

**Five bound the work, and none of the five is near what it costs.** Each time is the mean of three runs, at the cap.

| Constant | At the cap | What happens past it |
| --- | --- | --- |
| `MAX_EXACT_SUPPORT`, 100,000 | Fisher's exact test 6 ms; the exact interval of the conditional odds ratio 340 ms; both linear in the support | Two-by-two says so: *More than 100,000 tables share these margins*. Reached only when both a row and a column margin pass 100,000, as in 240,000 people half exposed and half ill |
| `MAX_MATCHED_DISCORDANT_PAIRS`, 100,000 | The exact test 2 ms; its exact interval 190 ms; linear | The exact results are not given |
| `MAX_STRATIFIED_EXACT_WORK`, 2,000,000 | 20 strata of 100 people each, 37 ms | The kernel refuses 25 strata of 100 people each. **No step calls the stratified exact odds ratio**, so nothing a practitioner sees was refused; corrected the same day, after it had been put to the practitioner as refusing a small study |
| `MAX_STRATIFIED_EXACT_WIDTH`, 4,096 | A fixed buffer of 4,097 numbers, 33 KB | The work cap binds first in the cases timed |
| `MAX_DRAWS_PER_POINT`, 1,000,000 | Its comment states half a second in Chromium, measured when it was set | The point is marked as one whose ring reaches nothing; not a refusal |

**Eight size a fixed buffer, and the regression's three hold most of the kernel's memory.** The kernel asks for
86.7 MB when it loads, before anything runs. The regression's rows × columns buffer (`MAX_CELLS`, 8,000,000 numbers) is
64 MB of that, and its row buffers (`MAX_ROWS`, 250,000, also in `negbin.rs` and `glm_survey.rs`) about 16 MB more.
`MAX_ROWS` was measured on 2026-11-04 (experiment 175: 250,000 rows of a Poisson fit with strata and HAC in 2 s);
`MAX_CELLS` is that times 32, and `src/regression.ts:309` repeats it as a bare 8,000,000. `MAX_COLS` (64) sizes arrays
on the stack. `MAX_STRATA` and `MAX_TREND_ROWS` (1,024 each) are buffers of 32 KB and 24 KB. **`MAX_MEANS_VALUES`
(65,536) sizes a buffer nothing in `src/` uses:** no TypeScript calls the means routines.

**Three are a method's own bound, not a limit on data.** `MAX_SEASONAL_PERIODS` (10) is Noufaily's ten seasonal
blocks. `MAX_KMER_HITS` (8) skips, when seeding an alignment, a 9-letter word found more than 8 times, as repeats
are; nothing is refused. `MAX_ACTIONS` (16) is how many responses a disease model can declare, a list's length.

**Four in TypeScript are chosen.** A GeoJSON file chosen to replace a step's data, 5 MB (`src/app.ts:9271`); a network
JSON edited in place, 2 MB (`src/network-input-ui.ts:241`); a case series of more than 5,000 periods, in two places
(`src/case-series.ts:279`, `:304`), whose comment says it guards against a typed date that would count a century by
the hour. The fifth, 100,000 attempts to place synthetic points (`src/input-data.ts:135`), is a loop's guard: it
stops and says so when a narrow boundary cannot take them.

**What this does not establish.** The times are V8 in Node, not a browser tab, and not WebKit. That a buffer of 64 MB
costs memory a page would otherwise have: V8 reserves WebAssembly memory, and whether the operating system commits
pages never written was not measured. That an exact test is the right test at 240,000 people; that is a statistical
judgement, not a cost.

**Decided 2026-12-27** (the practitioner, choosing each recommendation): the three work caps on exact tests
(`MAX_EXACT_SUPPORT`, `MAX_MATCHED_DISCORDANT_PAIRS`, `MAX_STRATIFIED_EXACT_WORK`) are removed, the fixed buffer and the
safe-integer guard kept, and the largest tables pushed in Chromium to report their times; the regression's buffers grow
on demand, in 0.238 beside the raster statistics' move to the kernel; the three method bounds are reclassified and the
unused means routines removed; the two file sizes are pushed in Chromium and removed or set from that, and the 5,000
periods kept as a declared judgement that names the date that caused it.

**Done 2026-12-27.** The three caps are gone from `kernel/src/lib.rs`. The matched pairs keep a bound at
4,294,967,295 discordant pairs, the count the kernel holds them in. The means routines and their buffer are deleted;
no step had ever called them, and Descriptive statistics computes its own in TypeScript, by R's type 7, where the
kernel's gave another convention. Three constants are reclassified in `widgets/caps-in-place.json` and `owedCeiling` is
13. `kernel/src/lib.rs`'s `the_exact_tests_reach_past_the_old_work_limits` and
`tests/exact-tests-reach-past-a-hundred-thousand.test.mjs` failed first.

**What the removal costs, measured in Chromium 156 on 4198.** Each figure is Two-by-two's whole computation, on a table
half exposed and half ill, so the number of tables that share the margins is as large as it can be for its size:

| Table | Tables sharing its margins | Time |
| --- | --- | --- |
| 240,000 people | 120,001 | 2.1 s |
| 1,000,000 people | 500,001 | 8.7 s |
| 4,000,000 people | 2,000,001 | 34.8 s |
| 10,000,000 people | 5,000,001 | 86.9 s |
| 120,500 matched discordant pairs | | 0.45 s |
| 1,000,500 matched discordant pairs | | 3.7 s |
| 4,000,500 matched discordant pairs | | 14.5 s |

The time follows the smaller of the exposed and the ill, not the number of people: Snow's table of the two companies, 186,787 people, has
862 deaths, so 863 tables share its margins. Two-by-two runs on the page's thread (`src/run-epidemiology.ts:193`),
so the tab does not respond until it finishes. Before, a table past 100,000 gave no exact results and said so.

**The four in TypeScript, 2026-12-27.**

- **The 5 MB GeoJSON file was guarding dead code.** The **Replace data** button that opened it stopped being drawn in
  0.200.0 (2026-11-25), when the steps moved to reading from a table. The handler, the hidden file input and the
  number were removed together.
- **The 2 MB network JSON is removed.** In Chromium, network JSON already in the edit box parsed in 4 ms at 1.6 MB,
  20 ms at 8 MB and 108 ms at 33 MB. Putting it into the box took 0.4 s, 2.3 s and 10 s. That cost is bounded by
  `JSON_EDITOR_ELEMENT_LIMIT`, measured on 2026-10-22, which decides whether the box is offered at all.
- **The 5,000 periods are replaced by a measured limit, 150,000** (`MAX_SERIES_PERIODS`). The practitioner chose first
  to diagnose rather than refuse. A fence on the dates (1.5×IQR or 3×IQR) was then tried and flags Hagelloch's own late
  cases, so the practitioner chose to state the span and flag nothing. Pushing it in Chromium then found a ceiling:
  a century by the hour, 876,577 periods, hung the tab for more than 10 minutes and failed at the browser's longest
  string. So the limit was set from measurement (the practitioner: option 1). By the hour, 30 cases and one date
  pushed back, run to a Chart (`scripts/probes/case-series-pushed.browser.mjs`):

  | Periods | Run | Drawn | Heap |
  | --- | --- | --- | --- |
  | 50,000 | 1.7 s | 5.7 s | 364 MB |
  | 100,000 | 3.5 s | 11 s | 703 MB |
  | 150,000 | 5.2 s | 18 s | 1.1 GB |
  | 200,000 | crashed the tab once; ran once, 24 s | | 1.4 GB |
  | 300,000 | 6.0 s | 47 s | 1.7 GB |
  | 450,000; 600,000 | ran, then the page did not answer a click within 15 s | | |

  The first run of this probe waited on a selector that never matched, so its "more than 5 minutes" were the probe's,
  not the page's; the table above is from the corrected probe. The step's line in Methods now states the span.
  `tests/a-long-case-series-is-counted-and-its-span-said.test.mjs` failed first.

Owed 13 to 9. Left: the kernel constants `MAX_DRAWS_PER_POINT`, `MAX_STRATA`, `MAX_TREND_ROWS`,
`MAX_STRATIFIED_EXACT_WIDTH` and `MAX_COLS` to declare; `MAX_ROWS` and `MAX_CELLS` with the regression's buffers in
0.238; the 100,000 attempts to place synthetic points, a loop guard, to classify; and the regression's repeated
8,000,000.

**The kernel's four, 2026-12-27.** The practitioner chose for each:

- **The 1,024 strata and 1,024 trend levels grow on demand** (*"Grow on demand now"*; Two-by-two 0.15.0). Both were
  fixed buffers in `kernel/src/lib.rs`, mirrored in TypeScript, refusing more. They are now room that grows to the
  table (`kernel/src/grown.rs`). A Rust test of 100,000 strata and 5,000 levels failed first. Removing the mirrors
  found that the two legacy Woolf ratios never checked the count against the buffer; they now do.
- **Pushing the trend found a slow read.** Each level's two cells filtered the whole table, so 50,000 levels took
  53 s. The trend now sorts the rows to their levels in one pass, as the strata already did.
  `the trend reads the table once` failed first, at 16,000,000 reads of 4,000 rows.
- **`MAX_DRAWS_PER_POINT` is declared** (`donut-draws`: artefact, derived). It refuses nothing: past a million draws
  the point is moved and flagged. The kind is artefact because what it bounds is the kernel's own random draws.
- **The 100,000 attempts to place synthetic points are listed as not a limit.** The loop guard is on made-up points,
  not on a practitioner's data.
- **`MAX_STRATIFIED_EXACT_WIDTH` stays owed**, with the stratified exact odds ratio that no step calls yet. Wiring it,
  with a lab check, is 0.238 item 11. `MAX_COLS` and the regression's 8,000,000 cells go with its buffers, item 9.

Count tables in Chromium on the development Mac, imported as a workflow and run to a table
(`scripts/probes/two-by-two-strata-pushed.browser.mjs`). The trend times are after the one-pass repair:

| Table | Run | Shown | Heap |
| --- | --- | --- | --- |
| 10,000 strata | 1.3 s | 1.0 s | 148 MB |
| 50,000 strata | 5.9 s | 5.1 s | 342 MB |
| 62,500 strata (250,000 rows) | 7.4 s | 6.1 s | 386 MB |
| 10,000 trend levels | 0.8 s | 0.7 s | 103 MB |
| 50,000 trend levels | 3.7 s | 3.9 s | 322 MB |

What bounds each now is elsewhere. 100,000 strata of four cells are 400,000 rows, past what a Table input holds
(`table-rows`, 250,000). 100,000 trend levels were not saved: the scores are a setting of the step, held in the
workflow document in local storage, and 100,000 of them do not fit. The first probe's 85 s to show 50,000 strata was
the probe's own `:has(:text())` wait over the table, found by profiling; the table above is from a plain wait.

Owed 9 to 5. Left: `MAX_STRATIFIED_EXACT_WIDTH` (0.238 item 11); `MAX_COLS`, `MAX_ROWS`, `MAX_CELLS` and the 8,000,000
(0.238 item 9).

### What it means for the ledger

The ledger says every magnitude in a watched file is declared. That holds only for numbers written as exported
TypeScript constants. There are two ways to make it hold, and choosing between them is a decision, not a repair:

1. **A refusing number must be an exported constant, and so declared.** This can be enforced: the sweep above becomes
   the validator's second pass and fails on any refusal written as a bare number. The kernel's constants would be read
   too, from Rust.
2. **The validator reads numbers written in place.** It would then have to guess which comparisons are limits. On the
   counts above, it would guess wrong on about half of the lines.

**Decided 2026-12-27: the first** (the practitioner: *"For 1, as you recommend"*). Built the same day:
`scripts/caps-in-place.mjs` reads every file in `src/` and `kernel/src/` as the sweep did, and every kernel constant
named `MAX_*`. `npm run validate:caps` fails on any it finds that is neither declared in `widgets/caps.json` nor listed
in `widgets/caps-in-place.json` with its class. That list holds 208 expressions: 95 not limits, 56 lengths, 41
settings, and 23 **owed** a declaration (the nine above that refuse data by its size, and 14 kernel constants). The
owed total is held to `owedCeiling`, lowered as each is declared, measured or removed, and never raised.
`tests/a-refusing-number-is-declared.test.mjs` failed first.

The owed ones were not declared outright, because the ledger's own ratchet stops it: 10 discovery caps already rest
on a number nobody measured, against a ceiling of 10 that may never be raised, and most of the owed would join them.
Each moves into the ledger when it is measured, set from a measurement, or removed.

**Found on the way: that ceiling had never failed the gate.** `scripts/validate-caps.mjs` added the ceiling's
problems after it had decided whether to exit, so a ceiling crossed in either direction was reported to nobody.
The exit now comes after them; `tests/the-caps-ceiling-fails-the-gate.test.mjs` failed first, on a copy of the
ledger with the ceiling one below and one above the count. The ledger as it stands passes: the count was 10 all along.

Moving a number into a constant changes no behaviour. Declaring it means saying where it came from, and for the 9 and
the kernel's 13 that is "chosen" nearly every time. The values themselves are the practitioner's to set
(`no-limits-without-decision`).

### The street network's limits, pushed (2026-12-29, 0.238 item 13)

The ten discovery caps that rest on no measurement are all the street network's. Each was read where it is used,
and the two that bound what the tab holds were pushed in Chromium. The pushes used a made-up street grid
(junctions 80 m apart, four directed segments each), written as a network this application saves. It was uploaded
to Street network in Configure…, Apply was pressed, and the page was reloaded. Nothing was sent to OpenStreetMap.

| Junctions | File | Read | Apply, saved to the device | Reload | JS heap |
| --- | --- | --- | --- | --- | --- |
| 10,000 | 2.8 MB | 0.2 s | | | 24 MB |
| 250,000 | 59 MB | 1.4 s | | | 106 MB |
| 1,000,000 | 241 MB | 4.3 s | 16.3 s | 6.3 s | 489 to 675 MB |
| 1,960,000 | 482 MB | 8.8 to 9.2 s | 17.2 s | 11.6 s | 0.8 to 1.4 GB |
| 2,250,000 | 554 MB | fails at 0.7 s | | | |

**The brink is a string's length, not the graph's size.** A file is read whole as text, and Chromium's longest string
is 536,870,888 characters. The 1,960,000-junction file padded with spaces to exactly 536,870,888 bytes was read
(9.1 s). One byte more failed. The message shown is "Unexpected end of JSON input", which says nothing about the
cause: **a defect**, to repair with a test that fails first.

**What each of the ten does:**

- **`NETWORK_NODE_LIMIT_MAX` (1,000,000) refuses a graph limit set above it.** It is not a brink: 1,960,000 junctions
  were read, kept and reloaded. At 600 bytes a junction, the ceiling allows a 600 MB response or file, which is past
  the string limit above.
- **`NETWORK_NODE_LIMIT` (50,000), `BYTES_PER_NODE` (600) and `FEATURES_PER_NODE` (4) refuse nothing by
  themselves.** They size how much one request to a public Overpass instance may carry. A larger area is split into
  tiles by that budget. That is a courtesy to a donated service, like `OSM_PAUSE_MS`, not a bound on the tab. The
  same budget also refuses an uploaded file larger than the graph limit allows (`importNetwork`). That refusal has no
  service to protect: the file is already on the device.
- **`SEGMENTS_PER_NODE` (2.5) refuses nothing.** It is measured where it is used: 2.19 segments a junction in Soho, and
  2.06 on Ituri's driving network (2,376,576 over 1,152,974, experiment 129).
- **`DOWNLOAD_FLOOR_BYTES` and `DOWNLOAD_FLOOR_FEATURES` refuse nothing.** They are floors under the budget, and at the
  default they never apply: 50,000 junctions give 30 MB and 200,000 features, above both floors. They apply only when
  the graph limit is lowered below about 26,700.
- **`MAX_EDGE_METRES` (1,000 km) is a unit check.** The longest real segment met is 100,723 m, in Ituri.
- **`ATTEMPT_MS` (3 minutes) and `TOTAL_MS` (5 minutes) are waits on a service.** They depend on how fast the service
  answers, which a stub cannot measure. 180 s is OSMnx's request timeout.

**Unseen by the ledger: `[timeout:25]` in every Overpass query** (`src/street-network.ts`, the download and the count).
It tells the server to stop the query after 25 seconds. Overpass's own default is 180. A tile whose query runs past
25 seconds fails on the server, and tiles are split by size, not by time.

**Decided 2026-12-29**, on four questions:

- **The ceiling and the upload refusal are removed** (*"Remove both"*). A file too long for the browser says so, with
  its size. Built as Street network 0.20.0.
- **The six that refuse nothing are listed as such** (*"Courtesy, not limits"*). The default and the two per-junction
  rates are kind `courtesy`, a new kind for what bounds one request to a donated service. The two floors and
  `SEGMENTS_PER_NODE` are kind `none`.
- **`[timeout:25]` becomes 180** (*"180 s, as OSMnx"*), declared as `OVERPASS_QUERY_TIMEOUT_S`.
- **The waits are decided, and the longest segment is a unit check** (*"Declare as decided"*). `ATTEMPT_MS` and
  `TOTAL_MS` take a new basis, `decided`, which no longer counts against the ceiling. `MAX_EDGE_METRES` is kind `none`.

`chosenDiscoveryCeiling` is 0. `tests/a-street-network-is-not-capped.test.mjs` failed first on 0.19.2.

What this does not establish: drawing these networks on a map, an isochrone or route over them, a real network of
this size (OSM data is uneven), WebKit, or a machine with less memory. The byte rates per junction were not
re-derived at province scale, because that needs real Overpass responses.

## What follows

These are the inputs to 0.213's item 0: each capacity limit is pushed until the tab slows past use, runs out of memory,
hangs or crashes, then set from that, removed, or kept and said to be a judgement about legibility; each is then
declared in the ledger, and the ledger's watched files widened so a new one cannot appear unlisted. The four silent
cuts are the first to change, because they lose a person's writing without saying so.

## What this does not establish

That any of these numbers is wrong; only where it came from. The 81 were classified on 2026-12-03 by a delegated reader
that read each definition, its comment and its uses; the four silent cuts were checked by hand in the code. Numbers
that are not exported, or are written inline, were not searched for on 2026-12-03; the section above (2026-12-27)
searched for those that refuse, by a pattern that undercounts.
