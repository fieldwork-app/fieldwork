# Inspector panels against 186's standard

_Created 2026-12-04 · Updated 2026-12-04_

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
