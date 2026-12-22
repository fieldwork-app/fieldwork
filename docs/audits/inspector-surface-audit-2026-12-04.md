# Inspector panels against 186's standard

_Created 2026-12-04 · Updated 2026-12-21_

The practitioner, 2026-12-03: *"The Inspector Panel standardization we conducted earlier did not seem to apply standards
on all widgets. It put a Configure button but did not change the surface economy of the panel consistently across
widgets. Perhaps this needs another audit."* This is that audit. The standard is
[186](../experiments/186-one-standard-inspector.md)'s:

1. Name
2. Inputs
3. Settings: one plain sentence and **Configure…**
4. Result: one status line
5. Manual · Evidence · Version
6. Duplicate and Remove

Everything specific to the widget lives in its dialog.

## How it was measured

- **Which widgets:** every widget not retired in `widgets/classification.json`, 55 of them.
- **How each was shown:** each in its own fresh page, Chromium, on 0.213.0 with the fixes from Copilot's first review
  (ff7e2961). The widget was added to a blank canvas after a Point observations source, or after Raster input for the
  two raster steps, then selected. It was not connected and not run.
- **What was recorded for each:**
  - the standard sections present, in order;
  - every visible control, with the section it sits in;
  - the visible characters of the whole panel and of each section;
  - the text outside every section.
- **The title check:** each widget's recorded title was checked against its own type. A first pass that reused one page
  for every widget carried one widget's panel into the next ones, and was discarded.
- **What does not count against a widget:** the "Apply label" button beside the Name, and the "What was checked" and
  "What changed" disclosures under Version.
- **Uses:** the number of the 14 example repositories in `widgets/examples.json` that use the widget. The built-in
  examples (Snow, Hagelloch and the others in the application) are not counted there, so a widget with 0 can still
  appear in a built-in example.

## The count

**9 of 55 meet the standard.** 46 depart from it in at least one way. Of the 13 used in five or more example
repositories, 2 meet it (Tabular data and Values on the study area).

Surface economy, in visible characters of the whole panel, before a run:

- the smallest is 236 (Georeferenced map image);
- the median is 426;
- the largest is 1,037 (Map), then 916 (Study design) and 774 (Polygon layer).

The six widgets without the standard (inspector-1) hold 536 to 677.

## Findings

**inspector-1 · Six widgets have no standard Inspector at all.**
- **Which:** Filled gaps, Point grid, Reachable corridor, Snap sites to the network, Combined area and Travel time band.
- **Why:** none is in `STANDARD_INSPECTOR` (`src/app.ts`).
- **What the panel shows:** the description, links, disclosures and input lists, with no section headings, no Settings
  sentence and no Configure….
- **No setting control:** no control on the panel changes any of their settings (for example, Point grid's spacing,
  250 m when added, or Travel time band's minutes). This audit did not establish whether they can be changed anywhere
  else.
- **Text outside any section:** 769 to 3,043 characters (`textContent`, hidden disclosures included).

**inspector-2 · Two widgets have the sections but not the fifth.**
- **Which:** Polygon layer and Study design.
- **What departs:** they show Manual and references outside any section, worded "Manage references" instead of
  "Evidence (n)", with no Version line.
- **Extra text:** each also carries about 800 characters outside the sections, the widget's long description among
  them.

**inspector-3 · Controls on the panel beside Configure…, in Settings.**
- **Study area:** Configure countries…, the units' name field, and Select area on map.
- **Map:** Manage layers… beside Configure….
- **Clipped raster:** Draw the boundary on the map….
- **Done for Study area 2026-12-04, in 0.214** (the practitioner chose one Configure…): Configure… opens the map, whose
  dialog holds the countries and what the units are called; the countries' own dialog is folded in.
  `tests/study-area-one-configure.browser.mjs` failed before the change. Map's Manage layers… moved with inspector-6.

**inspector-4 · Actions in Result.**
- **Point observations:** Table, JSON, Quick look, Data quality and a page-size list.
- **Clipped raster:** Download GeoTIFF and Add raster map.
- **Find health facilities:** Retrieve facilities, the case already named in the TODO.
- **Cases by period:** Add epidemic curve.

**inspector-5 · "Run and view this table" sits in two different places.**
- **Where it is:** 14 table-making widgets carry it. For 11 it sits outside every section, above the widget's own title,
  with the sentence "This step emits a table, made when the workflow runs." For 3 (Total within groups, Select rows by
  value and Relate a column from another table) it is inside Result.
- **Cases by period:** has it outside, and Add epidemic curve in Result.
- **The finding:** one control, two places.
- **Done 2026-12-04, in 0.214:** first in Result on all 14, under its heading. At the end of Result it fell below the
  fold: on Two-by-two after a run, 1,336 px down an 1,100 px window. `tests/run-and-view-in-result.browser.mjs` failed
  for the 11 before the change.

**inspector-6 · Map and Point table hold more than input lists in Inputs.**
- **Inputs section:** it holds "＋ Add point input" and "Remove last input".
- **The per-port lists:** they render outside any section: 8 on Map, 3 on Point table.
- **The standard's note:** 186 records that Map keeps its layer manager as its Inputs; the lists outside the section
  are not that.
- **Done 2026-12-04, in 0.214:** a widget that keeps its own lists marks them, and the shared lists stand aside: none
  outside a section on Map or Point table. Map's Manage layers… moved from Settings into Inputs, where 186 puts its layer
  manager. `tests/own-input-lists.browser.mjs` failed for both before the change. Two tests and the manual runner had
  connected Map through the shared lists; they now use Add a layer and Add an input, as a person does.

**inspector-7 · A write-up chooser in Name.**
- **Which:** Chart and Point table.
- **What:** the list that picks the write-up section (Introduction, Methods, Results…) sits in the Name section.
- **Done 2026-12-04, in 0.214:** chosen in Configure… on both, as Map already did, and kept only on Apply.
  `tests/write-up-section-in-dialog.browser.mjs` failed for both before the change.

**inspector-8 · An empty Inputs heading.**
- **Which:** Apply ruleset, Study area, Find satellite products, Georeferenced map image and Study design.
- **What:** each shows the heading "Inputs" with nothing under it. The standard says the section is absent where a step
  has no input.
- **Done 2026-12-04, in 0.214:** a section with nothing in it is not drawn. `tests/no-empty-inputs.browser.mjs` failed
  for all five before the change.

**inspector-9 · More than the three links in the fifth section.**
- **"▤ UTM zone":** on Walking-time catchment, Mean center, Convex hull and Nearest pump catchments, and on the
  inspector-1 widgets.
- **"⚗ Dive deeper" and a Dive Deeper disclosure:** on Mean center and Street network.

**inspector-10 · A Settings text of more than one sentence.**
- **How many:** 14 widgets. Counted by sentence ends, after removing the heading and the Configure buttons.
- **Two sentences:** Points inside the area, Clip to reporting area, Clipped raster, Detect unusual counts, Donut
  geomasking, Find satellite products, Raster input, Study design and Nearest pump catchments.
- **Three:** H3 cell aggregation, Appraise works, Locations and deaths by catchment, and Travel time over ground.
- **Four:** Study area.
- **What the extra sentences are:** mostly caveats ("A teaching transformation, not a privacy guarantee", "A straight
  line ignores roads, rivers and travel time") or what is still missing ("Still needs a friction surface…").
- **Not established:** whether those belong in the sentence, the dialog or the manual. That is the practitioner's call,
  and their wording.

**inspector-11 · Raster input's Configure… is its own button** (`#prepare-raster`), not the shared `#configure-step`.
It reads the same; a test or a keyboard path written for the shared one does not find it.

**inspector-12 · Two Names without "Apply label"**: Measure distance and Sample a raster. Their label is edited another
way than every other widget's.

**Closed 2026-12-21.** Four widgets, not two: `map_output` and `table_output` were found the same way while the Ebola
example was rebuilt through the interface, and Study area had a form of its own. All of them name a step through
`kit.name(...)` now -- `map_output` 0.65.3, `table_output` 0.16.2, `study_area` 0.17.4, `measure_distance` 0.15.1,
`sample_raster` 0.12.2 -- and the second name field inside the study area and clip raster dialog is gone
(`study_area` 0.17.5, `clip_raster` 1.4.2), on the practitioner's ruling that the form is standard with no exceptions.
`tests/a-step-is-named-the-same-way.browser.mjs` walks **every widget the palette offers**, naming each step through
the form it finds, so a sixth shape cannot arrive unnoticed.

## Each widget

Ordered by use in example repositories, then by type. Panel and Settings are visible characters before a run.

| Widget | Uses | Panel | Settings | Findings |
| --- | --- | --- | --- | --- |
| Tabular data (`table_input`) | 14 | 255 | 56 | meets |
| Point table (`table_output`) | 13 | 590 | 78 | inspector-6, inspector-7 |
| Map (`map_output`) | 12 | 1037 | 85 | inspector-3, inspector-6 |
| Total within groups (`group_table`) | 10 | 349 | 63 | inspector-5 |
| Select rows by value (`select_rows`) | 10 | 367 | 69 | inspector-5 |
| My study area (`study_area`) | 10 | 389 | 218 | inspector-3, inspector-8, inspector-10 |
| Apply ruleset (`apply_ruleset`) | 9 | 273 | 111 | inspector-8 |
| Chart (`chart_output`) | 9 | 426 | 78 | inspector-7 |
| Relate a column from another table (`relate_table`) | 8 | 440 | 83 | inspector-5 |
| Values on the study area (`join_table_to_area`) | 7 | 386 | 123 | meets |
| Point observations (`point_input`) | 6 | 606 | 77 | inspector-4 |
| Cases by period (`case_series`) | 5 | 371 | 72 | inspector-4, inspector-5 |
| Two-by-two table (`two_by_two`) | 5 | 401 | 66 | inspector-5 |
| Sample a raster (`sample_raster`) | 4 | 350 | 91 | inspector-12 |
| Append rows (`append_rows`) | 3 | 386 | 72 | inspector-5 |
| Polygon layer (`polygon_input`) | 3 | 774 | 118 | inspector-2 |
| Rate with a denominator (`rate`) | 3 | 384 | 98 | inspector-5 |
| Regression (`regression`) | 3 | 413 | 83 | inspector-5 |
| Study design (`study_design`) | 3 | 916 | 308 | inspector-2, inspector-8, inspector-10 |
| Find health facilities (`find_health_facilities`) | 2 | 483 | 180 | inspector-4 |
| Find satellite products (`find_satellite_products`) | 2 | 323 | 153 | inspector-8, inspector-10 |
| Raster input (`raster_input`) | 2 | 400 | 131 | inspector-10, inspector-11 |
| Search a satellite catalog (`search_satellite_catalog`) | 2 | 392 | 81 | meets |
| Appraise works (`appraise_works`) | 1 | 469 | 109 | inspector-5, inspector-10 |
| Appraisal summaries (`appraised_works_table`) | 1 | 374 | 47 | inspector-5 |
| Detect unusual counts (`detect_unusual_counts`) | 1 | 487 | 181 | inspector-5, inspector-10 |
| Find literature for each term (`find_literature_for_terms`) | 1 | 523 | 119 | inspector-5 |
| Georeferenced map image (`map_image_input`) | 1 | 236 | 71 | inspector-8 |
| Measure distance (`measure_distance`) | 1 | 426 | 143 | inspector-12 |
| Transmission chains (`transmission_chains`) | 1 | 382 | 74 | inspector-5 |
| H3 cell aggregation (`aggregate_points_to_h3_cell`) | 0 | 459 | 208 | inspector-10 |
| Geometry buffer (`buffer_point`) | 0 | 351 | 98 | meets |
| Points inside the area (`clip_points_to_area`) | 0 | 595 | 210 | inspector-10 |
| Clip to reporting area (`clip_polygons`) | 0 | 496 | 162 | inspector-10 |
| Clipped raster (`clip_raster`) | 0 | 522 | 190 | inspector-3, inspector-4, inspector-10 |
| Deduplicated records (`deduplicate_points`) | 0 | 373 | 119 | meets |
| Donut geomasking (`donut_geomask`) | 0 | 467 | 220 | inspector-10 |
| Filled gaps (`fill_interior_gaps`) | 0 | 553 | — | inspector-1 |
| Walking-time catchment (`isochrone`) | 0 | 517 | 179 | inspector-9 |
| Line layer (`line_input`) | 0 | 238 | 100 | meets |
| Map to a vocabulary (`map_terms_to_vocabulary`) | 0 | 485 | 106 | inspector-5 |
| Mean center (`mean_center`) | 0 | 401 | 108 | inspector-9 |
| Calculate area (`measure_area`) | 0 | 398 | 136 | meets |
| Street network (`network_input`) | 0 | 301 | 68 | inspector-9 |
| Point grid (`point_grid`) | 0 | 536 | — | inspector-1 |
| Reachable corridor (`reachable_corridor`) | 0 | 629 | — | inspector-1 |
| Reachable junctions (`reachable_nodes`) | 0 | 432 | 108 | meets |
| Snap sites to the network (`snap_to_network`) | 0 | 631 | — | inspector-1 |
| Space-time scan (`space_time_scan`) | 0 | 295 | 74 | meets |
| Combined area (`summarize_combined_area`) | 0 | 677 | — | inspector-1 |
| Convex hull (`summarize_hull`) | 0 | 347 | 100 | inspector-9 |
| Locations and deaths by catchment (`summarize_points_to_polygon`) | 0 | 517 | 193 | inspector-10 |
| Travel time over ground (`travel_over_ground`) | 0 | 768 | 339 | inspector-10 |
| Travel time band (`travel_time_band`) | 0 | 557 | — | inspector-1 |
| Nearest pump catchments (`voronoi`) | 0 | 519 | 184 | inspector-9, inspector-10 |

**Correction, 2026-12-08.** The row named Deduplicated records is `deduplicate_records`, not `deduplicate_points`, and
it met the standard only before a run. After one, Result held two tables of counts and the Review pairs button. The
practitioner found it on the HI Team Planner's double-entry workflow: *"I noticed that the review entries is on the
inspector panel itself. Is that our standard?"* It was not. Fixed in Deduplicate records 0.8.0: Result is one line,
the tables are in the dialog's Preview, and Review pairs is in its Decisions. Other widgets may differ after a run in
the same way; that is the first limit below, and it was not rechecked.

## What this does not establish

- **Panels after a run:** these are panels before a run, unconnected. Result holds more after one, and a connected
  widget can show more inputs.
- **Dialogs:** they were not audited. 186's dialog standard is a separate check.
- **Where each control belongs:** this audit names where each control is, not where it should go. Moving a control into
  a dialog can hide something a person needs beside the canvas, which 186 also leaves open.
- **The inspector-1 widgets:** whether their settings can be changed anywhere is not established.

## What follows

Per 186 and the practitioner's rule (*"Standardization for widgets when we touch them, always"*), each widget is
brought to the standard when it is touched, with a History entry on its manual page. The order by use puts these
first:
- Map, Point table, Study area and Chart (inspector-3, -6, -7, -8);
- the 14 "Run and view this table" widgets (inspector-5), one change in shared code;
- Point observations (inspector-4).

The six inspector-1 widgets have no example-repository use; the built-in Snow and street examples use some of them.

---

## Re-audit on 0.233.0, 2026-12-17: pre-run, post-run, dialogs, and manuals

The practitioner, 2026-12-17: *"I suspect that we have drifts from inspector panel standards, example, configuration item appearing on inspector panel itself and not in the configuration dialog"* — and: *"widget manuals (launched from inspector panel) also keep history of changes, which does not belong in a user facing UI but in widget changelog."*

The December 4 sweep measured only **unconnected, pre-run panels** across 55 widgets and did not open `Configure…` dialogs, run workflows, populate source widgets, or audit the `Manual` pages launched from section 5. This re-audit measures all **65 live widgets** in `widgets/classification.json` on **0.233.0** across four surfaces in headless Chromium:

1. **Pre-run unconnected panel:** each widget placed in its own fresh Chromium context after `point_input` (plus `raster_input` for the four raster steps), selected on the canvas before any connection or run.
2. **Populated, connected, and post-run panels:** inspected on populated inputs and executed built-in workflows (`snow-curve`, `hagelloch`, `hagelloch-chains`), multi-raster wiring (`sample_raster`, `contour_lines`), and projects writing towards `Story map` and `Gallery` targets.
3. **`Configure…` dialog conformance:** `#configure-step` (or `#prepare-raster`) clicked on every widget that offers one, checking whether the opened `<dialog>` uses `openConfigDialog` (`src/config-dialog.ts`) with `×`, `[data-config-section]` landmarks, `Cancel` / `Apply` draft isolation, and dirty-close confirmation.
4. **In-app user manuals (`Learn and record → Manual`):** all 64 widget manual pages in `docs/widgets/*.md` (`widgets/manual-pages.json`) and 5 surface pages in `docs/surfaces/*.md` checked against the user-manual vs. changelog boundary in `scripts/validate-manual.mjs` and `src/catalog-ui.ts`.

### The count on 0.233.0

- **22 of 65 live widgets meet Experiment 186 across pre-run panel, post-run panel, and `openConfigDialog`** (`25 of 65` meet on pre-run panel + `openConfigDialog`; `26 of 65` meet on the pre-run panel alone, up from `9 of 55` on December 4).
- **Of the 12 widgets used in 10 or more workflows** (`widgets/evidence.json`, combining shipped and repository examples), **2 meet across all surfaces** (`chart_output` and `join_table_to_area`); the other 10 (`table_output`, `map_output`, `study_area`, `table_input`, `group_table`, `point_input`, `select_rows`, `apply_ruleset`, `case_series`, `relate_table`) depart either pre-run or post-run.
- **Pre-run panel visible characters (`innerText`):** smallest is **291** (`study_area`), median is **474**, largest is **819** (`travel_over_ground`), followed by **761** (`summarize_combined_area`) and **690** (`map_output`).
- **Post-run / populated panel inflation:** once populated or run, panels grow past two screens — `relate_table` reaches **2,192–2,264** visible characters (`hagelloch-chains`, inline `As SQL`), `point_input` reaches **1,764** characters (`hagelloch-chains`, inline records table + 8 controls), and `table_input` jumps from **321** to **828+** characters (adding 5–7 action and configuration buttons).
- **User-facing widget manuals carrying changelog history:** **63 of 64** pages in `docs/widgets/*.md` carry a `## History` section totaling **192,671 characters** (~26% of the compiled manual bundle), rendered directly inside the user-facing `Manual` dialog and floating detached manual panel.

### Status of the December 4 findings (`inspector-1` to `inspector-12`)

| Finding | Status on 0.233.0 |
| --- | --- |
| `inspector-1` (no standard Inspector) | **Reduced from 6 to 3, still open.** `snap_to_network` moved to `STANDARD_INSPECTOR`; `reachable_corridor` and `travel_time_band` retired. **`fill_interior_gaps`**, **`point_grid`**, and **`summarize_combined_area`** remain outside `STANDARD_INSPECTOR` (`src/app.ts:1228`) with no `OwnInspector`, no `Settings` sentence, and no `Configure…` dialog (`point_grid`'s `250 m` spacing and `summarize_combined_area`'s `yields` cannot be edited from the UI). |
| `inspector-2` (missing 5th section) | **Closed** in 0.220 (`polygon_input` and `study_design` now use `STANDARD_INSPECTOR`). |
| `inspector-3` (extra buttons in `Settings`) | **Closed on `study_area` and `map_output`; still open on `clip_raster`**, which still renders `Draw the boundary on the map…` (`#preview-raster-clip`) beside `Configure…` (`src/raster-ui.ts:640–641`). |
| `inspector-4` (actions in `Result` pre-run) | **Still open on all 4 widgets:** `point_input` (inline records viewer + 6 controls even with 0 points), `clip_raster` (`Download GeoTIFF`, `Add raster map`), `find_health_facilities` (`Retrieve facilities`), and `case_series` (`Add epidemic curve`). |
| `inspector-5` (`Run and view this table` placement) | **Closed for static `output: "table"` steps**, placed first in `Result`; **regressed for dynamic table-emitting steps** (see `inspector-16`). |
| `inspector-6` (`Map` and `Point table` `Inputs`) | **Partially closed:** duplicate shared port lists outside sections are gone, but `Inputs` still holds port-count mutation buttons (`＋ Add point input`, `Remove last input`) on both `map_output` (`src/map-ui.ts:768`) and `table_output` (`src/table-output-ui.ts:284`), plus `Manage layers…` on `map_output`. |
| `inspector-7` (write-up chooser in `Label`) | **Closed** (`chart_output` and `table_output` moved write-up section selection into `Configure…`). |
| `inspector-8` (empty `Inputs` heading) | **Closed** (`standardSection` omits empty sections at `src/app.ts:5187`). |
| `inspector-9` (extra links in `Learn and record`) | **Still open on 6 widgets:** `isochrone`, `snap_to_network`, `summarize_hull`, and `voronoi` add `▤ UTM zone`; `network_input` adds `⚗ Dive deeper` plus an inline `Dive Deeper` disclosure; `mean_center` adds both `▤ UTM zone` and `⚗ Dive deeper` / `Dive Deeper`. |
| `inspector-10` (>1 sentence in `Settings`) | **Widened from 14 to 21 widgets** as new steps arrived: 16 hold 2 sentences (`clip_points_to_area`, `clip_polygons`, `clip_raster`, `detect_unusual_counts`, `donut_geomask`, `find_literature_for_terms`, `find_satellite_products`, `map_terms_to_vocabulary`, `network_output`, `point_input`, `polygon_input`, `raster_input`, `sample_raster`, `study_area`, `travel_over_ground`, `voronoi`) and 5 hold 3 sentences (`aggregate_points_to_h3_cell`, `appraise_works`, `sequence_input`, `summarize_points_to_polygon`, `tree_input`). |
| `inspector-11` (`raster_input` `#prepare-raster`) | **Still open** (`src/raster-ui.ts:627` uses `#prepare-raster` instead of `#configure-step`). |
| `inspector-12` (`Label` without `Apply label`) | **Wider than reported (4 widgets, not 2):** `map_output` (`src/map-ui.ts:769`), `table_output` (`src/table-output-ui.ts:263`), `measure_distance` (`src/distance-ui.ts:223`), and `sample_raster` (`src/sample-raster-ui.ts:223`) all render bare `<input>` fields that bypass `kit.name(...)` and omit `Apply label`. **Closed 2026-12-21** for all four, with the dialog's duplicate field; see the finding above. |

### New findings on 0.233.0 (`inspector-13` to `inspector-18`)

**`inspector-13` · Configuration items, parameter-mutating sub-dialogs, and data viewers appear directly on the Inspector panel after data loads or project targets are enabled.**
- **`table_input` (`Tabular data`, `src/data-table-ui.ts:1688–1710`):** appears compliant when empty (`321` chars), but once a table is imported (`snow-curve`), `Result` grows to 4–5 status paragraphs plus **5 to 7 buttons** directly on the panel: `Quick look at the table`, `Data quality`, `Edit records…`, `Describe columns…`, `Describe source…`, `View the data dictionary` (when attached), and `＋ Display as table` (when unconnected downstream). Three of those (`Edit records…`, `Describe columns…`, `Describe source…`) edit workflow node parameters (`params.edits`, `params.columns`, `params.provenance`) outside `Configure…`.
- **`point_input` (`Point observations`, `src/point-data-ui.ts:38–47, 98–99`):** once populated (`hagelloch`, `1,764` chars), `Result` embeds `Describe columns…`, `View the data dictionary`, `Table`, `JSON`, `⤢ Quick look`, `◳ Data quality`, `Edit records…`, a page-size `<select>` (`10 / 25 / 50 / 200`), and the paginated records table inline inside the narrow Inspector column.
- **FIXED 2026-12-18 (0.234 item 5). `Story map` chapter authoring form on every widget (`src/app.ts:2820`, `src/story-map-inspector.ts:34–76`):** the panel now carries one sentence saying which chapters the story takes from this step (`storyTakenSentence`) and a `Story chapters…` button; the form itself is the body of `#story-chapter-dialog`, a standard `openConfigDialog` with Cancel and Apply, so nothing reaches project storage until Apply and the canvas mark is redrawn then. A chapter added in the dialog is named *"A new chapter, placed in build order when this is applied"* rather than given a number that would move. Three browser tests updated to drive the dialog, including one assertion that the canvas carries no mark while the dialog is open; `story-map-wcag` now runs axe over the dialog as well as the panel. The original finding: whenever a project includes `story-map` in `project.targets`, `renderInspector()` injects a `Story map` section onto **every step's Inspector**. Ticking `In the story map` expands a full inline form inside the panel — `<input type="text" data-story-title>`, 5-row `<textarea data-story-note>`, `<input type="date" data-story-date>`, `<input type="date" data-story-date-end>`, per-leg checkboxes, `Remove this chapter`, and `Mark again` — writing directly to project storage on change/blur with no `Configure…` modal and no `Cancel` / `Apply`.
- **`study_area` (`My study area`, `src/study-area-inspector.ts:56–72`):** once populated with a geoBoundaries boundary or revised more than once, `Result` renders `View the parts` plus an inline `Extent history` sub-heading, revision list, and `Restore this extent` buttons that mutate `params.geometry` and `params.revisions` directly from the panel.
- **Additional post-run / mode-dependent panel buttons in `Result`:** `tree_input` renders `Download SVG` (`#download-phylo-svg`, `src/genomic-ui.ts`) after a run; `network_input` renders `Save network file` (`#save-network-file`, `src/network-input-ui.ts`) when a network is built; `find_health_facilities` adds `Fetch the registers` (`#hf-fetch-registers`, `src/facilities-ui.ts`) in list mode.

**`inspector-14` · Unsectioned `Add another raster` `<select>` rendered below `Learn and record`.**
- **Where:** `src/app.ts:2860–2866`.
- **What departs:** When `sample_raster` or `contour_lines` has one raster connected and a second raster node exists on the canvas, `renderInspector()` appends `<label for="connect-another-raster">Add another raster</label><select id="connect-another-raster">` **outside every section**, after `Learn and record` and immediately above `Duplicate / Remove step`, rather than inside `Inputs`.

**`inspector-15` · Extra sections (`As SQL`, `Story map`, `Gallery`) break the six-section contract and disagree on section order.**
- **`As SQL` ordering and visibility split:** `select_rows`, `group_table`, `append_rows`, and `relate_table` render `As SQL` **after `Result`** (`Label → Inputs → Settings → Result → As SQL → Learn and record`) and show the section even before a run (`"Shown once the table arrives: run the workflow."`). `apply_ruleset` (`src/ruleset-ui.ts:562–565`) renders `As SQL` **before `Result`** (`Label → Inputs → Settings → As SQL → Result → Learn and record`) and hides it until configured on a non-point/non-polygon input. After a run, inline SQL stretches `relate_table`'s Inspector panel to **2,192–2,264 characters**.
- **`Gallery` and `Story map` sections (`src/app.ts:2818–2820`):** injected between `Result` (or `As SQL`) and `Learn and record` whenever those project targets are active. *(Side defect at `src/app.ts:1980–1984`: `galleryInspectorLine` tests `!['chart_output','map_output','map_image_input'].includes(n.type)` at line 1980, making its `n.type === 'tree_input'` diagnostic branch at line 1984 unreachable when a phylogenetic tree step has no gallery mark.)*

**`inspector-16` · Dynamic table-emitting widgets miss `View this table` / `Run and view this table` in `Result`.**
- **Where:** `src/app.ts:2916`.
- **Why:** The Quick Look injector checks static `TYPES[n.type].output === 'table'` instead of dynamic `outputOf(n) === 'table'`. Three widgets whose output port becomes `"table"` dynamically — **`apply_ruleset`** when classifying a table (`TYPES.apply_ruleset.output === null`, observed live on `serial` in `hagelloch-chains`), **`deduplicate_records`** when `format === "table"` (`TYPES.deduplicate_records.output === "points"`), and **`sample_raster`** when `source === "satellite-files"` (`TYPES.sample_raster.output === "points"`) — never receive `⤢ Run and view this table` or `⤢ View this table`.

**`inspector-17` · Configuration dialogs that bypass `openConfigDialog` (`src/config-dialog.ts`) or mutate live without `Apply`.**
- Experiment 186's dialog standard requires one modal shell (`openConfigDialog`): `Widget · Step` heading, top-right `×` (`#config-close`), ordered sections (`Settings`, optional `Presentation`, `Preview`, `Decisions`), `Cancel` on the left and primary `Apply` on the right, and draft isolation so nothing changes the workflow until `Apply` (with `appraise_works`'s dated screening decisions documented in 186 as the sole warehouse exception).
- Across the 62 widgets with a Configure button, 56 use `openConfigDialog` cleanly, while **6 depart**:
  1. **`find_satellite_products` (`#satellite-products-dialog`, `src/satellite-products-ui.ts:65–107`):** raw `<dialog>` with `.manual-head`, `Done` button (`#sat-close`), no `×`, no `Cancel` / `Apply`, and clicking `Choose this product` mutates `node.params` immediately.
  2. **`search_satellite_catalog` (`#satellite-catalog-dialog`, `src/satellite-catalog-ui.ts:74–196`):** raw `<dialog>` with `.manual-head`, `Done` button (`#cat-close`), no `×`, no `Cancel` / `Apply`, and search/checkbox changes write to `node.params` immediately.
  3. **`study_area` (`#area-dialog` in `index.html`):** bespoke static `<dialog>` in `index.html` rather than `openConfigDialog`.
  4. **`table_input` (`#table-dialog`, `src/data-table-ui.ts:210–216, 1771`):** hand-rolls `.config-dialog` markup via `createElement('dialog')` instead of `openConfigDialog` (omitting `[data-config-section]` landmarks and dirty-discard confirmation, and toggling `convertOnRun` mutates `node.params` immediately via `kit.change` before `Apply`).
  5. **`point_input` (`src/point-data-ui.ts:103–104`):** uses `openConfigDialog` (`#points-config`) only when wired to an upstream table; when holding its own points, `#configure-step` opens `openInputEditor` (`src/input-data-ui.ts`).
  6. **`raster_input` (`src/raster-ui.ts:627, 649`):** clicking `#prepare-raster` when no study area boundary is wired refuses to open any dialog at all (toast/no-op), unlike other steps whose `Configure…` dialog opens and states what upstream connection is needed.
- Secondary parameter-editing dialogs launched from `table_input` and `point_input`'s Inspector (`src/columns-dialog.ts`, `src/edit-records-ui.ts`, `src/data-quality-ui.ts`) also construct raw `<dialog>` elements outside `openConfigDialog`.

**`inspector-18` · User-facing widget manuals (`Learn and record → Manual`) carry 192,671 characters of `## History` revision logs across 63 of 64 pages.**
- **The rule already on record:** `scripts/validate-manual.mjs:57–60` and `scripts/widget-manual.mjs:202–203` record the practitioner's 2026-10-15 decision verbatim: *"The manual should not contain historical / audit / revision history text. It's for the human user, not developers or agents."*
- **What drifted:** **63 of 64** widget manual files in `docs/widgets/*.md` (all except `tree_input.md`, whereas `0 of 5` surface manuals in `docs/surfaces/*.md` have one) now contain a `## History` section totaling **192,671 characters** of version-by-version development narrative — **26% of the entire 744 KB compiled manual bundle** (`map_output.md` carries 25,833 chars of `## History`, `table_input.md` 14,244 chars, `chart_output.md` 12,122 chars, `relate_table.md` 6,921 chars, `study_area.md` 6,609 chars, `apply_ruleset.md` 6,570 chars).
- **Why it reached the user-facing UI:**
  1. `scripts/validate-manual.mjs:66–85` (`RECORD_MARKERS`) checked only four narrow phrases (`Removed YYYY-MM-DD`, `the practitioner`, `docs/experiments/`, `blocker`) and never forbade `## History`.
  2. `scripts/widget-manual.mjs:206–211` (`forReader`) stripped `_Created · Updated_` and the trailing `*How this widget is built…*` link, but compiled `## History` into `widgets/manual-pages.json` — where `src/manual.ts:65–75` (`withContents`) even lists `History` in the user-facing `On this page` navigation menu.
  3. `scripts/validate-step-word.mjs:16, 125` explicitly exempted `^## History\b` inside `docs/widgets/*.md`, normalising the practice.
- **Where widget changelogs already live:** every widget release already carries structured `changes[]` in `widgets/releases/<node_type>/<version>.json` (enforced by `scripts/validate-widgets.mjs:210` and rendered under `Learn and record → Version x.y.z → What changed in x.y.z` by `identityMarkup` in `src/catalog-ui.ts:74–82`), and developer/design history belongs in `docs/widget-specs/<node_type>.md`.

### Each widget on 0.233.0 (all 65 live widgets)

Ordered by total worked-example uses in `widgets/evidence.json` (with repository-catalog uses in parentheses), then by `nodeType`. `Panel` and `Settings` are visible characters (`innerText`) before a run. Cross-cutting project-target sections (`Story map`, `Gallery` in `inspector-13` / `inspector-15`) and manual `## History` sections (`inspector-18`, 63 of 64 manuals) apply across widgets and are omitted from per-row tags so widget-specific departures stay legible.

| Widget | Uses (repos) | Panel | Settings | Dialog | Findings |
| --- | --- | --- | --- | --- | --- |
| Point table (`table_output`) | 28 (10) | 418 | 82 | `openConfigDialog` | inspector-6 (port buttons), inspector-12 |
| Map (`map_output`) | 26 (8) | 690 | 75 | `openConfigDialog` | inspector-6 (port buttons), inspector-12 |
| My study area (`study_area`) | 23 (8) | 291 | 82 | bespoke (`#area-dialog`) | inspector-10 (2 sentences), inspector-13 (parts + extent history once populated), inspector-17 |
| Chart (`chart_output`) | 22 (7) | 387 | 82 | `openConfigDialog` | meets |
| Tabular data (`table_input`) | 21 (10) | 321 | 60 | bespoke (`#table-dialog`) | inspector-13 (5–7 buttons in Result once populated), inspector-17 |
| Total within groups (`group_table`) | 19 (8) | 474 | 67 | `openConfigDialog` | inspector-15 (`As SQL`) |
| Point observations (`point_input`) | 19 (4) | 686 | 81 | mixed (`openInputEditor` / `openConfigDialog`) | inspector-4, inspector-10 (2 sentences), inspector-13 (8 controls + records table once populated), inspector-17 |
| Select rows by value (`select_rows`) | 15 (7) | 491 | 73 | `openConfigDialog` | inspector-15 (`As SQL`) |
| Apply ruleset (`apply_ruleset`) | 14 (6) | 381 | 115 | `openConfigDialog` | inspector-15 (`As SQL` before `Result` on tables), inspector-16 |
| Values on the study area (`join_table_to_area`) | 11 (5) | 452 | 127 | `openConfigDialog` | meets |
| Cases by period (`case_series`) | 11 (4) | 438 | 76 | `openConfigDialog` | inspector-4 |
| Relate a column from another table (`relate_table`) | 11 (4) | 564 | 87 | `openConfigDialog` | inspector-15 (`As SQL`) |
| Two-by-two table (`two_by_two`) | 8 (4) | 469 | 70 | `openConfigDialog` | meets |
| Rate with a denominator (`rate`) | 7 (5) | 451 | 102 | `openConfigDialog` | meets |
| Regression (`regression`) | 6 (4) | 480 | 87 | `openConfigDialog` | meets |
| Append rows (`append_rows`) | 6 (1) | 510 | 76 | `openConfigDialog` | inspector-15 (`As SQL`) |
| Study design (`study_design`) | 5 (2) | 560 | 314 | `openConfigDialog` | meets |
| Measure distance (`measure_distance`) | 5 (1) | 592 | 147 | `openConfigDialog` | inspector-12 |
| Network (`network_output`) | 5 (1) | 524 | 178 | `openConfigDialog` | inspector-10 (2 sentences) |
| Shape as a network (`shape_table_as_network`) | 5 (1) | 522 | 82 | `openConfigDialog` | meets |
| Spatial autocorrelation (`spatial_autocorrelation`) | 4 (4) | 387 | 77 | `openConfigDialog` | meets |
| Sample a raster (`sample_raster`) | 4 (3) | 416 | 95 | `openConfigDialog` | inspector-10 (2 sentences), inspector-12, inspector-14, inspector-16 |
| Street network (`network_input`) | 4 (0) | 421 | 72 | `openConfigDialog` | inspector-9, inspector-13 (`Save network file` when built) |
| Polygon layer (`polygon_input`) | 4 (0) | 422 | 122 | `openConfigDialog` | inspector-10 (2 sentences) |
| Raster input (`raster_input`) | 3 (2) | 534 | 144 | blocked (`#prepare-raster`) | inspector-10 (2 sentences), inspector-11, inspector-17 |
| Descriptive statistics (`descriptive_statistics`) | 3 (1) | 414 | 45 | `openConfigDialog` | meets |
| Genetic distance (`genetic_distance`) | 3 (1) | 452 | 90 | `openConfigDialog` | meets |
| Sequence data (`sequence_input`) | 3 (1) | 298 | 95 | `openConfigDialog` | inspector-10 (3 sentences) |
| Appraise works (`appraise_works`) | 3 (0) | 640 | 113 | `openConfigDialog` | inspector-10 (3 sentences) |
| Appraisal summaries (`appraised_works_table`) | 3 (0) | 441 | 51 | `openConfigDialog` | meets |
| Deduplicated records (`deduplicate_records`) | 3 (0) | 439 | 123 | `openConfigDialog` | inspector-16 (in table mode) |
| Find literature for each term (`find_literature_for_terms`) | 3 (0) | 590 | 123 | `openConfigDialog` | inspector-10 (2 sentences) |
| Walking-time catchment (`isochrone`) | 3 (0) | 584 | 183 | `openConfigDialog` | inspector-9 |
| Line layer (`line_input`) | 3 (0) | 304 | 104 | `openConfigDialog` | meets |
| Georeferenced map image (`map_image_input`) | 3 (0) | 295 | 75 | `openConfigDialog` | meets |
| Transmission chains (`transmission_chains`) | 3 (0) | 449 | 78 | `openConfigDialog` | meets |
| Contour lines (`contour_lines`) | 2 (2) | 531 | 162 | `openConfigDialog` | inspector-14 |
| Find satellite products (`find_satellite_products`) | 2 (2) | 382 | 157 | bespoke (`#satellite-products-dialog`) | inspector-10 (2 sentences), inspector-17 |
| Pool estimates across studies (`pool_estimates`) | 2 (2) | 472 | 94 | `openConfigDialog` | meets |
| Search a satellite catalog (`search_satellite_catalog`) | 2 (2) | 458 | 85 | bespoke (`#satellite-catalog-dialog`) | inspector-17 |
| Call mutations (`call_mutations`) | 2 (0) | 474 | 104 | `openConfigDialog` | meets |
| Clip to reporting area (`clip_polygons`) | 2 (0) | 562 | 166 | `openConfigDialog` | inspector-10 (2 sentences) |
| Detect unusual counts (`detect_unusual_counts`) | 2 (0) | 554 | 186 | `openConfigDialog` | inspector-10 (2 sentences) |
| Locations and deaths by catchment (`summarize_points_to_polygon`) | 2 (0) | 583 | 197 | `openConfigDialog` | inspector-10 (3 sentences) |
| Phylogenetic tree (`tree_input`) | 2 (0) | 408 | 120 | `openConfigDialog` | inspector-10 (3 sentences), inspector-13 (`Download SVG` after run) |
| Clipped raster (`clip_raster`) | 1 (1) | 681 | 195 | `openConfigDialog` | inspector-3, inspector-4, inspector-10 (2 sentences) |
| Find health facilities (`find_health_facilities`) | 1 (1) | 550 | 186 | `openConfigDialog` | inspector-4, inspector-13 (`Fetch the registers` in list mode) |
| Query tables with SQL (`query_tables`) | 1 (1) | 411 | 67 | `openConfigDialog` | meets |
| H3 cell aggregation (`aggregate_points_to_h3_cell`) | 1 (0) | 525 | 212 | `openConfigDialog` | inspector-10 (3 sentences) |
| Donut geomasking (`donut_geomask`) | 1 (0) | 533 | 224 | `openConfigDialog` | inspector-10 (2 sentences) |
| Mean center (`mean_center`) | 1 (0) | 467 | 112 | `openConfigDialog` | inspector-9 |
| Space-time scan (`space_time_scan`) | 1 (0) | 361 | 78 | `openConfigDialog` | meets |
| Convex hull (`summarize_hull`) | 1 (0) | 413 | 104 | `openConfigDialog` | inspector-9 |
| Nearest pump catchments (`voronoi`) | 1 (0) | 585 | 188 | `openConfigDialog` | inspector-9, inspector-10 (2 sentences) |
| Geometry buffer (`buffer_point`) | 0 (0) | 417 | 102 | `openConfigDialog` | meets |
| Points inside the area (`clip_points_to_area`) | 0 (0) | 661 | 214 | `openConfigDialog` | inspector-10 (2 sentences) |
| Filled gaps (`fill_interior_gaps`) | 0 (0) | 619 | — | none | inspector-1 |
| Map to a vocabulary (`map_terms_to_vocabulary`) | 0 (0) | 552 | 110 | `openConfigDialog` | inspector-10 (2 sentences) |
| Calculate area (`measure_area`) | 0 (0) | 464 | 140 | `openConfigDialog` | meets |
| One row per value (`one_row_per_value`) | 0 (0) | 444 | 87 | `openConfigDialog` | meets |
| Point grid (`point_grid`) | 0 (0) | 602 | — | none | inspector-1 |
| Reachable junctions (`reachable_nodes`) | 0 (0) | 498 | 112 | `openConfigDialog` | meets |
| Snap sites to the network (`snap_to_network`) | 0 (0) | 613 | 221 | `openConfigDialog` | inspector-9 |
| Combined area (`summarize_combined_area`) | 0 (0) | 761 | — | none | inspector-1 |
| Travel time over ground (`travel_over_ground`) | 0 (0) | 819 | 345 | `openConfigDialog` | inspector-10 (2 sentences) |

### Recommendations to close current drift and prevent recurrence

Every drift above recurred for the same structural reason `scripts/validate-standardization.mjs` states: *"Reduction that fails the build is the only kind that stays reduced."* Right now `scripts/validate-inspector-prose.mjs` gates paragraph readability, while **zero build or CI checks gate Experiment 186's Inspector structure, dialog contract, or manual history boundary**.

#### 1. Add a structural Inspector & Dialog ratchet gate (`scripts/validate-inspector-surface.mjs` + one Chromium contract test)
- **Static build check (`validate:inspector-surface`, wired into `npm run check`):**
  1. **100% `STANDARD_INSPECTOR` membership:** fail if any non-retired widget in `widgets/classification.json` is absent from `STANDARD_INSPECTOR` (ratcheted from ceiling `3` down to `0` as `fill_interior_gaps`, `point_grid`, and `summarize_combined_area` move).
  2. **Standard `Label` and `Configure…` wiring:** fail if any `OwnInspector` renders a label `<input>` without `kit.name(...)` (`Apply label`, fixing `map_output`, `table_output`, `measure_distance`, `sample_raster`) or a primary `Settings` button id other than `#configure-step` (fixing `raster_input`'s `#prepare-raster` and `clip_raster`'s second button).
  3. **No raw widget configuration `<dialog>` outside `openConfigDialog`:** ratchet `createElement('dialog')` in widget UI modules against an explicit ceiling ledger (`widgets/inspector-surface.json`, starting at the existing exceptions and only allowed to shrink).
- **Dynamic Chromium contract check (`tests/inspector-surface-contract.browser.mjs`):**
  - Renders each live widget (and a post-run fixture covering populated `table_input`, `point_input`, `study_area`, multi-raster, `As SQL`, and `Story map` targets) and asserts:
    - `[data-standard-section]` headings appear only from the permitted set and in canonical order;
    - zero `<input>`, `<select>`, `<textarea>`, or parameter-mutating buttons appear outside `Label` (`kit.name`), `Inputs` (`select.connect-port`), and `Settings` (`#configure-step`), with any transitional exemptions explicitly listed under a shrinking ceiling;
    - clicking `#configure-step` opens a `dialog.config-dialog` with `#config-close`, `#config-cancel`, and `#config-apply`.

#### 2. Move panel-resident configuration and authoring surfaces into `Configure…` (ordered by use)
1. **`table_input` and `point_input` (`inspector-4`, `inspector-13`, `inspector-17`):** fold `Describe columns…`, `Describe source…`, `Edit records…`, `Data quality`, dictionary viewing, and the inline point-records table/pager into tabs or sections inside `Configure…`, leaving `Result` with a single status count line and `⤢ Quick look` / `⤢ View this table`. Wrap `#table-dialog` in `openConfigDialog` so `convertOnRun` and all edits commit on `Apply`.
2. **`Story map` chapter authoring (`inspector-13`, `inspector-15`):** remove the inline `<input>`, `<textarea>`, date pickers, and leg checkboxes from the global Inspector panel; replace with either authoring inside the Story map view/drawer or a compact one-line status + `Story chapter…` modal via `openConfigDialog`.
3. **`map_output`, `table_output`, `measure_distance`, `sample_raster`, and `contour_lines` (`inspector-6`, `inspector-12`, `inspector-14`):** switch all four bare label inputs to `kit.name(...)`; move `#connect-another-raster` inside `Inputs` (`standardInputs`); and move port-slot management into `Manage layers…` / `Configure…` where practical.
4. **Dynamic table Quick Look (`inspector-16`) and `As SQL` economy (`inspector-15`):** change `src/app.ts:2916` from `TYPES[n.type].output === 'table'` to `outputOf(n) === 'table'`; unify `apply_ruleset`'s `As SQL` order with the other four table steps (after `Result`) and place `As SQL` either inside `Configure…` (`Preview`) or inside a collapsed `<details>` disclosure so post-run panels stay compact.
5. **Bespoke dialogs (`inspector-17`) and the last three unstandardised steps (`inspector-1`):** migrate `find_satellite_products`, `search_satellite_catalog`, and `study_area` onto `openConfigDialog` with draft isolation (`Cancel` / `Apply`), allow `raster_input`'s `#configure-step` to open with a clear message when no study area is wired, and give `point_grid`, `summarize_combined_area`, and `fill_interior_gaps` standard `OwnInspector` + `openConfigDialog` modules.

#### 3. Remove `## History` from user-facing manuals and gate `validate:manual` (`inspector-18`)
1. **Relocate existing `## History` prose:** move architectural and design rationale from the 63 `docs/widgets/*.md` `## History` sections to `docs/widget-specs/<node_type>.md`, and ensure user-relevant release notes live in `widgets/releases/<node_type>/<version>.json` (`changes[]`, already surfaced under `Learn and record → Version → What changed` in `src/catalog-ui.ts:74–82`). Recompile `widgets/manual-pages.json` via `npm run manual:widgets` (trimming ~193 KB from the user-manual payload and removing `History` from `On this page`).
2. **Enforce in `scripts/validate-manual.mjs` and `scripts/validate-step-word.mjs`:**
   - Add `[/^##+\s+(History|Changelog|Changes|Revision history)\b/im, 'a History / changelog heading']` to `RECORD_MARKERS` in `scripts/validate-manual.mjs:66` for both `docs/widgets/*.md` and `docs/surfaces/*.md`.
   - Remove the `^## History\b` exemption from `scripts/validate-step-word.mjs:16, 125` (and drop the December 4 note at line 220 above that asked for manual `History` entries, superseded by `widgets/releases/`).

### Validation of the re-audit, 2026-12-17

_Added by a second reader. The re-audit above was written by Gemini and is not recorded as a finding
of this repository on its say-so. Four claims were checked against the code; the rest were not._

| Claim | Checked |
| --- | --- |
| `inspector-1`: `fill_interior_gaps`, `point_grid` and `summarize_combined_area` are the three live widgets outside `STANDARD_INSPECTOR` | **Confirmed**, and reached independently before this section was read: `STANDARD_INSPECTOR` holds **62 of the 65** not-retired widgets in `classification.json`, and those three are the remainder |
| `inspector-2` closed: `polygon_input` and `study_design` now use the standard | **Confirmed.** Both are in the set, and `tests/standard-inspector-study-design-polygon.browser.mjs` is named for exactly those two |
| `inspector-11` still open: `raster_input` uses `#prepare-raster` | **Confirmed** at `src/raster-ui.ts:627`, with its listener at `:649` |
| 63 of 64 manual pages carry `## History` | **Confirmed**: `docs/widgets/` holds 64 pages and 63 match `^## History` |

Not checked: the character counts, the 22-of-65 conformance figure, the dialog conformance pass, and
`inspector-13` to `inspector-18`. Those rest on a four-surface browser sweep that was not re-run here.

**One thing to weigh before acting on the manual finding.** That 63-of-64 `## History` count is the
repository's own rule, not drift: `widget-gaps-are-not-experiments` puts a widget's dated record in
its manual page History on purpose. Whether that record should be in the user-facing Manual dialog or
in a changelog beside it is the practitioner's call — the sections are there by a decision, and moving
them is a change to that decision rather than a repair.
