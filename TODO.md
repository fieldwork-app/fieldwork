# TODO

_Created 2026-10-10 · Updated 2026-12-28_

The project's one list of open work. **Merged 2026-10-26 from two**: a root `TODO.md` of
deferred work created 2026-10-10 and a `docs/todo.md` of committed work created 2026-10-11, one
day apart, with the same subject and no declared split outside their own preambles. The
distinction they drew was real — committed to, against decided-to-do-later — and no name carried
it, so an item could only be routed by reading both files first. The practitioner, closing it:
*"I cannot say add TODO to TODO."*

It had already cost what duplication costs. One entry here records a capability sitting in one
file as "not built" while the other said "now done", so the project held a claim and its
refutation at the same time. The distinction survives below as sections, where a heading carries
it and a filename does not have to.

Items leave this list by being done or by being recorded as decided against, not by being
forgotten. Anything abandoned is struck with a reason rather than deleted, so the record of what
was declined survives. Dated, so that an item sitting here for weeks is visible as a choice.

## The goal this list is answerable to

To empower public health practitioners in the practical use of GIS in field
workflows — where it matters, and where resources and connectivity may be
scarce. Not to get everything working perfectly.

Read against that, the items below do not all serve the same people, and two
tensions are worth seeing before choosing what to do next.

**Reaches a practitioner in the field, by a planned flow.** Fieldwork does not
promise offline use. Work goes offline only after it is planned for: while
connected, the application is cached and what the project needs is downloaded,
then the work can continue without a connection. Collaboration and anything that
needs an API service wait for a connection (the practitioner, 2026-12-05: *"Plan
for and pre-cache, download assets when connectivity is available, then go
offline. Reserve collaborative activities or those that require API services for
when connectivity is available."*). The manual is cached with the application.
Widget correctness reaches them indirectly and certainly: they rely on the widget
being right and will never run the notebook that checks it.

**Written for people with connectivity, and that is correct.** The Validation
Lab is for Fieldwork developers and contributors, who work where there is a
network. Its need for connectivity on first use is a property of its audience,
not a defect — the earlier version of this section treated it as a failure
against the goal, which was wrong. What it does need is to **say so**: a
practitioner who wants to review a check offline has to learn the prerequisite
before they are in the field, not after.

**The Dive Deeper material is a different audience and a different problem.**
Learners are not contributors, and the material is the explanation surface
[94](docs/experiments/94-where-explanation-belongs.md) assigned to the lab. They
reach the page while online — that is unavoidable, it is how they get it — so
the answer is to use that moment: **run every notebook once while connected**,
which both caches what the kernel needs and surfaces any failure while there is
still a network to fix it with. Offline availability becomes a setup step a
learner performs deliberately rather than a property they discover they lack.

**Serves us, not them.** The experiment-document standard, done 2026-10-11, was
an internal instrument, and [96](docs/experiments/96-the-experiment-document.md) says
so in its own closing section: its beneficiaries are us and future contributors,
not a practitioner in the field.

Finished and declined items are in [docs/todo-history.md](docs/todo-history.md). Every item was checked against the code and the record on 2026-12-11 ([the sweep](docs/audits/todo-sweep-2026-12-11.md)); 124 done, superseded or declined moved there that day, and an item still here carries a dated note where its wording had fallen behind.

## The batches from 0.211 (the practitioner, 2026-12-01: *"Let's plan to distribute these in batches"*)

- **0.212, opened 2026-12-02** on 0.211's branch while PR #16 awaits merging (the practitioner: *"We should do the next
  batch and fold in the PR comments for the next review in that next batch."*). Copilot's further comments on #16 are
  fixed here, not on #16. In order:
  00. **Geography into the kernel, first** (moved to the top 2026-12-02, the practitioner: *"This being a semantic GIS
      studio, this is a five alarm fire. Let's move it up top."*) (the practitioner, 2026-12-02: *"We should probably also audit the GIS Rust kernel the
      same way"*). [The kernel coverage audit](docs/audits/kernel-coverage-audit.md) found `travel_time.rs` built and never
      called (gis-kernel-1), the centre-in-polygon rule kept twice (gis-kernel-2), point-in-polygon written four ways
      (gis-kernel-3), quadratic network search (gis-kernel-4) and several Earth sizes (gis-kernel-6). All of it in 0.212, in
      the audit's order, before items 5 to 10. **gis-kernel-1 to 4 done 2026-12-02** (the audit's Fixed table): travel time,
      the centre rule, the point-in-area test and the network search each once, in the kernel. **gis-kernel-6 done
      2026-12-02** (WGS84, MODIS its sphere); its lab follow-up: checks holding distances, areas or scan radii to a sphere
      move to pyproj's Geod, by PR. gis-kernel-5 moved to 0.213.
  0. **Audited 2026-12-02** ([the audit](docs/audits/lab-checks-hardening.md); its eight lab fixes are the next lab
     PRs; the lab's main requires a pull request from 2026-12-02). An audit of how lab checks are hardened (docs/audits/): exclusions from the reference, never from Fieldwork; each
     check shown able to fail by deliberate breaks; small tables swept exhaustively; a published worked answer as a
     third anchor; what each check shares with Fieldwork stated; lab changes through PRs. Prompted by lab check 58
     agreeing with a wrong Mantel-Haenszel risk ratio because it copied Fieldwork's stratum filter.
- **Re-batched 2026-12-03** (the practitioner: *"Let's re-batch the TODO list. You can suggest."*, then *"Let's
  prioritize foundational updates, e.g. kernel, etc."*, *"Let's add Overture Maps to 0.215"* and *"Priority is also
  more of efficiency (speed, less calls, less memory) and effectiveness."*, *"it's about pushing the limits"*). Foundations first, ranked by what they
  make faster, lighter on the network or on memory, or more right; each records its measure before and after in
  [the gains audit](docs/audits/efficiency-and-effectiveness-gains.md). Every item of 0.213 as first opened is in one
  of these.
  0. **Priority: an audit of every widget's Inspector panel against 186's standard** (the practitioner, 2026-12-03:
     *"The Inspector Panel standardization we conducted earlier did not seem to apply standards on all widgets. It put a
     Configure button but did not change the surface economy of the panel consistently across widgets. Perhaps this
     needs another audit. To add to TODO as a priority."*). Found that day on Street network: Configure… was added but
     the download, endpoint check, extract and file controls stayed on the panel (moved into Configure… in 0.213). For
     each widget not retired (classification.json): what the panel holds beyond Name, Inputs, the Settings sentence with
     Configure…, and Result; where each control belongs; written as an audit in `docs/audits/`, then each widget brought
     to it when touched, with its manual page History. Find health facilities' Retrieve is the next known case.
     **Audit written 2026-12-04:** [docs/audits/inspector-surface-audit-2026-12-04.md](docs/audits/inspector-surface-audit-2026-12-04.md).
     9 of 55 meet the standard; six have no standard Inspector at all (inspector-1); "Run and view this table" sits in
     two places across 14 widgets (inspector-5). Next by use: Map, Point table, Study area, Chart, then the shared
     table control.
     **Done in 0.214, release records owed at the release** (a patch version, a History entry and a release note each):
     inspector-5, Run and view this table first in Result, on Append rows, Appraise works, Appraisal summaries, Cases
     by period, Detect unusual counts, Find literature for each term, Map to a vocabulary, Rate, Regression,
     Transmission chains, Two-by-two, Total within groups, Relate a column and Select rows.
     inspector-6, Map and Point table show only their own input lists; Map's Manage layers… in Inputs.
     inspector-7, Chart and Point table choose the write-up section in Configure….
     inspector-8, no empty Inputs heading on Apply ruleset, Study area, Find satellite products, Georeferenced map
     image and Study design.
     inspector-3, Study area 0.15.0: one Configure…, the countries and units' name in the map dialog (History entry
     written; the panel and manual wording changed minimally, for the practitioner to review).
     Appraise works 0.2.1 (the practitioner, 2026-12-04, on Edge for Windows): the decision's reasons stay ticked;
     Apply with new decisions reminds to back up a project with no copy; a tag on each decided work's row (History entry written).
     Appraise works 0.3.0 (the practitioner, 2026-12-04): each decision kept as it is made, an exception to 186's Apply;
     Apply gives the decisions made so far to the steps after (History entry written; dialog and panel wording, for review).
     Study area 0.15.1 (the practitioner, 2026-12-04, Edge hung on the open-access example): the map dialog draws on one
     canvas, its visible parts as one layer (History entry written).
     Study area 0.16.0: The world's countries, for a world map (Natural Earth 1:50m; experiment 52 narrowed by the
     practitioner); refused to steps that measure. The open-access example moved to it (History entry written; wording for
     review). Then Natural Earth with changes (the practitioner, the same day): France's overseas departments, Gibraltar
     and Kosovo, 248 units; every author country joins (History entry amended).
     Tabular data 0.26.3 (the practitioner, 2026-12-04, the Salmonella example's card): the card names the columns that
     fit in two lines, then "and N more"; every column in the hover box (History entry written; wording for review).
     Relate a column 0.16.1 (the gating audit, 2026-12-04): each shift planned once for the same two tables; a shift
     change 1.1 s against 2.6 s on Brazil's sixteen years (History entry written).
     The review's worker findings (History entries written): Raster input 0.17.1 (worker-1, a NetCDF window handed over,
     not copied twice); Street network 0.15.1 and Polygon layer 0.8.3 (worker-5, an extract not copied before the worker; parser-5, a
     block inflated no further than it declares);
     Network isochrone 0.8.1 (worker-6, one Preview worker at a time); Space-time scan 0.8.1 (worker-7, a replay stops
     whole).
     Sample a raster 0.11.1: the quality file opened only when a rule reads it, 96 files of 144 over 48 under "all
     cells" (History entry written). The clear-day file stays: it gives the `clear_days` column, so the TODO's "opened
     where nothing reads it" did not hold; whether that column is wanted is the practitioner's.
     Map 0.51.2: CARTO's three styles on the interactive map drawn from CARTO's vector style through MapLibre, the key
     on every request; 32 requests against 84 for one pan and two zooms over Rio de Janeiro at 1280 by 800 (Chromium,
     without a key, so the request count only: unkeyed raster tiles came back as one 2,049-byte picture each, so bytes
     were not compared). CARTO's basemap terms (read 2026-12-04, updated 29 September 2026) treat vector and raster
     alike: 5 million requests a month free for non-commercial use, attribution to OpenStreetMap and CARTO, no tile
     cached on a device past 30 days. Pins and density panels keep the raster tiles (History entry written; wording for
     review). Not yet seen with the practitioner's key on the published address.
     Appraise works 0.4.0 (experiment 240, step 4): kept passages are quotes on the Notes board, their notes the
     person's notes about them, both citing the work, which is in References (History entry written; manual sentence and
     240's step 4 section for review).
     `DRAWN_LINE_LIMIT` and `MAX_FACILITY_RECORDS` pushed (the limits audit): the drawing map opens 10,000 lines in
     2.6 s and 50,000 in 37 s, and stops answering at 100,000; facility records read at 2 million in 6 s, so the map's
     250,000 points is their brink. Both caps unchanged, for the practitioner to decide. The other capacity limits in the
     audit are not yet pushed: Map and Polygon layers' port counts, Manage layers' 24, a label's 60 characters, the
     buffer's 50 km and Two-by-two's 12 exposure levels.
     A project backup carries data more than one step reads once, by digest, beside the workflows (no widget; a release
     note): the open-access example's workflow three times in one project, 151.8 MB before and 50.6 MB after. A PDF or
     raster window two workflows attach is still in each one's bundle. A Node script or test that reads a project file's
     `workflows[i].document` directly finds such a step without its data; none of the pinned examples has one yet.
     Manual pages: numbered lists, tables and paragraphs inside a step, code blocks, quotations and repository links
     compiled; `validate:manual` fails on markdown left as text.
  0. **0.213, first: how fast each worked example loads, and what slows it** (the practitioner, 2026-12-03: *"We should
     time how fast worked examples load and figure out what can slow them down. Speed on the browser, and on a
     browser-based app, and the breadth of things we can do with it, convinces people of the worth of our project."*).
     An audit, the baseline every later row of the gains audit is measured against. For each pinned example, in
     Chromium and WebKit, cold (empty cache) and warm (offline cache): time to a usable page (`html[data-ready]`), to
     the example open on the canvas, and to its run finished, with each step's milliseconds from the run's own trace;
     requests and bytes by host; the tab's memory at the end. Three runs each, the median kept, on the practitioner's
     laptop and never during a gate. Then each slow example's time divided among the network, reading and parsing its
     files, the kernel, the widgets' runs and drawing, so the fix goes where the time is.
     Beside it, **pushing each kind of input to the brink** (the practitioner, 2026-12-03: *"Effectiveness and
     efficiency is also increasing fieldwork's ability to take on bigger datasets without having indigestion, it's
     about pushing the limits."*, then *"The ledger limits should be more about limits we discovered by pushing
     fieldwork to the brink not limits we set arbitrarily."*): table rows, layer vertices, raster cells, network
     junctions, satellite files and works in a search, each grown on the laptop with its cap lifted for the trial,
     until the tab slows past use, runs out of memory, hangs or crashes; the size, the browser, the machine and what
     gave recorded. Balanced with efficiency and effectiveness (the practitioner, 2026-12-03: *"So balance limits with
     efficiency and effectiveness."*): at each size on the way the time, the memory and whether the result is still
     right (against the lab's reference where one exists) are recorded too, so a limit is read off the curve, where a
     run stops being quick enough, light enough or right, not only where the tab falls over; and a change that takes a
     bigger input must not make the everyday size slower or less right, both measured. `widgets/caps.json` becomes a ledger of those brinks: a cap stays only where going past it would
     crash or hang the tab, set from the brink found, and every chosen or borrowed number (six chosen, eighteen derived
     today; and 81 numeric constants exported from files the ledger does not watch, `MAX_LAYER_VERTICES`, 1,000,000, among
     them, found 2026-12-03 when this line had said `MAX_TABLE_ROWS` was undeclared: it is declared and measured,
     experiment 175) is pushed and replaced
     or removed. A number kept for legibility (labels drawn, point layers in a key) is not a capacity limit and is
     said so. Every brink moved later is a capacity row in the gains audit. **The four silent cuts done 2026-12-03**
     ([the limits audit](docs/audits/limits-outside-the-ledger.md)): removed from reading, with a caption cut found
     beside them; pushed to 20,000 notes and million-character parts, the brink the device's store, refusing and saying
     so. **`MAX_LAYER_VERTICES` done 2026-12-03**: pushed to 16 million; 8 million ran in both browsers,
     WebKit crashed at 12; set at 6 million by the practitioner and declared in the ledger. Next: the other capacity
     limits, and coordinates held more compactly (370 to 550 bytes a vertex today), which would move this brink.
     **`MAX_SNAP_SITES`, `MAX_ORIGINS` and `MAX_EDITS` removed 2026-12-03** (none was a brink; 10,000 origins ran in a
     Chromium tab); next for them, a map or table drawing millions of points.
     **A reload shows the last run, done 2026-12-03** (the practitioner's choice, "Keep last results"): each workflow's
     last run kept on the device and shown when it is opened unchanged on the same build; the open-access example's
     reload settled in 19.2 s against 27.6 s ([the gains audit](docs/audits/efficiency-and-effectiveness-gains.md)).
  1. **0.213, the kernel: right results, then speed.** The independent review's kernel findings, wrong results first:
     kernel-5 (the scan's memory growth overwrote 80,060 of 100,000 place indices in one run), kernel-2 (the stratified
     exact odds ratio underflows), kernel-4 (a start after 2^31 days wraps), kernel-3 (the exact tests loop past 2^53),
     kernel-6 to 8. Then gis-kernel-5, the overlap geometry (`src/area-overlap.ts`), and the smaller candidates
     (bilinear sampling, the convex hull, the donut displacement), each timed before and after. **kernel-2 to 8 done
     2026-12-03**, each with a test that failed first. epi-kernel-1 moved to 0.222 (the practitioner, 2026-12-03:
     *"OK to move epi-kernel to a later batch"*): it removes no wrong result and saves no measured time.
  2. **0.214, fewer calls, less memory.** Fewer satellite files read per period (the clear-day file opened where nothing
     reads it; a 48-file run measured before and after). CARTO as vector tiles on the Map (the practitioner,
     2026-12-02: *"It seems that CARTO has vector based tiles that result in fewer requests"*, then *"You can do the
     comparison using the CARTO API key in secrets."*): requests counted for one scripted pan and zoom, raster against
     vector; CARTO's basemap terms read; then the three CARTO styles on the existing MapLibre path if the count holds.
     worker-1 (a NetCDF window cloned twice, 343 MB at 20 million cells), worker-5 to 7 (an extract held twice; a
     Preview worker on every settings change; a replay's workers left running), parser-5 (OpenStreetMap blocks inflated
     with no cap). Payloads shared by digest in a project file ("A project file holds each workflow's payloads inline",
     below).
     **A faster gate** (the practitioner, 2026-12-03: *"How can we make the gate more efficient?"*, then *"Yes to
     1-3"*), each measured before and after and recorded in [the gating audit](docs/audits/gating-audit.md): (1) the
     validators run at once rather than one after another, about 37 independent scripts; (2) Brazil dengue from
     scratch profiled, 9.6 of the gate's 70.4 test-minutes in one test (gate of 2026-12-03, 4 workers, 18.7 minutes of
     browser tests); (3) 5 and 6 workers tried, which the audit left open after 8 proved too many. The baseline is the
     0.213 gate, the first with nothing run on opening.
     **Placing a scan: each number typed costs seconds** (measured 2026-12-25, for the next efficiency pass).
     Georeferenced map image's point table rebuilds the dialog after every field change (`georeference-ui.ts`, the
     `[data-geo-field]` handler calls `redraw`). On Snow's Map 2 (12,828 by 10,097 pixels) each of the 16 fields of four
     control points took 2.8 s in Chromium here and 5.6 s in WebKit on CI (verify 51883420503, the test's timing marks),
     and adding a point about 11 s more in WebKit: 90 of the test's 129 s. Twice the test ran past its 180 s limit.
     A practitioner placing a scan waits as long after each number. What `redraw` spends it on (the scan drawn again,
     the fit, the rows) is not yet measured; measure first, then record before and after in
     [the gains audit](docs/audits/efficiency-and-effectiveness-gains.md).
     **Done 2026-12-26:** measured first: building the sections and wiring took under 3 ms; writing the scan into the
     markup as a 61 MB data URL took about 180 ms and decoding it again about 400 ms, twice for each change. The scan
     is now one element per opening, carried across redraws: about 3.0 s a change before, 26 to 38 ms after, in
     Chromium. Test `a-scan-is-decoded-once-per-opening`, failing before. Still drawn twice per change (13 ms each
     now; both from the field's own handler), not chased. WebKit's figure waits for verify.
     **The pushpin suites are the gate's canary, and nobody knows why** (seen 2026-12-16, for the next efficiency and
     effectiveness pass; the practitioner: *"just add that to TODO for when we do an efficiency audit again"*). Two
     gates in a row went red on one pushpin test each -- `pushpin-field.browser.mjs:63` and then
     `pushpin-save.browser.mjs:51` -- both timing out after 15 s on `#configure-step` in their `open` helper, with the
     locator never resolving at all, so no node had been selected. Neither reproduces: 30 of 30 passed on re-run for the
     first, and 76 of 76 at `--repeat-each=4 --workers=6` for both. Neither batch touched pushpin code. These two are
     the only suites whose setup waits on a React Flow selection landing inside a 15 s budget, which is the likeliest
     reason the family breaks first under a loaded gate, but that is a guess and not a measurement. **Measured**
     (2026-12-16, on `@xyflow/react` 13, Chromium, the helper's own click on `.react-flow__node[data-id="observations"]`
     through to `#configure-step` answering, six selections in a row, the canary run beside six ordinary browser suites):
     an idle machine 437 ms cold then 70 to 72 ms; four workers 331 ms cold then 87 to 91 ms; six workers 336 ms cold
     then 94 to 142 ms. So the selection costs about 71 ms alone, 89 ms at four and 123 ms at six -- it slows under load,
     by well under a factor of two, and at six workers it is still a hundred and twenty times inside the 15 s budget it
     timed out against. Load on the selection does not explain the two red gates, and the guess above is now a measured
     wrong one. **Still to measure:** what the suite is doing in the seconds before the helper runs, since the budget is
     spent before a node is ever selected; and whether the helper's three clicks can be one wait on a state the app
     reports. A fix needs a failure that can be shown first.
     **Experiment 240's step 4, moved here from 0.216** (the practitioner, 2026-12-03: *"Annotation means reading the full
     text from within FW and being to annotate the text for capture in Notes?"*, then *"Move it"*): the passages kept
     and the notes written from them in Appraise works reach the Notes board, and the write-up's References cite the work
     through `CitedWork`. A failing browser test first: a passage kept and a note written reach Notes, and the work is
     in the References.
     The limits 0.213 did not reach, pushed to the brink as 0.213's were (the practitioner, 2026-12-03: *"For
     drawn line limit, etc, next batch."*): `DRAWN_LINE_LIMIT` (200, a judgement about drawing by hand; the brink is
     likely the storage quota), `MAX_FACILITY_RECORDS` (20,000) and the other capacity limits in
     [the limits audit](docs/audits/limits-outside-the-ledger.md). `RULE_CEILING` is settled: kept at 64 after its trial
     (the practitioner, 2026-12-03: *"Rule ceiling keep limits."*).
     Spreads past the argument limit (Copilot's review of PR #19, 2026-12-04): `Math.max(...distances)` threw a
     RangeError at 250,000 sites once Snap to network's cap was removed, fixed in 0.213. 66 other `Math.max(...)` and
     `Math.min(...)` spreads remain in `src/`; each over a layer's rows can fail the same way at that size. Find the
     ones fed by a practitioner's data, a failing test at the brink for each, then the fix. **Done 2026-12-04:** 21
     spreads in 12 files fold through `src/extremes.ts` (Total within groups' sum, minimum and maximum; a map's classes;
     a boundary's and a footprint's extent; the scan and its replay; the tree's days; Travel time band; Reachable
     junctions; the chart's interval domain; the polygon key and legend); tests at 200,000 values that failed first
     (tests/spreads-at-the-brink.test.mjs). The other 44 are over panels, corners, counts or classes, and stay.
  3. **0.215, networks first, then geography, robustness and Overture Maps.** **Networks** ([experiment
     241](docs/experiments/241-shaping-data-as-networks.md); moved from 0.217, the practitioner, 2026-12-04: *"Move it to
     0.215"*): the admission review, the step that makes nodes and links tables, a network output widget drawn with
     Cytoscape.js (the practitioner, 2026-12-03: *"Yes, to Cytoscape so a network visualization widget will be another
     output one."*), CSV and GraphML export, and the measures checked against networkx in the lab. Counting (full or
     fractional), nodes with no identifier (kept by name or left out) and citations outside the review (kept or not) are
     options of the step, not decisions (the practitioner, 2026-12-04: *"these could be options"*), each said in its
     sentence and receipt. **Built 2026-12-04** on next-batch-0.215: Shape as a network and Network (widgets 56 and 57),
     the kernel's degree, strength, connected groups and seeded layout, Network added to the Hagelloch chains example;
     lab check 60 agrees with networkx on five Hagelloch networks (validation-lab PR #3); check 61, the literature
     example's co-authorship network and the second identifier, agrees too (PR #5, 2026-12-04). Owed: citations, and the
     practitioner's review of the two widget names and manual pages. **OpenAlex's IDs, 2026-12-04** (the practitioner asked for an ID for authors and institutions without
     ORCID or ROR): Find literature keeps OpenAlex's author and institution IDs, Table of appraised works gives them, and
     Shape as a network compares by a second identifier before the name; measured in experiment 241 (26% of author rows
     gain an ID; no institution does, every one OpenAlex names having a ROR). The lab's check of the second identifier
     is in check 61. Not decided: matching affiliations as written to ROR (19% of author rows name no
     institution). The earth-measure standards, a short sourced section (the
     practitioner, 2026-12-02: *"There must be some standards for how earth measures are implemented"*): the WGS84
     standard, EPSG:4326, IOGP's guidance, Karney 2013, GeoSPARQL 1.1. **Done 2026-12-04** as
     [an audit](docs/audits/earth-measure-standards.md): earth-1 to earth-6 fixed (lab checks 05, 17, 26 and 46 moved to
     WGS84, validation-lab PR #4); earth-7, street lengths on a sphere in the engine, moved to WGS84 that day
     (the practitioner: WGS84 over OSMnx's sphere); a GraphML file's lengths stay the file's. **Classifying works in
     Appraise works** (the practitioner, 2026-12-04: *"I need Appraise literature to be able to take in a custom
     classification table so I can classify papers ... class_id, class_name, class_description ... either as single
     class or multi-class label"*; *"Classification in 0.215"*). **Built 2026-12-04**: an optional `classes` input; one
     class a work or any number, a setting in Configure…; each work's classes kept beside its decisions with who and
     when, the latest in force; the works table gains `classes` and `class_ids`, and Appraisal summaries a table of one
     row per class of a work (Appraise works 0.5.0, Appraisal summaries 0.2.0). A class table missing a column, an empty
     or repeated class, or a kept class no longer in the table is said in the step's Result and in the dialog, and
     recorded in the receipt as a data issue about the class table; never refused. Not done: the run's canvas alert,
     whose words are about rules reading records, so it is not used for a class table. Study areas that cross the antimeridian (a box
     from -180 to 180 today). **Done 2026-12-04** as [an audit](docs/audits/antimeridian-study-areas.md): the extent as RFC 7946
     writes it; the street network's request, count and tiles, the buffer's zone, the suggested UTM zone, the metric
     projection and the Voronoi envelope now hold an area across 180°. Not done: the maps, which draw each side at its own
     edge of the world, and rasters stored past 180°. The review's remaining findings: service-worker-3 and 5 to 7, parser-8 and 9, worker-4 and
     8 to 12, encryption-4 and 5, each with a failing test first. **A workflow imported into a project joins it**
     (found 2026-12-04 while fixing Copilot's review of #20; the practitioner: *"Fix in 0.215"*): a workflow file carrying
     a project id but no workflow key is opened under that project yet is in none of its workflows, so its run never
     reaches the project's Notes board; a failing test first. **Two of main's WebKit failures** (CI on 054d4779,
     2026-12-04; the practitioner: *"Yes"*): a-shared-computer-keeps-nothing kept the identity across a reload, and it
     also failed first in the 0.214 gate on Chromium, so it is treated as a startup race, not starvation; and
     snow-geoprivacy's nodes overlap by 6 to 7 px on WebKit (before-map and before-table, before-table and move,
     distances and comparison-map), fixed by spacing those nodes in the example, not by the check. The Overture Maps audit (below), which also says what
     each theme would cost in requests and memory; anything it finds worth building goes in a later batch.
     **Overture Maps Transportation as a source of street networks** (the practitioner, 2026-12-03, passing on another
     assistant's suggestion: *"My first choice for a global FieldWork adapter. Its open GeoParquet has road segments and
     explicit connectors, so you don't have to infer intersections from lines."*). Checked that day against Overture's
     own guide (OvertureMaps/docs, docs/guides/transportation) and header-only requests: segments (LineStrings with
     subtype, class such as footway or motorway, surface, access and one-way rules scoped by travel mode) and connectors
     (the points where segments meet, each segment listing its connectors with their position along it), so the graph
     is routable as published; primary source OpenStreetMap, with TomTom and local authoritative data merged in; ODbL
     because it includes OSM. Release 2026-11-18.0 on S3, segment parts about 400 to 490 MB each, served with
     `Access-Control-Allow-Origin: *` and range requests allowed, so the browser can read only the row groups under a
     study area, as [overture-places.ts](src/overture-places.ts) already does for Places with hyparquet: no download
     by hand and no Overpass pause. Not established: the bytes and time for a study area (to be measured as Places
     was); whether its travel-mode rules map onto Street network's walking and driving. Likely a fourth way into
     Street network, beside the download, the extract and the file. **Built 2026-12-04** (Street network 0.16.0): read
     by range, one file of 128 over Bunia; measured in [the Overture audit](docs/audits/overture-maps-themes.md).
     **Microsoft's road detections as another source of street networks, compared side by side with Geofabrik in a
     worked example** (the practitioner, 2026-12-03: *"We should consider this as another source of street networks,
     but we need to compare side by side with Geofabrik in a worked example like population rasters."*, of
     [microsoft/RoadDetections](https://github.com/microsoft/RoadDetections)). Read that day from the README and a
     header-only request, nothing downloaded: roads mined from Bing imagery (Maxar, Airbus), 54.2 million km, ODbL;
     the repository archived, the files one drop of 2025-04-28, by UN subregion (Middle Africa 112 MB, Eastern Africa
     360 MB, Southeastern Asia 680 MB zipped); each line a country's alpha-3 code and a GeoJSON road with only
     `WidthMeters`, so no road class, no one-way and no names, and the travel mode cannot be chosen as it is for OSM;
     served with no CORS header, so a file the practitioner downloads and chooses, as an extract is. Stated by
     Microsoft: 95% precision after their quality control; APLS precision 87.5%, recall 79.3%. Not established: whether
     roads meet at shared junctions (routable as they are) or must be noded; how many are already in OpenStreetMap.
     The worked example, with Overture Transportation as a third panel, on the model of
     [example-population-models-census](https://github.com/digital-twin-ph/example-population-models-census): one study
     area or more where OpenStreetMap is thin (my suggestion, not yet chosen: the DRC's Ituri, beside a well-mapped one), the same Street network step
     read from each source, the same travel-time or reachability question asked of both, and panels side by side on one
     scale: kilometres of road, junctions, the share of the area within a walk or drive, and where the two differ.
     Side by side shows where the sources differ; it does not say which is right. As with the population rasters,
     where WorldPop and GRID3 agree by construction and GHS-POP is the independent one: Overture is built largely from
     OpenStreetMap, so it will echo Geofabrik where OSM is the source; Microsoft's detections, from imagery, are the
     independent comparison. The methods available, OSMnx as the guide (the practitioner, 2026-12-03: *"We can use
     OSMNx as a guide to analytics"*), and the missing step that compares two networks:
     [street network analytics](docs/research/street-network-analytics-2026-12-03.md). First, the widget survey
     (examine-widgets-before-proposing): Street network's file way in is the closest, so likely a fourth source there.
     **Built 2026-12-04** (Street network 0.16.0) as a way in. **The worked example, built 2026-12-04**
     ([example-2026-drc-street-networks](https://github.com/digital-twin-ph/example-2026-drc-street-networks); the
     practitioner: *"Why not make a few workflows for street network worked example? within country, cross-country?"*):
     four workflows, Bunia and Goma on foot from the three sources side by side, and the routes from Bunia to Goma and
     from Juba to Bunia by road.
     **Routes across a border** (the practitioner, 2026-12-04, routing between Central Equatoria and Ituri: *"we should
     be able to find the shortest route between a point in Juba and a point in Ituri"*; the outputs *"(1) point to point
     routes (which can be superimposed as thick lines over thin faint street networks) (2) distance and travel time
     between two points for those routes"*; *"Fold into 0.215"*). **Built 2026-12-04**: Study area's Add to the area
     (0.17.0); Street network reads one extract per country, joined at the border, and clips to the union of the parts
     (0.16.0); Measure distance along the streets, D1 + D2 + D3 with the route and the minutes (0.9.0); Map draws routes
     thick over a faint network (0.52.0). Juba Teaching Hospital to Bunia's general hospital: 520.8 km, 13 h at 40 km an hour, in Chromium. Not done: a
     street's bends where chains were collapsed (routes are drawn junction to junction); speeds by road class; the units
     a route crosses, as the HELINA workshop lists the parishes; a lab check against OSMnx's `shortest_path`.
  4. **0.216, the literature as data.** What was still open on 2026-12-05 moved to 0.217 (the practitioner: *"Open 0.216
     goes to 0.217"*): works with no ISSN, experiment 240's tables and figures, the DRC Ebola example's Find literature
     workflow, public transport networks, and Map's display options for the context country outline. As first written: Works with no ISSN typed by venue and work, in one table (item 5 below);
     experiment 240's tables and figures in the full text (its step 4 moved to 0.214); the DRC Ebola
     example's Find literature workflow ("After the open-access example is solid", below). **Classifying works in Appraise works**: moved to 0.215 (see there).
     **Public transport networks** (the practitioner, 2026-12-04, for 0.216, passing on another assistant's answer to
     whether there are public data sets for transport networks; recorded as said, nothing checked or downloaded yet):
     the African Transport Systems Database, GeoPackages of rail, air routes, maritime links, inland waterways and
     connections between modes, with a methods paper, some layers built on OSM so not independent of Geofabrik, and not
     a timetable; city GTFS feeds for buses and minibuses from DigitalTransport4Africa and the TUMI data portal (Nairobi,
     Accra, Addis Ababa, Cairo; Kinshasa's archived, its service ending February 2022); trains as tracks and stations
     from that database, passenger service confirmed with the operator (Kenya Railways' Nairobi to Mombasa timetable);
     ferries as waterway and port links, crossings and departures from port or operator (the Port of Dakar's Gorée and
     Ziguinchor schedules); planes as airport-to-airport links and OurAirports' public-domain airport CSV, neither a
     current timetable, OpenFlights' routes labelled historical. Its suggested start: one city's bus or minibus feed with
     the street network, walk-only against walk-plus-transit access to clinics, informal routes with documented waits or
     a range of assumptions rather than invented timetables. Not established: each source's licence, coverage and date,
     read from the source itself; whether a GTFS feed is a fifth way into Street network or a widget of its own
     (examine-widgets-before-proposing). Relates to routes across a border (0.215).
     **Read 2026-12-06** (pages only, no file downloaded). City GTFS for the region is on DigitalTransport4Africa's
     GitLab (`digitaltransport/data/africa`) and mirrored in the Mobility Database: Kinshasa dry and wet (mdb-1963,
     mdb-1964; collected January to March 2020, calendars ending 2022-02-28, which is the feed's end date, not proof the
     buses stopped), Kampala 14-seater taxis (mdb-1813, 2019-10 to 2020-09), Kigali dry and wet (mdb-1961, mdb-1962),
     Nairobi's Digital Matatus (mdb-1815, 2019 to 2020). None for South Sudan. **Licence:** only Kampala carries one, a
     `LICENSE_CC-BY-3.0` file (GitLab reads it as CC BY 3.0 US); Kinshasa, Kigali and Nairobi state none in the
     repository or the catalogues, so redistributing them in an example is not established. No feed found running past
     2022. The African Transport Systems Database (Zenodo 17861120, v3, 2025-12-10, CC BY 4.0) has rail
     (`africa_railways_network.gpkg`, 52.7 MB, 4,412 stations), airports with routes (671.7 kB) and maritime ports
     (532.5 kB), no timetable. OurAirports is public domain and refreshed nightly; OpenFlights' routes are ODbL and
     stopped in June 2014. Kenya Railways' Madaraka Express timetable is an undated HTML table
     (https://krc.co.ke/train-fares/). No published timetable found for the Dakar ferries. Not read: the TUMI hub (timed
     out), Transitland (403), any feed's own files. Next, if wanted: the Kampala GTFS zip (size not stated) and
     Kinshasa_GTFS.zip (1.35 MB), each asked before downloading.
     **Downloaded 2026-12-06** with the practitioner's leave, to ~/Downloads/FieldWork: Kampala's `GTFS.zip` (2,288,313
     bytes, sha256 c9471c3d…339e; Transport for Cairo, 397 routes of 14-seater taxis and buses, 1,242 stops, frequencies
     and shapes, calendar 2019-10-10 to 2020-09-29; its `LICENSE_CC-BY-3.0` is the CC BY 3.0 legal code) and Kinshasa's
     `Kinshasa_GTFS.zip` (1,410,968 bytes, sha256 0c47493f…61e0a7; GoMetro, 274 routes, 3,335 stops, frequencies, fares
     and shapes, calendar 2020-01-31 to 2022-02-28, no feed_info and no licence). Both are frequency-based: routes and
     headways, not timetables. Not done: how Fieldwork reads a feed, whether as a way into Street network or a widget of
     its own, examined against the widgets first.
     **An extract read in pieces** (the practitioner, 2026-12-05: *"Put it on 0.216"*). Geofabrik's Africa .osm.pbf,
     7.96 GB, over a square box of the DRC and South Sudan, failed with "The file could not be read": Street network
     reads the file whole (`file.arrayBuffer()` in network-input-ui.ts) and copies it into the street engine, whose
     WebAssembly memory stops at 4 GB. A .osm.pbf is a run of self-contained blocks, so read it a block at a time from
     the file, twice: the ways for the mode and the nodes they use, then those nodes' coordinates inside the box. Needs a
     block-at-a-time entry in the patched graphways reader and a rebuilt engine. Measure on the Africa file and record
     the time, peak heap and junctions as found, with no cap added (limits-are-discovered). Whether the box's driving
     network fits a tab is not known: it takes in much of the CAR, Uganda, Rwanda, Burundi, Congo and Sudan. In the same
     pass the failure states the file's size.
     **Done 2026-12-05**, without rebuilding the engine: `src/pbf-thin.ts` reads the file a block at a time and writes the
     part of it the engine keeps from the box, the roads with a node in it and those nodes, and the engine builds the same
     network from that part as from the whole file (Rwanda, walking and driving, the same nodes and edges). The box is the
     border provinces (the practitioner, 2026-12-05: *"use a bounding box that only covers border provinces for COD and
     SSD"*): Haut-Uélé and Ituri, Western and Central Equatoria, 26.29 to 32.17 E, 0.58 to 6.80 N; Lower Uele stops 34 km
     short of the border. Driving: 254,499 junctions in 229 s in Chromium. Walking ran the engine out of its 4 GB, as
     over Ituri alone in experiment 129; then the box in parts (the practitioner, 2026-12-05: *"For splitting the box,
     yes for 0.216"*), `src/extract-parts.ts`: built again with every node kept, which the engine managed where it could
     not collapse the chains, and halved where even that stops, joined on node ids. 623,275 junctions in 327 s in
     Chromium, kept in a normal profile; a throwaway profile's storage could not hold the 165.9 MB network. Found on the
     way: the network was read out of the engine's memory before the export grew it ("detached ArrayBuffer"), fixed.
     **The country outline of every country** (the practitioner, 2026-12-05, of Add over the COD and SSD border
     provinces): an area across a border was outlined only for the country last added. **Done 2026-12-05**, Study area
     0.17.1. Then **display options for the context country outline**, in Map only (the practitioner, 2026-12-05: *"we
     should probably provide options for display - dashed, solid, thick, thin, color, shade. The choice selected by the
     user depends on basemap used, and whether map is static or interactive."*), for static and interactive maps.
     **Done in 0.216**, Map 0.53.0; listed under 0.217 below by mistake.
     **Save the network to this device** (the practitioner, 2026-12-05, reading Overture roads over the border
     provinces: *"is it possible to save the extract to computer to save time and reuse the extract everytime?"*;
     *"Add to 0.216"*). A network read in Street network is kept in the browser's storage and in an exported workflow,
     not as a file of its own. A button in Street network saves the network it holds as a file on this device, which
     **Network file** reads back with its sources and licence, in any workflow, without reading the source again. **Done 2026-12-05**, Street network 0.17.0. A saved file's node ceiling is read as saved, with no upper bound (the practitioner, 2026-12-05: *"Leave network limit as is, no ceiling"*).
  5. **Networks: moved to 0.215** (the practitioner, 2026-12-04: *"Move it to 0.215"*); see 0.215 above.
     **0.217, moved from 0.216** (the practitioner, 2026-12-05: *"Open 0.216 goes to 0.217"*): works with no ISSN typed by
     venue and work; experiment 240's tables and figures in the full text; the DRC Ebola example's Find literature
     workflow; public transport networks, as recorded under 0.216 (nothing checked or downloaded). (Map's display options
     for the context country outline were listed here too; they were done in 0.216, Map 0.53.0.) Works with no ISSN:
     **code done 2026-12-05** (Find literature 0.5.0, Table of appraised works 0.3.0); the example's search re-run
     2026-12-06 (UTC) and pinned at 7cc6a8d. Experiment 240's tables and figures: **tried 2026-12-05**, Appraise works
     0.6.0. The DRC Ebola example's Find literature workflow: **done 2026-12-06**, pinned at 33ef8a3.
     **0.217, the manual sweep** (the practitioner, 2026-12-05: *"Manual sweep can go in 0.217"*): every page in
     `docs/widgets/` keeps only what a control does and how to use it, findings moved to their audits and experiments,
     and "works offline" stated as what to download while connected. See "The manual is for using the interface" in docs/todo-history.md.
     **0.217, routes from local knowledge** (the practitioner, 2026-12-05: *"The use of pushpins is for quick
     prototyping and exploration, and will be useful when local knowledge is available but no dataset exists."* As with
     the Kibali mine: a report, the place found on imagery, a pin). **Pin pairs as routes**: pins with `pair` and `role`
     fields, a long table split by Select rows into origins and destinations; Measure distance gains "the candidate each
     point names", the point's `pair` matched to the candidate's, as Map's lines match `infector` to `case_ID`. No
     long-to-wide step is needed for it. **Routes over water**, experiment 243
     ([243](docs/experiments/243-routes-over-water-from-local-knowledge.md)): a Lake Albert journey in the street
     networks worked example (*"We can in fact add this as a workflow in our street network worked example"*), each
     trial its own workflow (*"trials as separate workflows"*): Kasenyi to Ntoroko, the documented crossing; Tchomia and
     the Kikuube landings, the informal ones, pins only; Wanseko to Panyimur, the scheduled ferry; a river reach. Road,
     water, road, joined by Relate and Derive value; the reports a figure rests on written up as authored notes, cited
     (*"we can write up the news and clipped reports as 'authored notes'"*); the ferry's time as reported (*"Ferry time can be local knowledge,
     and likely the case"*). River reaches drawn in Lines, OpenStreetMap's waterways and HydroRIVERS compared
     (licence, files and size checked first, no download without asking); *"We can convert waterways to routes"*, so a
     line layer into Street network is the widget change it tests. Its use case is not a health one (the practitioner,
     2026-12-05: *"use case should be non-health as many times, health crises arise from non-health causes: conflict
     zones, commerce/trade, migration flows, disasters (natural and man-made)"*), and its open questions are found by
     trying (*"we will find out because it is an experiment"*).
     **Done 2026-12-06** (0.217): every trial run as a workflow in the street networks example, pinned at a317291 (nine
     workflows): the letter's two journeys, Bunia to Ntoroko, the landings no dataset holds, the Wanseko ferry and the
     Albert Nile, each journey's legs added up; Street network 0.18.0 builds a network from a line layer for the water.
     Findings in [243](docs/experiments/243-routes-over-water-from-local-knowledge.md). **Moved to 0.218** (the
     practitioner, 2026-12-06: *"Move 2 and 7 to next batch"*): checking every pin on imagery, and the reports written up
     as authored notes.
     *Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): Public transport: the sources were read and two GTFS files downloaded on 2026-12-06; nothing is built.*
  6. **0.218, worked examples, deeper.** **From 0.217:** each pin in the street networks example checked on imagery
     (**done 2026-12-06**, [243](docs/experiments/243-routes-over-water-from-local-knowledge.md): four not where their names say, none
     moved, which is the practitioner's to decide), and
     experiment 243's reports written up as authored notes (humans write them; the citations and facts are prepared in the
     example's DATA-NOTES, **2026-12-06**; the notes themselves wait for a person). **The two journeys' map grouped by case** (the practitioner, 2026-12-06: *"we want the interactive map's
     layers grouped by case so we can click case 1's or case 2's path"*, then *"That map fix can go in 0.218"*): each
     line layer now holds both cases, so each case's road and straight legs become their own layers, split by the pins'
     `journey` column, grouped Case one and Case two in Manage layers. The interactive map lists a group's members one by
     one and switches none as a whole, so one click per case is a change to Map, decided when it is reached. **Two
     browser tests that race** (Verify on WebKit, 2026-12-05 and 06): `draft-products` clicks Draft while Notes redraws
     (2 of 3 runs), `rule-editor` presses Run before the page is ready (1 of 3); each repaired from a failing test. **A gallery as a
     product** (the practitioner, 2026-12-06: *"Perhaps we can have another type of output so we can show visual products
     - a gallery!"*, *"So publication, report, summary, gallery..."*, then *"Gallery 0.218, story map later"*): a Draft as
     kind laying out a project's figures only, each with its caption and traced to its workflow; the charts worked
     example shown through it. Written as an experiment first. *"Summary"* is the surveillance summary Draft as already
     offers. **The story map** (*"Story map was another render we planned"*; [133](docs/experiments/133-the-planning-stage-and-historical-notes.md),
     superseded by [141](docs/experiments/141-organising-snows-notes.md)): reopened as an experiment in a later batch. **A timeline**
     (the practitioner, 2026-12-06: *"Another render is Timeline, like TimelineJS from Knight Labs"*): a later batch
     with the story map, as an experiment first. [232](docs/experiments/232-terms-looked-up-and-appraised.md)'s time view
     already noted that TimelineJS tells a story one slide at a time, fits a write-up rather than the analysis, and loads
     from Knight Lab's servers by default. **A worked example for charts** (the practitioner, 2026-12-04: *"a worked
     example just for visualizations, e.g., vega-lite examples ... This will also help improve and expand the
     repertoire of our chart widget"*): Vega-Lite's example gallery (https://vega.github.io/vega-lite/examples/) as the
     inventory, each kind of chart rebuilt through Chart from a table, and each one Chart cannot draw recorded as a gap
     in Chart's manual page History and closed there. Its datasets' licences checked one by one (vega-datasets gathers
     sources under different terms), asking before any download. **Run 2026-12-06**
     ([244](docs/experiments/244-a-gallery-of-a-projects-figures.md)): 13 workflows from the examples' own data, 19
     figures, three note defects repaired in Chart 0.28.2. **Published 2026-12-06** (the practitioner: *"Let's create the
     public repo"*): [example-charts](https://github.com/digital-twin-ph/example-charts), pinned as the seventeenth
     example; 14 workflows, 19 charts, all nine kinds, built from the examples at their commits by its own script and seen
     as a gallery in Chromium; Sierra Leone's heat map replaces the one built on the syndromic visits, and South London's
     comparison chart is named by its title. The print in a half-width chart is 3.7 to 7 px: an
     accepted exception to the 14 px floor (the practitioner, 2026-12-07: *"Gallery print - OK to have exception"*). **Rebuilt as Vega-Lite's gallery** (the practitioner, 2026-12-06: *"We are supposed to reproduce as much of the
     Vega-lite gallery"*): 27 workflows, one per gallery example, shown on the Notes tab of a project writing towards a
     gallery; import keeps a project's targets; five inventory rows found to need a missing step are now gaps, and two
     drawable examples wait for data (done 2026-12-06, [244](docs/experiments/244-a-gallery-of-a-projects-figures.md)). **Gallery marks** (the practitioner, 2026-12-06): Gallery under Writing towards marks what a gallery
     takes, on the canvas and in the Inspector, kept in the project; Include picks figures in the draft (done
     2026-12-06, [244](docs/experiments/244-a-gallery-of-a-projects-figures.md)). A gallery across projects reads the marks;
     laying one out still needs each project's figures kept, not measured. The audit of exercised and unexercised widget features (below); strata in
     Oswego's, MERS's and Salmonella's own workflows (done 2026-12-06, [237](docs/experiments/237-tests-inside-two-by-two.md)); the Sierra Leone heat map, measles by district and month (below);
     the Botswana walkthrough (done 2026-12-06: 112 of 112 shares equal, [209](docs/experiments/209-three-population-rasters-and-the-census.md)); Edit records out of Data quality (done 2026-12-06, [214](docs/experiments/214-editing-a-table-inline.md)); Safari's wheel in a detached manual while a dialog is
     open (below). **Synthetic data, explored for a data-quality worked example** (the practitioner, 2026-12-05: *"Add
     that to 0.218 for exploration and incorporation in a data-quality / synthetic data worked example"*; *"Yes to
     synthetic data for 0.218"*). Three sources, explored before one is chosen: what the Docker DHIS2 server's Sierra
     Leone database holds for immunization, its child programme's per-child records and its aggregate figures, read
     only, its terms read from the source, deciding whether reading DHIS2's tracker records is worth building;
     Synthea's synthetic patients (Apache-2.0; American schedule; files asked about before any download); and a
     generator in Fieldwork's Rust kernel writing a CC0 register, a Sierra Leone schedule and chosen traps (no open Rust
     generator was found, 2026-12-05). The example draws on experiment 226's traps (two conflicting lab results for one
     case, an ID whose leading zeros must survive, a duplicate, pending is not negative) and a coverage question from a
     register ([the FETP informatics reading](docs/research/fetp-informatics-training-2026-12-01.md)). Checked in the
     same pass: whether an ID's leading zeros survive every step.
  7. **0.219 and 0.220, split** (the practitioner, 2026-12-07: *"Agree with split for 0.219 and 0.220"*). **0.219:** fixes
     first: the 4 WebKit click timeouts (done 2026-12-07 in 0.218, review of PR #24: the Notes tab held Snow's Map 2 as
     124 MB of text; Verify run 47802209780 passed), the study-area race in `study-area-across-two-countries:247`, the
     Inspector's Draw naming a point form on a case series "Epidemic curve", and the captions of the charts example's
     Figures 6, 8 and 26 saying "one panel for each of its columns"; then the first of Chart's gap families, labels,
     annotation and layering, with its gallery workflows (the practitioner, 2026-12-07: *"In 0.219, after fixes"*). With it,
     **maps from the worked examples in the gallery** (the practitioner, 2026-12-07: *"And let's include some of our maps
     from worked examples"*): the gallery's map examples Map draws (choropleth, dots, dots over a shape, lines, panels),
     each from a worked example's own map. And **Network's figures** (the practitioner, 2026-12-07: *"We should also include Network
     outputs"*): Network draws on a canvas, interactive, and has no figure for the Notes, a draft or a gallery; it gains a
     still figure drawn from the tables (each node where the nodes table places it, sized by degree, each link), a
     gallery mark of its own beside chart, map and image, named *Network* over it; the open-access example's networks
     go into the gallery. **Two galleries as a Venn diagram** (the practitioner, 2026-12-07: *"Think of Vega Lite and Fieldwork
     galleries as like a Venn diagram"*): [the inventory](docs/audits/chart-gallery-inventory.md), example-charts' README
     and the gallery's snapshot grid are organised by the three regions: in both (a Vega-Lite example Fieldwork
     reproduces), Fieldwork only (maps, networks, transmission trees, epidemic curves and the other figures the gallery
     has no example of), and Vega-Lite only (the gaps). The count of each is kept as the gaps close.
     **0.220 released as it stands** (the practitioner, 2026-12-07, asked to finish it: *"Release as it stands"*): what
     was built below goes out; what was not moves to 0.221. **Moved to 0.221:** spatial statistics, MeSH beside free text and Hagelloch's transmission chains, moved from 0.219; the hybrid
     gallery's datasets outside the worked examples (licences checked, each download asked for), the gallery as a grid of
     snapshots, each opening its figure full size ([244](docs/experiments/244-a-gallery-of-a-projects-figures.md)), and
     the five gallery examples that need a missing step; disease models (item 8) as before. **0.221 released as it stands** (the practitioner, 2026-12-08: *"Release as it stands"*, after the Planner workbook and the pooling step were built): what was built below goes out; what was not moves to 0.222. **Moved to 0.222:** spatial statistics, MeSH beside free text, Hagelloch's transmission chains, the gallery's datasets and five examples, the disease models (item 8), the dengue niche model, street network against friction surface, Nigeria's microplanning, the malaria worked example, and the pooling step's binomial-normal model and its Data quality flag. **0.222 order** (the practitioner, 2026-12-08: *"Let's do carryover and foundational stuff first so -- 8, 7, 6. Then the modeling work 1 and 2"*): first what 0.221 carried over (spatial statistics, MeSH beside free text, Hagelloch's transmission chains, the gallery's datasets and five examples, the pooling step's binomial-normal model and Data quality flag); then the table widgets audit; then the regression work (London ozone, Snow's deaths per house, epi-kernel-1); then the disease models (220 with 236) and the dengue niche model (238). Nigeria, malaria and street network against friction surface after them, not yet ordered. **0.221 order** (the practitioner, 2026-12-08: *"I would
     prioritize the Planner Excel stuff and HIV pooling"*): first the Planner workbook, then the pooling step of
     [245](docs/experiments/245-a-review-that-pools-hiv-drug-resistance.md), its admission review before any code; the
     rest of 0.221 after them. **The Planner workbook** ("HI Team Planner.xlsx", 2026-12-07): (a) read as Planner writes
     it, `x:`-prefixed tags, cells without an address, the header on row 9 under the plan's details; *done 2026-12-08,
     Tabular data 0.28.0, Point data 0.22.0*. (b) A date cell as ISO, keeping its time of day (*"FW should keep time of
     day."*); *done 2026-12-08, same releases*. (c) Effort's "4 hours" in a column declared as hours: the unit suggested
     by the column profile and confirmed by the practitioner, the number read where the unit matches, a value in another
     unit (Duration's days) unreadable with its unit named and never converted. *Done 2026-12-08 (Tabular data 0.28.0, Total within groups 0.10.0, Apply ruleset 0.19.2); the Planner project's Effort is not yet accepted as hours, which is the practitioner's step.* (d) Parts of a date as columns in Apply
     ruleset (*"week of the year, month (numeric, month name), day of the week (numeric, day name)"*, then *"How about
     epidemiology week?"*): epi week and epi year by the MMWR rule, month number and name, weekday number and name, sharing
     Cases by period's date code, checked against CDC's MMWR calendar (asked before downloading); ISO weeks only if asked. *Done 2026-12-08 (Apply ruleset 0.20.0): shares Cases by period's weekday and month names and its Monday-first numbering; checked against the MMWR rule at four turns of the year, not yet against CDC's calendar file, which was not downloaded.*
     **Apply ruleset's records follow the connection** (2026-12-07, *"Apply ruleset starts with no input port"*): the
     core is on this branch; the canvas, the dialog's statement and three example tests remain. *Done 2026-12-08 (Apply ruleset 0.21.0): the canvas accepts and follows the records; the dialog states them; the syndromic, Nigeria and MERS tests and three example manuals no longer choose them.* **Gemini's note on PR #37** (2026-12-08, non-blocking, folded forward): the canvas
     carries a node's measured size to a node of the next workflow with the same id, and the fit waits on the count of
     nodes rather than their ids, so an import sharing ids with the workflow it replaces can be fitted to the old sizes
     until they are measured again. Fix with a test that fails first. *Done 2026-12-08: the fit waits for the workflow's own node ids, each measured at the size it is drawn (src/canvas-fit.ts, tests/canvas-fit.test.mjs, which failed on the count-only rule). A browser test could not stage the order: the resize observer measured the imported node before the held frame ran, so it passed before the fix and was not kept.* **The Planner report** (the practitioner, 2026-12-08, an
     internal report, names allowed in its output): three workflows built and saved to Downloads/Fieldwork/Planner (by
     bucket, by kind of work, over time). Next, each from a failing test: (e) **country names and codes** (*"a country
     name spell checker and ISO 2 and ISO 3 country code mapper"*): a Countries source in Tabular data from
     ontology/country-names.json with former names added (Burma, Swaziland, none there today), joined by Relate's
     spelling match, adding iso2, iso3 and the standard name; a bucket that is no country (HQ, Africa CDC) not found, never
     guessed; then a map of tasks by country through Join areas. *Countries tab done 2026-12-08 (Tabular data 0.28.0); workflow 7 built (Relate allowing for spelling: Domincan Republic and Cote d'Ivoire matched; map waits on Study area's world's countries, chosen by the practitioner).* A name not found (Burma) is matched by hand in Relate, *done 2026-12-08, Relate 0.17.0*. Workflow 7 draws Africa CDC (Addis Ababa) and HQ, labelled US CDC (Atlanta), as circles sized by tasks, from a typed table of places related to the bucket counts (2026-12-08). Open, found there: **Map fills the countries with no value in the light green it uses behind points once a point layer is wired**, where alone they are grey, so the shading reads weaker. *Done 2026-12-08 (Map 0.55.3): the green was the study area's fill under the countries; under areas shaded by value or class the study area is an outline.* Boundaries (the study area's outline and the borders between polygons) take a thickness from very thin to thick on every map, so small countries can show their colour (the practitioner, 2026-12-08: *"For whole world map we can keep the country outlines very thin so we can see the colors on small countries."*); *done 2026-12-08, Map 0.56.0*, and set on workflow 7. Relate's output spreads its match column into headings in Table. *Done 2026-12-08 (Total within groups 0.10.0): a total declares its groups the key of its rows, and Relate carries that on.* **Double entries** (the practitioner, 2026-12-08: *"Deduplication is for potential double entries, which could happen if someone thought an entry is new but in fact has already been entered"*): workflow 8 pairs tasks on Name, Bucket, Start and Assigned to; 16 pairs await review, and one pair identical but for its task number went to review rather than being left out: as designed, since a column empty in both rows is not agreement (2026-11-22), and Planner leaves Notes, Labels, Sprint and Goal empty. **Shared tasks, later** (*"a different matter but we do not need to address this right now"*): meetings the whole team attends (HIT meeting, Branch meeting, DGHT, GHC and CDC All Hands) are logged once per attendee, so a count of tasks is a count of attendances, not of meetings. **A point layer given a label column draws its points' names as well**, two labels a few pixels apart, so each reads smudged; workflow 7 names its points by the label column and sets none. *Done 2026-12-08 (Map 0.56.1): the few marks a map names after their records skip a layer with a label column.* Open: Relate brings one column, so iso2 and iso3 need two Relate steps. *Done 2026-12-08 (Relate 0.18.0): And also bring.* (f) **A cell naming several values as one row each**
     (Assigned to holds several people): no step does it today. *Select rows by one value in such a cell done 2026-12-08 (Select rows 0.7.0), for one person's summaries; one row each, for counts across every person, done 2026-12-08: One row per value 0.1.0 (experiment 246), a new step, with a share column, as the practitioner chose; the Planner project's workflows do not use it yet.* (g) **Staff in post as the denominator** (*"Some of the
     staff from this team have already left so the output should reflect the decreasing denominator"*, then *"Yes that's
     the indicator"*): tasks per staff member in post in each month, Rate with tasks over staff in post; staff in post
     counted from a roster the practitioner gives (name, joined, left), each person counted in every month their span
     overlaps, which needs a span matched to the periods it overlaps (also a gap of 245); each summary states its
     denominator. The plan records no departures; last-task dates are a hint for the roster, not a record. (h) **"Choose
     key columns…" says keep, not key** (UI friction): it chooses the columns kept, while primary and secondary keys are
     set under What identifies a row?; wording for the practitioner. **Dryad in the credentials
     file** (the practitioner, 2026-12-07: *"We can work on adding Dryad to the credentials file and manual later
     0.220"*): Dryad's client ID and secret as a key the credentials file holds, the 10-hour token requested from them by
     the client-credentials grant, and [the Credentials manual page](docs/surfaces/credentials.md) saying how to get
     them. Dryad's API refuses file downloads without a token, and its public link refuses scripts. *Measured 2026-12-07,
     not built:* neither Dryad's token address (`/oauth/token`: no answer to a preflight, and a 401 with no
     Access-Control-Allow-Origin) nor its API (`/api/v2`: 200 with none) lets a page read its answer, so a Dryad key in the
     credentials file could not be used from Fieldwork. Open: ask Dryad to allow pages, or reach it another way.
     **NCBI's E-utilities
     in the credentials file** (the practitioner, 2026-12-07: *"Can we include NCBI e-utils to credentials and manual?"*):
     an NCBI API key the credentials file holds, sent with Find literature's PubMed Central requests, which NCBI allows 3
     a second without one and 10 with; its **Check**, and the Credentials manual page saying how to make one in an NCBI
     account. The key goes in the request's address, as E-utilities asks, so the search Find literature keeps records the
     address without it. *Built 2026-12-07 (Find literature 0.6.0).* **PubMed as a source of Find literature** (the practitioner, 2026-12-07: *"Yes in 0.220 for
     PubMed"*): PubMed's citations and abstracts, through the same E-utilities with `db=pubmed` and the same key, beside
     PubMed Central's full text; most of PubMed has no copy in PubMed Central, so a review searching PubMed Central alone
     misses every study without a free full text ([245](docs/experiments/245-a-review-that-pools-hiv-drug-resistance.md)).
     *Built 2026-12-07 (Find literature 0.6.0).* **A
     review that pools HIV drug resistance** ([245](docs/experiments/245-a-review-that-pools-hiv-drug-resistance.md), asked
     2026-12-07, an HIV program scientist's four questions): the pooling step needs its admission review before any code
     (*review written 2026-12-08, in 245. The practitioner, 2026-12-08: "Pooling start with logit then binomial-normal". The logit model built 2026-12-08 as Pool estimates across studies 0.1.0; lab check 62 agrees with statsmodels and scipy on ten made-up cases, 386 of 386 figures (validation-lab PR #9, merged; parity recorded, lab pinned at abbf7db). Agreement is not correctness: Gemini's review of #9 found the unfloored Hartung-Knapp gave identical studies an interval of no width, which statsmodels shares; the scale is now floored at 1 (the practitioner: "Floor the scale at 1"). Coverage is not established; still to do: the binomial-normal model, against a reference implementation by other authors; flagging left-out and repeated studies on the Data quality tab, which the review promised*);
     the widget gaps it found, not yet scheduled: an interval for a proportion in Rate with a denominator; a second
     reviewer and their agreement in Appraise works; the PRISMA flow diagram in Appraisal summaries (*built 2026-12-10, 0.225: Appraisal summaries gives the flow, Chart draws it*); a forest plot and the
     line at a value on an interval chart in Chart; reading a database's export in Find literature; a span matched to the
     periods it overlaps in Relate; an interval carried through Derive a value; studies and interval width on Map; an
     extraction form and a risk-of-bias step; a systematic-review format. **Small items** (the practitioner, 2026-12-07: *"Let's add small
     items to 0.220"*), each with a test that fails first: Bunia's map carries two legends that do not match, swatches
     under its panels and a key of pale dots (Map, [244](docs/experiments/244-a-gallery-of-a-projects-figures.md); *done
     2026-12-07, Map 0.55.2: the panels' key alone*); an arc
     diagram draws no arrow on a directed network, and two of its names can touch (Network; *done 2026-12-07, Network
     0.2.1: an arrow on each target, names turned downward 4 px apart*); the co-authors network's
     still picture is 5.0 MB as nodes and links (Network; *done 2026-12-07, Network 0.2.1: every link in one path, 1.4 MB
     at its size*); an interval for a proportion in Rate with a denominator
     (*done 2026-12-07, Rate 0.7.0: exact below 300, Wilson from 300, from the kernel*), and
     the line at a value on an estimate with its interval in Chart (*done 2026-12-07, Chart 0.30.0*), both from 245; and the small open items the sweep of
     the unscheduled backlog finds, once the practitioner has seen them. **The gallery fills Chart's gaps** (the practitioner,
     2026-12-07: *"But that is the purpose of this gallery exercise, to fill Chart output gaps"*): the 112 gaps in
     [the inventory](docs/audits/chart-gallery-inventory.md) are closed family by family, each a Chart release with its
     History, each example closed gaining its workflow in example-charts; and the gallery's maps, which Map draws, gain
     their workflows. **Prioritized by public-health value on existing evidence** (the practitioner, 2026-12-07: *"For those in Vega Lite
     not in Fieldwork we can prioritize which gaps to add, those that have clearly public health value based on existing
     evidence"*): each gap's evidence, open and cited, or none found, recorded in the inventory; the order below, agreed
     earlier the same day by surveillance use, stands until that evidence reorders it: labels, annotation and
     layering; area; error bars and box plots; histograms and density; advanced calculations; small multiples; bar,
     scatter and line variants; circular. Interactive examples are not counted as gaps; whether any matter is open.
     **0.219, spatial statistics:** neighbours by queen contiguity, the nearest for islands; global Moran's I and local
     clusters over Rio (item 2 below). **0.222** (moved from 0.220 by the practitioner, 2026-12-07: *"We can move dengue model to next batch also"*; from 0.221 when it was released as it stands, 2026-12-08): experiment 238, the ecological niche model for urban dengue, written before
     anything is built (item 8 below). **0.222 (moved from 0.220 by the practitioner, 2026-12-07: *"We can move 238 to next batch"*; from 0.221, 2026-12-08): Street network against friction surface for immunization microplanning** (the
     practitioner, 2026-12-06: *"Also potentially we can compare street networks and friction surface in immunization
     microplanning?"*, then *"Perhaps 0.219 and yes as an experiment"*): the same settlements and facilities timed both
     ways, Reachable junctions along the streets and Travel time over ground over the Malaria Atlas Project's walking
     surface, and where the two disagree. Called experiment 238 in error when 0.219 opened: 238 is the ecological niche
     model above, and this takes the next free number when it is written. Written as an experiment before anything is built; the network source's
     licence, the surface's and the walking speed stated first; no download without asking. Experiment 231 set the two
     against each other as alternatives and measured neither. **MeSH beside free text in the literature search** (the
     practitioner, 2026-12-06: *"For literature workflow is it better to construct search terms using MeSH?"*, then
     *"Batch MeSH with 0.219"*), **0.219**: a concept's MeSH descriptor beside its free-text terms, searched by Europe PMC and
     PubMed Central, free text alone for OpenAlex and Crossref; each source's exact query shown before sending, as now.
     The descriptor chosen from Map terms to vocabulary's Wikidata lookup, where Wikidata records one (how often it does
     is unchecked). Indexing lags and preprints carry no headings, so free text stays. Recorded with
     [232](docs/experiments/232-terms-looked-up-and-appraised.md). **Transmission chains in Hagelloch** (the practitioner,
     2026-12-06: *"Hagelloch also has transmission chains"*, then *"Add it in next batch"*): Hagelloch's built-in chains
     workflow (`src/hagelloch-example.ts`, 2026-11-09) predates the widget (2026-11-14, built for MERS) and draws its
     chains without it. A Transmission chains step on its cases, every existing step kept as lab check 43 holds it;
     its `offspring` checked against the secondary cases Hagelloch counts by hand, and its chains and generations stated.
     *Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): The binomial-normal model and the Data quality flag shipped in 0.222 (Pool estimates 0.2.0, check 65).*
  8. **0.222 (moved from 0.220 and 0.221 when each was released as it stands, 2026-12-07 and 2026-12-08), disease models** (*"let's explore our options, go back to experiment"*): experiment 220 reopened with 236
     (item 1 below).
  9. **0.222 (moved from 0.221, 2026-12-08):** Nigeria's microplanning (item 4 below). **0.222, a malaria worked example** (the practitioner,
     2026-12-07: *"Let's line up #1 as a worked example, perhaps 0.221"*): malaria prevalence surveys
     ([Snow and others 2017](https://doi.org/10.7910/DVN/Z29FR0)) with the Anopheles inventory
     ([Kyalo and others 2017](https://doi.org/10.7910/DVN/NQ6CUN)), both CC BY 4.0 by their Dataverse terms, in one
     country, Kenya or Uganda, not yet chosen. What it would exercise: Rate on examined and positive, the survey and
     mosquito points on a map, elevation sampled at each survey, and prevalence before and after bed nets were scaled up.
     **Before anything is built:** read the data dictionary and readme, and handle surveys that differ in method and age
     group. Ranked first of five malaria candidates on 2026-12-07. None of the five has five years of weekly routine
     counts, so none carries IDSR's malaria threshold. **0.222:** London ozone's regression, Snow's deaths per house,
     trend and sample size; epi-kernel-1, Farrington and regression on one fit in `glm.rs`
     ([the kernel coverage audit](docs/audits/kernel-coverage-audit.md)), beside the regression work. **The table widgets audit**
     ([table-widgets-audit-2026-12-08](docs/audits/table-widgets-audit-2026-12-08.md), at `03bcaf80`; the practitioner,
     2026-12-08: *"The table related widgets audit goes to next batch."*): its findings validated against the code first,
     as the Apply ruleset audit's were, then fixed, each with a test that fails first. **Where 0.222 stands, 2026-12-09:**
     the carryover built (spatial statistics, MeSH, Hagelloch's chains, five gallery examples with our own data, the
     binomial-normal model checked against metafor); the table widgets audit validated, table-1 to table-13, and its fixes
     made; London ozone done as a worked example (Regression's per, date spline, groups of equal size, 64 columns);
     the Brazil dengue example's seventh workflow replays, after two defects it found were fixed. **Open, waiting on the
     practitioner:** the trend step has no design yet (Snow's deaths per house: done 2026-12-15, overall and by the nearest
     pump on foot, lab check 73; sample size: done in 0.232);
     epi-kernel-1 deferred (it removes no wrong result and risks parity with R); 236's record format and mockup to review;
     238 asks to download Kraemer's Dryad files (CC0, 7.0 MB) and what to build.
  10. **0.223, proposed 2026-12-08, not yet ordered by the practitioner: a genomic epidemiology worked example with
     existing widgets** ([the research note](docs/research/genomic_epidemiology_worked_example.md); the practitioner,
     2026-12-08: *"Are there open data sets to create genomic epidemiology worked examples?"*, *"Are there genomic epi
     for HIV drug resistance"*, then *"That's for our TODO and batching."*). The note's Phase A: no sequence reader, only
     tables already scored upstream. **The practitioner's choice first**, among the note's four: HIV drug resistance
     (Stanford HIVdb, or the Dryad archive it names), beside [245](docs/experiments/245-a-review-that-pools-hiv-drug-resistance.md)
     and Pool estimates across studies; NCBI Pathogen Detection, one foodborne SNP cluster; TyphiNET or EuSCAPE resistance
     by country; West African Ebola genomes (`ebov/space-time`). Then the chosen files read at their source (columns,
     missing values, rows, licence file) and an admission review, as an experiment, before anything is built; no download
     without asking. The note's licences, sizes and DOIs are not yet checked at their sources. Phase B, the sequence
     readers, distances and trees, stays with [215](docs/experiments/215-domain-packs-of-widgets-and-examples.md)'s domain
     packs and is not in this batch.
  - **The lab, by pull request, alongside:** the distance, area and scan checks moved to pyproj's Geod (beside 0.214 or
    0.215); the eight fixes of [the hardening audit](docs/audits/lab-checks-hardening.md); a check for Farrington, with
    the practitioner's decision on the surveillance dispersion quirk.
  - **Field evaluation** ([experiment 242](docs/experiments/242-field-evaluation-measures.md); the practitioner,
    2026-12-03): a standard check as a worked example, run with an identity open; the footer's Evaluate collects its
    measures, shows them, and saves them signed (*"Signed file"*); Supabase later, on the foundation experiment 233's
    missions reuse, which require the check first. Built after 0.213's baseline, whose timing it shares; four choices
    first.
  - **Unscheduled:** reading from a FHIR server; the sibling repositories' move under fieldwork-app.
- **Marking a paper's text for notes** (experiment 240; the practitioner, 2026-12-02: *"Yes to annotation
  experiment"*). Appraise works reads an open-access paper's full text from Europe PMC and keeps a marked passage as a
  quoted note with its source; the person writes the précis or paraphrase. **Steps 1 to 3 tried 2026-12-02** (Appraise
  works 0.2.0); step 4, kept passages reaching the Notes and References, **in 0.214** (moved 2026-12-03); tables and
  figures **in 0.216**; and the practitioner's own try.
- **0.212, also** (the practitioner, 2026-12-01: *"We do not have a cancer worked example yet"*, then *"0.212"*): a worked
  example of a cancer, Breslow and Day's Los Angeles endometrial cancer study as the R package `Epi` (GPL-2) carries it.
  `bdendo11`, its 1:1 matched subset of 126 rows, is the matched-pairs example Two-by-two 0.9.0 has none of: oestrogen
  use against endometrial cancer, with gall bladder disease, hypertension and obesity, and age groups for strata. To
  settle first: the data's terms beyond the package's GPL-2 (share-alike, kept apart from other licences); `est`, `dur`
  and `cest`, which the package does not describe, from Breslow and Day's monograph (IARC Scientific Publications 32,
  1980, free from IARC); the original study, Mack and others 1976, cited as closed. `bdendo`, the 1:4 data, waited for
  conditional logistic regression; it joined the example on 2026-12-25 (item 28). Written as an experiment first; two downloads to ask for, the package and the book.
  11. **A table from another by a SQL query, asked 2026-12-09, not yet ordered** ([248](docs/experiments/248-a-table-from-another-by-a-sql-query.md);
     the practitioner: *"Is it possible to actually produce a table from another by SQL query?"*, then *"Yes as an
     experiment"*, then that it is one of *"multiple options to produce tables for analysis"*). Six questions for the
     practitioner before an admission review; nothing built.
  12. **0.223, opened 2026-12-09 from main after PR #39 merged, in the practitioner's order** (*"Population pyramids
     first. Then SQL, exp 248. Then drug resistance focusing on HIV and TB, also for genomic epi worked example, then
     relate dialog."*):
     1. **Comparative population pyramids** in the charts example: Kenya 1999 and 2019, Rwanda 1991 and 2022, by age and
        sex, into census-tables with provenance; Chart draws one pyramid per value of a further column, on a percent
        scale; the gallery workflow that draws the four.
     2. **[248](docs/experiments/248-a-table-from-another-by-a-sql-query.md)**, a table from another by a SQL query.
        Answered 2026-12-09: everyone, SQLite, a computed column's unit asked, each step's SQL shown first. Built for
        Select rows and Total within groups; for Relate a column and Append rows 2026-12-10 (0.20.0, 0.9.0); the SQL
        step, Query tables with SQL 0.1.0, built 2026-12-10 after its admission review, its name accepted 2026-12-11 (*"Query tables with SQL is OK"*), with
        the visual builder in its dialog. Left: the DuckDB lab check and a worked example that uses it. **The example
        (the practitioner, 2026-12-11):** *"For SQL, we can just add a workflow to an existing worked example."* **Done
        2026-12-11** in 0.226: the sea-level example's sixth workflow, two SQL steps, one reading two tables (pinned at
        1ddd9f9). The example's PSMSL rows taken out, PSMSL stating no licence. **The DuckDB lab check done 2026-12-11:** check 67 (validation-lab PR #16), 32 of 32 figures agree; the four dialect queries differ as expected.
     3. **Drug resistance, HIV and TB**, from Gemini's research note
        (docs/research/drug-resistance-mutations-resources-2026-12-09.md), and the genomic epidemiology worked example
        (item 10) on the same ground: HIV and TB chosen by the practitioner. **Sources checked 2026-12-09**
        (docs/research/drug-resistance-sources-checked-2026-12-09.md): none gives a mutation, a place below the country
        and a denominator together. **[249](docs/experiments/249-hiv-and-tb-drug-resistance-by-place.md)** proposes
        South Africa: HIV pretreatment resistance by province (Steegen 2016, Table 1) and Western Cape rifampicin
        resistance by clinic (McIntosh 2018, Dryad, CC0, downloaded 2026-12-09 on the practitioner's yes). **Answered
        2026-12-09:** two examples; the paper's S3 Text downloaded (resistance by line probe assay or culture DST);
        subdistricts where there are any (geoBoundaries' local municipalities, to be checked); no pooling across
        provinces; small provinces drawn with their intervals.
     - **Map 0.57.0, from the practitioner on the Brazil example, 2026-12-09:** colours for a value (YlGnBu, YlOrRd,
       viridis) chosen in Configure… for a polygon layer. Built.
     4. **Relate's dialog** lists a column a step before it makes (Brazil's `pop`) before the workflow has run. **Built
        2026-12-09** (Relate 0.18.2): a wide file's columns read from its settings through the steps between.
     5. **[250](docs/experiments/250-contour-lines-from-a-dem.md), contour lines from a DEM**, added 2026-12-09 (the
        practitioner: *"As an experiment and batch in TODO for this batch"*). A step, raster in, lines out, each line
        with its height; Map draws them on the figure and the interactive map; a lab check against GDAL's
        `gdal_contour`. maplibre-contour's tiles and MapLibre-only drawing do not fit; its method is used. **Answered
        2026-12-09:** a step that reads satellite files into a raster first, for DEM tiles in general; whichever gives
        the smaller, smoother line, measured; height labels now; the count measured over first-level units of
        different sizes. **Built 2026-12-09:** Raster input 0.18.0 reads satellite files (NASADEM added as a second DEM), Contour
        lines 0.1.0, Map 0.58.0 draws them with labels; smoothed then simplified at 45 m chosen by measurement over
        five Brazilian states; lab check 66 agrees with scikit-image at the 34 of 37 levels held, after Gemini's review (GDAL not
        installed: the practitioner to decide). The Brazil example draws Rio de Janeiro state's contours (pinned at
        12ce495); tests/contour-lines.browser.mjs on Chromium. In PR #40. Other contours (isotherms, travel time,
        density) wait for a use case (the practitioner, 2026-12-09).
     - **Brazil, 2026-12-09:** dengue per person against its neighbours added to the seventh workflow (the practitioner,
       on Gemini's suggestion), Spatial autocorrelation's rate mode in a worked example for the first time: Moran's I
       0.376, p ≤ 0.001. Its map's key overlaps its caption, and "not distinguishable from chance" is drawn in a strong
       blue: the overlap to fix with a failing test; the colours wait on the practitioner. Both changed since (Spatial
       autocorrelation 0.2.0, Map 0.57.1, in CHANGELOG). **Colours confirmed by the practitioner, 2026-12-09** (*"Yes to
       cluster colors I have seen it"*).
     - **Closed:** Brazil's satellite workflow, refused live with HTTP 429 on 2026-12-09; the practitioner ran it by hand
       without the refusal (*"no problem with running it manually"*).
     - **Experiment 238:** the practitioner said yes to downloading Kraemer's Dryad files (CC0, 7.0 MB), 2026-12-09,
       downloaded the same day; then both models as options (*"can it be both as options?"*): presence against
       background in Regression, and the thermal limits as a rule over ground temperature, side by side. The admission
       review next.
     - **Manila's contours and the sea-level example completed** (the practitioner, 2026-12-09: *"Contour lines - Manila
       - and we might as well complete the sea level rise example."*): the contour of the 2100 projection over DeltaDTM;
       then [the three elevation items](#elevation-in-the-sea-level-rise-example-asked-2026-11-18-all-three), the DEM
       shown, hillshade and slope, ground below the projection as cells; and the example's rasters given their
       provenance (the exercised-features audit: *"sea level's 3 carry an empty provenance {}"*).
     - **GDAL installed for lab check 66** (the practitioner, 2026-12-09: *"Install GDAL."*): `gdal_contour` beside
       scikit-image.
       *Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): GDAL is installed but check 66 does not use gdal_contour yet; set aside for later on 2026-12-10.*
     - **Experiment 236:** the mockup read by the practitioner 2026-12-09 (*"Mockup looks good"*); a derived or computed
       value shows its working as an equation in the parameter set; standards for model parameters researched
       (docs/research/model-parameter-standards-2026-12-09.md), five files downloaded on their yes and not yet read.
       Decided 2026-12-10: the record gains an interval, a sample size and a distribution, optional, under `states`.
     - **0.224, opened 2026-12-09 from main after PR #40 merged** ([PR #41](https://github.com/fieldwork-app/fieldwork/pull/41)):
       several rasters in Sample a raster and Contour lines, contour levels from a table, Quick look in pages, and
       Tabular data's empty key cells counted as rows (the practitioner's Planner export; Task number as its primary
       key). The review of PR #41: six findings fixed, each with a test that failed first. The rest of item 12 moves on
       with it: Manila and the sea-level example (hospitals from PhilFacilities' copy of the DOH registry and from
       OpenStreetMap, downloaded 2026-12-09, kept as two files by licence), 251 (*2026-12-10: nobody recalls what this was; the number went to the story map*), 248's rest, 249, 238, the genomic
       example, and GDAL in check 66. Merged 2026-12-10.
     - **0.225, opened 2026-12-10 from main after PR #41 merged:** the nightly WebKit check fetches every catalogue
       example at its pin (the practitioner: *"Yes to verify workflow change"*); the PRISMA 2020 flow diagram, 245's gap,
       in Appraisal summaries and Chart, with the flow so far in Appraise works' dialog (the practitioner, 2026-12-10:
       *"Yes in this batch"*); 236's record gains an interval, a sample size and a distribution (the practitioner,
       2026-12-10: *"yes to additional interval, sample size and distribution"*), shape proposed, not yet written in. The sea-level example completed:
       five workflows at PSMSL's gauge positions, the shift at 29.35 mm, Manila and Surigao, twenty notes (pinned at
       f9d3f77); lab check 42 re-run after Gemini's review (validation-lab PR #14). **[251](docs/experiments/251-a-story-map.md),
       the story map**, before 236 (the practitioner, 2026-12-10: *"Let's work on something low hanging before #1"*): Draft
       as → Story map, the narrative beside a live map, steps marked as story map items, the two Ebola journeys into
       Uganda played leg by leg; a date strip when sections carry dates. A Timeline after TimelineJS stays a later kind.
       *Built 2026-12-10* (Chromium); the example pinned at cf4df78, its seven notes awaiting the practitioner's review;
       Measure distance 0.12.0 carries each point's attributes on its lines.
       **Moran's I against chance** (the practitioner, 2026-12-10, of an ArcGIS report: *"We should add this type of
       diagram for Moran's I in the Brazil dengue example"*; asked, a bell curve with the shuffles named, beside its map):
       built under every map of a tested layer (Spatial autocorrelation 0.3.0, Map 0.59.0); Brazil's dengue at z 5.58.
       **Order from here** (the practitioner, 2026-12-10: *"Let's put 238 and GDAL for later. Let's do 6, 1, 2 and 4"*): the
       sea-level elevation items (the DEM shown, hillshade and slope, the rasters' provenance; the ground below the
       level as cells done in Clip raster 1.4.0), then 248's rest, then 249, then the genomic example. 238 and GDAL in
       check 66 later. 236's record not placed in this order: after these unless the practitioner says otherwise.
       **Hillshade in Map, slope later** (asked 2026-12-10, *"Hillshade in Map, slope later"*): Map's **Relief** draws one
       raster's heights as hillshade, under its colours or alone, by GDAL's gdaldem (Map 0.60.0); the sea-level example's
       fifth workflow maps each city's ground with it, and its six rasters carry their sources from the README. Slope
       waits until a question needs it as a number.

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): The shape is written into experiment 236 (bc260e1d); only the code is missing.*
- **0.226, opened 2026-12-11** ([PR #43](https://github.com/fieldwork-app/fieldwork/pull/43)): Query tables with SQL in
  the sea-level example and checked against DuckDB (lab check 67); Moran's I by ArcGIS's convention (Spatial
  autocorrelation 0.4.0); step, not node, for a placed widget; sixteen early release files reworded; the TODO checked
  item by item ([sweep](docs/audits/todo-sweep-2026-12-11.md)); Gemini's [audit of audits](docs/audits/audit_of_audits-2026-12-11.md).
- **0.227 and 0.228, batched 2026-12-11** (the practitioner: *"let's batch the items from TODO cleanup, leveraging also
  the audit of audit results as relevant so we can address issues that appear in both at once. Prioritize foundational
  items, kernel work left overs, efficiency and effectiveness gains, WCAG compliance."*). "Both" marks an item in the
  sweep and the audit of audits alike.
  - **0.227, foundations and the kernel's leftovers.**
    1. **Parity records whether the computation changed, and a release's change has a defined kind** (both): parity
       is keyed to the version alone, so 51 of 67 entries read as behind whether or not the computation moved; the
       release files use 15 change kinds with no definition. One declared field answers both, and the lab re-runs wait
       on it. *Built 2026-12-11:* a check records the digest of the files its fixture's implementation names
       (scripts/computation-digest.mjs) and stands while they are unchanged; widgets/release-change-kinds.json defines six
       kinds, enforced on releases not yet on main. Left: each lab check re-run records its digest.
    2. **Correctness, each with a test seen failing first:** Apply ruleset's direct path writes an empty receipt
       (`src/run-ruleset.ts:114`); Snap to network labels moved points `input-points` (or its retirement finished);
       Total within groups' missing-value note never reaches its receipt; Regression reports a separated term as an
       odds ratio. *Built 2026-12-11,* each test failing first: the direct path's receipt states its rules as N3
       comments; snapped points are `network-snapped` (the retirement's step 3 is still open); the note is attached after
       the receipt, and a note on a receipt with no facts no longer starts it with "undefined" (One row per value had
       the same flaw); a category with no cases, no controls or no events gives `fw:estimateUnavailable`. Not detected:
       separation by a combination of terms.
    3. **Ledger hygiene:** the audit queue's five retired widgets move to audited by their retirement audits and the
       check refuses a retired entry; live-check reads its examples from the catalogue; `audit:metres` (earth-9)
       fixed or retired (both). *Built 2026-12-11* ([record](docs/audits/audit-queue-retired-entries-2026-12-11.md)): five entries
       moved to audited, ceiling 7 to 2, and the check refuses a retired widget left pending; live-check places every
       catalogue example by verify's loop; `audit:metres` measures Point grid and runs (earth-9 fixed). Each test failed
       first.
    4. **Kernel, each timed before and after:** gis-kernel-5, area overlap in Rust (6.9 s over 233 countries);
       epi-kernel-1, unusual counts' IRLS shares `glm.rs`; earth-8, buffers of lines and areas on the geodesic; bilinear
       sampling, convex hull and donut displacement (all both). Then the kernel-coverage audit re-run.
       **Built 2026-12-11:** all four, and the audit re-run (gis-kernel-7, nearest neighbour, and gis-kernel-8 found).
       Bilinear sampling was ported, measured slower below about 2,000 points, and left out.
       **gis-kernel-7 and gis-kernel-8 built 2026-12-11:** nearest neighbour bounded in the kernel; union and intersection
       in the kernel (i_overlay 9.3.0). The widening is still JSTS.
       **Also 2026-12-11:** Reachable corridor and Travel time band retired into Network isochrone, on the
       practitioner's word ([audit](docs/audits/reachable-corridor-retired.md)). **gis-kernel-7 built 2026-12-11**:
       the nearest candidate and deduplication's pairs, bounded, in the kernel; check 42's nearest site moved to the
       geodesic ([lab PR #17](https://github.com/digital-twin-ph/validation-lab/pull/17)), gis-kernel-6's last lab follow-up.
  - **0.228, efficiency, effectiveness and WCAG.**
    5. **Example load time split** among network, parse, kernel, runs and drawing; the DRC example's double hash
       (0.7 s) first; the remaining caps pushed to the brink and the limits ledger re-scanned (both). The drawn-line
       (200) and facility-record (20,000) caps are the practitioner's to decide when reached.
       **The double hash done 2026-12-12:** a save wrote a step's data out as text twice, once for its size and once for
       its key; now once, 890 ms to 531 ms on the 110.2 MB network
       ([the gains audit](docs/audits/efficiency-and-effectiveness-gains.md)). Left: the load-time split, the caps, the
       ledger re-scan.
       **The load-time split done 2026-12-12** (`scripts/split-example-time.mjs`, Chromium; [the
       split](docs/audits/efficiency-and-effectiveness-gains.md#worked-examples-where-the-time-goes-0228-item-5-2026-12-12)):
       the DRC open was the published document writing the network a second time, the storage line measuring it again,
       and the workflow checks. The first two fixed, 9.7 s to 7.7 s; Run on a table not yet fetched no longer says "Run
       failed". Left: the checks on import (2.3 s on DRC).
       **The caps pushed and the ledger re-scanned 2026-12-12** ([the limits
       audit](docs/audits/limits-outside-the-ledger.md)): the buffer's 50 km protects nothing measured (8,000 km in 22 ms);
       a Map ran 384 polygon layers; each numbered port held its number twice (fixed, and the second ground sheet listed);
       nine limits written inline found, the workflow's 50 steps among them; earth-10 found. Each number is the
       practitioner's to set.
       **Decided and done 2026-12-12** (the practitioner, on the recommendations: *"Agree with 1, 2, 3, 4. Yes to 5
       profile it. Agree with 6, 7."*): earth-10 fixed, a long shape buffered in pieces of 200 km (Cape Town to Cairo
       −5.3% to within 0.01%) and the buffer's ceiling lifted with it; the workflow's 50 steps and 100 connections and a
       point record's 50 attributes lifted; facility records read whole; drawn lines to their measured 10,000; the
       reasoner's 45 s timeout removed, with Stop the reasoner on the run's panel. The polygon-layer profile found each
       layer measured on every area of every layer: 5,440 to 619 ms at 192 layers, and a small layer is now named.
       Left for the practitioner: `MAX_POLYGON_LAYERS` (6). Each change's test failed first; gate not yet run.
    6. **Polygon layer reads an OpenStreetMap extract in slices; Relate's And also bring takes wide columns of
       numbers** (table-4, both).
       **Done 2026-12-12.** The extract is read a block at a time where it sits and hashed in slices: Greater London's
       130 MB at peak 218 to 231 MB against 457 to 461, 6% slower, the same 136 areas
       ([the gains audit](docs/audits/efficiency-and-effectiveness-gains.md)). And also bring offers a wide file's other
       columns, and the run brings each as a number in the table's unit; its SQL matches. Each test failed first.
    6a. **The canvas reads left to right, input to processing to output** (the practitioner, 2026-12-12: *"The canvas
       reading should generally go left to right from input to process then outputs"*). **Done the same day:** Tidy, and
       the layout of a piled workflow on opening, put each output in the last column of its group of steps; tidied, the
       worked examples' 248 outputs left of a processing step went 54 to 0, and crossings rose 360 to 473
       ([canvas hygiene](docs/audits/canvas-hygiene.md)). Authored layouts are untouched: 55 of 137 workflows have a
       connection running right to left. **Crossing reduction done the same day** (*"Yes to crossing reduction"*), in
       `src/layout.ts` with no library: barycentre sweeps and neighbour swaps, 473 crossings to 249; 2.9 s to tidy 200
       steps.
    6b. **Canvas hygiene** (the practitioner, the same day: *"begin to practice canvas hygiene. Ask - when is a canvas
       cognitively overwhelming?"*): the research and a first measurement in [the audit](docs/audits/canvas-hygiene.md).
       The evidence gives no number of steps past which a canvas overwhelms, only that crossings, connections per step
       and path straightness matter. **Proposed:** the audit's checks computed for every worked example and reported,
       never refusing; the practitioner's observation of one canvas as the evidence the studies cannot give.
    7. **WCAG:** the automated scan over every dialog and widget added in 0.214 to 0.226, and on WebKit in CI (both);
       reflow at 320 px and 200% zoom, and focus order in dialogs, by test; the palette and Inspector at narrow widths;
       fine print and unrounded cells in figures. VoiceOver and the conformance report stay with a person. The
       Section 508 audit re-run at the end.
       **Done 2026-12-12** (Chromium): reflow at 320 px and 200% zoom, the palette and Inspector at 320 px, and focus in
       four dialogs, by test (tests/reflow-and-focus.browser.mjs); it found the footer clipped at 320 px, hiding Lab
       evaluation, which now wraps. Fine print: a draft's figures were drawn wider than its column and shrunk, map text
       read at 10.2 px and a tall chart's at 7.9 px; drawn at the column's width now, every text 14 px or more on screen
       (tests/write-up-figures-are-not-fine-print.browser.mjs). Printed, a tall chart is still held to one page. Two map
       labels still run off the figure's right edge (the audit's clipped labels). **Unrounded cells are not changed:**
       a value keeps its digits unless decimal places are chosen in the Table's Presentation (PR 10's review,
       2026-11-27), so 1.031415926535898 still prints where none were chosen, and a p of 0 prints as 0. **For the
       practitioner:** whether a draft should round where nothing was chosen, and how a p below the arithmetic's reach
       is written (MMWR writes p<0.001).
       The scan of the widgets added in 0.214 to 0.226 (tests/a11y-scan-recent-widgets.browser.mjs), each run in the
       example that uses it, found three violations, fixed: a wide table in Shape a table as a network's dialog not
       reached by keyboard, Network's picture as unnamed images (Network 0.2.2), and the data-quality dialog's problems at
       3.8:1. **Not done as written:** it runs on Chromium only, as the examples' Inspector scans have since 2026-11-16
       (WebKit's CI run reached its time limit); WebKit still scans every view. The sea-level example's run stops at the
       tide-gauge files the learner chooses, so its two widgets were scanned before those are chosen. Section 508 audit
       re-run: docs/audits/section-508-audit.md, 2026-12-12.
    8. **Cleanup from the audit of audits and the TODO sweep** (the practitioner, 2026-12-12: *"We also have to do a few
       items from the audit of audits and TODO cleanup for each batch so we get them done."*), from now on in every
       batch. For 0.228: the two standing blockers re-derived (`filter-values-from-a-connected-port`,
       `ruleset-pin-has-no-digest`, last revisited 2026-10-29); the stale wording the sweep found in TODO lines 823–2095
       corrected, each with a dated note ([the sweep](docs/audits/todo-sweep-2026-12-11.md)); Snap to network's
       retirement step 3.
       **Snap to network's step 3 done 2026-12-12:** the point stays where the site is (0.4.0) and Reachable junctions
       takes the site from it; lab check 19 follows ([lab PR #18](https://github.com/digital-twin-ph/validation-lab/pull/18),
       the pin after it merges). Step 4, the retirement flag, is unblocked and the practitioner's. **Found on the way:**
       `npm run usage:widgets`, the D10 instrument, crashed on a module removed with Old Naledi (fixed); it still lists
       retired widgets among the 29 never used, and four of its sources no longer load.
    9. **Raster input reads tiles, chosen on a map** (the practitioner, 2026-12-12, on DeltaDTM's 2,594 files for Asia:
       *"Hard to choose which to use without a preview"*; then *"Yes add that to raster for this batch"*). **Done
       2026-12-12** (Raster input 0.19.0, Chromium): several files or a folder; each placed by its header; those reaching
       the study area chosen; the files around drawn from their smallest overview; the chosen laid side by side at their
       own cells, each file's digest kept. Not built: tiles streamed past 166.4 million cells, read again from the files
       on another computer, or joined where cells differ in size. Lab check 68, the join against rasterio's merge, agrees
       in five made-up cases, 254 cells after Gemini's review ([lab PR #19](https://github.com/digital-twin-ph/validation-lab/pull/19),
       rebuilt on Gemini's review of PR #45 in [#21](https://github.com/digital-twin-ph/validation-lab/pull/21)); both merged
       2026-12-13, the parity entry written and the lab pinned at 47e8bae. **Then** (the practitioner: *"For preview the tiles should carry the
       filename label for mapping name to tile if there are multiple tiles. If the preview needs to be a side panel we
       can make the config dialog full screen instead."*): each file's box carries its name, or the part not every name
       shares, or its place in the list; the dialog takes the whole window for tiles.
    10. **Worked examples' steps named for their role** (the practitioner, 2026-12-12: *"The widget labels for worked
       examples should somehow indicate what the type of inputs are or what the widget role is so if the user decides
       to revise the inputs the workflow will likely be correct."*). Sea level done in this batch: 59 steps named in its
       manual (rasters, readings, tables, row selections, relates). Counted the same day across the examples' project
       files, steps on a default label: Brazil dengue 39, Sierra Leone 20, rulesets 16, Nigeria 13, NYC ozone 12, a few
       others under 7. Measure distance has no label field in its Inspector, so its steps cannot be named yet. The other
       examples are not yet done. Then (the practitioner: *"The reason why we have worked examples is to show users how to make their lives
       easier through widget configuration. If we do not teach them to use the widget features that makes the
       workflows more understandable and supposedly reproducible when shared, then we will not be realizing the full
       potential of workflow based problem solving in epidemiology and GIS."*).
    11. **Apply ruleset: what the rules do, and As SQL** (the practitioner, 2026-12-12: *"If the input is a table should
       it show the SQL too?"*, then yes in 0.228; *"Rulesets should allow for descriptions (text field) of what it does
       to amplify understanding of what the ruleset widget does, ruleset widgets being one of the most flexible in terms
       of what they can do."*; *"In fact, the SQL expression of the ruleset is one way to validate it's internal
       processing of the table that comes into its input port, in addition to the N3 receipts, so 2 ways that need to
       agree."*; *"Both the SQL statement and N3 evidence themselves imply semantic intent, translating what the user
       intends as output, and should get that output (a measure of correctness)."*). **Done 2026-12-12** (Apply ruleset
       0.23.0, Chromium): a description in the rules dialog, shown in the Inspector; As SQL where the records are a
       table, held to the step's own rows by tests/apply-ruleset-sql.test.mjs. Agreement of the two says they match, not
       that either gives what was intended; the intended output, stated before the run, is the measure the practitioner
       names, and is not yet checked anywhere. **Recorded the same day, not yet ordered** (the practitioner: *"Table
       and table data manipulations in fact should demonstrate the expressiveness of the SQLite version of SQL
       commands including the renaming/aliases of column names, recasting of column types, etc."*).
    12. **Found 2026-12-12, not yet fixed: a step's name typed straight after Raster input's Apply can be lost.** In the
       sea-level replay, three of nine Raster inputs named right after Apply came back with the default name (two of
       the three geoid windows read by URL, and Surigao's ground). Not yet established why; the likely cause is the
       save drawing the Inspector again over a name typed but not yet applied. The example now names each raster
       before configuring it. A failing test first.
    13. **The sea-level example's first contact** (the practitioner, 2026-12-12: *"The sea level rise worked example
       worked seamlessly before, no stopped workflows. Something must have broken and regressed."*; *"We can fetch
       the PSMSL rows instead of distributing a copy like what we do with other worked examples. I am more clueless
       what to make of the sea level workflow widgets compared to the last time I opened it."*; *"No need to rewrite
       GitHub history."*; *"A prototype like fieldwork needs to be convincing enough to get the buy in of people who
       will use it. That first contact with the application needs to be very convincing and then repeatable."*).
       **Found:** the re-export at eafb0b7 kept PSMSL's 556 rows (stripped by hand on 2026-12-11, not written down);
       43ccba2 strips them by script. PSMSL's server sends no CORS header, so a page cannot fetch its files directly.
       In a fresh browser, 0.227 with the example at 7fe8508 also says *"6 raster windows it uses are not on this
       device yet"*: the rasters are in the repository's `data/` but not carried as windows (experiment 209). The
       0.228 names are written in the table's column names (*"msl_1994 beside each gauge"*, *"Rows where year is
       1993"*), not in what each step does for the question. Not the card: the practitioner, 2026-12-12, *"I can tell
       which widget a step is even if the default label is changed because when I click on a node in a workflow the
       palette highlight moves to its widget source."* Run in a fresh browser, 2026-12-12, both 0.227 (example at
       7fe8508) and 0.228 (43ccba2) complete only the first of six workflows: the projections wait for Fetch the
       table, and the rasters (0.227) or PSMSL's rows (0.228) are not on the device. On PSMSL: *"we should have a
       walkthrough manual that tells the user how to complete a workflow step with details."* **Built:** a stop at a
       step the example's manual sets up offers *Walk me through it*, the manual's steps for that step beside a live
       canvas, each PSMSL file linked (tests/a-stopped-step-is-walked-through.browser.mjs, failed first). Then: *"A worked example
       where the user cannot move at all in most workflows results in immediate frustration (what kind of worked example
       is this, can't even make it work?). Lets keep a copy in of PSMSL in the repo for fetching and cite."* **Built:**
       PSMSL's eight annual files kept in the example (d8bb53d, cited) and fetched; the six windows carried (6dad3c8);
       *Fetch and run* on a table waiting to be fetched; all six workflows run in a fresh browser
       (tests/sea-level-runs-on-a-new-device.browser.mjs, failed first). Then: *"It's worth keeping a copy but
       also helping the user download files because that's really the hard work in problem solving in mapping is
       knowing how to get your inputs to your workflow."*; *"when workflow stops at a node the canvas should zoom to the
       node at least 100% and center it so the user knows which widget is affected and reads the toast with it in
       view."*; *"Sea level rise is important to understand but our worked example is somewhat very technical with
       little narrative or explanatory text, expected in authored notes or story map. You can provide draft authored
       notes so we know what the whole looks like with flesh and bones, then I have something to react to and reflect
       on. In story maps, this is the reason why "story" is what described map. But in our version, there's not much
       story to show. Take EGM2008, there is a paper we can write about as authored note to describe it in plain
       language."* **Built:** a manual's `source` step (Get it yourself), 15 in the sea-level manual (fc5e0a4); the
       stopped step centred at 100% or more (tests/a-stopped-step-is-brought-into-view.browser.mjs, failed first).
       **Open:** the step names in plain words; the same fresh-browser check for every worked example; the drafted
       plain-language notes, for the practitioner to react to.
       **Done 2026-12-12:** the step names in plain words (item 15). The fresh-browser check for every worked example
       (`scripts/examples-on-a-new-device.mjs`, Chromium): each catalogue example opened in a clean browser and every
       workflow run, *Fetch and run* clicked where a table waits: 137 of 138 workflows ran; South London's *"Where does
       Snow's Map 2 fall on today's map?"* stops at Not ready, its georeferencing being the learner's exercise. **Open:**
       the practitioner's reaction to the drafted notes.
    14. **The DRC story map, complete and realistic** (the practitioner, 2026-12-12, on Explore: *"The Explore part
       became a build playback when it was not supposed to be. It shows the playback within the workflow. I mentioned
       earlier what the intent of the Explore part of the story map is and it should be done within story map as part
       of the flow of the story map, not outside of it. I gave examples of getting pictures of the ferry port,
       airport, screenshots, street network, etc. to augment that explore part of the story map, but nothing showed
       up."*; *"OK to search Wikimedia Commons."*; *"For the Story Map, we have to create a realistic story map that
       helps users create their own. We should also make the worked example story map look more complete than
       incomplete. It gives an impression of lack of polish, more so as a worked example."*). **Found:** the Explore
       notes drafted on 2026-12-12 were never put into the example. Wikimedia Commons, searched 2026-12-12 (nothing
       downloaded): Arua's airstrip (CC BY-SA 4.0, Sandra Aceng, 2020) and Entebbe's terminal (CC BY 3.0, 2009) exist;
       nothing of the Ntoroko landing or Nakasero Hospital; Kasenyi only as a naval base (CC BY-SA 2.0, MONUSCO,
       2017); boats landing at Panyimur on Lake Albert (CC BY-SA 4.0, Jim Joel, 2018). Asked to download them:
       *"Yes, download all three"*.
       **Built 2026-12-12** (example at 984cf83; [253](docs/experiments/253-a-story-maps-parts-and-chapters.md)): Explore
       is no longer a playback: each note is a stop of its own after the chapters, the map flying to the view kept for
       it (**Use this view**). The DRC story map has a title, subtitle, introduction, conclusion, how the distances were
       made, and sources and credits, and five Explore stops: the workflow on the canvas, Arua's airstrip, Entebbe's
       terminal, the Panyimur landing, and the roads' step in the Inspector. All are drafted for the author's review.
       Two of its nine workflows had steps partly on one another and were laid out with Tidy.
       **Open:** the practitioner's reading of the story as a newcomer would meet it.
    15. **Sea level: a city to a workflow, and the registry's hospitals** (the practitioner, 2026-12-12: *"We should also
       probably separate Manila and Surigao in that large workflow as two workflows. Too many widgets can be cognitive
       overload."*; *"The health facilities for Manila and Surigao should be from the national facility registry and we
       have the source to download that from already, focusing on hospitals only."*; *"Remember that fieldwork has a lot
       of good structure (bones and connective tissue) already but what we need is the meat (data, process and content)
       to make examples come alive."*; *"Polish at this point in its evolution is paramount and it is the entry point
       for value to be multiplied by its future users."*; *"I paused here to honor the developmental evaluation nature
       of this project - looking above, below, forward, backward, sideways so can situate ourselves within its
       evolving framework."*). **Found:** the fifth workflow holds 42 widgets and 24 notes, the next largest 20; split
       by city as it stands, each half keeps about 26, because the shift, the gauges' geoid and sea surface and the
       projections are shared. Workflows 1 and 3 take 194 OpenStreetMap hospitals (17) and clinics (177); only the
       fifth reads the registry file, `data/non-commercial/hospitals-doh-registry.csv`, 83 hospitals near the eight
       gauges from PhilFacilities' copy of the DOH National Health Facility Registry (downloaded 2026-12-09): 27 fall in
       Manila's box, 4 in Surigao's. Whether the file holds every registry hospital in each box is not established: it
       was cut near the gauges, not to the boxes. Find health facilities offers no Philippine register. Then, asked
       whether to download again and go ahead: *"Yes. I am wondering why we are discussing what was supposed to be
       decided a long time ago again."* (the registry had been the source since 2026-12-10). **Built** (example at
       0c0005e): `scripts/registry_hospitals.py` reads PhilFacilities' API for each box and keeps the hospitals linked to
       a registry record, 75 of 199 in Manila's, 4 of 9 in Surigao's; workflows 1 to 3 and each city's read them, with a
       *Get it yourself* step; Manila and Surigao a workflow each, 22 steps, 8 crossings, where the one had 42 and 89;
       the shift entered as the fourth workflow's number. Every step named for what it does. The notes' figures follow:
       6 of 75 below the 2100 level, 5 without the 29 mm shift, which now changes the count. **Open:** a Philippine
       register in Find health facilities, once the positions' licence and the API's browser access are known.
       **Found by the gate, 2026-12-12:** lab check 42's fixture builder still looked for Find health facilities on the
       HOT export, and threw; it now reads the registry's hospitals, telling the two Point layers apart by what each is
       wired to. Check 42 agrees on the new fixture, 6 of 75 Reach on both sides
       ([lab PR #20](https://github.com/digital-twin-ph/validation-lab/pull/20)), merged 2026-12-13; the parity entry updated
       and the lab pinned at 47e8bae.
  - **0.229, agreed 2026-12-12.**
    1. **Travel time for the DRC story's journeys** (the practitioner: *"since we don't have travel time in the workflow
       we need to compute it based on built in parameters (e.g., street networks) or assumptions (how long it takes to
       cross Lake Albert based on local knowledge)"*, then *"We can research the flight and boat. Let's put it in
       0.229"*). **Road legs, from the network:** the street engine (Graphways bf2184f) already gives each driving
       segment a speed by road class (trunk 90, primary 65, secondary 55, tertiary and unclassified 45, residential 30
       km/h, and so on) and a drive time, and Fieldwork keeps only its length; keep the class and the time, and Measure
       distance adds the times along the route it measures. **Decided 2026-12-13** (the practitioner: *"road leg uses the time of the same route the kilometres come from
       (proposed) -- yes"*): the time of the route the kilometres come from (the fastest route later, as its own
       choice). **Speeds, decided the same day** (*"Yes to editable speed as option but we put default first, max
       speed if available and indicate so if used in default."*): the default comes first, Graphways' speed for the
       road class, with a segment's `maxspeed` used where it is tagged and the result saying when it was; editing the
       speeds in Configure… is an option beside the default; the speeds used are named in the receipt. A saved network has no classes, so each is read
       again from its extract, the example's among them (re-pinned). **Flight and boat, from stated assumptions:**
       Measure distance in a straight line takes a speed or a time for the leg and where it comes from; Arua to Entebbe
       by charter and Port de Kasenyi to Ntoroko by boat researched first (open sources, recorded with the figure each
       states). **Researched 2026-12-12** (web pages, and one PDF downloaded with the practitioner's approval): *Arua to
       Entebbe*, Eagle Air's scheduled LET 410 flight is 1 h 20 min gate to gate (10:30 to 11:50,
       [FlightConnections](https://www.flightconnections.com/flights-from-rua-to-ebb)); for the L 410 NG the maker's
       leaflet gives *"Max. Cruise Speed 417 km/hr"*, a maximum and not an average, and lists air-ambulance and
       patient-isolation-unit fittings ([maker](https://www.let.cz/en/l410ng)); 344 km/h for a Cessna Caravan
       ([maker](https://cessna.txtav.com/en/turboprop/caravan)); suggested 70 to 95 min, 80 central; which aircraft the
       charter used is not known. *Port de Kasenyi to Ntoroko*, one sentence specific to the route: Congolese wooden
       cargo boats *"take 3 hours to cross lake Albert"*
       ([The Cooperator, 2022](https://thecooperator.news/a-3-2m-ntoroko-lakeport-constructed-to-boost-trade-between-uganda-and-drc/));
       refugee boats to Sebagoro *"up to ten hours"* ([UN News, 2018](https://news.un.org/en/story/2018/02/1002592)), an
       upper bound for overcrowded boats on a longer route; no source gives a boat speed for the lake. Suggested 2.5 to 5
       h on the water, 3 central; thin, and waiting and screening at either landing not included. Two quotes seen only
       as search snippets (UNHCR, the Lutheran World Federation) are not relied on. IOM's Ntoroko border-monitoring
       dashboard for October 2019 refused the download (HTTP 403) and has not been read. **The story:** each journey's time; the Explore note on what the sources cannot tell becomes what was
       assumed. Each piece with a test seen failing first.
       **Road legs, done 2026-12-13 (f4863540, 6f2cacfc):** the engine keeps each segment's drive seconds, the metres
       timed at a tagged `maxspeed` and the road class (Graphways patched, `posted_m`; the engine now builds the same
       bytes from a clean checkout, `probe/build.sh`); Measure distance's D2 gives `d2_minutes` and
       `d2_at_posted_speed` on a driving network read from an extract, only where every segment on the path is timed,
       and names the class speeds in its Result. **Left:** the DRC network re-read from its extract and the example
       re-pinned; the flight and boat legs in Measure distance in a straight line; the story's times; a lab check
       against OSMnx's `add_edge_travel_times`; an Inspector browser test; speeds edited in Configure… (a joined
       segment keeps only its first road's class, so that needs more than the engine gives now).
       **Lab check against OSMnx, 2026-12-13:** Validation Lab check 69, a made-up town of 23 probe roads read by the
       engine and by OSMnx 2.2.0, agrees on the 15 whose rules are the same and records the 8 read differently
       (`maxspeed` `50;70`, `60|80`, `RU:urban`, `40,5`, `0`; access=private, rest_area and services driven). Writing it
       found two defects, each repaired with a failing test first: no traffic signal delayed anybody (the engine's
       second pass dropped node tags), and a signal's 2 s were scaled as a length. The engine now says each segment's
       wait apart, seven numbers a segment. A stated time for the flight and boat legs is in Measure distance (a8fe502f); the
       story's figures are not. Lab PR #2 merged; the lab pinned at 613a5e8.
       **Decided 2026-12-13** (asked after check 69: keep, drop as OSMnx does, or a choice): a driving network keeps
       private-access roads, rest areas and service areas, and says so (*"Keep, and say so"*); a mine's or a
       plantation's roads can be real routes.
       **Built 2026-12-13:** speeds set by road class in Measure distance's Configure… (0.13.0), for which a driving
       network keeps a junction wherever a road's class or posted speed changes (Street network 0.19.0; 2.0% more
       junctions over London, 0.4% over Rwanda); lab check 69's fixture re-exported and still agreeing
       ([lab PR #4](https://github.com/fieldwork-app/validation-lab/pull/4), merged; the lab pinned at f7792e2); the flight and the
       boat given stated times with their sources; Uganda's network read again (432,381 junctions); the story's times
       drafted for the author's review, in its chapters, two Explore notes, conclusion, method and credits; the example
       re-pinned at ab66787, then at 514f447 (below). By car on the shortest roads: Nebbi to Arua 81.0 min, Entebbe to Kibuli 40.8, Ntoroko to
       Nakasero 322.9; the flight 80 (70 to 95), the boat 180 (150 to 300), stated. **Not established:** a bus's time,
       any wait, or that a road was open.
       **The story's works, 2026-12-13** (the practitioner: *"The sources and references says 'empty' on the Notes
       dashboard, but the story map itself has sources"*; then *"Let's add a Title and Subtitle"*): its works were named
       only in the credits paragraph, so Works cited had nothing to list. The letter (title and ten authors from
       Crossref), the Daily Monitor, IOM's DTM, FlightConnections and The Cooperator now cited on the notes that use
       them; the credits keep the data and the photos; a title and a subtitle drafted for review; re-pinned at 514f447.
       The outline names a part one format uses by that format's heading (Works cited), and an empty references part
       says what fills it (`tests/outline.test.mjs`). The two web pages' titles are read from their addresses, to check.
       Found on the way: a payload past 133,169,152 bytes was refused in a browser holding storage in memory, so the
       example would not import in a private window or a test; kept in parts now
       (`tests/a-payload-past-one-value-is-kept.browser.mjs`).
    2. **Done in 0.228 (01ecf3c1, 2026-12-12): the DRC story map's Explore notes**, five Explore stops with pictures
       in the example pinned at 984cf83; the journey times wait for item 1. (Drafted 2026-12-12 at the practitioner's request, *"you draft"*): the
       question broken into its parts, each with a screenshot of the steps that answer it; into the example once
       reviewed, after item 1 so the times are in them.
    3. **The projection contract, made general** (the practitioner, 2026-12-12, on Apply ruleset's *Published
       projection extract* in the sea-level example: *"I am wondering if this ruleset is hard coded for sea level
       rise"*; asked whether to retitle it or make it general, chose general; then *"We already revised this ruleset
       twice to make it generic and it still ends up hard coded. This could mean our abstraction of the example
       scenario workflow step to a ruleset was not complete. The citation conditon itself could have been just
       associated evidence. There could be a field, special note, that informs the user of the citation
       conditions."*). Recorded as said; to be written up before it is built. **Found 2026-12-12:** experiment 115
       showed none of the old widget's five operations is about sea level, and moved the AR6 particulars into the
       ruleset as data; but every piece of that data is still AR6's (six key columns, two family values, version
       20210809, baseline 1995–2014, three citations), and the only rules left classify a row as readable when
       `value_mm` is recorded. What the ruleset holds reads as a description of the table and its source rather
       than rules: key columns, units and allowed values are what Tabular data's column metadata states; version,
       baseline and the citations are source metadata; the citation obligation is the kind of note
       `input-provenance.ts` already carries for a licence's attribution. Its refusals also stand against *diagnose,
       never refuse data*. Proposed, not decided: the contract's checks become checks of a table's stated
       description, flagged in the data quality tab; the citations a note on the source that travels with it; and
       the example's Apply ruleset step then reviewed for whether it is still needed.
       **Added 2026-12-13** (the practitioner: *"We need the AR6 ruleset also expressed in the SQL widget as a
       validation that it's not a hardcoded ruleset."*): the AR6 ruleset, its contract's checks included, written in
       Query tables with SQL over the same table, and the two held to the same result by a test. Today Apply ruleset's SQL
       covers the rules after the contract only, and says *"that check is not SQL"* (`src/sql-equivalent.ts`).
       **Written up 2026-12-13** as [254](docs/experiments/254-the-projection-contract-made-general.md), from what 115
       and 140 had settled. **Decided the same day** (the practitioner: *"For #1 - beside it. For #2, the user is responsible for identifying the required columns and provenance as required
       by the AR6 projection. For #3, diagnose never refuse if the table is valid (esp SQL expression)  outside of provenance
       requirements."*): the
       citations a note with the source beside 140's provenance port; the practitioner identifies the required columns
       and provenance; a valid table's contract failures diagnosed and the run goes on, provenance requirements apart.
       **Built the same day:** the contract's failures as findings, not a stop (Apply ruleset 0.24.0, a failing test
       first); the SQL test, which agrees with the step on all three tables, the unit alone not expressible over the rows.
       **Built the same day, asked for** (*"Fix ruleset version. Finish P2. And add citation note for 140."*):
       Published projection extract 1.1.0, its text corrected; P2, the table's described source checked for the dataset
       DOI and a licence as Not declared alerts, with **Describe source…** on Tabular data, the field P2 needed and that
       did not exist (Tabular data 0.30.0); the citation note beside the references. **Left:** the sea-level example's
       manual moved to 1.1.0 with a Describe source step, committed in its repository and not pushed; then the pin, and
       its project bundle re-exported; the note's words read by the practitioner; 140's port.
       **Re-exported 2026-12-13:** the manual was pinned at 1545b38 already; the bundle exported from it on 0.229.0
       pins 1.1.0 with the ruleset's digest on every step applying a published ruleset, its 28 notes unchanged;
       pinned at 0b17f01. **Left:** the note's words read by the practitioner; 140's port.
    4. **Rulesets curated and read from a repository** (the practitioner, 2026-12-12: *"We also planned before for
       rulesets to be reusable but never really made this concrete, except for a few hard coded rulesets that show up
       as drop downs. We should have the ability to curate them and read them off a repo but somehow we never really
       designed this part well."*). Recorded as said; to be designed, as an experiment, before anything is built.
       **What exists, 2026-12-12:** experiment 65 made a ruleset a versioned artifact with an identity
       (`urn:fieldwork:ruleset:…`, a version, a digest in the ledger), pinned by id and version on every step and
       receipt; three are bundled into the build (`rulesets/`: compare-level-to-elevation, extract-contract,
       seven-one-seven) and are the only ones the dropdown offers; rules written on a step download and upload as JSON
       in the rule editor, but nothing publishes one for others or reads one from outside the build. Item 3 bears on
       it: what a curated ruleset should hold is the question item 3 found unanswered. Since 0.228 a ruleset carries
       a description in its author's words.
       **Designed 2026-12-13** as [255](docs/experiments/255-rulesets-curated-and-read-from-a-repository.md);
       **decided the same day**: the practitioner curates alone for now; one repository, `fieldwork-app/rulesets`,
       others later; the bundled three move there and the build keeps copies; the digest on pins and receipts (D3)
       built in 0.229, the repository after. **D3 built 2026-12-13** (Apply ruleset 0.24.0): a pin and its receipt
       carry the ruleset's digest, and a changed ruleset at the same version is refused;
       `tests/a-ruleset-pin-carries-its-digest.test.mjs`; the blocker `ruleset-pin-has-no-digest` lifted. The
       repository, D1, D2, D4 and D5, carry to the next batch.
    5. **The Validation Lab moved to fieldwork-app** (the practitioner, 2026-12-13: *"We are supposed to move
       validation lab also to fieldwork-app organization to remove Claude in contributors like we did for the
       fieldwork repo from digital-twin-ph. We can do this for next batch. Then archive the old one when done."*).
       Done the way Fieldwork moved on 2026-11-27: a new `fieldwork-app/validation-lab` started by pushing main only
       (no mirror, no transfer), so no pull-request refs come along; main protected (a PR required) and Gemini's
       review installed there; Pages from Actions; then `digital-twin-ph/validation-lab` given a README notice and
       archived, and never pushed to again. **Found 2026-12-13:** no commit on the lab's main or on any of its 21
       pull-request heads carries a Claude co-author trailer, and the contributors API lists the practitioner alone;
       the repository page's sidebar was not looked at. **Before it:** the lab's Pages deploy hangs at *Execute every
       notebook in the browser kernel* until the 6-hour limit (every run since 2026-12-10), so the new site would not
       publish either; that is fixed first. **What breaks:** GitHub redirects a repository but not Pages, so every
       `digital-twin-ph.github.io/validation-lab` link is changed: in Fieldwork 23 files outside the build (the manual
       pages 6, `widgets/parity.json`, `index.html`, the footer-links test among them), the lab's own files, the
       ontology's 2, and the address check's list. `verify.yml` checks the lab out from
       `digital-twin-ph/validation-lab` (line 112), and the verify workflow stays untouched without the practitioner's
       word: that one line changed to `fieldwork-app/validation-lab` with the move (the practitioner, 2026-12-13:
       *"Yes to change"*). Creating `fieldwork-app/validation-lab` and pushing to it approved the same day (*"You can create
       the new lab repo too in fieldwork-app"*).
       **Started 2026-12-13:** the Pages hang fixed first (lab PR #22, merged); `fieldwork-app/validation-lab`
       created, main pushed alone; main through pull requests (ruleset, no review count, no Copilot rule); Pages from
       Actions; the links changed in Fieldwork (1ea7fcf1, the old repository's pull-request links kept, as those stay
       in the archive), the ontology and the lab's user agent ([PR #1](https://github.com/fieldwork-app/validation-lab/pull/1)).
       **Done 2026-12-13:** the new site live (Pages from CI in 30 min, after the hang fix); the ontology's links pushed
       (00c9bad); lab PR #1 merged, its review's note on `fetch_healthsites.py`'s user agent fixed in it;
       `digital-twin-ph/validation-lab` given its notice ([PR #23](https://github.com/digital-twin-ph/validation-lab/pull/23))
       and archived. **Not established:** that Gemini's review reaches the new repository (PR #1's review was the
       practitioner's).
    6. **Case two's route: travel risks, for context** (the practitioner, 2026-12-13: *"For 0.229 we should also
       research case 2 route in DRC story map for potential travel risks and add a point or 2 if there are any
       interesting to mention, to add context."*). Case two's route in the example: by boat from Port de Kasenyi
       (supposed) across Lake Albert to Ntoroko Landing Site, then by bus from Ntoroko to Nakasero Hospital in Kampala.
       Researched from open sources, each point with the source that states it and its date; a point or two added to
       the story only where one is worth mentioning, and none if nothing is. Drafts for the practitioner to review
       before they go into the example (re-pinned). Any download asked about first.
       **Researched 2026-12-13** (pages read in full, nothing downloaded; two PDFs held back). **Decided the same day**
       (the practitioner, on the notes: *"Those notes above yours and agent looks great"*; on the drafted paragraph:
       *"Yes, as drafted"*): one paragraph, *Screened, or not, where the boat lands*, at the Explore stop Across Lake
       Albert, from the Daily Monitor (4 August 2026) and IOM's DTM (October 2019), both added to the credits.
       **Done 2026-12-13:** in the example as pinned at ab66787, with item 1's times.
    7. **The FHIR spike's local servers** (moved here from the FHIR section, 2026-12-13). Two HAPI FHIR servers in
       Docker on this Mac, one patient (8090), one non-patient (8091), CORS on, the compose file, Synthea settings and
       conversion script in a sibling repository: Synthea's synthetic patients generated locally; health facilities as
       Location and Organization (IHE mCSD) converted from the facility records Fieldwork already reads, with IHE's CC0
       example bundle for the shape; a small terminology set second; the field-collection Questionnaire and its value
       sets. Chosen from the research of 2026-12-12: facility and organisation directories are the most deployed
       non-patient FHIR use in Africa and Asia (Indonesia's SATUSEHAT the one at national scale); aggregate case counts
       were found on FHIR nowhere, so MeasureReport is dropped. Downloads each approved before fetching, size stated:
       the `hapiproject/hapi` image and Synthea's jar (Apache-2.0). Measures: CORS, paging, time for 10,000 records,
       both kinds encrypted alike.
       **Downloads approved 2026-12-13** (*"Both"*): `hapiproject/hapi` v9.0.0-1 (465 MB compressed, arm64) and
       Synthea's `synthea-with-dependencies.jar` (197 MB), both Apache-2.0.
       **Built 2026-12-13** in `fhir-local-servers`, a sibling repository on this Mac, not yet published: 8090 holds
       230,152 records, 125 Synthea patients and 98,139 Observations among them; 8091 holds 94 Organizations and 94
       Locations, from the sea-level example's Department of Health registry. CORS to 4196, 4198 and 4199 only.
       10,000 Observations read in 1.84 to 6.5 s, by page size. **Found:** HAPI refuses a request over 50 MiB, and
       paging past record 2,000 failed until the search was given stages (13, 503, 2,003, 20,003, 200,003,
       2,000,000,003), which sets a ceiling of about two billion records, for the practitioner to look at; a sibling
       CSV spells "ParaÃ±aque", a garbled "Parañaque". **For the practitioner:** the ceiling, whether to publish the
       repository, and the facility positions' licence (not established; the registry's records are kept apart in
       the example for that reason).
    8. **Cleanup from the audit of audits and the TODO sweep** (0.228 item 8's rule; the practitioner, 2026-12-13, on
       three proposed: *"Yes. We should prioritize foundation items and also those that impact efficiency and
       effectiveness."*). Foundations first: speed, fewer calls, less memory, right results.
       - **`ruleset-pin-has-no-digest` lifted with item 4:** a ruleset read from a repository is checked by its
         digest, as a worked example is by sha256, and the step and its receipt record that digest. **Lifted
         2026-12-13** (item 4's D3): the pin and the receipt carry the digest; the audit given a dated note.
       - **Done 2026-12-13, found done:** the direct-evaluation receipt's rules (below), fixed in 0.227 and held by
         `tests/apply-ruleset-audit.test.mjs`; the audit corrected the same day.
       - **The direct-evaluation receipt's rules** ([audit of audits](docs/audits/audit_of_audits-2026-12-11.md),
         High): the finding says `src/run-ruleset.ts:114` passes `rules = ''`; the code now passes
         `writtenRules(authored,bound)`. A test that the rules are in the receipt, then a dated correction in the audit.
       - **The TODO sweep:** the FHIR local servers moved into this list as item 7 (done 2026-12-13); item 2 found
         done in 0.228 (done 2026-12-13).
       - **Proposed, for right results, not yet agreed:** the lab's `hardening-1` and `hardening-2` (check 58 turns an
         `epiR` exception into `None`, so a failure can read as agreement; its notebook claims three-way agreement on
         MERS) and `hardening-4` (check 27 reads its counts from Fieldwork's output, not the input tables; checks 27
         and 30 compare against a literal 1.96) ([lab-checks-hardening.md](docs/audits/lab-checks-hardening.md)).
         **Agreed 2026-12-13** (*"Yes, in 0.229"*): the three fixed through lab pull requests.
         **Fixed 2026-12-13** in [lab PR #3](https://github.com/fieldwork-app/validation-lab/pull/3), for the
         practitioner to merge: check 58 fails on an exception instead of reading it as agreement, and MERS agrees
         three ways through `metafor`, not `epiR`; check 27 reads its counts from the input tables; checks 27 and 30
         state the z criterion in their verdicts. **Merged 2026-12-13**; the parity entries for 58, 27 and 30 updated and
         the lab pinned at f7792e2. The review's two notes (each case's level passed to R; check 27's z signed) in
         [lab PR #5](https://github.com/fieldwork-app/validation-lab/pull/5), merged; the lab pinned at 2344429.
  - **0.230, opened 2026-12-14** (0.229 merged as PR #50).
    1. **Done 2026-12-14: the sea-level example, a count beside the map, and contours over the basemap** (the practitioner, 2026-12-14:
       *"we need a bar chart that shows how many facilities will be under 2100 level in addition to the map. The map is
       hard to interpret without context cues. Perhaps it would be good to do contour lines also without hill shade
       but over basemap?"*; the chart in w3 and beside the later maps, *"Both"*). Example at
       5e99c70: w3 and Manila's map count the hospitals by whether the 2100 rise reaches them, 6 Reaches and 69
       StaysBelow, in a bar chart beside the map; Manila's ground carries contours every 5 m, a major line every 10 m
       (1 m drew 14,886 pieces, a solid mass). Surigao left as it was (item 6). The test reads both counts from the bars.
    2. **Done 2026-12-14: lines over a raster** (Map 0.63.3). Found while building item 1: the key named the contours
       wired beside the ground's raster and the map drew none. Not established: lines over several raster panels.
    3. **Done 2026-12-14: a drawn preview in Contour lines' Configure…** (Contour lines 0.5.0; the practitioner, 2026-12-14: *"I also noticed that there is
       no preview for contour lines widget"*). Beside the settings, as other previews are.
    4. **Done 2026-12-14: cleanup from the audit of audits and the TODO sweep.** Two, both stale records:
       - the [gains ledger](docs/audits/efficiency-and-effectiveness-gains.md)'s Queued table listed six 0.214 items
         already measured under Recorded (2026-12-04); taken out, with a dated note.
       - the [worked-example audit](docs/audits/worked-example-audit.md)'s R5 said one from-scratch test and no
         example rebuilt; it is now read from `tests/*-from-scratch.browser.mjs`: 13 tests, 13 of 20 pinned examples,
         the seven others named.
    5. **Done 2026-12-14: chart and map labels that are Fieldwork's, not the data's** (the practitioner, 2026-12-14: *"We should review the
       Vega lite gallery example for Vega lite artifacts showing up in chart and map labels"*; the review of all 46 of
       the charts example's workflows found no Vega-Lite default, and these, each Fieldwork's own; *"Agree with chart and
       map label fixes"*). In 0.230: a y-axis title typed for panel charts is kept on every panel; the line above a
       chart no longer ends *· grouping: value*; a regression term reads *age_group7:
       10-14*, not *age_group710-14*; category labels are not cut short; an inset's name covers no mark.
    6. **Done 2026-12-14: a story map for the sea-level example** (the practitioner, 2026-12-14: *"for sea level rise, let's also make a
       story map"*, then *"Yes to 5 sections and draft notes"*): Manila and its gauges, with the inset; the rise at the
       gauge; which hospitals the rise reaches; where the ground is below the 2100 level; how fast the sea is rising.
       Notes drafted for the practitioner's review. Also in the example: Manila enlarged in an inset (*"Manila and
       faciltities need to be in a zoom in inset"*); Surigao left as it was (*"let's focus on Manila, drop Surigao (we
       can pick it up later)"*). The project writes towards a publication and a story map, ticked in New project:
       a story map alone hides IMRaD, which the example's notes use. Found on the way: Configure…'s preview beside
       the settings could not be scrolled from the keyboard (the a11y scan, on Contour lines); now it can.
  - **0.231, agreed 2026-12-14.** First, [experiment 256](docs/experiments/256-science-and-art-both-done-well.md)'s
    proposals (the practitioner, 2026-12-14: *"Let's prioritize 256 in 0.231"*), each with a test that fails first;
    widget changes go in the manual's History, not in new experiments:
    1. **Done 2026-12-14: not passed, A1 open** ([256](docs/experiments/256-science-and-art-both-done-well.md), step 2: the gallery 0 of 46 figures at 14 px, the publication 38 of 46). **Re-measure 244's smallest print** on the charts example, full and half width, on screen and printed (256's
       step 2). Passes if every figure's smallest text is 14 px or more on screen; the printed result recorded either
       way. Tells whether A1 is closed.
    2. **Done 2026-12-14 (Map 0.64.0).** **Classes on polygons** (256's step 3): Map's polygons shaded by quantiles, equal steps, or breaks at values
       given. Failing first: *Classes: at 10* draws two classes split at 10, and the key says so. Tried on HIVDR's
       provincial map, WHO's 10% line.
    3. **Done 2026-12-14 (Map 0.64.0).** **A count shaded on areas is flagged** (256's step 4): a data issue on the step when the shaded column is a
       count; the map is still drawn. Salmonella's Länder map will raise it: a finding, not a fault in the example.
       Shares with item 7 knowing that a column is a count.
    4. **Done 2026-12-14 (Map 0.64.0).** **A diverging ramp at a stated centre** (256's step 5), colour-blind safe. Failing first: values from −3 to +5
       centred at 0 put 0 in the neutral class.
    5. **256's practitioner observation**, written before item 2 is tried: given the HIVDR map in quantiles and split
       at 10%, does a practitioner name the provinces above WHO's line faster, and read the quantile map as saying
       more than it does? The practitioner's to run.

    Then, from the label review (0.230 item 5):
    6. **Done 2026-12-14 (Chart 0.33.0, Map 0.64.0).** **A chart's or map's source line** names the source note where one is written, and otherwise says *No source*
       (the practitioner: *"name source when written, otherwise say \"no source\""*). Today it names the step
       before it, *Source: Tabular data.*
    7. **Done 2026-12-14 (Tabular data 0.31.0, Point data 0.23.0, Group table 0.13.0, Cases by period 0.13.0).** **A count named for what it counts**: Group table and Cases by period name a count after what a row is, by
       the mechanism that already says *works*; where the records are not described, *rows* stays and is reported as
       undescribed. Covers *rows*, *Cases* on emergency visits, and *Recorded count*.
       Decided 2026-12-14: what one row is, singular and plural, is said in **Describe columns…**, on Tabular data and
       Point data.
    8. **Done 2026-12-14 (Detect unusual counts 0.5.0).** **Detection's output columns renamed** from *period*, *value*, *measure*, *statistic* and *limit*, with a
       release note and the examples re-pinned (*"agree with repin"*).
       Decided 2026-12-14: **wide, named by method**: one row per period, the input's time column, observed, expected,
       threshold, the method's statistic and limit by name, and whether it signals; no measure or value column.
    9. **Done 2026-12-15: cleanup from the audit of audits and the TODO sweep**, chosen for right results (the
       practitioner's rule of 2026-12-13, foundations first): **table-5**, the last of the melted-count leaks. Relate's
       preview said a wide table's melted rows (*6 rows* for two counties) and now its records (Relate a column 0.20.2);
       a published table held melted states its records beside its rows in the evidence (`fw:artifactRecordCount`). The
       other two sites the audit named were found right already. Both audits given dated notes.

    Then, asked for during the batch:
    10. **Done 2026-12-14 (Map 0.64.0).** **The story map's map shows its focus inset** (the practitioner, 2026-12-14:
        *"That inset is an art piece in the science"*): the sea-level example's first chapter enlarges Manila beside its
        eight gauges.
    11. **Done 2026-12-14 (Descriptive statistics 0.1.0, [257](docs/experiments/257-descriptive-statistics.md)).**
        **Descriptive statistics** (*"Let's include the descriptive statistics in 0.231"*): each column by its kind, by
        and within other columns. Still open: the tests between groups, each with its kernel function and a lab check;
        the lab check of the descriptions against R; the name review.
  - **0.232, agreed 2026-12-14, opened 2026-12-15** after PR #59 merged (the practitioner: *"Yes open 0.232"*), the
    carry-forwards from 0.231 first, then CHMv2:
    1. **Done 2026-12-15: AGENTS.md's verify paragraph** (the practitioner: *"Fix AGENTS.md in next batch"*): it said
       CI's verify ran Chromium and WebKit on every push; it runs WebKit only, nightly and when dispatched.
    2. **Done 2026-12-15 (Map 0.64.1): a count over a context layer** (Gemini's non-blocking note on PR #59, the
       practitioner: *"We can address that in the next batch"*): a polygon layer carrying no value dropped the count's
       flag, the shade's name and its colours. Decided now from the shaded layers only.
    3. **Done 2026-12-15: PR #59's smaller notes** (Group table 0.13.1, Map 0.64.1, Chart 0.33.1, Detect unusual counts
       0.5.1, Tabular data 0.31.1): *1 visits counted*; a count beside each row named *rows*; the canvas offering a
       count as *rows* where the run names it *visits*; a wide table's records; *1 quantile classes*; two stale
       placeholders; *five measures*; empty classes refused with a TypeError. Checked and not changed: the story inset
       made with no size (already redrawn when it gets one, a test kept), its lines (Leaflet clips its container) and
       `place()`'s offset (the inset's host is the map's own container). Classes at five or more
       values give six or more classes: **answered 2026-12-15** (the practitioner, "Yes to all", of ColorBrewer's
       colours at three to nine classes): three to nine classes now take Brewer's colours for that many (Map 0.65.0);
       only past nine, or YlOrRd's eight, does a key show two classes in one colour.
    5. **Sea level, asked 2026-12-15:** the story map's second stop, the heights diagram (done, example 3599fd65, not
       pushed); Chart's middle line and its range (done, Chart 0.34.0), and the Kopp-style projections figure (done
       2026-12-15, example 4d4f1ce9: an eighth workflow, after lab PR #6 merged; not yet a story chapter); the SSP and
       RCP explanation, drafted for review (pushed, example 17aeacc).
    6. **Asked 2026-12-15, after the colours and the Chart form:**
       - **Done 2026-12-15 (example-charts c8dba775): the charts example's gallery, with the new maps and charts** (the
         practitioner: "We should update the gallery with new maps and charts"): 33, the middle line and its range from
         the sea-level projections; 45, Nigeria's coverage at seven classes; 46, its change diverging at 0. **Not yet:**
         the sea level's contours in Blues, whose rasters the example's build, run in Node, cannot read. **Found:** the
         README's numbers were one less than the Notes tab's from 1 to 46; the census pyramids are now built last.
       - **Descriptive statistics in the worked examples, built-ins first** (the practitioner: "beginning with built
         ins"): Hagelloch's line list (ages and days ill, by gender and by class), then Snow's.
       - **A tide gauge photograph** for the sea-level story: no open photo of Manila's gauge found; Commons and US
         public-domain candidates listed for the practitioner to choose. Ask before downloading.
       - **Data quality reaching an output** (the practitioner: "Should we make Charts output data quality metrics as
         well?"): open; see the reply of 2026-12-15.
       - **Gosling.js and similar tools: moved out of 0.232, 2026-12-15** (the practitioner: *"Forget about Gosling, we
         will include that in genomic epi example"*): it goes with the genomic epidemiology examples' Phase B.
       - **Experiment 215, which steps follow an input**, and loading a domain's code only when it is used: measure
         from the worked examples' workflows first. **Done 2026-12-15:** the manual's pages (744 KB) load on first use; 7.34
         to 6.60 MB at startup (215, the gains audit). The outlines and Snow's network are next, each a change of its own.
       - **Notes in tabs** (experiment 258; the practitioner: "Agree with Notes suggestions"): Notes, Plan, a tab per
         target with its outline and audit. Done. **Finding:** the sea-level story map's own Title is empty, so the
         story falls back to the project's name.
       - **A step-by-step manual for making a story map**: done, docs/surfaces/story-map.md, the general order. A worked
         example teaches its own (the practitioner: "worked examples have to teach users how a particular example's
         story map workflow [was] assembled"): the sea-level manual now says which chapter each marked step is, and its
         README tables what is marked where. **Finding:** chapters 2 and 5 sat on Table steps still named *Point
         table*, the default; named for what they show 2026-12-15 (example 2081164a), as examples teach widget features.
    7. **CHMv2 as a raster source**: item 37 below, its checks first (byte-range reads from a browser, clip size,
       accuracy in the tropics, observation dates), then a worked use. **The checks are done, the worked use is not**
       (the TODO sweep of 2026-12-16): experiment 260 measured the tile and built reading at the file's own overview
       levels, in 0.233. No worked example reads CHMv2.
    8. **Done, all three, found still reading as "asked" by the TODO sweep of 2026-12-16**
       ([the sweep](docs/audits/todo-sweep-2026-12-16.md)). Asked 2026-12-15 (the practitioner: *"Do everything we
       planned for 0.232 plus those few above in this batch"*), as proposed the same day. The evidence: `PERIODS` in
       `src/case-series.ts` carries `days`; `diagnostic-accuracy` is one of the six in `STUDY_DESIGNS`;
       `src/sample-size.ts` implements Kelsey, and Fleiss with and without the continuity correction; and the lab has
       checked the last two — `widgets/parity.json` pins check 70 `diagnostic-accuracy` and check 71 `sample-size`.
       What was asked for:
       - **A 3-day epidemic curve:** Cases by period gains *Several days*, how many days a number (3 to begin), the
         first period starting on the earliest dated record.
       - **Sensitivity, specificity, PPV and NPV in the two-by-two:** Study design gains a sixth design, *diagnostic
         accuracy* (a test read against a reference standard), with how people were enrolled: consecutively, so the
         table's prevalence stands and PPV and NPV are reported; or chosen by disease status, so only sensitivity and
         specificity are. Each with an interval; checked against R in the lab, through a PR.
       - **A sample-size calculator in Study design:** a survey's proportion (design effect, clusters), cohort or
         cross-sectional and unmatched case-control (Kelsey; Fleiss, with and without continuity correction), the one
         offered following the design declared; every assumption carried into the receipt and the write-up. Checked
         against R in the lab, through a PR, before anything is said to agree.
  - **0.233, opened 2026-12-15** while 0.232 waits on lab PR #9.
    **The sequence, settled with the practitioner 2026-12-16** (*"Let's plan the sequence for 0.233"*, then *"Dependencies
    first"*). Dependencies before the capability the Ebola example waits on, because widget work done before a major
    canvas bump is re-tested after it anyway, and because `@xyflow/react` is the code the gate's pushpin canary depends
    on.
    1. **Close 0.232's books.** Lab PR #10 merges; then item 0a, the pin advanced and the five entries' digests
       refreshed, then build. Before anything that moves parity again, or the next change starts from a baseline that
       was already wrong.
    2. **The six dependency bumps that are not the canvas** (item 0b: #52, #53, #54, #55, #56, #58), one branch, one
       gate.
    3. **`@xyflow/react` 13 alone, on its own gate** (#57). The canary's measurement is taken here, while the work is
       already in that code: how long a React Flow selection takes at 6 workers against 4 and against an idle machine
       (the item under "A faster gate"). **Done** 2026-12-16, `1289a07c` and `b0c99ca8`; the measurement is recorded
       there and the guess it was testing came out wrong. **This is the batch's last dependency work** (the practitioner,
       2026-12-16: *"Lets partition the dependency updates across batches. So after React we can do the next in the next
       batch 0.234"*), so step 4's lab re-runs move to 0.234 with the group they belong to -- see "Dependencies, one
       group a batch" below.
    4. **One lab pull request for the re-runs the arithmetic bumps need**: checks 01, 06, 19 and 24 for proj4, 05 for
       turf, and 69, which is flagged already and is cheapest to do while the lab is open.
    5. **Item 1, the raster scale from the extent**, experiment record first.
    6. **Item 2, the Ebola example** on Upper Uele and Ituri, which cannot be cut until item 1 lands, with item 3's
       descriptive epidemiology in it from the start rather than added afterwards.
    7. **Item 3, descriptive epidemiology in the outbreak examples**: Oswego and MERS this batch, the rest after. Item
       0d first, since the coverage report cannot currently say which examples use the widget.
    8. **Item 4, laboratory timeliness in the Sierra Leone measles example**, which is item 3's step 4 on the same
       example and is done with it, not separately.
    9. **Item 5, the zoom and layout control that scrolls out of sight. Done 2026-12-16.** Small and independent of
       everything above, so it went in this batch's last gate rather than waiting its turn. The control is placed by
       `src/canvas-footer-pin.ts` rather than by the stylesheet, because `.canvas-view` sets `overflow:hidden` and so is
       its own scrollport: `position:sticky` sticks to the box the control is already pinned in, and `position:fixed`
       would stop it belonging to the canvas. `tests/the-zoom-control-stays-in-view.browser.mjs` failed at all three
       window sizes before the fix and passes after, and `tests/canvas-footer-pin.test.mjs` covers the arithmetic,
       including the case my own first expectation got wrong: a canvas scrolled off the top keeps the stylesheet
       position.
    Carried, not scheduled: item 0, the genomic exporter's wiring, which is Gemini's with Phase B. Carried to 0.234 by
    the partition: step 4, the lab re-runs the arithmetic bumps need.
    **Cleanup items for this batch** (`cleanup-items-every-batch`): the 69 re-run above; the dependency-digest gap in
    item 0c; the coverage report that cannot name a widget's examples, item 0d; and a TODO sweep, the last one on
    2026-12-11. **The sweep is done, 2026-12-16** —
    [docs/audits/todo-sweep-2026-12-16.md](docs/audits/todo-sweep-2026-12-16.md), scoped to the ranges written since
    the last one. One item in eight was stale: 0.232's item 8, three pieces of capability with two lab checks pinned
    against them, still reading as "asked".
    **Closed 2026-12-16** (the practitioner: *"Let's close 0.233 now and make the worked examples revisions their own
    batch."*). What landed: the dependency work of steps 2 and 3, item 1's raster scale from the extent, the matched
    case-control example rebuilt from an empty canvas and the three from-scratch gaps named, the twenty-one pins'
    evidence recorded, the three genomic widgets' parity carried from the lab, and the lab's second opinions for checks
    75 to 77. **Steps 6, 7 and 8 did not land and move to the worked-examples batch below**, with the three genomic
    manuals, since all four are revisions to worked examples and one of them cannot start until the rebuild question is
    answered. Step 4's lab re-runs and the remaining dependency groups stay where the partition put them, in 0.234.
    **Review of PR #61, 2026-12-16.** Gemini found that a window read at a file's own overview level could not be read
    again at all — refused when saved over part of a level, refused as "kept whole" when read back, and with no window
    recorded to read at — and that the evidence ledger's prose for checks 75 to 77 still said the lab had no Biopython,
    R or ape. Fixed in `1a16f8d0`, each defect with a test that fails while it is there, and recorded in
    [experiment 260](docs/experiments/260-a-raster-reads-at-the-scale-its-extent-asks-for.md), which also now says the
    round trip is argued and not measured: no test fixture carries overviews. **The version: `0.233.0`, 2026-12-16.**
    `package.json` and `package-lock.json` are at 0.233.0 and the changelog's in-development section is renamed, since
    0.232 never shipped and that section carries both batches' work.
  - **0.233 merged as `98fee571`, PR #61, 2026-12-16.** The deploy is green and 4199 serves the merge. Reading main's
    runs afterwards found **`Verify on WebKit` red every night since 2026-12-12**, and not for anything in this batch:
    four of Phase B's spike suites read the HIV-1 pol sequences by absolute path on one machine, so three failed with
    `ENOENT` on the runner and the fourth skipped silently. The sequences are committed as fixtures and all four read
    them from there; the finding is in
    [the CI verification audit](docs/audits/ci-verification-audit.md), including what it says about a gate that cannot
    see this class of defect. **It reverses a stated decision** — that the repository does not carry 433 kB of
    sequence — and says so where that decision was written.
  - **The bibliometric worked examples, opened 2026-12-16** (the practitioner, after 0.233's list was done: *"Then
    bibliometric study worked examples 1-3, one by one."*). [Experiment 261](docs/experiments/261-bibliometric-study-design.md)
    stages them: Mbaye 1980-2025, then Fraser 2020-2026, then Berrang-Ford, each exercising a different slice so every
    caveat is tested on real data before the next begins.
    **Step 1 landed 2026-12-16, the design and its refusals** (`study_design` 0.10.0). A seventh design,
    `bibliometric`, licenses no comparison measure: the risk, odds and rate ratios and the diagnostic measures are
    refused by name in the three licence tables the other six are gated by, and both regression families and the rate
    layout stop. Its six questions are asked. 63 tests, four of them written first and failing while the design did
    not exist.
    **And the shared questions were scoped** (the practitioner: *"Each type of study should probably get their own set
    of questions. I am not sure if in bibliometric studies sampling is a thing."*). Sampling is not: a corpus
    retrieved by a query has no sampling frame, and corpus construction is already the coverage question. The shared
    questions were a decision -- the decision tree keeps the design, the allocation and the time structure as three
    separate records -- but `section:'any'` was wider than the tree's own words, which scope `A1` to designs that
    compare an exposure and `G1` to designs that report a measure. A shared question now says what it needs and a
    design says what it has; the six designs that were there before are asked exactly what they were asked before, and
    a test writes out each of the six lists rather than computing them. Not made per-design: that would copy `SRC`,
    `A1` and `T1` seven times, and `A1`'s caveats cite Craig, Dunning and DiNardo.
    **The 1/k shares landed 2026-12-17** (`appraised_works_table` 0.5.0): the authors and countries marts carry the
    work's share, so one table gives the full count (count the rows) and the fractional one (add the shares). A
    country's share is of the work, not of its authors. **Finding:** a column's `origin` is dictionary, file or
    practitioner, and a column this step computes is none of them -- it is declared as the sibling `country` column
    already is, and the gap is recorded in 261 rather than fixed by widening the union into the Inspector.
    **Counting became a run-time check, 2026-12-17** (`shape_table_as_network` 0.2.0): an optional design port, as the
    two-by-two and the regression have, and a bibliometric design's counting answer must agree with the step's counting
    setting or the run stops, naming both ways out. **Not what 261 planned:** it said the check was between the mart's
    counting and the network's, and the mart has no counting setting -- it carries both counts, so nothing on that side
    can contradict. The declaration is what can, which is where every other licence is checked. The port had to be
    added because a declaration is found by walking upstream and a `study_design` node's only output is a `design`
    port, so without one the check could never fire; the first version of the test proved it by passing while
    asserting the counting was unreadable.
    **The answers' caveats reach the write-up, 2026-12-17** (`study_design` 0.11.0), which was the fourth part of
    261's section 1c and the only one not already written by the step that knows it. Not bibliometric-only: every
    design's options name what choosing them costs, and that text went no further than the dialog. **It goes in
    Discussion**, because Limitations is a function here and not a section -- `notes.ts` records that a note filed
    under a section of that name is dropped rather than coerced, and the typechecker refused the first version.
    **Finding:** the caveats are not all sentences (`CC1.3` is "13 of 150 unclear in Knol"), so the test holds them
    only to the rule that matters, that none ends in a full stop; rewriting forty to suit a test would be the test
    deciding experiment 159's wording.
    **`citedBySource` and `isRetracted` landed 2026-12-17** (`find_literature_for_terms` 0.9.0). The citation defect
    was in `mergeWorks`: it filled an absent count from whichever source had one, so a corpus searched in two indexes
    carried counts from both with nothing saying which -- a column that adds up to a number that is a total of
    nothing. The count and its index now travel as a pair, copied together or not at all. Retraction is three-valued:
    not checked is blank, never "no". **Still a limitation, not a check:** the receipt says a mixed column may not be
    added and nothing refuses to add it, because there is no citation summary step to refuse in and putting that
    refusal in a general Total step would configure a widget for one domain. What would close it is a citation summary
    of its own. **And "not retracted" means only that OpenAlex did not mark it** -- Crossref and Retraction Watch are
    not queried, so 1b's "checked, and retracted works excluded" rests on the person's own check.
    **Next, before stage 1's example can be built:** the `bibliometric-review` report format, and something that
    gathers 1c's four parts into one block under a bibliometric design. The six questions write their sentences, but nothing downstream reads their answers yet, so
    counting, citation window and matching cannot audit anything. Then the Mbaye example itself, built by driving the
    interface, as the house rule now requires of every worked example.
    **The `bibliometric-review` format landed 2026-12-17**, the first half of "next" above. Eleven sections, following
    BIBLIO, PRISMA-S and PRISMA-ScR, with a masthead period that is the corpus and its search date rather than a
    surveillance window, and a seventeen-slot outline. **Finding:** a format render resolves only the six
    record-backed roles, so 1c's finer parts -- data sources, how it was done, the data checks, the objectives -- are
    read by the **outline** and not by the format. Gathering them into one block is still owed, and it is the second
    half of "next".
    **The lab parity for stage 1 is pinned, 2026-12-17.** Lab check 78 recomputes both marts' `1/k` shares in pandas
    from the authorships alone and again in R `bibliometrix` 5.2.1, each compared to Fieldwork directly rather than to
    each other: 192,210 author rows and 29,549 country rows by digest, 130,010 authors agreeing both ways, shares
    summing to the work counts. **Two pull requests, not one** -- PR #13 merged at its first commit and left the
    `bibliometrix` arm on the branch, so PR #14 carried it (the practitioner: *"Next time, let me know if the PR is
    complete or not."*). `appraised_works_table` moves from "nothing to recompute" to checked; the old reason is kept
    beside the new one, because it was true when written.
    **Whether a setting can be read at all, measured 2026-12-17** (the practitioner: *"Can you review the titles and
    abstracts as a draft so we can tell apart the geography problem?"*, then *"261"*). The corpus has **no abstracts**
    -- all 25,749 works carry a title, none an abstract, and provenance records 21,255 removed -- so titles were all
    there was to measure. 8,410 titles (32.7%) name a country; of those, 453 name one no author is affiliated with and
    2,658 state no affiliation country at all, which is the measured case for a setting that is not an affiliation.
    Nigeria, Ethiopia and Ghana are studied more than they author; China, India and South Africa the reverse.
    **And the gazetteer's own errors are counted rather than waved at:** 104 titles match an inner country name only
    because a longer one is present, and the floor is about 115 titles, 1.4%. The **longest-name-first rule** the
    practitioner asked for (*"We may need a fuzzy match to longest name rule"*) removes the 104 and is still owed --
    it needs a failing test first.
    **A place-name table of our own** (the practitioner, 2026-12-17: *"We have to build our own for general use and
    benchmarked every so often (6 months)"*, and on where it lives: *"GitHub for now, Zenodo deposit at the six-month
    benchmark"*). A sibling repository with `provenance.json` and `REVIEWS.md`, reviewed **and benchmarked** every six
    months against a hand-read reference of 100 titles, GeoNames attribution carried. Not built. The hand-read
    reference is the standard any method is scored against and does not exist yet.
    **Asked whether a small model would help** (the practitioner: *"Will a small model help?"*, *"finding countries in
    text is just tedious repetitive job, prone to error"*, *"For model let's research."*). Researched; nothing
    adopted. Mordecai3 (MIT) reports 94.2% country-level accuracy but wants spaCy, GeoNames in Elasticsearch and a
    neural ranker. The published geoparsing work's own failure mode is the one our measurement found independently:
    demonyms, which a gazetteer search answers with *African Banks* rather than *Africa*. Any adoption answers
    [AI builds expertise](AGENTS.md) first.
    **Batching, designed and then measured away, 2026-12-17** ([262](docs/experiments/262-reading-abstracts-in-slices.md);
    the practitioner: *"Let's design an abstract processing batching process that does not overwhelm a browser tab or
    web worker. Perhaps Rust?"*, then *"Lets benchmark Rust vs JS"*). Both matchers were built and shown to agree
    exactly -- same matches, same checksum, same automaton -- before any time was read. **Exact matching of the whole
    corpus takes 44 ms in plain JavaScript**; Rust/wasm is 1.4-1.5x on the scan and *slower* on the build, saving
    about 15 ms over the corpus against bytes added to every download. There is nothing here to batch and no case for
    the kernel. What the measurement moved the question to is the **fuzzy** pass, which is three orders of magnitude
    off and is what nearly hung a tab during this work -- it starved a gate into a false failure. Unmeasured.
    **Glossary: place names in text, 2026-12-17** (the practitioner: *"Yes to glossary"*). Gazetteer, toponym,
    demonym and setting, which 261 had been using in prose undefined.
    **A receipt gets a graph view beside its N3** (the practitioner, 2026-12-17: *"A graph and N3 are two different
    views of the same thing each with a purpose. The graph view is to help user understand the shape of the graph that
    represents the receipt."*). Recorded as a direction, `two-views-of-a-receipt-each-with-a-purpose`, and in
    [108](docs/experiments/108-reactodia-and-the-receipt.md). The N3 is the receipt; the graph view answers what shape
    it has -- how many activities, how deep the chain, where it fans out, what stands alone. **Not a contest**, which
    withdraws 108's own doubt and the test built on it. What it needs: a parse of the receipt N3 into nodes and links
    (`n3` is a devDependency only, so nothing shipped reads Turtle) and a drawing, for which **the engine is already
    here** -- Cytoscape.js 3.35.0 under MIT since 241. Not built, and not dated.
    **A study design audit, 2026-12-17** (the practitioner: *"what opportunities exist for study design widget
    configuration to shape downstream process and outputs? ... And what study design classes are within the purview of
    fieldwork that can be potentially added?"*).
    [docs/audits/study-design-reach-2026-12-17.md](docs/audits/study-design-reach-2026-12-17.md), the second pass over
    the subject; the first is the 2026-10-28 one, whose five numbered items are checked off in it and are
    substantially discharged. **The finding: the application knows 53 things about a study and acts on 3.** Three of 65
    computing widgets consult a design -- `two_by_two`, `regression` and `shape_table_as_network`, the retired
    `rate_ratio` keeping its port only to refuse a saved workflow by name -- and three of 53 answers change a
    computation: `DA1` withholding the predictive values, `X4` shaping the sample-size offer, `BIB2` the counting
    check. The other 50 reach a Methods sentence and a `fw:refinementAnswer` in the receipt, nothing more.
    **Twelve opportunities, ordered by what a wrong answer costs** -- the sharpest being `S4`, whether the latest
    period is complete, because an incomplete last bar reads as a decline and `case_series` does not know the question
    was asked. **The structural one is item 12**: a declaration reaches a step only through a `design` port walked
    upstream, which is why the counting check needed a port added before it could fire at all; whether a declaration
    should instead be a property of the workflow decides what every other item costs, so it is worth settling first.
    **On designs that could be added: meta-analysis is the strongest candidate**, because `pool_estimates` already
    computes pooled effects with a choice of estimator, fixed or random model and Hartung-Knapp, and no design
    licenses it -- the inverse of the usual gap. Trials stay refused on purpose (`investigatorAllocated` writes
    `fw:designStopped`), and compartmental models belong to 220's vocabulary, not to a study design. **Nothing is
    scheduled by the audit**, and 5 of 21 worked examples declare a design at all.
    **At the end of this batch: review and validate Gemini's SQL audit** (the practitioner, 2026-12-17: *"Gemini
    conducted an audit of SQL enabled widgets. The report is in docs/audit. We can review and validate towards the end
    of this batch."*). `docs/audits/widget_sql.md`, 340 lines, untracked as of that date -- one SQL executor against
    five post-hoc renderers, a coverage matrix over 24 widgets, and findings `sql-1` to at least `sql-5` on
    `sqlRowsOf` ignoring `numericKeys`, `As SQL` not being pipeline-substitutable, duplicate step labels producing
    self-querying SQL, and data loss appending a melted wide table to a long one. **Nothing is accepted on the report's
    say-so**: each finding is reproduced against the code before it is recorded, as Gemini's genomic work was checked
    and pinned rather than taken. The finding names will want converting to the house form (`sql-1`, not `sql-1`,
    per `readable-finding-names`), and whether an audit of execution shape belongs in `docs/audits/` is settled -- it
    does (`process-reviews-are-audits`).
  - **0.234, planned 2026-12-17** (the practitioner: *"Then we need to think about what goes in the next batch based on
    TODO"*, then two decisions on what it holds). **Foundations first, and the bibliometric worked examples are
    paused** -- the practitioner chose that over finishing stage 1, which honours
    `efficiency-and-effectiveness-first` literally. The standing *"bibliometric study worked examples 1-3, one by one"*
    is **not withdrawn**; it waits, and the 1c gathering block stays its first step whenever it resumes.
    In order:
    1. **DONE 2026-12-17 (`1d69db6d`), and the marker was missing here.** `sqlRowsOf` now reads `numericKeys`, and
       the figure that made it Tier 1 is measured: `AVG` over 1000, 9 and an empty cell gave 336.33 where the answer
       is 504.5, because the column was created TEXT. **Declared is not the same as holds** -- a column counts as
       numeric only where every non-empty cell is a plain number, through one shared `plainNumber`, because the first
       fix put every declared key into `numbers` and silently disabled Apply ruleset's refusal to read `"unknown"` as
       a number. No worked example reaches it: `sea-level-rise-philippines` is the only one using `query_tables`, 16
       occurrences and zero `numericKeys`, so the tests come from the audit's own shapes. `sql-4`, `sql-6`, `sql-9`
       and `sql-11` went with it, and Relate's generated SQL was corrected where it still coerced a now-NULL cell
       to `''`. The entry as raised:
       **`sqlRowsOf` carries `numericKeys`, and the five `As SQL` generators are brought into line.** The practitioner
       chose the wider scope over the loader alone. **The loader is the one that changes a number in a run**, not just
       a sentence in a panel: `runQueryTables` loads every input through `sqlRowsOf` (`src/run-tables.ts:85`), so a
       **Query tables with SQL** step over a table with numeric key columns -- from Relate a column, Total within
       groups' `beside`, One row per value, or a unit-confirmed Tabular data -- compares them lexicographically and
       reads a blank as zero in `AVG`. **Measure first** whether any worked example already wires such a table into
       `query_tables`; if one does, that is the failing test, and if none does, the test is written from the shapes the
       validation used. Then `sql-4` (a melted wide table appended to a long one losing every value), `sql-6` (a
       whitespace-only cell the widget skips and the query keeps), `sql-9` (`ORDER BY CAST(... AS REAL)` with no
       `MIN(rowid)` tie-breaker) and `sql-11`'s refusal-parity limb, each reproduced in
       [the SQL audit's validation](docs/audits/widget_sql.md#7-validation-of-this-audit-2026-12-17).
    2. **Bumped 2026-12-18.** `maplibre-gl` 6.14.0 → 6.22.0 and `@turf/boolean-point-in-polygon` 7.3.5 → 7.5.1, both
       installed, `tsc --noEmit` clean, built, 3,574 unit tests passing (0 failed, 4 skipped, unchanged), and 14 map
       browser tests passing on Chromium (`basemap-options`, `basemap-reach`, `area-countries`, `contour-lines`). The
       `@turf` drift the entry predicted is gone: levelling the two let `npm` collapse eight copies of `@turf/helpers`
       into one. The cost is measured and recorded as a cost, not a gain — precache +26,122 bytes (+0.10%), the
       MapLibre worker +16,306 (+3.2%) — in
       [the gains audit](docs/audits/efficiency-and-effectiveness-gains.md). `maplibre-gl` keeps its caret range, as
       it had. **Left:** the full browser gate, and the lab re-runs this group needs (item 8, and checks 01, 06, 19,
       24 for proj4 and 05 for turf, carried from 0.233) — lab changes go by pull request and I do not merge them.
       ~~**The dependency group the partition names for 0.234**: `maplibre-gl` 6.14.0 → 6.22.0 and
       `@turf/boolean-point-in-polygon` 7.3.5 → 7.5.1, with the lab re-runs that group needs in the same batch. Settled
       2026-12-16, not re-decided here.~~
    3. **CLOSED AS A QUESTION 2026-12-18: it was settled on 2026-10-28 and nobody needed to be asked.** Searched the
       directions register before offering the choice (`check-settled-before-asking`) and found both shapes already
       ruled out in `a-study-design-opens-a-workflow-as-a-study-area-does`. A workflow property is out — its
       `requiresInCode` says the declaration reaches a computation *"through the graph and not as ambient workflow
       state -- D5, each qualifier on the input rather than in each consumer"*, and its check of that date records
       *"the D5 objection that sank a workflow-level field"*. A port on every consumer is out too: the same check
       settles the mechanism as **"Walk upstream only, and refuse where two designs are upstream of one computation
       rather than picking"**, the shape `relateTable` already uses for an ambiguous key, with
       `declaredKinds(workflow, nodeId)` named as the precedent. So items 1 to 11 cost **one upstream walk written
       once with an ambiguity refusal**, not eleven ports and not a workflow field. **And that walk is already
       written**: `designFor` (`src/study-design.ts:331`) does edge-first, falls back to `upstreamNodeIds` (`:314`),
       and refuses only two *different* answers (*"TWO NODES AGREEING IS NOT AMBIGUITY"*), held by nine assertions in
       `tests/a-workflow-declares-its-study-design.test.mjs`. One consumer calls it in a run -- `countingDeclaredFor`
       (`:362`) from `src/run-tables.ts:368`, for `shape_table_as_network`'s counting question. `two_by_two` and
       `regression` still read the port directly (`src/run-epidemiology.ts:112`) and `case_series` reads nothing, so
       the gap is per consumer, not a mechanism to build. **Corrected 2026-12-18, hours after this entry was first
       written:** it said "there is no traversal, and no ambiguity refusal" and pointed at
       `src/map-communication.ts:278` as something to copy. Wrong on all three counts, found on starting item 4.
       **Left:** call `designFor` from the consumers that do not. Recorded in
       [the audit's 4d](docs/audits/study-design-reach-2026-12-17.md).
       ~~**Study design, item 12: a port or a property of the workflow.** A declaration reaches a step only through a
       `design` port walked upstream, which is why the counting check needed a port added before it could fire. Settling
       this decides what each of the other eleven opportunities costs, so it comes before any of them
       ([the audit](docs/audits/study-design-reach-2026-12-17.md)).~~
    4. **DONE 2026-12-18. `S4`, whether the latest period is complete.** The sharpest single opportunity in that audit:
       an incomplete last bar reads as a decline, the question is asked and answered, and `case_series` did not know it
       existed. **Built on the walk that already existed** (item 3): `latestPeriodDeclaredFor(w, nodeId)`
       (`src/study-design.ts`) calls `designFor`, then **asks `designQuestions` whether S4 was put at all** rather than
       re-implementing the gate -- so an answer left behind by a source that is no longer surveillance, or by a design
       the investigators allocated, reaches nothing. `S4.1` complete, `S4.2` incomplete, `S4.3` not stated; all three
       return, because *not sure* withholds a decline claim and that is itself an answer. `runCaseSeries` sets
       `CaseSeries.latestPeriod` and, for `S4.2` and `S4.3`, writes a Methods `limitation`. `seriesChart` marks the
       latest period **by its key, not by array position**, so a split series marks it in every panel. Both renderers
       carry it: `chartMarkup` draws `.bar-incomplete` (a hatch), labels the bar *(so far)* and prints a sentence above
       the figure; `chartVegaSpec` and the three panel specs put `stillReportedNote(chart)` in the subtitle and halve
       the bar's fill opacity. **The sentence carries the finding and the mark only points at which bar it is about** --
       a figure is handed on without the run that made it, and this reader may not see a hatch at all. **Test first:**
       `tests/the-last-period-says-whether-it-is-complete.test.mjs`, written and failing on the missing export before
       any code, now 10 assertions green; 3,584 unit tests pass, `tsc` clean. Cases by period 0.16.0, Chart 0.38.0,
       both manual pages and the changelog written. **Left:** nothing for this item; the other ten consumers in the
       audit stay where item 3 put them.
    5. **PART DONE 2026-12-18. `inspector-13`**, configuration items and data viewers on the Inspector panel rather than
       in `Configure…`, which is the drift the practitioner saw and the reason the re-audit was commissioned.
       **Done: the story-map limb, which was the widest** -- it reached EVERY step's Inspector whenever a project wrote
       towards a story map, and wrote to project storage as each box was left. The panel now carries one sentence
       (`storyTakenSentence`) and `Story chapters…`; the form is the body of `#story-chapter-dialog`, a standard
       `openConfigDialog`, so it is drafted and applied. Three browser tests drive the dialog, one asserting the canvas
       carries no mark while it is open; the WCAG sweep runs axe over panel and dialog. Manual pages for the story map,
       Notes and Map rewritten.
       **Not done, and each for a stated reason rather than for want of time:**
       - **`table_input`, `point_input` and `study_area` fold into bespoke dialogs, not standard ones.** The audit's own
         recommendation 1 says so: *"Wrap `#table-dialog` in `openConfigDialog`"*. `#table-dialog` (≈1,500 lines, seven
         source tabs), `#area-dialog` (static in `index.html`) and `point_input`'s mixed
         `openInputEditor`/`openConfigDialog` are `inspector-17`, which this batch does not hold. `ConfigSections.tabs`
         -- the mechanism the recommendation names -- exists only inside `openConfigDialog`, so the fold cannot be
         written before the rewrap. And the five dialogs to fold in (`columns-dialog`, `data-quality-ui`,
         `edit-records-ui`, `source-dialog`, the dictionary viewer) are launched by the house pattern of **close, then
         open** (`src/data-quality-ui.ts:293`), never nested, so launching them from inside a configuration dialog
         would discard its draft. **Schedule with `inspector-17`**, as one piece of work.
       - **`point_input`'s inline records table is a practitioner's own request, not drift.** It answers 2026-10-15,
         quoted at the head of `tests/input-records.browser.mjs`: *"I cannot make sense of the green error dialog
         because I cannot see the columns against which rules are made."* Taking it off the panel reverses that, so it
         is the practitioner's to decide and not mine; `⤢ Quick look` shows the same rows, which is the alternative to
         put to them. **Asked, not acted on.**
       - **Post-run buttons** (`Download SVG`, `Save network file`, `Fetch the registers`) are acts on a result rather
         than configuration. The audit lists them under `inspector-13` and its recommendations do not ask for their
         removal; experiment 186's `act` section is where they would go if a dialog took them. **Left as they are,
         stated.**
    6. **Cleanup** (`cleanup-items-every-batch`): all four limbs closed.
       - **DONE 2026-12-17.** `validate:parity` read a working copy rather than the pin; see Tier 1 below, where it was
         promoted out of cleanup because a check that can report an agreement it did not verify makes every parity
         claim unfalsifiable.
       - **DONE 2026-12-17, and confirmed live 2026-12-18.** The lab's publishing gate ran only on
         `push: branches: [main]`, so a lab pull request got no checks. Lab PR #16 is the first to carry one: `build`
         **passed in 28m54s**, `deploy` skipped, which is the intended shape -- a pull request is checked and not
         published.
       - **DONE 2026-12-18.** `SQL-01`…`SQL-21` renamed to `sql-1`…`sql-21` ([[readable-finding-names]]), in
         [the SQL audit](docs/audits/widget_sql.md) and here, 62 references in all. The audit's first line records the
         rename, because commits and PR replies written before today name the old form.
       - **DONE 2026-12-18.** The TODO sweep, the previous one 2026-12-11: the 0.234 block read against the code as
         each item closed, items 2, 3, 4, 5, 6, 9, 13-17 and 19 brought up to date in the same pass, and item 6's own
         lab-gate limb corrected -- it was listed outstanding here while lab PR #15 had merged it on 2026-12-17.
    **Added 2026-12-17 from the PR #63 review**, which found four things and had three confirmed against the code and
    one fixed in the batch itself:
    7. **DONE 2026-12-17. `DesignOption.caveat` was doing two jobs, and the write-up got the wrong one.** Closed with
       `limitation?:` beside `sentence?:`, 235 strings drafted and read by the practitioner before any code changed
       (*"The text all look OK to me"*, on
       [the drafts](docs/drafts/study-design-limitations-2026-12-17.md)): 194 written out, 41 printing nothing, 6
       limitation limbs split out of a mixed caveat. Study design 0.12.0. Two of the four flagged questions were
       settled in the same pass -- `DA1.3` now says what is not stated, and `S9.2`/`S10.2` name Groseclose and
       Buckeridge 2017, resolved against `docs/research/study-design-decision-tree-2026-11-01.md`, which records that
       S8 to S10 are built from it. **A second reading by Gemini, 2026-12-17**, pasted in by the practitioner, was
       checked claim by claim against the code, and 20 of its fixes were taken: five more clearances print nothing
       (`X3.1`, `X6.1`, `S9.1`, `S10.1`, `BIB2.3`, each a restatement of what Methods already prints); `X4.4` no longer
       says intervals ARE wider, since `designEffect` lives only in `src/sample-size.ts` and no analysis step applies
       it; `C3.4` no longer claims counts are given above, having no count slot; `BIB1.2` no longer says biomedical
       coverage misses everything outside it, `BIB1` being `multi: true`; `E7.2` no longer asserts that a regression is
       reported; the instructions left in `X3.2` and `CC6.2` are gone; `BIB6.3` covers preprints as well as
       retractions, which is what BIB6 asks; `CC3.1` no longer tells a reader that a paper THIS PROJECT could not read
       is closed; `CS1.3` and `CS2.3` state the limit rather than restating the answer; and the three Knol prevalence
       counts in `CC1.3`, `CC2.3` and `CC3.5` are cut -- how often other studies left the question unclear suits the
       answerer and not a reader of this study -- which reverses part of what was approved and was reported as such.
       **Not taken, because they change behaviour rather than wording:** dropping `answerSentence`'s "so ‹reading› is
       not given" from Methods where a limitation now says it (a duplication across the two notes on the 52 "not sure"
       answers), and treating `CS3.1` as a stop alongside `A1.1`/`A1.2`. **STILL OPEN, and it is a behaviour question rather than a wording one:** `A1.1`, `A1.2`
       and `CS3.1` are answers that contradict the declared design, and `investigatorAllocated` already suppresses
       every limitation for the first two, so their drafted sentences are written but unreachable. Whether a report
       should be refused for those answers, rather than printed with a sentence saying the design does not fit, was
       asked and is not decided.
       The original entry, kept because commits and PR #63's reply name its figures:
       **`DesignOption.caveat` is doing two jobs, and the write-up gets the wrong one.** `refinementLimitations`
       (`src/study-design-questions.ts`) copies every chosen option's `caveat` into the report's Discussion as
       `fn: 'limitation'` (`src/run-epidemiology.ts:94`), but 159 authored `caveat` as the helper text beside a radio
       button. So an ordinary selection puts dialog navigation (`SRC.1` -> *"Brings the surveillance questions
       below"*), back-references to radio siblings the reader cannot see (`X5.2`, `E2.4`, `CS4.2` -> *"As above"*,
       *"None beyond CS2"*), positive clearances that are the absence of a limitation (`C1.1` -> *"No alignment
       caveat"*, `X1.1` -> *"Time order secure"*) and imperative prompts to the author (`S10.1` -> *"State it"*,
       `BIB2.3` -> *"Say which one each figure uses"*) into prose a reader meets as the study's limitations. Confirmed
       by reading every quoted caveat in the source. The fix is a `limitation?: string` beside `sentence?:`, so that
       what a radio button says and what the Discussion says stop being the same string. **MEASURED 2026-12-17, and
       the figure quoted before this was wrong**: the 53 questions hold **235 options, of which 221 carry a caveat**
       (52 of those on a "not sure" option), not the "~50" said earlier here, in the 2026-12-17 commits or in PR #63's
       review reply. Every one of the 235 was then read, 2026-12-17, and the second wrong guess here was that most
       caveats would survive the move unchanged: **none do**. A caveat is written to someone who has just read the
       question and clicked the option, so it omits its subject -- *"Recall bias"*, *"Left truncation"*, *"As above"*,
       *"State it"* -- and a report's reader has neither the question nor the option in front of them. The read gives
       **37 of 235 that should print nothing** (23 of them carrying a caveat today: 18 clearances, 2 dialog
       navigation, 1 statement about the report's own wording, 2 justifications for a choice; the other 14 already
       carry none), **7 that mix a clearance with a limitation and must be split** (`C1.4`, `X6.1`, `E1.2`, `S3.1`,
       `S11.1`, `BIB3.1`, `BIB4.1`), and **191 that need a written sentence**. Four further findings came out of the
       read and need a decision before the code changes: `A1.1`, `A1.2` and `CS3.1` tell the answerer to go back and
       change the declaration, so a report from those answers describes a design its own answers contradict;
       `S9.2` and `S10.2` cite *"same source"* and the citation has to be resolved before either can be printed;
       `DA1.3` carries no caveat where the other 52 "not sure" options do, which reads as an omission; and `CC1.3`,
       `CC2.3` and `CC3.5` print how often *other* studies leave the question unclear, which suits the answerer and
       sits oddly in a report about this study. A practitioner answering one cohort study meets about 9 of the 221,
       which is how many reach any single report. **I draft the limitation text and the practitioner reviews it** --
       decided 2026-12-17, when the practitioner replaced
       *"humans write the notes"* with *"agents draft notes, humans review"* (*"We will modify the humans writes notes
       to agents draft notes humans review rule since I have been asking you to draft notes"*), which is the wording
       `AGENTS.md` already carried. The earlier plan here -- ship the separation with only the already-serviceable
       caveats carrying a limitation, and leave the rest for the practitioner to write -- was made under the old rule
       and is withdrawn. **Draft every one and send them for review in a batch**, rather than shipping a report that
       silently omits a limitation where the old prose at least put something. The three kinds that must not survive
       as limitations: dialog navigation, back-references to options the reader cannot see, and imperative prompts to
       the author; a positive clearance (`C1.1`, *"No alignment caveat"*) emits nothing at all, which is the honest
       reading of an absent limitation. **Each string is drafted for whoever meets it where it renders** -- the
       practitioner, 2026-12-17: *"And agents tailor what they draft to the audience of the render targets."* A
       `caveat` is read by a practitioner looking at a radio button, mid-decision, with the other options in view; a
       limitation is read by somebody reading the study's Discussion, who cannot see the dialog and never will. That
       difference is the whole defect, and it is why one string cannot do both jobs however it is worded.
    8. **STILL OPEN after one re-run, and the reason is an ordering trap worth keeping.** Lab check
       `70-diagnostic-accuracy` is `computation-changed` in `widgets/parity-currency.json`: its digest covers
       `src/diagnostic-accuracy.ts` and `src/study-design.ts`, and this batch changed the second. PR #16 re-ran it and
       merged on 2026-12-18 (`519c0a81`), the ledger is updated, and check 69 is back to `current` -- but check 70 is
       not, because the fixture was exported at `c3c28bde` and item 4's `cb76f648` changed `src/study-design.ts`
       afterwards. **A lab re-run asked for mid-batch is re-opened by any later commit touching the files it
       measures.** So check 70 is re-run once more after 0.234 lands, with item 2's re-runs (01, 06, 19, 24 for proj4,
       05 for turf), and no lab re-run is asked for inside a batch that is still touching those files.
       **MOVED TO 0.235 on 2026-12-18**, asked as a timing question (*"Is it the right timing for the lab PR?"*) and
       answered with two reasons, the first of which was not known when this item was written.
       **One: check 70's second opinion cannot run.** `content/checks/check_70_diagnostic_accuracy.py:95` returned
       `{"status": "not available", "reason": "the browser kernel has no R"}` whenever R was absent, and `lab-3`
       recorded that the lab's `pages.yml` installed no R at all. So a re-run then re-ran a check whose epiR limb was
       missing and passed for that reason -- a green worth less than it looked. **Settled 2026-12-19, the other way:**
       `lab-3` retired the R arms rather than installing R, so check 70 now has no epiR limb to be missing. Its exact
       intervals are compared against statsmodels and scipy, both of which run in the browser kernel, and a re-run is
       no longer waiting on anything. This reason is spent; reason two below still stands on its own.
       **Two: the trap is still armed, and wider than when this item was written.** The digest covers
       `src/study-design.ts`, and 0.235 schedules at least two items that change Study design -- item 7's `A1.1`,
       `A1.2`, `CS3.1` behaviour decision, and item 28's prescribed-analyses decision. Exporting now re-opens the
       drift the moment either lands, which is this item's own finding applied to itself.
       **What is NOT moved:** item 2's five dependency re-runs (01, 06, 19, 24 for proj4, 05 for turf). They carry no
       `computation` block at all -- they are among the 67 `not-recorded` in `widgets/parity-currency.json` -- so
       nothing pins them to a file 0.235 will touch, and the bumps they check landed in `c3c28bde`, which is an
       ancestor of the green gate. Holding them only widens the window in which proj4 and turf moved and nothing
       independent checked the result. **They go now, as their own pull request, separately from check 70.**
       **And a caution for reading that pull request:** `validate:parity` will pass either way, because a widget used
       by an example and checked by no current-digest check reports "example only". The evidence is the lab's own
       result files and the separations they measure, not the validator.
    **Added 2026-12-18, from Gemini's review of the batch's eighteen commits.** Six findings, each checked against the
    code before anything was taken and each reproduced by a test written to fail first. Five were fixed in the batch
    (`late-pr-comments-fold-forward`); one is a finding rather than a fix:
    13. **DONE 2026-12-18.** `countTokens` wrote `''` where the step writes nothing. `evaluation.computedColumns`
        holds counted conclusions as well as computed ones (`src/rule-evaluation.ts:248`), so `evaluatedTable`
        declares the column numeric and `sqlRowsOf` loads an empty cell as NULL -- the same defect as `sql-20`, eight
        lines up in the same file, missed by the pass that fixed it. Apply ruleset 0.27.1.
    14. **DONE 2026-12-18.** The Notes plain-language cue called ordinary epidemiological prose subjectless: *"Mean
        age was 34 years."*, *"Sample size was 240."*, *"Weight was recorded for every child."*, *"Did the case
        definition change?"*, *"St. Ann had 12 cases."* and five more. Worse than a miss, because the cue is drawn
        under the practitioner's own writing box. A leading verb stem is read as a command only where a command's
        object follows it, a question names its subject whatever its word order, and an abbreviation's full stop no
        longer ends a sentence.
    15. **DONE 2026-12-18.** The walkthrough's query box was the third scrollable query and the only one left out of
        2026-12-17's keyboard fix, and a walk that makes no query drew an empty box under the note saying why.
        Relate a column 0.21.1, Append rows 0.10.1, Select rows 0.10.1, Total within groups 0.14.1.
    16. **DONE 2026-12-18.** **Run it** stood beside the step's own refusal. Where a column the rules name is absent,
        a setting has no number, or the JSON will not parse, Apply is blocked and the As SQL tab went on offering to
        compare the query with a table the step would never make. Both dialogs now say what to set first; the query
        stays, because reading it is part of understanding the refusal. Apply ruleset 0.27.1.
    17. **DONE 2026-12-18.** `sameRows` compared cells after `String(v).trim()`, so a query that trimmed text the step
        kept, or left `'   '` where the step wrote `''`, was reported as **The same table**.
    18. **NOT TAKEN, and recorded as `sql-21`** in [the SQL audit](docs/audits/widget_sql.md). The same review proposed
        comparing the two tables' columns positionally rather than as a set, which is right in principle. Tried, it
        turned a working example red: on Hagelloch's self-join the step's table has `case_ID` where its own query has
        `gender`, so Relate's generator and Relate's step order their columns differently. Enforcing it would make
        every Relate step report that its query does not make its table -- true of the order, misleading about the
        values -- which is a change to what a teaching surface says and is the practitioner's to decide. Today's
        behaviour is held by a test so the day it changes is deliberate.
    19. **DONE 2026-12-18. The practitioner chose B** (*"For item 19, B"*): a build whose modules have changed takes
        over at once, rather than the controlling worker serving its whole build until the update is accepted. A costs
        a click per cycle and lands on [[rapid-cycle-on-a-local-server]], which is what decided it.
        **What makes B safe is that the deletion moved, not the takeover.** `service-worker-4` of the 2026-12-02 review
        was not about taking over; it was about taking over AND deleting the cache an open page's running code asks
        for chunks from. So `install` ends in `skipWaiting`, and two things change with it: earlier builds are swept
        only while no page is open (`clients.matchAll`, `includeUncontrolled`), and a content-addressed chunk this
        build's cache lacks is looked for in the earlier builds' caches before the network. An **entry output** is
        never answered from another cache -- `entryNames: '[name]'` means its name is the same in every build, and
        answering one from elsewhere is the mixing this item began with. Four assertions in
        `tests/a-worker-serves-its-own-build.test.mjs`, each failing on the old worker; the policy-A test is rewritten
        and renamed `tests/an-update-takes-over-at-once.test.mjs`, and
        [the review](docs/audits/independent-review-2026-12-02.md) records the revision against `service-worker-4`.
        **And B moved what the notice has to compare.** The stale check read the SERVING build against the build on
        disk; under B the serving worker is the new one within seconds, so those two agree exactly when the page is
        still running the old code and there is something to say. It now compares the build the PAGE came from --
        `pageBuild`, the first answer a worker gave, because `build.mjs` bundles the application before it hashes the
        output and so cannot inject the hash into the bundle it is taken from -- and a takeover with no answer yet is
        itself the signal (`controllerChanged`).
        **Not established:** a browser left open on the application for weeks holds one extra build's files for as long
        as it stays open; the sweep waits for a moment with no page, which every ordinary start reaches.
        The first half, done earlier the same day: the mixing itself is fixed: `styles.css`
        is no longer in `ALWAYS_FRESH`, so the stylesheet comes from the same build's cache as the modules it styles.
        Nothing in its history asked for it to be fresh -- it is precached with `cache: 'reload'` like every other
        file, so a worker's cache always holds its own build's stylesheet. Held by
        `tests/the-stylesheet-goes-with-the-modules.test.mjs`, which reads the policy out of `src/sw.ts` and exercises
        it, and which fails on the old pattern. **And the notice is now where a toast cannot replace it:** the stale
        check compared VERSION NUMBERS, so a rebuild of the version in hand -- every build during a day's work, and
        exactly the practitioner's case -- said nothing at all. It now compares the serving build id with the build on
        disk, so the header reads `v0.234.0 · cached build` until it is acted on.
        **The decision as it stood before it was made, kept because the commits name it:** A navigation is answered
        network-first, so a page can be given a newer build's `index.html` over this build's modules. The two coherent
        policies pull opposite ways and each costs something:
        **(A) the controlling worker serves its whole build**, navigation included, and a new build arrives only when
        the update is accepted -- coherent, but it costs a click per cycle, which lands on
        [[rapid-cycle-on-a-local-server]]: the practitioner's 4199 is refreshed by script after every commit and would
        then show the previous build until the prompt is pressed; **(B) a build whose modules have changed takes over
        at once** -- coherent and no clicks, but it is what `service-worker-4` of the 2026-12-02 review fixed: taking
        over deletes the cache that open pages ask for chunks from. A third shape, serving every fixed-name module
        under `build/` network-first, keeps both freshness and coherence and pays a revalidation round trip per module
        used, which [[offline-is-a-planned-flow]] and a field laptop on a slow link argue against.
        The original entry:
        **Found 2026-12-18, not scheduled: a refresh can serve new CSS over old JavaScript.** `src/sw.ts` serves
        `index.html`, `sw.js`, `build/app.js` and `styles.css` network-first and every other built file cache-first,
        so a browser that has the application cached takes a new stylesheet while keeping the old modules. The
        practitioner met it the same day on the SQL clause colours: the new `--sql-clause` arrived, the old
        `sql-colours.js` went on emitting `sql-keyword` for `SELECT`, and the query looked less coloured than before
        rather than more. The update prompt exists (`src/app.ts:9295`) and was not noticed. Whether a build whose
        modules have changed should take over without being asked is a decision, not a fix.

    **Added 2026-12-17, from the practitioner at the interface rather than from the review:**
    9. **DONE 2026-12-18.** Each row of **Project → In no project** reads what that workflow occupies -- its
       `localStorage` entry plus every payload it references, the stable second reading the practitioner settled on --
       and the list states what it holds in all, computed over DISTINCT digests so it cannot exceed what the device
       holds. A checkbox per row and **Select all ‹n›** (the list is not paginated, so "all" is every row in it);
       **Delete ‹n› selected** confirms once, naming how many, up to twelve by name with "and ‹n› more" beyond that,
       and what the deletion would actually free -- `freedByDeleting`, which counts only payloads no surviving
       workflow references, and says so in words where that figure is zero. `deleteWorkflow` takes `{confirmed}` so
       the batch is not asked about twice. The arithmetic is `src/workflow-storage.ts`, pure and tested without a
       browser (`tests/what-a-workflow-occupies.test.mjs`, 5 tests, written failing first); the list is covered by a
       browser test in `tests/project-view.browser.mjs`. Checkbox 18 px, label 15 px (`practitioner-low-vision`).
       **And a defect found in the writing:** `unreferencedPayloads` read `params.dataRef` alone, so a payload held
       under any other reference -- `dictionaryRef`, `sourceRef`, `areaRef`, `searchRef`, `appraisalRef` -- was counted
       as referred to by no workflow and offered for removal while the workflow holding it still pointed at it. Both
       now read `payloadRefsOf`, which goes by the `Ref` suffix, so a seventh kind counts on the day it is written.
       The original entry:
       **The unfiled workflow list has no way to delete more than one at a time.** The practitioner, 2026-12-17, on a
       screenshot of **Project -> In no project** running to a screenful of chart-example workflows (*"Scatterplot: Did
       DTP1 coverage rise..."*, *"Strip Plot: How spread out were each facility's daily visits?"*, and more below the
       fold): *"This is a long list of space occupying workflows that could be deleted. I wish there was a select all
       option or check boxes to batch delete. We can tackle this in 0.234."* Today `renderUnfiledList`
       (`src/app.ts:7082`) draws one row per workflow with a single `Delete` button each (`:7102`), so clearing a
       screenful is a screenful of clicks. **Measure first**: how many unfiled workflows a practitioner actually
       accumulates, and how much device storage they hold -- the complaint names space, and whether that is the real
       cost or the clicking is, is a question the list can answer about itself ([[limits-are-discovered]] in spirit:
       report the figure, do not guess at a threshold).
       **What needs the practitioner before it is built**, because deleting is not undoable and the list already draws
       a careful distinction -- *"Deleting a project leaves its workflows here rather than destroying them"*:
       whether a batch delete confirms once with a count and the names, what **Select all** means when the list is
       longer than the window, and whether anything short of destruction (an archive, a hide) is wanted instead. Asked
       nothing yet; raised here so the decision is made before the interface is.
       **Decided 2026-12-17: each row shows the bytes it occupies** -- the practitioner: *"We can add bytes occupied
       to each row."* So the measurement is not a one-off before building; it is the feature. **What the number must
       mean has to be settled first, because a workflow does not own most of its bytes.** `save()`
       (`src/app.ts:663`) stores a DEHYDRATED workflow in `localStorage` under `workspaces[storageKey(workflow)]` and
       keeps the heavy parts -- rasters, street networks, large searches -- in the payload store by content digest
       (`src/payload-store.ts`, which already counts them: `heldPayloadBytes`, `notePayloadBytes`). A digest is shared
       by every workflow that references it, so three numbers are all defensible and only one answers the question the
       practitioner asked: the row's own `localStorage` entry (small, and misleadingly so); that plus every payload it
       references (double-counts across rows, and the column will not sum to what the device holds); or **what
       deleting this row would actually free** -- its own entry plus only those payloads no other workflow references.
       **Settled 2026-12-17: the row reads the total the workflow occupies** -- the practitioner: *"The bytes reading
       then should be total storage?"* -- which is the second reading, and it follows a principle this application
       settled on 2026-10-21 rather than a fresh preference. The storage indicator faced the same split when the
       practitioner asked *"That's for local storage, what about IndexedDB?"*, and the answer recorded at
       `src/app.ts:6938` is **two different quantities, reported as two**, never merged into one figure:
       `storageUsedBytes()` for the workspace store and `payloadStoreBytes()` for the payloads. So the row states what
       the workflow occupies -- its `localStorage` entry plus the payloads it references -- and that figure is stable,
       meaning it does not change when an unrelated workflow is deleted.
       **What deleting frees belongs at the delete, not in the list.** A shared digest means a row holding a 200 MB
       raster can free nothing, and that is worth saying once, at the confirmation, where it is actionable -- not as a
       0 in a column headed with the bytes occupied, where it would read as a defect.
       **The trap to avoid when the list totals itself:** summing the rows double-counts every shared payload, so a
       total over the list is computed across DISTINCT digests or it will exceed what the device holds. State units as
       the file sizes are stated elsewhere, and no commentary in the UI beyond the figures
       (`no-commentary-in-the-ui`).
       Surfaces this touches, per `widget-gaps-are-not-experiments` and `ui-friction-placement-and-semantics`: the
       Project view only -- this is not a widget, so no Inspector, manual page or walkthrough is owed, but the
       checkbox and its label must meet >=14 px and WCAG AA (`practitioner-low-vision`).
    **FOUNDATIONS FIRST, ordered 2026-12-17** (the practitioner: *"Let's prioritize foundational issues."*). The ten
    items above keep their numbers, because commits and PR #63's review reply name them; this is the order they are
    worked in. Sorted against `efficiency-and-effectiveness-first` -- speed, fewer calls, less memory, right results,
    measured before and after -- with a row added to
    [the gains audit](docs/audits/efficiency-and-effectiveness-gains.md) for each.
    **Tier 1, the foundations: a wrong number, or a check that cannot be trusted to find one.**
    - **Item 1** (`sqlRowsOf` carries `numericKeys`). The only item that changes a number IN A RUN rather than in a
      panel. First, and nothing moves ahead of it.
    - **DONE 2026-12-17. Item 6's parity limb** (`validate:parity` read a working copy, not the pin). The digest
      check meant content was safe; what it could not catch was a result file present in the clone and ABSENT FROM
      THE PIN -- a lab check written but unpushed, or pushed but unpinned -- where the digest matches, the check
      passes, and the ledger records parity against a commit that does not hold the evidence. Now read with
      `git show <pin>:<path>` (`scripts/lab-source.mjs`), so a local pass and a CI pass mean the same thing;
      `--working-copy` still reads the clone and says so in every line that names the lab. 78 entries verified
      against the pin. A check that can report an
      agreement it did not verify makes every parity claim unfalsifiable, including the ones already made. Promoted out
      of Cleanup, where it was filed as housekeeping and is not.
    - **DONE, and confirmed working 2026-12-18. Item 6's lab-gate limb.** Fixed in the lab by PR #15, merged
      2026-12-17 (`69d8a9a`, which carries `0c439a0` *"Publishing is guarded on the ref, and the ontology step stops
      claiming to check the ontology"*). Found still listed as outstanding here on 2026-12-18 and checked against the
      lab: the fix is on `main`. **First live evidence the same day:** lab PR #16, opened for the re-runs below,
      received a `build` check on open -- which under the old `on: push: branches: [main]` trigger it would not have.
      ~~**Item 6's lab-gate limb** (the publishing gate runs only `on: push: branches: [main]`, so a lab pull request
      gets no checks). Same class: the lab is where "agrees" is established, and its own PRs are unchecked.~~
    - **Item 7** (`DesignOption.caveat` reaching Discussion). Wrong content in a report a practitioner publishes, which
      is "right results" for the write-up.
    - **RE-RUN 2026-12-18, awaiting the lab PR. Item 8**, and item 2's group turned out to need the same PR.
      [Lab PR #16](https://github.com/fieldwork-app/validation-lab/pull/16) re-runs **both** entries the currency
      ledger reports as `computation-changed`: `two_by_two 70-diagnostic-accuracy`, whose digest covers
      `src/study-design.ts` that item 7 changed, and `measure_distance 69-road-times-osmnx`, whose digest covers
      `src/street-engine.ts` and `src/street-routes.ts`, last changed on 2026-12-14 after the check ran on 2026-12-13.
      There was no open lab PR to fold these into, so this one was opened for them.
      **Both still agree, and nothing moved.** Re-exported both fixtures from 0.234.0 and ran both checks: in each
      fixture the only fields that changed were the application version, the export timestamp, the integrity hash over
      those and the computation digest, and in each result the only fields that changed were the fixture's version,
      the two digests and `ranAt`. **Not one measured figure moved in either check.** So the edits under those digests
      do not reach anything either check measures -- which is precisely what a digest cannot establish and a re-run
      can. Check 70: eight tables, 32 figures, with epiR 2.0.91 answering for every exact interval (locally, where R
      is installed -- in CI it would record `not available` and pass, which is `lab-3`, the first item of 0.235).
      Check 69: 15 matching probes agree, 76 segments, worst length 2.0e-12 relative, 2 s at the four segments
      entering a signal and none elsewhere. No notebook, criterion or tolerance changed.
      **MERGED 2026-12-18 as `519c0a81`, and the ledger is updated.** The pin moved from `c3c0684691f7` to the merge
      commit and both entries took the new result digests and `ranAt` (`91890828653c` and `37f30d866678`), with
      `computation.sha256` copied from the merged fixtures (`0a67f16ae5ed`, `faa01fca8857`). `coversRelease` and
      `measured` were checked and are unchanged: the widgets are still at 0.13.0 and 0.10.0, and the new results carry
      the same figures -- 15 probes, 8 rule findings, 76 segments, 4 signal segments, 3 journeys; 8 cases, 0
      divergences, `agreesWithEpiR` true 19 times and false none. `validate:parity` verifies all 78 entries against
      the pinned commit.
      **AND CHECK 70 WENT STRAIGHT BACK TO `computation-changed`, by this batch's own hand.** Check 69 is `current`.
      Check 70's digest covers `src/study-design.ts`, and **item 4 changed that file three commits later**: the lab's
      fixture was exported at `c3c28bde`, whose digest is the `faa01fca8857` recorded, and `cb76f648` (S4) makes it
      `b6e55dcae106`. Verified by recomputing at both commits. So the re-run closed the drift that existed when it
      started and the batch re-opened it while it ran. **The lesson is the ordering, not the digest**: a lab re-run
      asked for mid-batch is re-opened by any later commit touching the files it measures, so the re-run belongs after
      the batch lands, not inside it. Item 8 therefore stays open and needs one more re-run of check 70, after 0.234.
      ~~**Item 8** (check `70-diagnostic-accuracy` back to `current`). Ledger currency; cheap, and it is evidence.~~
    - **DONE as a batch item, item 12: do the notes Fieldwork writes read to the audience they are printed for?**
      Marked 2026-12-18, when I had listed its audit's next-pass task 2 as an open 0.234 item and the practitioner
      corrected it: the batch item is the audit question, the audit answers it, and three of the four next-pass tasks
      were done on top (1, the corpus measured at 195 strings; 3, the settings-sentence family confined to the panel
      with a test; 4, the plain-language standard, for story maps). **Task 2 is a finding that now belongs to no
      batch**, which is the shape AGENTS.md names as the failure the directions register exists to catch, so it is
      scheduled below rather than left in a next-pass list.
      **How it closed, which is the part worth keeping** (the practitioner, 2026-12-18: *"Isn't item 12 what I
      reviewed and what Gemini provided feedback on?"* -- it is): the audit was read and its instrument built on the
      practitioner's own direction (*"Build it (note metrics) as a subtle cue under text field"*), and then **item 14
      is Gemini's review of that instrument** -- the cue called ordinary epidemiological prose subjectless (*"Mean
      age was 34 years."*, *"St. Ann had 12 cases."*), which is worse than a miss because it is drawn under the
      practitioner's own writing box, and it was repaired in the same batch. So item 12 passed two reviews and a
      repair, which is the whole of what a batch item owes.
      **And the repair came first, checked rather than assumed:** `44ba649f` (the `ABBREVIATIONS` rejoin and the
      command-object rule) is an ancestor of `2939ff58` (the 195-string measurement), so the 195 and the 115 were
      measured with the repaired cue and item 33 below is scheduled against sound figures. Raised by the
      practitioner on 2026-12-17 off the back of item 7 (*"So do we need an audit of the notes both machines and
      authored? Because I suspect that the notes are also unreadable by target audience"*), scope agreed the same
      day. First pass done and in [the audit](docs/audits/notes-audience-2026-12-17.md). What it found: item 7's
      defect is not local to the study-design caveats. `src/core.ts:1996` republishes a step's receipt `method`
      string verbatim as a Methods note in a product, and **67 of 80 step types** can reach it -- one string
      serving the run record and a publication's Methods section, which is the same two-audience shape as the
      caveat serving the dialog and the Discussion. Of the **52 note-bearing `method:` strings** in `src/`, 18 open
      with no finite verb and 17 carry a settings-recap semicolon against 13 written as complete sentences, so
      roughly half are in the receipt's register. It also found the counter-evidence: `src/convex-hull.ts:80-85`
      and `machinedNotes` (`src/relate-table.ts:861`) are good Methods prose, and the latter's comments record
      being checked by printing it on real data. So the defect is unevenness, not incapacity.
      **Next pass, begun 2026-12-18.** Task 3 is **done: the `*SettingsSentence` family reaches only the Inspector** --
      eleven members, each declared in a `*-ui.ts` panel module and named by no other module, held by
      `tests/a-settings-sentence-is-for-the-panel.test.mjs`, which reads the family out of the source and was
      confirmed to fail while a reference stood in `src/run-tables.ts`. Task 1's instrument needed two repairs before
      it read anything true, both recorded as `notes-10`: `--all-workflows` was taking the workspace bar's list at
      `html[data-ready]`, which is not the example being open, so it read **Hagelloch's** workflows under MERS's
      heading and timed out on each. And the sweep's shape is now a measurement rather than a guess -- on MERS's ten
      workflows, 88 distinct notes, **76 in every one** and **82 of 88 in the workflow the example opens on**, because
      the probe presses `[data-run-pending]` and one view assembles most of the write-up. So task 1 runs one workflow
      an example across all 21, at a tenth of the cost for six notes of 88.
      **Task 1 is done, 2026-12-18, and it sizes task 2** (`notes-11`): 21 examples attempted, **15 read**, 758 notes,
      of which **236 are `Methods / machined / method` -- 195 distinct texts from 14 examples**, median 44 words.
      **So the corpus is 195 strings and not 52**, nearly four times the census, which is `notes-8`'s point measured.
      Six examples were not read and that is a gap in the measurement rather than a result about them: five timed out
      running at 300 s (four are the raster and long-series examples, whose runs are network-bound) and the charts
      example did not open, so 195 is a floor and raster sampling is under-represented.
      **Two findings from the mechanical readings.** No method string instructs the author -- **0 of 195** -- so the
      question that caught `S10.1` among the caveats finds nothing here, and the two corpora fail differently. And the
      house shorthand `notes-6`'s cue was built to catch appears in **2 of 195**. Of the rest: 34 open lower case, 58
      end without a full stop, 50 carry a sentence with no subject found, 24 carry back-reference words, and **80 are
      clean on all six**.
      **`kept Y of Ill` is a step type, not a string.** `notes-8` singled it out; the run shows **28 distinct
      `kept …` / `left out …` strings printed 43 times across 9 of the 14 examples read**, each four to eleven words,
      lower case, no subject, a raw cell value and a raw column name with neither glossed. **Select rows by value is
      the largest contributor to the 115** that fail at least one reading, with 33, ahead of Apply ruleset (23), Total
      within groups (22) and Rate with a denominator (18) -- and its 28 are one shape that could be rewritten once
      rather than judged 28 times.
      **Task 2 is scheduled, not rushed:** 115 strings need a human read, and by `agents-draft-notes-humans-review`
      my read is a draft the practitioner reviews, so it does not belong in the last hour of a batch.
      **Task 4 answered for one surface on 2026-12-18**, on the practitioner's *"For plain language let's start with
      story maps"*: [`plain-language-story-maps-2026-12-18.md`](docs/audits/plain-language-story-maps-2026-12-18.md).
      ISO 24495-1 is ruled out as paywalled (CHF 135) under `open-evidence-only`; the **CDC Clear Communication
      Index** -- open, 20 items in four parts, OADC recommending 90 of 100 with two agreeing reviewers -- is the
      candidate, as a reviewer's instrument and never a gate. Measured all 138 authored strings in the five examples
      that carry a story map (12,642 words, 593 sentences): **21.3 words a sentence against the machined notes' 6 to
      7**, so the two surfaces fail in opposite directions; **zero house shorthand**; and the note cue, pointed at a
      story map unchanged, is **wrong 42 times out of 42** -- 7 chapter titles, 7 references, 11 noun-phrase
      headings, 3 statistics lines, 1 misread, and 13 imperatives that are correct on a surface whose reader is the
      person addressed. So the cue is NOT added to the story map's two writing boxes until the reading knows what
      kind of string it has. **Still open for the practitioner:** whether a sentence length matters to them, and
      whether a full Index review of one finished story map is worth an afternoon.
      **Plain language added to the scope the same day** (*"Also plain language"*) and measured as
      a second axis: both corpora are already SHORT -- a median of 6 to 7 words a sentence, 2 sentences of 338 over
      25 words -- so shortness is the defect and not the remedy, and writing these for a reader makes them longer.
      A fifth of all words run to three or more syllables in both. Of the specialist terms, most are standard
      (`Dijkstra`, `Voronoi`, `WGS84`, `Moran`, `H3`) and are right for a peer reading Methods and wrong for a
      trainee reading the Inspector, which argues for the same one-string-per-audience split rather than a
      vocabulary rule; what fails on both surfaces is house shorthand that exists nowhere else -- `D1+D2+D3
      buffered`, `partial edges`, `finite reporting envelope`, `minimum occupancy`, `blocking columns`. ~~**Open:**
      whether a published plain-language standard applies and to which surface~~ -- **settled for story maps on
      2026-12-18** (above); "plain and short" is still the rule on every other surface.
      **Built the same day, on the practitioner's *"Build it (note metrics) as a subtle cue under text field"*:**
      `src/note-plain-language.ts` and a line under the writing box in the note dialog, reporting the two findings
      above and scoring neither -- sentences in which no subject was found, quoted back, and house shorthand matched
      against the six terms named here. **No length is measured**, because notes-5 found a length meter would have
      scored all 221 caveats excellent. **Specialist terms are not counted**, because that turns on who the Inspector's
      reader is, which is open. Checked against this audit's own corpora: a subjectless sentence in 85 of the 221
      caveats and in 18 of the 63 method strings, house shorthand in 4 -- the same four source sites. It reports less
      than the hand read did and says so: a plural noun in `-s` supplies a finite verb that is not there, so
      *"Partial edges."* is missed, and both misses are tested as known. It cannot refuse a save, set a threshold or
      rewrite a word. Recorded as notes-6 in the audit.
    - **MEASURED 2026-12-17, item 11, and it found a defect.** In
      [the gating audit](docs/audits/gating-audit.md#measured-2026-12-17-what-a-gate-costs-and-how-often-it-goes-red-by-itself),
      from 39 gate logs and the JUnit report of a full run. The browser suite is 87.9 minutes of test time over 435
      files and 1,016 tests; at six workers the longest-first packing reaches the perfect split exactly, so no
      reordering saves anything, and the 1.8 minutes between the 14.7-minute bound and the 16.5 observed is per-worker
      startup. **Parallelism runs out at about eleven workers**: past that the longest file binds and the suite cannot
      finish under 8.7 minutes on any number of cores, which is a measured ceiling and not a chosen one. 8 of 32
      recorded runs were red on one browser test. **The eighth was not a flake**: the same `a11y-scan-recent-widgets`
      red that this item cited as evidence of flakiness was `scrollable-region-focusable` on `.sql-equivalent`, a
      query that scrolls and could not be focused, fixed in the same batch with two unit tests written to fail in its
      place. So a test that passes on re-run is not thereby a flake, and counting it as one hid a serious
      accessibility defect for five days. Nothing was capped, retried or re-worked: `no-limits-without-decision`, and
      the three options the figures support are stated in the audit with their costs, for the practitioner.
      The item as raised:
      **The gate's own cost and flake rate, measured.** Not previously an item; raised here because it
      meets the practitioner's own test. Two gates went red in one session from parallel load, each on a different test
      (`a-reload-shows-the-last-run`, then `geotiff-sheet`), each passing clean on re-run; `geotiff-sheet` took 12.3 s
      under load against **2.2 s alone, 5.6x**. Each gate is ~16.5 min and a red one costs another. **Measure before
      proposing anything**: per-file durations, what the parallelism actually buys, and the flake rate across this
      session's runs -- `a11y-scan` at 8.7 min, `brazil-dengue-from-scratch` at 8.0 min and `sea-level-from-scratch`
      at 6.1 min are where the time is, and Playwright itself prints the advice. No cap, timeout or shard count is
      chosen without the practitioner (`no-limits-without-decision`), and a measured ceiling is a finding, not a
      number to pick (`limits-are-discovered`).
    **Tier 2, the decision that sets other items' cost.**
    - **CLOSED 2026-12-18 without costing anything: it was already decided on 2026-10-28.** Item 3 asked whether a
      declaration reaches a step by port or as a property of the workflow. The directions register answers both halves
      -- a workflow field was sunk by the D5 objection, and the settled mechanism is *"Walk upstream only, and refuse
      where two designs are upstream of one computation rather than picking"*. So item 4 and the other eleven
      opportunities cost one upstream walk written once, not eleven ports. See item 3 above.
      ~~**Item 3** (a declaration reaches a step by port, or as a property of the workflow). Settling it decides what
      item 4 and the other eleven study-design opportunities cost, so it comes before any of them -- but after Tier 1,
      because it changes no number that is wrong today.~~
    **Tier 3, feature and surface work, in this order:** item 4 (`S4`), ~~item 2 (the dependency group, with its lab
    re-runs)~~ **done 2026-12-18, lab re-runs outstanding**, item 9 (the unfiled list's bytes and batch delete),
    item 5 (`inspector-13`), item 10 (the three widgets' revisit), and item 6's remaining cleanup (the TODO sweep, the
    `sql-1` -> `sql-1` rename).
    **Owed before any of it, and tiny:** 0.233.0 is published and its CHANGELOG heading still reads
    *"0.233.0 -- In development"*, so the live application tells a practitioner this version is unreleased. Set the
    date on the 0.234 branch's first commit. Found 2026-12-17 when verifying the live assets after the merge.
    10. **DONE 2026-12-18. The three widgets outside `STANDARD_INSPECTOR` get a deeper look, and the question is wider
       than the Inspector.** The revisit's answer is **keep all three**, and the standardisation that follows was
       carried out in the same pass. The audit is
       [the three widgets outside the standard](docs/audits/three-widgets-outside-the-standard-2026-12-18.md).
       What was found: each is a distinct spatial operation nothing else performs (`keep-1`), in a small module — 52,
       92 and 137 lines — with unit tests that pass, 21 of them across Combined area and Fill interior gaps (`keep-2`).
       So none of the three is a candidate for retirement, and `remove-now-notice-later` was not reached.
       What was done: all three on the standard Inspector with a preview beside its settings in an `openConfigDialog`
       dialog, the code in `src/area-steps-ui.ts` rather than `app.ts`; `point_grid` given the `label` it lacked
       (optional in `src/types.ts`, filled by `validateWorkflow`, default `'Point grid'`); manual pages for
       `fill_interior_gaps` and `point_grid`; release notes to 0.3.0, 0.2.0 and 0.4.0.
       **What is still open, and is the substance of the original finding:** `gap-1`, no worked example instantiates
       any of the three, so **D10 stays unmet** — verified by hand against the four examples `usage:widgets` could not
       load, none of which names these node types. Standardising them does not close it;
       `examples-teach-widget-features` does, and `widgets-not-configured-for-examples` says the example changes and
       the widget does not. Also `gap-2`: `point_grid`'s only evidence is `shared-samples`, which pins the widget to
       the function rather than testing spacing, containment or a degenerate area. Both carried in
       [widget features exercised](docs/audits/widget-features-exercised.md).
       **The record of how this entry got here.** The practitioner, 2026-12-17: *"Those three widgets need a deeper
       dive look and revisit."* This **reversed what this entry said hours earlier** -- that `fill_interior_gaps`,
       `point_grid` and `summarize_combined_area` had been outside the standard through two audits without obstructing anybody, so they
       were a finding and not yet work. Withdrawn; the practitioner asked for the revisit.
       **What the first look found**, before any dive, and it was not mainly about the Inspector (all of it as it
       stood on 2026-12-17; the audit records what became of each):
       - All three are **classified `standard`** in `widgets/classification.json`, so none is retired and
         `no-standardizing-retired-widgets` does not exclude them.
       - All three are in `npm run usage:widgets`'s **"never instantiated by any example (28)"**, so **D10 is unmet**
         for each -- the audit procedure's requirement that some example instantiate the widget.
       - None of the three has a manual page in `docs/widgets/`.
       - `point_grid` has **no `label` param at all** (`{type:'point_grid',params:{spacingM:250}}`, `src/app.ts:2522`),
         where every standardised widget carries one. The standard Inspector opens with Name, and this widget has no
         name to show -- which is a plausible reason it was never moved, and is a code fact rather than an oversight.
         `describe()` (`src/app.ts:1824`) subtitles it *"Demonstration points"*.
       So the revisit asked whether each **earned** standardisation or whether the honest finding is that an unexercised,
       undocumented widget should be reconsidered entirely. Both endings are open and neither is assumed:
       `retirement-is-an-audit-result` puts a retirement in `docs/audits/`, never in an experiment, and
       `remove-now-notice-later` governs the regime. Where the answer is keep, `standardize-widgets-when-touched`
       carries its Inspector, dialog, manual page and the code out of `app.ts` in the same pass, and
       `examine-widgets-before-proposing` applies to any replacement. Note *deeper dive* here is the practitioner's
       plain words and **not** the Dive Deeper notebooks, which are separate and deferred.
  - **0.235, merged 2026-12-22** as [PR #65](https://github.com/fieldwork-app/fieldwork/pull/65), 65 commits, the gate on
    `f19509ee` green (1,036 passed, 17 skipped) and the Pages deploy succeeded. Opened 2026-12-18 (the practitioner, on the five documents admitted that day: *"We will schedule the
    research and audit actions for 0.235"*). **This batch is where the four audits and the FHIR research note become
    work.** The documents are
    [data types](docs/audits/data_types_audit.md), [UI/UX and low vision](docs/audits/ui_ux_audit.md),
    [pedagogy](docs/audits/pedagogy_audit.md), [biostatistics and the lab](docs/audits/statistical_rigor_audit.md) and
    [FHIR field collection](docs/research/fhir-field-collection-and-resource-optimization-2026-12-17.md). Each was read
    claim by claim before admission: 198 code citations resolve, and the corrections a second reader made are recorded
    in the documents themselves and in `ebf6aa75`. **Nothing below is a new finding**; every line points at a finding
    already written down, so the audits stay the record and this list stays the schedule.
    Ordered by `efficiency-and-effectiveness-first` -- right results before surfaces, with a measure before and after
    in [the gains audit](docs/audits/efficiency-and-effectiveness-gains.md) for anything that claims one. A few items
    are cleanup, per `cleanup-items-every-batch`.
    **Tier 1 -- a wrong number, or a check that cannot find one.**
    1. ~~**`lab-3`: the lab's R oracles have never run in CI.**~~ **DONE 2026-12-19, by retiring the oracles instead.**
       The item was built first as written -- PR #18 installed R in `pages.yml` through `r-lib/actions`, added
       `scripts/check_oracles.py` as a gate, and went green, R installing in about two minutes rather than the twenty
       this item's source had guessed. Review of that PR then found a real silent-failure gap (checks `76`, `77` and
       `78` passed `agrees: True` when a loaded R package failed at run time; measured, and fixed, before the PR was
       closed). But the practitioner read the whole thing as drift: **the lab is Python in JupyterLite, and R was
       never in that picture.** It is not: `README.md:3` says the lab recomputes "in Python", and
       `check_65_metafor.py` already stated the rule that an R package's figures are held rather than run.
       Three findings settled it. **No check needed R** -- all nine already computed the same quantities in Python,
       and where no library offered one the check wrote it from the published source, which is a stronger independent
       reading than a second package. **No reader ever saw an R answer** -- every arm opened with
       `if sys.platform == "emscripten"` and returned "the browser kernel has no R", so the oracle existed for CI and
       a maintainer's laptop and for nobody on the published site. **R in the browser is feasible and mispriced** --
       r-wasm carries WASM builds of all five, but the five come to 226 MB of packages (`epiR` 94, `bibliometrix`
       190) on an 11.6 MB runtime, and `bibliometrix` cannot be installed at all.
       So the nine `.R` helpers, the held figures file and every `Rscript` call are gone; nine checks validate in
       Python alone and all 76 notebooks pass; PR #18 was closed unmerged; seven notebooks were renamed. What each
       package established is kept as a dated record in its notebook -- including the two findings that justified
       asking (epiR caught check 71's rounding defect, metafor showed its own quadrature falling short in 65) -- and
       **what was given up is written down too**: check 58 lost epiR's independent route to Greenland and Robins'
       variance, and metafor's was the only reading of Breslow-Day's stratum rule that was not by construction.
       Recorded in `docs/audits/r-oracles-retired-from-the-lab.md`.
       *(This item also carried an inventory error, now moot: it said seven helpers over nine files, listed 65 --
       which held figures and called no R at run time -- and omitted 73 and 78, which did.)*
    1b. **`lab-5`: two lab fixtures are never verified, and five notebooks show a result before a tolerance.**
       Found 2026-12-19 by writing `check_charter.py` (item 1), and listed there as dated gaps rather than hidden, so
       the gate reports them every run without failing on them. Two are fixture work in **this** repository:
       `ruleset-outreach-criteria-001`, `ruleset-access-review-001` and `ruleset-nb06-evidence-001` declare
       `integrity.algorithm` `"sha-256"`, the name the lab superseded on 2026-10-11, so `load_fixture` rejects them and
       `check_23_rulesets` reads all three with no digest at all; and `rate-ratio-snow-001` declares no `integrity`
       field, so `check_27_rate_ratio` takes a digest over the file's bytes and never compares it -- a rule
       `checks/fixtures.py` documents as unworkable, JupyterLite re-serialising a `.json` so the bytes are not the
       file's. **Re-export all four from `scripts/export-validation-fixture.mjs` under `sha256-canonical-json`**, then
       switch both checks to `load_fixture` and delete their entries from the gate's gap list. `check_34_points_from_xy`
       was the same defect and is already fixed, with a tampered fixture proved rejected, so the shape is known.
       The five notebooks (`70` to `74`) state their criteria in the check module's docstring but not in the notebook
       before the comparison cell, which is what README's rule names: a reader of the published notebook is shown a
       verdict before a tolerance. By lab PR; I do not merge.
       **Two more, found the same day** when the gate gained three rules (lab PR #19, third commit). ~~The first, a
       practitioner decision: check 53's held `surveillance` figures in `detect-unusual-counts-001`.~~ **DONE
       2026-12-19**, retired on the practitioner's "no more R lingering", with every other trace of R in the lab, in
       PR #19's fourth commit; see `docs/audits/r-oracles-retired-from-the-lab.md`, "The second pass". The second is mine: eight
       results keep their tolerance as an inline literal, so the tuning rule cannot see it -- `check-02-clip`, which
       records a disagreement now, then 23, 71, 72, 73, 75, 76 and 77. 73 and 76 were found by Gemini's review of PR
       #19 (fifth commit): their constants are a reporting radius and gene coordinates, not tolerances. Give each a
       `criterion` field or its tolerance a constant named as one; the gate names them every run. `rate-ratio-snow-001` is also listed under fixture sections (`id`
       where every other says `fixtureId`), and the re-export above clears it.
       **DONE 2026-12-19: PR #19 merged as `f48afe5`, and the pin moved there.** The eleven entries now state what the
       lab's results at the pin record, with no R; 15 results refreshed, all agreeing; checks 53 and 64 carry their
       `computation` digests with the files they name. `validate:parity`, `validate:lab-notebooks` and `check:fast`
       pass. The plan as written:
       **When PR #19 merges, move the lab pin and refresh `widgets/parity.json` in the same pass** (push, then pin,
       then build). Eleven entries still name R in `external`, `criterion` or `measured` -- 33, 53, 58, 65, 70, 71, 72,
       73, 76, 77, 78 -- and their `sha256` and `ranAt` describe the pinned results, which is why they cannot change
       before the pin does. Check 53's entry moves `coversRelease` 0.3.0 to 0.5.1, and check 64's 0.11.0 to 0.11.3,
       both fixtures re-exported with a `computation` digest.
       The same pass renames seven `notebook` fields to PR #19's names -- 65, 70, 71, 72, 73, 76, 78 lose their R
       package from the file name. Renamed before the pin once (834f3f3d) and the pre-push gate refused it:
       `validate:lab-notebooks` reads the notebook at the PINNED commit, where only the old names exist.
    2. **`lab-4`: the parity ledger's two drifts, stated as two.** `51` of `78` entries sit behind `currentVersion`
       and `67` of `78` carry no `computation` digest -- different conditions with different counts, which the first
       draft of the audit merged. Backfill digests as fixtures are refreshed, and add the lab check `donut_geomask`
       has never had (`20` of `65` live widgets have no parity entry; most are inputs or outputs, this one is a
       stochastic geoprivacy transformation).
    3. **`stat-1`: `designEffect` reaches nothing that estimates.** It lives only in `src/sample-size.ts` and
       `src/sample-size-ui.ts`; no analysis step applies it, so every interval outside the time-series GLM is an
       i.i.d. interval. Already half-recorded: 0.234 item 7 cut `X4.4`'s claim that intervals ARE wider for exactly
       this reason. Decide whether a declared design effect reaches `two_by_two`, `rate` and `regression`, or whether
       the honest answer is that it does not and the surfaces say so.
       **Decided 2026-12-19: C**, intervals computed from the weights, strata and clusters themselves (*"C"*, over
       saying so (A) or one declared design effect (B)). The audit's remedy is the plan: survey-design roles (`weight`,
       `stratum`, `cluster`), Taylor linearisation with clusters taken as drawn with replacement, t on clusters minus
       strata degrees of freedom, and the design effect reported beside each estimate. In order: the roles in Describe
       columns…, carried forward with the table; `rate` and `descriptive_statistics` (weighted proportion and mean);
       `two_by_two` (risk ratio, odds ratio, risk difference); `regression` (the stratified cluster sandwich in the
       kernel, beside HAC); then Study design X6.1, which until then adds the limitation that Fieldwork's intervals are
       unadjusted. Data and the lab's reference are [`data-2`](docs/audits/data_types_audit.md)'s: NHANES (public
       domain) or the MSF/LSHTM vaccination cluster survey on Zenodo (CC BY 4.0), against `samplics`. Ask before
       downloading either. Four choices are the practitioner's, proposed 2026-12-19: a stratum with one cluster
       (centre on the overall mean and flag it; or merge with a named stratum; or no interval); a proportion near 0 or
       1 (Korn and Graubard; or the logit scale); finite population correction (left out at first); where the design is
       declared (roles in Describe columns…; or a setting on each estimator). The method's standard references are not
       open; open accounts are still to be found. A project of its own, not a 0.235 item. The dated record goes in each
       widget's manual page History as it is built.
    4. **`stat-9`: islands are wired to their nearest neighbour in silence.** `kernel/src/moran.rs` connects every
       island to its nearest polygon with `w_ij = 1.0`, which is a modelling choice the result does not state.
       **Checked 2026-12-19: it does state it**, in the sentence (each island named), the receipt, the method and the
       manual page, since 0.1.0; the audit carries the correction. Experiment 247 set the rule for 0.219. Left: whether
       to offer leaving islands out as well as giving them the nearest (the audit's remedy), the practitioner's call.
       **Built 2026-12-19** (*"Add"*): Spatial autocorrelation 0.5.0, nearest by default, leave out in Configure…; lab
       check 63 tests it in [lab PR #20](https://github.com/fieldwork-app/validation-lab/pull/20). **Merged
       2026-12-19 as `1dbf651`; the pin moved there and check 63's entry covers 0.5.0**: eight cases, 696 figures,
       all agreeing, three with islands left out.
       The audit's other half, direct and indirect age standardisation in `rate`, is `data-2`'s and waits with it.
    5. **`stat-3` and `stat-5`: multiplicity and equidispersion.** LISA maps and `fitEachExposure` screening report
       unadjusted `p`; `Regression`'s Poisson default is `errors: 'model'`. Both are "right results" and both are
       reported rather than refused (`diagnose-never-refuse-data`).
       **Checked 2026-12-19.** `stat-3`'s multiplicity is unadjusted but not silent: the LISA sentence says *"of N
       areas tested one by one; about X would be labelled by chance alone"*, and the screening sentence ends *"none
       adjusted for the number of comparisons"* -- experiment 161 recorded it as a limitation, stated. The audit
       carries the correction. `stat-5`'s hazard was real: with Wald or likelihood-ratio intervals the Pearson
       dispersion was computed and never shown. **Built 2026-12-19: Regression 0.12.0** states it in the sentence
       (*"Pearson dispersion 3.186; these intervals take it as 1."*) and records `fw:pearsonDispersion` in the
       receipt, with no threshold. Left, the practitioner's call: (a) Benjamini-Hochberg and Holm options for LISA,
       with more shuffles, and q-values on the screens; (b) a flag at a dispersion cut-off (the audit's 1.5 is
       nobody's decision, `no-limits-without-decision`); (c) a negative binomial family; (d) an `exposure × modifier`
       interaction term.
       **Decided 2026-12-19** (the practitioner, on the recommendations: *"Let's carry out the rest of the
       recommendations"*, and of negative binomial: *"Let's do that for negative binomial - Hagelloch and Brazil as
       examples"*). In this order, Regression's changes in one release:
       - **(b) no dispersion flag.** Instead each Poisson sentence with Wald or likelihood-ratio intervals also gives the
         interval that allows for the dispersion (the scaled one, beside the one that takes it as 1), and the data
         quality tab lists every Poisson model's dispersion with that interval, uncoloured. A Pearson chi-square test is
         held until watching trainees read the two intervals shows it is needed (write the expected reading first).
       - **(a) multiplicity:** Benjamini-Hochberg and Holm options in Spatial autocorrelation (local) and on one model per
         exposure, `none` the default so saved workflows run as before; adjusted p (q) beside p; the number of shuffles a
         setting (999 floors p at 0.001). Lab: `statsmodels.stats.multitest`, `esda`.
         **Built 2026-12-20: Spatial autocorrelation 0.6.0 and Regression 0.14.0**, `src/multiplicity.ts` checked
         against statsmodels 0.15.0's `multipletests`. Adjusted, a LISA label is read from q (`local_q`); one model per
         exposure adjusts every exposure term together and adds a `q` row; intervals are not adjusted. **Lab check 79**
         (validation-lab PR #21, 2026-12-20) recomputes Regression's q with `multipletests`; **lab check 80** (PR #22, merged 2026-12-20) recomputes
         Spatial autocorrelation's `local_q` with `multipletests`, the areas labelled against esda's `fdr` cutoff, and
         each label from esda's quadrant: agrees, 37 of 37, recorded in `widgets/parity.json` for 0.6.1.
       - **(d) one declared `exposure × modifier` interaction term** in Regression. Lab: `statsmodels`.
         **Built 2026-12-20: Regression 0.15.0.** Numeric or categorical, x:m in R's order, within-level estimates from
         the kernel's `glm_sum_variance`; checked against statsmodels 0.15.0 on three families. Not built: a spline or
         groups in an interaction (refused, with the reason). **Lab check 79** recomputes it with statsmodels and patsy's
         `x * m`, whose columns follow `model.matrix`'s order; R itself is retired from the lab, so item 38's check
         against R is not run.
       - **The kernel holds the statistics** (the practitioner, 2026-12-20: *"The stats and epi improvements should
         likely be in the Rust kernel"*). Done for this batch: Holm and Benjamini-Hochberg (`kernel/src/multiplicity.rs`)
         and the within-level variance; negative binomial is to be written there from the start.
       - **(c) negative binomial (NB2, alpha by maximum likelihood)** as a Regression family. Measure first whether the
         data are overdispersed. Examples: **Hagelloch** secondary cases per child, no exposure, k = 1/alpha as the
         superspreading measure; **Brazil dengue** weekly cases against lagged temperature, Poisson, scaled and negative
         binomial side by side. Lab: `statsmodels` NegativeBinomial. Open accounts of k and superspreading to be found
         before the example text is written.
         **Measured first, 2026-12-19** (statsmodels 0.15.0): **Hagelloch**, 188 children, mean 0.979 secondary cases,
         variance 6.909, 126 with none and one with 30; Poisson's Pearson dispersion 7.06; NB2 alpha 3.926 (95% 2.421 to
         5.430), so **k = 0.255**; log likelihood -235.6 against Poisson's -363.6; the 20% of children causing most cases
         caused 84%. **Brazil 2024**, 4,876 municipality-weeks in 92 municipalities, cases against same-week mean
         temperature with municipality strata and log population offset: dispersion 108.4; Poisson rate ratio 1.4524 per
         degree, NB2 1.5470 (1.5131 to 1.5817), alpha 2.313 -- the estimate moves, not only the interval. The example's
         own exposure is lagged ground temperature, not measured here.
         **Built 2026-12-20: Regression 0.16.0**, the fit in `kernel/src/negbin.rs` (strata profiled out, alpha at 0
         when the counts vary no more than Poisson). Next: the two examples. Hagelloch was settled as **no exposure**
         (k of the offspring distribution); Regression needs an exposure today, so an intercept-only model comes first.
         **Built 2026-12-20: Regression 0.17.0**, No exposure for a count. Found on the way and repaired in it: a spline
         exposure had no estimate, and the shapes refused linear and groups-of-equal-size receipts.
         **Examples built 2026-12-20:** Hagelloch's *Who infected whom* (Poisson then negative binomial on each child's
         offspring) and Brazil's fourth workflow (scaled Poisson, unscaled Poisson and negative binomial side by side,
         example 5fb45d3); Regression 0.17.1 puts alpha and k in the table. Sources and step text drafted for review:
         docs/drafts/hagelloch-secondary-cases-2026-12-20.md. **Lab check 79** (PR #21) recomputes all of it with
         statsmodels: 237 of 237 figures, recorded in widgets/parity.json with the lab pinned at its merge (PR #21).
    **Tier 2 -- the practitioner's decisions, which set what the rest costs.**
    6. **The FHIR note's three caps.** `_count=500..1000` as a default page size, the per-tier record ceilings, and the
       `25 MB` peak-RAM target. `no-limits-without-decision` and `limits-are-discovered` both apply: none may become
       code before it is discussed, and each wants a measurement on the tier it claims -- Tier A's `100,000 streamed
       records` was never measured on 4 GB hardware. The note's own figures are verified and reproduce; it is only the
       caps that are proposals.
       **Researched and pushed 2026-12-19** (the practitioner: *"Any ceiling is researched and tested not assumed"*):
       [experiment 264](docs/experiments/264-fhir-reading-ceilings-researched-and-pushed.md). None survives as written.
       Servers lower `_count` silently and their largest pages run from 50 to 1,000 (AWS refuses above 100); holding
       every page needed about 120 MB of heap for 98,139 Observations and crashed below it, while streaming read them
       all under a 24 MB limit; the heap stayed near 20 MB, the page process grew about 190 MB in both engines. What it
       suggests is a rule that adapts (page size from each page's time and bytes; rows kept from the heap limit where
       Chromium states it), for the practitioner to decide. Still owed: a 4 GB laptop and a real iPad.
       **Decided 2026-12-19: adaptive** (*"Yes adaptive"*), the direction `fhir-reading-adapts-to-server-and-browser`.
       Nothing to build until the FHIR reader is: the rule is written into that item below.
       **Checked 2026-12-27 for 0.237:** there is still no FHIR reader in `src/`, so there is nothing to build here.
       The 4 GB laptop and iPad measurements wait for the practitioner's hardware.
    7. **`A1.1`, `A1.2` and `CS3.1`: refuse a report, or print it with a sentence saying the design does not fit?**
       Carried from 0.234 item 7, where it was asked and left undecided. A behaviour question, not a wording one.
       **Decided 2026-12-19: print, with the contradiction stated** (*"Let's carry out the rest of the
       recommendations"*, on the recommendation to print). All three answers alike: the report is written, the
       drafted sentence saying the declared design does not fit comes first, and Study design is flagged on the
       canvas and in the data quality tab. Decision 3 of experiment 159 changes from a stop to a statement; the
       receipt says the design was contradicted rather than `fw:designStopped`.
    8. **`ped-5` and the `dd-*` spike: curriculum metadata and the three-notebook slice.** Admitted as recorded
       recommendations and **not scheduled as work here**: Dive Deeper is deferred until the widgets are mature enough
       to teach from (`dive-deeper-is-separate-and-deferred`), and `tier`/`track`/`competencies` on
       `widgets/examples.json` is a curriculum decision rather than a defect. Listed so the schedule does not read as
       though the audit asked for nothing.
    **Tier 3 -- surfaces, with low vision first.**
    9. **`id-1`: the lock warning is unreachable behind any open dialog.** `#lock-warning` is appended to
       `document.body` (`src/app.ts:8851`), and a modal `<dialog>` renders in the top layer above it -- so the one
       minute's notice before credentials lock, and its **Keep them open** button, are invisible and unclickable
       whenever a dialog is open. The comment at that spot cites WCAG 2.2.1 Timing adjustable, which is the criterion
       it fails. **First of the surface items**, because it loses a practitioner's unlocked work with no warning they
       can see.
    10. **`id-4`: no way to see a passphrase as it is typed.** Eight `type="password"` inputs across Credentials,
       Identity and the encrypted-package dialog, no reveal toggle on any, and two of them ask for the same long
       passphrase twice with no recovery if it is mistyped. `practitioner-low-vision` makes this concrete rather than
       theoretical.
    11. **`ui-1`, `ui-5`, `ui-6`: contrast, hover-only descriptions, and small targets.** Hardcoded light-mode canvas
        strokes against WCAG 1.4.11; `.hover-description` and `.node-output-tip` reachable by pointer only;
        `11x11 px` port handles. All three are Section 508 territory and belong with
        [the 508 audit](docs/audits/section-508-audit.md), which `conformance-is-an-audit` already governs.
    12. **`cfg-1`: make `previewBeside` the default where a preview exists.** Five dialogs place the preview beside the
        settings and the rest put it below the fold beside roughly `500 px` of empty space. `previews-beside-not-below`
        is already the settled direction, and `.config-beside` already implements the split, so this is applying a
        decision rather than taking one. **Test the drawn layout, not a class.**
    13. **`cfg-2`: six bespoke step dialogs join `openConfigDialog`.** `#area-dialog`, `#input-dialog`,
        `Tabular data`, `#layer-dialog`, `Edit records` and `#evidence-dialog` -- six, not the seven the first draft
        listed, since `#dedup-review` is a number input and `#data-table-dialog` does not exist. They diverge on close
        target (`29x29 px` against `.config-close`'s `44x44`), on prose size, on the dirty-close guard and on the
        run-in-flight queue. `standardize-widgets-when-touched` means each moves when it is touched anyway, so this
        item is the ones nothing else will touch.
    14. **`ped-2`: the epidemiological steps have no `Show me how it works`.** Confirmed by count, not estimate: 17
        walkthrough builders exist and cover 4 table transforms, 12 spatial or raster steps and 1 detector, so
        **Study design, Two-by-two table, Rate with a denominator, Cases by period, Descriptive statistics,
        Regression, Pool estimates, Spatial autocorrelation and Space-time scan have none** -- the nine steps where a
        trainee is most likely to be wrong and least able to tell. Not Dive Deeper: this is the in-app walkthrough
        that already exists for `Append rows` and `Voronoi`, so the surface, the dialog and the "Made-up example"
        convention are all built. Start with `Two-by-two table` (how `a, b, c, d` become risk and odds ratios, how
        stratifying splits one confounded table, why McNemar counts only discordant pairs) and
        `Rate with a denominator`. `examples-teach-widget-features` and `widget-work-includes-its-surfaces` both apply.
    **Tier 4 -- new data shapes, each needing a worked example to earn it.**
    15. **`data-1` to `data-7`, in the audit's own order.** Time-to-event and person-time (`data-1`) is first and is
        the same gap `stat-7` names from the other side: no censoring, survival or nowcasting estimator exists, and
        **Study design option `C2.2` already tells a practitioner to use "person-time or survival methods"**, so the
        declaration prescribes a method no step can run. Each of the seven carries an example, a field question, the
        widgets it would exercise and a lab oracle in the audit's recommendations table; `examine-widgets-before-proposing`
        applies before any new widget, and `widgets-not-configured-for-examples` before any example-shaped default.
        **`data-1` built 2026-12-26** ([experiment 265](docs/experiments/265-time-to-event.md)): Time to event 0.1.0,
        the Kaplan–Meier curve in the kernel, Chart 0.41.0's step curve, Study design 0.14.1's `C2.2`. Owed: the lab
        check against lifelines, and the MERS example's workflow exported and pinned. `data-2` to `data-7` next.
        **MERS workflow exported and pinned 2026-12-27:** the example's twelfth, pinned at a2acf21. Parity moved to
        0.1.1 on 2026-12-27 (lab PR #44, 0d91048); experiment 265 is `tried`.
    **Cleanup, per `cleanup-items-every-batch`.**
    16. **`ped-6`'s remaining three debts.** Enable GitHub Pages on `digital-twin-ph/dive-deeper` so the lesson links
        resolve (its two Pages runs, both 2026-10-20, failed at deploy with *"Ensure GitHub Pages has been enabled"*;
        the notebooks built, only the deployment failed) -- a repository setting, the practitioner's to make. Fix the
        markdown serialized without trailing newlines in **both** notebooks (`112` of `112` non-final markdown lines in
        `mean-center.ipynb`, `12` of `13` in `street-network.ipynb`'s first cell). Verify
        `widgets/dive-deeper.json`'s pin with `git cat-file` as `parity.json` does -- **reporting the lesson's age, not
        failing on it** (`emergence-cannot-be-mandated`). **Not** repointing the address: `digital-twin-ph/dive-deeper`
        is correct and `fieldwork-app/dive-deeper` does not exist.
    17. **`lab-6`: Check 33 reaches Zenodo over the network at run time**, which skips in Pyodide and couples CI to an
        outside service's uptime. By lab PR.
    18. **`ui-9`: about 150 numbered CSS tokens across four stylesheets.** Housekeeping, and the kind that quietly
        makes every later contrast fix harder to verify.
    19. **`digest-1`: the computation digest drops part of the declaration it is reading.** Raised 2026-12-18 by
        Gemini's review of lab PR #16, as a non-blocking note for a later batch, and checked here before it was
        scheduled. `computingFiles` (`scripts/computation-digest.mjs:20`) keeps only the parts of an
        `implementation` string matching `/^(src|kernel)\//`, so `road-times-001.json` -- whose implementation reads
        *"vendor/street-engine.wasm (Graphways bf2184f as patched: graph.rs way_speed, clean_maxspeed and
        signal_direction, filters.rs way_passes_road_filter); src/street-engine.ts#networkFromBuffers;
        src/street-routes.ts#nearestAlongStreets"* -- records `computation.files` as the two `src/` files alone. The
        wasm is 1.08 MB (1,078,510 bytes) of the computation and is tracked in this repository. Rebuild it without touching
        `src/street-*.ts` and the digest does not move, so check 69 goes on reading `current` against code that
        changed: a check that cannot be trusted to find a change, which is the Tier 1 shape.
        **Why it is not in 0.234:** widening the filter changes `road-times-001.json`'s digest, which flips check 69
        to `computation-changed` and costs another fixture re-export and lab re-run -- the very work PR #16 is
        closing. Doing it after that merges rather than across it, per `batch-changes-per-gate`.
        **What the fix has to settle, and it is wider than one regex:** the field is prose, not a path list. Splitting
        on `[;,]` breaks the parenthetical into *"Graphways bf2184f as patched: graph.rs way_speed"*, *"clean_maxspeed
        and signal_direction"* and *"filters.rs way_passes_road_filter)"*, none of which is a path and all of which are
        silently dropped. Nine other fixtures name a non-path part the same way (`twoByTwoTests`, `phyloTipTable`,
        *"example-2015-mers-korea at its pinned commit"*). So the question is whether a declaration states paths that
        must all resolve -- a missing one being an error rather than a silent omission -- and that is a change to
        every fixture's contract, not to one filter. The module's own comment already says what it does not
        establish; the defect is that it discards something the author did name.
        **Second limb, surfaced on lab PR #17 (`2026-12-18`):** `src/mean-center.ts`, `src/reproject.ts`, and
        `src/network-snap.ts` reach `proj4` through `src/catchments.ts#metric` (`src/catchments.ts:8, 422`), and
        `src/area-computation.ts` reaches Karney's ellipsoid area through `src/earth.ts` / `kernel/src/earth.rs`
        (`@turf/area` and `@turf/boolean-point-in-polygon` are `devDependencies` imported only in `tests/`). Naming
        only the entry file in `implementation` leaves `computation.sha256` unchanged across both helper edits and
        library version bumps (`proj4` `2.19.10` → `2.23.0`), so settling the fixture contract should decide whether
        transitive local helpers and computing dependency versions in `package.json` belong in `computation` too.
    **Added 2026-12-18, after the schedule was written: the GIS audit.**
    [`gis_audit.md`](docs/audits/gis_audit.md) was committed the same day (`61f442a0`, on the practitioner's *"One
    more audit from a GIS expert perspective"*) and **admitted to 0.234 after a validation pass**, recorded as the
    audit's own section 5: every code citation behind `gis-1` to `gis-10` was re-read at the cited location and
    resolves, the `65` live widgets check out against `widgets/classification.json`, and **one claim was corrected**
    -- `donut_geomask` is one of eight computing widgets awaiting a lab check, not the only Rust estimator without
    one. Nothing was run, so `gis-3`, `gis-4` and `gis-8` are hazards read from code until a test fails on them.
    Its items continue the tiers above.
    **Tier 1 -- a wrong number, or a check that cannot find one.**
    20. **`gis-8`: two antimeridian defects, one of them plain.** `drawnBounds` (`src/tile-extract.ts:49-57`) takes
        `Math.min`/`Math.max` over raw longitudes instead of calling `extentBoxes`, so an offline tile import for a
        study area crossing `180°` asks for a band around the whole planet -- measurable, and the first of these to
        get a failing test. Second, `unwrapped` (`src/study-area.ts:52`) is exported and used by no renderer, which
        [the antimeridian audit](docs/audits/antimeridian-study-areas.md) already records, so Fiji and New Zealand
        draw at both edges of the world. Both are repairs with a test, not decisions.
    21. **`gis-7`: the donut draws radius uniformly, so masked points crowd the inner ring.** `kernel/src/donut.rs:41`
        draws `inner + (outer - inner) * random()`; annular area grows as `2*pi*r*dr`, so areal density goes as
        `1/r` and a `50`-`500 m` donut is `10x` denser at the inner edge than the outer. Offer
        `r = sqrt(a^2 + u(b^2 - a^2))` (Hampton et al. 2010) alongside what exists -- **alongside, not instead**:
        the present draw is what every masked export so far used, and a geoprivacy change that silently alters past
        behaviour is worse than the bias. Its lab check is **item 2's check**, not a second one (it was written as
        check 79 before that number went to Regression; it will be check 81). The containing-boundary constraint
        (points displaced into water or across a border) is the same item.
        **Built 2026-12-20: Move points in a donut 0.7.0.** Configure… offers **How the distance is drawn**: even over
        the distance (unset, the draw every saved workflow used) or even over the ring's area, from the same draw, so the
        bearings are the same under both. The receipt states `fw:radialDraw`, declared in the ontology and required by its
        shape. A kernel test failed at 0.67 inside the area-halving radius on the old draw; Node and Chromium tests pass.
        The containing-boundary constraint followed on 2026-12-20 (0.9.0: keep within a study area or polygon layer, and out
        of water). Still open: the lab's redraw (item 2), and its independent check of the bounded draw.
        **Planned 2026-12-20, and asked to be built (the practitioner: *"Can a donut geomask of a data set be presented
        visually as a displacement matrix?"*, then *"Yes to build and add to gallery"*, and *"We also need a gallery
        entry for a donut just to show what donut geomasking looks like for a few points"*):**
        (a) Measure distance offers **every point to every candidate** beside the nearest and the named one, one row a
        pair, so the original points against the moved ones are a displacement matrix Chart draws as a table heatmap;
        (b) the donut states, for each moved point, how many originals lie nearer it than its own (one more than that is
        its spatial k), as a distribution in its Result and receipt, both draws compared in the Configure… preview, and
        the matrix for a few made-up homes in Show me how -- a teaching measure: it counts points, not the people around
        them; (c) the gallery (example-charts) gains a few made-up points masked, drawn on a map with the rings, and
        their displacement matrix as a Table Heatmap.
        **Built 2026-12-20: (a), (b) and (c).** Measure distance 0.14.0 offers **Every point to every candidate**, one
        row a pair; Chart 0.39.0 can keep a heatmap's rows and columns in the table's order; Move points in a donut 0.8.0
        states how many moved points have their own original nearest and the median k, in its Result and receipt
        (`fw:ownOriginalNearestCount`, `fw:spatialKMedian`), counted in the kernel, compares both draws in the preview,
        and shows four homes' matrix in Show me how. On Snow's 250 death addresses, 50-125 m, seed 42: own original nearest for 4
        of 250 moved points (median k 31) under the distance draw, 3 of 250 (median k 35) under the area draw. The
        gallery's numbers 50 and 51 are the six made-up homes' map and matrix (example-charts `e975263`). A kernel test
        against brute force failed with a planted fault; Node and Chromium tests pass. No row ceiling was added to
        every-pair at first. **Then 2026-12-20, decided** (the practitioner: *"The decision should be how much can we safely
        tolerate in a typical setting?"*, then, the table limit measured again on 0.235, experiment 175: *"If 250k is tested we
        can use it"*): Measure distance 0.15.0 holds every-pair to the table limit, 250,000 rows, refused before measuring
        and said in Configure; a unit test failed first. The slow panel chart, asked
        to be investigated (*"For slow chart we have to investigate"*), was mostly Playwright's trace recorder: with it off,
        5.0 s at 250,000 rows, 19.6 s with the CPU 4x slower (experiment 175, corrected 2026-12-20); where its remaining 4 s
        goes is not yet profiled. Lab check 81 merged (PR #23) and pinned at `00ca14b`: agrees, 90 of 90 figures in eight
        cases. Still open: the lab's check of the containing boundary -- the constraint itself shipped 2026-12-20 in
        `donut_geomask` 0.9.0, and check 81 still covers the unbounded move, as item 32's own note says.
    22. **`gis-4` and `gis-3`: measure the hazard before building the remedy.** Centre-of-cell zonal attribution
        (`kernel/src/zonal.rs`) drops a ward smaller than a `1`-`10 km` cell, and planar `CRS84` clipping
        (`src/catchments.ts:547`) disagrees with geodesic area (`src/earth.ts:38`) on long sparsely-digitised edges.
        Both are arithmetic that can be measured today against `exactextract` and `pyproj.Geod` on a fixture, and
        `limits-are-discovered` says the densification spacing and the coverage threshold are measurements rather
        than chosen numbers. **Measure first; the `Area-weighted fractional coverage` option follows the number.**
        **Measured 2026-12-25** ([the GIS audit, section 6](docs/audits/gis_audit.md)), 9,022 ADM2 units in four
        countries. `gis-4`: at 1 km no unit loses its cells; at ERA5's 0.25°, 2,333 of Brazil's 5,570 municipalities
        (42%) and 38 of DR Congo's 189 territories get none, and at 0.05° 34 units of the four countries. `gis-3`: on
        real boundaries the straight and geodesic readings differ by at most 117 m at an edge and 0.20% in area; on a
        drawn box 5° wide away from the equator, by 2.6 to 3.0 km at the middle of a side. So the audit's remedy for
        `gis-3`, geodesic overlays, would move clipping away from GeoJSON and from what a box means; area following the
        straight edges is the other way. **To decide:** whether to build fractional coverage, and which way `gis-3`
        goes, if at all.
        **Built 2026-12-25** (the practitioner: "Both"). `gis-4`: Sample a raster 0.13.0's **Each cell counts** gives
        each cell the share of it an area covers (`kernel/src/coverage.rs`, exact by Green's theorem over the crossed
        cells; whole by its centre stays the default). `gis-3`: area follows the straight edges
        (`kernel/src/earth.rs` `straight_ring_area`), in five widgets' releases; Convex hull, Combined area and Fill
        interior gaps measure on a projected grid and did not change. **Left:** the lab PR (check 05's
        reference on straight edges, re-runs of the area checks, a new check of the shares against shapely).
    **Tier 4 -- new data shapes, each needing a worked example to earn it.**
    23. **`gis-2`: `Raster input` refuses the projection Fieldwork's vector steps already speak.** `src/raster.ts:110`
        accepts `EPSG:4326` and `EPSG:3857` only, while `src/metric-crs.ts` already works in `EPSG:326xx`/`327xx` --
        the family Sentinel-2 L2A, Landsat Collection 2 and most drone and flood rasters ship in. Projecting the
        query geometry into the raster's own grid avoids resampling the pixels. Highest-value of the reader gaps,
        and it needs an example (`widgets-not-configured-for-examples` before any file-shaped default).
        **Decided 2026-12-25 (the practitioner): every raster step reads a UTM raster in this pass** -- Raster input,
        Sample a raster, Map, Clip raster, Contour lines and Travel over ground -- and the worked example is one band
        of a Sentinel-2 L2A tile from Earth Search's open STAC (the exact file and its size asked before downloading).
        **Done 2026-12-25:** Raster input, Sample a raster, Clip raster and the drawing paths read a UTM raster
        (`kernel/src/utm.rs`, Krüger to sixth order, against pyproj); satellite files in a UTM zone are read in it,
        with each file's stated scale and offset; Sentinel-2 L2A has a reader (band 11). **The example:** the Manila
        sea-level example's ninth workflow and its chapter 7 (the practitioner: "Yes, add it as workflow 9 and chapter
        7"), the open water within 500 m of each hospital on 6 January 2025, read in its own zone: Fieldwork's counts
        agree with a Python count (pyproj, shapely, rasterio) for all 75 hospitals, cell for cell. Building it found four
        defects, each fixed with a test that failed first: a rules step after a computed polygon layer was offered no
        columns; "cells" and km² were not units the rules knew; Clip raster and Contour lines put a cell held in 32 bits
        at the level below it (51 cells of band 11's window); Raster input's card said "Choose a GeoTIFF" when it reads
        satellite files. **Left:** Contour lines' lines and Travel over ground in a UTM grid, the tile mosaic's frame,
        Raster input's wording of the formats, the Map receipt's sentence for the drawn copy, the Clip raster preview,
        the releases and History entries of the widgets changed, and the lab check (pyproj and rasterio) by lab PR.
        **Checked 2026-12-28: none of that is left.** Contour lines, Travel over ground, the file chooser's frame,
        Raster input's formats and the Map receipt are `33de59e7`; the releases and History entries `10e7a8e1`; the lab
        check is check 94 ([validation-lab PR #40](https://github.com/fieldwork-app/validation-lab/pull/40), merged); the
        Clip raster preview already places a UTM raster by its drawn copy's box and says the overhang in the zone's
        metres (`46e3aff0`), read from the code, not driven in a browser here.
        **A widget gap the example works around (gis-4's family, 2026-12-25):** no widget counts the cells of one kind
        over an area. Sample a raster totals values, so the ninth workflow clips the water first and reads the `cells`
        column written beside a total of reflectance that means nothing; Sentinel-2's scene classification (SCL class 6,
        water) could not be counted at all. Plan with `examine-widgets-before-proposing`: Sample a raster's area total
        is the closest, by a count of cells by value.
        **Done 2026-12-27 (Sample a raster 0.15.0;** the practitioner: *"Values I name"*): over areas, from a raster,
        the values named in Configure… are counted in each area, with each one's share of the cells with a value, by
        the rule the total uses; the kernel's zonal pass counts them. **Left:** the ninth workflow still clips the
        water first and should count it instead; the satellite path has no SCL layer to count, a separate addition.
    24. **`gis-1` and `gis-5`: the formats and operations a ministry hands over.** A `.prj`-mandatory zipped
        Shapefile reader, and the asymmetry between the four vector inputs (`Study area` takes GeoJSON only though
        `src/geopackage-polygons.ts` exists; `Line layer` takes no `.gpkg`; `Polygon layer` takes no `.kml`) -- the
        asymmetry half is cleanup-sized and the reader is not. Then the two missing operations that block ordinary
        analysis: tagging each case point with the polygon it falls in, and dissolving polygons by a column.
        `examine-widgets-before-proposing` applies to both before any new palette entry, and `Voronoi`'s `50 km`
        refusal (`src/catchments.ts:541`) is a chosen number that `no-limits-without-decision` says is the
        practitioner's, not mine, to replace.
        **The asymmetry half, done 2026-12-25** (Study area 0.19.0, Polygon layer 0.10.0, Line layer 0.6.0):
        `src/vector-files.ts` knows a file by its bytes and reads polygon KML/KMZ and GeoPackage line layers, and the
        three inputs share it. Study area takes GeoJSON, `.gpkg`, `.kml` and `.kmz`, with **Which layer** for a
        GeoPackage of several; Polygon layer takes `.kml`/`.kmz`; Line layer takes `.gpkg`. Tests:
        `a-ministry-file-reads-at-every-door` (`.test.mjs` and `.browser.mjs`), each failing on the inputs as they
        were. Polygon layer still refuses a pin among the polygons, as it refuses a GeoJSON point; Study area skips it.
        **The Shapefile reader, done 2026-12-26** (Study area 0.20.0, Polygon layer 0.11.0, Line layer 0.7.0, Point
        data 0.26.0): `src/shapefile.ts`, `.prj` required, WGS 84 and WGS 84 UTM only, refused by name otherwise; tests on
        zips GDAL wrote (`tests/fixtures/shapefiles/`) and lab check 95 against GDAL and PROJ. Not measured: a
        country-sized layer (HydroRIVERS Africa is a 108 MB zip in `~/Downloads/Fieldwork/HydroRIVERS`).
        **The practitioner chose, 2026-12-26** (`docs/directions.json`, `gis-5-tag-and-dissolve-extend-existing-widgets`):
        both operations extend existing widgets. **The tag, done 2026-12-26** (Keep points inside the area 0.5.0):
        Configure copies the polygon layer's chosen columns onto each point and may keep the points outside with them
        empty; tests `each-case-is-tagged-with-its-polygon` (`.test.mjs`, failing before, and `.browser.mjs`).
        **The dissolve, done 2026-12-26** (Combined area 0.4.0): Combine by a column, one polygon per value with
        `parts` and the sums of chosen number columns; tests `polygons-dissolve-by-a-column` (`.test.mjs`, failing
        before, and `.browser.mjs`). Item 24 is done but for a country-sized Shapefile, not measured.
    **What the GIS audit contributes and this batch does not hold:** `gis-6` (road surface, slope, barriers and
    multi-cutoff bands on `Network isochrone`), `gis-9` (local `.pmtiles`, city-scale zoom, static vector basemaps,
    and the `S5(b)`/`S2` conformance rules, which belong with
    [experiment 256](docs/experiments/256-science-and-art-both-done-well.md) rather than here), `gis-10` (`.gpkg`
    export and projective/TPS sheet warping), and within `gis-5` the areal/dasymetric apportionment and KDE. They
    are admitted findings and stay in the audit.

    **Added 2026-12-18: the field epidemiology audit.**
    [`field_epidemiology_audit.md`](docs/audits/field_epidemiology_audit.md), committed as `962702fb` on the
    practitioner's *"Pretend you are a field epidemiologist"*, **admitted after a validation pass** recorded as its
    section 5. Eleven claims re-read at their cited locations and confirmed; **one corrected and two refined** --
    `Relate a column` does have a one-to-many join (`several: 'each'`, built 2026-11-12 for MERS), the DHIS2 module
    reads four metadata endpoints besides `/api/analytics`, and the kernel's `trend_*` family is not merely uncalled
    but undeclared in `src/kernel.ts`.
    **Tier 1 -- a wrong number, or a check that cannot find one.**
    **The order of work in this batch changed, 2026-12-18:** *"I would put a lot of emphasis on that audit since one
    fieldwork audience is field epidemiologists."* Not a new preference -- the audience is twice settled in
    `docs/directions.json` (`fetp-trainees-bring-line-lists`, `recognisable-not-identical-an-epi-kernel-of-our-own`,
    both 2026-10-27 and 2026-10-26), and `recognisable-not-identical` says an FETP reader needs to recognise *"which
    statistics appear, in what order, under what labels, with which warnings"*, which is most of `fepi-2`. **So items
    25, 26 and 29 go ahead of items 1 to 24 in this batch**, except item 1 (`lab-3`), which stayed first because it was
    read as the one that made every other "agrees" claim unfalsifiable -- and which, done on 2026-12-19, turned out to
    be the other way round: the R arms were never deciding a check, so retiring them cost nothing those claims rested
    on. See item 1. The rest of the 0.235 list keeps its order behind
    them. Recorded as the audit's section 7, with the thing that emphasis actually changes: **which findings a shipped
    example can already exercise.** Three can -- the impact measures and the stratified screen on Oswego's 46-case,
    14-food line list, serial intervals on Hagelloch and MERS -- and that is D10 satisfied on data in the repository.
    Three cannot: `1:M` matched sets (no example has `1:2`+ sets), `CFR` (no outcome-resolution column) and
    completeness (no expected reporting units). ~~**And one qualification against my own [have] marking below:** the
    dose-response test is [have] on the strength of the estimator, but Oswego's exposures are all yes/no, so the
    servings gradient has no shipped data.~~ **Withdrawn the same day, and the next question is what withdrew it.**
    **Asked next, 2026-12-18:** *"The unexercised opportunity is can the gaps if filled be exercised validly in our
    existing worked examples? If not what worked examples do we need and are they implementable?"* Answered for all
    ten findings as the audit's **section 8**, by opening each example's data files rather than reading its
    description -- **which overturned four of section 7's answers, every one of them too pessimistic.**
    **Seven of the ten can be exercised validly on data already here**, and two of those on columns that already
    hold the answer, which makes them checks rather than demonstrations: `mers-korea-2015` ships `diff_dt_onset` on
    its contact pairs (the serial interval itself) and the four `7-1-7` milestone dates as columns. The dose-response
    test does have shipped data, in two examples and in both directions -- `los-angeles-endometrial-1976`'s `dur` and
    `cest`, which are Breslow and Day's own ordered dose variables, and `sierra-leone-measles`' `MEA Routine measles
    doses` (0: 589, 1: 244, 2: 98, 3: 33, 4: 39), a protective gradient. And `mers-korea-2015`'s line list is keyed
    by notification **week number**, which is `fepi-1`'s `YYYY-Www` case sitting in the repository already.
    **The cheapest worked example on the list is half-written:** `fepi-6`'s `1:M` matched sets need the fuller form
    of a dataset that example already ships, and its own README states the limit -- *"This is the 1:1 subset of a
    study that matched four controls to each case"* -- from the same study, publication and R package (`Epi` 2.66) in
    its `source/`. No acquisition, no licence question.
    **And the most consequential gap has the most tractable example.** `fepi-4`'s completeness needs an expected-units
    denominator, and `syndromic-surveillance-2026` is a made-up district that enumerates its facilities and already
    ships a `truth.csv` for checking a detector against what was planted -- so a reporting collapse can be seeded on
    purpose. The same example hosts `fepi-8`'s two-snapshot delta.
    **What genuinely needs new data:** a long lab register for the specimen rollup (every shipped lab file is wide),
    an outbreak with resolved outcomes for `CFR` (Sierra Leone's 6 deaths show the distinction but cannot carry an
    estimate), an age-structured reference population for standardisation (`population-models-census` ships
    `name,population` only; the WHO World Standard Population is open and tiny), and a contact-monitoring roster.
    `fepi-7`'s readers need a server rather than a dataset, so they can only ever be recorded fixtures.
    **One open question, and it cuts against building an example at all:** `fepi-1`'s declared date formats cannot be
    reproduced from the repository, because every shipped CSV was normalised before it was committed. Making a raw
    district register to exercise it risks `widgets-not-configured-for-examples` -- a file shaped to the feature.
    **The cut the practitioner made reading it, 2026-12-18:** *"With the Epi audit, it points us to what we have can
    and can improve versus what we don't and could have."* Written up with its evidence as the audit's section 6 --
    checkable rather than judged, because section 5 had already read every module: roughly half the ten findings are
    a mode, an option, a column or a binding over something that exists, and half have nothing to extend. **It
    sequences within a batch and is not a licence to defer the second half**, which is what
    `the-real-debt-is-unexplored-opportunity` (2026-10-26) forbids in as many words -- a register that counts things
    counts cost, and the table is such a register. The one item where that direction's test plainly fails is
    `fepi-4`: completeness is in the expensive column and the error it prevents, reading a reporting collapse as
    outbreak control, is the most consequential on the list. **So item 26 keeps its Tier 1 place and is not demoted
    for being dear.** Items below are marked **[have]** or **[new]** by that cut. The same split applies to the GIS
    audit -- `drawnBounds` and `unwrapped` are [have], the Shapefile reader is [new] -- and is not tabulated there.
    25. **[have] `fepi-2`: a dose-response test that compiles, is unit-tested, and cannot be reached.**
        `kernel/src/lib.rs:371-455` exports `trend_reset`, `trend_set_row`, `trend_chi_square`, `trend_p_value` and
        `trend_odds_ratio` with two Rust tests behind them, and nothing in `src/` declares or calls any of them.
        A monotonic gradient over `0, 1, 2, 3+` servings is the classic field argument for causation, and the code
        for it is already in the binary a practitioner downloads. **Smallest item here with the largest ratio of
        capability to work**, which is why it goes first: the estimator exists and only the binding and a table mode
        do not. `examine-widgets-before-proposing` says it extends `Two-by-two table` rather than arriving as a
        widget. **And the cut says it does not travel alone:** all three of `fepi-2`'s [have] pieces -- the binding,
        the impact measures (`% of cases exposed`, `AF_e`, `PAF`, `VE = 1 - RR` are arithmetic over the `a, b, c, d`
        the step already computes) and the single condition at `src/two-by-two-ui.ts:41` that drops `stratumColumn`
        from a multi-exposure screen -- touch the same two modules, so they land in one pass with one Inspector, one
        manual page and one lab check, per `batch-changes-per-gate` and `widget-work-includes-its-surfaces`.
    26. **[new] `fepi-3` and `fepi-4`: two ways a surveillance number reads as the opposite of what happened.** A
        mid-outbreak `CFR` over all notified cases counts the still-hospitalised as survivors, so severity falls as
        a wave grows (Ghani et al. 2005); and a weekly count that drops because facilities stopped reporting reads
        as control. Both are `diagnose-never-refuse-data`: report the unresolved count and the completeness
        alongside the figure, never withhold the figure. Completeness needs an expected-units denominator the
        DHIS2 tab does not currently carry, so this item starts by establishing where that number comes from.
        **Decided by the practitioner, 2026-12-22:** the expected units come from a **connected register** of the units
        that should report, on Cases by period, with an optional reporting-unit column; without a register, the units
        seen anywhere in the series, said as such and as an upper bound on completeness. A dropped facility-week is
        seeded in `example-2026-syndromic-surveillance` to test against. **Also in this batch, by the same decision:**
        `fepi-3`'s direct and indirect (SMR) age standardization; an interval for the PAF; Farrington's screening
        method; and `fepi-4`'s onset-to-report lag quantiles (no nowcast: no method has been decided).
    **Tier 2 -- the practitioner's decisions.**
    27. **[have+new] `fepi-1`: which epidemiological week, and whether Fieldwork converts a date at all.** Adding
        `'week-saturday'` is small and uncontroversial. The declared-format date reader is not: `parseDate`'s
        ISO-only rule is a deliberate refusal to guess (`src/case-series.ts:73`), and a **declared** format is a
        different thing from a guessed one -- but it is still a decision about where cleaning happens, since today
        the answer is "in Excel, before Fieldwork". Worth asking before building, because it sets whether `Data
        quality` becomes a cleaning surface.
    28. **[new] `Study design` prescribes two analyses Fieldwork cannot run.** `C2.2` names person-time or survival
        methods (`data-1`); `CC4.2` and `CC4.3` name conditional logistic regression (`fepi-6`). In both the
        declaration is correct and the estimator is absent, so the surface sends a trainee where the application
        cannot follow. **One decision, not two:** either the estimators are built, or the options say plainly that
        the analysis has to happen elsewhere. Neither audit names this as one finding; section 5 does.
        **Decided 2026-12-24 (the practitioner: "Build matched, word C2.2"), in 0.237:** build the matched analyses --
        `1:M` matched sets in Two-by-two (`fepi-6`'s first half) and conditional logistic regression in Regression,
        both in the kernel with Rust tests, lab-checked in Python against statsmodels, and earned by the `1:4`
        endometrial data (`bdendo`, the same Epi 2.66 archive as `bdendo11`). `C2.2` names Rate's person-time
        denominator for rates and says plainly that survival curves are run elsewhere until `data-1` is built.
        **Built 2026-12-25:** Two-by-two 0.12.0 (matched sets, `kernel/src/matched_sets.rs`), Regression 0.18.0
        (conditional logistic regression on the GLM's conditional pass; a stratified fit with no column now gives its
        conditional log-likelihood, so a profile interval for a model's only column is no longer collapsed), Study
        design 0.14.0 (C2.2, CC4.2, CC4.3 say where the analysis runs). Lab check 92 against statsmodels
        ([validation-lab PR #36](https://github.com/fieldwork-app/validation-lab/pull/36)); `lab.commit` moves to its
        merge. **The `1:4` worked example, 2026-12-25:** `example-1976-los-angeles-endometrial` at `1f3f5e0` carries
        `bdendo` (315 women, read from Epi 2.66's `bdendo.rda` with Python's `rdata`) and a second workflow built
        through the interface: the matched sets (8.46, 3.41 to 20.99) and conditional logistic regression,
        unadjusted (7.95, 3.71 to 19.78) and adjusted for gall bladder disease (8.29, 3.73 to 21.36), each asserted
        in `tests/endometrial-from-scratch.browser.mjs` (Chromium). The same rows join lab check 92 in a second lab
        pull request. **Still open:** sets with more than one case (left out and said; their exact conditional likelihood is not computed). Found on the way:
        a variable constant within every matched set is refused as collinear, which is true but does not say the
        matching absorbed it.
    **Tier 4 -- new capability, each needing a worked example to earn it.**
    29. **[have] `fepi-6`: `1:M` matched sets, and the specimen rollup.** Mantel-Haenszel `1:M` matched odds ratios need
        no iterative solver, and FETP practice routinely matches `1:2` to `1:4`, so today the matched path discards
        most of a small investigation's data. Separately, a **priority-order rollup** (`PCR+ > IgM+ > Pending >
        Negative`) on `Total within groups` or `One row per value` is the part of `fepi-6` that survived the
        validation pass -- the join itself already exists.
        **The `1:M` half was built 2026-12-25 (item 28).** The rollup waits for a long lab register: every shipped lab
        file holds one specimen a patient. It belongs in `Total within groups` -- `One row per value` splits a cell
        into rows and collapses nothing.
        **The search, 2026-12-25.** Open lab registers come in two shapes, and only one was found open and reachable:
        - **Wide, one row a patient, a column a test:** the Sri Lanka leptospirosis study (Mendeley `zmxmp42g9p`
          v4, CC BY 4.0; `~/Downloads/Fieldwork/leptospirosis-sri-lanka/`). It has 1,734 patients with five qPCR
          specimens, culture and two MAT panels, and the study's own `Final`. The paper's definition (Warnasekara and others,
          PLoS NTD 2022, doi:10.1371/journal.pntd.0010331), with MAT's paired-sample rule, reproduces `Final` for
          1,726 of 1,734 in SQLite; without that rule it was 1,716. This is a case definition, not a
          rollup, and Query tables can already write it: **`example-2016-sri-lanka-leptospirosis` earns it**
          (built 2026-12-25, local; the definition agrees with `Final` for 1,726 of 1,734, the 8 reported). SINAN
          arbovirus (Mendeley `2d3kr8zynf` v4, CC BY 4.0; `~/Downloads/Fieldwork/sinan-arbovirus/`) is the same
          shape. Its `chikungunya.csv` (18,795 rows) does carry test dates (`DT_SORO`, `DT_NS1`, `DT_PCR`,
          `DT_CHIK_S1`, `DT_CHIK_S2`), a notification number, `CLASSI_FIN` and `CRITERIO`: the earlier reading of
          the paper, no dates and no ID, was wrong for that file.
        - **What the example found to be slow or awkward:** the definition is 38 paired-sample terms and 76
          single-titre terms written out by hand (an 11,000-character query); the from-scratch run takes about
          3.5 minutes on Chromium; and in the Inspector, the Records input of a Query tables step reading a long
          label runs past the panel's right edge (seen 2026-12-25, not yet measured).
        - **Long, one row a test:** FAPESP COVID-19 Data Sharing/BR (CC BY). Its paper (Zenodo 3966427,
          `~/Downloads/Fieldwork/fapesp-covid19/`) gives separate exam files per hospital, with more than 750 exam
          types. Sírio-Libanês is the smallest: 2,732 patients and 371,358 exams. The repository could not be read
          on 2026-12-25: browsing fails on its server (a Solr index error, HTTP 500), its feed fails, and the USP
          item with its data model times out. **Come back to it for the rollup**; nothing about its columns is
          confirmed. Riyadh (Zenodo 5899821, CC0) is long but holds one assay, so no priority applies.
    30. **[have, except the ABM] `fepi-5` and `fepi-9`: what the transmission tree already holds.** Serial intervals, negative-interval
        flags and offspring overdispersion are arithmetic over links `Transmission chains` has computed. The ABM
        (`kernel/src/abm.rs`) is a separate question and leans to *no*: `dive-deeper-is-separate-and-deferred` and
        the "what a simulation does not establish" guardrail both apply, and exposing a counterfactual step is a
        much larger commitment than summarising pairs that exist.
        **Looked at 2026-12-25: nothing to build without new data.** The serial interval is already one date taken
        from another (Relate on the infector, then a declared rule: Hagelloch's *Serial interval*, experiment 200), and
        offspring overdispersion is Regression's negative binomial on `offspring` with no exposure (Hagelloch's *How
        unevenly the children infected others*, 2026-12-19). A flag for a negative serial interval would be one more
        declared rule, and no shipped data would exercise it: Hagelloch's 184 links run 7 to 16 days, MERS's 98
        recorded onset differences 2 to 27. Waits for an outbreak whose recorded sources include a case with onset
        before its source's.
    **Cleanup, per `cleanup-items-every-batch`.**
    31. **`validate:fixtures` reaches three outside services at gate time.** Found on 2026-12-18 when the gate on
        `a9f75467` went red with `contours-001: fetch failed` and passed on a re-run with the endpoint answering 200
        in under a second. `contours-001` reads Copernicus DEM from Planetary Computer, `population-districts-001`
        reads GHSL from S3 and `regression-nyc-001` reads Zenodo, each live, inside a gate check. This is `lab-6`'s
        shape exactly -- a check coupled to somebody else's uptime -- and its real cost is that it **teaches you to
        re-run a red without reading it**. `live-check-workflow-allowed` already settles where such a check belongs.
        **Built 2026-12-20.** Measured with the network refused: two builders reached out, `contours-001` and
        `rate-rio-001`; the other two named here stop first for want of a local copy. `rate-rio-001` now reads the
        example's checkout, held to the table's SHA-256; `contours-001` is in `LIVE_BUILDERS` and built by the weekly live
        check; the gate's dry run refuses the network, so a new builder that reaches out fails naming its host
        ([gating audit](docs/audits/gating-audit.md), 2026-12-20).
    32. **Check 70's re-run, moved here from 0.234 item 8.** Two reasons, both recorded there: its epiR limb returns
        "not available" with no R installed, so it must follow item 1 (`lab-3`); and its digest covers
        `src/study-design.ts`, which items 7 and 28 both change, so it must follow those too. **Last of the lab work
        in this batch, not first** -- the one item here whose correct position is the end.
    33. **The notes-audience read, from 0.234 item 12's audit rather than from the batch.** 195 Methods strings, 80
        clean on the six mechanical readings and **115 needing a human read** against the four questions. Scheduled
        here because it was finished as an audit and left unscheduled as work, which is the failure AGENTS.md names.
        `agents-draft-notes-humans-review` sets its shape: my read is a draft the practitioner reviews, so the
        deliverable is a marked corpus for review and not a verdict. **Select rows by value is a third of it** -- 33
        of the 115, and its 28 `kept ... ` / `left out ... ` strings are one shape repeated across nine examples, so
        it is rewritten once rather than judged 28 times. Do that limb first; it may change the count the rest is
        judged against.
        **Select rows' limb done 2026-12-27 (Select rows by value 0.11.0):** all four modes (values, leaving out,
        range, first n) write one sentence for the reader of Methods, `selectMethod` in `src/select-rows.ts`: the
        step named, rows counted, every value quoted, a described column glossed beside its name.
        `tests/select-rows-tells-the-methods-reader.test.mjs` failed first and holds each mode to the plain-language
        reader. **Re-printed 2026-12-27** (`notes-12`): 272 distinct strings from 16 examples, **80 to read**, Select
        rows 0. Rate with a denominator's marks were the back-reference reading's false hits, now dropped. **Next:**
        Apply ruleset (30) and Total within groups (25), each one sentence builder, rewritten once as Select rows was;
        then the practitioner's read of the rest in
        [the marked corpus](docs/audits/notes-audience-corpus-2026-12-27.md).
    34. **Two undeclared caps, and the reason the ledger cannot see them.** Found 2026-12-18 while checking the
        matrix's claim that *"a district grid is `Point grid`"* (the practitioner, on being told: *"OK"*).
        `Point grid` refuses above **10,000 cells** (`src/point-grid.ts:41`, `if(Math.ceil((x1-x0)/dx)*Math.ceil((y1-y0)/dy)>10000) throw`,
        *"This study area needs too many grid cells. Reduce its extent or increase sample spacing."*); at the widget's
        250 m default that is about a **25 km x 25 km** extent, so a district fits and a province does not. `Voronoi
        catchments` refuses above **50 km** across (`src/catchments.ts:541`). **Neither is in `widgets/caps.json`'s
        41 entries, and neither is a measured number** -- `no-limits-without-decision` and `limits-are-discovered`
        both apply, and like `Voronoi`'s refusal in item 24 the replacement value is the practitioner's to set, not
        mine. **The mechanism is the finding, not the two misses:** `scripts/validate-caps.mjs` matches only
        `/^export const ([A-Z][A-Z0-9_]*)\s*=\s*([0-9][0-9_.]*)\s*;/gm` across `watchedFiles`, so a cap written as a
        bare literal at its point of use escapes it by construction -- `src/catchments.ts` **is** a watched file and
        its 50 km still escaped, and `src/point-grid.ts` is not watched at all. So the ledger's promise that *"every
        magnitude constant in a watched file must be declared"* holds only for the ones spelled as exported
        constants. Three limbs: sweep every `src/` and `kernel/src/` file for inline refusing literals and report the
        count before deciding anything; name the two found so far to the practitioner with what each refuses and what
        would measure it; and decide whether the validator should read literals too or whether the rule is instead
        that a refusing number must be an exported constant -- the second is enforceable and the first is a guess at
        intent, so it is probably the second, but that is a decision and not a repair. A repair needs a failing test
        (`a-repair-needs-a-failing-test`): the test is the sweep finding a literal the ledger does not hold.
        Recorded against [the matrix](docs/audits/one-example-against-today-s-audits-2026-12-18.md).
        **Limb one done 2026-12-27:** [the sweep](docs/audits/limits-outside-the-ledger.md#numbers-written-in-place-2026-12-27)
        found 155 refusing lines in 56 files: 9 refuse data by its size, 26 bound a setting, 47 are text or list
        lengths and 73 are not limits. Separately, 13 kernel constants refuse or size buffers, none of them in the
        ledger, since it cannot read Rust; `MAX_STRATA` (1,024) is one, as this item asked. The pattern undercounts:
        it missed Regression's `columnCap` and the Voronoi's 100 sites. **Limbs two and three are put to the
        practitioner** (2026-12-27): the values of the two found here, and whether a refusing number must be an
        exported constant (enforceable) or the validator reads numbers written in place (a guess about half the time).
        The failing test follows the decision.
        **Decided 2026-12-27** (the practitioner: *"For 1, as you recommend. For 2 measure."*): a refusing number must
        be an exported constant declared in the ledger, the kernel's read too; and the two values measured first.
        **Measured 2026-12-27** ([the audit](docs/audits/limits-outside-the-ledger.md#point-grid-and-voronoi-measured-2026-12-27),
        probes in `scripts/probes/`): Point grid ran end to end to 290,487 points (Sierra Leone at 500 m, 28 s, 2.2 GB
        of heap), every case refused today; the Voronoi's 50 km governs nothing measured (time flat with extent;
        at most 3 of 20,000 places on another site at any extent the UTM guard allows), and 10,000 sites took 4.2 s.
        Found on the way: `MAX_POINT_RECORDS` does not reach a map or table fed by Point grid, and a run holds 7 to
        10 KB a point. The values are the practitioner's to set from these.
        **Limb three built 2026-12-27:** `scripts/caps-in-place.mjs` in `validate:caps`; `widgets/caps-in-place.json`
        lists 208 expressions, 23 owed (`owedCeiling`). Owed is not declared yet: the chosen-discovery ceiling is full
        (10 of 10), so each owed limit enters the ledger measured, set from a measurement, or removed. Found and fixed:
        that ceiling was checked after the validator's exit and had never failed the gate.
        `tests/a-refusing-number-is-declared.test.mjs` and `tests/the-caps-ceiling-fails-the-gate.test.mjs` failed first.
        **Set 2026-12-27** (the practitioner: *"Agree"*, to removing the Voronoi's 50 km and 100 sites and putting Point
        grid on the measured point limit): Point grid 0.5.0 refuses only past `MAX_POINT_RECORDS` (250,000), each row
        tested in one kernel call; Voronoi catchments 0.9.0 has no width or site count, the projection's guard bounding
        it. `tests/point-grid-and-voronoi-limits-from-measurement.test.mjs` failed first. Owed 23 to 20. The ledger's
        `MAX_POINT_RECORDS` now says what it refuses: it never reached a map or table. Left: the 20 owed; the
        isochrone's 10 sites, passed as an argument, which the reading cannot see; a 4 GB laptop and WebKit.
        **The 20 owed, read and measured 2026-12-27** ([the audit](docs/audits/limits-outside-the-ledger.md#the-20-owed-read-and-measured-2026-12-27);
        the practitioner chose each recommendation): the exact tests' three work caps removed (Two-by-two 0.14.0;
        a million people half ill takes 8.7 s in Chromium, on the page's thread); the means routines, never called,
        deleted; `MAX_SEASONAL_PERIODS`, `MAX_KMER_HITS` and `MAX_ACTIONS` reclassified. Owed 20 to 13.
        **Left:** the regression's buffers grow on demand (0.238 item 9); the two file sizes (5 MB GeoJSON, 2 MB
        network JSON) pushed in Chromium and removed or set; the 5,000 periods declared as a judgement that names the
        date; `MAX_DRAWS_PER_POINT`, `MAX_STRATA`, `MAX_TREND_ROWS`, `MAX_STRATIFIED_EXACT_WIDTH`, `MAX_COLS` declared.
        Offered: the exact computations in a worker, so a large table does not hold the tab.
        **The four in TypeScript, 2026-12-27:** the 5 MB GeoJSON removed with the dead code it guarded; the 2 MB
        network JSON removed (Street network 0.19.2); the 5,000 periods replaced by `MAX_SERIES_PERIODS`, 150,000,
        measured in Chromium after a century by the hour failed at the browser's longest string (Cases by period
        0.19.0, the span stated in Methods). Owed 13 to 9. A receipt that writes a long series compactly is what
        would move that limit.
        **The kernel's four, 2026-12-27** ([the audit](docs/audits/limits-outside-the-ledger.md)): the 1,024 strata and
        1,024 trend levels grow on demand (Two-by-two 0.15.0), and the trend's read of the table, found quadratic while
        pushing it, is one pass; `MAX_DRAWS_PER_POINT` declared; the synthetic points' attempts listed as not a limit.
        Owed 9 to 5. Left: `MAX_STRATIFIED_EXACT_WIDTH` (0.238 item 11), and `MAX_COLS`, `MAX_ROWS`, `MAX_CELLS` and the
        8,000,000 with the regression's buffers (0.238 item 9). **Found:** 100,000 trend levels cannot be saved, their
        scores held in the workflow document in local storage.
    **What the field epidemiology audit contributes and this batch does not hold:** `fepi-7` (DHIS2 Tracker events,
    org-unit GeoJSON, Go.Data/SORMAS/ODK presets), `fepi-8` (the day-over-day SitRep delta), `fepi-10` (the
    stratified outbreak Table 1 and the cluster-survey sizing helper), and within `fepi-5` the $R_t$ estimators and
    the contact-monitoring roster. Admitted findings; they stay in the audit.

    **Added 2026-12-18: the data science and data engineering audit, the ninth of the day.**
    [`data_science_audit.md`](docs/audits/data_science_audit.md), on the practitioner's *"Pretend you are a data
    science expert. Can you do the same audit and write it up under docs/audit?"*, `ds-1` to `ds-10` across a ten-stage
    lifecycle. **Admitted after a validation pass** recorded as its section 6: six of ten re-read at their cited
    locations, **all six confirmed**, absence claims first because that is where the GIS and field epidemiology audits
    each had one wrong. `ds-2`, `ds-5`, `ds-8` and `ds-10` were **not** re-read, which is a thinner basis than the
    other two audits had and is stated rather than assumed. Two things changed: one recommendation is stale, and one
    finding splits.
    35. **`ds-4`, live half: a numeric column that travels undeclared, now that the declaration is load-bearing.**
        `src/one-row-per-value.ts:46` writes `String(1/values.length)` into the share column and `:65` never adds it to
        `numericKeys`. **Before 2026-12-17 that cost nothing** -- every key loaded as text regardless -- but 0.234
        item 1 (`1d69db6d`) made `numericKeys` the thing that decides `REAL` from `TEXT` in both `As SQL` and the
        runtime (`src/query-tables.ts:88` types from `numbers`, which `sqlRowsOf` now fills). So fixing `sql-1` turned
        *"`numericKeys` is ignored"* into *"`numericKeys` is relied upon"*, and **every `table -> table` step that mints
        a numeric key column without declaring it became wrong in the same moment** -- wider than the one step named,
        and Gemini's own recommendation says so. **Not a regression and no reason to hold 0.234:** the column was text
        before the fix and is text after it. The work is a sweep of every step that adds a key column, failing test
        first (`a-repair-needs-a-failing-test`): a `One row per value` output queried for `share > 0.5` or averaged,
        which a declared column answers and an undeclared one does not. **Tier 1 by `efficiency-and-effectiveness-first`:
        it is a wrong number, not a missing feature.**
    36. **`ds-4`, struck half, recorded so it is not re-found.** The audit's second `numericKeys` citation --
        `sqlRowsOf` loading declared columns as `TEXT`, with *"9" > "50"* filtering and zero-imputed `AVG` -- **was
        repaired on 2026-12-17**, one day before the audit was written, and `src/sql-equivalent.ts:57-70` carries the
        fix and the measured case (`AVG` over 1000, 9 and an empty cell gave 336.33 instead of 504.5). The audit cited
        `sql-1` from the SQL audit, which was accurate when *that* audit was written. No work; the entry exists so the
        next reader of `ds-4` does not go looking.
    37. **`ds-3`'s Parquet limb is a wiring job, not an adoption.** The recommendation to *"evaluate a zero-network
        WASM Parquet reader/writer"* is stale: **`hyparquet` and `hyparquet-compressors` already ship** and are already
        exercised on Overture Maps data in `src/overture-network.ts` and `src/overture-places.ts`. The finding holds --
        `.parquet` cannot be imported as a table -- but the cost is wiring the shipped reader to `Tabular data`. 0.235
        already bumps `hyparquet` 1.31.3 -> 1.35.1 in the dependency table, so **either do the two together or keep
        them well apart**; a reader newly wired and newly bumped in one gate tells you nothing about which moved.
        The delimiter half is separate and is confirmed: `src/input-data.ts:71` hard-codes `if(c===',')endField()` and
        `delimiterOf` is reachable only from the typed/pasted path, so a semicolon file lands as one column, silently.
        **Done 2026-12-27, both halves** (Tabular data 0.38.0): `src/parquet-table.ts` reads a `.parquet` file with the
        shipped `hyparquet` 1.31.3 (not bumped with it: the bump stays in the dependency group), each cell written as a
        CSV of it would say it; hyparquet's own DECIMAL is a float product (12.34 came out 12.340000000000002), so a
        decimal is written at its declared scale. `csvDelimiter` in `src/input-data.ts`, quote-aware, decides a file's
        separator from its header line, for a file, a fetched file and typed text alike. Tests
        `a-parquet-file-is-read-as-a-table` (unit, failing before; browser, Chromium), on a pyarrow-written fixture.
        Not done: Point data's CSV reader still reads commas only; a Parquet file larger than the table's file limit is
        refused by size as any file is, never read in row groups.
        **Point data's done 2026-12-27** (the practitioner: *"Next"*): Point data 0.27.0 reads a CSV with the separator
        its header line uses (`tests/points-from-a-semicolon-or-tab-csv.browser.mjs`, Chromium, both failing first), and
        so does a data dictionary in Describe columns…, Tabular data 0.38.1
        (`tests/a-dictionary-csv-is-read-with-its-separator.test.mjs`, two of three failing first). Every CSV reader
        that reads a person's file now decides its separator; the pinned lake and river tables are Fieldwork's own,
        written with commas.
    38. **`ds-7`'s interaction terms, admissible only as a declared term.** `src/regression.ts:9` states: *"WHAT IS NOT
        DONE FOR THE PRACTITIONER. Variables are not chosen, interactions are not added."* Read in context that is
        non-automation, not refusal -- so `A x B` is admissible as a term the practitioner declares and not as
        something Fieldwork proposes, which is what `ai-builds-expertise` and `statements-are-scaffolding` would also
        say. The same paragraph sets the acceptance test: the design matrix is built *"the way R's model.matrix does
        for the terms used"*, so an interaction must reproduce R's `A:B` expansion column for column -- a Validation
        Lab check, not a unit test.
        **Found done 2026-12-27:** one declared interaction shipped in Regression 0.15.0 on 2026-12-19 (the practitioner's
        yes that day), checked against statsmodels by lab check 79 (patsy builds the columns). Left: an interaction
        with strata, which check 79's fixture does not hold; added at the end-of-batch fixture re-export.
        **Added 2026-12-27** (the practitioner: *"Next"*): `regression-counts-001` gains a Poisson interaction within
        age groups as strata; [validation-lab #48](https://github.com/fieldwork-app/validation-lab/pull/48), 48 of 48
        figures, 285 in all, agrees. Found: within strata Fieldwork reports the conditional log-likelihood (each
        stratum's events given its total), not the one-indicator-per-stratum model's; the coefficients are the same,
        nothing shows the figure, and the profile intervals use its differences, so the check now states and
        recomputes the conditional one. **Merged 2026-12-27; parity recorded** at Regression 0.19.0, the lab pinned at
        c6ecb78, current. Left: an interaction within matched sets.
    39. **Re-read the four findings this pass did not, before anything is built on them.** `ds-2` first: its whole-DAG
        re-execution and eager boot hydration claim is the one `efficiency-and-effectiveness-first` would put near the
        front, and `gains-audit-is-running` wants a measured before-and-after that the audit does not carry. Then
        `ds-5`, `ds-8`, `ds-10`. A claim admitted on another claim's strength is not admitted.
    40. **Done 2026-12-20: what a workflow needs a connection for, said beside its run state** (the practitioner:
        *"if the workflow needs an online fetch can we add a small indicator about network required or something
        similar?"*, then *"If the data for the workflow are fetched already then no need for network. If workflow
        needs online basemap then network required."*). `src/network-needs.ts` lists, from an inventory of every step
        type: a fetched table not on this device, a street network not downloaded, an offered map image not placed,
        satellite files, a raster streamed from a URL that Sample a raster reads, and an online basemap. Steps that
        reach a service only from Configure… keep what they found and are not listed. **Needs a connection** shows only
        then, and pressed, says each step and why (tests/network-needs.test.mjs, tests/network-needs.browser.mjs,
        Chromium). Not established: tiles a static figure has kept are counted as needing the network still, since the
        tile store is asynchronous; the label errs toward saying so.
    **What the data science audit contributes and this batch does not hold:** `ds-1` (the columnar `DataTable` backing
    store), `ds-6` (histogram, boxplot and a correlation matrix), `ds-8` (`PCA`, clustering, penalized GLM), `ds-9`
    (graph centrality and forecasting), and `ds-10` (notebook export, which is
    `dive-deeper-is-separate-and-deferred`). Admitted findings; they stay in the audit. **Note on `ds-6` and `ds-7`:**
    both overlap the biostatistics audit's `stat-*` findings, and whichever is scheduled first should carry the other's
    citation rather than build twice.

    41. **Move points in a donut keeps each point within its boundary and out of water** (TODO item 21's containing
        boundary; gis-7's recommendation, *"accept an optional containing boundary (Study area or source polygon) via
        deterministic seeded rejection sampling"*). **Decided 2026-12-20** (the practitioner: *"Polygons or study areas
        but not to bodies of water within polygons or study areas"*, and, for a point that cannot be kept inside, *"Move
        it anyway, flag it"*): an optional **Keep within** input, a polygon layer or a study area, each point kept in the
        polygon its original is in; an optional **Keep out of water** input; a draw outside is redrawn from the same
        seed, so the moves are reproducible and each draw's distribution is kept, conditioned on where a point may go.
        Whether a point can be kept inside is decided before drawing, from the ring and the allowed ground; one that
        cannot, or whose original is in no polygon, is moved without the boundary and named in the step and the data
        quality tab. No cut-off on redraws: the overlay's own precision is where a sliver stops counting as ground, and
        the redraws are reported. Without a boundary every saved workflow moves its points as before.
        **Built 2026-12-20, donut_geomask 0.9.0:** `kernel/src/donut.rs` `donut_bounded_run` (the quick path where no
        edge is near the ring; otherwise the ring met with its polygon and the water near it, and a point of what is
        left confirmed by the tests a draw is held to); the ports `area`, `polygons` and `water` (Keep within, Keep out
        of water), both boundaries at once refused; the Preview by the run's own function; the Result's "Kept inside";
        the flag, one row per point (`PointNotKeptInside`, declared in the ontology), and the receipt's `fw:keptWithin`,
        `fw:keptOutOfWater`, `fw:redrawCount`, `fw:redrawnPointCount`, `fw:notKeptCount` and `fw:notKeptReason`, shaped.
        Tests: kernel (two of three failing on a stub), `tests/geoprivacy.test.mjs` (failing first on a wasm-only
        allocator defect the native tests could not see), `tests/donut-kept-within.browser.mjs` (Chromium; written after
        the code, not seen failing). **Still open:** the lab's independent check of the bounded draw (check 81 is
        `computation-changed`: it still covers the unbounded move); a ring across the antimeridian (gis-8, item 20);
        item 42's curated water.
    42. **A curated list of boundaries with water inside them**, in the boundaries sibling repo (the practitioner,
        2026-12-20: *"We can also probably keep a curated list of boundaries that have water polygons inside?"*, then
        *"Yes"* to the plan). Beside each level: which units hold water, how much (count, km², share of the unit) and
        from which source; the water polygons as their source published them, grouped by the unit they fall in. Lakes
        and reservoirs from HydroLAKES (CC BY 4.0; its own 10 ha minimum, stated); river areas from OpenStreetMap
        riverbanks (ODbL, share-alike, in folders of their own). Pinned, and reviewed six-monthly as the census tables
        are; a unit with none listed says whether none was recorded or it was not curated. Then Move points in a donut
        uses a curated unit's water without being asked, and the receipt names the source; the same list gives land
        area for rates per km². HydroLAKES is several hundred MB: asked before it is downloaded.
        **Lakes held 2026-12-20** (boundaries `3f10378`): HydroLAKES 1.0 for the BRA, COD, KOR, RWA and SLE levels,
        21,209, 944, 630, 66 and 58 lakes, 47 MB in all. The USA's 104,488 lakes (about 196 MB) and the rest of North
        America are left for now (the practitioner: *"Leave USA lakes / North America for now."*). Not done: the
        OpenStreetMap riverbanks, and the donut using the held water without being asked.
        **The donut, done 2026-12-26** (Move points in a donut 0.13.0): the catalogue now pins each level's
        `water/hydrolakes/` files and each country's lake parts (`scripts/pin-boundaries.mjs`); a donut whose study area
        was picked from such a level reads the lakes in its units (`src/held-water.ts`), every file checked against its
        pin, and the receipt names HydroLAKES, the lake count and the commit. Opt-out in Configure. Test
        `a-donut-keeps-out-of-the-held-lakes`, failing before (Rutsiro and Lake Kivu). Only a study area: a polygon
        layer from a held level carries no boundaryID, so it is not matched. **Left:** the riverbanks (a download, to ask),
        and land area for rates per km².
        **Land area, done 2026-12-26** (the practitioner chose *"Per unit, then Rate"*; Polygon layer 0.12.0, Rate with a
        denominator 0.12.0): a Polygon layer of study areas' parts from a held level carries the level's `units.csv` as
        published, and `land_km2` (unit less lakes); merged parts add their areas, the lake count left empty. Rate reads a
        polygon layer and divides by km², as a ratio only. Tests `land-area-per-unit` and `a-rate-per-km2-of-held-land`
        (failing before). **Left:** the riverbanks (a download, to ask), which land_km2 does not leave out; a lab check of
        the land figures against shapely and pyproj on the units and lakes themselves.
        **River areas, done 2026-12-26** (the practitioner: *"OK to downloads from Geofabrik"*; boundaries `2b6feff`, Polygon
        layer 0.13.0): Geofabrik's free shapefiles, extract 2026-12-25, class `riverbank`, ODbL, in `osm-riverbanks`
        folders of their own (`scripts/build_riverbanks.py` there). Held for RWA ADM1 (233 areas, 23.5 km², 23.4 not
        lake), RWA ADM2 (233, 26.8 km², 26.6) and SLE ADM0 (196, 476.6 km², 475.4). The two RWA levels' totals differ
        because geoBoundaries draws their outlines differently (README there). `land_km2` = unit − lake −
        river_km2_not_lake where the river list is pinned; the receipt names it (`fw:riverAreasFrom`) and ODbL. Test
        `land-area-per-unit`, failing before; `a-rate-per-km2-of-held-land` now holds Rutsiro at 664.905 km². **Left:**
        ~~river areas for BRA, COD and KOR~~; the donut keeping out of river areas too; the lab check of
        the land figures; the six-monthly review of both lists.
        **River areas for COD, KOR and BRA, done 2026-12-28** (the practitioner: *"Yes"*; boundaries `c4d900f`,
        `a94c5ed`; Polygon layer 0.13.1): Geofabrik's extracts of 2026-12-27, md5 as published. COD ADM1 1,734 areas,
        13,096.2 km² (13,020.4 not lake), ADM2 1,711, 12,530.9 km², in 154 of 189 units: the two levels differ by 565 km²,
        by their outlines, where not measured. KOR ADM1 2,060, 691.0 km² (645.4). **Brazil has no single free shapefile**,
        so its river areas are Sudeste's (ES, MG, RJ, SP; `COVERS` in the script): ADM1 the four states, 2,153.5 km²
        (1,601.2), ADM2 1,666 municipalities, 662 with river areas; the other 23 states are not listed, so they have no
        land figure, and the receipt says why (`riverAreaWords`). The script also wrote every extract's URL under
        `africa/`; it now writes each under its own region. `tests/river-areas-held-for-every-level-built.test.mjs`
        failed first. The parts add 87 MB to the boundaries repository (COD 44, BRA 36, KOR 7).
    43. **Every gallery figure reads** (the practitioner, 2026-12-20: *"Each gallery chart should pass a readability test so
        we can adjust them"*, after *"the phylogenetic tree in the gallery probably warrants a whole page treatment because
        it's hard to read"*; closes experiment 256's A1). `tests/gallery-figures-are-readable.browser.mjs` holds each
        figure of the charts example's gallery, on a 1300 px screen, to two qualities: its smallest visible text at
        14 px or more as shown, and no two visible labels overlapping. Measured 2026-12-20 (Chromium): **0 of 52 pass**.
        Every figure is drawn for a 620 px column and shown at 314 px, two to a row on the print page, so 14 px text
        shows at about 6.7 px; three also overlap (Lookup, and both DTP1 maps' keys). Tried: drawn at 314 px, text
        rises to about 13 px and labels overlap on 32 figures. **Decided 2026-12-20, *"Wider on screen"*:** two to a
        row on a wider page on screen, each figure drawn at the width it is shown, the dense ones full width; printing
        keeps the page's width. **Built 2026-12-20, 52 of 52 pass, on the Notes tab and in Draft** (Chart 0.40.0, Map
        0.65.1, Network 0.3.0): the Notes tab, between the palette and the Inspector, has about 800 px, so its gallery
        shows one to a row where two would be under 490 px each; Draft, the whole window, two to a row at 549 px; a
        width somebody sets is kept as set. Each figure is drawn for its shown width less its 18 px frame; panelled
        charts and titles narrowed to it; long bar names set level on lines; a map's key spaced for its larger text; an
        inset marks north once; network names placed with room between. The test is a browser test, so the full gate
        runs it, skipped where example-charts is not beside the repository. Not done: WebKit, print. **The donut's drawing
        built 2026-12-20** (Move points in a donut 0.11.0): a Configure… setting, off to start, puts the drawing of the
        moves in the notes and the gallery, because it shows where every point was; John Snow's example turns it on.
        example-charts `94ec22a` takes entries 50 and 51 from `snow-geoprivacy` in place of six made-up homes. Both pass
        the test: 50 at 16 px smallest text, 51 at 14 px, no overlaps. The test counts label against label, not label
        against point; the drawing's labels got a wider halo after a look at 50, where they sat over the dense deaths.
        To build, as planned:
        - the gallery's page wider on screen, and each chart, map, network and tree drawn at the width it is shown;
        - a figure's default width in a gallery by what it is: the tree and the networks full width, and any other the
          test finds crowded at half;
        - Chart's smallest text 14 px (its axis labels drew at about 13 px at the width shown), and the panelled
          charts, which ignore the width they are given (Trellis, the pyramids, Argmax, difference from average);
        - Map's key not overlapping its title (both DTP1 maps), and the 2.7 px text on Lycoming's map;
        - each figure the test still lists, adjusted one by one until it passes; the test then joins the gate;
        - the donut's own drawing taken as a figure, as the tree's is, so John Snow's write-up and the gallery's
          entries 50 and 51 show it from `snow-geoprivacy` (the practitioner, 2026-12-20: *"Yes to 50 and 51 and add
          the same donut visual to John Snow"*).
    **What this batch does not hold:** `ped-1`, `ped-3`, `ped-4`, `ped-7`, `ped-8`, `cfg-3` to `cfg-6`, `id-2`,
    `id-3`, `ui-2`, `ui-3`, `ui-4`, `ui-7`, `ui-8`, `stat-2`, `stat-4`, `stat-6`, `stat-8`, `stat-10`, `lab-1`,
    `lab-2` and `lab-5`. They are admitted findings and stay in their audits; they are not scheduled, and their
    absence here is a judgement about order, not about whether they are real.
  - **0.236, merged 2026-12-24** as [PR #68](https://github.com/fieldwork-app/fieldwork/pull/68) (`b29f20be`), after its review was answered in `ea8e2a2a` and checks 82 and 85 re-run (validation-lab #32, parity in `2b097201`); the gate on `ea8e2a2a` passed 1,046 with one environmental failure (the Brazil dengue scan, which passed alone), check:fast green on `2b097201`. Opened 2026-12-22. Planned 2026-12-21 (the practitioner, on 0.235's red gate: *"Yes let's do the PR and solve the red in
    the next batch first by digging into it."*). The red was dug into and repaired inside 0.235 instead (`ebec3202`,
    gate green: 1,036 passed, 17 skipped), so what this batch opens on is the half of it the repair does not answer. In
    order:
    **Priorities, set 2026-12-22** (the practitioner: *"Yes add them to as batches to 0.236 and 0.237. We also decided
    the dependency TODO's are spread across batches. The TODO from multiple audits are our priority to finish. Before
    that the two open items (Chromium abort) as top priority."*). First, item 1's two open steps: the worker's own
    target, then Chromium 156's tracker. Then the audit findings 0.235 opened and merged without finishing, item 3
    below. This batch takes the first half, and 0.237 the second. 0.235's entries stay the record of each finding;
    the lists below are the schedule. The dependency group stays one a batch, as the table under "Dependencies, one
    group a batch" spreads it, after the audit items. Item 2 is built but for what it names as still open.
    1. **Why Chromium aborts the load, which the repair does not explain.** The red itself is fixed in 0.235, so this is
       the cause and not the symptom. `a-reload-shows-the-last-run.browser.mjs` used to time out at line 65 on
       `html[data-ready]`: the page showed `index.html`'s static shell ("Ready to run" is literal
       markup there) and `build/app.js` never evaluated. It was named in
       [PR #65](https://github.com/fieldwork-app/fieldwork/pull/65#issuecomment-7919963068). **What is established:** it is a
       regression, not starvation -- `main` `41ba7eee` passed 12 of 12 and `ec050e4e` 24 of 24, and the bisect ends at
       `efaaf36c` (the displacement matrix); within that commit the trigger is the new `src/distance-matrix.ts`, imported by
       `run-spatial.ts` and `distance-ui.ts`, and `core.ts`'s two lines, none of which runs at startup, so what changed is
       the chunk graph. Run alone it fails about one run in four. It needs the service worker: with
       `test.use({serviceWorkers:'block'})` the test passed 3 of 3 under three workers, where it failed 6 of 6 with the
       worker live. On a stuck page every module is served from the service worker's cache, Chromium aborts 9 to 32 chunk
       requests in one millisecond about 75 ms after navigation (`net::ERR_ABORTED`), the module script fires `error`, and
       there is no page error or console message; a later `import('/build/app.js')` starts the app. **Ruled out:** requests
       left in flight by the old page, the worker's takeover or a non-200 reply from it, the kernel bytes, the
       `distance-matrix` build entry alone, new import cycles; holding startup on a recovery promise brought it to 1 of 16,
       not 0. **What it does not establish:** why Chromium aborts the load. **Next:** Chromium's net log and a trace of a
       stuck page, then the repair, with this test repeated as the failing test. A reload when the app script fails to load
       was proposed and not chosen; it is to be weighed only once the cause is known.
       **Repaired 2026-12-21, and the cause is narrowed but not settled.** Two things were added to what was established
       above. First, Chromium's own net log of a stuck start (`--log-net-log`, capture mode Everything, which the earlier
       work had not tried) holds **no request for any chunk at all**: the navigation, the four stylesheets and
       `build/app.js` reach the network, and the imports that fail never become a network request. So the fetch events
       are aborted inside the service worker, which is why no failure, no status and no page error is visible anywhere.
       Second, anything that gives the worker more to do removes the failure: a `console.log` at the top of its fetch
       handler, or a side-channel `fetch` per chunk event, each passed 8 of 8 where the same build failed 3 of 8. The
       mechanism consistent with both is that the worker is torn down as the page that was its only client is replaced,
       and the batch of fetch events dispatched to it next is failed rather than retried. **Still not established:** why
       Chromium fails them instead of restarting the worker, so this is a narrowing and not a cause.
       **The repair chosen is therefore the one that was deferred**, and it is deliberate: whatever aborts a chunk, a
       module script fails as a whole, and the application's own behaviour -- a static shell with nothing bound, no
       error and nothing to press -- is wrong independently of the abort. `index.html` now watches the module element
       for `error` and, where the application never reached `data-ready`, reloads once (`fieldwork-start-retry` in
       `sessionStorage`, cleared by `app.ts` when a start succeeds); a second failure puts `#start-failed` on the page
       in words. `tests/a-start-the-browser-cut-off-is-tried-again.browser.mjs` holds both cases with the chunk refused
       by the test rather than by a cache, and both were seen failing on the markup before. `a-reload-shows-the-last-run`
       passed 10 of 10 where it had failed 3 of 8, and the recovery was seen to fire in 5 of 12 instrumented runs (6 to
       35 requests aborted each time, and the extra start after them).
       **Measured and not the cause, recorded so it is not tried twice:** `?forget-datasets` does not stop the rest of
       `app.ts` from running, so the page registers the service worker, starts the reasoner and writes to storage while
       its own databases are being deleted and it is about to replace itself. Holding the module on a promise that never
       resolves, so none of that happens, still failed 3 of 10. It is a defect of its own and has no failing test, so it
       is not repaired here.
       **The repair stays and the cause is dug into here** (the practitioner, 2026-12-21: *"Keep the repair and dig
       deeper in next batch"*). The repair is not a reason to stop: it recovers the start, it does not explain the
       abort, and the same abort reaches any page the worker serves.
       **The obstacle to look at first is that the measurement changes the thing measured.** A `console.log` in the
       fetch handler and a side-channel `fetch` per event each made it pass, so worker-side evidence has to arrive
       without giving the worker work.
       **Six of those experiments were run, 2026-12-21** (the practitioner: *"Let's dig"*), each on the repaired build,
       counting `net::ERR_ABORTED` on the page and the main frame's navigations from just before the navigation under
       test. The abort count and the navigation count agree in every single run: a run with no abort takes one
       navigation fewer than a run with aborts, which is the repair's recovery reload firing exactly when something was
       aborted and never otherwise. Measured:
       | Arm | Runs with aborts |
       |---|---|
       | The whole sequence through `?forget-datasets` (the control) | 2 of 10 |
       | An inert same-origin client (`key.html`, controller confirmed) held open across it | 6 of 10 |
       | A plain start in place of the forget flow, the sequence otherwise whole | 0 of 12 |
       | The workflow run, then a start cut short at 150 ms, nothing forgotten | 3 of 12 |
       | The workflow run, the kept runs emptied, then a start cut short | 5 of 14 |
       | A warm start, then a start cut short, and nothing else | 0 of 16 |
       | The example opened and not run, then a start cut short | 0 of 16 |
       | The same, idling 7 s so the elapsed time matches an arm that reproduces | 0 of 14 |
       **Three theories are dead.** The worker does *not* lose its last client: a controlled second client held open
       across the navigation did not stop the aborts, and coincided with more of them. `?forget-datasets` is *not* the
       cause: the same sequence with a plain start in its place gave 0 of 12, while cutting a start short with nothing
       forgotten at all reproduces at the control's own rate. Neither is the kept run: emptying the runs store first
       (`kept=0` confirmed each run) reproduced 5 of 14. And it is not the clock -- idling for the run's duration at
       the same 11.4 s wall time gave 0 of 14.
       **What two conditions are now established as necessary.** The workflow must have been run, and a navigation must
       land while the module graph is still being fetched. Neither alone does it: a warm start cut short is 0 of 16, and
       the example opened but never run is 0 of 16. With the earlier result that blocking the service worker makes the
       whole thing pass 10 of 10, the account consistent with every arm is that a run leaves the worker serving a much
       larger set of cached chunks, and a navigation arriving mid-load leaves the next document's chunk events failed
       inside the worker rather than retried -- which is why the net log holds no chunk request at all.
       **What this does not establish:** why the events are failed rather than retried, which is still the open question
       and still needs evidence from inside the worker. The reach is wider than first thought: any page the worker
       serves, after any run, that is navigated away from mid-load.
       **Found on the way, and a defect of its own:** with a second Fieldwork tab open, forgetting datasets never
       finishes. The second tab holds an open connection to `fieldwork-runs`, so the flow's `deleteDatabase` is blocked
       and waits for it; every later `open` queues behind the blocked delete and the page hangs. It has no failing test
       and is not repaired here.
       **The worker logged from inside, 2026-12-21**, on a copy of the repaired build served apart (Chromium
       156.0.8078.4), with a `BroadcastChannel` read by a second page held open for the whole test. Three builds of the
       worker, the real test run 10 times on each, aborts counted per run:
       | Worker | Runs with aborts |
       |---|---|
       | No probe | 6 of 10 (6 to 35 requests) |
       | A message at script start, install and activate only | 6 of 10 (6 to 39) |
       | The same, and a message as every fetch event arrives and as its answer settles | 0 of 10 |
       **The worker is not torn down.** In every run, aborted or clean, the worker's script started exactly once, about
       9.7 s before the aborts, and never again: the same instance served the page before the aborts and the recovery
       reload after them, so a worker stopped and restarted, the account this item carried until now, is ruled out
       directly as well as by the held-open client. In every aborted run the aborts fall 85 to 108 ms after the
       navigation to `/` that `?forget-datasets` returns to, and the recovery reload follows 25 to 50 ms after that.
       **A message per fetch event hides it**, the third kind of per-event work to do so after the `console.log` and
       the side-channel `fetch`, so whether the failed events were ever dispatched to the worker is still not seen.
       **Not reproduced outside the test:** a script of its own that runs the example and cuts a start short at 150 ms
       gave 0 of 12 under each worker, and 0 of 12 with a page route added as the fixture's are; what the test does that
       the script does not is not yet named. The short reproduction recorded above was not kept and was not rebuilt.
       **Next, in this order:**
         - **Ask the worker's own target.** `ServiceWorker.enable` is not on the session `browser.newBrowserCDPSession()`
           gives (checked: "wasn't found"), so reach it through `Target.setDiscoverTargets` and attach to the
           `service_worker` target, or read `chrome://serviceworker-internals`. Restarting is answered (above); what is
           left is whether the failed events were dispatched to the worker at all, which the target's Network domain
           can say without the worker doing any work of its own.
         - **Then upstream**, on Chromium 156.0.8078.4: search its bug tracker before writing any more of our own
           explanation.
       **Found, 2026-12-22: the body of a response breaks while it is read, and a cache held open ends it.** The
       practitioner set these two steps as top priority. On the scratchpad copy of the repaired build, the real test:
       - **The page's own network log** (CDP on the page, `Network` and `ServiceWorker`; 8 of 10 runs still aborted
         with it attached). Every aborted request belongs to the page `?forget-datasets` returns to, none had a response,
         and all were issued in one batch at about 16 ms and failed within 1 ms of each other at about 50 ms, while the
         worker went on answering that page's other requests after them (161 and 194 answers after, in two runs). The
         worker stayed one running version throughout. 42 different chunks failed across runs, none every time.
       - **Chromium's own trace** (`browser.startTracing`, category `ServiceWorker`; 7 of 8 runs aborted with it on).
         For a failed chunk the fetch event was dispatched unqueued, every fetch event finished `COMPLETED`, the worker
         answered with a response stream, and 19 loads ended `CommitCompleted` with `net::ERR_ABORTED`, reason "Body
         reading completed": the 19 the page saw fail in that run. So the events were dispatched and answered, and it
         is the body, read from Cache Storage, that breaks part way.
       - **Ruled out on the way:** the test's own read of `fieldwork-runs` at commit (7 of 10 without it); a read of
         the previous page cut off (the `?forget-datasets` page finished all 352 of its requests in every run); any
         cache deleted while the page loads (the worker's sweep runs only on activate, and `terrio.ts` deletes only
         `terrio-` caches).
       - **The repair, as an A/B on the same build** (the worker rebuilt byte-identical to the control): opening the
         cache once and holding it, where every request had opened it afresh, gave **0 of 20 runs with aborts**,
         against 27 of 38 across today's runs of the control (5 of 10 on the control rebuilt beside it). In the
         repository: `src/sw.ts` holds each cache it opens, its own and an earlier build's, and drops one it sweeps;
         `tests/a-worker-serves-its-own-build.test.mjs` fails on the worker before (25 opens for 25 requests) and
         passes; `a-reload-shows-the-last-run` now also fails on any `/build/` file aborted, which it did in 1 of 6
         runs on the worker before, and passed 10 of 10 after, with `a-start-the-browser-cut-off-is-tried-again`, Chromium.
       **Corrected:** the net log's silence was read above as the fetch events aborting inside the worker. A request
       the worker answers from its cache never reaches the network, so that silence holds for a good start too.
       **Upstream, the same day: a Chromium defect, fixed.** Chromium commit `bba627ef8072e7a1ab29a448e147c8f38df4e650`
       ("[ServiceWorker] Reset StreamWaiter before waiting on cached metadata", 2026-12-10, "Fixed: 587018903", in
       `content/renderer/service_worker/service_worker_subresource_loader.cc`): when a worker serves a script with
       cached metadata, the body can finish before the metadata is read, and "If GC on the service worker thread then
       collects FetchLoaderClient and closes the ServiceWorkerStreamCallback pipe, the disconnect handler invokes
       OnAborted() and fails the already completed response with net::ERR_ABORTED". Our trace is that: the side-data
       reads, and `CommitCompleted` with `ERR_ABORTED`, "Body reading completed". **So the account above is corrected:**
       it is a garbage collection in the worker, not a cache closed. Holding the cache makes less garbage per request,
       so a collection falls in the window less often; it makes the race rarer and does not remove it, which is why
       the three probes that gave the worker more work (and more garbage, or different timing) also changed it. The
       bug itself (issues.chromium.org/issues/587018903) needs a sign-in and was not read. Another project's issue
       says the fix first shipped in Chromium 161.0.8213.0; the commit page names no release, so that is not
       confirmed. Two other projects met it and worked around it: one with a reload, as `index.html` does; one by
       answering hashed build files with a response rebuilt from the cached bytes, which carries no metadata and so
       cannot be failed this way, at the cost of V8's code cache for those files.
       **The held cache was not the repair** (the practitioner updated Chrome, 2026-12-22: 159.0.8154.113). The same
       test in that Chrome: the worker as it was, 9 of 10 runs aborted; the held cache, **10 of 10**, with more aborts
       a run (24 to 108) and the test failing. So in Chromium 156 it only moved when a collection fell. **A fresh
       Response around the cached body** (status and headers kept, no metadata): 0 of 10 in Chrome 159 and 0 of 10 in
       Chromium 156, and with the held cache, 0 of 10 in Chrome 159. A warm start to `data-ready` in Chrome 159, 16
       starts each: median 184 ms as it was, 182 ms fresh, so the lost code cache did not show. In the repository,
       `src/sw.ts` answers every file it takes from a cache as a fresh response; the held cache stays, for fewer calls
       only. `tests/a-worker-serves-its-own-build.test.mjs` fails on the held-only worker (the cache's own response
       handed to the page) and passes. **Not established:** the code cache's cost on a slower device or a cold start;
       WebKit, which was not run. The one reload in `index.html` stays, as decided; it can be weighed again once
       Chrome has the fix, reported (not confirmed) as Chromium 161.
    2. **The phylogenetic tree reads, and the gallery test measures crowding** (the practitioner, 2026-12-21, on a
       screenshot of the Makona tree in the charts example's gallery: *"Yes to 1 and 3"*, of three offered). Item 43
       made the tree full width and its text 14 px, and its test passes, but the tree still does not read: 1,610 tips
       are drawn 0.45 px apart (`rowStep` in `phyloTreeSvg`, 560 px shared among the tips, floor 0.45) with 2 px tip
       dots, so whole clades merge, no lineage can be followed, and no axis gives a branch's length. The test passes
       because it measures text and labels, never marks.
       - **1, a whole-page view.** The gallery keeps a summary of the tree, and the whole tree gets a page of its own,
         full height at about 4 to 6 px a tip, with an axis in the tree's own branch unit and clades that can be
         collapsed.
       - **3, a crowding test in item 43's test.** Beside the 14 px text and the labels, each figure's point marks
         hidden by other marks, as shown. Measured on every figure before a floor is proposed: the floor is a decision.
       Not chosen: the gallery figure alone made tall enough to read (about 6,400 px).
       **3 measured, 2026-12-22** (Chromium, the charts example at its pin; recorded in the test's JSON as `marks`,
       `marksHidden`, `hiddenShare`, failing nothing until a floor is decided). 18 of the 52 figures draw point marks;
       9 have some hidden, on the Notes tab (Draft in brackets where it differs): Eurosurveillance co-authors 85%
       (42%), the Makona tree 53% (43%), countries publishing together 51% (30%), donut geomasking 48%, the line with a
       confidence band 34%, filled circles 31% (36%), varying stroke dash 2 of 7, markers with invalid values 3 of 12,
       the scatterplot 18% (23%); the other 9 none. **What it does not establish:** the 34 figures without point marks
       are not measured at all (bars, areas, lines, and a map's points where they are drawn as paths: map 41 counts 2),
       and the three line charts' few hidden marks have not been looked at, so whether they are coincident data or a
       second layer drawn over the first is not known. The two scatterplots' overlaps are the cars data's own repeated
       values, so a floor of none would fail figures that draw their data correctly.
       **Built 2026-12-22, 1 of the two** (Phylogenetic tree 0.2.0; the practitioner, asked whether Gemini was still on
       the renderer: *"Currently Gemini is not working on any widget"*). The summary collapses every clade of at most
       `t` tips, for the least `t` that brings the rows within 35 (560 px at 16 px a row): the Makona tree is 34 rows,
       22 clades, each a wedge from its root to its furthest tip, divided among its countries in proportion, its tip
       count beside it at 14 px. **Open the whole tree** under it (the notes, the gallery and a draft; not printed)
       opens the full window: every tip 5 px apart, a square at each clade's root to collapse it, a wedge to open it,
       and the summary or every clade one press away. An axis above and below, in the branch unit, or on the calendar
       where the tree is in years and the middle nine tenths of its dated tips put the root within a month of one
       another; the Makona tips agree to within five hours, on December 2013. Configure… previews a large tree whole.
       Measured: the tree's hidden marks 53% to 0% on the Notes tab, 43% to 0% in Draft. **Not done:** the floor for
       3 (asked); a keyboard can open wedges but not reach the squares (1,609 of them as tab stops was not tried);
       WebKit; the whole tree printed.
       **The worked example itself, 2026-12-22** (the practitioner: *"The phylogeny tree is still not drawn in the West
       Africa Ebola worked example 2014-2015"*). Run in the browser, its workflow 6 drew the tree in one place only, the
       Inspector's column: the old drawing, 1,610 tips in 560 px inside a 360 px box, cut off at the side. Results
       lists outputs only, and the tree is a source; the Notes tab and a publication draft show an input's picture only
       in a gallery, which this example does not make. Repaired: the Inspector's Result opens the whole tree on its
       page, as the donut's moves open, and Download tree (SVG) saves the whole tree with its axis
       (`tests/genomic-widgets.browser.mjs` asserts no tree drawn in the column, and the page opening with every tip).
       **The source's picture in Results, the notes and a draft, 2026-12-22** (the practitioner, of those three and
       the stale catalogue note: *"Yes correct all"*, taken as both places, for every source picture, the tree and a
       georeferenced map image alike). Results: a tab of its own after the outputs, `<step>-picture`, so selecting the
       step opens it; composed in the view from the workflow that ran, the run itself unchanged and its outputs counted
       as before. The notes: a source's note takes its picture as its figure, ahead of the table the source also gives
       (the tree's note had shown its 1,610-row tip table). A draft: a source's table still stays out of the body, and
       a source's picture is a numbered figure. Phylogenetic tree gains **Describe source…**, as Tabular data has it,
       because a source's note is written only from the source a person describes. Georeferenced map image 0.9.0.
       `tests/a-source-picture-is-drawn.browser.mjs` failed on the build before (no Results tab) and passes. The
       catalogue's `notYet` for the Ebola example, which still called tree viewing a future pack, is corrected.
       **What it does not settle:** the Ebola example's steps describe no source at all, so it has no source notes,
       and the tree reaches its notes and a draft only once its step's source is described; the test describes it
       itself. Workflow 6 is Phase B example content, so recording its source in the example's repository is asked,
       not done. The tree file's own origin is not in the example's `provenance.json` either.
       **Recorded 2026-12-22** (the practitioner: *"Yes"*): workflow 6's tree step now carries its source in the
       example's repository (`37397e7`, pushed; the catalogue pin moved to it). The source is
       `Analyses/Phylogenetic/Makona_1610_cds_ig.MCC.tree` in ebov/space-time at the pinned commit, matched by SHA-256
       to the `meta.source_sha256` the Auspice file records, and by git blob to upstream, from a copy already on disk
       (nothing downloaded). Dudas et al. (2017) as a structured citation with its DOI, CC BY-SA 4.0. The citation
       renders with no gaps, and the step's note in Methods comes out of it. The project was rebuilt against this
       batch; only `exportedAt` and the provenance changed. The test no longer describes the source itself. It fails
       on the old pin and file ("Where it came from: not stated") and passes on the new, Chromium. Still open: the
       example's `provenance.json` lists neither the tree file nor its upstream, because `scripts/prepare.py` writes
       that file and no script in the example made the Auspice JSON. The example's build script still assembles JSON
       rather than driving the interface.
       **The pass mark, set 2026-12-22** (the practitioner, asked what was recommended: *"Agree set per figure ceiling for
       pass mark"*). Each figure's hidden share as measured that day, rounded up to the whole per cent, is its ceiling on
       the Notes tab and in Draft, and a figure not listed is held at none. The test fails only on a figure more crowded
       than its ceiling. Two runs measured the same. A ceiling records the crowding, it does not call it right. **The
       donut was the design, not a defect** (the practitioner: *"The donut visualization is aesthetic in nature"*, drawn
       as the geoprivacy notebook NB01 draws it, a few donuts highlighted and the rest subdued, then *"Yes"* to doing the
       same). Fieldwork drew only the other moves' arrows faint, not their dots. Move points in a donut 0.12.0 draws them
       see-through (0.4, NB01's 0.3 to 0.4), and the test leaves a mark under half strength uncounted as context: 240 of
       500 hidden before, now 0 of the 6 marks in full, with no ceiling. Every other figure measured the same as before.
       **Still crowded, each to be looked at on its own** (Notes / Draft): Who writes together in Eurosurveillance 85% /
       42%; Countries whose authors publish together 51% / 30%; Line Chart with Confidence Interval Band 34%; Filled
       Circles 31% / 36%; Line Chart with Varying Stroke Dash 2 of 7; Line Chart with Markers and Invalid Values 3 of
       12; Scatterplot 18% / 23%. Overlap may be the data in some of them, the scatter's especially. Not established:
       that 0.4 reads as context, and not as missing, to a reader with low vision.
    3. **The multi-perspective audits, first half** (0.235's numbering, each entry under 0.235 above). Right results,
       and checks that cannot find a wrong one, first (`efficiency-and-effectiveness-first`):
       - **Statistics and the lab:** 3 `stat-1` (`designEffect` reaches nothing that estimates; **moved to 0.237 on
         2026-12-23**, the practitioner: *"Move stat-1 and gis-8 to 0.237"*); 19 `digest-1` (the
         computation digest drops part of the declaration); 2 `lab-4` (the parity ledger's two drifts); 17 `lab-6`
         (check 33 reaches Zenodo at run time); 32 check 70's re-run.
         **`digest-1`, first limb built 2026-12-23.** `computingFiles` keeps every path a declaration names, `vendor/`
         as much as `src/` and `kernel/` (`build/` left out, generated), and no longer splits a parenthetical at its
         commas; the exporter refuses a declaration naming a file the repository lacks, by name, where it used to write
         the fixture with no digest (`declaredComputation`). That had happened: two select-rows declarations still named
         `src/derive-value.ts`, retired in 0.55.0, now `src/select-rows.ts`. `tests/parity-follows-the-computation.test.mjs`
         (3 new, failing first). road-times-001 re-exported with the wasm in its digest; check 69 agrees, no figure
         moved ([validation-lab #29](https://github.com/fieldwork-app/validation-lab/pull/29), merged 2026-12-23; parity entry rewritten, lab pinned at 35d8645).
         **Second limb measured, not decided:** helpers a declaration does not name and the library versions it calls.
         Over the last 200 commits, check 53 names `src/aberration.ts` alone and never moved, while the kernel it calls
         (through `src/kernel-bytes.ts`) changed in 13; digesting every imported file instead would flip checks 69 and 73
         on 43 of the 200 (140 files each, `types.ts` the most). **Second limb decided and built 2026-12-23** (the
         practitioner: *"Kernel and library versions only"*): the exporter follows the named files' imports through
         `src/` and digests, with them, the built kernel (`kernel/fieldwork-kernel.wasm`) where it is reached and the
         version `package-lock.json` resolves for each library imported, a type-only import left out; the helpers met on
         the way are not digested. Recorded as `reaches`; an entry without it is read as recorded, so no current entry
         moved (`tests/parity-follows-the-computation.test.mjs`, 3 new, 2 failing first). Measured on the ledger: 17 of
         the 24 digested entries reach the kernel, 5 reach a library; 69 and 73 reach six each, vega-lite among them,
         through the interface, which over-reaches. Over the last 200 commits the wasm was rebuilt 13 times and no
         reached library moved, so a rebuild puts every kernel check behind, whichever module changed. The end-of-batch
         re-export carries `reaches` into the eleven fixtures.
         **`lab-4` closed 2026-12-23:** both halves were already built, the two drifts counted apart by `validate:parity`
         (58 behind, 64 without a digest, of 87) and `donut_geomask` checked by lab check 81; the backfill goes on as
         fixtures are refreshed, which is the remedy as written.
         **`lab-6`, offline half built 2026-12-23: lab check 88** (fixture `regression-hac-synthetic-001`), the New York
         estimator -- Poisson, absorbed strata, Newey-West -- on 2,000 synthetic autocorrelated days that travel in the
         fixture; agrees with statsmodels, 6 coefficients and 6 standard errors, largest 6e-10, and in Pyodide (38 s).
         Its first run found a rule Fieldwork kept and did not state: a dropped stratum's rows keep their place in the HAC
         sum at a score of 0, where statsmodels removes them; New York drops none, so check 33 never reached it. Now
         declared ([validation-lab #30](https://github.com/fieldwork-app/validation-lab/pull/30), revised after review: the ratios and bounds held too, 6 intervals; merged 2026-12-23, parity entry recorded). **No CI cache
         of New York's counts** (the practitioner, 2026-12-23: *"no CI cache for New York"*): check 33 keeps reading
         them from Zenodo at run time, and check 88 is what runs without the network. `lab-6` is closed.
         **`ds-4`, live half, built 2026-12-23 (item 35).** A sweep of every step that adds a key column, by
         `keys:[...keys, ...]` and by numbers written into keys with `String(...)`: Transmission chains, Group table,
         Relate tables, Apply ruleset and the table readers already declare theirs; two did not. One row per value's share
         (0.1.2) and the authors mart's `author_position` (Appraised works table 0.5.1), each with a failing test first;
         `share > 0.5` through Query tables now gives the tasks worked alone. Not established: a number minted by a route
         the two patterns miss.
       - **Field epidemiology:** 25 `fepi-2` (a dose-response test that cannot be reached); 26 `fepi-3` and `fepi-4`
         (two ways a surveillance number reads as the opposite of what happened).
         **`fepi-2` built 2026-12-22, Two-by-two table 0.11.0, its three [have] pieces in one pass.** The share of
         cases exposed, a/(a+c), always; under a declared design the attributable fraction among the exposed and
         Miettinen's population fraction where the reported ratio is above 1, or the prevented fraction (vaccine
         effectiveness where the exposure is vaccination) where it is below. Undeclared, the share alone, with the
         reason. **Dose-response** in Configure: scored levels of one exposure, each level's odds against the lowest,
         and the kernel's chi-square for trend, now declared in `src/kernel.ts`. A screen of several exposures keeps
         **Stratify by**, each exposure's Mantel-Haenszel ratio beside its crude one. Oswego's vanilla ice cream gives
         93.5% and a PAF of 76.7%, the audit's figures, and the kernel's reference rows give 26.6 through the binding and
         on the drawn figure. **Lab check 82** (validation-lab branch `lab-82-two-by-two-impact-trend`, commit 6cbc691, fixture
         `two-by-two-impact-001` from `scripts/export-validation-fixture.mjs`) agrees in CPython, 20 cases, 128 of 128
         figures: Oswego's 14 foods under a cohort design, the endometrial oestrogen use under case-control, a
         protective table, and the trend over the endometrial `dur` (17.72) and `cest` (19.71), Sierra Leone's measles
         doses (8.72) and the kernel's rows (26.6), against statsmodels' `Table2x2` and linear-by-linear test and
         Mantel's formula. Its PR, [validation-lab #24](https://github.com/fieldwork-app/validation-lab/pull/24), merged 2026-12-22, and the
         parity entry is recorded with the lab pinned at da824e9. **The PAF's interval and Farrington's screening method,
         built 2026-12-22, folded into 0.11.0 (unpublished):** the PAF's interval by the delta method on ln(1 − PAF), the
         case-control and cohort forms; and, where the practitioner types the population's vaccine coverage, VE by the
         screening method with Wald's interval on the logit of the proportion of cases vaccinated, the coverage taken as
         known. Unavailable, with the reason, for no unvaccinated case, a coverage outside 0 to 100, or no cases.
         `tests/a-two-by-two-says-what-it-means-for-the-cases.test.mjs` (13, the new ones failing before). **Lab check 85**
         written 2026-12-23 for both (fixture `two-by-two-paf-screening-001`), against statsmodels' GLMs, agrees: 37
         cases, 21 intervals; its first run's two faults were the reference's (`Table2x2`'s zero shift, the GLM's 1e-8
         tolerance). In [validation-lab #27](https://github.com/fieldwork-app/validation-lab/pull/27) with checks 86 and 87, revised after review (a measure repeated, bounds beside a statement of none; 14 faults planted, each caught), merged 2026-12-23; parity entry recorded. WebKit not run. **The Methods note** writes the share, the fractions and the trend since the same day, in the letters
         (folded into 0.11.0, unpublished). **Lab check 82 revised after review**: 23 cases, 145 of 145, three reference
         faults fixed (a level of no cases; statsmodels' half added to a zero cell, which moved the trend 44.25 to 43.66;
         the declared level), none in Fieldwork.
         **`fepi-3`'s case fatality half built 2026-12-22, Rate with a denominator 0.10.0.** An optional **Unresolved**
         count for a proportion, the cases whose outcome is not yet known. Each group, and every group together, gets the
         numerator over the denominator less the unresolved, beside the figure over every case, with its interval by the
         same rule. The unresolved count and both figures are said beside the table, in the chart's caption, the receipt
         and the Methods note; neither figure is withheld, and the table is unchanged, so the steps after it read what they
         did. A blank count is not read as zero; too many unresolved, or none known, gives the reason and keeps the rate.
         Tests: `tests/a-rate-counts-the-unresolved.test.mjs` (8, failing before the change) and
         `tests/a-rate-counts-the-unresolved.browser.mjs` (the dialog, Apply, and the sentence after a run), Chromium.
         **Lab check 83** (branch `lab-83-rate-unresolved`, fixture `rate-unresolved-001`, synthetic counts because no
         worked example carries resolved outcomes) agrees in CPython, 23 figures and 9 intervals, against pandas and
         statsmodels; its interval criterion was changed after the first run, from the exact quantile on the per-100
         scale to z = 1.96 within 1e-9 on the proportion's scale, and the notebook says why. Revised after review: every
         group held to be reported, its rate kept, a reason wherever there is no figure, no bounds without an interval,
         and two cases added (a blank beside a counted record; 350 cases with 250 known), so 26 figures and 11 intervals.
         [validation-lab #25](https://github.com/fieldwork-app/validation-lab/pull/25) merged 2026-12-22; parity entry
         recorded. **Age standardization built 2026-12-22, Rate with a denominator 0.11.0.** A stratum column and a
         reference table on a new optional `reference` input (one row per stratum, its people and, indirectly, its
         events; Fieldwork supplies no standard population). Direct, with Fay and Feuer's gamma interval; indirect, the
         events observed over those expected, with the exact Poisson interval. Standardized, the table carries the
         standardized figure, named as such; the crude rate is kept beside it. A missing stratum, a stratum the
         reference lacks, or a record with no stratum gives the reason, never a zero. The arithmetic is the kernel's
         (`kernel/src/standardize.rs`, with a chi-square and gamma quantile, summed as the strata are set so their number has
         no limit; 9 Rust tests against scipy, two mutations seen to fail them); `tests/a-rate-is-standardized-by-age.test.mjs`
         (14, every figure against scipy, and the edge cases: no events, one stratum, a reference equal to the study,
         numbers, spaces and capitals as strata, below the minimum, no people, events not whole, a reference of no people,
         a reference held one row per measure) and `.browser.mjs` (3), Chromium. **Still open in `fepi-3`:** a lab check of the standardization (no outside Fay and
         Feuer in scipy or statsmodels, so the lab's reference is written from the paper; **written 2026-12-22 as check 84,
         [validation-lab #26](https://github.com/fieldwork-app/validation-lab/pull/26), merged 2026-12-23, agrees after a
         kernel fix: 9 scenarios, 55 figures, 33 intervals (two added on review: below the minimum with the interval off,
         and a null stratum); the first run found the incomplete gamma stopping at 256 terms, 6e-7 off at a shape of
         10,318; parity entry written, lab pinned at 358279b**) **Patch release 2026-12-23** (the practitioner: "Yes to patch release"): the fix reached the published Pool estimates, whose Cochran's Q p was 1e-2 off at 20,000 studies, so Pool estimates 0.2.2 (`tests/pool-estimates.test.mjs`, 20,000 studies within 1e-11 of scipy, failing on the published kernel); the large-shape branch moved from a shape of 10 to 50, which had cost shapes 10 to 49 their precision (1.1e-12; `a_moderate_shape_keeps_its_precision` fails at 10); the two-by-two's homogeneity p unchanged within 3e-13 (at most 1,024 strata), noted in 0.11.0; Rate 0.11.0 lists the kernel file. Check 84 re-run on the new kernel agrees, its bounds moved by about 6e-14; its fixture and result refreshed in [validation-lab #28](https://github.com/fieldwork-app/validation-lab/pull/28), merged 2026-12-23; parity entry rewritten.); a worked example standardized
         directly (done the same day, below); a worked example with resolved outcomes (none of the examples carries
         one). WebKit not run. **Indirect, in a worked example 2026-12-22:** MERS Korea's 11th workflow, *Were some
         hospitals deadlier, once age is allowed for?*, each hospital's deaths over those its cases' age classes give at
         the case fatality of all 162 cases, built through the UI by `tests/mers-age-standardized.browser.mjs` and every
         figure checked against scipy (Chromium); example pinned at `daacaef`. Building it found two defects, each with a
         failing test first: Apply ruleset announced a points column `died` as the category `c_died` (0.27.2), and Rate's
         sentence said "the result says why" while the reason was only in the N3 (now named in the sentence, in 0.11.0).
         **Direct, in a worked example 2026-12-22:** Western Cape DR-TB's 6th workflow, *Does rifampicin resistance
         differ by sex, once age is allowed for?*, each sex's rate weighted by everyone tested in each age group, built
         by `tests/western-cape-tb-age-standardized.browser.mjs`, every figure against scipy (Chromium); pinned at
         `5bdfb4c`. Female 4.68% crude, 4.67% standardized; Male 4.64%, 4.64%; sex not recorded 4.13%, 3.77%. The
         example's own `scripts/build-project.mjs` assembles the project as JSON and does not build the 6th workflow.
         **`fepi-4`'s completeness built 2026-12-22, Cases by period 0.17.0.** An optional reporting-unit column and an
         optional connected **register** of the units expected to report. Each period's completeness is the units with at
         least one record over those expected (a 0 is a report), against IDSR's 80% unless the practitioner sets another;
         without a register, the units seen anywhere in the series, said as an upper bound. Said beside the table, in the
         chart's caption (the periods below target), the receipt and the Methods note; never withheld.
         `tests/a-silent-unit-is-not-a-zero.test.mjs` (7) and `.browser.mjs`, Chromium. **The dropped facility-week, done
         2026-12-23:** East Urgent Care silent 9 to 15 March in `example-2026-syndromic-surveillance` (its
         `scripts/silence.py`, 192 visits kept in `truth.csv` as not received), every README figure recomputed (detection
         unchanged; ILI 2,157, Broad 2,961, Norovirus 222, 1,332 double-assigned), and its 6th workflow, *Did every
         facility report every week?*, against `data/facilities.csv`, built through the UI by
         `tests/syndromic-completeness.browser.mjs` (Chromium): one week of 25 below 80%, 66.7%. Pinned at `36ab70e`.
         **Lab check 86** written 2026-12-23 (fixture `case-series-completeness-001`), against pandas, agrees: 6 cases, 64
         periods; revised after review, a register unit with no record at all (E) added. **The onset-to-report lag, built the same
         day, Describe 0.3.0:** percentiles to name (90th, 95th) after the maximum, R's type 7, and the manual's section
         on computing the delay in Apply ruleset first (`tests/a-lag-is-read-by-its-percentiles.test.mjs`, 3). **Lab check 87**
         written 2026-12-23 (fixture `descriptive-percentiles-001`), against numpy and pandas, agrees: the syndromic
         visit-to-diagnosis lag (90th 3 days, 95th 4), 40 percentiles, 5 refusals; revised after review, a group with none recorded added. Checks 85 to 87 are
         [validation-lab #27](https://github.com/fieldwork-app/validation-lab/pull/27), merged 2026-12-23; parity entries recorded, lab pinned at cc55847. No nowcast:
         no method has been decided.
       - **GIS:** 20 `gis-8` (two antimeridian defects). **Built 2026-12-22, Map 0.66.0, both limbs on the static
         side.** The tile import's extent is the narrowest run of the longitudes drawn, which may cross 180°, and
         `tilesIn` counts columns either side: a Fiji-shaped area gives columns 0 and 15 at zoom 4, where it gave all
         sixteen (`tests/tile-extract.test.mjs`, failing before). The static map frames a study area across 180° on its
         own extent and carries the longitudes west of it a turn on: 3° of longitude where it framed 358.6°
         (`tests/an-area-across-180-is-drawn-in-one-piece.test.mjs`, failing before); judged on the study area alone,
         so world maps are drawn as before; the coastline layer meets the frame's eastern part too. **Still open:** the
         interactive maps are Leaflet, and every layer they add would need the same turn, so they still draw the two
         sides at the two edges of the world; no test fetches a basemap across 180°. WebKit not run. **The interactive
         half moved to 0.237 on 2026-12-23** (*"Move stat-1 and gis-8 to 0.237"*).
       - **Data science:** 35 `ds-4`'s live half (a numeric column that travels undeclared); 39 the four findings to
         re-read before anything is built on them.
         **39 done 2026-12-23:** `ds-2`, `ds-5`, `ds-8` and `ds-10` re-read at their cited locations, all four confirmed
         ([data science audit](docs/audits/data_science_audit.md), section 6). `ds-2`'s cost is not measured: boot
         time and memory against the projects on the device, and a tail edit's re-run of the steps above it, come first
         when it is built.
       - **7 `A1.1`, `A1.2` and `CS3.1`: not open; this line was stale (corrected 2026-12-23).** Decided 2026-12-19,
         print with the contradiction stated (0.235 item 7), and built: `CONTRADICTING` in
         `src/study-design-questions.ts:238`, said first in the report and flagged in the checklist. Items 6 (the FHIR note's three caps) and 34 (the two undeclared caps,
         `no-limits-without-decision`) moved to 0.237 on 2026-12-23 (the practitioner: *"Let's explore the limits in
         the next batch."*), to be explored there, not only asked.
       Then the dependency group for this batch: `n3`, `rdf-validate-shacl` 0.6.5 to 0.7.0, `cytoscape`, `temml`,
       `vega` 6.4.3.
       **Done 2026-12-23, four of five:** `n3` 2.13.8 → 2.13.12, `rdf-validate-shacl` 0.6.5 → 0.7.0, `cytoscape` 3.35.0 →
       3.35.1, `temml` 0.14.0 → 0.14.1. The ontology's SHACL report is byte-identical before and after, and the 26
       test files that validate shapes pass, 212 of 212; the gallery, equation and network-figure tests pass (Chromium).
       **`vega` 6.4.3 held at 6.4.2, a measured finding:** it alone fails `gallery-figures-are-readable`. Figure 48,
       *Who writes together in Eurosurveillance*, is drawn 681 px wide for 671, so its names read at 13.4 px. Its
       release notes say labels are now measured after rotation (vega-label 2.1.5), and the network's names, placed
       anew at each width, overran again after the one narrowing `networkVegaSvg` makes. Narrowing until it fit was
       tried and is worse: the plot shrank until 98% of its marks were hidden, against a ceiling of 85%. Left for a
       batch that can study the label placement itself; Chart output keeps its 6.4.2 pin. The test's message now names
       the smallest text and the width drawn.
       **This batch's cleanup items** (`cleanup-items-every-batch`, named 2026-12-23):
       - **`usage:widgets` reads the built-in examples from their one list. Done 2026-12-23.** The 2026-12-16 sweep's
         "Cleanup 0d", still open: `scripts/widget-coverage.mjs` hand-listed seven built-in sources, four of which no
         longer existed, so it said NOT MEASURED on every run and missed the five Hagelloch examples and three of
         Snow's. It now reads `EXAMPLE_TEMPLATES` and reports retired widgets apart from live ones: 66 of 91 widgets
         exercised, 8 live widgets in no example where 27 were listed, 17 retired ones in none. The sweep's other two
         open items are closed: a lab pull request now runs CI, and `validate:parity` reads the pinned commit.
       - **One lab re-run at the batch's end, after its last code change (`order-1`).** Eleven parity entries read
         `computation-changed` against code this batch moved: checks 63, 64, 70, 72, 73, 77, 78, 79, 81, 82 and 83.
         Check 70's re-run (item 32) is one of them. Re-exported and re-run together in one lab PR, then pinned. **Done 2026-12-23**
         ([validation-lab #31](https://github.com/fieldwork-app/validation-lab/pull/31), merged; lab pinned at cbdcb14):
         the eleven fixtures re-exported from 0.236.0, each now carrying `reaches`; ten agree with no figure moved. Check 82
         disagreed on eight figures, the population attributable fraction's bounds, which Two-by-two 0.11.0 gives and its
         reference lacked; it now borrows check 85's ln(1 - PAF) fit, 145 of 145 agree, and three planted faults are each
         caught. Revised after review: check 85's fits are quieted where they are made, so check 82 prints no warnings.
         `validate:parity`: no entry computation-changed (eleven before), 48 of 88 behind the current release (58 before).
  - **0.237, merged 2026-12-29** as [PR #69](https://github.com/fieldwork-app/fieldwork/pull/69) (`06f7830c`), after its review was answered in `e0bce0df` and 30 checks re-run (validation-lab #49, parity in `c31fe6d9`); the gate on `c31fe6d9` passed 1,107 with one environmental failure (`population-by-age-and-sex`, a click timeout, which passed alone three times), check:fast green on `c31fe6d9`, Verify on WebKit green on its re-run of one shard (run 52383671664, whose first try timed out on `a-piled-workflow-is-laid-out-on-opening`). Opened 2026-12-24. Planned 2026-12-22, the multi-perspective audits' second half (the same words as 0.236's priorities).
    - **Done 2026-12-23, first (the practitioner: *"Yes, start 0.237 with the Notes tab redraw"*, then *"Agree, proceed with the in-place figure fix"*): Notes drawn whole for every figure that arrived.** Found by Verify on WebKit on 2026-12-22 and 2026-12-23, where the gallery readability test's click on Gallery waited 15 s on a tab bar replaced again and again. Each figure drawn for Notes now fills its tagged place (`src/notes-figures-in-place.ts`); a figure that could not be drawn, and an open draft, still draw again as before. `tests/notes-figures-arrive-in-place.browser.mjs` counts whole draws after a fresh South London run: 2 before, failing, 1 after. On the charts example (Chromium): 4 whole draws after its run and 7.7 s to open Gallery before (one run), 0 and 0.67 to 0.77 s after (two runs), 101 places filled. Whether WebKit's verify is green on it is for the next verify run to say. The same nights' Snow Map 2 failure (23 December only, "Running · 0 of 3 steps" for 90 s) is watched, not yet diagnosed.
    0.235's numbering, each entry under 0.235 above:
    - **UI/UX and low vision:** 11 `ui-1`, `ui-5`, `ui-6` (contrast, hover-only descriptions, small targets); 9 `id-1`
      (the lock warning hidden behind an open dialog); 10 `id-4` (no way to see a passphrase as it is typed); 12
      `cfg-1` (the preview beside by default); 13 `cfg-2` (six bespoke dialogs join `openConfigDialog`); 18 `ui-9`
      (about 150 numbered CSS tokens).
      **Order agreed 2026-12-24** (the practitioner: *"Agree with 1-6 next"*): `ui-1`, `ui-5`, `ui-6`; `id-1`; `id-4`;
      `cfg-1`; `cfg-2`; `ui-9`. **Done 2026-12-24, the first three:** `ui-1`, the canvas's connections, the connection
      being drawn and its dots from theme variables (`flow.css`), and each step role's icon colours themed for Dark and
      High contrast; measured before as the audit gave them (2.06:1 Light, 2.18:1 High contrast, a selected connection
      1.62:1 in Dark), after 5.0:1 or more, a selected one never fainter, every icon 4.65:1 or more,
      `tests/the-canvas-reads-in-every-theme.browser.mjs` (light, dark, contrast, and device in dark; failed first).
      `ui-5`, a step's description shown on keyboard focus, hoverable across its gap, dismissed by Escape (which then
      does nothing else), and what a step gives, and a table's every column, in the Inspector's Result section (not a section of its own: 186 fixes the sections);
      `tests/a-step-description-is-reachable-without-a-mouse.browser.mjs` failed first. `ui-6`, ports and panel dividers
      hit within 12 px of their centre (18 on touch), zoom and icon buttons 32 px (40 on touch), output tabs 32 tall;
      `tests/small-controls-are-easy-to-hit.browser.mjs` failed first. All Chromium. Not done: the port's halo on touch
      and the 40 px sizes are not measured (no coarse-pointer run); the description box's own text colour was not
      re-measured, being `--ink` on `--surface-raised-1` in every theme. Committed 877e276a.
      **`id-1` done 2026-12-24:** the warning, while it shows, is moved each second into the topmost open modal dialog, and back to the
      page once none is open; seen and pressed over the catalog, by mouse and Enter, and the credentials stay open
      after it. `tests/lock-warning-over-a-dialog.browser.mjs` failed first (the button was covered). Chromium only.
      Not tested: a non-modal dialog (`show()`, which does not make the page inert) and two modals stacked.
      **`id-4` done 2026-12-24:** a **Show** button beside each of the twelve passphrase and key fields
      (`src/passphrase-show.ts`), 32 px tall (40 on touch), 15 px text; shown, `spellcheck`, autocorrect and
      autocapitalize are off; closing the dialog hides them all. `tests/a-passphrase-can-be-seen-as-it-is-typed.browser.mjs`
      failed first and exercises ten fields by name; not reached: changing an open identity's passphrase, and opening a
      sealed backup (same call). The two ask-twice fields are kept: whether to drop the second box is the
      practitioner's call, not raised yet. Chromium only.
      **`cfg-1` done 2026-12-24:** the split is the standard dialog's default wherever a preview is offered
      (`previewBeside:false` keeps one column; nothing uses it), and stays split until the dialog closes; Map's own grid
      retired. Measured before in 75 steps of seven worked examples: 50 had a preview, two dialog kinds drew it beside,
      the rest 360 to 1,775 px down a 900 px window. `tests/a-preview-sits-beside-its-settings.browser.mjs` (hagelloch,
      snow-geoprivacy, snow-isochrone; beside at 1280 px, stacked at 820) failed first. Chromium only.
      **The satellite dialogs join it, 2026-12-27** (the practitioner: *"see Done instead of Apply or Cancel and no x
      button"*): Find satellite products 0.7.0 and Search a satellite catalog 0.9.0 open `openConfigDialog`, draft then
      Apply; the catalog's body is built once and draws itself, so a search survives the discard question. Two tests in
      `tests/every-step-dialog-is-the-standard-one.browser.mjs` failed first. The three manuals that pressed Done
      (brazil-dengue, NYC ozone, sea-level) say Apply, re-pinned. **Open, not reproduced:** the practitioner's × on the
      sea-level Sentinel workflow's Map and Point table, and Done there, did nothing, with an arrow pointer over them,
      while Escape closed each. It did not fail in Chromium, in WebKit, at 1000 × 620 or 760 × 500, with tiles loading,
      or in a Chrome tab on 4199; the element under the × was always the ×. Asked: which browser, whether a reload
      clears it, and whether the manual panel was open.
      **Closed 2026-12-27, gone without a fix** (the practitioner: *"Seems the x problem is solved for now"*). Nothing
      changed for it, and the cause was never found. The satellite dialogs became standard step dialogs (503ed92c) in
      the same period, and 4199 has been refreshed many times since. If it comes back: the browser, whether a reload
      clears it, and whether the manual panel was open.
      **`cfg-2`, decided 2026-12-24** (offered the standard frame only, keeping each dialog's way of saving, or a full move;
      the practitioner: *"Full move so behaviors are consistent"*): all five into `openConfigDialog`, draft then Apply,
      in this order: Evidence, Edit records, Manage layers, Study area, Tabular data. Point data (`#input-dialog`) was
      already standard. **Evidence done:** `tests/every-step-dialog-is-the-standard-one.browser.mjs` failed first;
      `tests/evidence.browser.mjs` rewritten to Apply (5 pass). A cancelled PDF's bytes stay stored, unreferenced, as a
      removed one's always did. Chromium only.
      **Edit records done:** the step's edit log is a draft while the dialog is open (`recordsDraft` in `src/app.ts`;
      every writer appends there, every view reads it), written by Apply as one change; Tabular data 0.34.0, Point data
      0.24.0. The cfg-2 test failed first; `table-edit` and `records-added-and-removed` now assert nothing reaches the
      step before Apply. Point data's own Edit records path ran in no browser test here.
      **Manage layers done:** moved from `app.ts` into `map-ui.ts` (`openLayerManager`) on the standard dialog, Map 0.67.0.
      Found on the way and fixed with a failing test: Map's Configure Apply wrote every setting from its own draft, so a
      layer switched off in Manage layers opened from inside it came back on; it now keeps the layers the step holds.
      **Study area done:** the editor's body moved from `index.html` into `study-area-map.ts`, built once and set up once
      the dialog is on screen (Leaflet needs its size); Apply runs its apply and is blocked until the shape is valid;
      Cancel asks when the area, what it states or the clip settings changed. Study area 0.18.0, Clip raster 1.5.0. The
      cfg-2 test failed first on 10c75cce; 20 test files moved to the standard ids, four cancels gained a Discard.
      **Tabular data done, and with it `cfg-2`:** the editor's body is the Settings section of `openConfigDialog`, built
      once; its Apply is the standard Apply (ready when a table is read); its refusal is the standard message, which
      gained an optional id so it is still `#table-error`. Tabular data 0.35.0. The cfg-2 test failed first on
      cc268229; 40 test files moved to the standard ids. Not established: Escape during a slow Apply is not held off as
      the old dialog's was (true of every standard dialog with `applyAsync`). Committed af0bc9d7, with the seven
      worked-example manuals re-pinned and a detached manual no longer lost with the dialog it was over.
      **`ui-9`, decided and done 2026-12-24** (offered merging only the invisible, merging within a colour difference
      of 5, or one value per family; the practitioner chose one per family): `styles.css` held 217 numbered colour
      tokens, 1,085 definitions over five theme blocks, where Dark and High contrast already used one value per family.
      Now every theme states one value per family (21, the stronger line renamed `--line-strong` because `--line` already
      meant the soft one), plus `--node-input-bg`, `--node-processing-bg`, `--node-output-bg`, `--port-source`,
      `--port-target` and `--halo`, which carry meaning on the canvas and keep their exact values. Light takes each
      family's main value; a text family short of 4.5:1 on any Light background is darkened in its own hue (accent-muted,
      info, semantic, warning), and danger takes `#a52b23`, the red most errors already used (6.14:1), where its main
      value darkened would have been brown. Dark and High contrast are unchanged. 500 uses rewritten; `styles.css`
      254,452 to 231,373 bytes, colour literals 1,703 to 753. The two Inspector rules in `study-area.css` styled
      elements that no longer exist and are removed. `validate:theme-tokens` (in `check` and `check:fast`) fails on a
      numbered colour token anywhere and on a colour literal outside a custom property in `flow.css`, `study-area.css`
      and `src/*.tsx`; it failed on both when one of each was added. Light screenshots against af0bc9d7 differ by 1.2
      to 4.2% of pixels on the canvas, Inspector, Results and Project, 17% on Study area's Configure (its panel fill is
      now white). The 42 contrast, theme and accessibility tests pass. Not done: the 753 literals left in `styles.css`
      outside its theme blocks; text in `--line-strong` (a separator, a palette chevron, a record-list span), about
      2.3:1, was already that faint and is not text the change made.
    - **Field epidemiology:** 27 `fepi-1` (which epidemiological week, and whether a date is converted); 28 Study
      design prescribes two analyses Fieldwork cannot run; 29 `fepi-6` (`1:M` matched sets, the specimen rollup); 30
      `fepi-5` and `fepi-9` (what the transmission tree already holds).
      **`fepi-1`, decided 2026-12-24** (the practitioner: *"Agree with plan"*): Saturday weeks and week numbers first;
      then a date format declared per column in Describe columns…, never guessed, a cell that does not fit it flagged
      in Data quality and offered to Edit records, the file never changed, tested on a small file written in the test.
      **Done 2026-12-24, the first half, Cases by period 0.18.0:** `week-saturday`, Saturday to Friday, and a `week`
      key column holding DHIS2's period id for each week (`2024W12`, `2024SunW12`, `2024SatW12`), week 1 the first
      holding four days of the year: the rule DHIS2's `WeeklyAbstractPeriodType` applies to all three
      (`WeekFields.of(firstDay, 4)`), ISO 8601's for Monday weeks and the MMWR's for Sunday weeks. The labels stay
      *Week beginning …*, so the chart and check 86 are untouched. `tests/a-week-is-numbered-as-dhis2-numbers-it.test.mjs`
      failed first. A one-off cross-check over 18,628 days (1990 to 2040) agreed with Python's `isocalendar()` for
      Monday weeks and with `src/date-parts.ts`'s MMWR rule for Sunday weeks; Saturday weeks have no independent
      reference run. Found on the way: `fw:CaseSeriesShape` did not list `quarter`, so a quarterly series' receipt did
      not conform (confirmed at 5d670a61); it lists it now. No ministry source found for Saturday weeks beyond DHIS2's
      period type (searched 2026-12-24); the audit's "WHO EMRO" attribution stays unsourced. Not done: a lab check of
      the week ids.
      **Done 2026-12-24, the second half, Tabular data 0.33.0** (the practitioner: *"Proceed with the declared date
      formats"*): **Its dates are written** in Describe columns…, day/month/year, month/day/year, day month-name year, an
      Excel serial number or a DHIS2 week (`src/date-forms.ts`), with what it reads counted under the choice. Declared,
      the steps after read the column's dates as year-month-day; a cell already so is read as it is; one that does not
      fit is a Data quality finding beside Edit records…, handed on as written, so a step after counts it undated. The
      rows held are not changed. Found on the way, and repaired in the same release: a step's preview read the stored
      file, so it did not see edits or confirmed units the run applies; one reading now feeds both
      (`src/table-handed-on.ts`). And Data quality's Findings did not list values in another unit. Tests failing first:
      `tests/a-date-is-read-in-its-declared-form.test.mjs` and `.browser.mjs` (Chromium). Not done: Point data's
      columns; non-English month names; a worked example with dates written this way; a lab check.
      **Done 2026-12-24, the follow-ups** (the practitioner: *"Agree, proceed with the fepi-1 follow-ups"*):
      **Point data 0.25.0** offers *Its dates are written* in Describe columns…; one reading, `src/points-handed-on.ts`,
      feeds the run and Data quality, after the repairs and the edits by hand, and the date loop is shared with
      Tabular data's (`readDeclaredDates`, `src/date-forms.ts`). **Tabular data 0.36.0** reads month names in English,
      French, Spanish and Portuguese, full and short, accents optional; no name stands for two months (a unit test
      holds it), and a name in another language is unreadable. Tests failing first: `point-data-reads-its-declared-
      dates.browser.mjs` (the old Describe columns had no date choice) and the old reader refusing 18 mars 2026,
      3 février 2026, 2-ene-2026 and 12 out 2025. **Lab checks 90 and 91** (PR on validation-lab): 13,561 cells in
      every form against pandas and the macOS locales' 120 month names, and 5,844 days' week starts and ids against
      Python's ISO calendar (Monday weeks), epiweeks 2.4.0 (Monday and Sunday weeks; installed at the practitioner's
      word, *"Yes, install epiweeks and add it to check 91"*) and the rule from 4 January (all three). Not established:
      Saturday weeks against an implementation outside Fieldwork (epiweeks does not number them); the locales in
      Pyodide; Excel's 1904 system. Found by Gemini's review of lab PR #35: a year-month-day cell was passed through
      on its shape alone, so 2026-02-30 and 25:99 reached the steps after as dates; fixed (a unit test failed first),
      and check 90 now holds six such cells. Still not done: a worked example with dates
      written this way.
      **Done 2026-12-25, the worked example** (the practitioner: *"Build and create the repo"*, keeping the file as
      published): [example-2016-brazil-chikungunya](https://github.com/digital-twin-ph/example-2016-brazil-chikungunya),
      18,795 SINAN chikungunya notifications (Tabosa, Mendeley `2d3kr8zynf` v4, CC BY 4.0), the date of onset written
      2016-02-09 in 16,447 rows and 09/02/2016 in 2,348 in the same column. Declared day/month/year in Describe
      columns…, Cases by period's Sunday weeks give every one of SINAN's 290 weeks of onset (`SEM_PRI`) the same
      count; Python's `datetime` agrees. Left undeclared, week 7 of 2016 holds 817, not 849 (run in the browser), and
      in Python 237 weeks differ. `tests/chikungunya-from-scratch.browser.mjs`, 1 passed, Chromium, 56 s. Found on
      the way: in the wide shape Tabular data takes every column not a key as a value, so 18,795 rows of 17 left over
      is 319,515 values and Apply stays disabled at the 250,000 limit; the manual names one value column. And Query
      tables' Apply stays disabled until a query is written, so a second table is connected only after the count and
      the query are set in one visit. Not done: weeks starting Saturday, and the date of notification.
    - **Statistics, moved from 0.236 on 2026-12-23** (*"Move stat-1 and gis-8 to 0.237"*): 3 `stat-1`, survey-design
      intervals where `designEffect` reaches nothing that estimates. **The four choices decided 2026-12-23** (the
      practitioner: *"Agree with recommendations and yes to downloads"*): a stratum with one cluster is centred on the
      overall mean and flagged (its cluster's deviation taken from the overall mean, not its stratum's); a
      proportion near 0 or 1 takes Korn and Graubard's interval; no finite population correction at first; the design is
      declared as roles in Describe columns… (weight, stratum, cluster) and carried with the table. Before building:
      confirm `samplics` gives the centred single-cluster rule; where it does not, the lab writes that rule from its
      formula in Python. **No R** (`the-lab-validates-in-python`, 2026-12-19): the lab's references are Python, so the
      statistics audit's roadmap naming R's `survey` and `sandwich` is superseded on that point. And find open accounts of
      the method (Binder 1983 and Korn and Graubard 1998 are closed). **Downloaded 2026-12-23**, each with a SOURCE.md:
      `~/Downloads/Fieldwork/msf-goma-ocv-2022/`, Epicentre's oral cholera vaccine coverage survey, Goma, August 2022
      (doi:10.5281/zenodo.12651252, CC BY 4.0): 3,258 people, 189 clusters, 8 strata, a population column and no weight;
      its `geopoint` holds household positions and never reaches a fixture or an example. And
      `~/Downloads/Fieldwork/nhanes-2021-2023/`, NHANES cycle L's demographics and blood metals (public domain): 15
      strata of 2 PSUs. Neither reaches the single-cluster rule (Goma's strata hold 13 to 30 clusters), so the lab
      reaches it with a stratum cut to one cluster, declared in the fixture. Goma's population column gives each
      stratum's weight; it is the first reference, NHANES the second.
      **In progress, 2026-12-23** (the practitioner: *"Proceed with stat-1 in the kernel"*, then *"Proceed with the
      design roles in Describe columns"*). Done: the estimator, `kernel/src/survey.rs` (mean and total by Taylor
      linearization, the lonely stratum centred on the overall mean, df = clusters − strata, Korn and Graubard for a
      proportion), with nine Rust tests pinning svy 2026.1.1's figures; `src/survey-design.ts` calls it (a build entry
      only tests use until a step does). The roles, Table input 0.32.0: `role` in `src/column-metadata.ts`, chosen in
      Describe columns…, one column each, shown in Quick look and Data quality;
      `tests/a-survey-design-is-declared-in-describe-columns.browser.mjs` failed first, Chromium. The rebuilt kernel
      marks ten parity entries computation-changed (checks 63, 64, 70, 73, 79, 81, 82, 83, 84, 85), to be re-run in
      the lab PR with check 89. **Done 2026-12-24** (the practitioner: *"Next"*), Descriptive statistics 0.4.0: each
      column estimated under the declared design, a group within the whole design (its rows keep their weights, the
      rest weigh 0), the design's columns not described by default, records with no usable weight, stratum or cluster
      left out of the survey figures and counted. Two findings against svy on the way, both now in the kernel and pinned
      by tests that fail without them: a group's degrees of freedom are the clusters and strata holding it, not the
      design's (a group missing a cluster had 2 where svy has 1); and the design effect divides by simple random
      sampling's variance from the same rows with n − 1, as svy's deff "wr" does, not by p(1 − p)/n, which fits only a
      proportion. Not done: a total under the design, and a level other than 95%.
      **Rate 0.13.0, 2026-12-27** (`data-2`; the practitioner: *"Continue"*): each group's rate under the declared
      design, the ratio of weighted events to weighted units. `kernel/src/survey.rs` takes each row's units (a mean is
      the ratio over units of 1, to the last bit; four Rust tests pin svy 2026.1.1's `estimation.ratio`, by group and
      with a lonely stratum); the design effect divides by simple random sampling's variance of the ratio, svy's.
      Korn and Graubard where every record counts 0 or 1 out of 1, t on the group's degrees of freedom otherwise. The
      table carries the survey figures as standardization's does; standardized figures are not estimated under a
      design (said, not refused); points are read without one. `tests/a-rate-under-a-survey-design.test.mjs` (5,
      failing first) and `tests/a-rate-is-estimated-under-its-design.browser.mjs` (Chromium). **Check 99**, 2026-12-27,
      [validation-lab PR #45](https://github.com/fieldwork-app/validation-lab/pull/45), open: Goma's survey, fixture
      `rate-survey-goma-001` (one row per person, one per cluster and sex, S1 cut to one cluster with weights blanked),
      91 figures each against svy's `estimation.ratio` and `prop` and against the formulas, agrees; six planted faults
      reported. Found: rows of clusters give the same rate and standard error as rows of people and a design effect of
      1.6 where people give 5.9, the design effect being against the rows given (said in the manual). Parity once
      merged. Next: `two_by_two`, then `regression`.
      **Two-by-two 0.13.0, 2026-12-27** (`data-2`; the practitioner: *"Next"*): the risk difference, risk ratio and odds
      ratio under the declared design, each after its unweighted one. `kernel/src/survey.rs`'s `contrast` linearizes
      the two group means (scores w(y − p)/W per group; the ratios' on the log scale), df the clusters less the strata
      holding either group; four Rust tests pin svy 2026.1.1's `estimation.mean(by).contrast`. Each group's risk takes
      Korn and Graubard's interval. Only a line list of one exposure with no strata or matched sets; counts, Stratify
      by, matched sets, several exposures and the rate layout say they are not estimated under the design.
      `tests/a-two-by-two-under-a-survey-design.test.mjs` (7; the first five failing first, the module absent) and
      `tests/a-two-by-two-is-estimated-under-its-design.browser.mjs` (Chromium). Not done: the Mantel-Haenszel figures
      under a design; a citation for Taylor linearization (the note says none read). Lab check 100 by PR next.
      **Check 100 by PR, 2026-12-27:** [validation-lab #46](https://github.com/fieldwork-app/validation-lab/pull/46),
      Goma by sex and by age group against svy, 52 figures each way, agrees; six planted faults caught. **Merged
      2026-12-27** (the practitioner: *"46 and 47 are merged"*): check 100's parity entry added, the lab pinned at
      dea305f.
      **Regression 0.19.0, 2026-12-27** (`data-2`; the practitioner: *"Next"*): logistic, Poisson and linear models
      under the declared design. `kernel/src/glm_survey.rs` fits by weighted IRLS (the sampling weights as prior
      weights) and gives the sandwich A⁻¹MA⁻¹, M the stratified cluster variance of the weighted scores, clusters with
      replacement, a lonely stratum centred on the grand mean; t on clusters less strata less k − 1 degrees of
      freedom, R svyglm's convention, which svy follows. Four Rust tests pin svy 2026.1.1's `glm` figures. Matched
      sets, absorbed strata and negative binomial say they are not fitted under a design; a chosen likelihood-ratio,
      HAC or scaled interval is said unused. `tests/a-regression-under-a-survey-design.test.mjs` (7, all failing first)
      and `tests/a-regression-is-fitted-under-its-design.browser.mjs` (Chromium). Lab check 101 by PR, 2026-12-27:
      [validation-lab #47](https://github.com/fieldwork-app/validation-lab/pull/47), Goma in three cases (logistic on sex
      and age group, the whole survey; Poisson on sex and linear on age group, S1 cut to one cluster, weights blanked),
      43 figures each against svy's `glm` and against the formulas, agrees; six planted faults caught. Builder
      `regression-survey-goma-001`. **Merged 2026-12-27**: check 101's parity entry added, the lab pinned at dea305f.
      **Study design 0.15.0, X6, 2026-12-27** (the practitioner: *"Next"*): X6 is read against the Two-by-two tables
      and Regressions the design is connected to (`src/study-design-survey.ts`, called by `runStudyDesign`). Under a
      declared design, Methods says how the estimates account for it, unless the practitioner wrote the method; X6.1
      with a step not under the design writes a limitation naming it and why; where a step is under the design, X6.2's
      and X6.3's sentence and limitation are not printed. `tests/the-sampling-design-answer-agrees-with-the-data.test.mjs`
      (7, five failing first). The study design reach audit's 4a item 4 closes. **The checklist, done 2026-12-27
      (Study design 0.15.1):** X6.1 is done where the run writes the method and to compare where it prints a
      limitation instead; `tests/the-checklist-reads-the-sampling-design-as-the-run-does.test.mjs` failed first. Not
      done: Rate and Descriptive statistics, which take no design input,
      are not read by X6.
      **Check 89, 2026-12-24** (the practitioner: *"Proceed"*), validation-lab #34: Goma's coverage survey (only the
      design and five described columns in the fixture, never `geopoint`), the whole survey, stratum S1 cut to one
      cluster, and that cut with gaps; 324 figures each against svy and against the check's formulas, agrees; ten
      planted faults reported. It found a percent of 0 or 100 skipping NCHS's degrees-of-freedom adjustment of its
      effective size (14.25% where svy gives 15.43%), fixed in the kernel with two tests that fail on the old rule.
      The same PR re-runs checks 63, 64, 70, 72, 73, 79, 81, 82, 83, 84, 85 and 87 on re-exported fixtures (no figure
      moved) and pins svy and polars. **Merged 2026-12-24** (the practitioner: *"PR 34 is merged"*): the parity entries for
      the twelve refreshed, 89's added with its notebook, the lab pinned at afe0843.
      **Found by verify on WebKit, 2026-12-24 (run 51620544626, on 5d670a61):** the gate stopped at `validate:fixtures`
      before any browser test, because the Goma builder needs the workbook from `~/Downloads/Fieldwork` and CI has none.
      It is now named "not built here" like the NYC package's builders, and `--dry-run --only=<id>` builds one builder;
      `tests/a-builder-needing-a-local-copy-is-not-built-here.test.mjs` failed first. The browser tests on WebKit are
      for the next verify run.
    - **GIS:** 20 `gis-8`'s interactive half, moved from 0.236 on 2026-12-23: the Leaflet maps across 180°, every layer
      they add given the same turn the static map has, with a test that fetches a basemap across it. **Built
      2026-12-25, Map 0.67.1:** the interactive map turns its coordinate system, so every layer moves with the area,
      and a tile layer's columns are wrapped from the world's pixel bounds (a first attempt asked for every tile at
      column NaN). `tests/an-interactive-map-across-180-is-one-piece.browser.mjs` (Chromium; failing before: the clinic
      east of 180° drawn 508 px west of the other). Not covered: the drawing and editing maps, and the raster map.
      WebKit not run; 22 `gis-4` and
      `gis-3` (measure the hazard first); 23 `gis-2` (Raster input refuses the projection);
      24 `gis-1` and `gis-5` (the formats and operations a ministry hands over); 42 a curated list of boundaries with
      water inside them.
    - **Pedagogy:** 14 `ped-2` (no Show me how on the epidemiological steps); 8 `ped-5` and the `dd-*` spike; 16
      `ped-6`'s three debts.
      **Moved to 0.238 on 2026-12-26** (the practitioner: *"Let's move pedagogy to 0.238."*): `ped-2`, `ped-5` and the
      `dd-*` spike, and `ped-6`'s last debt (GitHub Pages on dive-deeper, theirs to enable). The two debts done below stay
      recorded here.
      **`ped-6`, two of three done 2026-12-25 (cleanup, `cleanup-items-every-batch`).** The newlines: every non-final
      markdown line of both lessons was stored without its newline (112 in `mean-center.ipynb`, 90 in
      `street-network.ipynb`), and the global `nbstripout` commit filter joined them, so the text on GitHub ran
      together (a heading into its paragraph, "weighted" into "or not"); the working files kept the lines, which is
      where the counts above came from. dive-deeper's `scripts/run_notebooks.py` now fails on a line stored without its
      newline before it executes anything (failed on both first); fixed in dive-deeper 82855bd, the stored blobs read
      back with every line ending in its newline. CI sees only what the filter wrote, so it cannot catch the joined
      form. The pin: `validate:lab-notebooks` read the checkout's files; it now reads each lesson at the commit
      `widgets/dive-deeper.json` pins (`scripts/lesson-pin.mjs`, `git cat-file`, offline) and reports the pin's date
      and commits behind, never failing on age (`tests/a-lesson-is-read-at-its-pin.test.mjs`, 3, failing first). Pin
      advanced ea5a5ff → 82855bd. **Left, the practitioner's:** enabling GitHub Pages on `digital-twin-ph/dive-deeper`
      (Settings → Pages → Source: GitHub Actions); until then each push's deploy job fails.
    - **Data types and data science:** 15 `data-1` to `data-7`, in the audit's order; 37 `ds-3`'s Parquet limb; 38
      `ds-7`'s interaction terms.
      **`data-7` moved to 0.238 on 2026-12-27** (the practitioner: *"Let's save data-7 for 0.238 then"*): assigning a
      cause of death from verbal autopsy is scoring over a symptom-by-cause table, not declared rules, so it is likely the
      one new widget the remaining data items would need. `data-2` to `data-6` extend existing widgets and stay here.
      **`data-3` to `data-6` moved to 0.238 on 2026-12-28** (the practitioner: *"Agree with plan"*, wrapping up 0.237):
      each is a new worked example in its own repository, built through the interface and landing on a green gate, more
      than the batch's close holds. `data-2` is done here (Rate, Two-by-two and Regression above). 0.238 item 14.
    - **The end-of-batch lab re-run, 2026-12-28 (`order-1`): owed, for 31 checks.** First recorded here as none owed,
      which was wrong: the search was for the words "computation changed", and `validate:parity` heads the list
      *Computing files changed since the lab ran the check*. On f15b6652 it held 31 entries, nearly all through the
      kernel, rebuilt this batch (last in 7c6fc8cc, Two-by-two 0.15.0), whose digest covers the whole module. The
      gate's parity check reports that drift and does not fail on it. All 31 are re-exported from the batch's last code
      commit and re-run in one lab PR, then pinned. Check 94's `coversRelease` (0.21.0, found by PR #69's review) is put
      right by that re-run: parity reads it from the lab's own result, so a hand edit in `widgets/parity.json` fails.
    - **PR #69's review, 2026-12-28** (the practitioner's, request changes): the six blockers and the medium items fixed,
      each with a test failing first, in 14 patch releases. `tests/what-pr-69s-review-found.test.mjs` (12) and two kernel
      tests. Not done here: the exact enumeration of a large summary two-by-two on the main thread, which the review
      offers a measured threshold for (`no-limits-without-decision`): it goes with 0.238 item 13, beside the exact
      computations in a worker. **Found with blocker 5:** Point grid now tests only the rows and columns each part
      reaches, so islands are quick; a single thin part lying across a wide extent, such as a diagonal coast, still scans
      most of its extent. Measured, not limited.
    - **Notes:** 33 the notes-audience read.
    - **Done 2026-12-24, found by the next WebKit verify run on batch-0.237 (run 51503511071; the practitioner: *"Yes,
      fix the Draft line-chart overlap and dispatch verify"*), Chart 0.40.3:** with figure 52 fixed, the gallery test
      reached Draft and found four line charts (19, 22, 23, 29) where the vertical axis's 0 met the first date, upright
      at the corner. In Chromium the boxes overlapped by 1 px, inside the test's 1 px of slack. The series' vertical axis
      now takes `labelFlush` (`src/chart-vega.ts`), so the 0 sits 6 px clear;
      `tests/a-series-chart-corner-labels-apart.browser.mjs` failed first, Chromium. The same run failed
      `tests/storage-and-projects.browser.mjs:116` on WebKit, as main's nightly did on 2026-12-20 and no other recent
      run: intermittent, untouched by 0.237, to be looked at for a startup race.
      The verify run after it (51517800277, on f69a8b9d) passed the gallery test and failed one other:
      `tests/genomic-widgets.browser.mjs:134`, which read the stored workflow before the blank page had written it
      (`null is not an object (evaluating 'w.nodes = nodes')`), having passed on the two runs before. Every blank load
      in that file now waits for `html[data-ready]`; 4 passed, Chromium. WebKit is for the next verify run.
      **Done 2026-12-25, the storage test:** it was a startup race. The storage figure is in the page before the
      application binds its click, so a click straight after the reload opened nothing and the meter stayed empty
      (`Received string: ""`, as in run 51503511071). Delaying `build/app.js` three seconds reproduced it on
      Chromium; every load in `tests/storage-and-projects.browser.mjs` now waits for `html[data-ready]`, 7 passed,
      Chromium. WebKit is for the next verify run.
    - **Done 2026-12-23, found by the WebKit verify run on batch-0.237 (run 51483863001; the practitioner: *"Yes to
      downloading the WebKit artifact"*), Network figure 0.3.1:** with the Notes fix in, the gallery readability test
      reached its measures and found figure 52, the HIV-1 pol cluster network, drawn 731 px wide in a 653 px place, its
      names shown at 12.5 px. The run's trace showed the plot at 543 px in the gallery and 640 in Notes, both drawings
      731 wide: the one-line title, which Vega widens the drawing to hold, in WebKit's fonts. The title and subtitle now
      wrap where Vega measures them (`src/network-vega.ts`); `tests/a-network-title-wraps-to-its-width.browser.mjs`
      failed on 0.3.0 in Chromium (a longer title asked 653 drew 1,081) and passes. WebKit is for the next verify run
      to say. The same run's Snow Map 2 test passed.
    - **Done 2026-12-23 in code, the lab re-run to follow (the practitioner: *"Agree with the order, start with the rate
      receipt fix"*), Rate 0.11.1:** every number in Rate's receipt, `src/rate.ts` and `src/rate-standardize.ts`, 23 in
      all, is written through `xsdDecimal` (`src/xsd-decimal.ts`), the digits JavaScript writes with the point moved.
      `tests/a-rate-receipt-writes-decimals.test.mjs` failed on 0.11.0 (5e-8 written; SHACL found `rateValue`
      ill-typed) and passes. Nine other files write decimals the same way (`sea-level.ts` 5, `contour-receipt.ts` 4,
      `case-series.ts` 4, `relate-table.ts` 3, `map-image.ts` 3, one each in `satellite-sample.ts`, `sample-raster.ts`,
      `raster-workflow.ts`, `buffer-point.ts`), each a widget's receipt: moved over when each is next touched, or
      together if the practitioner asks, since each moves its widget's release and any lab digest it is in.
      The item as found: `rateReceipt` writes
      numbers into `xsd:decimal` with `String(n)`, so a rate below 1e-6, such as 5e-8, is written in scientific notation,
      which `xsd:decimal`'s lexical form refuses. Fixed with a failing SHACL test, in 0.237: `src/rate.ts` is in checks 83
      and 84's digests, so it goes with the lab re-run that change needs.
    - **Limits, moved from 0.236 on 2026-12-23** (*"Let's explore the limits in the next batch."*): 6 the FHIR note's
      three caps; 34 the two undeclared caps. Explored as `limits-are-discovered` asks, what governs each, pushed in the
      browser, then put to the practitioner; never set without their decision (`no-limits-without-decision`). The
      two-by-two's `MAX_STRATA` (1,024) to be checked against item 34 there.
    Then its dependency group, the tooling and the types. Some of these are larger than one batch (`data-1` to `data-7`,
    `gis-1` and `gis-5`): what 0.237 does not finish is named at its close, not dropped. Built in 0.235 and not listed:
    `lab-3`, `lab-5`, `stat-9`, `stat-3` and `stat-5`, `gis-7`, item 31, item 40, item 41, item 43.
  - **0.238, open from 2026-12-29**, the batch in hand. Planned 2026-12-24 (the practitioner, of the clinical epidemiology audit's two examples: *"Should join
    0.238"*).
    **Order of work, set 2026-12-29** (the practitioner: *"Yes to 13, then 10, 16, rest of statistics and limits, 3, 16,
    worked examples and data"*): 13; 10; 16; the rest of statistics and limits, 9, 11 and 12; 3; then the worked
    examples and data, 1, 2, 4 to 8, 14 and 15. The second 16 is read as a repeat. The numbering below is the plan's,
    not this order. Two worked examples from
    [docs/audits/clinical_epidemiology_worked_examples_audit.md](docs/audits/clinical_epidemiology_worked_examples_audit.md),
    built through the interface, each with its from-scratch test and manual, in the audit's order:
    1. **Burkina Faso febrile illness and bacteremia** (Dryad `doi:10.5061/dryad.rjdfn2z9m`, CC0; downloaded to
       `~/Downloads/Fieldwork/diagnostic-accuracy/febrile-bacteremia-burkina/`): HRP2, pLDH and microscopy against PCR,
       HRP2 specificity by recent antimalarial treatment, CRP and PCT cutoffs against blood culture, length of stay,
       and a regression on culture-confirmed bacteremia. The first example on an unselected patient series, where
       Two-by-two reports predictive values; Western Cape DR-TB declares an enriched sample (DA1.2) and withholds them.
    2. **South Africa paediatric TB, Xpert against culture** (Dryad `doi:10.5061/dryad.tt29d`, CC0; downloaded to
       `~/Downloads/Fieldwork/diagnostic-accuracy/tb-xpert-sputum-gastric/`): specimen fate (contaminated, MOTT,
       invalid, stockout), the two lab encodings harmonized, induced sputum against gastric washing, and predictive
       values at 1.3 to 1.5% prevalence.
    Repository names are to be confirmed. The audit's figures are its own measurements; each is checked again from the
    file when the example is built.
    3. **Pedagogy, moved from 0.237 on 2026-12-26** (*"Let's move pedagogy to 0.238."*): 14 `ped-2` (no Show me how on
       the epidemiological steps); 8 `ped-5` and the `dd-*` spike; 16 `ped-6`'s last debt, GitHub Pages on
       `digital-twin-ph/dive-deeper` (the practitioner's to enable). As planned in 0.237's entry.
    4. **Time to event in the Sierra Leone measles example, added 2026-12-26** (the practitioner: *"Schedule TTE Sierra
       Leone for 0.238"*): specimen collected to result released, the specimens still waiting censored at the data's
       cut, by district or by year, through the interface with its from-scratch test. 753 cases have a specimen
       collected and 559 a result date, so 194 are pending: dropping them would make turnaround look faster than it is.
       Before building: read `scripts/make_semisynthetic.py` for how it moves dates (it spreads them by about a week,
       which may distort an interval between two of them), and explain the latest onset of 2025-12-22 in a 2019–2023
       file whose latest result is 2024-04-08. The highest-value field case, a TB or HIV treatment cohort followed to
       death or loss to follow-up, has no patient-level open dataset in any example yet: search open data first.
    5. **Examples writing towards nothing, added 2026-12-26** (the practitioner, of Hagelloch's Project tab with every
       box under *Writing towards* empty: *"many of our examples, built in and fetched, do not have default render
       targets"*, then *"We can investigate this writing towards gap in 0.238"*). Counted the same day: of the 23
       fetched examples' `fieldwork-project.json.gz`, **6 declare `targets`** (West Africa Ebola genomics, Western Cape
       DR-TB, Africa HIV drug resistance and DRC street networks a story map; Manila sea level a publication and a story
       map; the charts example a gallery), and neither built-in project does (`BUILT_IN_PROJECTS` in `src/project.ts`:
       1854 cholera, Hagelloch). **The syndromic surveillance example keeps a gallery mark** (`Visits by week`, w6) **and
       no gallery target**, so `writingTowardsGallery()` is false and the mark is never shown: a defect, not only a
       default. To settle: which product kind each example writes towards (a choice for the practitioner, per example),
       whether an example may write towards none, and a check that holds it (marks without their target at least).
       A fetched example's targets live in its own repository's bundle, so each change is a re-export and a pin.
       **Investigated 2026-12-27** in [the Writing towards audit](docs/audits/working_towards_audit.md), with a default
       for each example; the work it plans is 0.239 item 1.
    6. **Time to event on H7N9, China 2013, added 2026-12-27** (the practitioner, of the open-datasets audit
       [time_to_event_open_datasets_audit.md](docs/audits/time_to_event_open_datasets_audit.md): *"Yes to H7N9"*):
       `fluH7N9_china_2013` from `reconhub/outbreaks` (Kucharski et al. 2014), 136 cases with onset, hospitalisation and
       outcome dates, as a new worked example. Onset to death by province with follow-up ending 2013-08-11, then the
       same with the 57 unresolved cases dropped, which shows from real data what ignoring censoring does; onset to
       hospitalisation as a second endpoint. Before building: the package is GPL-3, share-alike, so its file is kept
       apart as the ODbL ones are, and the source's own terms for the collated data are read; the audit's figures are
       lifelines' and are stated only once Fieldwork's run gives them. A from-scratch test through the interface, and
       a lab fixture from it for check 98.
    7. **Time to event on tuberculous meningitis, Vietnam, added 2026-12-27** (the practitioner: *"Yes to … TB
       meningitis after credentials"*). Fetched with the Dryad token: `doi:10.5061/dryad.s4mw6m9gf`, Dryad's API gives
       **CC0-1.0** (the README says CC BY 4.0; the audit's CC-BY-NC was Zenodo's licence on the scripts only).
       `submitted_data.zip`, 163,009,074 bytes, sha256 `eec927b1…73df7`, in `~/Downloads/Fieldwork/tbm-dryad-s4mw6m9gf/`.
       `Table_2_source_data.csv`: 413 adults with TBM, `evdeath_3M` (99 deaths) and `ttdeath_3M` (0–97 days; 295
       censored at 90 days or more, 19 earlier, 2 deaths on day 0), by `HIV` (74 positive, 27 deaths; 339 negative,
       72) and `TBMGRADE` (1: 161, 10 deaths; 2: 211, 61; 3: 41, 28), with sex and age band. Counted 2026-12-27 by
       reading the file, not yet by Fieldwork. **The times are days, not calendar dates**, so Time to event needs a
       days-followed column as an alternative to start and end dates (the audit's direction 3): a widget gap, planned
       here, with its manual History, release and a failing test; the kernel already works in days. The day 0
       records need deciding: Time to event's handling of an event at day 0 is to be checked before the example states
       a figure.
    8. **`data-7`, moved from 0.237 on 2026-12-27** (the practitioner: *"Let's save data-7 for 0.238 then"*): event-based
       surveillance alerts and verbal autopsy ([data_types_audit.md](docs/audits/data_types_audit.md), section 2). The
       place-name half extends Map a column's terms to a vocabulary, likely from our own place-names table. The cause
       assignment (InterVA's prior times each reported symptom's probability given the cause, normalised per death; or
       Tariff's summed weights; then cause-specific mortality fractions over deaths) is a calculation Apply ruleset's
       declared rules do not hold and existing steps would bury in a chain of six, so it is probably a new widget: an
       experiment record with the D1-D10 review before code, the computation in the kernel. Before choosing a method:
       read the terms of InterVA's symptom-by-cause table and of the PHMRC data (CC BY 4.0 per the audit, to confirm),
       and ask before either download.
    9. **The raster statistics still in TypeScript go to the kernel** (found 2026-12-27, when the practitioner asked
       why `src/raster-stream.ts` is not Rust; approved for 0.238 the same day: *"Yes to move raster stats to Rust in 0.238"*). The strip reading and the order of passes
       are orchestration and stay. Three computations are not: the exact median's rank-finding, bracket narrowing and
       sort in `medians()` (`src/raster-stream.ts`); each named value's share in `valueCounts`
       (`src/raster-areas.ts`); and the correction for crossed cells by covered share (`src/raster-coverage.ts`).
       Each moves to `kernel/src/zonal.rs` with a Rust test against the present TypeScript, then lab checks 02 and 93
       are re-run.
       **With it, the regression's buffers grow on demand** (the practitioner, 2026-12-27: *"Grow on demand, 0.238"*):
       `MAX_CELLS`, `MAX_ROWS` and their row buffers in `glm.rs`, `negbin.rs` and `glm_survey.rs` hold 80 of the
       kernel's 86.7 MB from load. Taken only when a regression runs, sized to its table; the row limit then measured
       as what the browser holds. **Found beside it:** Descriptive statistics computes its mean, median and quartiles
       in TypeScript (`src/descriptive-statistics.ts`), not in the kernel.
       **Also with it (2026-12-27):** `MAX_COLS` in `glm.rs` and the 8,000,000 cells `src/regression.ts` checks
       before calling the kernel, both still owed in `widgets/caps-in-place.json`; each is measured or removed once the
       buffers are sized to the table.
    10. **OpenHistoricalMap under the London examples' interactive maps** (the practitioner, 2026-12-27: *"For London
        examples yes but we have to figure out how to activate historical map basemaps"*, then *"Yes for 0.238 Open
        Historical Maps"*; the exploration and coverage are item 20 of the 2026-12-16 threads). One more vector entry in
        `src/basemaps.ts`, interactive only, the plates keeping the printed figures. **The new part is a year:** no
        basemap takes one today. The Map pre-fills it from the dates its layers carry (Snow's deaths: 1854), the
        practitioner can change it, and a map without one asks; the credit says *as mapped for 1854*. The style filters
        on `start_decdate` and `end_decdate` itself, with no new dependency. The two London examples' own Map steps set
        it, as configuration (`widgets-not-configured-for-examples`). **First:** read the terms of OHM's tile service,
        distinct from its data's CC0; a page read, nothing downloaded. Then a failing test, the Map's release, its
        Inspector and manual page.
    11. **The stratified exact odds ratio wired into Two-by-two** (the practitioner, 2026-12-27: *"Keep it, plan to wire
        it"*). `stratified_conditional_odds_ratio` and its Fisher limits are in the kernel and tested in Rust, and no
        step calls them. Wire them into the stratified figures beside Mantel-Haenszel, with a lab check against an
        independent conditional MLE at the same settings; then measure `MAX_STRATIFIED_EXACT_WIDTH` (4,096 cases a
        stratum, still owed) in Chromium and declare or remove it.
    12. **"Score each level by its value", for the chi-square for trend** (the practitioner, 2026-12-27: *"Agree with
        plan for 0.238"*). Pushing the trend found 100,000 levels cannot be saved: each typed score is a setting held
        in the workflow document in local storage. An exposure with that many levels is a number, so a Two-by-two
        option scores each level by its own value, saved as one setting; typed scores stay for categories. A failing
        test first, then the release, Inspector and manual page. **Kept, the same day:** Table input's 250,000 rows
        (`table-rows`), which bounds a count table at 62,500 strata; its lift test (the panel chart first) stands.
    13. **Finish the limits** (the practitioner, 2026-12-27: *"Looks like we put off addressing limits, we should finish
        that business in 0.238"*). Done when every limit in the tree has been measured, removed, or decided by the
        practitioner: `owedCeiling` in `widgets/caps-in-place.json` reaches 0, and the ledger's ten unmeasured
        discovery caps are each measured or decided. What is left, 2026-12-27
        ([the audit](docs/audits/limits-outside-the-ledger.md)):
        - **Owed (5):** `MAX_ROWS`, `MAX_CELLS`, `MAX_COLS` and `src/regression.ts`'s 8,000,000 cells, with the
          regression's buffers (item 9); `MAX_STRATIFIED_EXACT_WIDTH`, with the stratified exact wiring (item 11).
        - **Discovery caps resting on no measurement (10, the ceiling's whole allowance):** the street network's
          `NETWORK_NODE_LIMIT` (50,000 junctions) and `NETWORK_NODE_LIMIT_MAX` (1,000,000, chosen), the three
          per-junction figures they are derived from, `DOWNLOAD_FLOOR_BYTES` and `DOWNLOAD_FLOOR_FEATURES`,
          `MAX_EDGE_METRES` (1,000,000 m, chosen), and the download budgets `ATTEMPT_MS` and `TOTAL_MS`. Each pushed
          in Chromium, then set from the measurement or removed.
        - **Unseen by the ledger:** the isochrone's 10 sites, passed as an argument (`sites(input,10)` in
          `src/catchments.ts`).
        - **Lift tests written and not run:** `table-rows` (250,000, the panel chart first); `series-periods`
          (150,000, a receipt that writes a long series compactly). The trend's 100,000 levels is item 12.
        - **Offered, not answered:** the exact computations in a worker, so a large table does not hold the tab.
        - **On other hardware:** a 4 GB laptop, WebKit, a real iPad (the practitioner's hardware). **Moved to 0.240
          on 2026-12-29** (*"Other hardware can be deferred to later, perhaps 0.240"*).
        **The ten discovery caps, done 2026-12-29** (the practitioner, on four questions: *"Remove both"*, *"Courtesy,
        not limits"*, *"180 s, as OSMnx"*, *"Declare as decided"*). All ten were the street network's. Pushed in
        Chromium on a made-up grid ([the audit](docs/audits/limits-outside-the-ledger.md), The street network's limits,
        pushed): 1,960,000 junctions read, kept and reloaded, and the brink a file over 536,870,888 bytes, the
        browser's longest string. Street network 0.20.0:
        - `NETWORK_NODE_LIMIT_MAX` and the upload's size refusal are removed;
        - a file too long to read says so, where it failed as "Unexpected end of JSON input";
        - `[timeout:25]`, unseen by the ledger, is `OVERPASS_QUERY_TIMEOUT_S`, 180 and decided.

        In the ledger: the default and the two per-junction rates are `courtesy`, the floors, `SEGMENTS_PER_NODE`
        and `MAX_EDGE_METRES` are `none`, and the two waits are `decided`. `chosenDiscoveryCeiling` is 0, and a
        decided number no longer counts against it. `tests/a-street-network-is-not-capped.test.mjs` failed first.
        **The isochrone's 10 sites, measured 2026-12-29.** Node, 40,000 junctions at 15 minutes: 0.53 to 0.81 s a
        site, flat from 10 to 100, memory steady, 80% of it JSTS widening the corridor's lines. A second limit stands
        behind it: `ISOCHRONE_TIMEOUT_MS`, 45 s for the whole run, outside the ledger's watched files, which would stop a
        run near 85 sites. Three ways to make it faster were tried and compared (the practitioner: *"Try all options and
        compare"*): one buffer call per width, 0.4 times as fast; eight workers, 3.5 to 4.3 times; the kernel's
        i_overlay stroke, 12 to 13 times at JSTS's arcs. **Built** (*"Yes"*), its arcs cut twice as finely because at
        JSTS's one real 73 m² gap in the Snow isochrone closed: 7 times faster in Node, 6 in Chromium (10 sites, 5.6 to
        0.9 s), the outlines within 0.03%. Network isochrone 0.10.3, Buffer point 0.9.2, Study area 0.20.2, Street
        network 0.20.1. **Then removed** (the practitioner: *"Yes"*): the 10 sites and the 45 s, and a run shows the
        isochrone's sites done and Stop ends it (Network isochrone 0.11.0, `tests/an-isochrone-is-watched-not-capped.test.mjs`
        and `tests/a-long-isochrone-is-watched-and-stopped.browser.mjs`, both failing first). Found beside it: Voronoi's
        Inspector still said its sites were up to 100 (Voronoi 0.9.1). Workers are not
        built: each holds its own copy of the network. **Owed at the batch's end:** the kernel was rebuilt, so every lab
        check reaching it is behind.
        **Left in this item:** the five owed (with items 9 and 11), the two lift tests,
        the exact computations in a worker. Other hardware is 0.240 item 1.
    14. **`data-3` to `data-6`, moved from 0.237 on 2026-12-28** ([data_types_audit.md](docs/audits/data_types_audit.md),
        sections 2 to 4), in the audit's order of field value to new surface. **`data-6` first, with its source chosen:**
        no open file of rabies PEP or antivenom stock by facility was found (2026-12-27), and the practitioner accepted
        NCD medicines instead (*"NCD medicines is OK"*). The source is the Uganda SARA 2013 analytic file on Dryad
        (CC0), downloaded 2026-12-28 with approval (*"Yes to download."*) to
        `~/Downloads/Fieldwork/uganda-sara-2013/ANALYTIC.SARA-with-variable-list.xlsx`, 36,836 bytes, MD5 matching
        Dryad's. It holds 196 facility rows of 36 columns and a Variables sheet. Region, facility type and managing
        authority are codes with no labels in the file, so they are described from the survey's report before any
        figure; it has a survey `WEIGHT` and no coordinates. So the example is NCD medicine availability by facility
        type, estimated under the survey design (Study design's weight), not a travel-time catchment; the catchment
        half waits for a facility file with places. `data-3a` (censored MIC comparisons in Apply ruleset) next, then
        `data-4`, `data-5` and `data-3b` (FHIR, encrypted throughout).
    15. **South London, found validating Gemini's 2026-12-28 work** (865d303 and f38beb7, pinned in 0.237):
        - **Line data keeps only the file's name.** Polygon data keeps its digest and bytes; a line layer does not, so
          an imported line file cannot be checked against what was read. A failing test first.
        - **The plate's layer name is the whole scan credit**, and it overflows the Map's layer list. A short name
          for the list, the credit kept in full where credits are read (`ui-friction-placement-and-semantics`).
        - **Workflow 8 (the tidal limit) has no from-scratch rebuild;** workflow 10 has one since 0.237.
        - **The new Results notes and the publication's roles were agent drafts**, shown as authored with no author.
          **Reviewed by the practitioner 2026-12-28** (*"All good for South London - we can fill the rest of the gaps in
          0.238"*, then *"Yes"* to the notes and publication text). Left: Fieldwork shows a note with no author as
          authored; a draft should say it has no author until someone signs it.
        - **The example's description in `widgets/examples.json` still says "behind Snow's Table IX"**, older than
          this work; the choropleth is drawn from Table VIII.
    16. **No lab check covers land_km2** (found 2026-12-28, closing 0.237). Polygon layer's land figure (unit less lakes
        less river areas not already lake, `src/held-water.ts`) has been in use since 0.234 and now covers seven
        countries; no check in validation-lab computes it apart. One check against shapely on a pinned level (Uganda
        ADM2 and Brazil's Sudeste, the partial cover included), in a lab PR.
        Items 9, 11 and 12 carry their own parts; this item is the rest, and the count that says it is finished.
  - **0.239, planned 2026-12-27** (the practitioner: *"There is a new audit document working_towards_audit.md under
    docs/audit. We can add that as TODO for 0.239"*).
    1. **Every example writes towards something: the
       [Writing towards audit](docs/audits/working_towards_audit.md).** It answers 0.238 item 5's investigation:
       6 of 23 fetched examples declare `project.targets`, and 6 of the 9 targets are used by none (both sitrep styles,
       both surveillance styles, the full report and the bibliometric review). It recommends a default for each
       example and three waves. **Wave 1:** targets on the six untargeted examples that already hold notes (1855
       cholera, Salmonella Germany, Brazil dengue, Nigeria immunization, NYC ozone, population models), and the
       gallery drift on sea level, DRC street networks, MERS and syndromic surveillance. **Wave 2:** the six targets
       used by none, each on its example. **Wave 3:** the remaining five; `example-workflows-rulesets` stays at none
       on purpose. Each is a change to the example's own repository, a re-export and a re-pin in
       `widgets/examples.json`.
       **Not in the audit, to carry with it:** the two built-in projects (`BUILT_IN_PROJECTS` in `src/project.ts`,
       1854 cholera and Hagelloch), which item 5 counted with no target; and the check item 5 asked for, so that a
       gallery or story mark with no matching target fails, which is what let the drift happen. A repair needs a
       failing test, so that check comes first. A target with no notes behind it shows an empty outline: whether a
       wave-2 or wave-3 example needs notes drafted for review before its target is set is part of the item.
    2. **The worked-examples enhancement audit, validated 2026-12-28**
       ([audit](docs/audits/worked_examples_enhancement_audit.md), section *Validation, 2026-12-28*; the practitioner:
       *"There is a new docs/audit document -- worked_examples_enhancement_audit.md -- for validation and scheduling as
       TODO in batches"*, Gemini to build the enhancements). Its inventory matches the bundles. There are three
       corrections: manuals are 12/23, not 10/23; `surveillance-summary` and `full-report` are labels, not product
       kinds; and its targets yield to item 1's audit wherever the two differ. **Targets are item 1's work, not this
       item's.** Item 1 also takes from it Story Maps for MERS, Brazil dengue, Nigeria and South London.
       What is left here, each built through the interface, re-exported, re-pinned and landed on a green gate:
       1. **Oswego's stale `notYet`** in `widgets/examples.json` (Fieldwork's repository, mine). The epidemic curve
          and the incubation period are already built (`55d074c`). It needs a check that a `notYet` naming a missing
          analysis is not contradicted by the bundle, written to fail on Oswego first.
       2. **South London:** Map 2's three traced supply zones through Polygon data, the tidal limit through Line data,
          and the `notYet` rewritten.
       3. **Syndromic surveillance:** a workflow comparing EARS C1 and C3 alert counts, moving the README's comparison
          into Fieldwork.
       4. **Los Angeles endometrial:** conditional logistic regression on dose (`cest`) and duration (`dur`) over the
          matched sets, with a Validation Lab check by PR before it is called a result.
       5. **Open-access journals:** a declared screening ruleset marked for human validation, as DRC Ebola's is, then
          Appraised works' `flow` mart to Chart's PRISMA flow.
       6. **Notes drafted for review** on the examples with none (MERS after item 8's state allows; Oswego; syndromic
          surveillance; Los Angeles). They are drafts until the practitioner reviews them.
       **Not in it:** HIV's Phase B (Gemini's, for its paper); Sierra Leone's classification (waits on the FETP data
       dictionary).
  - **0.240, planned 2026-12-29** (the practitioner: *"Other hardware can be deferred to later, perhaps 0.240"*).
    1. **The limits on other hardware**, moved from 0.238 item 13: a 4 GB laptop, WebKit, and a real iPad (the
       practitioner's hardware). The pushes so far ran in Chromium on this machine (and the isochrone's in Node).
  - **The worked-examples batch, opened 2026-12-16** (the practitioner, closing 0.233: *"Let's close 0.233 now and make
    the worked examples revisions their own batch."*). It holds four pieces of work on the examples themselves, and one
    question that has to be answered before the largest of them can start.
    **Added 2026-12-21** (the practitioner: *"Can add that workflow to the Ebola example"*, then *"Yes add it"*): their
    own workflow of health facilities within 50 km of the border with South Sudan, rebuilt through the interface by
    `tests/ebola-border-facilities-from-scratch.browser.mjs` with Points inside the area added, is the Ebola example's
    second workflow (`3121ee7`); South Sudan's states are held in boundaries (`b1ebf49`). 5 facilities in DR Congo and 1
    in South Sudan inside the band. Found on the way: the Map's key calls the facilities outside the band "Outside the
    study area"; a facility retrieval records the export's size and not its sha256.
    **The Kibali workflow is paused** (the practitioner: *"Let's pause the bat example here and just go with facilities
    at the border"*). Their own workflow has a 50 km Geometry buffer around the hand-pinned Kibali mine and the bats
    from the African Bat Database. The practitioner's V2 file (26 July 2026) is byte-for-byte figshare's file 67270397
    (doi:10.6084/m9.figshare.26363308.v6). Found while checking: figshare's record now states no licence, for v6 or
    v5, where `docs/research/bats.md` read CC BY 4.0 from it on 2026-11-23.
    **The licence is settled, 2026-12-21** (the practitioner: *"Let's research the license issue"*): **CC BY 4.0**, and
    the file may go in the example with attribution. figshare says two things and the one that governs is the DOI
    registration — figshare's own DataCite record, client `figshare.ars`, refreshed 2026-08-13 after v6 was published,
    states `cc-by-4.0` on the concept DOI and all six version DOIs, while its REST API returns a null licence for all
    of them. A control of six unrelated figshare datasets returned CC BY 4.0 for five, so the API reports a licence
    when one is set; the blank field is a gap in the item's metadata, not a withdrawal from versions already registered
    under the licence. The evidence is written up under the first entry of `docs/research/bats.md`, together with two
    things it does not settle: the **article** is CC BY-NC-ND 4.0, so nothing may be quoted or redrawn from the paper
    on the data's terms, and the 1,519 GBIF-sourced and 12,034 museum-accession records keep whatever terms sit behind
    them. The item page's blank licence field is for the authors or figshare to correct, and saying so is the
    practitioner's to send if they want it fixed.
    **What it holds:** the three genomic examples' manuals (Ebola, HIV drug resistance, Western Cape TB); item 2, the
    Ebola example on Upper Uele and Ituri, now unblocked by item 1; item 3, descriptive epidemiology in the outbreak
    examples, Oswego and MERS first, with item 0d before it; and item 4, laboratory timeliness in the Sierra Leone
    measles example.
    **The question, answered 2026-12-16** (the practitioner: *"And let's make sure the workflows can be built by
    hand."*): each example is re-pinned from a build the interface itself produces, so the pin and the manual agree by
    construction. The subset comparison is declined. What this settles is bigger than the manuals: a workflow a person
    cannot build by hand is not a worked example, whatever its bundle holds, so where `build-project.mjs` wrote params
    no dialog writes, **the build script is the defect and the bundle is wrong** -- not the manual that cannot reproduce
    it. Each of the three examples is rebuilt until a from-scratch test can compare it with its pin setting-for-setting,
    as the endometrial example's does.
    **The mechanism is now a house rule**, written into `AGENTS.md` the same day (`9c987a84`, from the Experiment 261
    thread): every worked example's workflows are built by driving the live browser interface through code -- clicking
    the palette, opening `Configure…`, loading inputs, wiring ports, running, exporting `fieldwork-project.json.gz` --
    rather than by assembling workflow JSON. That is the same conclusion reached from the other side: a bundle that is
    the output of a UI-driven build is reachable by hand by construction, and the manual's steps then describe a route
    that is known to work rather than one asserted to.
    **What that costs, beyond writing the steps.** Every param in the list below has to be either produced by driving
    the interface or dropped from the bundle, and dropping one changes what the example shows: `fields` and
    `attributeRules` on Western Cape's clinic layer are absent where the dialog always writes them, and `mapTitle`,
    `sourceNote`, `answers`, `inputMode`, `numericKeys`, `periods`, `rowAsCase`, `interval`, `outlineStyle`,
    `lineArrows` and `linesInputCount` are present where no manual has ever written them. Each is a question of its
    own: can the interface set it at all? If it cannot, that is a widget gap the example found, and it belongs in the
    widget's manual page History rather than in a build script that writes around it.
    **"Can be built by hand" has to be a check, not a promise** (`a-repair-needs-a-failing-test`). A from-scratch test
    per example proves it for that example; what catches the next build script writing around a dialog is a validator
    over all 21 pins, comparing each node's param keys against the keys the interface is known to write. The lower
    bound for that set can be read off the examples a from-scratch test already rebuilds, which is how the eleven
    params above were found -- `scripts/` has no such check today, and the audit counts rebuild tests without asking
    whether the thing rebuilt could have been built at all. It fails today on at least the three genomic examples,
    which is the failing test the repair needs.
    **Why it cannot be done inside another batch, measured 2026-12-16.** The three examples hold 179 nodes across 16
    workflows. Rate appears 14 times at about 14 steps each, and five rulesets are authored in-workflow. **Ten widget
    types have never been configured by any manual anywhere** -- `sequence_input`, `call_mutations`, `genetic_distance`,
    `tree_input`, `shape_table_as_network`, `network_output`, `pool_estimates`, `line_input`,
    `descriptive_statistics`, `append_rows` -- so every setting of theirs is first-time work read out of the source.
    Sierra Leone's comparable manual is 269 label steps for 28 adds; these three come to roughly two thousand.
    **Why the rebuild question exists.** These bundles were written by each example's `build-project.mjs` setting node
    params directly, never by driving the interface, and some nodes are in shapes the interface does not produce. The
    clearest: Western Cape's clinic layer carries `label` and `sourceInfo` alone, while `src/input-data-ui.ts`:69 writes
    `fields` and `attributeRules` as soon as the Configure… draft is touched, so anything rebuilt through Import CSV
    carries params the pin lacks. Eleven more params sit in these pins that no manual has ever written: `interval` on
    Rate, `mapTitle`, `sourceNote`, `outlineStyle`, `lineArrows` and `linesInputCount` on Map, `answers` on Study
    design, `inputMode` on Table output, `numericKeys` on Tabular data, `periods` on Chart, `rowAsCase` on Cases by
    period. A rebuild compared with the pin setting-for-setting would therefore fail on the pin's doing, not the
    manual's -- and that comparison is what caught a wrong confidence level in the endometrial example.
    **Two findings while measuring.** Two of the three manuals omit an entire workflow: Ebola's tree workflow and HIV's
    sequence workflow, which are the genomic widgets whose parity was pinned the same day. And the rule editor's step
    vocabulary does exist, in the sea-level manual (`#rule-editor-add-every`, `[data-rule][data-then][data-part]`), so
    the five authored rulesets are writable without inventing anything.
    **Cleanup items for this batch** (`cleanup-items-every-batch`): item 0d, carried; a TODO sweep, the last one on
    2026-12-11; and the lab's publishing gate, which runs only `on: push: branches: [main]`, so a lab pull request gets
    no checks at all and the only pre-merge evidence is a local run -- a process question for `docs/audits/`, not a
    change to make quietly.
    **`validate:parity` reads a working copy, not the pin** (found 2026-12-16, closing 0.233). *Done: it reads the pinned commit (`scripts/validate-parity.mjs:39-45`), and a lab pull request now runs CI; checked 2026-12-25 ([the sweep](docs/audits/todo-sweep-2026-12-25.md)).* The gate went red on
    `validate:parity:quiet` with the three genomic digests mismatched, from a Fieldwork tree whose gate had been green
    hours before: the lab checkout beside it was on the pull request's branch, so the validator digested the results
    that branch holds rather than the ones the pinned commit holds. Putting the lab back on `main` made it clean again.
    The check prints the path it read, which is how it was diagnosed, but a gate whose verdict depends on which branch a
    sibling directory happens to be on can go green as wrongly as it went red. It should read the pin itself --
    `git -C <lab> show <pin>:<path>` -- and only fall back to the working copy when the pin is not fetched, saying so.
    **The lab pin followed the same day. Done 2026-12-16.** Lab PR #12, the second opinions for checks 75 to 77, was
    open when 0.233 closed, and `widgets/parity.json` stayed pinned at `eefeafba` until it merged. It merged as
    `8a99d5e8`, the pin advanced there, and the three entries now carry the digests the fix produced -- `297f6411…` for
    75, `5f700e59…` for 76 and `f2f878da…` for 77, the last of these changed by Gemini's note that `ape::is.rooted` was
    recorded and never asserted.
    3. **Descriptive epidemiology in the other examples, outbreak examples first** (the practitioner, 2026-12-16: *"We
       also need to add descriptive epidemiology to other built in and worked examples, outbreak examples first."*).
       Descriptive statistics 0.2.0 is instantiated by two built-in workflows only -- Hagelloch's *Who fell ill?* and
       Snow's *Where were the deaths?*, the two the lab checks 72 and 73 read -- and by no worked example at all.
       **What the gap looks like, read 2026-12-16.** Every outbreak example already asks the person question and
       answers it with counts alone:
       | Example | Its person workflow | What it uses today |
       | --- | --- | --- |
       | Oswego 1940 | *Who fell ill?* | `group_table` twice |
       | MERS Korea 2015 | *Who were the 185 cases KDCA confirmed?*, *How deadly was it, and for whom?* | `group_table` three times, then two-by-twos |
       | Salmonella Germany 2021 | *Who were the cases?* | `select_rows`, then `group_table` twice |
       So each gives a category's n and percent and nothing of a distribution: no mean, no median, no quartiles, no
       spread, for age or for any interval. That is the widget's own reason for existing, and the examples that teach
       descriptive epidemiology do not show it.
       **To build, in this order.** The step is added beside the counts, not in place of them: a category's n is
       `group_table`'s answer and a distribution is this one's. Each step named for the question it answers and its
       description written (`examples-teach-widget-features`), and nothing in the widget configured for any example
       (`widgets-not-configured-for-examples`).
       1. **Oswego 1940**, the canonical teaching case and the smallest: age and the hours from the meal to illness,
          by whether they fell ill and by sex.
       2. **MERS Korea 2015**, the richest in intervals: days to detection, onset to death, and age, by outcome.
       3. **Salmonella Germany 2021**: age by case status.
       4. **Sierra Leone measles**, then the two genomic examples, whose sequenced cases are described by person
          nowhere.
       5. **DR Congo Ebola** (item 2) gets it as it is built, not retrofitted.
       Then the examples that are not outbreaks: Brazil dengue, syndromic surveillance, New York asthma, London ozone,
       Nigeria immunization. **Proposed for 0.233:** Oswego and MERS, with the rest to follow, so the pattern is settled
       on two before it is repeated across twelve.
    4. **Laboratory timeliness in the Sierra Leone measles example** (the practitioner, 2026-12-16: *"Do we have any
       worker example where we measure timeliness of lab results?"*, then *"Yes add lab timeliness to Sierra Leone
       measles"*). No worked example measures it. MERS Korea measures detection and reporting timeliness -- onset to
       detection to report, and the response's 7-1-7 -- by `apply_ruleset` deriving each interval and a table
       summarising it, which is the pattern to follow. This closes part of **item 10's laboratory turnaround theme**
       ([200](docs/experiments/200-operational-epidemiology.md): *"Delays in specimen collection, transport, turnaround
       and reporting, measured -- between which dates did the time go?"*), whose blocker was open data, and the example
       has been carrying it all along.
       **The data, measured 2026-12-16** in `data/measles-sierra-leone-semisynthetic.csv`, 2,606 records. Its five
       workflows read `LRS Specimen test 01 - result` as a key and **no workflow reads either lab date**:
       | Column | Filled |
       | --- | --- |
       | `Onset/Start date` | 2,217 |
       | `Date seen at Health Facility/Community` | 2,605 |
       | `LRQ Specimen 1 collected (date/time)` | 753 |
       | `LRS Specimen test 01 - result released date` | 559 |
       514 records hold both lab dates, 19.7% of the file, and that incompleteness is itself item 10's reporting
       completeness theme. Specimen to result: median 7 days, quartiles 7 and 14, commonest 7 (263 records), then 14
       (85) and 0 (66).
       **Every interval is a multiple of seven days, and the example must say so.** `scripts/make_semisynthetic.py`
       keeps each date's distance from the visit and then coarsens every date to the Monday that starts its week, so a
       turnaround is measurable but quantised to whole weeks: "a median of 7 days" is really "a median of one week",
       and a workflow that reports days without saying this teaches a precision the file does not have.
       **Sixteen intervals are impossible or implausible** and are the data-quality lesson, as the Ebola example's 73
       out-of-province records are its: two results released before the specimen was collected (-371 and -273 days),
       one turnaround of 4,032 days, and thirteen between 63 and 119 days. One specimen was collected 4,018 days before
       its onset date. The synthesis preserves each date's distance from the visit, so these came from the source and
       are not artefacts of de-identification. Diagnosed and flagged, never refused (`diagnose-never-refuse-data`).
       **To build:** one workflow, *How long from specimen to result?*, on the pattern MERS uses -- a ruleset deriving
       the interval in whole weeks and classing the impossible ones, then **Descriptive statistics 0.2.0** for the
       distribution by district and by year, which is item 3's step 4 on this same example, so the two are one piece of
       work. Each step named for its question and its description written. The example's README and manual gain the
       quantisation and the sixteen intervals; the example lands on a green gate.
    5. **The canvas's zoom and layout control floats, so it does not scroll out of sight** (the practitioner,
       2026-12-16, with a photograph of it at the foot of the canvas: *"Also minor UI update for 0.233 keep that zoom
       and layout control floating so it does not disappear."*). `.canvas-footer` is `position:absolute; bottom:12px`
       inside `.canvas-view`, which sits in `.studio{min-height:720px;height:calc(100vh - 229px)}`. The minimum wins
       on any ordinary laptop, so the studio is 720 px tall whatever the window is, the page scrolls, and the control
       is **always 973 px down the page**.
       | Viewport | Control's bottom | In view |
       | --- | --- | --- |
       | 1440 x 900 | 973 | no, 119 px of page below the fold |
       | 1440 x 800 | 973 | no, 219 px below |
       | 1280 x 720 | 973 | no, 299 px below |
       | 1512 x 982 | 973 | yes |
       Measured 2026-12-16 in Chromium. So it needs a viewport 973 px tall to be reachable without scrolling, which no
       common laptop has, and browser zoom makes it worse -- and the practitioner reads at a larger zoom
       (`practitioner-low-vision`). The zoom control is the one thing a person reaches for when the canvas is too small
       to read, so it is exactly the wrong control to put out of reach.
       **To build:** the control stays in view while any of the canvas is. A failing browser test first, at 1440 x 900:
       the control's box inside the viewport without scrolling. `position:sticky` will not do it on its own --
       `.canvas-view` has `overflow:hidden`, which makes it a scroll container and breaks sticky -- so the choice is
       between pinning the control to the canvas's visible part in script, and letting the studio fit the window by
       dropping the 720 px minimum, which moves every panel and wants its own look. Decide when it is built; the test
       is the same either way.
    6. **Done 2026-12-16: a story map's introduction is shown over its chapters' ground** (the practitioner,
       2026-12-16, with two photographs of the West Africa Ebola story map: *"It zooms too deep that there is no
       context about where the study area is. I included a photo of how far the zoom should be for that first
       chapter."*). The introduction fitted the map to one point per chapter -- a chapter keeping a view with Use this
       view stood in for itself by that view's centre -- and this story's three map chapters keep views within 0.3
       degrees of each other while each draws Guinea, Liberia and Sierra Leone. The fit was a box 0.05 degrees wide,
       which is the 3 km view over one district of Kailahun in the photograph. A kept view says where a chapter looks
       from, never how much it holds. `groundAcross` in `src/story-map.ts` now takes each chapter's ground and falls
       back to its view's centre only where a chapter draws none; the test in `tests/story-map.test.mjs` fails on the
       old rule with "the introduction spans 0.05 degrees of longitude". The chapters themselves were never wrong:
       Part 1a opens at zoom 6, the regional view the second photograph shows. StoryMapJS was never wrong either --
       its intro slide already opens at the first chapter's kept view.
    7. **Done 2026-12-16: each country's national surge shaded behind the Ebola example's weekly charts** (the
       practitioner, 2026-12-16: *"National surge date should be marked on the charts if the timeframe data is
       available"*, and, asked how, *shade each surge window*). It is available:
       `data/who-weekly-cases.csv` in `example-2014-west-africa-ebola-genomics` holds 99 weeks for all 63 districts.
       `scripts/build-project.mjs` now sums each country's districts by week and shades the first to the last week at
       or above half its busiest week -- Liberia 11 Aug to 6 Oct 2014 (peak 15 Sep, 530 cases), Sierra Leone 15 Sep to
       29 Dec (peak 24 Nov, 669), Guinea 22 Sep to 22 Dec (peak 15 Dec, 222) -- behind both the weekly genomes and the
       weekly WHO cases, with the rule stated in each chart's subtitle and in the README so a reader can recompute it.
       The three windows overlap, and the shade compounds where they do: about 32% grey where all three cover a week
       against 12% where one does. **For the practitioner to judge:** whether that reads as "more countries surging"
       or as noise, and whether the windows should instead be scoped one to a panel, which Chart cannot do yet -- a
       period or a marked date is drawn behind or across every panel.
    8. **Done 2026-12-16: Chart 0.36.0, period labels that would meet behind panels.** Found by item 7: the three
       surges begin within five weeks of each other, about seven pixels apart on a 99-week axis, and the panels' path
       drew every label in one layer at one height, so "Sierra Leone surge" and "Guinea surge" printed over each
       other. The bars' path has set colliding labels a row lower since 0.219; the panels' path never did and had no
       test. It does now, and the three sit at dy 2, 18 and 34.
    10. **Done 2026-12-16: the Ebola story map's GP82 chapter says what it shows** (the practitioner, 2026-12-16,
       with a photograph of chapter 5): four things, all in `example-2014-west-africa-ebola-genomics` at `03bd1af`
       and pinned here. A new Explore stop says what GP82-A and GP82-V are, before a reader meets them on the map.
       The crossing from Gueckedou into Kailahun and Kenema is a line layer between the districts' own
       area-weighted centres, each line arrowed, so the map shows what the note describes. The ten outbreak
       districts with no genomes are their own switchable layer, outlined and named with their case counts, because
       the shading can only leave them blank and blank is not zero. The three countries are told apart by their
       outlines, solid, thick and red, on all three maps of them.
       **Nothing in Fieldwork had to change for any of it:** `countryOutline` on a study area and `outlineStyle` on
       a Map have carried an area across a border since 0.216, and a Map draws as many line layers as
       `linesInputCount` declares, each named and switched on its own. The outlines are Natural Earth 1:50m, public
       domain, for all three countries rather than geoBoundaries: one source draws the borders they share, so they
       meet, and geoBoundaries has no Guinea ADM0 outside its share-alike set.
       **Two limits a reader should know, neither raised yet as work:** a line layer's colour comes from a
       four-colour palette by layer order and its width is fixed, so only the study area's outline can be asked for
       a colour; and a line is named on hover and in the layer list, never printed along the line, which only
       contours do.
    11. **Done 2026-12-16: p values and estimates written the same way wherever a table prints them** (the
       practitioner, 2026-12-16, with a photograph of the regression panel: *"Note p value here is not uniformly
       presented. One is exponential the other decimal"*, and, asked which forms: *three figures, small ones in powers
       of ten*, and *yes, four significant figures* for the estimates). A table's default rule keeps whatever
       precision a number arrives with, so `3.0e-10` printed as `0.0000000003` beside `0.6495`, and an estimate of
       `1.0738124` beside `1.47`. `DataTable.interval` now also names which column holds the p value, and
       `presentValue` writes a named statistic in its own form: a p value to three significant figures, below 0.001 as
       a mantissa and a power of ten with superscript digits (`7.99 x 10^-11`); an estimate, lower and upper limit to
       four significant figures, with the table's own thousands rule at or above 1,000. Where the practitioner has
       chosen decimal places, their choice still wins. `tests/regression.test.mjs` fails on the old code with "the step
       says which statistic is the p value".
       **One deviation from the option as it was shown:** the preview wrote `8.0 x 10^-11`, two figures, and the
       answer said three, so three it is -- `7.99 x 10^-11`. One line in `pValueSaid` if two is wanted.
    12. **Done 2026-12-16: Cases by period counts by quarter** (the practitioner, 2026-12-16, with a photograph of the
       Ebola story map's GP82 chapter: *"The narrative here mentions quarters but quarter labels do not show up with
       dates. We already have that feature to characterize dates by week, month, quarter."*). The feature was not
       there: `PERIODS` held hour, day, several days, week, week starting Sunday, month, day of the week and month of
       the year, and the narrative's 2014-Q1, 2014-Q3 and 2015-Q2 had no bars to point at -- the chart beneath the text
       was counted by month, so a reader had to add three bars in their head to find any figure quoted. Cases by period
       0.15.0 counts by quarter, keyed and labelled as the narrative writes it, a time axis like month and not a cycle,
       so 2014-Q4 and 2015-Q4 are separate and an empty quarter between two dated ones is kept. A quarter's key is not
       a date, so Chart 0.37.0 does not offer a marked date on a quarterly curve, as it already withheld one from a day
       of the week. **Found on the way:** the dialog's list of periods was written by hand beside the list the run
       accepts, so a period added to the run was simply not offered; the dialog now reads `PERIOD_CHOICES` and a check
       holds the two in the same order. The example's GP82 series, chart title and README now say quarterly, pinned at
       `cd51626`.
    13. **A project of more than 50 workflows is written, then silently refused on every read** (the practitioner,
       2026-12-16, opening the charts example from the catalogue: *"after loading it does not load as a project so when
       I click on notes there is no link to see the draft gallery. This is a regression."*). `MAX_WORKFLOWS` is 50 in
       `src/project.ts`:276 and the charts example has **51**. The import is faultless: it mints the project, writes 51
       workflow keys, records 51 origins, stores every workflow. Then `validateProject` refuses it on the length test at
       :304 and `readProjects` drops anything that throws, without a word. Reproduced from a clean store on 4198 and
       measured in the page: 51 workflows REFUSED, the same project sliced to 50 read.
       **Four consequences, each its own fault.** (i) The cap is a chosen number, 50 since `ca3e4b73`, never measured
       (`limits-are-discovered`). (ii) The failure is silent; the import even reports success. (iii) It cannot be
       deleted -- Delete project is drawn only for projects `readProjects` returns -- so it sits on the device for good.
       (iv) It can be erased by accident: every writer does `stored=readProjects()` and writes `stored` back
       (`src/app.ts`:643, :5541, :6726), so creating or renaming any project silently drops the record while its 51
       workflows survive as unfiled, which is also why the Simple Bar Chart opened at all.
       **To do:** the cap out, the cost of a large project measured and recorded; a project that cannot be read says so
       instead of vanishing, and no write erases a record it could not read; a browser test that imports the charts
       example and asserts it opens in its project with its Gallery tab -- the gap that let 51 past every gate, since
       `tests/charts-example-opens-as-a-gallery.test.mjs` checks the bundle's targets and never opens it; and a pass for
       the record already on a practitioner's device.
       **Done 2026-12-19, in 0.235** (the practitioner again, of the same example: *"it shows up as workflows with No
       project"*). (i) The cap is out. Measured in Node: reading a project record takes 0.005 ms at 51 workflows, 0.03 ms
       at 500 and 0.33 ms at 5,000 (59 KB), so the record is not where a large project's cost lies; its workflows'
       data is, which the storage meter already counts. (ii) The Projects view names a stored project this version
       cannot read, and why. (iv) Every write keeps such a record instead of erasing it. Tests that failed before:
       `validateProject` on 51 and 500 workflows; the charts example opened from its checkout into its own project, 51
       workflows, Gallery tab (Chromium); an unreadable record said and kept when another project is made (Chromium).
       The record already on a device reads again once this build loads, unless a later write erased it; then its
       workflows sit under No project and **Fetch again and open** makes the project anew. **Left:** (iii) a record
       that cannot be read still cannot be deleted from the interface; it is named and kept, which is safe, but
       removing it needs a control of its own.
    14. **Out of memory running a project's workflows from Notes** (the practitioner, 2026-12-16, on the deployed site,
       South London: a browser "Out of Memory" page; then *"the second time the Notes workflow run finished"*). Not
       reproduced after a reload, so it is a cliff reached by accumulation rather than a fixed cost. **Two behaviours,
       read not measured.** `runsByWorkflow` (`src/app.ts`:765) holds a full `WorkflowRun` for every workflow of the
       project, by design, because the write-up redraws figures from runs; the pruning at :795 only drops workflows the
       project no longer lists, and the one measured release is narrow (a raster-bearing run of the open workflow, from
       Nigeria at 100 m, 2026-11-17). And `notesChartSvg`, `notesNetworkSvg`, `notesMapSvg` (:724-728) hold rendered SVG
       keyed by `runId:nodeId:width` with **no eviction anywhere in the file** -- a new run means a new runId, so "Run
       them again" grows them by a full set of figures per press for the life of the page.
       **To do, in this order:** sample the heap across presses with the three maps' sizes printed, because the repair
       differs -- eviction keyed to the live runs if it is the caches, a decided limit on what the write-up holds
       resident if it is the runs. **Claim nothing until that is measured.**
    15. **A shaded catchment loses its own layer, and the shade hides what is under it** (the practitioner, 2026-12-16,
       on the built-in Snow *who lived within a walk* workflow: *"all the isochrones are in one layer -- this does not
       enable individual viewing of each layer against deaths"*, and *"the shades are not translucent so underlying
       isochrone boundary lines could not be seen"*). `src/catchment-map.ts`:432 runs `if(classed)themed.addLayer(layer)`
       first and unconditionally, so every shaded part lands under the one entry at :472 -- while the branch two below
       states the opposite rule in its own comment and carves out `f.minutes!==undefined||f.siteId` precisely so a
       catchment or a time band keeps its entry. The one-layer rule was written 2026-10-26 for South London's 33
       sub-districts shaded by a rate; eight pump catchments are the case it was not meant to catch. And the opacity at
       :399 is `shaded?(at===null?.18:.78):hue?.55:band?BAND_OPACITY:.2` with `BAND_OPACITY=0.3`, so a classed fill is
       the most opaque thing the map draws -- catchments nest, and nested shapes have to be seen through. The
       interactive re-style at :928 repeats the pair.
       **To do:** the classed branch takes the same carve-out, with `place`'s group holding them so one entry still
       switches the set; an opacity chosen against overlapping parts rather than one number for every choropleth; a
       browser test on this workflow failing first -- one checkbox per catchment, a boundary visible beneath a shade.
    16. **Point marks are opaque and borderless, so before and after cannot be told apart** (the practitioner,
       2026-12-16, on the same example's geoprivacy workflow: *"before and after dots don't have translucent shades and
       borders. This decreases perception of the differences"*). `src/catchment-map.ts`:683 sets
       `fillOpacity:largest>0?0.55:1` and `stroke:ramp?'#1d2f3a':ink` -- so translucency is reserved for proportional
       symbols, and without a value ramp the stroke is painted the fill's own colour, which makes the renderer's 1.5 px
       stroke (`src/gl-marks.ts`:88) invisible. A displaced point therefore erases the one beneath it, which is the
       whole content of a geomask comparison. The application already has the better treatment on another path:
       observations at :596 draw `color:'#222', weight:1, fillOpacity:.85`.
       **To do:** a contrasting outline and a fill below 1 for every point mark, the graduated 0.55 becoming one case of
       the rule rather than its exception. **For the practitioner to decide:** the number, since translucency darkens a
       dense cluster into apparent weight -- drawn side by side on this workflow before choosing.
    17. **A line layer cannot be asked for a colour or a width** (the practitioner, 2026-12-16, correcting item 10: *"I
       did not mean to use country outlines. Just thick border lines."*). I built the Ebola borders as the study area's
       `countryOutline` with `outlineStyle`, which rides on the area, cannot be switched as its own layer, and needed a
       Natural Earth file and a NOTICE section. What they asked for is a line layer, and Fieldwork already has the right
       source for it: Line layer's **"The border of two study areas"** (`inputMethod:'border'`, `src/line-input-ui.ts`:225)
       emits the stretches two areas share, named and switchable. What is missing is exactly the ask: colour comes from
       `LINE_COLOURS[i%4]` by layer order (`src/catchment-map.ts`:532, `src/map-lines.ts`:26), the weight is fixed, and
       `line_input`'s params (`src/types.ts`:405) carry neither.
       **To do:** a colour and a width per line layer, honoured by Map; then the Ebola borders drawn as border line
       layers and the `countryOutline`, the `outlineStyle` on all three maps and the ADM0 file taken out. **Note:** the
       border source needs each country as a study area, and geoBoundaries has no Guinea ADM0 outside its share-alike
       set, so the Natural Earth geometry probably stays -- as three study areas, not as one outline. **Settled** (the
       practitioner, 2026-12-16: *"Line layer - color and width"*): both, each asked for per layer. `LINE_COLOURS` stays
       as what a layer is given when it is not asked for anything.
    18. **A matrix of worked examples against widgets, under the widget catalogue** (the practitioner, 2026-12-16:
       *"Can we add a heat map at the bottom? Worked example (shorten name) vs widget?"*). Presentation only: the
       dialog already holds `EXAMPLES` (22, each with its title and `uses`) and `active` (the 65 unretired widgets with
       their group) at `src/catalog-ui.ts`:104, so no new data and no new pin. **It cannot honestly be a heat map:**
       `uses` is a de-duplicated set, so a cell can only say used or not used; what carries real intensity is the
       margins -- how many of the 22 exercise a widget, how many of the 65 an example exercises. **Layout:** widgets as
       rows, 22 examples as columns, since 65 columns cannot carry a label at 14 px (`practitioner-low-vision`), keeping
       the palette grouping the table above uses. **Settled** (the practitioner, 2026-12-16: *"catalog matrix - declared
       as short title"*): a `shortTitle` declared in each of the 22 pins in `widgets/examples.json`, not derived by rule
       from the title; the full title stays as the column's hover text. A pin without one is a gap the example audit
       should name rather than something the code guesses at.
    19. **More charts for Oswego** (the practitioner, 2026-12-16: *"we can probably include a few more charts"*).
       **Doable now, nothing new needed:** the interval per case as a horizontal bar -- workflow 4's ruleset already
       computes `onset_at`, `meal_at` and `incubation_hours`, and horizontal is the default orientation
       (`src/chart-output.ts`:321). Of the 46 ill, **only 22 record both times**; the other 24 are a finding the figure
       states rather than drops. **Doable with one step in between:** a dot matrix of cases against foods, since Chart
       has `heatmap` and `strip` (`src/chart-points.ts`:26) but they read long and a line list is wide
       (`wide-is-how-a-line-list-reads`) -- a `query_tables` SQL unpivot, a widget this example does not use yet.
       **Not possible:** a geographic dot map of cases. The repository's only geometry is `lycoming-church.geojson`; the
       line list has no addresses and no coordinates, and positions are not to be invented.
       **Suggested, in the order they earn their place:** attack rate among those who ate and those who did not, per
       food, as paired bars -- the Oswego table itself, which exists today only as numbers inside two-by-twos for one
       food; the risk ratio per food with its 95% interval as a forest plot, free once a table declares its interval;
       and the 22 bars ordered by length with the median workflow 4 computes drawn across them. **To check first:** that
       the heat map shades a 1/0 column as expected, and how 75 case labels read at 14 px.
    20. **OpenHistoricalMap as a basemap for the historical examples, to explore** (the practitioner, 2026-12-16; then,
       settling it: *"It will not replace the georeferenced images."*). OHM publishes **no raster tiles by design** --
       prerendering a world for every date is not feasible -- so it is a vector style, which `src/basemaps.ts`:15-18
       already rules out of a static figure: a figure carries no renderer. It would join `VECTOR_BASEMAP_CHOICES`:
       interactive map only, with the plates keeping the printed figures. `maplibre-gl` and `@maplibre/maplibre-gl-leaflet`
       are already dependencies and the licence is public domain. Date filtering is client-side on `start_decdate` /
       `end_decdate` -- `@openhistoricalmap/maplibre-gl-dates` does it, though a style filter on two numeric properties
       needs no new dependency -- and **no basemap in Fieldwork takes a date**, so a map would have to say which year its
       ground is drawn for. **First step, before any building:** coverage at each example's extent and date. London 1861
       is mapped; Hagelloch in 1861 is a village in Wuerttemberg and probably is not, and a blank ground for the example
       that most needs period ground is worse than none.
       **Coverage checked 2026-12-20** (the practitioner: *"Yes for coverage"*), through OHM's public Overpass API
       (`overpass-api.openhistoricalmap.org`), counts only, nothing downloaded. A feature counts where its `start_date`
       is on or before the year and it has no `end_date` before it:
       | Example, year | Box | Features then | Roads | Buildings | Period boundaries at the point |
       | --- | --- | --- | --- | --- | --- |
       | Soho, Broad Street, 1854 | 51.509–51.516 N, 0.142–0.130 W | 398 | 277 | 42 | England and Wales; United Kingdom of Great Britain and Ireland |
       | South London water districts, 1854 | 51.44–51.51 N, 0.20–0.02 W | 3,137 | 1,577 | 622 | (48 water features) |
       | Hagelloch, 1861 | 48.53–48.55 N, 8.98–9.01 E | **0** | 0 | 0 | Württemberg (1810–1871); German Confederation (1850–1866) |
       | Around Tübingen, 1861 | 48.40–48.65 N, 8.85–9.20 E | 927 | 303 | 562 | as above |
       | Oswego and Lycoming, NY, 1940 | 43.45–43.55 N, 76.55–76.35 W | **7** | 0 | 0 | New York; Oswego County; Town of Scriba |
       | Central Los Angeles, 1976 | 34.00–34.10 N, 118.30–118.20 W | 535 | 216 | 0 | California; Los Angeles County |
       **What it says:** a period ground for London in 1854 exists, streets and some buildings, so Snow's two examples
       could be drawn on it. For Hagelloch and for Oswego there is no ground: their period boundaries exist, nothing
       else, so the georeferenced plate stays Hagelloch's only period ground. Los Angeles has 1976 streets and no
       buildings. Both the style (`openhistoricalmap.org/map-styles/main/main.json`) and the vector tiles
       (`vtiles.openhistoricalmap.org`) answer with `access-control-allow-origin: *`, so a browser can use them (the
       question CHMv2 failed on). **Not established:** how accurate the London streets are against Snow's map; whether
       the style draws one date without the date filter; the terms of use of OHM's tile service, as distinct from its
       data's CC0. Its boundaries are community data and carry oddities: an "United States Empire" at level 1 for 1940
       and 1976. **Next, if wanted:** London alone, as a vector ground on the interactive map, the plates keeping the
       printed figures.
       **Planned for 0.238 on 2026-12-27** (*"Yes for 0.238 Open Historical Maps"*): 0.238 item 10.
    21. **N3 drawn as a semantic graph, tested 2026-12-16 and doable** (the practitioner: *"can we explore the rendering
       of N3 as a semantic graph? Can you test whether this is doable?"*). Tested end to end on a real receipt --
       `seriesReceipt` of an actual `caseSeries`, parsed with the `n3` package already in the dependencies, triples
       turned into nodes and links, drawn by the application's **own** Network figure, no new renderer:
       | points | N3 | triples | nodes | links | parse | figure |
       | --- | --- | --- | --- | --- | --- | --- |
       | 40 | 9.3 KB | 175 | 137 | 175 | 2 ms | 8 ms |
       | 400 | 88 KB | 1,615 | 1,217 | 1,615 | 5 ms | 1 ms |
       | 2,000 | 438 KB | 8,015 | 6,017 | 8,015 | 9 ms | 4 ms |
       Nothing undrawn at any size. `arc` and `matrix` work because they place no node and need only an id; `node-link`
       would want x and y. **Two gaps the test exposed:** the links table carries source, target and a weight but **no
       label**, so predicates are lost -- a graph without `fw:seriesBin` on the edge is a shape, not a reading -- and the
       figure reports `directed:false` while triples are directed, because direction is declared on the link table.
       Both are in the Network widget, not a new one. **And one case series over 2,000 days already reaches 6,000
       nodes**, so a whole project's receipts need a filter by predicate or a per-step view, never one graph of
       everything.
    22. **Shafer, Rhee and Bennett 2008 in the HIV DR example** (the practitioner, 2026-12-16: *"We should include this
       paper in the HIV DR story map workflows"*). *Consensus drug resistance mutations for epidemiological surveillance:
       basic principles and potential controversies*, Antiviral Therapy 13 Suppl 2:59-68. The list it explains is already
       in Fieldwork -- `WHO_2009_SDRM_TOKENS`, `src/genomic-references.ts`:188, cited to Bennett et al. PLoS ONE 2009 --
       and workflow 6 calls SDRMs with it, while nothing says where the list came from or why those mutations: 80 at 39
       positions in RT and protease, chosen for surveillance, deliberately parsimonious, contested at the edges on
       sensitivity against specificity and validity across subtypes. **Open copies exist** (`open-evidence-only`):
       PMC4388302 as an author manuscript, and a PDF at hivdb.stanford.edu; the Antiviral Therapy supplement itself is
       not open. **To do:** cite it in `provenance.json` beside the two PMC sources with their licences, add it to the
       README's table, and a note on the workflow saying a count of SDRMs is a count against a list somebody chose --
       prose, so drafted and the practitioner's to reword (`humans-write-the-notes`). **Care:** an author manuscript is
       free to read and not necessarily licensed for redistribution, so link it, never copy its text or mutation table
       into the repository, and ask before downloading the PDF. **Settled 2026-12-16** (the practitioner: *"Paper with
       workflow 2"*): the note sits with workflow 2, where the mutation profiles are first counted -- a reader meets
       what the list is before meeting a count made against it, rather than after. Workflow 6, which calls the SDRMs,
       cites the paper without repeating the note.
    23. **A pooled table's `weight (%)` still prints every digit** (found 2026-12-16 while answering item 11, in the
       practitioner's photograph of the Oswego-style pooled panel: `34.51910697856`). `poolTable` declares its interval
       as proportion, lower and upper (`src/pool-estimates.ts`:146), so those three now read to four significant
       figures, and the weight is named by nothing and keeps the default precision rule. **To do:** decide what a weight
       is -- a statistic to be written like the rest, or a number whose precision carries meaning -- and declare it if
       it is the first. Small, and queued behind the dependencies at the practitioner's instruction.
    9. **Gemini's genomic epidemiology Phase C spikes, to be checked and pinned into this batch** (the
       practitioner, 2026-12-16: *"let's also include the genomic epi Phase C spikes by Gemini in this batch"*).
       **Where they are: TWO worktrees, neither pushed** (corrected 2026-12-16 after Gemini named the second and I
       verified both on disk; the entry below first recorded only the Fieldwork one). Nothing is on GitHub -- no branch
       and no pull request in `fieldwork-app` or `digital-twin-ph`.
       **(a) Fieldwork**, `../fieldwork-spike-genomic-c2`, on `spike/genomic-epi-c2-worker`.
       Five commits, 5,434 insertions across 19 files, each spike with its own tests, based on `5aeececc` (in main)
       and 15 commits behind main:
       | Commit | Date | What it spikes |
       | --- | --- | --- |
       | `6301bc25` | 2026-12-15 | C2: genomic WASM alignment and TN93 distances offloaded to Web Workers |
       | `c66d5ec0` | 2026-12-16 | C1: Stanford HIVdb ASI XML and WHO TB ruleset compiler; promoter and minus-strand mutation calling |
       | `1180130c` | 2026-12-16 | C3: annotated SVG phylogram strips, themes, linked genomic views |
       | `79c046a3` | 2026-12-16 | C4: lineage share over time, upstream-inferred phylogeographic transitions |
       | `e31436b5` | 2026-12-16 | C5: lab checks 75-78 exporter, M. tuberculosis stress test, experiment 215 domain pack |
       New files: `src/genomic-surveillance.ts` (1,120 lines), `src/resistance-ruleset-compiler.ts` (657),
       `src/genomics-executor.ts` (413), `src/genomic-linked-views.ts` (319), `src/genomics-worker.ts` (164),
       `src/genomic-domain-pack.ts` (151), and six test files. `src/phylo-tree.ts`, `src/genetic-distance.ts`,
       `src/pairwise-align-and-call.ts`, `src/run-genomics.ts` and `scripts/export-genomic-lab-fixtures.mjs` are
       changed, and `docs/experiments/259-genomic-epidemiology-phase-b.md` is extended. Phase C is Gemini's to write
       (`genomic-phase-b-is-geminis`): mine to check and pin. **To do:** rebase onto this batch, run the five spikes'
       tests, and gate on its own because of its size. Item 0's exporter wiring is no longer part of it: Phase B's three
       fixtures are builders in `export-validation-fixture.mjs` as of this batch, and C5's fourth,
       `genomic-surveillance-001` for check 78, wants a builder of the same kind when Phase C lands -- not a script of
       its own. **Note, found while wiring item 0:** C5's exporter and the lab's fixtures name
       `kernel/src/sequence_align.rs` and `kernel/src/genetic_distance.rs`, which is right; the copy that merged with
       Phase B named `kernel/src/lib.rs`, so the digest would not have moved when the aligner did.
       **(b) Validation Lab**, `../validation-lab-genomic-epi`, on `checks-75-78-genomic-epi` at `a847136`: one commit,
       17 files, 10,913 insertions -- checks 75 (call mutations, against Python and Steegen), 76 (genetic distance,
       against Python/networkx and ape), 77 (phylo tree, against networkx and scipy) and 78 (genomic surveillance,
       against scipy and networkx), each with its fixture, its result and its notebook, and an R script for 76. Its base
       `bd6d662` was the merge of lab PR #9; lab main is now `1c0cf82` (PR #10, checks 70-74 after review), so it is
       **three commits behind** and rebases too. The lab takes pull requests only (`lab-changes-through-prs`), so this
       lands as its own PR with Gemini reviewing, never as a push. All four results say `agrees: true`, which is a match
       between two implementations and nothing more (`agrees-is-not-correct`): the review asks what each does not
       establish and probes the edges. Three are against release 0.1.0 and 78 against 0.26.0, to be held against what
       those widgets were at that point. **Two reviews and two gates, not one.**
    0d. **`usage:widgets` cannot answer which examples use a widget** (found while planning item 3, 2026-12-16; a
       cleanup item for this batch). *Done 2026-12-23, recorded under 0.236's cleanup; checked 2026-12-25 ([the sweep](docs/audits/todo-sweep-2026-12-25.md)).* `scripts/widget-coverage.mjs` hand-lists the built-in workflows it loads -- line 41
       adds `johnSnowExample('snow-voronoi')` and `'snow-isochrone'` and nothing else -- so `hagellochPeopleExample()`
       and `snowDeathsExample()` are never loaded, and `descriptive_statistics` is reported under "never instantiated
       by any example (29)" while two built-in workflows instantiate it. The list is the evidence D10 rests on, so at
       least one of its 29 entries is false and the others are unverified. Four more sources fail to load at all
       (`raster-example.js`, `old-naledi.js`, `heat (demo 01)`, `spatial coverage`), which the report says itself,
       making every count a floor. **To do:** the built-ins enumerated rather than listed by hand, the four broken
       sources fixed or struck with a reason, and the 29 re-read afterwards.
    0c. **A dependency bump moves a result and no digest moves with it** (found while planning this batch, 2026-12-16;
       the practitioner: *"Record it, re-run by hand"*). `computingFiles` in `scripts/computation-digest.mjs` keeps only
       paths matching `^(src|kernel)/`, so a parity entry's computation digest covers this repository's own files and
       nothing else. `proj4` 2.19.10 to 2.23.0 and `@turf/area` 7.3.5 to 7.5.1 can therefore change what checks 01, 05,
       06, 19 and 24 compare against while every digest in `widgets/parity.json` stays as it was, and
       `validate:parity` reports nothing. The script's own note already says the named files are not established to be
       the whole computation; it does not mention dependencies, and should. **This batch:** the five re-runs are asked
       for by hand, in the lab pull request at step 4, and this gap is written into the parity record. **Not yet
       mechanised:** digesting the resolved versions an implementation depends on would flag every entry on every
       lockfile change, which is a worse signal than none, so nothing is built until the gap has cost something a
       second time.
    0b. **The seven Dependabot pull requests, reviewed and landed as one batch** (the practitioner, 2026-12-16: *"For the
       next batch please review the dependabots PRs."*). All seven were opened on 2026-12-14 against
       `fieldwork-app/fieldwork`; none is in the lab. One branch taking all seven, one gate, one merge, as every other
       batch (`batch-changes-per-gate`), because seven gates for seven bumps is most of a day.
       | PR | Bump | What it touches, and what has to be run |
       | --- | --- | --- |
       | [#57](https://github.com/fieldwork-app/fieldwork/pull/57) | `@xyflow/react` 12.12.0 → **13.1.0** | A MAJOR bump of the canvas the whole workflow view rests on. Read its breaking changes before anything else; the full browser gate, and the pushpin suites especially, whose setup already waits on a React Flow selection (the gate canary above). Land it alone if it moves anything. |
       | [#56](https://github.com/fieldwork-app/fieldwork/pull/56) | `proj4` 2.19.10 → 2.23.0 | Projection arithmetic. Lab checks 01, 06, 19 and 24 compare it with pyproj: re-run them, because a changed datum or grid moves the numbers without any code of ours changing. |
       | [#58](https://github.com/fieldwork-app/fieldwork/pull/58) | `@turf/area` 7.3.5 → 7.5.1 | Area. Lab check 05 already reports a spherical-model gap against pyproj; re-run it and see whether the gap moved. |
       | [#54](https://github.com/fieldwork-app/fieldwork/pull/54) | the vega group, `vega` 6.4.0 → 6.4.2 and `vega-embed` | Charts. 6.4.1 shipped without its `build/` folder and 6.4.2 fixes that, so read what 6.4.1 actually changed. The charts example is the exercise. |
       | [#55](https://github.com/fieldwork-app/fieldwork/pull/55) | `hyparquet-compressors` 1.1.2 → 1.1.5 | Reading Parquet. Check the census and boundary files still open. |
       | [#53](https://github.com/fieldwork-app/fieldwork/pull/53) | `actions/checkout` 6 → **7** | Every workflow. A major, so verify and deploy both need a run, not just a green PR. |
       | [#52](https://github.com/fieldwork-app/fieldwork/pull/52) | `actions/upload-pages-artifact` 4 → **5** | Deploy only, and deploy is the one that publishes. |
       **Not a rubber stamp.** Three are majors and three touch the arithmetic the lab checks, so the question for each
       is what it would change in a result, not whether the suite is green. Any parity entry whose computing files move
       gets its lab check re-run, as 70 to 74 just did.
    0a. **`widgets/parity.json` is pinned behind lab PR #10** (opened 2026-12-16,
       <https://github.com/fieldwork-app/validation-lab/pull/10>). The review's repairs changed the computing files of
       five checks, and `validate:parity` names all five: 70-diagnostic-accuracy, 71-sample-size,
       72-descriptive-hagelloch, 73-descriptive-snow, 74-web-mercator. That PR re-exports their fixtures and re-reads
       each rule; all five agree there. Once it merges, advance `lab.commit` to the merge and refresh those five
       entries' versions and computation digests, then build. A sixth entry, 69-road-times-osmnx, is flagged for
       `src/street-routes.ts` and `src/street-engine.ts`, which this batch did not touch: its recorded digest predates
       main, so it wants its own re-run and is not part of PR #10.
    0. **The genomic fixture exporter is not in the gate** -- **done 2026-12-16**, Phase B having merged (PR #60 review,
       2026-12-16; the practitioner: *"Let's wrap up Phase B items as well in this batch"*). `scripts/export-genomic-lab-fixtures.mjs`
       was a script nothing called, so a change to the aligner could not be caught by `validate:fixtures`, which is a dry
       run over `export-validation-fixture.mjs`'s builders alone. Its three fixtures are now builders there --
       `call-mutations-001`, `genetic-distance-001` and `phylo-tree-001`, 67 of 70 building where the data is here -- and
       the script is removed. Each reproduces the lab's `input` and `output` exactly; what moves is the computation
       digest, because the lab's copies were exported from the Phase C spike. Three things the wiring found:
       (1) the implementation named `kernel/src/lib.rs` where the alignment and the distances live in
       `kernel/src/sequence_align.rs` and `kernel/src/genetic_distance.rs`, so the digest covered a file that does not
       change when they do; (2) the `genetic_distance` fixture exercised TN93 and SNP but not p-distance, which the
       widget computes and `check-coverage.json` declares -- the case Phase C's C5 added is now in the builder;
       (3) the two builders that need the HIV-1 pol sequences say so by name when they are absent, rather than matching
       the "not checked out beside this repository" message, which would have skipped every builder after them.
       **The lab pull request is merged** (2026-12-16): [validation-lab #11](https://github.com/fieldwork-app/validation-lab/pull/11),
       `checks-75-77-genomic-epi`, the three checks and their notebooks with fixtures re-exported from main. All three
       agree. Check 78, genomic surveillance, is not in it: it recomputes Phase C code that is not on main, so it goes
       with Phase C. Gemini reviewed it and found one blocking defect and four smaller ones, all fixed in `e9019ee`
       before the merge: notebooks 75 to 77 had no `pyodide_js.loadPackage` cell and no `sys.path`, so the browser
       kernel would have raised `ModuleNotFoundError` for numpy, networkx and scipy and failed
       `check:notebooks-browser`, which blocks publishing -- the three were then run in that kernel to see them pass
       (11.6 s, 9.2 s, 12.2 s). Two checks took the fixture's word where they could work the answer out, and now do:
       check 76 derives the 43 WHO 2009 SDRM codons from Bennett et al. 2009 in the lab and compares all 129 masked
       positions one for one, where it had only counted them (moving `L23I` to `L22I` reports the three positions each
       side); check 77 parses `cladogramNewick` and `unrootedNewick` with its own parser -- 4 tips, 7 nodes, 6 branches
       with no length, and 3 children at the root -- where it had read `hasBranchLengths` and `rooted` off the summary
       the widget wrote. **Pinned here:** `lab.commit` advanced to `eefeafba5d2a`, entries 75 to 77 added to
       `parity.json` (77 entries verified, parity for 53 of 91 widgets), and `awaiting` taken off `call_mutations`,
       `genetic_distance` and `tree_input`, which now record their checks: 44 of 52 computing widgets checked, 8
       awaiting. The three computation digests were recomputed against this tree before pinning and all three match
       what the fixtures recorded, so the entries cover every later release until those files change.
       **A finding worth its own line, from running them** (`agrees-is-not-correct`): all three agree, but not against
       what the coverage file claimed. Check 75's second implementation is numpy written in the lab, not Biopython,
       which is neither installed there nor in its requirements; checks 76 and 77 look for R's `ape` and did not find
       it on the runner, so `ape::dist.dna` and `ape::read.tree` are recorded as not available. The three `reason`
       entries now say what ran. **Open:** whether to install Biopython and R's `ape` so the comparisons are against
       other authors' code, which is the lab's own standard for independence, or to leave the three as a lab
       reimplementation and say so. Asked 2026-12-16.
    1. **Raster input picks its scale from the extent it is asked for** (the practitioner, 2026-12-15: *"We should be
       able to adjust the CHMv2 scale according to boundary level"*). Measured the same day: CHMv2 over Upper Uele and
       Ituri at its own 1.19 m cell is 223 billion cells and about 15 GB, 1,343 times the 166.4 million a window keeps,
       so an ADM1 area cannot be read at full resolution at all. A file's own overviews answer it: the raster engine's
       `readBand(band, window, overview)` already reads a window at an overview level, and `readResampled` reads a
       chosen area at a chosen size, so both provinces at the level near 76 m come to 54 million cells. **To build:**
       the level chosen from the window's cells against what a tab holds, the level and its cell size stated in the
       dialog and kept in the step and the receipt, and a lab check that the cells are the overview's and not a
       resampling of our own. Not a cap: it reads what the area asks for, at the coarsest level that still covers it.
    2. **The Ebola example's two provinces** (the practitioner, 2026-12-15: *"Let's use ADM1 boundaries where the mine
       is and where there are bat sightings"*): Upper Uele holds the Kibali mine and the most bat records in DR Congo
       (236 of 1,787, 70 species), Ituri is fourth (140, 49) and is where the 2018-2020 outbreak was. **Settled** by
       the practitioner on 2026-12-15: *"Yes to Upper Uele and Ituri"* — the example's study area is those two ADM1
       units, from geoBoundaries, and the example holds the two outlines itself rather than reaching for them. Its
       canopy height waits on item 1 above: at CHMv2's own cell the pair cannot be read at all, so the clip is cut
       once the level is chosen from the extent. The database's licence is CC BY 4.0, read from the record on
       2026-11-23 and written down in [docs/research/bats.md](docs/research/bats.md). The 73 records falling outside
       every DR Congo province, 44 of them within 5 km of an outline and the rest errors (one latitude sign flipped,
       five placed two degrees north of Aba), are the example's data-quality lesson.
  - **The Western Cape drug-resistant TB example is pinned** (the practitioner, 2026-12-16: *"There's also a TB worked
    example for genomic epi by Gemini. It has a local repo on this machine."*). `example-2018-western-cape-dr-tb`, built
    by Gemini and pushed to its remote at `8a58980`, was not in the catalogue, so Fieldwork did not offer it. Checked
    before pinning (`genomic-phase-b-is-geminis`: theirs to write, mine to check and pin): all 19 of its node types are
    in the registry and none is retired; it rebuilds against this tree with 5 of 5 workflows executing cleanly, a
    verified round trip, and a bundle identical to the committed one but for its `exportedAt` stamp; its Stage 2 figures
    reproduce (17 links at 5 SNPs, 39 at 12, 20 clustered isolates); and it holds its own ZAF ADM3 units
    (`examples-keep-their-boundaries`). Pinned as the 21st example, 19 files, `validate:examples` verifying 234 digests.
    **Not done:** no from-scratch rebuild test, which it now joins seven other examples in lacking -- the Ebola and
    HIV-DR genomic examples among them -- recorded in R5 of the worked-example audit.
  - **The from-scratch gaps are named, and the first of them closed** (the practitioner, 2026-12-16: *"So let's make
    sure we address the from scratch build gaps"*). R5 of the worked-example audit named eight pinned examples with no
    from-scratch rebuild. Looking at each, the eight are not one gap but three, and the audit now says which from each
    example's own manual rather than leaving it to prose:
    - **Three have a manual that names no setting.** `example-2014-west-africa-ebola-genomics` (109 steps),
      `example-2025-africa-hiv-drug-resistance` (138) and `example-2018-western-cape-dr-tb` (139) are `add`, `as`,
      `connect`, `note`, `run` and `see` only -- not one `dialog`, `label`, `value`, `choose`, `fill`, `click` or
      `tick` among the 386 steps, where Sierra Leone's manual carries 269 `label` steps for 28 adds. A rebuild test
      written against the Ebola one stopped at step 6, its first connection: three steps are added and joined with
      nothing configured, so a `table_input` holding no table is not offered on `#connect-records`. That is not a
      missing test. It is a published manual a reader cannot follow, and it misleads at the first connection they
      reach. **Not done, and a decision:** writing the settings into three manuals of this size is a piece of work on
      three example repositories Gemini wrote (`genomic-phase-b-is-geminis`).
    - **Two cannot be rebuilt deterministically.** `example-2026-drc-ebola` and
      `example-2026-open-access-epi-journals` hold a `find_literature_for_terms` whose settings include a stored live
      search of OpenAlex, Europe PMC and PMC, and an `appraise_works` carrying a reviewer's decision on every work with
      its timestamp. A manual cannot reproduce either. Both are also marked in preparation.
    - **Two are large but writable.** `example-2026-drc-street-networks` (9 workflows, 94 nodes, 373 settings) and
      `example-charts` (51 workflows, 253 nodes, 1,259 settings) need a manual written; charts also reuses other
      examples' workflows (`charts-example-counts-as-use`).
    - **Done: `example-1976-los-angeles-endometrial` is rebuilt** (`1df60403`), the smallest of the eight at one
      workflow and four steps. Its manual is written and pushed (`70dcc1b`), the catalogue re-pinned to it, and
      `tests/endometrial-from-scratch.browser.mjs` performs it in **6.2 s** -- against 6 to 8 minutes for the gate's
      existing rebuilds, because this example fetches nothing. The test is the first to compare the rebuild with what
      the example pins: every setting of all four nodes, field for field, excluding only what the file read leaves
      behind (the rows, the digests they are stored under, the dictionary's proposed descriptions). Seen to fail first
      by moving the interval level to 90%. Two findings from writing it: with 13 columns the key and value lists each
      move into a dialog of their own (`columnTools`, `MANY_COLUMNS`), so a manual must take the
      `#table-keys-choose` route and not the inline ticks; and the value columns must be chosen after the keys,
      because `syncValueBoxes` re-derives every value tick from the keys.
    - **A defect this exposed in the audit itself:** R5 counted a `*-from-scratch.browser.mjs` file, so a rebuild test
      that exists and fails counted as a rebuild. The three genomic tests written here were removed rather than left
      red, and R5 fell back from 17 of 21 to the true 14.

  - **Dependencies, one group a batch** (the practitioner, 2026-12-16: *"Lets partition the dependency updates across
    batches. So after React we can do the next in the next batch 0.234"*). The seven Dependabot pull requests were taken
    as one batch and have all landed (item 0b, `fb4d9983` and `1289a07c`), but nineteen packages are still behind, and
    several of them are not small: `maplibre-gl` eight minors, `terrio-js` 0.11.0 to 0.14.2, `sql.js` 1.14.1 to 1.17.0,
    `rdf-validate-shacl` 0.6.5 to 0.7.0. Taking them together would mean one gate whose red could be any of nineteen
    things, so from here each batch takes **one group that shares an exercise**, with the lab re-runs that group needs in
    the same batch rather than a batch later. The grouping below is mine and the practitioner's to change; the order puts
    the arithmetic and the drawing first, because those are what a wrong result hides in.
    | Batch | Group | The exercise, and the re-runs |
    | --- | --- | --- |
    | 0.233 | `@xyflow/react` 13, and the six that landed with it | Done. |
    | **0.234** | `maplibre-gl` 6.14.0 → 6.22.0, `@turf/boolean-point-in-polygon` 7.3.5 → 7.5.1 | Every map the examples draw, the full browser gate. The two `@turf` packages are one monorepo and are now on different versions, 7.5.1 and 7.3.5, because only `@turf/area` was bumped; they should not drift. Lab checks that use point-in-polygon re-run, and 69, carried from 0.233 with checks 01, 06, 19, 24 for proj4 and 05 for turf. |
    | 0.235 | the file readers: `hyparquet` 1.31.3 → 1.35.1, `sql.js`, `h5wasm` 0.10.3 → 0.11.1, `@zip.js/zip.js` 2.23.0 → 2.27.0, `terrio-js` 0.11.0 → 0.14.2 | The census tables, the boundary files, the raster examples. `terrio-js` reads the rasters item 1 is about, so it goes after item 1 lands, not before. |
    | 0.236 | the semantic and drawing group: `n3`, `rdf-validate-shacl` 0.6.5 → 0.7.0, `cytoscape`, `temml`, `vega` 6.4.3 (held: it fails the gallery's readability test, 0.236 item 3) | Evidence, the receipts, the ontology validators, the charts example. `rdf-validate-shacl` is a minor on a 0.x, so breaking by convention. |
    | 0.237 | the tooling and the types: `@playwright/test` 1.64.0 → 1.66.0, `@axe-core/playwright`, `@types/*`, `fflate` | The gate itself is the exercise. Lowest risk, so it waits rather than crowding a batch that has results to check. |
    **Each group is still not a rubber stamp** (item 0b): the question for each is what it would change in a result.

## Queued for the batch after 0.210 (the practitioner, 2026-12-01)

Recorded as said, not yet ordered among themselves; each to be written as an experiment before it is built.

1. **Parameters from literature for the agent-based model** (*"I want to test out parameter harvesting for ABM"*):
   measles at Hagelloch, each parameter recorded by a person from an included work (*"A person, by hand"*), then the
   declared measles model of [220](docs/experiments/220-a-disease-model-configured-from-its-evidence.md) configured from
   those records. The record's fields as proposed in [232](docs/experiments/232-terms-looked-up-and-appraised.md)'s
   "Concepts, NLP and parameters from literature". [Experiment 236](docs/experiments/236-parameters-recorded-from-literature.md),
   written 2026-12-08, asked; the Bundibugyo projections' supplement (220, 2026-12-08) is a parameter source once found.
4. **Microplanning for Nigeria's immunization example** (*"microplanning for nigeria immunization"*): Travel time over
   ground is built (0.170.0 to 0.187.0); left are a state's every cell timed to the nearest facility and team routes as
   line layers (below, under the line-layer and travel-time threads).
5. **Works with no ISSN, typed as their sources type them** (the practitioner, on the open-access example's 2,593
   works in one blank row of "Works in each journal": *"If no ISSN we have to put them in a different table or we use
   the same table but have two types of entries - journals and non-journals. The non-journals should have their own
   classification too - e.g., pre-print server, data set server (not sure if Zenodo only hosts data), or some other
   scheme that works for non-journals."*). Read 2026-12-01 from the saved search: 2,095 name a venue (415 venues:
   Research Square 270, medRxiv 142 and 19 under a second spelling, WMU ScholarWorks 138, Zenodo 107, bioRxiv 75,
   eBooks, theses); 498 name none, 243 of them Europe PMC preprints (DOI prefixes 10.1101, 10.21203). OpenAlex states
   two types, checked on six works: the venue's (`journal`, `repository`, `ebook platform`, …) and the work's
   (`article`, `preprint`, `dataset`, `dissertation`, `book-chapter`, …). The venue's type alone lumps Research Square,
   Zenodo and theses.fr together as `repository`; the work's type separates them, and Zenodo's work there was an
   `article`, so Zenodo is not data alone. Proposed: the literature table gains `venue_type` and `work_type` as the
   sources state them (Europe PMC's preprint records too), blank where none does, never guessed from a DOI prefix; and
   a journal article whose source placed it in a repository (38 at "PubMed Central"; the PeerJ work had 4 locations)
   takes the journal from OpenAlex's other locations where one has an ISSN. The example's search re-run to carry the
   new fields. **One table** (the practitioner, 2026-12-01: *"One table"*), the types its first keys, so the journals
   and the rest add up to the search.
   **Code done 2026-12-05** (0.217): Find literature 0.5.0 carries `venue_type`, `work_type` and `typed_by`, and takes
   a repository-placed article's journal from another OpenAlex location (`issn_from` "another location"); Table of
   appraised works 0.3.0's **Works by venue and year** keys on the two types first. Left: re-running the example's
   search so its saved works carry the types (a search saved before 0.217 has them blank). **Re-run 2026-12-06 (UTC)**,
   pinned at 7cc6a8d: 25,749 works. Found: PubMed Central's 2,610 works found by it alone carry no type (its summaries
   are not read for one), and Europe PMC's publication types are lists as written, so the venue table has 178 pairs of
   types and the two sources' words for one kind of work are different rows.
7. Also queued today, below: the Sierra Leone heat map; the audit of exercised and unexercised widget features; fewer
   satellite files read per period; the FETP informatics training's candidates
   ([the reading](docs/research/fetp-informatics-training-2026-12-01.md)).
8. **An ecological niche model for urban dengue, for the Brazil dengue example** (the practitioner, 2026-12-02:
   *"Something to consider for the Brazil dengue in terms of ecological niche model for dengue, ideas from ChatGPT"*).
   Recorded as a consideration, not a plan. ChatGPT's notes separate three models (where the vector can live, where
   transmission can happen, where people are infected) and suggest starting from a presence-and-background suitability
   model (MaxEnt) before mechanistic and agent-based ones; a temperature curve for transmission (Mordecai and others,
   2017, peak near 29 °C for *Aedes aegypti*); open layers (Sentinel-2, Landsat ground temperature, OpenStreetMap,
   WorldPop, ERA5-Land, CHIRPS, GBIF occurrences); urban studies in Medellín, Guangzhou and Rio de Janeiro; two
   repositories, an agent-based dengue model and a Fortaleza mobility model. **None of it checked yet:** several
   citations came without links, the repositories' code and licences are unaudited by ChatGPT's own account, and each
   source must be found open before it is cited. What Fieldwork already holds: the example's dengue by municipality and
   week, ground temperature beside elevation (experiment 235), WorldPop, the satellite catalog, the agent-based model
   (experiment 220), and spatial autocorrelation queued over Rio (item 2). The gap a niche model needs first is presence
   records of the vector (ovitraps or GBIF), which the example does not hold. **Experiment 238, in 0.213**, written
   before anything is built. Its first steps: the cited sources found, each read from an open copy or its gap stated;
   open *Aedes* presence records for Rio de Janeiro looked for (downloads asked for first); the widgets that already
   read ground temperature and rasters inventoried by input and output, the temperature curve weighed as an extension of
   the closest one; and what a suitability surface must not be read as (cases, or risk) stated before any result.

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): Experiment 238 was written 2026-12-09, not in 0.213, and set aside for later on 2026-12-10.*

## Next, in order (2026-11-20; each item's status checked against the releases 2026-11-26)

1b. Experiment [226](docs/experiments/226-table-operations-as-challenges.md), table operations as challenges: `example-table-operations`, one challenge per workflow, Walk me through or Solve it, scored at each run.
3. **Spike run 2026-11-22** ([225](docs/experiments/225-webgpu-as-an-accelerator.md), tried): WebGPU on every browser tried, the gate's Chromium by one flag (a software adapter); a kernel density surface on the Mac's GPU about 40 times faster than the Rust kernel at 1,000,000 points, agreeing to 3 in a million at 100,000 and missing the 1 × 10⁻⁵ line by 1.5% at 1,000,000 (Metal reorders the compensated sum away). **Next, when a widget needs it:** summation the compiler cannot reorder, or the line decided; a receipt that says which path ran; Windows and a field laptop.
4. **Compared 2026-11-21:** the agent-based model beside Hagelloch's recorded curve (experiment 199, option 4): size and the bulk's timing agree; the recorded peak is twice as sharp (68 rashes on 5 to 7 December 1861). **Periods read from the record 2026-11-21** (`measles-hagelloch-from-the-record`: latent 6 to 11 days, prodrome 2 to 6): the timing agrees, half by day 30 against 29, the record inside the band on 72 of 83 days; the peak is still half the record's (13 against 26). **Fitted 2026-11-21** (`measles-hagelloch-fitted`, `scripts/abm-hagelloch-fit.mjs`): deviance 203 to 154, the record inside the band on 76 of 83 days, the peak 17 against 26; no setting of the three makes it, with these periods or narrower. The peak is class 1's burst (25 of 30 in four days). **A probability for each class tried 2026-11-21** (`measles-prodrome-rash-household-classes-village`, `--by-class`): no better (deviance 152, peak 16), and even class 1 at 0.6 a day leaves the peak at 14 to 17. **Infectiousness across the illness tried 2026-11-21** (kernel weights per state; `measles-hagelloch-fitted-split`): the best fit yet (deviance 143), the early prodrome 0.15 of its last days and the rash 0, as Pfeilsticker says the prodrome transmits; the peak still 16. **The record's dates checked 2026-11-21:** no weekday heaping, but the rashes are far more bunched than independent prodrome lengths allow (68 in three days; never above 58 in 10,000 shuffles): later prodromes are shorter. Either the dates were made so, or the rule of 1863 (infection to rash a constant 14 days) holds. **Both tried 2026-11-21:** the time to the rash fixed (12 to 13 days) makes the sharpest peak yet (three days' 95th 58 against 68) but fits worse (157); one gathering explains nothing (152). **The two joined 2026-11-22** (`measles-hagelloch-fitted-rash-fixed-split`, `--join`): deviance 126, the best yet; the peak day 23 (17 to 30) against 26 and the busiest three days' 95th 77 against 68, the record inside both for the first time. **Left:** the tail (the runs end by day 42, the record on 82); which reading of the dates holds ([item 29](#29-an-agent-based-model-in-the-browser-checked-against-starsim)).
7. Census tables, experiment 224: 8 of 15 countries in by 0.155.0 (Brazil, Botswana, DR Congo, Kenya, Malawi, Nigeria, Rwanda, Sierra Leone). **Left:** the USA (an API key, or a file from www2.census.gov, the practitioner's decision); Zambia, Tanzania, Ghana; then the Philippines, Korea, Uganda; the five new countries paired with geoBoundaries' names; the licences of Brazil (none found), Malawi and Kenya (HDX's label against the office's "All Rights Reserved") ([224](docs/experiments/224-census-counts-as-a-table-source.md)).
8. **Done in 0.155.0:** DHIS2 as a fifth tab of Tabular data, a token from Credentials, tried against the Docker server (DHIS2 2.41.11, Sierra Leone's demonstration database). **Left:** synthetic vaccine-preventable-disease data on the test server ([DHIS2 as a table source](#dhis2-as-a-table-source-with-a-test-server-in-docker-asked-2026-11-19-widened-2026-11-20)).

### Threads from 2026-12-03

From reading Groendyke, Welch and Hunter (2012) in full; findings in
[the 1861 research note](docs/research/measles-response-wurttemberg-1861-2026-11-18.md#groendyke-welch-and-hunter-2012-read-in-full-2026-12-03).

- **Done 2026-12-15: Hagelloch's infector is said to be a reconstruction.** The practitioner chose the example's notes
  over the chart's sentence (*"Putative source"*, and *"You can draft prose based on the paper"*): a Methods note,
  *The infector column is a putative source*, says the column is Oesterle's 1992 reanalysis and not an observation,
  that every chain drawn and every count of secondary cases taken from it is that reconstruction, and that the paper
  credits one child the record names as nobody's infector with 4 to 34 secondary cases. **Left:** the general form, a
  tree chart's sentence carrying the parent column's own description wherever the data dictionary gives one, which
  needs the dictionary reaching `chartSentence`.
- **Done 2026-12-15: the paper's estimate sits beside the record's latent period.** `measles-hagelloch-from-the-record`,
  `-fitted` and `-fitted-split` already said the infector column is a putative source; each now adds that Groendyke,
  Welch and Hunter estimate 9 to 12 days from the onset dates and a sampled contact network, without Oesterle's tree,
  and that their range overlaps the top of the 6 to 11 read here. `directness: direct` is kept: it grades the value
  against the model's setting, Hagelloch 1861, which is where it comes from.
- **Same-sex mixing**, which the paper finds matters, is in none of the Hagelloch structures. Try it against the
  2026-11-22 fit (deviance 126) before adding it to a structure.

### Threads from 2026-11-25 and 2026-11-26

- **Worked examples as teaching material** ([audit](docs/audits/worked-example-standards-audit.md); the practitioner,
  2026-11-27: *"develop worked example standards or enhance what we have developed already to optimize the
  pedagogical value of worked examples"*). Today 5 of 12 catalogue examples have a manual walkthrough and its playback,
  none of the 11 built-in ones; the READMEs share no outline; no example says what a learner can do after it. To
  settle with the practitioner: what every example carries and in what order a learner meets it (the question and
  what it teaches, a manual for each workflow, a README to one outline, the widgets it teaches, where its numbers are
  checked, what to try next), and whether built-in examples get manuals. Measure: examples with each surface.
- **Previews that change something and show only words** ([audit](docs/audits/preview-audit.md), re-review
  2026-11-27; the practitioner: *"re-review / audit all the previews that are supposed to both render and not render
  previews and recorded reason for not rendering"*). **2026-11-28:** Convex hull, Mean center, Move points in a donut,
  Aggregate points to H3 cells, Measure distance and Compare point sets draw with `previewDrawing`; Cases by period draws
  its curve. Space-time scan's reason was in the code (the shuffles belong in the run); Sample a raster's satellite files
  are read in the run; five of the six display steps have a reason recorded. Apply ruleset (published) shows the rows
  and what a directly evaluated ruleset concludes; one that goes to the reasoner says why not. **Left:** 9 transforms
  neither draw nor show rows, each with a reason recorded. **Raster input** shows numbers with no reason. Measure: transforms that neither render nor say why.
- **Study area refuses 23 of the world's 233 countries** (found 2026-12-01, building `example-2026-open-access-epi-journals`;
  each country tried alone against `validateDrawnGeometry`): five cross the antimeridian (United States, Russia, New
  Zealand, Kiribati, Fiji); Antarctica passes −85°; seventeen fail the checks a drawn outline must pass (an interior
  ring outside its boundary, a part inside another, edges that cross), among them Australia, Japan, Indonesia, Italy,
  Tanzania and Ireland, mostly from geoBoundaries' simplification. **Done 2026-12-01** (the practitioner chose it): an
  outline still as published has its structure and coordinates checked, and nothing written for a drawn one. **Left:**
  what a study area that crosses the antimeridian does to the steps reading its extent (a box from −180 to 180). **Done 2026-12-04** for the steps that compute from it ([the audit](docs/audits/antimeridian-study-areas.md)); the maps are not.
- **Done 2026-12-06: an audit of widget features exercised and not exercised by the worked examples** (the practitioner, 2026-12-01:
  *"An audit of exercised and unexercised widget features based on existing worked examples. We need to find out why we
  have unexercised features."*). An audit, in `docs/audits/`. What is measured today is coarser: `npm run usage:widgets`
  counts examples per widget, and `examples:uses` lists the widgets each pinned example uses, so a widget used once
  counts as exercised whatever settings it was used with. The audit goes one level down, to each widget's settings and
  forms (Chart's forms, Map's frames and panels, Sample a raster's quality rules, and the rest), read from the
  pinned project files, and then asks of each unexercised one why: built for a question no example asks, superseded,
  waiting on data, or never asked for. Chart 0.27.0's four forms are one current case: built for the Rio example on
  2026-12-01 and exercised by it alone.
  **Written** ([the audit](docs/audits/widget-features-exercised.md)): of 465 settings and values in the 36 widgets the
  16 pinned examples use, 288 are used, 118 are choices no example makes, 29 are defaults no example stores, and 30 are
  records Fieldwork keeps; 21 widgets in service are in no pinned example, 8 of them used by built-in projects. The
  heat map is now in two examples (Sierra Leone since 2026-12-06).
  **Reasons, 2026-12-06** (the practitioner: *"there must have been a recorded reason why they were included or
  offered. For the exercised options, we can confirm that the reasons for inclusion were met based on use."*): 455 of
  465 have a recorded reason, 10 none; of the 288 used, 248 meet it, 28 partly, 10 do not, 2 not judged; all 21 unused
  widgets have one. Findings `features-9` to `features-14`. **Open:** the 10 with no reason are a question for the
  practitioner. **`features-9` and `features-12` closed the same day:** a step keeps only the settings its form reads
  (`src/unread-settings.ts`; `tests/examples-keep-only-read-settings.test.mjs`), the healthsites conversion no longer
  stands in `PHL`, and six examples were rebuilt; both literature examples decide and class a few works, one type a
  work in the journals example and any number in DR Congo Ebola. **Open:** the drafted decisions and classes, for the
  practitioner's review.
- **Later: the sibling repositories under fieldwork-app** (the Validation Lab is 0.229 item 5, 2026-12-13) (the practitioner, 2026-12-01: *"Leave siblings for now, we
  will do that later."*). The Validation Lab, the Ontology viewer and the example repositories are still under
  digital-twin-ph, and their Pages addresses work. Moving them breaks every `digital-twin-ph.github.io` link, since GitHub
  redirects repositories but not Pages: in the code, the docs, the examples, the Lab's pins and the address check's list.
- **Done 2026-12-06: a heat map of measles by district and month in the Sierra Leone example** (the practitioner, 2026-12-01:
  *"Add for next batch."*). Total within groups counting cases by `Residential District` and onset month, drawn by
  Chart's heat map (0.27.0), a district picked out by a click. Its data are semi-synthetic, so what it shows is not a
  finding.
  **Built** as the example's fifth workflow, "Which districts had cases, and when?", at example commit `f3c5fa0`, pinned
  in `widgets/examples.json` (workflow count 5). Run on this batch's build: 1,020 cells, cases with no residential district
  drawn as their own row, "Residential District blank". The first run counted ages, not cases (Cases by period weighted
  by the table's value column, "Age (years)"); Select rows on onset 2019 to 2023 and Total within groups' count before it
  fix that. **Open:** the example's `manual.json` walks the first four workflows only; the fifth has no walkthrough yet.
- **Done in part 2026-12-04 in 0.214. Sample a raster reads three files where one is read** (the practitioner, 2026-12-01: *"Sample a raster here is
  slow. Does this already run in a Rust GIS kernel?"*). It does: terrio decodes every cell (experiment 221). The time is
  the network: 2,891 MODIS files at about 0.5 s each, measured at 48 files (experiment 182), with Chrome's six
  connections to one host. Each period opens the value, quality and clear-day files, a header and a window each; the
  clear-day file is opened where nothing reads it. Measure a 48-file run before and after reading only what is used.
- **Copilot findings on PR #14 after its last push** come here, not onto the merged branch (the practitioner,
  2026-11-30: *"If there are any more Copilot fixes needed for 0.209, can we include them in 0.210?"*). Each is
  recorded as Copilot wrote it, its thread answered that it is carried and resolved, and fixed with a test that fails
  first.
- **Read data from a FHIR server** (the practitioner, 2026-11-30: *"Can we make FW read data from a FHIR server?"*). As
  a sixth tab of Tabular data, beside DHIS2: a server's address, one resource type and its search filters; every page
  followed by the Bundle's `next` link; records flattened to a table by an HL7 SQL on FHIR view definition rather than a
  mapping of our own; open servers first, then a bearer token from Credentials with a Check, SMART on FHIR later; the
  receipt naming server, query, time and view. **Spike first**, as DHIS2's was: a local HAPI FHIR server in Docker
  loaded with Synthea's synthetic patients (each download named, with its source and size, and approved first), to
  measure CORS, paging and the time for 10,000 records from a page; whether the public HAPI test server answers a page,
  read only. Synthetic patients only in tests and examples. **Reading adapts** (the practitioner, 2026-12-19, *"Yes
  adaptive"*; [experiment 264](docs/experiments/264-fhir-reading-ceilings-researched-and-pushed.md)): stream each page
  into the table and let it go; read the page size the server actually served and move it by each page's time and
  bytes; bound the rows kept by the heap limit where the browser states one; no fixed page size, record ceiling or
  memory target. **Open:** which resource first (Observation or Condition
  proposed, the case-count shape the epidemiology widgets read). Not scheduled.
  **Always encrypted** (the practitioner, 2026-12-12): records, responses and everything made from them, on the device
  and in every file that leaves it, keyed by the unlocked identity file; none unlocked, none fetched or kept; no plain
  copy, synthetic records included ([the encryption audit](docs/audits/export-encryption-audit.md)).
  **For an epidemiologist first**: the spike is judged by whether a line list, case counts by place and time, and the
  facilities serving a place come out usable for Fieldwork's epidemiology widgets. **Later, maybe, social determinants
  of health at the community level**: so nothing in the reading, the forms or the flattening assumes clinical records
  only; a household or community survey collected on a guide's Questionnaire and joined to areas and census tables is
  the shape to leave room for. Not designed now.
  Social determinants include **community asset mapping** (the practitioner, 2026-12-12: *"SDOH can also cover community
  asset mapping."*): the places a community has and what each offers, as Location, Organization and HealthcareService,
  the facility directory's shape; pushpins for what no dataset holds. Whether Open Referral's HSDS, the community-resource
  directory standard, has a FHIR mapping in use outside the US: to check, not assumed.
- **Collect data in the field from a FHIR implementation guide on GitHub** (the practitioner, 2026-12-12: *"Can a curated
  FHIR implementation guide be hosted on GitHub and fieldwork just reads off it so field workers can use fieldwork to
  collect data in the field?"*, then *"Yes"* to recording it). The guide's IG Publisher output and its package
  (Questionnaires, value sets, code systems as JSON) in a sibling repository, read at a pinned commit and checked by
  sha256 as the worked examples are, so a form never changes under a field worker. Fieldwork reads a `Questionnaire`,
  draws it with an open renderer (NLM's LHC-Forms or CSIRO's Smart Forms, licences and fit to check) rather than one of
  our own, keeps each filled form as a `QuestionnaireResponse` in IndexedDB, and sends them when connected (the encrypted
  export, or a FHIR server); offline as a planned flow, fetched and kept while connected. Responses flattened to a table
  by the same SQL on FHIR view as **Read data from a FHIR server** above. Each record's `text` narrative, and a response
  drawn read-only against its Questionnaire, as the record viewer. **Weigh first:** ODK and KoboToolbox are what field
  teams use now; FHIR has no geopoint question (an extension, or Fieldwork's own point); a phone-sized screen makes 0.228
  item 7's narrow widths essential; personal health data on the device wants encryption at rest; Point data's form fields
  (`attribute-schema.ts`) may be what a Questionnaire drives, before any new widget. **Spike first**, with the FHIR-server
  spike: one Questionnaire (a case report with a place) in a small guide, read pinned, filled offline at a phone's width,
  exported; load time, size on the device, and each renderer's cost measured. Synthetic records only. Not scheduled.
  **Always encrypted** (the practitioner, 2026-12-12): records, responses and everything made from them, on the device
  and in every file that leaves it, keyed by the unlocked identity file; none unlocked, none fetched or kept; no plain
  copy, synthetic records included ([the encryption audit](docs/audits/export-encryption-audit.md)).
  - **0.229: the FHIR spike's local servers:** moved into the 0.229 list as item 7 (2026-12-13).
- **Open Health Assets** (the practitioner, 2026-12-12: *"So if OSM has open streets, we can create Open Health Assets"*;
  *"Asset mapping is not person level though there may be future use cases where location data may need geoprivacy."*).
  An open map of the places that shape a community's health (facilities, schools, water points, markets, transport,
  groups), as open data and not through FHIR, so the rule that FHIR data is always encrypted does not close it. Open by
  default, being about places and not people; where a later use would let a place identify people, Fieldwork's
  geoprivacy step is the tool. Built on OpenStreetMap rather than beside it: what OSM holds read and shown, what
  practitioners know locally added as pushpins and contributed back where OSM's rules allow; ODbL is share-alike, so
  non-commercial data stays apart. **Not a global resource first** (the practitioner, the same day: *"The goal of open
  health assets is not to populate a global resource although in the end fieldwork may contribute to a global one.
  Health asset mapping is often under implemented- need to research more - so this is where I believe fieldwork can
  contribute."*): the aim is a study area's own asset map, made where asset mapping is not being done; contributing to
  OSM or a global directory is a later consequence, not the goal. **First, research:** where and why health asset
  mapping is under-implemented (open evidence only), and what Healthsites.io (its licence to check) and OSM already
  cover in a study area against what is known locally. Not scheduled.
- **0.210, agreed 2026-11-29:** the ontology audit's fixes (moved from 0.209 on 2026-11-30); Appraise works built ([232](docs/experiments/232-terms-looked-up-and-appraised.md); **built 2026-11-30**, with Table of appraised works for its marts; notes, the DOI check, full text in Fieldwork and the PRISMA figure not yet), its predefined tables the marts of the works (the practitioner, 2026-11-30: *"Appraise works for marts"*): works, one row per author, per country of a work, journal by year, decisions with reasons, notes; an NLP pipeline and parameters from literature recorded in 232 as a direction, not scheduled;
  **Edit records**, out of Data quality (the practitioner: *"For edit records move edit out of data quality"*), with
  records added and removed and the table downloaded as CSV ([214](docs/experiments/214-editing-a-table-inline.md));
  the Botswana walkthrough, its `geoBoundaries-BWA-ADM2.geojson` download approved the same day (*"OK for download of
  BWA geoboundaries"*), its size stated when fetched.
  *(Corrected 2026-12-12, [TODO sweep](docs/audits/todo-sweep-2026-12-11.md): full text and notes came in Appraise
  works 0.2.0 (2026-12-02) and 0.4.0 (kept passages and notes on the Notes board), the PRISMA 2020 flow in Table of
  appraised works 0.4.0 and Appraise works 0.7.0 (2026-12-10). A DOI is looked up at Crossref when a work is added by
  hand (src/literature-config.ts:191); whether that is "the DOI check" meant here is not confirmed.)*
- **Next batch, agreed 2026-11-27, in order:** (1) ~~an edit applied during a run~~, done in 0.204.7: Apply waits for the
  run and then applies; (2) ~~the write-up's and the export's tables to the table standard~~, done in 0.205.0; (3) ~~the
  cooperative game's data model drafted in [233](docs/experiments/233-a-cooperative-turn-based-training-mission.md) as a
  second spike~~, drafted in 0.206.0 and not created anywhere; the SQL has not been run on a database, and ten questions
  for the practitioner are in 233's Spike 2; (4)
  `find_literature_for_terms` from [232](docs/experiments/232-terms-looked-up-and-appraised.md)'s design, its two
  syntaxes read against their current documentation first. **Built 2026-11-28, first slice:** the widget, its query for five sources, Search with an
  open identity, what came back kept with who and when, a run reading it (`src/literature-*.ts`, 21 unit tests, a
  browser test). **Left:** appraisal as a widget of its own (revised 2026-11-29, see 232), each DOI a link, a reason
  and whether the full text was reached for each decision, and PRISMA-S counts; works found by hand added by DOI; following references through OpenCitations; more than each
  source's first page; a worked example.
  *Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): Of the Left list, only OpenCitations and PRISMA-S's counts remain (Find literature 0.8.0 counts PRISMA 2020's first boxes).*
- **A cooperative, turn-based training mission** ([233](docs/experiments/233-a-cooperative-turn-based-training-mission.md)):
  a research proposal written in a ChatGPT session, given 2026-11-26 to be written up and reviewed later. Nothing
  built. It is one more kind of teaching material, loosely coupled to Dive Deeper. For review: it would add
  Supabase as an outside service.
- **The code review** ([audit](docs/audits/code-review-2026-11-23.md)): acted on in 0.200.0, and the four live widgets
  it found drawn inline in `app.ts` moved out since (Apply ruleset in 0.201.0, the other three in 0.202.0). **Left:** the
  nightly WebKit run's time limit (the run of 2026-11-25 was cancelled at 1 h 15 min, [CI audit](docs/audits/ci-verification-audit.md)); widget release records still list `src/core.ts` where the
  step now lives in a `run-*.ts` module.
  *Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): The nightly WebKit time limit is resolved: verify.yml's timeout is 120 minutes over four machines (2026-12-06). Left: the latest release files still list src/core.ts.*
- **The Validation Lab** ([audit](docs/audits/validation-lab-audit.md)): items 1 to 5 acted on in 0.200.0, the lab's
  CI green again on 2026-11-26. **Left:**
  - item 6: every notebook in plain language, drafted and merged (validation-lab PR 1, 2026-11-26);
  - item 7: 11 widgets owe a check (Keep points inside the area, Move points in a donut, Network isochrone, Measure
    distance, Point grid, Polygon layer, Rate with a denominator, Tabular data, Transmission chains, Line layer, Travel time over ground),
    and Find health facilities is blocked on a frozen response;
  - the ruleset extract-contract has no check; checks 23 and 25 record rulesets that are retired; check 50 needs its
    rasters laid out as the exporter expects.
  *Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): Rate and Transmission chains have their lab checks (57 and 56). Coverage on 2026-12-11: 39 of 48 computing widgets checked, 9 awaiting.*

### Threads from 2026-11-22

- **Done, except Hagelloch's peak (4)** (checked 2026-11-26: batch D 0.169.0; travel time to care in the kernel 0.170.0 and as a widget 0.187.0; the gating replay 2026-11-22; Find health facilities on the standard Inspector 0.172.0). **Order set by the practitioner, 2026-11-22, later the same day:** the Inspector move's batch D (done in 0.169.0), then
  WebGPU (travel time to care, measured in the kernel first), then the conditional-gating replay; Hagelloch's peak (4)
  and Find health facilities after. Done before it: pins (09 closed), 1a (the table stress tests), 3 (the WebGPU spike).
- **Pins, experiment 09: closed 2026-11-22** (0.166.0 and 0.167.0; field order built, groups judged not needed). **Left,
  for the field:** a real phone, a real GPS fix, a real phone photo (HEIC) and a real handheld's GPX.
- **Built in 0.171.0 to 0.194.0** (Line layer 0.1.0 to 0.5.0: read from GPX, KML, KMZ or GeoJSON, or the border two study areas share, and drawn by hand with its direction; Area around a point took lines and areas in 0.178.0 and became Geometry buffer in 0.182.0). **Worked case resolved 2026-11-26:** the practitioner built it in a project of their own (the South Sudan and DR Congo border to a one-sided buffer to Find health facilities). **Left:** experiment 229, which still says the buffer is not built. **A line layer** (the practitioner, 2026-11-22: *"That's an important gap no line layer"*, *"Line layer can be
  transportation routes"*, *"Perhaps we can also use line layers in microplanning? Team routes?"*). Fieldwork holds
  points, areas, rasters and street networks, and no lines of their own: a GPS export's tracks are counted and left out
  of Point data. Uses named: transportation routes; vaccination teams' routes in microplanning, which ties it to the
  Nigeria immunization case study (teams' GPS tracks checked against the settlements they were to reach). Before any new
  widget, the closest existing one examined: **Street network** already reads OpenStreetMap ways as a graph and Map
  draws it, so a line layer may begin as Street network reading a GPX track or a KML line. Not yet designed.
  **What the evidence supports (read 2026-11-22):** no study isolates route planning; GPS tracking of teams against their
  assigned settlements consistently finds settlements never reached (Touray et al. 2016, northern Nigeria; Gali et al.
  2016, Kano; Atagbaza et al. 2021, Chad; all open, none controlled, all bundled with new maps and settlement lists).
  The WHO-UNICEF Geo-enabled Microplanning Handbook (2023) lists route optimisation and travel-time models among its
  four applications and GNSS tracking beside them, with case claims only; WHO AFRO's RED guide (2008) asks for roads
  and rivers on the map, no routes. So the case study's line layer is **planned against actual**: a team's track over
  its settlements, the unreached ones found; optimised routes are a planning convenience, not a coverage claim.
  GPEI's *Best practices in microplanning for polio eradication* (2018) makes a route per team per day standard: maps
  show where each team starts and finishes and the route from house to house, which vaccination follows. Gavi's
  evidence briefs (2023): of 24 microplanning studies, six measured effect, and they compare enhancements (GIS, GPS
  phones, community engagement) rather than microplanning against none; all eight GIS-mapping effectiveness studies were
  positive and none had a comparison group, so GIS mapping is rated "promising". A planned route beside each team's
  actual track is the case study's layer.
  **Designed 2026-11-22, with a buffer** (the practitioner: *"if I wanted to establish a mile buffer on the border line
  that becomes a buffer polygon and I can find health facilities just inside that buffer"*; then *"that widget can be
  useful for many things - transportation routes (lines), microplanning routes (lines), border (lines), border buffer
  (polygon)"*; then *"we can extend that widget - buffer around a point, line, polygon"*). Two parts, each with one
  output type:
  1. **Line layer**, a source whose output is always lines: a GPX track or KML/GeoJSON line (team routes), roads from
     OpenStreetMap (transportation routes), or two study areas' shared border.
  2. **Area around a point extended to lines and areas** (`buffer_point`): points, lines or areas in, always an area
     out; miles or km; an optional area to keep one side, as a border band kept to one country. Takes the use of the
     retired Buffer study area.
  First worked case: South Sudan and DR Congo → Line layer (shared border) → Area around… (1 mile, South Sudan's side)
  → Find health facilities. **To measure first:** buffering long lines and outlines of 163,000 vertices in the browser;
  which registers Find health facilities can query for South Sudan and DR Congo. **To decide in the design:** how the
  step says which side it kept; Map drawing lines; whether Keep points inside the area takes lines.
- **Built in 0.170.0 to 0.187.0:** the least time over a friction surface in the Rust kernel, checked against the Malaria Atlas Project's method on Kano to 0.022% (0.170.0); Kano at 30 m against 90 m on GRID3's walking surface (0.172.0); the widget **Travel time over ground** (0.187.0). **Left:** a WebGPU path, only where the kernel proves too slow; and its use in the Nigeria microplanning case study. **Travel time to care for Nigeria microplanning, the first use of WebGPU** (the practitioner, 2026-11-22: yes). For
  every 100 m cell of a state, the time to the nearest health facility over roads, paths and terrain: the accessibility
  modelling of the WHO-UNICEF geo-enabled microplanning handbook, beside the line layer above. **Measure first:** the
  same computation in the Rust kernel for one Nigerian state, timed; a WebGPU path only where the kernel is too slow,
  held to the kernel as experiment 225's spike was. **Needs:** a friction surface, the Malaria Atlas Project's (CC BY),
  its Nigeria coverage and licence read on its pages; no download without the practitioner's yes. **Also named, not
  ordered:** Brazil dengue's space-time scan at scale, the agent-based model over a health zone, density surfaces of
  many points.
- **Small multimodal models in the browser: deferred** (the practitioner, 2026-11-22: *"Let's defer small models work
  for later"*; no Chinese models for now). Researched that day from public pages only: Gemma 4 E2B (Apache 2.0, about
  3.2 GB for transformers.js with WebGPU) the one open, multilingual, document-reading candidate; LFM2.5-VL 1.6B (custom
  licence, unread) and SmolVLM 500M (English only) behind it. Nothing published on their speed in a browser, on maps at
  that size, or in Hausa or Swahili. Any use must build trainees' reasoning, never do it for them. Next, when taken up:
  time Gemma 4 E2B on Fieldwork's own charts and maps on an 8 GB laptop, with the practitioner's yes to a 3.2 GB download.
- **Still open, worked around** (checked 2026-11-26): more test files block the service worker (0.199.0), and verification runs nightly on WebKit alone (0.192.0); why it refuses a same-origin script is still not known. **WebKit's service worker refuses the reasoning worker** ("due to access control checks"): blocked per test in three
  tests so far; at two workers in CI it failed 9 of 17 WebKit tests (0.170.1, 2026-11-23). Not yet known whether Safari
  users meet it outside tests, nor why the service worker refuses a same-origin script. Until understood, WebKit's verify
  runs one file at a time (docs/audits/gating-audit.md).
- **Columns whose values match** (the practitioner, 2026-11-22: "Can FW detect compatible keys between tables?", then
  "show the user on the UI which columns from different tables have potential matches", "Is it the same with append
  tables?"). Done in 0.167.0: Relate a column proposes the pair linking most and lists every pair sharing values;
  Append rows lists each table's columns matching the first's under another name, Stack under. Join a table to the
  study area already proposed its column. **Not done:** codes against names is only said, not bridged; "01" against
  "1" and a year against a date are not folded.

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): The line layer is designed and built (Line layer 0.1.0 to 0.5.0). Experiment 229 still says the buffer is not built; Geometry buffer takes lines (0.8.0).*

### Threads from 0.154.0 and 0.155.0 (2026-11-20), not yet ordered

- **Detect unusual counts:** checked in the lab in Python (check 53, 0.162.0). Owed: the name review of "Detect unusual
  counts". Proposed 2026-11-21, not yet decided: Farrington flexible (Noufaily 2013) as a method, the seasonal baseline
  check 53 showed missing, then an ESSENCE-style regression on day of week; each checked against R's `surveillance`.
  *Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): Farrington is built: Detect unusual counts 0.4.0, 2026-12-02. Left: the name review, and the day-of-week regression.*

- **Sentinel-2 from ESA's Zarr stores, for a worked example** ([227](docs/experiments/227-a-zarr-reader-for-sentinel.md);
  the practitioner, 2026-11-21). The spike reads a point by two byte ranges, checked against Planetary Computer at five
  places; no worked example lies in what the stores hold (Europe, from September 2021). Two threads: (1) watch the
  stores' coverage over Africa and our examples' places (Nigeria, Sierra Leone, Malawi, Kenya, Rio), and say when it
  arrives; (2) look for a European example, late 2021 onwards, that a 10 m vegetation or water layer would serve. Then
  the reader in a browser, an area rather than points, and Sentinel-1.
- **Private worked examples.** A worked example held in a private repository, listed only when the person's identity
  and a credential naming that repository (fine-grained, Contents: read) are both unlocked; read at its pinned commit
  with that credential, checked by digest, never offered for sharing or publishing. Nothing in this repository names
  any such example. Open: where such repositories live, and who creates them.
- **A synthetic worked example of venue covariates.** Venues generated from a stated model with known effects and
  deliberately uneven "mapping", so a learner can check what a count model with a population offset recovers and how
  mapping effort and population density mislead; only area totals shown, with a minimum count. Open: real boundaries
  with made-up venues, or a made-up geography. Needs a spatial count model and residual cluster tests in a tab.
- **Coastal sea-level:** the PSMSL archive reader; the framework's ontology terms, waiting on the practitioner's choice
  of the CF standard name for relative sea level.
  *Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): The PSMSL archive reader is built (Tabular data 0.29.0). Left: the CF standard name.*
- **The gate's gap:** the population example's run end to end needs the raster downloads, so the gate checks it opens
  from its pin, with its census and words, and no more. **It cost something, 2026-11-23:** neither workflow had run past Append rows since
  2026-11-20 (a census label the example's Select rows did not ask for; Botswana's names lost under two columns), and
  nothing saw it for three days. Fixed in 0.172.2 (experiment 209). Open: a check that runs the chain on small windows
  carried in the example, so the gate exercises it without the downloads.
  *Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): Done for Rwanda (tests/example-windows-fetched.browser.mjs, 2026-12-03). Left: Botswana's chain.*
- **First step done in 0.193.0 and 0.194.0:** the three questions answered 2026-11-24; Rate compares a numerator's period with a denominator's vintage on the year and says the gap (`fw:vintageGapYears`); Append rows says the years it stacks; `src/reference-period.ts` holds the period apart from any widget. **Left:** the steps after those two that experiment 230 names. ~~**Years carried and compared:** experiment 230, written 2026-11-23 and proposed, nothing built. Each source's year is
  recorded but only Rate compares two, as exact text. Three questions wait on the practitioner: year or month; whether a
  boundary's year counts beside the data's; and whether Append rows and Rate come first or every step at once.~~
- **Largely done in 0.195.0 to 0.199.0** ([wide-format audit](docs/audits/wide-format-audit.md), 2026-11-25: *"all user-facing tables should be presented wide"*): Data quality, Join a table to the study area and Detect unusual counts show the file's shape, a melted table is read back on its recorded key, and Append rows is left melted, deliberately. **Left:** the open list below, read against that audit, item by item; whether a reading should survive Append rows. **The long table on the surface** (docs/audits/melted-counts-audit.md, 2026-11-23). Two findings from the
  practitioner: a melted row count reported where a record count is read — 92,045 for 18,409 bat records, reaching the
  write-up's prose and the receipt's `fw:artifactRowCount` — and the shift of perspective every table dialog forces,
  *"high frequency confusion"*, because eight dialogs offer the long table's columns where the practitioner chose in
  the file's own shape. **Partly closed in 0.174.0:** a count says what it counts, on the Inspector, the metrics, the
  write-up's prose and the receipt, and a coordinate column reaches the steps after the import. **Open:** the table
  meta and rows-shown lines, the viewer's fallback note, Relate's two previews, `fw:artifactRowCount`, the eight
  dialogs that offer the long table's columns, and whether a line list should melt at all.

## Urgent

**Three assertions outlived what they asserted, in two days, and the fast gate cannot see any of
them.** Found 2026-10-30, by starting a gate rather than by any check run while the changes were
made. `notes-spike.browser.mjs` claimed the South London example holds **9 notes** — it has held
**13** since 2026-10-29, when the lessons of experiment 141 were exercised on it. `layer-marks`
asserted the Leaflet layer control says `(circle)` and `(star)` — it has named the layer the
practitioner owns since `879d56c`, also 2026-10-29, which was a deliberate change and left the
label composed from the shape behind. All three were fixed on 2026-10-30, and all three are the
same shape: **a deliberate change moved the thing, and an assertion elsewhere went on describing
where it used to be.**

The residual is the method. `npm run check:fast` does not run browser tests, so the loop that is
cheap enough to run constantly is blind to exactly the assertions that go stale this way — and the
two files affected were ones nobody was editing at the time, because the example and the layer
control are shared by ten suites. `c73002f` recorded the same failure mode on 2026-10-29 in its
own commit message (*"The fast gate does not run browser tests and I reran only the suites I had
touched"*), so this is the second recording and not a new finding.

What would close it is not more discipline. It is either a cheap way to run the suites that touch
a shared fixture when that fixture changes, or a count that is read rather than written — the
notes assertions now name the breakdown as well as the total, which makes the next drift legible
but does not prevent it.

**Verify a deploy by reaching it the way a reader does, not only by rerunning the suite there.**
Done 2026-10-27 and recorded because the finding was free: the first open of the published South
London example threw `Cannot read properties of null (reading 'outputs')`, and the practitioner's
view of it was *"Workflow stopped"* on a run that had completed. Fixed in `src/app.ts` and covered
by `tests/run-outlives-its-canvas.browser.mjs`.

The residual is the method, not the line. The gate had 576 browser checks on that commit across
both engines and could not have caught it, because the defect needs an **ordering** no test
performs: every import in the suite goes through the file input between runs, while the catalog's
fetch is the only import that lands inside one. So a post-deploy pass is worth keeping as its own
step, and what it should do is the sequence a reader does — arrive, fetch from the catalog, switch
workflow, run — rather than the assertions the suite already makes. Written up in
[142](docs/experiments/142-an-epi-kernel-exercised.md).

**N3 evidence is unreadable, and colour is the smaller half of it.** *Checked 2026-12-25 ([the sweep](docs/audits/todo-sweep-2026-12-25.md)): still open.* Asked by the
practitioner on 2026-10-25: *"looking at N3 evidence, is there a way to make the N3
readable, like add color coding?"* Measured the same day before answering: a receipt for
two records already carries a **452-character line** — one subject with a dozen predicates
separated by `;`, which soft-wraps in `<pre id="n3-preview">` into a paragraph with no
structure. A real workflow is worse. So pretty-printing at the `;`, with predicates
indented under their subject, is the larger gain and turns that line into about twelve
readable ones. Collapsing the identical `@prefix` header into a `<details>` and grouping
triples by subject are cheap alongside it.

Syntax colour is then worth adding and needs no dependency: N3 has few token classes, so a
tokenizer is about forty lines. Three constraints decide how it is built. The panel is set
with `textContent` today and therefore cannot inject; highlighting means `innerHTML`, and
this N3 carries user data — node labels, filenames, IRIs out of imported files — so
escaping has to happen per token while tokenizing, never on the assembled string.
`tests/contrast.browser.mjs` already asserts WCAG AA for every rendered text element in
dark and holds light to its baseline, so the colours are enforced in both themes without
new machinery. And the displayed N3 must not become different N3: the receipt download and
the bytes the reasoner saw stay exactly as generated, so formatting is a display transform
and that boundary belongs in the code rather than in a comment.

**An interactive map should be able to reveal points in time order.** *Checked 2026-12-25 ([the sweep](docs/audits/todo-sweep-2026-12-25.md)): partly built, as the space-time scan's replay, without the in-view rule below.* Proposed by the
practitioner on 2026-10-25: *"The data set for Hagelloch has time column and on the
interactive map we can actually have a progressive point reveal using the time column to
dictate display sequence using a 'play' button."* The data supports it — each Hagelloch
case carries `date_of_prodrome`, and `case_series` already declares which kind of date a
series was built from — and Snow's Soho deaths carry dates too, so one control would serve
both worked examples.

**Scoped by the practitioner the same day:** *"We only need the playback for maps where the
zoom level has all the data."* That is a refusal rule rather than a convenience. An
animation run over a viewport that excludes some cases shows a partial outbreak while
looking complete, and the reader has no way to see what was left out — the figure would be
wrong in the one direction a spot map is read for. So the control is offered only at a view
that contains every record being animated, with a fit-to-all-cases gesture to reach it
(`#fit-button` is the established one), and it says what is outside the view rather than
playing on. Settled by the practitioner the same day, on what the
condition means for a case-cluster layer: **all data points visible**. So it is not enough
that the records are present — each case must be drawn as itself. A clustered map does not
qualify while its cases are merged into aggregates, because a cluster of twelve animates as
one mark and the reader counts one. Two conditions together, then: every record drawn
individually, and every one of them inside the view. Where no zoom satisfies both — dense
data that only separates by zooming past the extent — playback is not offered at all, which
is the honest answer rather than animating something the reader will miscount.

**The naming is settled, and the two are told apart by what they replay.** The practitioner,
2026-10-25: *"the other playback is workflow build. This one is point and time column
related."* So `src/reveal-playback.ts` keeps "Play back the build" — it replays how the
*workflow* was assembled, widget by widget — and this one is named for the points and the
date column it reads. Neither may be called "playback" unqualified in the interface or in
the glossary, because the word alone no longer identifies either.

**And it must say which date it is animating.** `case_series` already carries a declared
date kind — onset, report, death, specimen collection — precisely so that a chart cannot
quietly relabel the series it was built from, and check 22 states that limit in as many
words. A time-ordered map is the same claim in another form: cases appearing by date of
death tell a different story from the same cases appearing by date of onset, and a reader
watching an animation has even less opportunity to check than a reader of an axis. The
declared kind travels with the control and is stated on the figure.

**Where the control lives, settled the same day.** *"the date column should be selectable
on the map Inspector panel"*, and *"play back options should only be visible when
interactive map is selected."* Both follow from the rule above rather than sitting beside
it: a static plot cannot animate, so offering the control there would be offering something
that cannot run, and the presentation select is already what decides between a static plot
and an interactive map.

Choosing the column on the map has a consequence worth taking with it. `case_series` picks a
date column AND declares its kind, and the pair is what stops a figure relabelling the
series it was built from. A column chosen on the map with no kind beside it loses exactly
that, so the Inspector asks for both — or inherits them from an upstream `case_series`
where one is wired, which is the better answer when it is available because then the curve
and the map cannot disagree about which date they are showing.

A new capability, so it wants an experiment record before the diff.

**A catalog entry should name the workflow it opens as.** The Worked examples section reports
FETCHABLE or AVAILABLE from a list of ids fetched on this device, because it cannot derive it: the
catalog id is `urn:fieldwork:example:south-london-1854` and the workflow carries
`exampleId: snow-south-london-1854`, which do not match. A record of what was fetched is honest
but it is not the same question as "is this example's workflow open here", and the two will
disagree the moment a practitioner deletes the workflow. An `opensAs` field naming the workflow id
would let the state be read from what is actually on the device.

**Still open from that family:** `input-data-ui` says "Edits could not be saved on this device" on *Checked 2026-12-25 ([the sweep](docs/audits/todo-sweep-2026-12-25.md)): six messages now bypass `saveFailureMessage`, in four files.*
its own, without going through `saveFailureMessage`, so the same misdirection is available there.
It was not touched because it was not what was reported, and a fix applied to a fraction of the
places that need it is how the swallowed-click problem kept being rediscovered.

**Measure OPFS against IndexedDB for large rasters, before changing anything.** A raster asset
currently goes through `storePDFs` into `evidence-storage.ts` as a single IndexedDB value. That is
fine for the 5.3 MB Snow plate and is the wrong shape for WorldPop: the national extracts measured
on 2026-10-24 are 293 MB and 1.18 GB, and an IndexedDB `put` of that size has to hold the whole
buffer in memory, while reading a window of the GeoTIFF has to pull it back out whole. OPFS would
allow a streamed write and a ranged read through `createSyncAccessHandle().read(buf, {at})`, which
is what geotiff.js wants.

That is an argument, not a measurement, and it is not a reason to rebuild storage yet. What would
settle it: write one 293 MB file both ways in both engines, and record whether the write succeeds
at all, the wall time, whether a ranged read works without materialising the file, and peak memory
where the engine reports it. Chromium offers `measureUserAgentSpecificMemory`; WebKit does not, so
that column will be partial and should say so. The Linux WebKit container
([experiment 135](docs/experiments/135-linux-webkit-in-a-container.md)) is the instrument for half of
it. Run it at several sizes rather than one, because the useful result is where IndexedDB starts
to fail rather than how fast it is when it does not.

Constraints that apply whatever the measurement says: `createSyncAccessHandle` is worker-only,
which is no obstacle since three dedicated workers already exist, but raster IO would have to move
into one. Engine parity cannot be assumed -- handle locking, `flush()`, `getSize()` and error names
are reported to differ between Firefox and Safari -- and Safari still lacks `createWritable`, so
sync access handles rather than writable streams. Fieldwork gates on WebKit because of Tauri, so
this is tested rather than read off a support table.

**Should deleting a project be refused while a workflow is running?** `deleteProject` carries no
busy guard, unlike every neighbouring handler. Found 2026-10-24 while surveying the controls that
silently swallow a click during a run ([experiment
135](docs/experiments/135-linux-webkit-in-a-container.md)), and deliberately left alone: the others were
a control saying nothing when it had a guard, and this is the opposite question — whether it should
have one. Deleting the project whose workflow is mid-run is a different risk from opening a dialog.

**One chromium failure is still unexplained.** `large-network-storage.browser.mjs:25` spent 4.4
minutes against a 240-second budget on a runner, 2026-10-20. It was not reproduced in the Linux
container and is not covered by either finding in experiment 135: the resource reading was
retracted for the two WebKit tests, not for this one.

**Storage is capped by the smallest store the browser offers, and nothing chose it.**
_Acted on 2026-10-20 for payloads: street networks now live in IndexedDB and the workflow keeps a
digest. What remains is below — the study-area budgets are still sized against `localStorage`,
nothing is ever deleted from the payload store, and the write has not been timed._
The study-area budgets in decision A03 — 1 MiB per extent, 1.5 MiB across revisions — are sized
against `localStorage`, measured at 5,226,496 bytes in both engines. The same probe measured
IndexedDB, Cache and OPFS at **10.7 GB in Chromium and 1.0 GB in WebKit**: 200x to 2,000x more.
The practitioner, 2026-10-19: *"Just curious can be we storage that can store bigger sizes of
artifacts?"* Recorded as [121](docs/experiments/121-storage-beyond-local-storage.md).

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): The study-area budgets were removed 2026-11-05; areas are in the payload store.*

The blocking unknown is not capacity but persistence: nothing has measured what
`navigator.storage.persist()` grants in either engine, and a study area that is silently evicted
would be worse than one refused up front. That probe is what 121 names as its closing condition,
and it also decides where a PMTiles extract should live.

**A mechanism for "below": nothing compares a release's claims to its code.**
The practitioner's method is to look back, forward, sideways, above and below
([105](docs/experiments/105-five-directions.md)). Back and forward were mechanised on 2026-10-12;
sideways is half-mechanised; above cannot be and should not be. **Below has nothing**, and it is
where today's substantive findings came from: `implementationStatus: 'retired'` is a declared
state no file in `src/` reads; eight sites convert metres through a constant that no release
mentions; four port names encode a use and port names are not in the release files at all. Each
was found by hand. The narrowest useful start is a check that a declared `implementationStatus`
has an effect — which Phase 2 of the shrink needs anyway.

**1 · Sweep the four criteria that have never reached the existing set.**
`npm run validate:admission` reports 8 of 12 criteria swept since they last changed and 3 across
the whole set of 51. Outstanding: **D3 and D4 sampled at 6 of 39 rather than applied** — the
audit's own "separate task", named in October and never scheduled — **D4a partial** with the
custom-stud port types enumerated and undispositioned, and **D5, D8, D8a, D6 never swept**. D5
and D8 are recorded as contestable: whether a qualifier sits on the input, and whether a test
exercises a distinction, are both readable off built code, so calling them design-time only was
quicker than true. Record: [104](docs/experiments/104-admission-is-not-permanent.md).

This comes before the merges because it may change what merges. D1, D2 and D7 were swept on
2026-10-12 and each sweep found something: two kinds not four, a merge D2 had recorded without
deciding, and four port names encoding a use. Four unswept criteria across 51 widgets is the
larger remaining unknown.

**2 · Shrink the widget set. The plan exists and was never executed.**
Confirmed as the direction by the practitioner on 2026-10-12: *"as the framework emerges we
should respect the outcome of the emergence direction. Right now we have too many widgets that
should be retired because they are duplicates or composites."*

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): 24 widgets retired and 62 standard; every listed candidate is retired, and `nearest` became Measure distance.*

[64](docs/experiments/64-widget-streamlining.md) is that refactor, sequenced by risk to saved work
and written on 2026-10-09 against 39 widgets. **Phase 1 is done** — `raster_input`'s
description was corrected and the release records it. **Phases 2 to 6 are not**, and the set
has since grown to **51**, which is the thing 64 warned about in its own opening: every finding
"gets more expensive as the set grows", and three of them "are already being copied by each new
widget that follows the existing pattern". Twelve widgets were added without going through D1
in the audit's table.

The retirement mechanism is already designed, in Phase 2, and is the reason this is safe: a
retired node type **stays executable**, so every saved workflow and every frozen fixture still
runs; and its release file **records the retirement and what replaces it** rather than being
deleted.

**A retired widget never runs**, which is the practitioner's rule of 2026-10-12: a saved
workflow holding one should cease to work unless the widget can be replaced by an existing one.
Replaceable means the adapter rewrites the node *and says so*; not replaceable means the
workflow refuses to open, naming the widget. Half of this already works —
`healthsites_discovery`, `output`, `places` and `centers` all migrate today, and an unknown type
is already refused — but the migrations are **silent** and the refusal says only "Invalid or
duplicate node". Those two are the work. It also answers *"by whom?"*: there are no external
owners, only the seven shipped examples and the frozen fixtures this project owns, so the
"risk to saved work" that sequenced [64](docs/experiments/64-widget-streamlining.md) was weighted for
owners who do not exist.

**Retired means archived, not merely unaddable** — the practitioner's correction of 2026-10-12:
a widget absent from the add-palette but still in the catalogue, the counts and search is still
occupying attention. It must be absent from the palette, from node search, from the catalogue
list and its count, from `classification.json`'s counts and from `check-coverage.json` — so a
retired widget stops owing a lab check — and absent from the Inspector too, since a retired widget never
runs. `docs/usage.md` keeps it in a retired section so an old workflow can still be looked up.

**And the pack is gone, which removes the place a domain widget could live.** The practitioner,
same day: *"widgets are supposed to be domain agnostic"* and *"we abandoned the pack idea (e.g.,
sea-level rise)"*. This file says in two places that pack work is **postponed**, citing
[67](docs/experiments/67-sample-raster-at-points.md), and the coverage analysis leans on it — *"its
weakness is owned — all pack work is deliberately postponed and the record says so."* Postponed
is now the wrong word. Those sentences are left standing with their dates; this is the
correction. Recorded as `domain-belongs-in-data-not-in-widgets` in
[directions.json](docs/directions.json).

What that exposes is not three awkward widgets but a check nobody was making. `classifyWidgets`
derives standard-vs-domain from the **pack namespace alone**. Measured 2026-10-25: 3 of 49 live
widgets are classified `domain` and all three are the sea-level pack, and nothing verifies that a
widget classified `standard` is actually domain-agnostic — which is how `alert` passes as
standard while its own release says `example-specific`, its title is "Heat alert" and it asserts
`fw:heatAlert`. That check is mechanisable, which AGENTS.md says to prefer over a rule people
must remember.

The three sea-level widgets have three different dispositions and must not be swept together:
`slr_site_assignment` is already in the Duplicates row as a one-off of
nearest-neighbour-with-distance; `slr_extract_import` is a declaration, as above;
`slr_threshold_comparison` this file has judged *"genuinely domain-bound"*, which under the new
direction is a question rather than a settled exemption.
*(Corrected 2026-12-12, [TODO sweep](docs/audits/todo-sweep-2026-12-11.md): no live widget is classified `domain`
now (`domainCount` 0 in widgets/classification.json); `alert` and all three sea-level widgets are retired, and
scripts/validate-standardization.mjs fails the build on an example-specific widget that is neither retired nor listed.)*

**The sea-level knowledge is kept, and it already has a home.** The practitioner, asked whether
retiring the pack meant losing it: *"we already address that in the Manila example."* It does —
`src/sea-level-example.ts` is Manila coastal exposure, shipped as worked example 08, carrying 60
OpenStreetMap health facilities in a Manila box, the eight published AR6 tide gauges for the
Philippines and the 288-value projection extract, with both licences travelling with it. So this
is a refactor and not a deletion.

It also settles why the pack was never needed. A worked example is defined in the
[glossary](docs/glossary.md) as a teaching artifact and a regression fixture at once, carrying a
workflow, bundled data with provenance and digests, and its own limits — and it is the **only**
artifact that demonstrates composition rather than declaring it. That is already the sanctioned
place for domain knowledge, and it is data. The pack was a second mechanism for the same job,
aimed at external owners [64](docs/experiments/64-widget-streamlining.md) later found do not exist:
*"there are no external owners, only the seven shipped examples and the frozen fixtures this
project owns."* Manila was carrying the domain the whole time while the pack carried the
governance for carrying it.

**The order is not retirement-first**, which is where this started and was wrong. Checked
2026-10-12: no affected workflow is completely replaceable, because "replaceable" means a current
widget declares a `migrationFrom` adapter and only four types in the registry have one. The
cheapest real move is making `nearest` general, after which two widgets have something to merge
into; and four of the candidates — `alert`, `policy`, `access_policy`, `xpert` — need a general
rule-application widget to merge into, which would be one widget in for four out.
*(Reworded 2026-10-19 off the withdrawn term; the claim that it does not exist predates
`apply_ruleset` and is worth re-checking.)*
*(Corrected 2026-12-12, [TODO sweep](docs/audits/todo-sweep-2026-12-11.md): `nearest` was made general as
`measure_distance` (a29bfae3); `access`, `alert`, `policy`, `access_policy` and `xpert` are retired
(widgets/classification.json), and Apply ruleset is the rule-application widget.)*

**One fork needs deciding before the work starts.** 64 states flatly that **no composite leaves
the palette**, and D1 agrees: a composite asked for by name stays, because factoring it on the
canvas makes a practitioner wire three nodes to ask one question. That is also what
[94](docs/experiments/94-where-explanation-belongs.md) concluded about cognitive load and what
[93](docs/experiments/93-gamification-spike.md) recorded as the practitioner's own measure — fewest
widgets to reach an output. So "retire composites" has two readings: the narrow one above
(duplicates, and composites nobody asks for by name), or retiring all 19 composites, which
would shrink the palette and grow every workflow. The narrow reading is the one the record
supports; the wide one is a reversal and would need saying so explicitly.

**3 · The 13 computing widgets still with no lab check.** *Counted 2026-12-25 ([the sweep](docs/audits/todo-sweep-2026-12-25.md)): `widgets/check-coverage.json` has 6 awaiting and 1 blocked of 65 live widgets; the figures below are October's.*
32 widgets owe an independent check and 19 have one, counted by
`validate:check-coverage` and visible in every run.
[widgets/check-coverage.json](widgets/check-coverage.json) declares what each of the 51
owes, with a reason for every exemption; the awaiting count can only fall.
Record: [98](docs/experiments/98-the-coverage-ratchet.md), which groups the remaining 13 by the
external implementation that would check them, because the cost is the reference and the
fixture rather than the widget. Seven of the thirteen done came from the shapely group and
shared two fixture helpers, so they were cheaper than the rest. The two buffer widgets, checked
against theory because nothing equivalent exists to compare them with, and the two that left
the group entirely — `21-hex` against h3-py, `22-case-series` against pandas — cost more per
check and found more.

Each notebook has two parts, not one ([94](docs/experiments/94-where-explanation-belongs.md)).
**Parity** recomputes independently for a reviewer. **Dive deeper** varies the assumption the
widget inherits and shows what it does to the answer. `10-hull` through `22-case-series` are the worked
instances. Two reported a consequence that argued against the warning the section was
written to make, and one found that its own fixture does not contain the hard case at all —
no location on a polygon edge — so the notebook constructs it. Expect that to recur.

Two constraints on the grouping, both learned rather than designed:
`sample_raster` needs its own notebook, because requesting `rasterio` beside `pyproj` kills
the kernel ([97](docs/experiments/97-the-browser-kernel-gate.md)); and `buffer_area` and
`buffer_point` will not agree exactly with shapely, so their criterion must state an area
tolerance with the quadrant count declared rather than claim an agreement that is not there.

**A classic analysis package command set is a coverage checklist for the palette.** _Raised 2026-10-26: the practitioner observed that a results panel reads like the outputs of commands that each have an input and an output, and that the commands carry parameters (Fieldwork's knobs) that modify the outputs._ That is a structural correspondence, not an analogy: **a command is a widget** —
input, output, and parameters that are our knobs — and a results panel is the stream of their
outputs.

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): Total within groups computes count, mean and median; Regression has logistic; Query tables with SQL joins. MATCH, FREQ, MEANS and RECODE not checked one by one.*

**What that command set IS**, stated 2026-10-26: *"codified knowledge for field epidemiology
practice. That is what they teach to FETP trainees in more than 80 countries. And to Epidemic
Intelligence Services Officers at CDC."* So it is the discipline's operation set rather than one
tool's API — which is why it can serve as a coverage checklist without further warrant, and
why an absence in the table below is a gap against what practitioners were TRAINED to do rather
than against a competitor's feature list.

It also adjusts D1. This project exposes a primitive when a workflow needs it, not in advance;
for an operation in the taught curriculum the need is established by the discipline, so MERGE,
RELATE and MATCH are not speculative additions waiting for a local example to justify them.

What it buys is a palette gap analysis grounded in a mature tool instead of invented. The 48
modules in its programming modules split into `classic-*`, the original command set
ported, and `epi-ai-*`, the browser-era additions (GIS, record linkage, space-time clustering,
data quality). Read against this palette, FROM FILENAMES ONLY and therefore a list to verify
rather than a finding:

| Command | Here |
| --- | --- |
| `SELECT` | `select_rows`, built 2026-10-26 |
| `IF`/`THEN` | `apply_ruleset` authored rules |
| `SORT` | inside `apply_ruleset`, for a rule reading the previous row (188) |
| `DEFINE`/`ASSIGN` | `apply_ruleset` computed values, since 2026-11-08 (188); `derive_value` retired into it |
| `GRAPH` | `chart_output` |
| `RELATE` | `relate_table`, built 2026-10-26 — a CATEGORY across a shared key |
| **`MERGE`, `MATCH`** | **nothing**. Named in `src/relate-table.ts` so neither is reached by widening it: `MERGE` brings measures across and adds ROWS, `MATCH` is approximate linkage |
| `GROUP` | `group_table`, built 2026-10-26 — sum only, because summing a rate has no referent |
| `TABLES` | `two_by_two`, built 2026-10-26 — risk, risk ratio, odds ratio, risk difference. **Not** the tests |
| `FREQ`, `MEANS`, `SORT`, `RECODE`, `LOGISTIC` | nothing |

**The join was the headline, and splitting it into three was the point.** What this project
recorded as a single missing capability since 0.12.0 — nothing joins two tables on a shared column —
is THREE commands in a classic analysis package, and only the narrowest of them was needed: a long table's value
column holds only numbers, so a category brought across can only be a key column and the row count
does not change. That is `RELATE`, built 2026-10-26. Reading the command set as three operations
rather than one is what kept `relate_table` from being a general join nobody had specified. It
blocks the Manila example from reporting a projection, blocks the people-denominated 2x2 from
being built here, and is the reason both are prepared outside. It is a standard operation, not a
local wish.

**The deprecations are NOT a list of unnecessary operations, and this file said they were.**
Corrected 2026-10-26 by the practitioner: that the deprecations were mostly about a browser application against a desktop one, and that some commands carried security risks
Checked in an earlier engine's compatibility registry, whose browser policy is
a three-way vocabulary — `candidate`, reproducible through typed browser operations;
`adapt-required`, where legacy behaviour depends on files, databases, printers, destructive state
or UI effects; and `blocked`, where *"ambient desktop authority is not reproduced"* and legacy
`EXECUTE` *"cannot launch arbitrary processes, scripts, DLLs, or shell commands"* — under the
invariant that *"adaptation never grants a command direct DOM, network, credential, filesystem,
database, or process authority."*

So that axis is platform and security, not epidemiological necessity, and it says nothing about a
palette at 49 against a target of 41. What it IS directly relevant to is that this application is
also browser-based, works offline once cached while connected, and holds credentials, imported files and local storage —
so a sibling project's reasoning about what a browser may be trusted with is reusable here, where
its reasoning about which analyses matter was never the point.

**Three things from that register worth taking, recorded so they are not lost:**

- **A disposition vocabulary.** `preserve, adapt, defer, extend, retire`, with a lifecycle that
  separates `deprecated` — *"still visible and supported during a documented transition"* —
  from `retired` — *"removed only after explicit review, replacement documentation, and release
  communication."* This project has a boolean `retired` in `classification.json` and conflates
  the two, which is exactly the distinction its own policy drew on 2026-10-26 when it said
  removal is licensed now and a notice will be owed once there are users.
- **The reference adaptation pattern**, which they name on `WRITE`: request a capability only
  through a user gesture, validate and preview before a mutation, audit the result, offer a
  portable fallback. That is a checklist this application could hold its own file, credential and
  export paths to.
- **"Unsupported source remains visible and portable."** A program using an unsupported command
  still opens and can be read. This project chose the opposite on 2026-10-26 — a workflow
  holding a retired widget REFUSES TO OPEN — on the reasoning that a retired widget never runs.
  Both are defensible; the alternative was never considered, and "opens but will not run" keeps a
  practitioner's work inspectable where refusing to open does not. Worth revisiting before the
  next retirement, not after.

Read the register before the next retirement.

Do not treat the table above as scope. Several of those commands are large (`LOGISTIC` is
regression), and the checklist's value is knowing what is absent, not committing to fill it.

**A 2x2 invites a reading Fieldwork cannot yet support.** _Raised 2026-10-26: trained readers will look for the two-by-two layout they were taught._ Checked against
an earlier engine's `Table2x2Result` contract, which returns **totals** (exposed, unexposed, cases,
non-cases, overall), **estimates** (risk in exposed and unexposed, risk ratio with a Katz-log
interval, odds ratio with Wald-log, risk difference with Wald-unpooled, conditional odds ratio),
**tests** (Pearson, Mantel-Haenszel, Yates, Fisher exact, mid-P) and **diagnostics** (expected
cell counts and warnings). Fieldwork shows the counts and the margins: the totals line, and
nothing else.

**The estimand is the sharp part, not the feature count.** `rate_ratio` computes a RATE ratio --
events per unit, log-normal interval -- and the derived 2x2 is RISK-shaped: cases against
non-cases. A reader trained on a classic analysis package's layout will expect a risk ratio and an odds ratio, and
may take the 8.40 already on the canvas for one of them. It is neither. That is a misreading the
application currently invites by drawing the table and offering the wrong measure beside it.

Smallest honest step, if this is taken: risk in each group, the risk ratio and the odds ratio,
each with the interval method NAMED as a classic analysis package names its own, and each with a lab check against
an independent implementation before it is claimed. Lab check 27 is the precedent and the
warning: it found `rate_ratio` using a rounded 1.9600 for the normal quantile. Chi-square, Fisher
and mid-P are a larger piece and should not be started to meet a date.

**Which source is authoritative for what**, established by the practitioner 2026-10-26: an earlier engine's **epi kernel was synthesized from the original package's codebase**, which is public on
GitHub; the rest of that project — its GIS kernel, adaptive learning kernel, evidence generation
kernel, and its new and deprecated programming commands — are improvements and adaptations for a
browser environment. So:

| For | Go to |
| --- | --- |
| statistical behaviour: formulas, interval methods, the Fisher ordering and its `1.000001` tolerance, chi-square variants, warning thresholds | **the original package's source**, as the thing being matched |
| contract shape, result vocabulary, how a browser expresses it, and what was held to what tolerance | **an earlier engine of the practitioner's own** |
| what an FETP-trained reader expects to see | the original's output layout and labels |

A name in an earlier engine's contract is a faithful description of the original's behaviour, not an
independent choice, so it can be read as a pointer INTO the original rather than as a
specification to implement against.

**Two things to check before copying anything.** The licence: the package is generally public domain, but this project records a licence IRI, a digest and a retrieval date
for every source it carries, and source code deserves that at least as much as a CSV.
Reimplementing a documented method from reading it is not the same act as lifting an
implementation, and which one was done belongs in the experiment.

**And a second thing worth reading for its own sake.** an earlier engine of the practitioner's own made DEPRECATION decisions
about the original's programming commands. A sibling project deciding which of a mature command
set to drop, and why, is directly relevant to this project's own widget retirement work — where
the budget stands at 49 against a target of 41 and the plan has been written for weeks. That is
not a 2x2 question and should not be bundled into one.

**The approach is settled and the register has it.** Not parity — an epi kernel of our own,
with the LAYOUT patterned after a classic analysis package so a reader needs no translation. See
[directions.json](docs/directions.json), `recognisable-not-identical-an-epi-kernel-of-our-own`. The
cost of the alternative is concrete: `legacyBreslowDayOddsRatio` directly ports a Woolf weighted
log-odds dispersion that the legacy output LABELS "Breslow-Day", so bit-for-bit parity imports a
statistic named as something it is not.

**BUILT 2026-10-26**, in the narrow form and not in full. See
[142](docs/experiments/142-an-epi-kernel-exercised.md). `relate_table`, `group_table` and
`two_by_two` ship; the South London contingency table is now DERIVED from the two CSVs the example
already shipped, rather than inlined with an empty digest; risk, the risk ratio, the odds ratio and
the risk difference each name their interval method and are checked against statsmodels to 1e-9 in
lab check 30. The tests are not built and should not be started to meet a date.
*(Corrected 2026-12-12, [TODO sweep](docs/audits/todo-sweep-2026-12-11.md): the tests are built, inside Two-by-two
in 0.211.0 (87269ffd, 2026-12-01: chi-square, Mantel-Haenszel, Yates, mid-P and Fisher), and checked against scipy in
lab check 55.)*

**AND THE PARAGRAPH ABOVE WAS WRONG ABOUT WHY.** It said the estimand was the sharp part: a RATE
ratio of 8.40 beside a RISK-shaped 2x2. Check 30's fixture refuted that before the widget shipped.
A risk ratio over the same houses is `8.401853429780243` — the rate ratio's value **bit for bit**,
because deaths per house IS a risk when a house holds at most one death, so the two are the same
division; only the intervals differ, and only in the second decimal. The sharp part is the
**denominator**, a house against a person, and the hazard is worse than this file claimed: a reader
who takes 8.40 for the risk ratio beside the houses table is RIGHT, and is thereby taught that the
substitution is safe. It is safe only while the outcome is rare, and the layout shows the
statistics rather than the subject being counted.

**The recognisability half landed the same day.** _The practitioner: the labels can be deduced from a results panel, the closest available source._ Read from the classic TABLES estimate table in `a results panel's source` and carried
on the estimates: `Risk Ratio (RR)`, `Odds Ratio (cross product)`, `Risk Difference (RD%)`.

A sibling project's rendering of a classic analysis package is a deduction and not a reading, so each label carries
`conventionalLabelSource`, the receipt writes a status of `deduced`, and **check 30 fails if a label
ever claims `original-program` as its source**. The criterion inverted rather than relaxed: from "the
label must be null" to "the label must name where it came from".

Two details worth keeping. `Odds Ratio (cross product)` keeps its qualifier, because that panel
prints a conditional-MLE odds ratio beside it which is a different estimator and is not computed
here. And the panel prints the risk difference as a PERCENTAGE — 0.4093% where this carries
0.004093 — a scale difference stated on the estimate rather than reconciled away.

**Still open:** reading the labels off a classic analysis package itself, which would upgrade the source to
`original-program` and either confirm the words or change them. Either outcome is information. Until then
the 2x2 is not presented as a classic analysis package 2x2 — it is presented as Fieldwork's own, labelled so a
trained reader can find their row.

**A stated unit is read as permission to add, and prose cannot be checked.**
_Found 2026-10-26, read-only, while asking why the derived 2x2 shows no margins._ `crossTab`
decides whether a grid may carry totals with `addable=Boolean(table.unit?.trim())`: **any**
non-empty string permits addition. The rule it means to enforce is "a table that states its unit
is saying its values count the same thing", and a free-text field cannot carry that claim.

South London contains the counterexample already. The mortality table's unit is
`"people or deaths, as the measure says"` — prose that explicitly DENIES commensurability — and
its seven measures are `population` beside six death counts. Connected to a table output it
would draw a 32x7 grid whose totals add population to deaths. It does not manifest today only
because that table feeds the rate node instead, which is one connection away in a worked example.

This is the same hole as the missing-margins item below,
seen from the other side: one table claims commensurability it does not have, the other has it
and cannot say so. Both come of making a free-text unit carry a yes/no claim. Candidates: a
separate declared flag the practitioner sets and the receipt records; a unit per measure rather
than per table, which is what is actually true of a long table; or totals asserted at the output,
where a person composes a figure and takes responsibility for it.

Do not fix by pattern-matching the prose.

**PARTLY DONE 2026-10-26 — a 2x2 that became commensurable shows no margins.**
_Found 2026-10-26, building South London's contingency table in the application._ Totals are
drawn only where a table states a unit — "a table that states its unit is saying its values count
the same thing; one that does not gets no totals rather than a wrong one". Snow's Table IX states
none, correctly: as imported it holds houses beside deaths, and a total across those is
meaningless.

But `select_rows` leaves `deaths` beside `houses without a death`, and those **both count houses**.
The table is now commensurable and nothing in it records that, so the figure an epidemiologist
reads loses exactly the margins they read first. The rule is right in general and wrong here.

**Settled for the figure, not for the model.** A tabular output can now assert that its cells
count the same thing, and the grid draws its margins; the figure says underneath that somebody
asserted it, because nothing checks it. South London's derived 2x2 reads 40,046 and 26,107, the
published house counts. A separate "state a unit" widget was rejected: it would take the budget
from 49 to 50 and add a palette entry, which is the cost this project keeps paying.

**What is still open is the model.** A unit belongs to a table and each measure of a long table
may count something different, so the right answer remains a unit per measure — which reaches
every consumer of `valueField` and is not a four-day change. Until then a reader of a totalled
grid is trusting a person, which the figure at least says out loud.

Three candidate answers, one taken: a step that states a unit on a table it passes through;
a unit per measure rather than per table, which is a change to `DataTable` and reaches every
consumer; or letting the output state its own margins where a reader has asserted the cells are
commensurable. The first is smallest and the second is the one that is actually true of long
tables, where each measure may count something different.

### Reminders to keep large assets locally, and a storage view (2026-12-05)

_Returned from the history 2026-12-11: the sweep of that day judged it open, and it went with the finished manual sweep it sat under (Gemini's review of PR #43)._

The practitioner, 2026-12-05, recorded as said: *"I am usually conscientious about emptying storage of stale assets. For
browser based applications, we can remind users to think ahead instead and download and store assets in their local
computer filesystem so they would not need that heavy download for a project, if they have big files. This reminder
could be during startup or first load, and could be a bunch of reminders - regular saves, encrypt stored data if with
PII, etc."* Found that day: a 165.9 MB walking network over four border provinces could not be kept in a browser profile
with a small storage quota. Thoughts offered, none decided:
- At the moment it applies as well as at first load: on reading a large file, on a project not backed up for a while
  (the header already says "Not backed up"), on a layer whose columns are described as personal data. A reminder only
  at startup is dismissed by habit.
- Files kept on the computer can be remembered rather than stored again: `src/file-handles.ts` already keeps a handle to
  a chosen file in Chrome and Edge, and a large derived network could point back to its extract and recipe.
- A storage view: what is held, its size, which workflows use it, when it was last used, and a way to remove what is
  stale, for the habit the practitioner already has.
- The wording is the practitioner's to write (humans-write-the-notes); at 14 px or more, plain and short.

### There is no user manual (partly open)

_Returned from the history 2026-12-11, judged partly open by that day's sweep: per-widget manual pages exist; micro-workflows are not pursued; the wording below is from before both (Gemini's review of PR #43)._

**4 · There is no user manual.**
[docs/usage.md](docs/usage.md) is a reference for what the application does, written
when the practitioner detail moved out of the README. It is not a manual that
teaches a method, and two things have now been found to need one:

- **Composing micro-workflows as problem decomposition.** The skill is in
  building one, not reading one ([94](docs/experiments/94-where-explanation-belongs.md)),
  so it needs instruction and an exercise rather than a feature description. The
  exercise should start away from the canvas: understanding the problem is where
  the time pays, and a manual that opens by placing nodes teaches the opposite
  ([93](docs/experiments/93-gamification-spike.md)).
- **What a widget actually does**, at the level a practitioner needs before
  choosing it. The Dive Deeper notebooks carry the depth; a manual has to carry
  the route to them.

Not urgent against the items above, and recorded now because it has been
implied twice in two days and never written down.

### A Polygon layer from an OpenStreetMap extract is read whole (found 2026-11-13)

**Done 2026-12-12 (0.228 item 6):** read a block at a time and hashed in slices. **Found 2026-11-13:** a Polygon layer read from an OpenStreetMap extract reads the whole file into memory, as Raster input's digest did before it was read in slices; a country's extract of several gigabytes would fail the same way.

### Two-by-two, Total within groups and the Länder table (found 2026-11-15)

**(1) and (2) done in 0.211.0** (Two-by-two 0.9.0, Total within groups 0.9.0); (3) open.
**Found 2026-11-15, not yet done:** (1) Two-by-two words a column that is empty in every row as `"1" has nobody in it,
so it has no risk`, which names a risk in a case-control study and does not say the column is empty: Salmonella's
`andobst2`, `obstsalat2`, `tkobst2`, `trockenobst2`. (2) Total within groups lists groups in the order they first appear,
so Salmonella's age groups read 18-35, 60-79, 36-59, 1-4; nothing orders them by age. (3) The Länder table needs a
numeric value column it does not use, so `data/laender.csv`'s `name` is its value and is lost at the relate (*a line
list must name a numeric value column it does not use*, below).

### Onboarding training materials for an Advanced FETP graduate (2026-11-15)

**A major item, this week (the practitioner, 2026-11-15): onboarding training materials for an Advanced FETP graduate
from Sierra Leone**, who is to support Fieldwork's development: *"I am supposed to train an Advanced FETP graduate from
Sierra Leone how to support the development of FieldWork. At some point, this week I need to develop onboarding
training materials. This important step could help with FW field testing."* Settled the same day: the graduate's
role is **field testing, worked examples, review and validation, code contributions and localisation**; the materials
are **guided modules** (each a goal, a hands-on exercise in Fieldwork and a check); they live in **a new repository**,
which the practitioner creates (repository creation is a human action). **Staged, slides first, starting the week
of 2026-11-16** (the practitioner, the same day: *"The onboarding materials can be staged. Slides first, and we can start
it next week. For now I am more interested in finishing up render as it's very consequential for uptake."*); the render
work (202, Stages A to E) comes first. **Then identity, then collaborative projects** (the practitioner, the same day: *"Once we finish render,
we can start identity, then collaborative project."*). The Sierra Leone measles example, made from that
country's FETP line list, is the natural first exercise; its rules hold throughout (the original FETP file in no
repository; no free text from it printed).

### Collaborative projects (2026-11-15)

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): Get the latest (a file-by-file merge) is built (2026-11-16). Left: identity step 7, contribution by pull request, the second-author pilot.*

**And with it, collaborative projects (the practitioner, the same day):** *"This also means we have to start working on
collaborative projects, because this is how future worked examples are going to be developed."* Experiment
[150](docs/experiments/150-can-several-authors-collaborate-in-a-project-repository.md) built the export (a project as
a repository, one file per workflow, one note per object, authors by GitHub login) and decided conflicts are made rare
and legible, not merged; **reading a repository back into Fieldwork is unbuilt**, which is what blocks a second author.
Identity first (the practitioner: *"we have to strengthen the concept of identity within FW, perhaps using Open Science as
a platform (e.g., identities - ORCID, GitHub, etc.)"* and *"We have to develop an encrypted identity file which user loads
when identity requiring activities are active"*, *"Identity only"*): experiment
[218](docs/experiments/218-an-identity-you-carry.md), an encrypted identity file carrying the profile (name, GitHub,
ORCID, ROR affiliation, CRediT roles), its attestations and a signing key, loaded only for identity-requiring work.
Needed, in order: (0) the identity file of 218; (1) read a project repository back; (2) show a conflict legibly, per file, two versions side by side
for a person to choose; (3) a contribution path (branch or fork, work in Fieldwork, export, pull request, review),
which onboarding modules 4 and 6 teach; (4) 150's second-author pilot, with the graduate as the second author.

### Zonal statistics in the population workflows (2026-11-14)

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): Switched on in both population workflows in 0.114.1. Left: lab check 50 has no median, standard deviation or density.*

**2026-11-14, the practitioner: "For population rasters, did we finish the zonal statistics? And can we add them to the
workflows?"** Built (Sample a raster's cell statistics, experiment 209) but switched on in neither population workflow,
and lab check 50 recomputes only the totals. With the comparison: turn them on in all six sample steps, show them per
district and source, and extend check 50 to the mean, median, standard deviation, cells populated and density.

### A future case study: road traffic injuries on a street network (2026-11-14)

**A future case study, 2026-11-14: road traffic injuries on a street network.** The practitioner passed on notes from
another assistant; **nothing in them is verified yet**, neither the datasets, their licences, nor what they hold. Leads
to check at their sources: Barcelona's open traffic-accident data (points with time, vehicles and severity); a
Medellín traffic incidents and fatalities dataset, 2008–2025, said to be published with a data descriptor; NHTSA's
Pedestrian Crash Data Study on data.gov. Methods named: crashes snapped to the street network, kernel density along
the network rather than on the plane, and network measures such as betweenness as covariates in a Poisson or negative
binomial regression. What exists here: Street network, Snap sites to the network, Regression (Poisson). What does
not: kernel density along a network, and betweenness. No order set; a design and admission review first, as for any
new widget.

### A future case study: genomic epidemiology (2026-11-14)

**A future case study, 2026-11-14: genomic epidemiology, to be explored.** Notes from another assistant, passed on by
the practitioner; **nothing in them is verified yet**, neither the repositories, their licences, nor their contents.
Leads to check at their sources: Nextstrain's `ncov-tutorial` repository (said to hold about 200 SARS-CoV-2 sequences
with `metadata.tsv`, strain, collection date and place, and a built tree, `auspice/default-build.json`); Nextclade's
example datasets (`github.com/nextstrain/nextclade`; reference sequences, `genome_annotation.gff3`, small
`sequences.fasta`, for SARS-CoV-2, influenza and RSV, made for tools that run in the browser); and a CERI/KRISP webinar,
*Genomics surveillance in Africa: import/export analysis of viral lineages* (YouTube). What exists here: Tabular data
reads a TSV's metadata; Cases by period gives sequences by collection week; Map places them by country or state; Chart
draws a tree from a table of who came from whom. What does not: reading FASTA or a Nextstrain tree, a distance matrix
between sequences, and lineage import and export between places. No order set; a design and admission review first.
   More notes the same day, also unverified, give the distinctions a design would have to state and enforce: a line
   list is one row per case and says when and where; sequences (FASTA, FASTQ, VCF, alignments) say how alike two
   pathogens are, and reach analysis as pairwise distances or clusters; **genetic closeness is not transmission**, it
   can suggest links contact tracing missed and tell an import from local spread, but does not show who infected whom;
   and **sequences arrive days to weeks after the case** (collection, extraction, sequencing, assembly), so a sequence
   date is not an onset date and a recent week holds fewer sequences than cases. A further lead: a video, *Precision
   pathogen tracking: the power of genomic epidemiology* (YouTube, Computational Genome Biology).
   **Researched 2026-12-08:** open sources compared, with HIV drug resistance beside 245, in
   [genomic_epidemiology_worked_example.md](docs/research/genomic_epidemiology_worked_example.md); a worked example with
   existing widgets proposed for 0.223 (the batches above, item 10).

### Found 2026-11-14, from the practitioner's questions

**Found 2026-11-14, from the practitioner's questions:** (1) Append rows was changed without moving to the standard
Inspector and dialog: do it, with Join a table to the study area next when it is touched. (2) Map shows a polygon's
name, key and shaded value, never its other attributes, so zonal statistics are not on the map: a table under the map
linked to it, or every attribute in the popup, to be chosen. **Chosen 2026-11-14: the table under the map, linked**
(a district's row highlights when the district is chosen, and the reverse); for 0.115.0. **Built 2026-11-15** (0.122.0, Map 0.32.0), in Results under both
the static figure and the interactive map; not in Notes or the write-up, and not under maps side by side. (3) A polygon layer reaches Table output two ways: into
its polygons input as a points-style table with empty Longitude and Latitude and attributes 12 to a page, or into its
table input as a plain table; make the first read as the second. The practitioner, 2026-11-14: *"As table output the
geometry attributes could be reprojected as X, Y."* Then, the same day: *"Or we can exclude because the purpose of a
table output is to use for other purposes and non-geometry computation purpose may not be appropriate."* **Decided: a
polygon layer reaches a table with no coordinate columns**, only its own attributes, whichever input it arrives at;
its shape stays on the map (a table has no geometry). A point keeps its longitude and latitude, which are its recorded
location, not a stand-in. Coordinates for a polygon, where wanted, come from a step that says what it computed. For
0.115.0. **Built 2026-11-15** (0.123.0, Table output 0.12.0), with what the step that made a layer says of each
polygon kept as columns. (4) A lead, unread: an article on a Vercel UI SDK for
agent interfaces (marktechpost.com, 2026-11-13); against the rule of no AI in Fieldwork unless compelling, but its
interface patterns may be worth a look. A second, the same day, also unread: an article on UI libraries for work with
Claude Code (geeky-gadgets.com). Both to be read together when interface work is next planned; anything adopted is a
dependency, so licence, size and offline use are checked first, as for any library here.

### For the next batch (the practitioner, 2026-11-14)

**From the practitioner, 2026-11-14, for the next batch:** (1) Hagelloch's *What a daily scan would have said* map is hard
to read in Notes: leave it out of the write-up (**done 0.117.0**: "Not in the write-up" on Map, Table and Chart), and later six
representative days as static maps side by side (Map's panels). (2) Formulas in Notes as footnotes or in an Appendix:
proposed, an Appendix, each Methods note keeping its sentence and pointing to its numbered formula with this run's
numbers. (3) Other examples for a space-time scan: Sierra Leone's measles line list (Hagelloch's shape, next in the
order); MERS by hospital (12 places, coarse); Brazil's dengue by municipality and week, which needs the scan to read
counts per area as cases at the area's centre. Snow's deaths, Salmonella and NYC have no per-case date and place.

### Notes as the place every result is, and the publication's open items (2026-11-14)

**The order from here, as the practitioner set it on 2026-11-14:** *"Yes but after that let's work on our TODO."* First
Notes as the place every result is (a Methods note from every step's own record; a source note with its provenance and
its citation into References, or a limitation where none is described; provenance filled for MERS and the population
sources), and MERS's epidemic curve coloured by transmission chain and its offspring distribution; then the TODO.
**Then, the same day:** the publication render of Notes ([202](docs/experiments/202-one-record-several-products.md),
reordered: publication first; formulas in an Appendix; a print layout saved as PDF first, Word later). The offspring
distribution is built (0.116.0); the curve by chain needs a step that hands on each case's chain, designed first. **Built:** Transmission chains
(experiment 216); MERS draws its curve by generation (audit, 2026-12-01).
**The publication's first step is built (0.117.0)**, and its open items (0.118.0): Hagelloch's source cited, the
written parts kept, a map's title in its caption only. Still open for it: figures cited by number in the text, a
thesis citation type, Word; the basemap under the cluster map is the practitioner's to check.

### 3. Sierra Leone

3. **Sierra Leone** (below; [189](docs/experiments/189-a-measles-line-list-made-safe-to-teach-with.md)): reviewed,
   de-identified and made semi-synthetic 2026-11-08; Find health facilities from a list built (0.60.0, GRID3) and
   OpenStreetMap added as a register (0.61.0, measured: one hospital more, nothing wrong). Shares in Total within groups
   (0.62.0, [191](docs/experiments/191-shares-within-groups.md)); *is not* and *otherwise* in Apply ruleset, which the
   WHO classification needs ([192](docs/experiments/192-is-not-and-otherwise.md)). **Next:** the example's workflows and
   manual: epidemic curve and cases by facility **built (0.65.0)**; cases by district next.
   **A space-time scan, built and removed 2026-11-15:** a fifth workflow at the facilities with ten cases or more (the
   practitioner's rule), 25 km circles. Every one of ten clusters reached p = 0.001 (the most likely, 198 cases against
   53.9 expected near Freetown, October 2021 to April 2022, is the 2021-22 wave reaching Western Area); over five years
   the scan's null fails for mundane reasons, waves and reporting changes, and visits were moved up to a week when the
   file was made. Asked *"Is it really worth doing scan for SL?"*, then *"Remove scan for SL"*. Hagelloch remains the
   scan's example. Kept from it: seven type-differs names decided on the facility map.
   **Map on the standard, 0.66.0.** **Cases by district next**, as rates per 100,000 over WorldPop's 2021 district
   sums on OCHA COD-AB's 16 districts (data/district-population.csv and data/districts-cod-ab.geojson, uncommitted in
   the example until the workflow is built; WorldPop is 5.8% above the 2021 census). Names differ ("Bo District",
   "Bo"; COD-AB spells Falaba "Fabala"): **Deduplicate records gains a mode linking two tables** (experiment 193, the
   practitioner: *"extend the deduplication widget to also do matching of columns between two tables"*), and moves
   to the standard in the same pass.
   **Found 2026-11-09:** the pre-push fast gate validates the pinned examples against the sibling WORKING copies, so an
   uncommitted edit in an example repository blocks a Fieldwork push whose pins are right. Commit or set aside first.
   **Boundaries that change: GeoPrism Registry, after 18** (the practitioner, 2026-11-11: *"For SL example we can take a
   look at https://github.com/terraframe/geoprism-registry-documentation/blob/main/version/v2.0.0/introduction.md for
   detecting changes in admin boundaries and perhaps as a source of admin boundaries as well. After history rewrite."*).
   Not yet read. Two questions: whether it records a unit's boundary over time, so a district split or renamed between
   the line list's years and the boundary file's can be detected rather than met as an unmatched name (Falaba is the
   case at hand); and whether a registry instance publishes Sierra Leone's units openly, with a licence, as a source
   beside OCHA COD-AB and geoBoundaries. Its licence and the data's checked before anything is used.
   **Case classification postponed** (the practitioner, 2026-11-08: *"Let's postpone the case definition work"*). Decided
   so far: WHO 2018's classification; *Runny nose* counts as coryza; the clinician's *meets the definition* stands in
   where symptoms were not recorded, shown in an analysis table. **Open:** whether *Contact with confirmed measles
   (7-18d) or rubella (12-23d) case* is a measles link. It decides 21 of 2,606 rows, 19 of which stay clinically
   compatible without it. Needs the FETP's data dictionary (the columns read as DHIS2 tracker fields), which would also
   say which test the laboratory result records.
   **Done 2026-11-08 (0.64.0): a case definition in the rulesets worked example** (the practitioner: *"Let's also add a
   case definition example in the rules set worked example"*), its seventh workflow, on sixteen made-up cases in four
   stages, every class reached. No conflict is reached, because staged rules cannot give one case two classes.

### 7. 188 validated

7. **188 validated** (the practitioner, 2026-11-08: *"Let's validate 188 after #5"*, Old Naledi then numbered 5): South
   London's workflows built from an empty canvas through the rules dialog, so its rebuilt Apply ruleset steps play back
   as Nigeria's do.

### 8. Operational epidemiology's first slice: a 7-1-7 review on MERS-CoV, South Korea, 2015

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): The next steps listed below (cases by hospital, the KDCA file, the outbreak-level review, README corrections) are built in the MERS example. Left: the Lancet appendix, Sierra Leone Ebola's terms.*

8. **Operational epidemiology's first slice: a 7-1-7 review on MERS-CoV, South Korea, 2015**
   ([200](docs/experiments/200-operational-epidemiology.md); the practitioner, 2026-11-09: *"Yes"*, then *"But add that
   to TODO"*). Onset to report and onset to diagnosis per case, counted against the targets; a contacts table for
   contact tracing. **Days between two dates** in Apply ruleset's computed columns, the one extension it needed, is built
   (Hagelloch's serial interval uses it). **Status, corrected 2026-11-11:** what is left is the data's terms, which the
   practitioner is checking at the package's pages, and converting `mers_korea_2015.RData` to CSV in the example
   repository.
   **Built 2026-11-12** ([200](docs/experiments/200-operational-epidemiology.md)): the 7-1-7 ruleset, the column choice in Apply ruleset, and the
   first workflow in example-2015-mers-korea (94 of 135 detected within 7 days, 161 of 162 reported within 1).
   The 98 contacts as a second workflow the same day (cases per source, setting of exposure). Next: a lab recomputation;
   the transmission tree, once the practitioner says how to show the two cases with more than one recorded source.
   **2026-11-12:** the hospitals placed (example 9e8432c); the data's documentation and the other open sources researched,
   [docs/research/mers-korea-2015-sources-2026-11-12.md](docs/research/mers-korea-2015-sources-2026-11-12.md). Next: a
   workflow placing the cases by hospital; then, from that note, the KDCA 185-case file, an outbreak-level 7-1-7 review
   from the response dates, and the README's corrections. **In progress** (the practitioner: *"We just begun"*).
   **2026-11-14:** three more workflows (example ddf30f6): deaths by age class and sex in a two-by-two, days from
   exposure to onset and onset to death with the median, secondary cases per source and the serial interval by setting;
   lab check 51 agrees. Total within groups gained Mean, Median and Column to total for them.
   **Decided 2026-11-11 by the practitioner:** *"Our use case for these worked examples is for teaching so that fits MERS
   Korea purpose"*: the dataset is described as compiled "for teaching", and so are these examples. Used on that basis in
   an example repository, attributed to ECDC's Epidemic Intelligence and the outbreaks package, never in the
   application; no licence for the data itself is stated anywhere, and that stays said. **Converted 2026-11-11** with R
   (`~/Downloads/mers-korea-2015/`, `.RData` sha256 2a08976a…): a line list of **162 cases** by 15 columns (onset missing
   for 27, exposure dates for 5) and **98 contact links** by 4 columns. Dates are per case, so it teaches case-level
   timeliness (onset to report, onset to diagnosis, 135 cases computable) and who infected whom; a full 7-1-7 review of
   the outbreak as one event would need the early response action dates, which it does not hold. **Repository created
   2026-11-11** at the practitioner's request, public: digital-twin-ph/example-2015-mers-korea, holding the two CSVs,
   the conversion script, NOTICE.txt and provenance.json (424ee33). Next there: the workflows, after the 7-1-7 ruleset.
   **And a 7-1-7 timeliness ruleset** (the practitioner, 2026-11-11: *"And we can build the ruleset extension as well"*):
   a bundled ruleset for Apply ruleset reading four date columns (emergence, detection, notification, early response
   complete), computing the three intervals in days, and marking each met or not against its target, 7, 1 and 7 days,
   as step settings in days. A row missing a date gets no verdict for that interval, not a guessed one. Its basis cites
   Bochner et al. 2023 and `ontology/response-timeliness.ttl`. The machinery exists: date fields, days by minus, and
   rules that read a computed value; the open question is binding date columns to a bundled ruleset's input roles.
   **Found 2026-11-09, before building:** `mers_korea_2015` in the R package `outbreaks` (reconverse/outbreaks): a line
   list of 15 columns (onset, report, diagnosis, exposure start and end, death) and a contacts table (from, to,
   exposure). Compiled by ECDC's Epidemic Intelligence from public information in the outbreak's first weeks; "for
   teaching", and not the final investigation or a complete chain. **Terms unresolved**: no licence for the data is
   stated; the package code is MIT on GitHub (GPL ≥ 2 on CRAN 1.9.0). **No CSV**: only `data/mers_korea_2015.RData`, so
   a script in the example repository would convert it, and the row count is not yet known. Ask ECDC or the package
   authors about the data's terms before shipping it.
   **The 7-1-7 categories are ours to carry**: Fieldwork's own ontology, `ontology/response-timeliness.ttl`, built on
   2026-11-09 from Bochner et al. 2023 (CC BY 4.0), holds the milestones, targets, early response actions and the
   study's bottleneck and enabler categories, attributed (experiment 200). The practitioner, 2026-11-11: the categories
   *"are also widely used in many public documents based alone on 717 published literature"*. The Alliance's own
   BY-NC-SA list is not needed. **Alongside, still open:** the
   appendix of the 41-event Lancet Global Health paper (`mmc1.pdf`, 229.5 KB, PMC), not yet read; the Sierra Leone
   Ebola 2014 line list's own terms (Fang et al. 2016).

### 10. Open data and studies for each 7-1-7 bottleneck theme

10. **Open data and studies for each 7-1-7 bottleneck theme** ([200](docs/experiments/200-operational-epidemiology.md);
   the practitioner, 2026-11-09: *"If we can find open data sets and studies for the bottleneck themes, those will be
   very helpful for demonstrating 717 support"*). One worked example per theme where open data allow: reporting
   completeness, laboratory turnaround, care-seeking delay, travel time to care, cross-sector linkage, and supplies,
   logistics and staffing (in reach, corrected by the practitioner the same day). Open evidence only; licences as stated.

### 11. Cluster detection under Detect

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): Space-time scan is at 0.8.1, with lab check 46. Left: SaTScan's benchmark, a Poisson spatial scan, and a density step.*

11. **Cluster detection under Detect** ([200](docs/experiments/200-operational-epidemiology.md); the practitioner,
   2026-11-09). In order, after the Hagelloch transmission tree: the **space-time permutation scan** (built 2026-11-10
   as Space-time scan 0.1.0; owes a lab check, SaTScan on its benchmark and the day-by-day replay); the **Poisson spatial scan**, on the same machinery; then **Describe where points are dense**
   (HDBSCAN, kernel density, and kernel density as a ratio of two layers), labelled exploratory, never under Detect.
   Each on the standard Inspector, with a lab check, and SaTScan run by hand on its benchmark sets.

### 12. Edit a table's values inline, in the data quality check

12. **Built 2026-11-13 ([214](docs/experiments/214-editing-a-table-inline.md))**: values edited in Data quality's Records tab, kept as edits on the step with the value replaced, applied to a copy, stated in the run, removable; an empty cell filled like any edit (the practitioner's choice); and the playback dialog of 173. **Left:** a worked example's manual with an edit exercise, first in Sierra Leone. ~~**Edit a table's values inline, in the data quality check**~~ (the practitioner, 2026-11-10: *"One thing I have been
   meaning to add to data quality checks is the ability to edit tables inline. Can be added as a widget playback
   exercise."*). To shape: per [117](docs/experiments/117-data-quality.md), a change to an input is a declared repair
   on the node, never a write to the file, and every repair can be taken back. So an edited cell would be one more
   repair: the record, the column, the value read, the value written, who and when, listed as an edit log and each
   removable. Open: whether typing a value into an empty cell is allowed, since 117 holds that filling a missing value
   is imputation, not a clerical fix; and what "widget playback exercise" means here, the manual playback dialog of
   [173](docs/experiments/173-a-manual-for-each-worked-example.md) (designed, not built) or an exercise in a worked
   example's manual.

### 14. Hagelloch's study area: the administrative area, not a box

14. **Hagelloch's study area: the administrative area, not a box** (the practitioner, 2026-11-10: *"We should change
   the study area for Hagelloch from box to administrative area"*). Today it is a box drawn round the anchored houses.
   To settle: which boundary (Hagelloch is a district of Tübingen; its OSM or official boundary, and its licence), that
   it is the present-day boundary and not 1861's, and whether any case falls outside it, which the map would then
   show. Asks before downloading. With 13, the colour key. **Found 2026-11-10:** geoBoundaries' levels for Germany
   (2021, Federal Agency for Cartography and Geodesy, Data licence Germany – Attribution 2.0) are ADM1 Länder (16),
   ADM2 government districts (38), ADM3 independent cities and districts (428), and no ADM4; Hagelloch's finest is
   ADM3 Landkreis Tübingen, about 520 km². A boundary of Hagelloch itself needs another source.

### 15. Georeference an 1861 map of Hagelloch in the widget itself

15. **Georeference an 1861 map of Hagelloch in the widget itself** ([201](docs/experiments/201-georeferencing-by-matching-points.md): pairs of
   points matched between the scan and a map of the place, South London first) (the practitioner, 2026-11-10: *"If we can get hold
   of an old map of Hagelloch in 1861 we can also exercise georeferencing in the georeferenced image input widget. You
   did it before for South London so I think it could be done this time in the widget itself."*). South London's plate
   was placed outside the app, from four control points (`map2-georeference.json`) written into a world file; the
   widget reads a north-up world file and refuses a rotated one ([143](docs/experiments/143-a-georeferenced-plate-as-ground.md)).
   New: choose control points on the image and on the map, fit the transform, report each point's residual. Then the
   houses: today one anchor places them right to the village, not to the building; a georeferenced plan would place
   x_loc, y_loc properly. To find, open evidence only and asking before any download: whether Pfeilsticker's 1863
   scan on archive.org carries the village plan (Google scans often leave out fold-outs); the Württemberg cadastral
   maps of the 1820s to 1840s (Landesarchiv Baden-Württemberg), and their licence. With 14: the boundary is today's,
   the plan 1861's.

### 16. A sketch pad in Notes

16. **A sketch pad in Notes** (the practitioner, 2026-11-10: *"Can we add a sketch pad in notes? This is for quickly
   sketching hand drawing maps and diagrams"*). Notes already hold images (`note-image.ts`), so a sketch can be saved as
   one, kept with its strokes so it can be edited again, and placed in the write-up like any figure. To settle: pen,
   eraser and a few colours at sizes the practitioner can see; drawing over a map as a backdrop, or blank; a sketch map
   is not a georeferenced one and says so.

### 17. Faster space-time scans

17. **Steps 1 and 2 done 2026-11-14 (Space-time scan 0.5.0, Fieldwork 0.115.0):** shuffles stop once 50 score as
   high (Besag and Clifford 1991), and the replay's days run across the device's cores; Hagelloch's replay 44 s to 18.5 s
   in Node from the stopping alone, and the example's browser test 1.5 min to 18 s (idle machine against a loaded gate,
   so less than that ratio). Lab check 46 re-run: agrees. **Step 3 done the same day (Space-time scan 0.6.0):** the
   test in the Rust kernel, identical to the script shuffle for shuffle (unit test); the scan 5.4 s to 3.4 s and the
   replay 18.5 s to 8.3 s in Node. A speed-optimised build doubled the kernel (40 to 79 KB) for 3.4 to 2.9 s and was not
   kept. **Left:** what remains is the method (1,305 circles by 87 days, about 3.7 million windows a shuffle for
   Hagelloch), and lab check 46's own speed. Originally: **Faster space-time scans** (the practitioner, 2026-11-10: *"How can we speed up the browser"*, then *"Let's add all
   3 to TODO"*). In Fieldwork's replay, in order: stop shuffling once the answer is clear, after 50 shuffles score
   higher (Besag and Clifford 1991), and say when it stopped; run the days in parallel across the device's cores; move
   the scan's inner loop to the Rust kernel compiled to WebAssembly. In lab check 46: score every run length at once
   rather than one at a time, and, if still slow, fewer shuffles with the tolerance widened to match.

### 19. A Manual for Hagelloch

19. **A Manual for Hagelloch** (the practitioner, 2026-11-10: *"Can we add a Manual to Hagelloch?"*), built in: a
   `manual.json` beside its data, the files a reader downloads served from Fieldwork's own site, the Manual tab shown
   for its three workflows, and a from-scratch browser test that performs every step. **The alternative, not chosen
   for now** (*"Let's add alternative to TODO"*): Hagelloch in its own example repository, like the other worked
   examples, so every manual and its data are published and pinned one way; against it, Hagelloch would leave the
   built-ins that work offline from the first open.

### 20. One record, several products: the Notes tab

20. **One record, several products: the Notes tab** ([202](docs/experiments/202-one-record-several-products.md)): the
   paper, a field report, a story map, a poster and a dashboard configured from one record of notes and views; notes
   included or excluded per product, with versions flagged when their original changes; evidence before the story.
   First: the story map on Hagelloch's six scenes.

### 21. Collaboration through GitHub

21. **Collaboration through GitHub** ([150](docs/experiments/150-can-several-authors-collaborate-in-a-project-repository.md);
   the practitioner, 2026-11-10: *"We have not worked on the collaborative project yet which intends to use GitHub as
   the shared space for collaboration."*). Written half exists (a project exports as a repository). In order: read a
   repository back into a project; a second author on a real project; push from Fieldwork with the scoped token;
   Discussions ([155](docs/experiments/155-discussions-as-the-governance-surface.md)); products on the repository's
   Pages. Trust without a catalog: a commit pin, who and what before opening, data never instructions, a label.
   **Progress 2026-11-16:** a repository read back into a project (Load the project), Save to the repository as one
   commit, Get the latest, project roles and People, Discussions listed and posted from the project; tried against the
   practitioner's repository up to loading, not yet a save or a second author.
   **Next, to try:** mentioning a person in a discussion post, as `@login`, so GitHub notifies them (the
   practitioner, 2026-11-16: *"try @user to direct discussion post to certain GitHub users"*). First observed from
   GitHub's side: JLT posts to the practitioner with their login mentioned, on 2026-11-17, and we see whether the
   notification arrives. Then from Fieldwork: whether a post sent through the API notifies the person mentioned the
   same way, and whether **Start a discussion** should offer the project's members to mention.
   **Next, to try:** a shared project saved with test workflows by different authors (the practitioner, 2026-11-16:
   *"save a collab project with test workflows by different users"*). The practitioner and JLT each load
   `project-test-collaboration`, each add a test workflow of their own, and each save to the repository. What it should
   show: both workflows in `project.json` and under `workflows/`, each commit under its author's login; the second save
   refused until its author gets the latest, then accepted; both authors' **This is me** entries in **People**. What it
   may show instead, and is worth recording either way: a save that overwrites the other's `project.json` entry, since
   the project file is shared and the workflow files are not (experiment 150, "the two files that do not divide").

### 23. "Made with Fieldwork" on everything exported

23. **"Made with Fieldwork <version>" on everything exported** (the practitioner, 2026-11-10: *"can we add small
   watermarks for FieldWork outputs, I think it's time to toot our horn"*; *"Yes agree with branding settings"*): small,
   with the logo, in the footer beside the source note and never over the data; at least 14 px and AA contrast; on by
   default and removable per export, the choice recorded; Fieldwork's own name only.

### 24. More population rasters beside WorldPop: GRID3 and the Global Human Settlement Layer

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): Lab check 50 (population districts against rasterio) appears to cover the zonal-sum check named below; experiment 205 is not updated.*

24. **More population rasters beside WorldPop: GRID3 and the Global Human Settlement Layer** (the practitioner, 2026-11-10:
   *"We can also add GRID3 and GLobal Health Settlements layer where we can get population rasters?"*; GHSL read as the
   JRC's Global Human Settlement Layer, to be confirmed). In Raster input's Configure…, where WorldPop now is. First, read
   only: each source's licence as stated, its countries and years, its files and sizes, and whether a browser can fetch
   it or must download it, as WorldPop must. GHS-POP is global and tiled; GRID3 is per country, mostly sub-Saharan
   Africa. **Moved up 2026-11-10**, ahead of 19, by the practitioner on seeing only WorldPop in
   Configure… (*"For raster input I thought we included GRID3, GHSL, etc. for population rasters"*). Read-only research
   started the same day.
   **GRID3 built 2026-11-11 (0.90.0)**: its sub-Saharan Africa set, 2025, 52 countries, one file each (CC BY 4.0), as a
   *Population source* beside WorldPop. **Left:** GRID3's country-specific estimates (Nigeria v3.0, the DRC's v4.4 by
   province with lower and upper bounds, Zambia, Mozambique and others; three are CC BY-SA); and GHS-POP, confirmed as
   the JRC's Global Human Settlement Layer: JRC's AWS copy sends CORS and allows ranges, so a study area's window might be
   read without a download, which one partial read of the file's header (about 16 KB) would settle. **Done 2026-11-11 with
   the practitioner's yes**: a cloud-optimized GeoTIFF (512 x 512 tiles, deflate, five overviews), and **GHS-POP is built
   (0.93.0)** as a population source read for the study area's window. **Left:** GRID3's country-specific estimates;
   a live read of a real window, which only the tests' stand-in has done.
   **Next: totals within areas, so the three models can be compared** (the practitioner, 2026-11-11: *"how do we compare
   populations expressed by their models"*, then *"before we add let's survey for potential duplication"*). Surveyed by
   input and output: **Sample satellite files at points or over areas** already sums a grid within each area, by the
   cell rule Clip raster uses and lab check 02 holds against rasterio, but reads only catalog files; **Sample raster at
   points** reads a raster at points only; **Clip raster** masks one area and gives a raster; **Summarize points to
   polygon** totals points, not cells; **Rate with a denominator** takes a stated population. So no new widget.
   **And not two that sample a grid** (the practitioner, 2026-11-11: *"sample satellite files does not explicitly say it
   takes rasters that might be a problem"*): the two samplers are **merged into one, "Sample a raster at points or over
   areas"** (the practitioner's choice of name, 2026-11-11), taking a Raster input or satellite files, as Cases by period
   takes points or a table. Shared: the area sums (`src/satellite-areas.ts`), the cell rule, the point reading; offered
   only for satellite files: the layer and the quality rule. The other node type is retired outright, there being no
   outside users, and saved workflows move to the merged one; its manual page, lab checks and name review follow.
   **Built 2026-11-11 in 0.94.0** (experiment 205): Sample a raster 0.3.0; Sample satellite files 1.0.0, retired; Brazil
   dengue and New York ozone re-pinned. **Still owed:** the lab check against an external zonal sum. A comparison is then composed from what exists: three Raster
   inputs, three area samples over the same polygons, Relate on the polygon, and Apply ruleset for the differences.
   Compare per area at a common year, never cell by cell at 100 m, never pooled; say each model's population (all
   land, settled cells, residential) beside its number. The same step gives Rate with a denominator a population per
   area.
   **Then a worked example of the comparison** (the practitioner, 2026-11-11: *"Once we add that capability let's create
   a worked example for it"*): one place in GRID3's coverage, so all three models apply, its administrative units as the
   areas, one common year. **A country with a census** (the practitioner, 2026-11-11: *"Let's use a country with a
   census"*): the census count per unit is the independent reference that says which model fits, not only how far they
   disagree. To choose by: counts published per unit, openly licensed, on boundaries that match the units, and a census
   year near a year the models offer. Candidates in GRID3's coverage, none checked yet: Botswana 2022, Kenya 2019, Malawi
   2018, Ghana 2021, Rwanda 2022, Zambia 2022, Uganda 2024. The windows read for its units
   are kept in an example repository under each source's licence (all three CC BY 4.0), with their citations.

### 25. A study area across a border

25. **Built in 0.85.0 ([204](docs/experiments/204-a-study-area-across-a-border.md)), and a Polygon layer of several study
   areas' parts, each with its country and level, in 0.159.0.** ~~**A study area across a border**~~ (the practitioner, 2026-11-10: *"We discussed the cross border study area. In this
   case we need to be able to either (1) detect the countries based on geometry overlaps or (2) named explicitly"*).
   **Built 2026-11-10 (0.85.0), [204](docs/experiments/204-a-study-area-across-a-border.md)**: a list of countries,
   named or found with shares and confirmed; the walk upstream; Raster input offering the area's countries with its
   one-file limit said. **Built 2026-11-21 (0.159.0):** a Polygon layer of
   several study areas' parts, each with its country and level, one layer across a border. **Left:** Find health facilities querying each country's register; Raster input reading a window across two files.

### 26. A repository of worked examples for georeferencing sheet maps

26. **A repository of worked examples for georeferencing sheet maps** (the practitioner, 2026-11-11: *"We should have a
   repo of worked examples for georeferencing different kinds of sheet maps"*). An `example-*` repository, one example
   per kind of sheet: a cadastral sheet with a printed frame (Hagelloch's 1824 Flurkarte, placed by its corners and by
   hand), a topographic sheet with a printed grid, a town plan with no grid (South London's Snow map), a railway or
   small-scale map with a graticule (the 1861 Bahnkarte), and a sketch or hand-drawn map, each with its features to find,
   their reasons, and the result against a reference. Each sheet's licence checked before it ships; experiment 201's cue,
   live check and preview are the tools.

### 27. Open Science components in Fieldwork

27. **Open Science components in Fieldwork, with the collaborative project design layered to support their principles**
   (the practitioner, 2026-11-11: *"Also after MERS let's build the Open Science components or FW and layer the
   collaborative project design to support it's principles."*). **After MERS** (item 8). Builds on 21 (collaboration through
   GitHub, [150](docs/experiments/150-can-several-authors-collaborate-in-a-project-repository.md),
   [155](docs/experiments/155-discussions-as-the-governance-surface.md)) rather than beside it: the project design is the
   layer, the open science principles what it is answerable to. What already exists to inventory first: a project
   exported as a repository; provenance receipts in N3; licences, citations and pinned commits on every worked example;
   the Validation Lab's independent checks; open evidence only. **Open, for the practitioner:** which statement of the
   principles (for example UNESCO's 2021 Recommendation on Open Science, FAIR), and which components that means here.
   An experiment record first, with the survey of what exists, before any widget. **Begun 2026-11-16:** ORCID iDs and
   ROR IDs in the identity file and the project's membership; the running inventory is
   [docs/audits/open-science-inventory.md](docs/audits/open-science-inventory.md).
   **Added 2026-11-29: journal requirements** (the practitioner: *"add specific journal requirements such that users
   know how to configure their publications to fit every journal required spec. This will require some research."*).
   Research first, open sources only, asking before downloading any file: which requirements can be read openly and
   by machine, and under what licence. Candidates, from knowledge and to be checked: reference styles from the
   Citation Style Language repository; reporting guidelines by design from EQUATOR (already in 183's guide); open
   access, licence and charges from DOAJ, including journals that charge nothing; what may be shared, and when, from
   Sherpa Romeo; ICMJE's recommendations. Word limits, abstract structure and figure specifications live in each
   journal's own author guidelines, mostly prose, which is the hard part. The result would be a journal profile the
   write-up is held against, saying where it does not fit; it never rewrites the author's text. Belongs with
   [232](docs/experiments/232-terms-looked-up-and-appraised.md#literature-as-data-a-direction-2026-11-29): a publishing
   charge is one of the inequalities that direction measures.
   **Curated in a repository of their own** (the practitioner, the same day: *"We can curate those requirements in a
   repo so they are readily accessible from FW"*, and *"Hopefully this way we can decrease the friction for open science
   publishing."*). As census-tables is: each journal's profile with its sources and licence, pinned by commit and digest
   in Fieldwork, read offline once fetched; and reviewed on a schedule, with the date last checked in each profile,
   since author guidelines change. Where the repository lives, and creating it, are asked first.
   **Added 2026-12-12, unbatched: Zenodo deposits from collaborative projects** (the practitioner, having opened a
   Zenodo account and asked whether it has version control, then: *"We have collaborative projects in GitHub which we
   can use for a use case but we add this to TODO for the future, unbatched for now."*). Zenodo keeps versions, not
   history: each published version is fixed and has its own DOI, one concept DOI names them all, and a GitHub
   repository linked to it is archived at each release. Uses discussed, none decided: a collaborative project's
   repository deposited at a release as its reproducibility package (the open-science inventory's "a project's
   persistent identifier", not built); citable releases of Fieldwork and its sibling repositories; derived open data
   and teaching material in [the community](https://zenodo.org/communities/fieldwork). Already in use: examples read
   data from Zenodo records ([170](docs/experiments/170-a-table-fetched-at-open.md)). Bounds when it is taken up: no
   personal or sensitive data (the Uganda key-populations project stays off public sites); non-commercial files apart
   from share-alike ones; data whose terms forbid republishing stays fetched from its source; every deposit asked
   first; tried on sandbox.zenodo.org before the real site.
   **Now experiment [234](docs/experiments/234-journal-requirements-as-a-fetch.md)** (the practitioner, the same day:
   *"can we curate enough of those requirements to make requirements look up as easy as a fetch?"*).

### 28. The 1854 map under the John Snow example

28. **The 1854 map under the John Snow example** (the practitioner, 2026-11-11: *"For John Snow built in example can we
   look for an 1854 map of Soho district?"*). After the items already ordered (the stale-text sweep, the census
   comparison, MERS). Found by search, none opened yet and every licence to confirm on its page:
   **Snow's own map** (December 1854, printed 1855; Wikimedia Commons, Snow-cholera-map-1.jpg, public domain), the
   first choice: Robin Wilson's digitised deaths and pumps were taken from it, so the points should fall on their own
   houses, the check Hagelloch's 1824 sheet passed; **Edmund Cooper's map** for the Metropolitan Commission of Sewers
   (September 1854, the base Snow drew on, with house numbers and sewers), no open scan found yet, to look for in the
   Snow Online Companion (MSU) and the Wellcome Collection; **Stanford's Library Map of London** (1862; David Rumsey's
   georeferenced sheets are the 1877 edition), licence unclear and probably not open. The Ordnance Survey's 1848-50
   large-scale London plans would be the surveyed ideal; no open scan found (NLS georeferences only 1893-96). Placed by
   hand with the georeferencing widget (201), as Hagelloch's sheet was; one of 26's kinds of sheet, a town plan with
   no grid. Asks before downloading, with the size. Where it lives follows item 7: the built-in Snow example earns a
   repository or retires.

### 29. An agent-based model in the browser, checked against Starsim

29. **An agent-based model in the browser, checked against Starsim: the spike for 199, after MERS**
   ([199](docs/experiments/199-an-agent-based-model-in-the-browser.md); the practitioner, 2026-11-10: *"For 199 if we
   do a spike for ABM what would that be?"*, then 2026-11-11: *"Let's do it after MERS"*). TB natural history only, at
   the Gaborone model's rates, on Old Naledi's homes; weekly counts from a recorded seed, held against Starsim by
   run-to-run spread; the browser's limit measured; about a day. Proposed 2026-11-10 and left unrecorded for a day,
   found when the practitioner asked when the spike was.
   **2026-11-17: moved ahead of MERS by the practitioner and run on Hagelloch's measles instead (*"Measles, Hagelloch
   188"*): yes.** Same tables natively and in WebAssembly; agreement with Starsim 3.7.4 within run-to-run spread over
   500 runs each; 188 children 1 ms a run, 940,000 3.3 s. Next, the practitioner's to choose: periods from an open
   source, the Starsim script into the Validation Lab, a widget to run it, or a comparison with the recorded curve.

### 30. A heat stress worked example on real data

30. **A heat stress worked example on real data, replacing the heat example** (the practitioner, 2026-11-11: *"We will
   replace heat stress with a worked example, with real data so this needs a TODO so we can do the research."*). The
   synthetic heat example retires in the Old Naledi pass (docs/audits/old-naledi-audit.md). Research first, open
   evidence only: a heat event with published health outcomes (deaths, emergency visits or calls) by place and day,
   openly licensed; temperature or heat index for the same places and days; the population at risk; and any
   published cooling-centre or outreach locations. Then a worked example in its own repository, its rules written
   as declared rules in Apply ruleset, with no bespoke ruleset code.

### 31. Syndromic surveillance: an aberration in a count over time

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): The NSSP re-scope is done (experiment 228, lab check 54). Left: 206's open questions.*

31. **Built: Detect unusual counts (0.159.0, [228](docs/experiments/228-detect-unusual-counts.md), lab check 53 in
   0.162.0) and the syndromic worked example (0.160.0, charted in 0.162.0).** Left: 206's open questions (below, the
   threads), and the NSSP re-scope. ~~**Syndromic surveillance: an aberration in a count over time**~~ ([206](docs/experiments/206-syndromic-surveillance-aberration-detection.md);
   the practitioner, 2026-11-11: *"We can add 206 to our TODO list."*). Not placed in the order yet. First, the check
   that may need nothing built: whether Apply ruleset's previous-row value can read a value computed in the same step,
   which would let EWMA and CUSUM be written as rules (option E). **Then, preferred (the practitioner: *"Can we modify
   ruleset to read previous rows?"*): option F**, Apply ruleset reading a window of earlier periods (mean, sd, sum, min,
   max over the last *k*, after a guard band), so EARS C1–C3 are rules too. Otherwise, closest step first: baseline columns on Cases
   by period for window methods (A), expected counts from Regression for Farrington-style models (C), a new step only if
   neither carries it (B), an aberration view in Chart (D). Open for the practitioner: which methods first; the New
   York daily emergency-visit series as the first test bed; whether reading a syndromic feed as published is in scope.

### 32. Geoprivacy as worked examples of its own

32. **Geoprivacy as worked examples of its own, with map encryption ported to Fieldwork** (the practitioner, 2026-11-12:
   *"We may have to spin off the geoprivacy workflows on their own as geoprivacy worked examples which would include map
   encryption which we haven't ported yet to FW."*). Out of the John Snow project: moving points (donut geomasking, and how
   far the centre shifts) and counting by H3 cell, one question each, then map encryption from the geoprivacy notebooks
   (git.cdc.gov/jupyterlite/2026-Map-Encryption-Library), which needs an experiment record and its admission review
   before any widget. Until then `snow-geoprivacy` stays in the John Snow project, last ([210](docs/experiments/210-proposing-a-chart-or-a-map-from-the-data.md)).
   **Added 2026-12-20** (the practitioner, *"Yes to TODO entries"*, after asking whether the displacement matrix used
   k-anonymity: it does not; its figure is a spatial k counted against the other cases, not against the people around
   them):
   (a) **Spatial k-anonymity against a population layer**: for each moved point, how many households or residents lie
   nearer it than its true location, as the geomasking literature counts it. Needs an address or population layer for
   the study area, which the John Snow example does not hold; the 1854 buildings are a candidate. The manual says
   meanwhile that spatial k is not k-anonymity.
   (b) **Re-identification by reverse geomask**, as the PHI-Case-Studies notebook NB01 tests it (cells 20 to 36): each
   moved point masked again from where it lies, for a number of tries, and counted re-identified when a try lands within
   a set distance of its original. Its rate and effort over band widths, as NB02 plots them.
   (c) **Done 2026-12-20, donut_geomask 0.10.0**: the donut draws its moves as NB01's map does (the practitioner: *"The key
   gap ... is showing the donut inner and outer band of donut and the directed line from original point to displaced
   point. The displacement also carries the bearing in degrees."*; the lines drawn by the donut itself, chosen over a link
   kept on the moved points): Preview, the Result's **Draw the moves**, and Show me how on six homes; and
   `snow-geoprivacy` gains the displacement matrix on the 250 death addresses. **Done 2026-12-20:** gallery entries 50
   and 51 are drawn from `snow-geoprivacy`'s own 250 death addresses, not from the six made-up homes they were drawn
   from when this was written, which is what the practitioner's rule requires -- the gallery compiles the worked
   examples' figures. example-charts' README says what they do not establish: they count addresses, not the people
   living at them, and the seed is published.
   **Found on the way, 2026-12-20:** every Chart over a table's own values wrote `fw:chartMeasureKind "value"`, which the
   receipt's shape did not allow; the displacement matrix was the first such chart a test audited against the shapes
   (`tests/geoprivacy.test.mjs`, failing). `"value"` is now declared and allowed. Not done: a banded chart writes
   `band-difference-of-<kind>`, also outside the shape, and no test audits one.
   (d) **Radii drawn per point, as the case-study notebooks do** (agreed 2026-12-20, for the next batch). The
   PHI-Case-Studies geoprivacy notebooks (NB01 cell 24, NB02 cell 12) draw each point's inner radius from one range
   (50–60 m) and its outer radius from another (200–350 m, or 250–350 m), and keep the radii each point got
   (`gmBANDlo`, `gmBANDhi`) with its bearing and distance. Our donut uses one inner and one outer radius for every
   point, so anyone who knows the band knows the ring each original point sits in. To build:
   - an option to draw each point's inner and outer radius from a range, the seed still deciding every draw, written
     in the receipt as the two ranges;
   - a separate output marked PRIVATE with each point's radii, bearing and distance, never on the moved points
     shared, since a moved point with its bearing and distance gives back the original exactly;
   - a John Snow run with the notebooks' ranges beside the present 50–125 m band, and the example's reference to name
     the notebook it follows;
   - a lab check, by PR, on the spread of radii and distances against the notebooks' rule;
   - the manual page rewritten where it describes the ring as one least and one most distance (What it does, How the
     distance is drawn, Seeing the moves), the limit added 2026-12-20 under What it will not do removed, a History
     entry, and Show me how to say the band is drawn per point when it is.
   NB02's sweep of re-identification tries (10–19) and of the distance that counts as found again (3–29 m) belongs to
   (b), not here.

### 33. Each worked example retold in Python notebooks

33. **Each worked example retold in Python notebooks, for validation and pedagogy: after the items above**
   ([217](docs/experiments/217-worked-examples-as-python-notebooks.md); the practitioner, 2026-11-15: *"This is not a
   generator problem but a set of notebooks we sculpt down to prose. It boils down to two things. Validation and
   pedagogy."*, then *"this is a TODO item. After the others. And an experiment too."*). Hand-written per example, in
   a `notebooks/` folder in the example's own repo, shaped on the PHI-Case-Studies John Snow series; the prose drafted
   as Markdown for the practitioner to edit; each closes by setting its numbers beside Fieldwork's, and the lab lists
   that check. Oswego first, then Salmonella.

### 34. What a two-by-two says of itself

34. **What a two-by-two says of itself: its arithmetic readings as facts, interpretation left to authored notes**
   (the practitioner, 2026-11-15, on Salmonella's melon
   table: *"unless the ontology can help structure the interpretation"*, then *"Yes"* to both). The step states what
   follows from its cells (interval above, below or across 1; a zero cell, no ratio; a cell of 1 or 2, unstable), never
   which exposure is the vehicle. Salmonella's interpretation goes in as authored notes now. A widget improvement, not an
   experiment (the practitioner, 2026-11-15: *"218 should also not be an experiment it's widget improvement"*); the plan:
   - **The step states:** the interval wholly above 1, wholly below it, or across it; a cell of 0, so no ratio (today the
     cell says "unknown" and nothing says why); a cell of 1 or 2, unstable; several exposures with no correction for the
     number of comparisons, and odds ratios only for the declared design (both said today). **The practitioner states,
     as authored notes:** which exposure is the likely vehicle, exposures that go together, what confirmed the vehicle
     beyond the table, crude here and adjusted elsewhere. No exposure is named, ranked or highlighted, as experiment 161
     decided for the table itself.
   - **To decide:** whether "unstable" at 1 or 2 is stated, or the smallest cell given and the reader left to judge;
     where a reading appears (a column per row, a line in the Notes table note, or both); reading classes in `fw:` so a
     SHACL shape can check that no ratio is reported over a zero cell, reusing STATO or OBCS terms where one means the same.
   - **Checked on:** Salmonella's matched panel table (Galia wholly above 1, 4.02 to 60.6; the other melons b = 0, no
     ratio; cantaloupe b = 1, unstable); Oswego's menu (vanilla ice cream wholly above 1).
   - **To watch with a trainee:** whether, with the readings beside the table, they still reason to the vehicle
     themselves or read the readings as the answer. Not established by any reading: that an exposure caused illness, or
     that the readings are complete.

### 35. Lycoming's 1943 sheets under Oswego's map

35. **Lycoming's 1943 sheets under Oswego's map, through Fieldwork's own widgets: next, ahead of NYC, Sierra Leone and
   the ABM spike** (the practitioner, 2026-11-15: *"Do we have a 1940 map of Lycoming?"*, *"Yes download"*, *"I want
   this process to use as much of the built in infrastructure FW has already with some enhancements"*, and *"Yes,
   next"*). USGS 1:31,680 *Oswego East, NY, 1943* and *West of Texas, NY, 1943*, public domain, polyconic on NAD27.
   Found on the way: **Oswego East's GeoTIFF tags place it 652 m east-west off its printed corners** (244 pixels at
   both the north-east and south-west corners, under 2 vertically); West of Texas is exact; at the seam the road through
   Lycoming steps 40 to 50 m. Known gaps in existing widgets, closed in this order, no new widget:
   (1) **Georeferenced map image reads a GeoTIFF**: a picture told from a values raster by its tags (colour bands,
   8-bit), its projection read with proj4 (polyconic, transverse Mercator and the like), redrawn north-up over the study
   area only; (2) **it opens on the file's own placement, its printed corners marked**, so a misplacement shows on sight
   in the existing preview over today's map; (3) **a shift-only fit** among the placement models, for tags that are
   only offset, both placements kept in the record; (4) **Map takes several ground inputs**, as it takes several point
   layers. With them, Raster input names a picture and points to Georeferenced map image. Then Lycoming ships in the
   Oswego repository with both sheets and junction guides, as Hagelloch's 1824 sheet does, each sheet matched to
   today's junctions so the seam is settled by evidence. Still a separate question: (b) a step that finds a historical
   map for the study area from an open catalogue, which would need an experiment record first. **Enhancements (1) to (4) built 2026-11-15** (0.125.0; experiment 201, dated section); Lycoming's sheets in the
   Oswego repository next.

### GHS-POP over DR Congo is refused: 8-byte cells (found 2026-11-19; streaming decided the same day)

**Built 2026-11-19:** Raster input 0.13.0 keeps a reduced copy past the limit; Sample a raster 0.8.0 reads the full
window in strips (kernel/src/zonal.rs), equal to the in-memory totals on a small raster. On DR Congo in Node.js: the copy
6.3 s, 240 districts with exact medians 20.7 s, 1.2 GB at most, 109.1 million people. Left: the same in a browser tab
through the dialog (the practitioner's run of the example), and by range from the JRC.

The population rasters example over DR Congo: GHS-POP's window is about 519 million cells of 8 bytes, 4.2 GB, past
the 2.1 GB a tab decodes (`raster-decode-bytes`). WorldPop's, 4 bytes a cell, fits. Options put to the practitioner:
hold GHS-POP's cells as 4-byte numbers, stated (7 significant figures a cell; totals still summed in 8 bytes);
split the window into pieces (no value changed, but every raster step assumes one array, and about 4 GB a tab); or
GHS-POP over a province in the example. Then asked whether rasters could be processed in Rust, the practitioner
chose **streaming** (*"Start streaming"*): zonal sums and sampling read the raster block by block in the Rust kernel
and never hold the whole window, so no value is narrowed. The 4-byte option is not pursued. Cost to settle in the
design: a streamed raster is read again from its source at each run, where today the clipped window is kept.

### WebGPU as an accelerator, never a requirement ([225](docs/experiments/225-webgpu-as-an-accelerator.md), asked 2026-11-19)

The practitioner: *"I think we should push WebGPU so when the need arrives, which is foreseeable, we are prepared."*
Placed after raster streaming (the practitioner: *"Agree with WebGPU order"*), which will show whether summing a
raster's cells is bound by arithmetic or by reading. The spike: where WebGPU is offered (the gate's headless Chromium
included), a density surface in the Rust kernel and in WGSL compared cell by cell, and the fallback.

### DHIS2 as a table source, with a test server in Docker (asked 2026-11-19, widened 2026-11-20)

The practitioner: *"Can we also test connection with the public test DHIS2 instance, add as a TODO item."* DHIS2 runs
public demonstration servers (play.dhis2.org) with published demonstration accounts. To find out, before anything is
built:

- **What a signed-in read returns**: organisation units with their geometry (a polygon layer), and data values or
  analytics by unit and period (a table), at the size a district needs.
- **How a person signs in**: a personal access token held in Credentials, as GitHub's is, not a password.

Signing in to the demonstration server is the practitioner's step: its address is not a development or test host by
the rules this assistant follows, so the assistant does not type its demonstration password. Nothing downloaded without
asking.

**Measured 2026-11-20, headers only, no sign-in.** `play.dhis2.org` now redirects to `im.dhis2.org/public/instances`, a
JavaScript list of instances; `play.im.dhis2.org/dev` answers. Asked from `https://digital-twin-ph.github.io` and from
`http://localhost:4199`, its `/api/system/info` sent **no `Access-Control-Allow-Origin`**, on a GET and on the
preflight a browser sends before an `Authorization` header. So a Fieldwork page cannot read it: the demonstration
servers do not list Fieldwork's address. DHIS2 lists allowed addresses in its CORS whitelist (System Settings, Access),
which a server's administrator sets. A country's own server would have to add Fieldwork's address; on a demonstration
server that is an administrator's change, and it would not survive the server's reset. Not established: whether a
signed-in request differs (it should not, since the browser stops at the preflight), and which stable instances exist.
Raised with the practitioner the same day, for a DHIS2 tab in Tabular data beside Census tables.

**Widened 2026-11-20.** The practitioner: *"I asked about the public DHIS 2 instance as well because it is a source of
tabular data where countries have DHIS2 based surveillance"*, then *"Add DHIS2 to TODO including a docker test
server"*. In order:

1. **DHIS2's own export, through Your file.** DHIS2's Data Visualizer and pivot tables download CSV, which Tabular data
   already reads. Proposed for the Tabular data batch: a DHIS2 tab that says how to export, recognises the export's
   columns (data element, period, organisation unit) and proposes their descriptions, as the census tab does with its
   data dictionary. Works for any country, whitelisted or not.
3. **A connection to a DHIS2 server**, its own release: a personal access token held in Credentials, as GitHub's is;
   data sets, data elements, organisation units and periods listed; analytics read as a table and organisation units'
   geometry as a polygon layer. Tried against the Docker server first, then against a country's server whose
   administrator whitelists Fieldwork's address.

Not established: whether DHIS2's analytics API returns a district's data at a size a browser handles, which DHIS2
versions the countries in the worked examples run, and who could whitelist Fieldwork on a country's server.

**The Docker server, running 2026-11-20** (the practitioner: *"Yes to DHIS2 download"*; *"It's local ephemeral DHIS2 so you
can set credentials"*). In `digitaltwin-ph/dhis2-test/`, beside the repositories and in none of them: `compose.yml`
(DHIS2 `dhis2/core:2.41.11.0` and `ghcr.io/baosystems/postgis:16-3.5`, arm64; DHIS2 on `127.0.0.1:8080` only, the
database not exposed), `db/dhis2-db-sierra-leone.sql.gz` (83,750,076 bytes, sha256 `1dc1a75e…cb61110`, from
databases.dhis2.org/sierra-leone/2.41.11), and `setup.sh`, which replaces the demo's published admin password with a
generated one, lists `http://localhost:4199`, `http://127.0.0.1:4199` and `http://localhost:4195` in the CORS
allowlist (`/api/configuration/corsAllowlist`, answered 204), and makes a personal access token; passwords and token
are in `dhis2-test/.secrets/`, never printed. **Measured:** the preflight from `http://localhost:4199` with an
`Authorization` header is allowed, and a read with the token returns version 2.41.11 with
`Access-Control-Allow-Origin: http://localhost:4199`. So a Fieldwork page can call this DHIS2.

What the Sierra Leone database holds for vaccine-preventable diseases, counted in it: IDSR Weekly (plague, malaria,
cholera, measles, yellow fever; 12,803 weekly values each for measles and yellow fever, December 2024 to December 2026,
368 organisation units), monthly Morbidity new cases (measles 4,322 values, yellow fever 246, neonatal tetanus 146, AFP
64; 2025 to 2026), and measles doses given (48,213 values, 2016 to September 2026). Its dates run to the end of 2026, so
DHIS2 regenerates the demonstration data; it is not a country's reporting. **No case-based VPD program, and nothing for
diphtheria or pertussis**: those would be generated here and marked synthetic, if wanted. Two traps recorded in
`setup.sh`: Postgres answers a socket health check while it is still restoring the dump, so the check is over TCP; and
DHIS2 answers 202 to a password change, so the new password is saved before it is set.

### From Nigeria, 2026-11-02 ([162](docs/experiments/162-polygons-are-records.md))

- **Boundary selection has no "select all", and hangs without refusing past one extent's budget.** It also
  said 773 units when 774 were selected.
- **Uncertainty does not reach a map or a rule.** A table holds one value per row.
- **The priority map shows a value key beside the class key.** A change map wants a diverging scale at zero.
- **A rule's layer note still reads "Values on the study area".**

### PMTiles on the map ([163](docs/experiments/163-tiles-from-a-saved-spec.md))

Next: fetch from Source Cooperative in a real browser, and measure a Nigeria extract. Then the import on
`map_output`, exercised by Nigeria. The note in "where PMTiles is the other offline-capable candidate"
that MapLibre would be a new dependency is out of date.

### Nigeria: 20 years and campaigns

The example covers 2005 to 2024. A year slider on the interactive map is designed and not built: classes must
be fixed across all years, or a frame hides the trend. **Frames are built** ("What changed from 2005 to 2024?" plays
each year); whether its classes hold across the years is not checked (audit, 2026-12-01). WHO's measles-rubella campaign records are at
`xmart-api-public.who.int/WIISE/V_SIA_MAIN_MR`, 24 for Nigeria, national with free-text areas. WHO's data
terms allow public-health reuse with attribution but not alteration, and no text names this API. Campaigns
are not model inputs, and values are by birth cohort, so a campaign must not be read as a step in its year.
No open LGA source was found; NBS PMCCS 2018 and IPCCS 2024 give state coverage.

### Nowhere to record a hypothesis as a hypothesis

Found 2026-11-02, reading the Nigeria specification. A note can hold the words, but nothing separates
"this generated a question" from "this found something", and a machined sentence can read as a finding.
Machined notes already carry a role (`fn:'limitation'`), so this may be a role and not a structure; the
notes code is not read yet. Possibly an evidence kernel matter. Let Oswego and Nigeria show what it needs.

### Found building Oswego, 2026-11-02 ([160](docs/experiments/160-a-line-list-reaches-a-two-by-two.md))

- **Done for Oswego** (Two-by-two's several exposures, one row each); **Stegen not started** (audit, 2026-12-01).
  **Design *Attack rates by exposure* against Oswego and Stegen together**, decided 2026-11-02, so it
  is not fitted to one example. Stegen 1998: 291 people, 103 cases, 14 exposures, `0`/`1` with both
  `NA` and `9` for missing, portions eaten, and tiramisu at 18.31 with several desserts above 2, so
  overlap between exposures is visible. In `reconhub/learn`. First check its licence, MIT on the
  repository and CC-BY 4.0 on the page, and the original outbreak report.
- **The Thai sports-day outbreak, 1990, as a later example.** `Outbreak` in `epiDisplay`: 1,094
  people, four exposures, eclair pieces as dose, `9`, `80` and `90` as missing or uncertain codes.
  GPL (>= 2), and the catalog notes GPL data can be held and not transformed, so settle the terms
  first or work from the 1995 paper it cites.
- **The two-by-two mapping dialog is disabled before a run and does not say why**, when a step sits
  upstream. Directly on a table it works. The Inspector's fields use `upstreamKeyValues`; the dialog
  uses `tableOnPort`.
- **Tidy overlaps unconnected nodes**, covering a port so a drag misses.
- **`table_output` labels a port "Point data undefined".**
- **Y and N read badly in the sentence:** "Y against N: 79.630% Y against 14.286%". The values are
  the file's, so any fix must not relabel them silently.
- **A line list must name a numeric value column it does not use.** Oswego uses `Age`.
- **`group_table`'s palette line and title still say it adds up**, now that it can count.

### Brazil: temperature and vegetation on a map (asked 2026-11-06)

The practitioner, 2026-11-06: *"And can we view the temperature and vegetation profiles on a map?"* After the lag
workflow (experiment 180):

- **Temperature, with what exists:** the sampler's table, Terra daytime, into Join a table to the study area on
  `municipio`, with `period_start` as the frames, and a map that steps through the 8-day periods. A workflow in the
  example, played back live.
- **Vegetation has a reader** (0.149.0, 2026-11-18): MODIS NDVI and EVI from `modis-13Q1-061`, 250 m, 16-day. Default
  rule: pixel reliability 0 or 1, from the file's own legend; kept by the practitioner, 2026-11-19 (*"Current for NDVI"*). Not yet in the Brazil
  example's workflows.

### Comprehensibility: five known problems, actionable now (2026-11-07)

**The umbrella.** The practitioner: *"Overall FW is not minimalist. It has a very complex interface that can be
streamlined to reduce the interface friction."* The items below are its parts. Its measure is the audit's count of
visible controls and words per screen, which should fall as each item lands. Item 0 raised every word to a readable
size on 2026-11-07, and that made the crowding plain: tabs and header wrap, and the note dialog's writing box falls
below the fold. And the aim, in the practitioner's words: *"A pleasing interface is enticing to use."*

The practitioner's overall sense of the interface, recorded in
[184](docs/experiments/184-heuristic-evaluation-in-the-lab.md) as its lenses, then: *"The above are already known and
actionable."* So these are work, not candidates waiting on the rating. Each closes on a measurement taken before and
after, in the browser, so a cut is seen rather than claimed.

7. **Fewer worked examples, each high quality and downloadable.** The practitioner: *"We can also declutter our worked
   examples. Better to have fewer high quality ones and make all of them downloadable."* Counted 2026-11-07: 13
   projects, 42 workflows — 7 built into the application (Heat outreach, Old Naledi, Spatial coverage, 1854 Cholera in
   London, Manila coastal, Rulesets, Hagelloch 1861; 12 workflows), none downloadable; and 6 in the catalog, each its
   own repository pinned by digest (30 workflows). Two separate Snow projects. **The bar an example keeps its place by**:
   real, openly licensed data stated in its provenance; a manual that plays back from an empty canvas; its numbers
   checked in the Validation Lab; a written-up Notes tab; downloadable as its own repository. Each built-in example
   earns a repository or retires — outright, under the rule that no outside user depends on it yet — at the
   practitioner's decision, listed against the bar. Measure: examples meeting every part of the bar, of all shown.
1. **Design explanation on screen.** Sort each surface's visible text into instruction, status and design explanation;
   move the third to the manual or the record. Start with the header subtitle, the Notes tab heading, the Inspector's
   step cards, and labels that are this project's terms (*machined*, *derived*, *authored*, *N3 & evidence*).
   Measure: words of design explanation per surface, before and after, extending `validate-inspector-prose`.
   **Moved up, after 18** (the practitioner, 2026-11-11, on the heat example's caption showing in Hagelloch: *"There's
   probably a lot of stale text lying around and I still see a lot of unnecessary commentary in the FW UI"*). Stale
   text is a second class beside design explanation: words true of another example or an earlier version. The heat
   captions were the fallback for every workflow with none of its own (fixed 0.95.0,
   tests/no-borrowed-captions.browser.mjs). The sweep: every string the interface shows, inventoried by surface, each
   marked instruction, status, design explanation or stale; the stale removed, the explanation moved to the manual.
   The built-in example captions in `src/app.ts` (blank, raster, Snow, Old Naledi, heat) are the next to read: the
   built-ins are themselves under item 7's bar.
   **And opportunistically, always** (the practitioner, 2026-11-11: *"The UI should be intuitive enough that it does not
   need commentary text. Commentary text about design belongs in design documents not the UI. Let's be opportunistic
   with taking them out like when we standardize widgets when we touch them."*): any surface touched loses its design
   commentary and stale text in the same pass, as a widget touched moves to 186's standard.
   **First pass, 0.202.0 (2026-11-26):** the header-to-Notes surfaces read. Removed as design explanation: the project
   bar's tagline, the N3 & evidence tab's "facts → rules → inference" line, the Notes tab's paragraph on note kinds,
   "GeoJSON → N3" on Study area's card; rewritten as stale: the empty Results panel (retired visual output nodes) and
   Play back the build's tooltip (the reveal rule); the Inspector's subtitle lost the internal id; and "Research
   workspace" left the header, on the practitioner's word (the name and the PROTOTYPE tag stay). **Left, for the
   practitioner:** the glossary's own words on screen (*machined*, *derived*, *authored* in the Notes counts and
   cards; the *N3 & evidence* tab), which the naming review holds; and the built-in example captions, already gone (removed
   2026-11-11, `src/app.ts`), so nothing was left to read there. **Second pass, 0.203.0 (2026-11-27):** the empty
   canvas says the other widgets appear once a source is on it; the table filter, the map legend's default, the
   new-project notice and the Ontology link's tooltip rewritten. **Measured** by `npm run measure:prose`, a report, not a
   gate: design-vocabulary strings 3 (42 words) at 0.201.0, 2 (21) at 0.202.0, 1 (10) now, the Ontology link's name.
   A source scan of index.html, the Notes tab and app.ts, code fragments set aside (so the Notes tab's assembled note
   kinds go uncounted); the Inspector stays with `validate-inspector-prose`. Measuring rendered text, per state, in a
   browser is the stronger form, not built.
3. **One standard Inspector; what a widget does goes in its configuration dialog.** The practitioner, 2026-11-07:
   *"The more predictable Inspector looks and behaves the less cognitive overload and dissonance we have."* And:
   *"There are Inspector configuration items that should simply be standard and the function specific ones go in the
   modal dialog."* With: *"We need to have consistent language and behavior for Inspector based port actions."* So
   every Inspector shows the same sections, in the same order, worded the same — name, **Inputs** (one list per input:
   "Not connected", then every step that can feed it), the manual, evidence, version, actions — and nothing else; each
   widget's own settings move into its configuration dialog. Started 2026-11-07 (0.45.0): the shared Inputs section, on
   every step without its own list, and Mean center, Point comparison, Privacy and Catchments moved onto it. **Nine
   widgets still carry their own port lists** (Polygon layer, Table, Relate, Rate, Chart ×2, Reproject, Raster, the
   reasoning chart) with four different wordings; moving them one by one broke ten tests on 2026-11-07 because several
   do more than connect, so they move with the dialog work, designed as one piece in an experiment. Also remove stale
   controls: for each control, does changing it change the step's settings or result? Measure: Inspectors that match
   the standard, of 70; controls that change nothing.

5. **Spatial steps as black boxes.** A spatial operation shows what it changed, before and after, as table steps do:
   inputs, the operation's outline, what was kept or cut, animated where it helps. Start with Clip polygons. Measure:
   widgets that show what they changed, of those that change something.
6. **What to do next, from the ontology.** The practitioner: *"We have play back build which is useful for replaying
   workflows but none exists for widget use. Like what's the first thing to do."* Then: *"I think the steps is where
   the widget ontology will help because it can constrain what's next."* Measured 2026-11-07: each widget's release
   file declares its ports (inputs, which are optional, the output), but `ontology/widgets.ttl` carries only label,
   manual and figure section, and **all 70 current releases leave `shaclShapes` empty**: no widget's required settings
   are declared anywhere but in code. So: (a) generate each widget's ports into `widgets.ttl` from its release; (b)
   write a SHACL shape per widget for its required settings, into the slot the release already has; (c) N3 rules over a
   workflow's facts and those declarations name the one next step and why (connect an X here, and what produces X;
   choose this setting; run; what accepts this output), shown in the Inspector and feeding the palette. A per-widget
   "Show me" replays that widget's steps from a worked example; today the example manuals exercise 16 of 70 widgets.
   Measure: widgets whose next step can be named from declarations alone, of 70. A widget that cannot be declared
   cleanly is a port or Inspector problem (items 3 and 4).

### From Claude Design, 2026-11-26: the palette, the Inspector, the canvas and the outputs

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): The Inspector subtitle no longer prints `n.id`; 57 of 62 live widgets are now in `STANDARD_INSPECTOR`. The 0.220 changes date to 2026-12-08.*

The four sections below were written on 2026-11-26 in a Claude Design session, on the branch
`equations-and-the-projects-write-up`, which is based on 0.168.0 and was never merged. They are copied here as written,
on the practitioner's word the same day: *"Yes do that instead of merge"*; the audit they point to is copied to
[docs/audits/outputs-on-screen-audit.md](docs/audits/outputs-on-screen-audit.md). They belong with
[Comprehensibility](#comprehensibility-five-known-problems-actionable-now-2026-11-07) and are ordered with it.

**Checked against 0.202.0 the same day, from the code:** still so: the Inspector's subtitle prints `n.id`, Study
design is not in `STANDARD_INSPECTOR`, the canvas stops at 510 px tall, every table's filter reads "Name, evidence, or
service…", the map legend's defaults include "Cooling center", the palette hides search below 530 px, and the empty
canvas still reads only "Click to add. Connect matching ports." Changed since: `STANDARD_INSPECTOR` now holds 45
widgets, not 33, so the Inspector's finding 2 counts are out of date.

#### The palette, read from the code (2026-11-26), not yet ordered

Eight findings, from drawing the Node library on a Design canvas at its real width and order. **Read from the code,
not observed:** whether any of them gets in a practitioner's way is not known. Belongs under
[Comprehensibility](#comprehensibility-five-known-problems-actionable-now-2026-11-07).

1. **Long names wrap.** The column is 205 px, 175 px below 1,150 px of window, 155 px below 850 px (`styles.css`,
   `.studio`). "Sample a raster at points or over areas" and "Relate a column from another table" take two or three
   lines.
3. **Uneven groups.** Spatial operations holds 20 of 51; Comparisons and checks and Semantic reasoning one each;
   Micro-workflows none, so it never shows. The planned retirements (51 to about 41, under [Urgent](#urgent)) change
   these counts.
4. **Shared icons.** 51 widgets use 33 icons, and 30 share theirs with at least one other. ▦ is Point data, Raster
   input, Georeferenced map image, Point grid, Reachable corridor and Cases by period; ⋈ is Apply ruleset and both table
   joins.
5. **Colour carries little.** 34 of 51 are teal. Blue marks sources and also Reproject points, in Spatial operations.
   Deduplicate records and Apply ruleset share purple across two groups. Amber is only Space-time scan.
7. **No search and no groups at phone width.** Below 530 px the search box and group headings are hidden and all 51
   entries sit in one sideways-scrolling row. *The search box shows since 2026-12-07 (0.220); the groups are still
   hidden.*
8. **Search matches text that is not shown.** The filter reads title and description; only the title is displayed, so
   a match on the description lists a widget with no visible reason.

Still open from 2026-10-26, and drawn on the same canvas: the empty canvas says nothing about more widgets appearing
once an input is placed (under [Urgent](#urgent), *"The input-stage palette looks like a palette that failed to
load"*). `index.html` still reads only "Click to add. Connect matching ports."

#### The Inspector, read from the code (2026-11-26), not yet ordered

Six findings, from drawing Rate with a denominator's Inspector on the same Design canvas at its real width. **Read from
the code, not checked in the running app or with a practitioner.**

2. **Two panel shapes.** 33 of 51 live widgets are in `STANDARD_INSPECTOR` (Name, Inputs, Settings, Result, Learn and
   record); 18 draw their own, among them Mean center, Reproject points, Street network, Polygon layer, Voronoi
   catchments and Point grid. The [Inspector move](#urgent)'s batches C to E reduce the 18.
6. **Narrow, and below 850 px it leaves the canvas.** 292 px, 253 px below 1,150 px of window, 320 px above 1,600 px
   (`styles.css`, `.studio`); below 850 px it moves under the canvas at full width, away from the node being edited.

Missed when this section was written, found drawing the canvas: Duplicate and Remove node sit at the foot of every
Inspector, below Learn and record (`#duplicate-node`, `#delete-node`). See the next section's finding 6.

#### The workflow canvas and its menus, read from the code (2026-11-26), not yet ordered

Six findings, from drawing the workbench at 1,440 px on the same Design canvas. The canvas has no right-click menu and
no menu on a node; its menus are the four bars above it and the zoom controls on it. **Read from the code, not checked
in the running app or with a practitioner.** Findings 1 and 2 belong with
[Comprehensibility](#comprehensibility-five-known-problems-actionable-now-2026-11-07), which already records that the
tabs and header wrap.

1. **28 controls above the canvas.** 5 in the header, 4 in the project bar, 9 in the project and workflow bar
   (`.example-bar`), 10 in the canvas toolbar. Estimated from the CSS, not measured: the canvas starts about 270 px
   down the window.
2. **One bar switches, creates and deletes.** `.example-bar` holds both selects, Reset example, New project, Add
   workflow, Delete workflow, From a template…, New empty canvas and Play back the build; Delete workflow sits between
   two create buttons. A project can also be started from the Project tab (`#project-new`) and the blank canvas
   (`#blank-project`).
3. **Run is far from what it runs.** `#run-button` is in the project bar beside Import, Credentials and Back up; the
   canvas's state, "Ready to run" (`#workflow-state`), is in the canvas toolbar.
4. **The canvas does not grow with the window.** `.canvas-view` has `max-height: 510px` (650 px above 1,600 px); at
   1,440 px wide that is 943 × 510 px.
5. **On 44 of 51 widgets the ports are unnamed until hovered.** Only the seven in `spatialPorts` (`src/canvas.tsx`:
   Map, Table, Chart, Raster input, Clip raster, Sample a raster, Join a table to the study area) draw a named row per
   input. On the rest a port is a dot whose `.handle-name` is at opacity 0 until hover (`build/canvas.css`), and shows
   the raw id, such as "records".
6. **A node's actions are not on the node.** Duplicate and Remove node are at the foot of the Inspector. On the canvas
   a selected node is removed by Backspace or Delete (`deleteKeyCode`), and nothing on screen says so. *Said under
   the two buttons since 2026-12-07 (0.220), in the text colour, as a connection's panel said it; that one was grey.*

#### Maps, charts and tables on screen (2026-11-26), not yet ordered

Eleven findings (O1 to O11) and a proposed figure frame shared by all three, in the
[outputs on screen audit](docs/audits/outputs-on-screen-audit.md), which also audits the proposal against itself.
Read from the code, not run or shown to a practitioner. **First to try, if any:** *What was counted* beside each
figure, the one new part. The audit writes three practitioner observations before the result. O5, O6 and O11

### Plain checks on a note, before any model (agreed 2026-11-07)

Asked whether a small language model could improve notes, the answer was: as a reader that asks questions at most,
never as a writer, and most of what it would catch needs no model. The practitioner: *"Agree with skills aspect and
reliability and hallucination re LLM use."* So no model now. The checks, each a finding on the note (flagged, never
refused), deterministic and offline:

- a note citing works with *whose words* unanswered;
- causal wording (*caused*, *proves*, *effect of*) in a note answering *what I make of them*, where overclaiming happens;
- a note answering *what the works say* that cites no work;
- *my words: one passage* citing more than one work.

A small model stays an idea: worth an experiment only if a question it asks leads a trainee to fix something these
checks miss, measured. Experiment 182 records how this arose, [183](docs/experiments/183-forms-of-a-note.md) the
five-form design these checks belong to; the manual page is `docs/surfaces/notes.md`.

### Next after Brazil: `example-2019-sierra-leone-measles` (asked 2026-11-06)

The practitioner, 2026-11-06: *"After Brazil I'd like you to take a look at a new example repo
example-2019-sierra-leone-measles. It has a barebones README and a CSV data file that I have not reviewed yet."*

Not opened yet. **Ordered after 188** by the practitioner, 2026-11-07, answering where it falls: *"after 188"*. So
it comes after Relate's standard dialog, 185, 187 and 188, and the high-contrast theme comes after it: *"High
contrast after Sierra Leone"*. The first pass is a review, not a build:

- Read the README and the CSV as data: columns as the file spells them, row count, keys, time and place coverage,
  missing values, anything the file says about itself.
- Find where the data came from and under what terms, before anything is committed beside it or redistributed: the
  NYC counts could not be, the Salmonella and Brazil data could.
- Examine the widgets against what the data asks for, before proposing any (*examine widgets before proposing*).
- **Test GeoNames as a source too.** The practitioner, the same day: *"We can also test if we can find the
  facilities in geonames.org"*. To check, not assumed: whether the Sierra Leone country file can be fetched without
  an account and from a browser (its search service needs a username), its terms as stated at source, and which of
  its feature codes are health facilities. Then how many of the file's names each source finds (GeoNames,
  OpenStreetMap, healthsites), alone and together, and where two sources place one facility far apart.
- Report findings to the practitioner, with what is not established, before building workflows.

### 36. A Validation Lab check for every widget that computes

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): Coverage is now 39 of 48 computing widgets checked, 9 awaiting, 13 with nothing to recompute, 1 blocked, of 62 live widgets. scikit-image is pinned in the lab (check 66).*

36. **The eleven widgets that owe the Validation Lab an independent check** (the practitioner, 2026-11-25: *"Lets
   make sure all analytical widgets get a validation lab notebook"*). The ledger already exists and is hand
   written, not derived: `widgets/check-coverage.json` sorts all 53 live widgets into **parity** (computes a value
   an independent implementation could recompute, so it owes a check), **none** (an input, a presentation, or a
   rule node whose conclusions are the reasoner's) and **blocked**. As of 2026-11-25: **31 covered, 11 awaiting, 10
   owe nothing, 1 blocked** (Find health facilities — it computes, but its input is a live external source that
   cannot be pinned to a fixture). `validate:check-coverage` already holds the line: every widget appears exactly
   once, a claimed check must exist in `parity.json`, and the awaiting count may only fall.
   **2026-12-01: two done** (0.211): Rate (lab check 57, against pandas) and Transmission chains (check 56, against
   networkx), both agreeing; nine await.

   The eleven, each with the implementation it would be read against: **Measure distance** (pyproj geodesic),
   **Rate with a denominator** (statsmodels, the same estimator Fieldwork declares), **Clip points to area**
   (shapely, boundary cases), **Network isochrone** and **Transmission chains** (networkx), **Point grid** (shapely
   and numpy), **Move points in a donut** (pyproj, displacement inside the annulus), **Point comparison**
   (geopandas), **Polygon layer** and **Line layer** (geopandas reading the same file — *read as published* is a
   checkable claim, which is why these owe a check although they compute no value), and **Travel time over ground**
   (`skimage.graph.MCP_Geometric`).

   **Not a file in a folder.** A check runs under `nbclient`, records a measured result with its sha256, names the
   external library *and* its version, and states a criterion it either meets or does not — `parity.json` keeps
   outcomes in the form *"maximum separation 6.70e-5 m over 9 points"*. Each is hand sculpted, as the worked-example
   notebooks are, and some will disagree with their reference, which is itself the finding.

   **Two things to settle before the last one.** Travel time over ground needs a new pin: scikit-image is not in
   `requirements-checks.txt`, and that widget's own reason names `MCP_Geometric` as the established reference, so
   adding it is the practitioner's call. And **seven of the eleven carry no reason** — only Clip points to area,
   Polygon layer, Line layer and Travel time over ground record what their check would establish. The file says
   that judgement "is the part a person has to make and defend in the reason", so it is written as each is taken,
   not left blank.

   Suggested order: Measure distance and Rate first — both have unambiguous references, and a rate ratio recomputed
   with the wrong estimator would agree about nothing.

### 37. CHMv2, a global tree canopy height map at 1 m, as a raster source (2026-12-14)

The practitioner, 2026-12-14, asked where [the article](https://www.nature.com/articles/s41597-026-07882-0) is useful in
Fieldwork, then *"Yes to CHMv2 - isn't it hosted on Zenodo?"*. **In 0.232** (the practitioner, 2026-12-14: *"Agree
with TODO we will put it in 0.232"*).

- **What it is.** Brandt et al. 2026, *Scientific Data*, CC BY 4.0. Heights are estimated from Vantor (Maxar) Vivid2
  satellite imagery, 2016 mosaic, by a model built on DINOv3 and trained on airborne laser scans. It is a model's
  estimate, to be said as one. Open copy of the paper: [arXiv:2603.06382](https://arxiv.org/abs/2603.06382).
- **Where it is.** [Zenodo record 20628959](https://doi.org/10.5281/zenodo.20628959) holds only a README; it points to
  the [AWS Open Data Registry](https://registry.opendata.aws/dataforgood-fb-forestsv2/): Cloud-Optimized GeoTIFFs and
  GeoJSON of observation dates in `s3://dataforgood-fb-data/forests/v2/global/dinov3_global_chm_v2_ml3/`, us-east-1,
  managed by Meta with WRI. A viewer on Earth Engine.
- **Uses, all through existing widgets** (Raster input, Clip raster, Sample raster, Contour lines): forest edge and
  gaps where people, bats and livestock meet (Ituri and North Kivu); forest-fringe malaria and shaded breeding sites;
  mangroves and coastal trees around Manila Bay, beside the sea-level example; shade and heat near Manila's hospitals;
  dense forest slowing travel on foot, beside the street network.
- **To check, not assumed:** whether the bucket answers a browser's byte-range requests (CORS), as cdn.proj.org does
  for EGM2008; the tile layout and the size of a clip for one study area; accuracy in tropical forest and on the
  Philippine coast, as the paper reports by biome; what the observation-date GeoJSON says for each place. Ask before
  downloading any file.
- **Checked 2026-12-15** (the practitioner: *"Proceed with CHMv2 download"*):
  - **A browser cannot read the bucket.** A range read answers 206 Partial Content, but no `Access-Control-Allow-Origin`
    comes back and a CORS preflight is refused 403. CHMv2 reaches Fieldwork only as a file someone downloads.
  - **The tiles:** zoom-10 quadkey tiles of about 39 km, each a Cloud-Optimized GeoTIFF of 32,768 × 32,768 cells at
    1.19 m in **Web Mercator (EPSG:3857)**, one byte of whole metres, a mask for no value, overviews to 512. 94 to 138 MB
    a tile for Manila, Surigao and Bunia. A window is cut from the bucket by GDAL reading only its blocks: coastal
    Manila (the sea-level example's box, 120.93–121.05° E, 14.52–14.68° N) spans four tiles and is 11,186 × 15,411
    cells, 23 MB, in 39 s. Heights 0 to 34 m, mean 1.2 m; 81.5% of cells are 0 m; 99.9% have a value.
  - **Raster input refuses it as published:** *"This raster needs reprojection: the prototype requires explicit WGS84
    / EPSG:4326."* A copy reprojected to EPSG:4326 by GDAL (nearest neighbour, 1.07 × 10⁻⁵°, a resampling) reads in
    1 s and applies in 2 s: a map copy of 1,870 × 2,493 cells, Sample a raster reading the full cells at each run.
    **Decided** (the practitioner, 2026-12-15: *"Raster reprojects"*), and **done in Raster input 0.20.0**: a Web
    Mercator file is read onto square cells of latitude and longitude, its rows counted from the equator, each cell the
    file's cell under its centre (tests/raster-web-mercator.test.mjs and .browser.mjs; lab check 74, against rasterio,
    10,320 cells, none differing). The Manila clip through the dialog, Chromium: read in 2.0 s, 11,186 × 14,913 on
    latitude and longitude from 11,186 × 15,411 in the file (498 rows, 3.2%, between centres); a window of 5,593 ×
    9,321 cells kept in 3.9 s, 208 MB as 4-byte cells from a file of one byte a cell.
  - **The dialog opens on WorldPop's population settings** for a step labelled *Tree canopy height*: a placement
    finding (UI friction), not yet acted on.
  - **Observation dates:** every part of the Manila box is dated 2019 in the tiles' metadata files (18.9–23.6 MB each).
    The paper: about 80% of the imagery from 2018 to 2020, not one 2016 mosaic as this item said.
  - **Accuracy:** the open copy reports MAE 3.0 m and R² 0.86 on its own lidar test set, 3.1 m against GEDI; **no
    figures by biome**, none for mangroves, cities, Southeast Asia or the Philippines. Heights are whole metres.
  - The clip and the four metadata files are kept outside any repository, for a worked use still to choose.

### 38. OpenHistoryMap as a basemap (2026-12-17)

The practitioner, 2026-12-17: *"What happened to trying out OpenHistoryMap basemap?"* **Nothing had: the name appears
nowhere in this repository, in `docs/directions.json`, in `docs/todo-history.md`, in any experiment or audit, or in any
transcript on this machine. It was raised somewhere that never reached the record, and nothing was tried.** Written down
here so it cannot be lost again.

- **Why it would matter.** `BASEMAP_CHOICES` (`src/basemaps.ts:20`) offers 14 grounds and every one of them is today's
  Earth. A historical ground is the thing the 1854 and 1855 cholera examples, item 28 and item 26 all want and none has:
  Snow's deaths are drawn over modern Soho, and the only historical ground Fieldwork can draw is a scanned plate carried
  as a map image and placed by hand (143, 201).
- **The question that decides everything else, before any work:** raster tiles or a vector style only. `src/basemaps.ts:16`
  records why — a raster basemap is baked into a static figure, so the figure carries its own ground and is
  reproducible; a vector style is a stylesheet and a static figure carries no renderer. Vector-only would mean the
  interactive map alone, like the three OpenFreeMap styles, and `VECTOR_BASEMAP_CHOICES` would carry it.
- **The rest to check, none of it looked up yet, open evidence only and asking before any download:** its tile terms and
  attribution; whether a ground can be asked for by year, which is what would make it worth more than a scan; what
  coverage exists for 1854 London and for the other examples' places; whether its tiles answer a browser's requests
  (CORS), the question CHMv2 failed on in item 37; and who keeps it, since a basemap that disappears takes every figure
  drawn on it with it.
- **Against it:** a georeferenced plate of the right year is the honest ground for a historical analysis, and a modern
  rendering of old geography is a model of the past, not a record of it. Whichever it turns out to be, the basemap must
  say which — the same rule the rest of this application is built on.

### 39. The recursive query, where the step is a chain (2026-12-17)

Came out of moving **As SQL** into Configure. The practitioner, looking at Hagelloch's *Each case's infector*: *"it's
actually the same table being joined, a recursive join, if I am not mistaken. That is worth teaching and becomes
valuable if the users / trainees come across a SQL-enabled data source."*

**It is a self-join, and the distinction is the teachable part.** `first` and `second` are both
`"188 measles cases, one per child"`, matched `first."infector" = second."case_ID"`: one hop, each child and the child
who infected them. A **recursive** join is `WITH RECURSIVE`, the output fed back in until it stops — child, infector,
their infector, and on.

**And the same workflow already computes the recursive case, with no As SQL at all.** *Transmission chains*
(`transmission_chains`) gives each child its chain, generation, offspring and chain size. It lives in
`src/outbreak-steps-ui.ts`, which never calls `sqlSectionBody`, so the one step whose query would actually teach
recursion shows none.

**To do:** a `WITH RECURSIVE` As SQL for Transmission chains, in a Configure tab as Relate now has, run there against
the step's own table. Two reasons, both the practitioner's: a trainee who meets a SQL-enabled data source will meet
recursive CTEs and nowhere else in Fieldwork shows one; and it gives the lab a second implementation of the chain walk
to check the step against, which no lab check covers today. **To settle first:** whether a chain of unbounded depth
can be written as a query this surface can honestly show, and what it says where a chain is cyclic — the step's own
behaviour there is what the query must match, not the other way round.

### 40. Apply ruleset's query has no Run it, because its table is made by the run (2026-12-17) — closed the same day

Came out of following Relate's pattern across the five steps that show **As SQL** (the practitioner: *"Let's follow the
pattern"*). Four of the five ran the shown query in the dialog and compared the rows with the table the step itself
made; Apply ruleset's tab said instead why it could not.

**Closed 2026-12-17** by the practitioner's *"How do we address the no run in apply ruleset?"*, along option 1 below,
and the premise of the item turned out to be half wrong. Both of Apply ruleset's dialogs **already** evaluate the rules
over the whole input table, for the Before and After beside the rules, and `evaluatedTable` is the same pure function
`runApplyRuleset` calls to turn that evaluation into the step's table. So the dialog did not have to build the table a
second way: it already held both halves, and **Run it** now compares the query against the step's own two functions. It
appears in the rule editor and in the published-ruleset dialog wherever `evaluatedDirectly` says these rules apply to
the records as they stand. Where the reasoner concludes them, there is still no Run it — a dialog cannot run EYE-JS —
and the tab now says which of the two reasons applies.

**What it found on its first comparison**: a computed column with nothing in it was written `''` where the step writes
`NULL`, which a later `AVG` or `SUM` reads as zero. Recorded as `sql-20` in
[docs/audits/widget_sql.md](docs/audits/widget_sql.md), fixed in `applyRulesetSql`, with a test that fails while the
defect is there. The agreement suite could not see it: its `cell()` helper maps `null` to `''`.

**What was not taken**: options 2 and 3 (gating Run it on the draft equalling the applied params; showing what the query
returns without comparing it). Neither is needed now, and neither is scheduled.

## Deferred — decided to do later, which is not a decision to do it

_Carried over whole from the root `TODO.md` of 2026-10-10 in the merge above, headings
demoted one level and nothing else changed. An item here is a decision to do it later._

### Conflict events as a layer or a country repository (asked 2026-11-19, shelved the same day)

Raised beside the tide-gauge research ([docs/research/tide-gauges-2026-11-19.md](docs/research/tide-gauges-2026-11-19.md)):
insecurity decides which settlements a vaccination team reaches (Nigeria's northeast) and interrupted the Ebola response
(North Kivu, Ituri). Settled before it was shelved, by the practitioner: **ACLED is a non-starter because of its terms**;
organized armed conflict probably tends to be more disruptive, which points at UCDP; GDELT reaches lower-level
insecurity but **denoising is the problem**, and a language model for it was judged too involved (*"Too involved. We
can shelve GDELT and conflict for now."*). Research was stopped before it reported: nothing on terms, browser reach
or coverage was established. Picking it up starts with UCDP's terms and the attacks-on-health-care sources.

### Immunization microplanning, planned in Fieldwork and simulated (asked 2026-11-18)

**Its own worked example (the practitioner, 2026-11-22: "Separate")**, not part of the Nigeria immunization example: a
repository of its own (`example-2026-nigeria-microplanning`, name to confirm), linked both ways. The Nigeria example's
fourth workflow picks the LGA; this one starts there. Kept apart because GRID3's friction, wards, settlements and roads
are CC BY-SA, so what is built from them is too, and because it is village-level (30–100 m) in one state, where the
Nigeria example is LGA-level across the country. Travel time to care is its first piece: the kernel agrees with MAP's
method on Kano (experiment 225); GRID3's 30 m friction (CC BY-SA 4.0) and Health Facilities v4.0 (CC BY 4.0) are
downloaded, outside any repository.

The practitioner, 2026-11-18, after a CDC GIS Day talk on polio microplanning: *"It seems we can also use ABM for
immunization micro planning"*; then *"There's two things to consider: 1-the planning itself can be conducted within FW.
2-the plan can be simulated"*; *"The population to be vaccinated do not move, they are allocated to houses in the
district"*; and *"We can do this with Nigeria example?"* — yes: one of the LGAs the Nigeria example's fourth workflow
marks.

- **The plan, as widgets:** facilities chosen; a **travel-cost surface** from roads, water, slope and land cover (new);
  **catchments over that surface**, each cell to the site it reaches soonest (extends catchments); under-5 children per
  area by Sample a raster; teams per area by a declared ruleset; team areas by the same allocation.
- **The simulation, experiment 220's way:** children allocated to houses from building footprints; teams move house to
  house over the cost surface at a declared pace and daily capacity; a child is missed when no team reaches the house;
  coverage by day, cell by cell, set against the plan; missed houses feed a declared disease model.
- **Design reference:** the WHO-UNICEF COVAX GIS Working Group's *Geo-enabled Microplanning Handbook* (GRID3, 2023),
  shared by the practitioner: its four applications (master lists, population, accessibility and route models,
  thematic maps) and its Nigeria polio case. No licence found in it: cited, never copied; its public link still to find.
- **Data, from the research of 2026-11-18** (`reports/Open immunization case study data.md`, outside the repository):
  GRID3 health facilities and WorldPop under-5 are CC BY 4.0; GRID3 wards, settlements, roads and friction are CC BY-SA,
  so what is built from them is too; Microsoft or Google building footprints, not GRID3's Ecopia/Maxar ones; the
  tracking method of Touray et al. (2016, open). No vaccinator tracks or settlement-visit records are open anywhere, so
  tracks would be simulated and said to be.

### A road traffic injury worked example (asked 2026-11-18, not urgent)

The practitioner, 2026-11-18: *"Road traffic safety not urgent so we can to a later TODO."* A research pass the same
day is kept outside the repository (`reports/Road traffic injury worked example.md`); move it into `docs/research/`
when this starts. What it found:

- **Settings:** Bogotá for the data (crash points and road-user tables since 2015; the 2020 base CC BY-SA 4.0, each file's
  licence still to read); Nairobi for the story (Kenya FELTP's hospital surveillance pilot beside Ma3Route's
  crowd-sourced points, licence not named); Great Britain's STATS19 as the clean-licence check (Open Government Licence).
- **TAP, suggested by another AI tool as "Ren et al., 2023":** the authors are Huang, Hooi and Shu (ACM SIGSPATIAL 2023);
  its crashes are traffic-feed incidents from Kaggle's US-Accidents, its severity is delay, not injury, and its data has
  no licence. Not usable.
- **The teaching gap:** no FETP investigation found maps crashes or looks for clusters; police records miss most
  injuries, pedestrians and motorcyclists most of all.
- **First step:** read three licence pages (Bogotá's files, the World Bank's Ma3Route terms, Mexico City's portal).

**Several focus insets on one map** (the practitioner, 2026-11-18, showing a published crash map with four): a circle
around each cluster on the map, each enlarged in its own circle placed where it covers least, one line from each small
circle to its large one. The single circular focus inset of 0.144.0 is its first case; this makes the inset a list.

### Open immunization data fetched on first use: VCQI's coverage survey (asked 2026-11-18)

The practitioner, after the immunization data research: *"Add to TODO"*, for an example that fetches its data on first
use as NYC's does. The WHO VCQI test dataset (a coverage survey's records) is the candidate: fetched from its published
repository pinned to a commit, checked by digest, never redistributed. First step: read its licence and where each file
lives; ask before downloading.

### Elevation in the sea level rise example (asked 2026-11-18: "All three")

1. **The DEM shown** under the Philippines example's map.
2. **Hillshade and slope** computed with terrio's `dem` (experiment 221 checked slope on a known plane).
3. **Ground below the 2100 projection**, as cells of the DEM against the projected level.

### The target outputs, after their audit (2026-11-19)

The [target outputs audit](docs/audits/target-outputs-audit.md) printed South London as a publication, MERS as a sit rep
and NYC as the full report. **Done in 0.150.0:** attached tables and the annex file, MMWR's name out of the formats,
the shared print defects. **Next pass:** a chart's two titles; captions the steps write (row counts before a pivot,
"keyed by", wrong chart descriptions); map keys listing what is not drawn; fine print inside figures; the data notes'
length in a sit rep. **With experiment 202's design:** Methods stated once per analysis (gap 4), citations and
cross-references in the text (gap 10), a table of the source's printed values beside the run's (gap 13).

### An infographic output, after publication, sit rep and surveillance summary (asked 2026-11-18)

The practitioner: *"Infographic will be for later. Let's refine publication, sit rep and surveillance summary first."*
From Kenya's sitrep infographic (structure only, never its design): key-figure tiles, and one map of several events.

### Keyed basemaps in figures (found 2026-11-18, experiment 222)

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): CARTO's terms were read 2026-12-04; whether they allow tiles in figures is still not recorded.*

CARTO and Esri basemaps draw on the interactive map only; a figure draws OpenStreetMap in their place. Esri's terms
were read on 2026-11-18 and leave figures unresolved: output only within the application, never redistributed
(experiment 222). Esri stays interactive unless Esri confirms in writing (decided 2026-11-19), and the Credentials
manual says an Esri key is used under the person's own agreement with Esri. CARTO's terms are still to read.

### Fieldwork in other languages: localisation, not a model (asked 2026-11-15)

The practitioner, on translation for Africa: *"The interface is more deterministic in terms of translation, and so
are manuals and training materials."* Three parts, all fixed text, translated once, reviewed by a speaker and kept as
files, with no model at run time (a translation tool may help draft at authoring time, never ship unreviewed):
(1) **interface labels**, today written inline in English throughout `src/`, every page `lang="en"`, so a large
retrofit into per-language string files; (2) **manual pages and training materials**, per-language Markdown beside the
English, compiled as now; (3) **the steps' machine notes**, which widgets compose from templates and so can be given
templates per language. The person's own writing stays in their language; a draft's language follows the project.
**Order:** French and Portuguese (the WHO Africa region's working languages with English), then Arabic (which needs
right-to-left layout) and Swahili (an African Union working language). Speaker numbers and what WHO's Africa region and
Africa CDC publish in are from general knowledge and to be checked at source before this is scheduled. Related: 202,
*Help with the writing* (a model set aside; translation of a sit rep named as what could reopen it).
### Search a satellite catalog: keep the full files, so they are not downloaded again (asked 2026-11-05)

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): Sample satellite files at points is retired into Sample a raster; readings are cached on the device, and h5wasm reads local NetCDF in parts (experiment 198).*

The practitioner, 2026-11-05: *"For STAC widget can we have the option to download the full files? Not urgent but
would be useful for the future to avoid redownloads."* Today nothing is kept: Sample satellite files at points reads
only the chunks it needs, by range, and a reload reads them again.

What is known that shapes it:

- **Size.** An offline Sentinel-5P NO₂ orbit file is about 600 MB (606,642,278 bytes for 7 June 2023); 1 to 14 June
  is roughly 8.5 GB. A near-real-time granule is about 60 MB. The option has to state the size before anything starts.
- **Speed.** From the machine this was built on, a browser fetched that storage at 35–55 s per MB and curl at 1–4 s
  per MB (experiment 179). A full file through the browser is hours, so the choice and the progress both matter.
- **Where it goes.** Two places, and they answer different needs: a file on disk the practitioner chooses (JLT's STAC
  Browser does this: *Save original to file*, streamed where the browser can, a bounded download otherwise), or the
  payload store (IndexedDB), where the sampler could then read it without the network. Only the second avoids a
  re-download inside Fieldwork; the first serves Python and QGIS.
- **What it must not do.** Start without saying the size, or fall back silently to a whole-file read where a range
  read was asked for.

**Chosen 2026-11-05: a file on disk that Fieldwork can read again.** Asked *"File on disk with the ability to read it
again is that doable?"*, then *"Add to TODO"*. The shape agreed:

| | Chromium (Chrome, Edge) | Safari, Firefox |
| --- | --- | --- |
| Saving | the practitioner chooses a folder once (File System Access API); files are written there, and the folder's handle is kept in IndexedDB | an ordinary download, since neither lets a page write to a chosen folder |
| Reading again | one permission prompt per session for the kept folder, then no download | the practitioner picks the file, one click per file |

- **Read in parts, not whole.** h5wasm reads a file on disk the way it reads a remote one (Emscripten's WORKERFS over
  the `File`), so a 600 MB file is never loaded into memory at once. **Not yet tried: the first thing to prove.**
- **The right file, or the network.** A saved file is matched to its catalog item by name and exact size; a mismatch
  is said, and that item is read from the network instead.
- **Per file, stated.** A saved copy where there is one, the network where there is not, and the receipt names which
  for each file.
- **The desktop app** (Tauri) could read and write directly without prompts; later.

Open: whether a local read is fast enough in each browser (to be measured); whether name and size suffice or a checksum
is needed, which costs time on 600 MB and which the catalog may not publish.

Not started. Belongs to Search a satellite catalog's Inspect column, beside each file's access facts, and to Sample
satellite files at points, which reads the saved copy.

### In progress

- **Act on [the widget design audit](docs/audits/widget_audit.md)**, run 2026-10-09 against
  all 39 widgets. Complete on D1, D2, D7 and D10; sampled on D3, where the first sample
  found an unenforced distinction, so the exhaustive D3 pass is the next step. Its six
  ordered actions are the near-term work.

### Snow's denominator: wire up `snow-gboh`, then South London

**Raised in priority 2026-10-23 at the practitioner's direction**, on the day they met the same
lesson in their own work: a WorldPop raster is a denominator for health zones in Ituri, and a
case count without one is the Soho map again. This is that lesson on data where the answer is
known.

Two steps, deliberately in this order. Both came out of the practitioner asking, 2026-10-19,
*"what other epidemiological computations are possible with Cholera Outbreak data aside from
epidemic curve?"*

### 1. Wire up the data already in the repository

`examples/snow-gboh/` has been present since 2026-10-09, with a `provenance.json` that records the
source digest, the four limits and the licence reasoning — and **no file in `src/` references it.**
It holds `deaths_nd_by_house.csv`: 1,852 houses from the 1855 General Board of Health map,
**including the 1,483 where nobody died**, 706 deaths (661 residents, 45 non-residents), and
precomputed distances to the Broad Street pump, the former pest field and the nearest sewer grate.

Those zero-death houses are a denominator, which is what the 250 mapped death locations do not
have. The difference it makes, measured 2026-10-19:

| band from the pump | houses | deaths | deaths/house | % houses affected |
|---|---|---|---|---|
| 0–50 m | 45 | 84 | **1.867** | 55.6% |
| 50–100 m | 140 | 186 | 1.329 | 59.3% |
| 100–150 m | 283 | 204 | 0.721 | 41.3% |
| 150–200 m | 429 | 150 | 0.350 | 20.3% |
| 200–300 m | 724 | 78 | 0.108 | 7.5% |
| 300 m+ | 231 | 4 | 0.017 | 1.3% |

Monotone across a 110-fold range. The same gradient computed from the 250 mapped points — which
condition on a house having had a death — runs 3.33 down to 1.00 and is barely a gradient at all.
**Same outbreak, same pump, and the selection decides the finding.** That contrast is a better
teaching artifact than either table, and it is this project's "a number needs a denominator" lesson
in its own data.

Three things this makes possible that no workflow does today:

- A rate with a real denominator. `validate:evidence` reports `rate` as one of four widgets at the
  **weakest evidence rung**, and this is the example where `minimumDenominator` and `rateKind` do
  actual work.
- The competing 1854 hypotheses tested against each other. `dis_pestf` and `dis_sewers` are the
  miasma explanation's own candidate exposures, sitting in the same file as `dis_bspump`.
- Resident against non-resident deaths. 661 and 45, and the file's own limits note warns that
  `deaths` "mixes a numerator that includes visitors with a denominator of dwellings".

**Two constraints, both already recorded in that `provenance.json` and neither to be worked
around.** The coordinates are OSGB 1936 / Airy 1830 and this application deliberately performs no
datum shift, so the analysis is tabular and uses the distance columns — there is no map. And the
licence is *"GPL, version not stated by the publisher"*: redistribution verbatim is aggregation and
does not affect this repository's Apache-2.0 licence, but **"a reprojected, filtered or otherwise
modified copy would be a modified work and would have to carry the GPL and be marked as
modified"**. So a workflow reads these columns; it does not ship a transformed copy of them.

### Parity is keyed to a version, so a cosmetic release invalidates real evidence

*Built 2026-12-11 in 0.227 (item 1): a check records the digest of its computing files and stands while they are unchanged. Left: the notice in a lesson (below), and each lab check re-run to record its digest.*

Found 2026-10-23 by the gate, not by reading. `clip_raster` was bumped 1.0.0 -> 1.1.0 for a node
label field, and the widget catalog immediately began reading **`partial · earlier release`**: its
parity entry carries `coversRelease: 1.0.0`, and `src/catalog-ui.ts` marks any entry whose covered
release is not the current one.

The ledger is right and the cost is real. **The bump could not have changed the clipping the
parity run measured** -- a label field is not a raster mask -- and the evidence was still
invalidated, because parity is pinned to a version string rather than to what the release changed.
`validate:widgets` now lists clip_raster beside `access_policy` and `xpert`, which are stale for
the same reason, and parity is recorded for 23 of 55 widgets, so the pool this erodes is already
small.

**What it would take.** Either parity entries say which release range they still cover, or a
release declares whether it touched the computation parity measured -- `changes[].kind` already
distinguishes `fix` from `changed`, so the information is half there. Re-establishing parity needs
a run in the validation lab and cannot be edited into the ledger, which is the right constraint
and also why the stale list only grows.

**Not a reason to stop bumping.** The alternative is a release note that does not exist for a
control a practitioner can see, which is the fault paid off earlier the same day.

**And the same drift has now reached the LESSONS, which have no ledger to catch it.** Measured
2026-10-31: `validate:widgets` lists twelve widgets whose parity covers an older release than the
one that ships -- reproject, clip_raster, mean_center, reachable_nodes, summarize_combined_area,
stack_polygons, snap_to_network, policy, access_policy, xpert, rate_ratio, two_by_two. One of them
is `mean_center`, and `mean-center.ipynb` is one of the **two** lessons in `dive-deeper`. The
notebook names no widget version at all, so WHICH release it was written against cannot be read
from it, and whether its content has drifted has not been checked. That is the finding: a parity
entry degrades visibly to `partial · earlier release`, while a notebook just reads as current.

That is the control-that-cannot-act rule applied to prose rather than to a button. The coverage
gap itself is NOT the defect and is correctly sequenced -- the practitioner, 2026-10-31: *"There
are still gaps on the dive deeper side, but that's easy to close when the widgets stabilize"*, and
lessons are cheap to write and expensive to keep true, so they follow stabilisation. What does not
wait is the NOTICE. A lesson should state the widget release it was written against, and something
should report when that release is no longer current, so a reader learns a method from a notebook
that admits its age. Whether that check belongs in `dive-deeper` or in this repository's validator
is open; the validator already holds the version it would compare against.

### The planning stage: where a note about the world goes

Raised 2026-10-24, reading Snow's chloride measurements: *"The tide part is interesting because
Cholera vibrio survives inside copepods."* ... *"we do not have a dive deeper class for historical
notes. Perhaps we can now incorporate it in the planning part of the workflow (that's pre-workflow
and undeveloped) as we have planned earlier? That way we can capture Snow's narratives, and with
the historical notes we can then create our story map."*

There are three places a sentence can go today and none of them fits. `provenance.json` is for
claims about the DATASET; Dive Deeper notebooks are keyed to a `nodeType` and are about a widget's
method; Inspector prose is scored per explanation against a 240-character limit and is where a
control is explained. A note about the world the data came from has no home.

[Experiment 27](docs/experiments/27-workflow-learning-and-gamification.md) already proposed one --
a side notepad to plan, prototype and reflect, with dated iteration notes and a stated boundary
against source citations -- and it has never been built.

**The task is not the filing.** Sharpened the same day: *"The elegant part comes in if we include
story map structure as the frame for both the historical notes and the workflow. How to combine
them is a genuine DE question."* So
[133](docs/experiments/133-the-planning-stage-and-historical-notes.md) asks whether a story map's
structure can be the frame a workflow is PLANNED in rather than a presentation applied to one
afterwards -- sections written first, each binding a claim, the context that motivates it, and
the outputs that evidence it. That binding is what would make assurance expressible: a reader
asking "was this made under conditions I would accept?" asks it of a claim, and this application
has no object that is a claim.

**And the danger is the question.** Writing the story first is how evidence gets fitted to a
narrative. The discipline that makes it honest is 27's own prompt -- *What do I predict?* -- and
the test is whether a section contradicted by its run survives and says so.

**Why it is more than tidiness.** [119](docs/experiments/119-can-this-tell-a-story.md) found the
three measurable conditions for a good story already present and *scattered*, with assurance
missing; [17](docs/experiments/17-workflow-publication-products.md) wants a story map as an end
product. A story map needs the sentences between the layers, and there is nowhere to write one
that belongs to the investigation rather than to a widget, a dataset or a control.

**First subject if built**: the copepod note on the South London example, which must read as
modern knowledge about the world Snow worked in and not as something his 1855 text claims.

_All of this now lives in [141](docs/experiments/141-organising-snows-notes.md), which synthesizes
experiments 17, 119 and 133 and supersedes them — one record to act on rather than four
documents and seven hundred lines. Read it first. The consolidation paid for itself immediately:
133 had already recorded the playback-as-spine finding on 2026-10-24, and it was rediscovered on
2026-10-26 by someone who had been working on this project all day._

### Why notes, stated by the practitioner 2026-10-26

*"Notes are user documentation that provides the contextual scaffolding for the workflows. Like
in a Jupyter Notebook, the computations are not as useful by themselves. Only when they are woven
together by narrative will they begin to make sense and become a story."*

This is the premise the three levels below answer to, and it is not a request for metadata. A
notebook's markdown cells are not annotations ON the code; they are the medium the code is read
IN, and removing them leaves something that runs and does not mean anything. The claim is that a
workflow is in the same position: a canvas of correct computations that no reader can assemble
into a finding.

**It corrects an objection made the same day.** This file argued that a note widget "is not an
operation" -- it takes no ports and computes nothing -- and costed it against the widget budget
at 49 against a target of 41. A markdown cell is not an operation either, and no notebook treats
that as a defect. The budget exists to stop DUPLICATE AND CONFUSING COMPUTATION; narrative is
not competing in that space, so the widget count is the wrong instrument for it. If a note is
refused, it must be refused for a reason that applies to notes.

**What a notebook has for free and a canvas does not: reading order.** A notebook's narrative
order IS its execution order, so weaving needs no extra machinery. A workflow is a graph with no
single order, and that is the real obstacle to "woven together" here -- not the writing.

Except this project already computes an order. `src/reveal-playback.ts` plays a worked example
back **one widget at a time**, and says the order "is computed here and nowhere else" so the
measurement and the interface cannot disagree. That is the spine a story needs, built for a
different purpose (experiment 112). A story, on this reading, is the playback sequence with the
narrative attached to its steps -- which would also give [17](docs/experiments/17-workflow-publication-products.md)'s
story map its sentences between the layers, and answers [119](docs/experiments/119-can-this-tell-a-story.md)
in the affirmative with a mechanism rather than a hope.

Not a decision. It is the connection worth testing first, because it costs a view over existing
data rather than a new object in the model.

### The shape notes should take, specified by the practitioner 2026-10-26

Three levels, all **markdown so they can be formatted**, each answering a different question.

| Level | Role, in the practitioner's words | What it extends |
| --- | --- | --- |
| **Widget** | notes on a widget "so their outputs can carry the notes" | `map_output` already carries `mapTitle`, `mapSubtitle`, `mapSourceNote`; no other output carries anything |
| **Workflow** | "its own widget ... its role is to provide context for the workflow. If it's a workflow for a methods section of a publication, it describes the method in detail, and its limitations" | nothing. `Workflow` has `name` and no prose field |
| **Project** | "describes how the workflows are sequenced and stitched and rationale for selection and sequencing, also synthesized project findings" | `Project.subject`, which is one line |

The three are not one feature repeated at three scales. A widget note is **about a result** and
travels with it; a workflow note is **a methods section**, which is a claim about how something
was done and what it cannot show; a project note is **synthesis**, which is the only one that
can say what the whole investigation found. Only the second is proposed as a widget.

**Each note is mapped to a purpose.** The practitioner, 2026-10-26, completing the shape. A note
is not free prose with a location; it carries a declared purpose, which is what lets anything
check it. The candidates the project's own gaps name — not a settled vocabulary:

| Purpose | What it answers | Already wanted by |
| --- | --- | --- |
| **source** | where these numbers came from, and of what vintage | the 1851 census against 1854 deaths, which has nowhere to sit on the 2x2 |
| **method** | how this was done | a workflow standing in for a methods section |
| **limitation** | what this cannot show | *"describes the method in detail, and its limitations"* |
| **rationale** | why this step, and why here | project-level *"rationale for selection and sequencing"* |
| **context** | what a reader needs that the data does not say | the copepod note in [133](docs/experiments/133-the-planning-stage-and-historical-notes.md) |
| **finding** | what it means | project-level *"synthesized project findings"* |

**A narrative purpose, which is a second axis.** The practitioner, 2026-10-26: *"notes can be
used to provide the meat for research publications so organized around Title, Abstract,
Introduction, etc. In fact epidemiologists have a structure for it."* Named the same day:
**IMRaD**, and *"it's in the FETP training materials"* — the Field Epidemiology Training
Programme, which is where the practitioners this application is for learn to write up an
investigation. That is the frame, not a journal reporting checklist: STROBE and its RECORD
extension exist and are a different instrument, aimed at manuscripts rather than at teaching the
structure of a report.

Choosing the one the audience was trained in matters more than choosing the stricter one. An
epidemiologist meeting a Methods heading in this application should meet the heading they were
taught, in the order they were taught it.

So a note has two coordinates, and they answer different questions:

| Axis | The question | Example |
| --- | --- | --- |
| **Functional** | what this note does for a reader of the workflow | `source`, `limitation`, `rationale` |
| **Narrative** | where it belongs in the write-up | Introduction, Methods, Results, Discussion |

A `limitation` note belongs in Discussion; a `source` note belongs in Methods under data
sources. The same note carries both and neither determines the other, which is the argument for
two fields rather than one merged vocabulary.

**What this makes possible, and the line not to cross.** With a narrative purpose a project can
report which parts of the structure carry a note and which do not — a completeness view, which
is a real practice. It must never report that a write-up IS an IMRaD report, or that it meets any
checklist. Whether a section is adequately written is a judgement by a person; this application
can see only that text exists under a heading. Claiming the former from the latter is the
overclaim this project names as D7, and it would be the worst instance of it yet, because a
reader would take it as a credential. Say "Discussion carries no note", never "report complete".

The headings must be taken from the FETP materials rather than recalled here.

**Why this is the load-bearing part.** A purpose makes a note CHECKABLE, and that is the
difference between documentation and scaffolding. A figure leaving the application with no
`source` note can be named; a workflow offered as a methods section with no `limitation` note is
incomplete in a way a gate can see; a `source` note is the one that must travel with an output.
None of that is possible over undifferentiated text. It is the same discipline the rest of this
project already uses — declared data over prose — and the unit field is the standing
counterexample of what happens without it.

**The risk, from the practitioner's own rule.** A closed vocabulary too narrow forces a writer to
file a note under a purpose it does not have, and *"if you design the text as non-editable, that
destroys the flexibility of the widget."* Whether the list is closed, closed-with-an-other, or
open and merely suggested is undecided, and the honest default is to watch which purposes get
used before fixing the set.

**What is NOT settled, and should not be inferred from the above.**

- **How far a widget note travels.** "So their outputs can carry the notes" settles that it
  reaches the figure. Whether it reaches a DOWNSTREAM widget is the provenance-as-output-port
  question raised on 2026-10-26, and the answer there was that a ruleset requiring provenance
  transmits it and the receiving widget must display it. A note is weaker than an obligation and
  should probably not inherit that machinery.
- **What a note does to a run.** Receipts record acts rather than performing them, so editing a
  note is an act and not a recomputation. Whether a run records the note it was current with, and
  whether changing one marks results stale, is undecided — and getting it wrong makes a figure
  carry a methods section that was written after the method changed.

**Second subject, found 2026-10-26 reviewing the contingency margins with the practitioner:**
*"These are the details that need to get into the workflow notes — 3 years apart."* The
people-denominated 2x2 divides **1854 deaths by an 1851 census population**. South London was
growing fast, so the denominators are understated and every rate correspondingly overstated;
it biases all three supply groups the same way, which is why the ratio survives it better than
any single rate does. A reader cannot see this anywhere on the figure. `survived` is the same
kind of claim one layer further out — a residual, population minus cholera deaths, counting
everyone who did not die of cholera in seven weeks including those who died of something else.

Both belong to the investigation rather than to a widget, which is exactly the gap above. Note
what already exists and does not reach this figure: `rate` carries `numeratorPeriod` and
`denominatorVintage` as declared fields and **compares them** — South London's rate nodes
already say "the seven weeks ending 26 August 1854" against "the census of 1851" — but the
contingency workflow is `table_input → table_output` with no rate in it, so nothing carries the
mismatch. A note is the general answer; see also the nearer one below.

### What is actually blocked

Everything else in this file is waiting on one of these, or is a defect that nothing is waiting on.

**Both of the two blockers recorded here were wrong when re-derived on 2026-10-12**, which is
why they now live in `widgets/blockers.json` with a liftTest and a revisit clock rather than in
prose. The practitioner's rule: even blockers are not permanent, and each should be revisited in
DE mode.

2. **There is no typed field schema beyond point attributes.** True, and **narrowed**: it was
   recorded as blocking the ruleset widget outright and it blocks only the *general* form of it,
   where any field of any input binds to a declared role. It does not block the merge that
   reduces the widget count, because the three fact generators take typed carriers rather than
   attribute tables — `makeN3(NearestRow[])`, `accessN3(AccessRow[])`, `facilityN3(Facility[])`.
   A blocker stated one size too large had been stopping work it did not block.
   `src/attribute-schema.ts` still covers `PointCollection` only; table, raster and network have
   nothing, and that is what remains true.
   *Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): Tables now carry declared columns (experiment 172). Left: rasters and networks.*

### Discussions as the governance surface, and two chart items the demo needs

Raised 2026-10-31. The first is recorded in
[155](docs/experiments/155-discussions-as-the-governance-surface.md); the other two came from reading
the running application and are not yet experiments.

- **Discussions for a project — experiment 155.** The companion to 150: one made a clash legible
  and cannot make one rare. A fine-grained token with Discussions: Read and write now exists,
  held outside the repository. What has to be found out first is in 155: whether the WRITE path is
  GraphQL only, whether `api.github.com`'s GraphQL endpoint answers CORS the way the Contents API
  did, and whether a decision can be exported back into the repository — because a repository
  clones and a discussion does not. The open design question is whether Fieldwork should post at
  all, or only read and export.

- **`group_table`'s missing-value note never reaches its receipt.** Found 2026-11-01 building 159:
  `withNote` attaches to the last receipt, and `group_table` calls it BEFORE pushing its own, so the
  guard returns and the note's facts are dropped. The note itself still shows. Another dropped layer.

- **After South London, try `study_design` on Hagelloch.** Raised 2026-11-01. The file holds cases
  only, so it reaches `case-series`, or within-case comparisons, and no attack rate. A cohort of the
  village's children needs a denominator the file does not carry. The source thesis was not read.

- **Stage 2 notes:** see [159](docs/experiments/159-the-study-design-is-the-workflows-checklist.md).
  Option sentences
  carry no links to their evidence: the sources are named in plain text. New nodes still default to
  cohort.

- **Offer cohort and case series together for one followed group.** Settled 2026-11-01, decision 1
  of [the review](docs/research/study-design-decision-tree-2026-11-01.md): cohort first, definition
  recorded. It waits for the guided questions, since no shipped surface asks D5. Decision 5 shipped
  in `two_by_two` 0.5.0, without its "asked, not settled" state, which also needs the questions.
  Worked examples with no design wired now show neutral names: wire one where the design is known.

- **The study design deserves a dialog, and the practitioner picks the computations.** Raised
  2026-10-31: *"for study design widget — a modal dialog should allow the user to select the study
  design and to unselect or select which computations to include downstream."* The same reasoning
  that gave the 2×2 its mapping dialog: a declaration that decides what every computation
  downstream may report is not a field in a column of fields.

  **It changes what step 3 of the sequence is.** Gating was recorded as the design deciding which
  measures a `two_by_two` may report. This makes the design PROPOSE and the practitioner DISPOSE:
  the dialog lists what the declared design licenses — for a cohort, risk ratio, odds ratio and
  risk difference; for case-control, the odds ratio alone — and the practitioner ticks what the
  write-up should carry. That is the difference between an application that refuses a measure and
  one that tells a practitioner which measures their design supports and lets them choose, which
  is 149's "report rather than grade" applied to the one place it would have been easiest to
  grade.

  It also answers the doubt experiment 147 recorded and [154](docs/experiments/154-a-workflow-declares-how-as-well-as-where.md)
  carried forward — that a practitioner may not be sure which design they have. A dialog that
  shows the consequence of each design as it is selected lets somebody decide by reading what it
  would license, rather than by committing first and discovering later.

  **BUILT 2026-11-01**, with step 3: see [154](docs/experiments/154-a-workflow-declares-how-as-well-as-where.md).
  An unticked measure is a declaration and reaches the receipt as `fw:withheldEstimate`. Still
  open: ~~`rate_ratio` is not governed by the design~~ (retired 2026-11-05 into the two-by-two, whose rate layout
  is), `designFor`'s walk is not called by the run, and
  [a decision tree for choosing the design](docs/research/study-design-decision-tree-2026-11-01.md)
  is proposed and unbuilt.

- **Facets, and open literature to study them in — [158](docs/experiments/158-a-study-design-is-a-set-of-facets-and-the-literature-shows-it.md).**
  Raised 2026-11-01: *"The best thing we can do next for study design widget to be really useful is to a faceted search of literature (open access)."*
  Browser access to five open indexes is measured and works. The checked collection comes first, because an index
  holds a label and not a design, and the audits judged 34–97% of self-labelled case-control papers not to be.

- **THREE TABLE OPERATIONS ARE CLASSIC ANALYSIS COMMANDS WEARING DIFFERENT NAMES.** Found across one day:
  `derive_value` is DEFINE and ASSIGN, `group_table` is SUMMARIZE restricted to SUM, and
  `relate_table` is RELATE — which that file already knew, since its first line says so. At three
  this stops being a coincidence.

  The finding is not that the names are wrong. It is that this application arrived independently
  at a classic analysis package's Data and Statistics command set and named it **inconsistently**: one widget
  carries the command name in its documentation, one had the wrong command in its documentation
  until it was checked, and one has no mention of it anywhere. A practitioner who knows a classic analysis package
  has to rediscover each one.

  **Measured in [the classic analysis commands audit](docs/audits/epidemiology-commands-and-our-widgets.md),
  2026-10-31**, which also corrects what this entry first claimed a rename would cost:
  `RENAMED_NODE_TYPES` already maps six old node types to new ones, and `validate:widgets` refuses
  a registry declaring a rename the application does not perform — so a saved workflow migrates
  on open. Six of the table widgets are South-London-only and could be renamed in one pass;
  `case_series` and `table_input` could not, being used by other examples. The cheap half remains
  the manual and the Inspector saying which command a widget is, which costs nothing and is most
  of the value.

  **And it predicts where the gaps are**, which is the useful part: MERGE was found by needing it,
  but the command set names the rest. Worth a deliberate pass against `COMMAND_SET.md` rather than
  discovering them one failed workflow at a time.

- **STATCALC is organised by study design, and it reaches a phase Fieldwork does not have.**
  Raised 2026-10-31: that a STATCALC command could be useful for study design
  Read from its README rather than from memory, the discipline SUMMARIZE established
  the same day. Four slices exist there:

  | slice | what it takes and gives |
  | --- | --- |
  | Population Survey | five inputs, a seven-level cluster/total sample table |
  | **Cohort or Cross-Sectional** | linked effect measures, Kelsey/Fleiss sample-size output |
  | **Unmatched Case-Control** | linked exposure measures, cases/controls sample-size output |
  | Chi Square for Trend | editable exposure-score/case/control table, row odds ratios, Extended Mantel-Haenszel |

  **THREE OF THE FOUR ARE NAMED BY STUDY DESIGN**, in the same vocabulary
  [154](docs/experiments/154-a-workflow-declares-how-as-well-as-where.md) made declarable. That is the
  connection: a workflow that has declared itself a cohort does not need to be asked again which
  calculator applies — the declaration selects it. Nothing else in this application has had a use
  for the design beyond gating what a two-by-two may report.

  **AND IT IS THE PHASE THIS APPLICATION DOES NOT REACH.** Every widget here consumes data that
  exists. A sample-size calculation happens BEFORE there is any, which is the "designing an
  investigation" end of the arc the practitioner described — *"from designing an investigation,
  implementing its workflows and managing evidence generation, and publication"* — and the only
  end Fieldwork has nothing for. A calculator takes typed inputs and no port, which is the shape
  `study_design` already is: a declaration node rather than an operation.

  Three things to settle before any of it is built.

  **The 2×2 overlap is a D2 question, not a detail.** an earlier engine of the practitioner's own also has a StatCalc 2×2, and
  this application has `two_by_two`. They differ in where the numbers come from — typed counts
  against a table that arrived on a port — and that difference is either a second widget or a
  second input mode on the first. Getting it wrong is how a registry ends up with three
  implementations of one operation, which is what experiment 64 is for.

  **A sample size is an assumption, not a measurement.** Kelsey and Fleiss need an expected
  exposure prevalence, a detectable effect, a power and a confidence level, and every one is
  something somebody chose. Whatever is built has to carry those choices into the receipt and the
  write-up the way the design declaration already does, or it will print an authoritative-looking
  number whose inputs nobody can see.

  **No parity is claimed by sharing a name.** `conventionalLabelSource` already separates what a rendering prints from what the original program prints, and neither has been checked here.

  Unverified: only the README's descriptions were read, not the implementations. Which formulas
  the Kelsey/Fleiss slice actually uses, and what the Chi Square for Trend slice computes, are
  open.

- **A chart or a map that lies is not a failing test — experiment 156, after the two items
  above.** Raised 2026-10-31: *"I think we need some form of automated chart and map
  validation."* The evidence is the day it was raised. Every defect in the chart thread was found
  by LOOKING — a node labelled "ranked" over alphabetical bars, printed values that do not look
  proportional to the bar lengths, a category with neither a bar nor a number — and the suite saw
  none of them, through 1,272 unit tests and 740 browser tests. What is testable today is THAT a
  chart rendered, not that it says what it claims.

  The same shape as the dropped-layer family this codebase keeps meeting: `fw:layerDrawn` exists
  because composing correctly and drawing correctly are different claims, and the seventh instance
  of that family landed the same day.

  What a check could assert without becoming a screenshot differ, all readable off the SVG the
  application already produces: a bar's length is proportional to the value printed beside it; a
  stated order matches the drawn order; every category with a value has a bar and every bar has a
  value; a map's drawn layers are the layers it composed; a legend entry exists for every class
  drawn and no others.

  **Deliberately sequenced after the ordering option and the 1849/1854 figure**, because those two
  produce the first figures worth validating — a paired comparison ordered by change is exactly
  the case where a silent mis-ordering would be invisible and consequential. Writing the validator
  first would mean writing it against figures that do not exist yet.

  **BUILT FOR CHARTS 2026-10-31, and the sequencing paid off immediately: the 1849/1854 figure
  produced the defect before the validator was written.** That figure asked for `smallest` and
  drew largest-first, because `orderBins` was called in `chartMarkup` and the Vega renderer --
  the one behind the Results tab and the exported SVG -- never called it. Published in that
  state, with nothing red. `src/figure-check.ts` now checks coverage, order and bar length off
  the drawn figure, and `a-drawn-figure-matches-its-claim.browser.mjs` runs it on the real
  renderer in all three orders. Shown to work by reverting the fix and watching it fail by name
  -- and ONLY ONE of the three orders failed, because `largest` matched the arrival order by
  luck and `category` matched Vega's own alphabetical default. A single-order check would have
  passed and seen nothing. Written up as [156](docs/experiments/156-does-the-picture-say-what-the-figure-claims.md).

  **MAPS ARE NOT BUILT and are the harder half.** A bar has one length; a choropleth has a class,
  a colour, a boundary, a projection and a legend, and "the drawn layers are the layers it
  composed" wants `fw:layerDrawn` read back rather than measured off an SVG. Also unbuilt: any
  figure that is not a vertical bar chart, and running the check over the worked examples rather
  than over fixtures, so that a figure which is PUBLISHED is a figure that was read.

### Known defects, not blocking

Recorded because they are real, ordered by nothing in particular. Each says what it waits on.
A defect is not a blocker unless something is waiting on it — filing them as "correctness,
highest first" overstated every one of them, and led to patching two things that need
rebuilding (lesson 13 in [62](docs/experiments/62-workflow-traversal.md)).

**Regression reports a separated term as an ordinary odds ratio.** Found by validation lab check 33, 2026-11-05: in
Salmonella against the panel controls, the 80+ age group has no finite estimate (standard errors 29,232 in Fieldwork and
1,596,022 in statsmodels, each stopping somewhere along the same ridge), and the result table shows an odds ratio of
1.27e8 (0.016 to 2.8e10) with nothing to say why. It should say the term is separated, which category has no cases or
no controls, and report no number for it. Waits on nothing; the exposure's estimate is unaffected.

### Primitives and ports

- **A street network from a CSV edge list** (raised 2026-10-14, not an experiment yet —
  investigate first). `network_input` takes OSM or a GeoJSON-shaped file today. A network is
  also, commonly, two CSV columns: `node1` and `node2` (or `connects_to_node`), one row per
  edge. That is how a network arrives from a field survey, a spreadsheet of paths between
  settlements, or any system that never held geometry. Questions to settle before designing it:
  where do node *coordinates* come from (a second CSV of node id, lon, lat? a join to a point
  layer already in the workflow?); where does `lengthM` come from when the CSV carries no
  geometry — computed straight-line between node coordinates, which makes every edge a lower
  bound, or taken from a column the surveyor measured; and whether an undirected edge list
  means one row or two, since `prepareEdges` works on directed edges. Reuses the CSV import
  this project already has. It would let a network be *authored*, not only downloaded, which
  matters where OSM is thin — the same places experiment 114's off-network leg is about.

- **Settle [66](docs/experiments/66-ports-as-schema-binding.md) before any port work.** A
  connection is a schema binding: eight of fifteen port types are private wires between two
  named widgets, tracing the Old Naledi and heat pipelines, and `mean-center` has no consumer
  at all. Fifteen types resolve into roughly four carrier kinds plus declared contracts. This
  supersedes the port advice in [62](docs/experiments/62-workflow-traversal.md) and Phase 4 of
  [64](docs/experiments/64-widget-streamlining.md), and shares one mechanism with
  [61](docs/experiments/61-input-dimensions.md) and
  [65](docs/experiments/65-ruleset-as-data.md).

- **A ruleset widget, with the ruleset as declared data.** Designed in
  [65](docs/experiments/65-ruleset-as-data.md): replaces `policy`, `xpert` and
  `access_policy`, puts the configuration knobs on the ruleset rather than the widget so
  each declares its own parameters with units, and retires `gradedFacilities` — one of the
  six producer-named port types — onto the general `decisions` stud.

- **A keyed join as an internal primitive**, replacing three separate implementations of
  nearest-neighbour-with-distance and underpinning the six composites that currently carry
  their own copy. Internal only: not a palette entry.
  [60](docs/experiments/60-from-gis-studio-to-public-health-studio.md)

### Primitives derived bottom-up from NB06 / Old Naledi

Traced from the actual 12-node workflow on 2026-10-09, asking of each node what the general
operation inside it is. The workflow uses three primitives that exist — point import, study
area, the three outputs — and four example-welded nodes that contain **six general operations
between them**. That is the thick-domain-layer test from
[59](docs/experiments/59-pattern-for-engineered-knowledge.md) with a number attached.

| Needed by the workflow | Currently welded inside | Exists? |
| --- | --- | --- |
| **Select features by spatial relation to a polygon**, returning a filtered layer | `facilities` | **No.** `coverage_check` does point-in-polygon but returns a check, not a layer |
| **Representative point of an area** (a geometric centroid) | `facilities` | **No.** `mean_center` is the statistical mean centre of a point set, with its own refusal — a different operation |
| **Buffer a point by a radius** to form a selection region | `facilities` | Partly: `buffer_area` is area → area only |
| **Filter records by an attribute predicate** | `access` ("meeting your evidence criteria") | **No** |
| **Nearest join with distance** | `access`, and separately `nearest` and `slr_site_assignment` | **No** — already identified in [60](docs/experiments/60-from-gis-studio-to-public-health-studio.md) |
| **Rule application with a declared ruleset** | `xpert`, `access_policy`, `policy` | **No** — designed in [65](docs/experiments/65-ruleset-as-data.md) |

Two observations worth keeping. This workflow touches no table, raster or network — it is pure
vector — so every gap it reveals is **basic vector GIS**: select by location, select by
attribute, centroid, buffer, nearest. That is the core of any GIS toolbox, and it is absent
because each example that needed it received a welded widget instead. And `samples` is framed
as generating "demonstration points", which undersells it: sampling locations within a boundary
is a general operation and should be named and documented as one.

Four of the six are new findings from this derivation; the join and the ruleset were already
known. Doing the derivation on a second example — the heat workflow, or John Snow — would show
whether the same four recur, which is the test of whether they are general or particular to
this one.

### The study area is Botswana-shaped

Found 2026-10-09 by adding the healthsites node to a blank canvas and trying to scope it to the
Philippines. The node correctly demanded a study area; supplying one was the problem.

- **No way to get to a place.** The map is interactive but has no search or navigation, so
  drawing a study area in Manila means panning from Gaborone. A geocoder is a remote service and
  [39](docs/experiments/39-stac-discovery-and-remote-acquisition.md) measured what that costs in a
  browser; the cheap alternatives are typed coordinates, a bounded gazetteer of the places the
  worked examples use, or accepting a bounding box as text.
- **The examples are the default world.** The blank canvas starts empty but every affordance
  around it assumes Gaborone. This is the same finding as the widget audit's example nodes, in the
  map rather than the palette: one demonstration's content presenting itself as the general case.

### Three widgets built 2026-10-09, none in a worked example

`npm run usage:widgets` after adding the Manila example:

```
never instantiated by any example (7):
  buffer_point, centers, find_health_facilities, places, rate, reproject, sample_raster
```

The first, third and seventh were built that day. D1 passed for each — experiments
67 and 68 argued the admission before the code, as the rule requires. D10 fails
for all three.

**D10 does not measure whether a widget was necessary, and it was read as if it
did.** The audit says what it measures: a widget no example instantiates "has
never been *shown composing* with the rest". It is a question about demonstration
to a newcomer. The practitioner used `buffer_point` and
`find_health_facilities` from a blank canvas on the day they were built — real
use, invisible to a check that only reads the shipped examples and frozen
fixtures. Reporting "zero instantiated" as "were they necessary" was an
over-claim from a tool that answers a narrower question.

The reasons the three are absent from examples still differ, and are worth
keeping.

- **`buffer_point`** derives a study area from a named point in a layer. The
  study-area editor gained a hand-drawn circle tool the same day. The two are not
  duplicates — one is derived from data and reproducible, the other is drawn, and
  the project already distinguishes drawn from derived areas — but the derived
  one has never been used, so the distinction is asserted rather than shown.
  Increment 2 would use it: a study area from the Manila gauge rather than a
  hand-drawn box.

Also fixed: `scripts/widget-coverage.mjs` did not know about the Manila example,
so D10's mechanised check was under-reporting. A check that silently misses an
example is worse than no check for the widgets inside it.

### Reprojection goes one way only, because a layer cannot say where it is

Raised 2026-10-10 from the Inspector: reprojection is useful in more than one
direction and to more than one projection. The widget does WGS84 UTM to CRS84, at
import, and nothing else.

The obstacle is the carrier. `SpatialReference` is a type whose every field is a
fixed literal — datum `WGS84`, geometry CRS `OGC:CRS84`, units `degree` — so a
layer cannot state that it is in anything else. Reprojection can only happen on
the way in, or temporarily inside a widget.

The cost is countable: **five widgets each ask the practitioner for a UTM zone**
(`mean_center`, `compare_point_sets`, `reproject`, `voronoi`, `isochrone`), and
`catchments.ts` carries its own `metric()` helper. The same question is asked
five times because the data cannot answer it. That is D5 firing for the first
time — a qualifier living in every consumer instead of on the input.

Three steps, in order, and the first is a carrier change:

1. A spatial reference that can describe a projected CRS. Belongs with the port
   work in [66](docs/experiments/66-ports-as-schema-binding.md).
2. Reprojection as a Compute widget: a layer in, a layer out, a stated target.
   The present node sits in Sources because it reads a file, conflating input
   with process.
3. Metric widgets reading the CRS of the layer they are given, and refusing one
   in degrees rather than assuming a zone.

Two limits stay whatever is built. A datum shift needs a grid this prototype does
not carry, and a clean conversion does not confirm the declared zone was right —
both already stated in the widget and worth keeping stated.

Full reasoning in [40](docs/experiments/40-reprojection-primitives.md).

### "Junction" counts every point in the graph, not every intersection

`networkFromOSM` adds both endpoints of every consecutive pair in every accepted way, so a network
node is each VERTEX a street is drawn with. The application calls these junctions throughout.

Measured 2026-10-19 on Buvuma Island, Lake Victoria: **11,359 network nodes against 661 places
where two streets actually meet — seventeen to one.** The practitioner met it as a download
refused by a "Graph limit (junctions)" of 2,000, believing that allowed a 2,000-junction network;
on that terrain it allows about 116 intersections. The 2,000 default was measured on Soho, where a
dense grid makes the two counts nearly equal, which is why nobody noticed and why the word is most
misleading exactly where the default binds.

**Not renamed, deliberately.** A first attempt changed the eleven places that COUNT network nodes
and left the term everywhere else, which gave one quantity two nouns. The word is load-bearing in
more than prose:

- **Ontology predicates** — `fw:junctionsInBand`, `fw:junctionsOffered`, asserted in receipts
  and checked by `validate:ontology-coupling`.
- **A widget title** — `reachable_nodes` is "Reachable junctions", so a rename needs a name
  review entry and a release, and its refusals quote it ("Add a Reachable junctions step").
- **A results field** — `coverage.junctions`, which the map caption and its tests read.
- Roughly sixty test assertions.

**Defining it is not available.** The practitioner, 2026-10-19: *"junction versus intersection,
that's a large discrepancy for two terms that mean nearly the same."* That is the whole problem.
`carrier` was an INVENTED term with no standard behind it, so withdrawing it was clean — nobody
had a prior meaning to unlearn. "Junction" is an ordinary English word for where roads meet, used
here to mean something seventeen times larger. A reader has no way to notice the redefinition,
because the ordinary meaning reasserts itself every time. A glossary entry would be read once and
overridden by the language thereafter.

So the resolution is to align the prose to the identifiers rather than the reverse, and the code
has already chosen: `Network.nodes`, `NETWORK_NODE_LIMIT`, and the node type `reachable_nodes`.
Only the human-facing text says junction. **That is this morning's `summarize_polygons` problem
inverted** — there the title was right and the identifier wrong; here the identifiers are right
and the titles wrong.

So this is a vocabulary decision of the same kind as `carrier`, not a find-and-replace: withdraw
the term with a ledger entry and a ceiling. What shipped on 2026-10-19 is
the Inspector saying what the number counts, with the Buvuma measurement, so the limit can be set
knowingly in the meantime.

**Also unmeasured:** whether 2,000 is the right default. It was measured against vertices; nobody
has asked what it should be as a limit on the thing that exhausted a 4 GB heap.

### Stress-test the remaining caps, and find the examples that do it

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): The cap values below are stale: table rows are 250,000, raster cells 166.4 million, and the geometry byte budgets are gone.*

[125](docs/experiments/125-caps-below-the-limit-we-are-testing.md) separated the caps that are
measurements from the caps that are guesses. Two of the guesses were corrected on 2026-10-20 — the
street-network graph limit, which measured isochrone memory and was applied to downloads, and the
download byte floor, which refused an extent this project ships. The rest are listed here with what
would actually stress them, because the practitioner's reason for wanting them loosened is the
project's reason for existing: *"we are here to develop a framework that tests the limits of the
browser — how are we going to make progress if we don't reach the limits?"*

A cap raised without a measurement trades a clean refusal for a hung tab, which is the one failure
worse than a refusal. So each of these wants a real artifact that reaches it, not a bigger number.

| cap | now | what would reach it |
|---|---|---|
| `MAX_TABLE_ROWS` | 2,000 | A real surveillance line list. Hagelloch is 188 rows; a national weekly series or a Project Tycho extract is tens of thousands. The table view, the data-quality profile and `case_series` all walk it. |
| `MAX_RASTER_CELLS` | 262,144 (512×512) | A WorldPop 100 m population raster for a district. The Old Naledi raster example already carries one; a province-sized window is the stress. |
| `GEOMETRY_BYTE_BUDGET` / `AREA_BYTE_BUDGET` | 1 MiB / 1.5 MiB | **Philippines ADM2.** An archipelago is the worst case for vertex count, it is this project's own domain, and DRC ADM2 at 6,386,010 bytes already shows a single level can exceed the whole store. Measured against `localStorage` when IndexedDB reports 200–2,000× more ([121](docs/experiments/121-storage-beyond-local-storage.md)). |
| workflow size | 50 nodes, 100 edges | An inline literal in `validateWorkflow` with no constant and no comment. A bundled composition explodes into its members, so exploding two or three in one canvas reaches it; the rulesets example is already four workflows on one canvas. |
| `MAX_POINT_LAYERS` / `MAX_POLYGON_LAYERS` | 8 / 6 | A map carrying every layer a cholera workflow produces — deaths, pumps, catchments, hull, network, reachable nodes, corridor. |
| `MAX_FACILITY_RECORDS` | 20,000 | Measured on Metro Manila. A country-level `find_health_facilities` query is the stress, and is also the courtesy question: whether this application should ever ask for one. |
| `OSM_PAUSE_MS` | 60,000 | Superseded rather than stressed: `/api/status` now reports the pause the service wants, so the fixed floor should become the fallback for when that read fails, which is what OSMnx uses it for. |

**What closing this looks like.** For each row, an artifact in `examples/` or a recorded acquisition,
the measurement of where the browser actually fails, and then a number — or a declaration in the
code that the number is a guess, which is honest and revisitable where an unexplained constant is
neither.

**Not started.** The two corrected on 2026-10-20 are the pattern: both turned out to be a downstream
widget's constraint applied upstream, which is worth checking for in each of these before assuming
the number itself is the problem.

### Version drift is not hypothetical. It already happens, silently

Not designed for. Forced instead, and measured, on 2026-10-10 —
`tests/composition-drift.test.mjs` with a fixture holding a widget removed the day
before.

**Fieldwork already floats.** A saved workflow names widget *types*, never
versions: every node is `id, params, type, x, y`, and all 76 release files declare
`versionPersistence: "not-yet-persisted"`. There is no field in which a version
could be recorded, so nothing can be compared and nothing can go stale. A workflow
opened after a widget changes gets the new widget, whatever it now does.

What a workflow saved on 2026-10-08 does today, when the widget it used was
removed on the 9th:

| | |
| --- | --- |
| Does it open? | Yes |
| Is the node rewritten? | Yes, to `find_health_facilities` |
| Is the practitioner told? | **No.** No warning, no note on the node, nothing in a receipt |
| Does any trace of the old type survive? | No |
| Its stored facilities? | Dropped, correctly — their provenance could not be carried — and **silently** |
| `country: "Philippines"` | Became `"PHL"`, a value nobody typed |

The dropping is right: that data's provenance was a hand-back of a file this
application never saw, and relabelling it would be a false record. The finding is
not the drop. It is that **everything above happens with no notification at all**,
and a practitioner reopening the workflow would see a configured node, a changed
country and no facilities, with nothing to explain any of it.

So the question for compositions is not how to prevent drift. It is what a
practitioner should be told when it happens, which can now be argued from a case
rather than from a hypothetical. The tests record today's behaviour; if loud
failure is introduced, they fail, and the change becomes visible.

### Label the worked examples with their public health scenario

Smallest step toward [79](docs/experiments/79-emergent-palette-slicing.md), and
the only one needed before the rest can be computed rather than argued.

Worked examples are named for their case — "heat outreach", "old naledi access",
"snow voronoi" — not for the kind of work they are. Adding one field, the public
health scenario, makes widget-to-scenario a computation over data that already
exists, the same way `usage:widgets` computes widget-to-example.

The structure is already visible without it. Measured across seven examples:
`observations`, `map_output`, `table_output` and `area` appear in six or seven;
`clip_polygons` and `summarize_polygons` appear together in the two catchment
cases and nowhere else. Nobody declared those four core. They emerged.

Two cautions, both recorded in 79. "Appears once" conflates scenario-specific
with newly added — `voronoi` and `find_health_facilities` are both at one, for
opposite reasons. And a filter that hides rarely used widgets is a quiet deletion:
the least used may carry the hardest-won distinction.

### GIS workflows 101: is there a teaching tier in the palette?

Raised 2026-10-10. Voronoi and isochrone hide their steps deliberately, because
composing them from parts asks a non-GIS public health professional to make too
many leaps at once. Taking a workflow apart is also how skill advances. Both are
true, so this is a question to observe rather than settle by argument.

The audit cannot express it. Both widgets are classified **Primitive** on D1's
axes — residual knowledge, asked for by name — and D1 has no axis for whether a
learner should see inside. `classification.json` has two values, `standard` and
`domain`, and no notion of a tier; the primitive-versus-composite judgement sits
in an audit the application never shows anyone.

Suggestive: **the three gaps the cholera notebooks exposed are all steps those
notebooks teach and the palette collapses** — weighted mean centre, convex hull,
routing. That is what you would expect if the palette were optimised for reaching
an answer rather than for learning how it is made.

Two things would settle it, and both are observations rather than designs:

- Does a learner who only used composites later compose something new?
  [27](docs/experiments/27-workflow-learning-and-gamification.md) already has the
  progression vocabulary and an exercise sequence; that is where to look.
- Does showing a composite's steps, without requiring anyone to wire them, reduce
  the leaps or add to them? The obvious risk is a palette that looks harder.

Not started, and deliberately not turned into a tier scheme. Reasoning in
[74](docs/experiments/74-notebook-first-worked-examples.md).

### A WASM geometry kernel, instead of the JavaScript one

Raised 2026-10-14, **not urgent** and not an experiment yet. The question was which
widgets could use a Rust/WASM GIS kernel — `geo`, `geos-wasm` or similar.

The split is between the widgets that *compute geometry* and the widgets that do graph
or table work. Only the first group would gain anything.

| Would use it | Would not |
| --- | --- |
| `isochrone`, `reachable_corridor` — buffering and unioning the route; this is where the time goes | `reachable_nodes`, `snap_to_network` — Dijkstra and a nearest-point search over arrays |
| `clip_polygons`, `fill_interior_gaps`, `summarize_combined_area`, `buffer_area`, `buffer_point` — polygon clipping | `travel_time_band`, `rate`, `case_series`, `table_input` — table work |
| `voronoi`, `summarize_hull`, `hex_aggregate`, `summarize_polygons` — half-plane intersection, hulls, point-in-polygon | the ruleset and reasoning widgets — already WASM, through EYE-JS |
| `clip_raster`, `sample_raster` — masks and sampling | the import, output and presentation widgets |

**Why it might be worth it.** The measured cost of a catchment is almost entirely
`polygon-clipping` and `turf`'s buffer: 4.1 s of the 4.7 s a four-band Snow isochrone
takes, and the 4 GB heap exhaustion recorded at London scale was a single buffer call
([experiment 114](docs/experiments/114-the-three-segments-of-a-walk.md), the blocker
`isochrone-does-not-scale`). Those calls are already behind a handful of functions —
`taperedCorridor`, `clipPolygons`, the area helpers — so the surface to swap is small.

**What would have to be settled first.**

- **Cached with the application.** A kernel is another WASM payload beside EYE-JS, and the
  service worker has to carry it, so it is there once the application has been cached while
  connected.
- **Every pinned number moves.** A different engine gives different vertices, so every
  pinned area, gap count and death count in the suite shifts, exactly as today's work
  shifted them. That is measure-and-repin, not a regression, but it has to be planned as
  one exercise rather than discovered.
- **Which engine, and whether it is the same one the Validation Lab checks against.**
  The lab uses Shapely/GEOS. A GEOS-based WASM kernel would make the two agree by
  construction, which is either reassuring or circular depending on what the check is for.
  That question belongs in the experiment, not in the swap.
- **Is it a kernel or a widget?** Nothing here needs a new palette entry; this is an
  implementation swap underneath existing widgets, so it is not a primitive admission.

### A mark's size should be able to carry a count, and a map should be able to carry time

Raised 2026-10-31 by the practitioner, on the label ceiling: *"The 24 marks cap might not be
realistic for a public health map because outbreaks can easily go into hundreds of marks, the
point being to visualize point density."* And, on why South London has none: *"We did not
visualize point density for South London because we did not have individual records but if we
did that's one of the maps we would first draw."* **Individual records** meaning person
records — *"person, place and time"* — which is to say a line list.

The ceiling itself was not the obstacle. `LABEL_CEILING` bounds how many marks a figure
**names**, not how many it draws, and a layer over it is drawn unlabelled with the Inspector
saying so. The cap that does bind a spot map is `pointLayers`: **2,000 records combined** across
at most 8 layers, a hard stop that `map_output` and `table_output` both pass through.

**This repository holds exactly one line list, and it is not South London.**
`examples/hagelloch-1861/cases.json` is 188 measles cases, one row per child, qualifying on all
three: person (age, sex, family, and the infector), place (household coordinates), time (dates of
prodrome, rash and death). It is already wired as the `hagelloch` template. South London cannot
exercise any of this and is not the example to reach for — its unit is the sub-district.

#### 2. The curve and the map are the same children, and nothing joins them

Found 2026-10-31 by reading `src/hagelloch-example.ts`. The example branches the one `cases` node
two ways — `cases → curve → chart_output` for when, `cases → map_output` for where — and its own
comment states the intent: *"the curve above and the map below are the same children, which is
what this example exists to demonstrate."* They are, and **the two branches never rejoin**. The
curve knows the dates. The map draws all 188 at once.

For a line list that is the bigger gap, because person-place-time is one observation and FW
currently renders two projections of it side by side. A static density map of a whole outbreak
shows concentration; a map in time slices shows **spread**, which is the question an outbreak
investigation is actually asking, and Hagelloch has the infector column to check an answer
against. Not specified here: whether that is a parameter on `map_output` (draw the records in a
period), a filter widget upstream of it, or a small-multiple output. It is a design question and
belongs in an experiment record before any of it is built.

#### What this does not establish

A graduated mark is not a density estimate and not a rate. It shows where the counts are large,
which is also where the people are — the denominator problem is the *Snow's denominator* item
above, and `snow-gboh` is the only data here that carries one. Kernel density and hot-spot
detection stay under *Gap: spatial statistics* below; this is the renderer, not the statistic.
Binned density is a third thing and is closer than it looks: `src/geoprivacy.ts` already counts
points per H3 cell and shades none of it, because it was built to report disclosure rather than
concentration. And a map in time is not an epidemic curve: the curve has a denominator of days
and the map does not.

**Not urgent**, at the practitioner's direction 2026-10-31. One thing to weigh before building
the graduated mark: the aggregation FW already has may be the better map for Soho.
`summarize_points_to_polygon` with `valueField: 'DEATHS'` puts deaths into nearest-pump
catchments, and there the polygon is the hypothesis. A graduated mark asks a reader to compare
circles; a catchment asks the question Snow was asking.

### Gap: spatial statistics

Named 2026-10-10 while decomposing the process stages. The studio computes the
mean centre of a point layer and compares two of them. That is the whole of its
spatial statistics.

Absent: clustering, spatial autocorrelation, kernel density, hot-spot detection,
nearest-neighbour index. For a GIS studio serving public health, hot spots are
the obvious one — "where is this concentrated, and more than chance would
explain" is a question practitioners ask constantly and this cannot answer.

Worth settling before building any of it:

- **What question each answers, in a practitioner's words.** `mean_center` passed
  that test; a Moran's I widget that reports a coefficient and a p-value may not.
- **What the result must not be read as.** A hot spot is not an outbreak, and a
  cluster of reports is not a cluster of cases — reporting effort varies by
  place. This is the same shape as the sea-level limitation, and a statistic that
  arrives without it will be over-read faster than a map is.
- **Whether it needs a new carrier.** A global statistic over a layer is a value
  with a significance, not a point layer, and nothing today carries that. A local
  statistic gives every feature its own score and fits the existing points
  carrier, so the two are not one piece of work.
- **The zone problem.** Any cell- or area-based statistic changes with the
  zoning. The glossary now warns about this for summaries; a statistic makes it
  sharper, because the number looks more authoritative.

Not started.

### Registry format

- **Per-port evidence in widget metadata**, per
  [66](docs/experiments/66-ports-as-schema-binding.md): each port records its carrier, roles,
  fitness conditions, how each is enforced and which test covers it. `validate:widgets` must
  resolve every named test and fail on a missing one, or the field becomes a place to make
  claims. The widget-level `validationStatus` then becomes **derived** from the weakest level
  across its ports, like `classification.json`, which also raises the ceiling that currently
  forces all 39 releases to declare `application-only`.
- **A generated connection matrix.** 1,700 candidate producer-to-input pairs, 200 allowed,
  1,500 refused, and one unit test asserting a refusal. The matrix is a pure function of the
  declarations, so it can be computed and frozen as a fixture where a contract change shows up
  as a diff.

### Records and vocabulary

- Add the ten sea-level competency questions to
  [44](docs/experiments/44-ontology-competency-questions.md), including the four the design
  refuses to answer. [47](docs/experiments/47-sea-level-pack.md) committed to this.
- Correct the stale navigation in [47](docs/experiments/47-sea-level-pack.md): its header
  still says the host lacks the tabular port, and it claims eight pinned file digests where
  the catalog pins five.
- **Decision:** rename `parity` to `concordance`. In public health, parity is the number of
  births a woman has had. Touches [57](docs/experiments/57-parity-evidence.md) and
  `validate-widgets.mjs` output.
- **Decision:** whether the design audit should be ten checks or fewer. A ten-check gate
  with its own vocabulary is a real barrier to contribution, but it is what caught the
  defects above.
- Drop "internal primitive" as a term — it is a sentence pretending to be a term.
- Link [the glossary](docs/glossary.md) from the README.
- Add a term rule to AGENTS.md: a new term must be explainable in one plain sentence with
  an example, or it is not ready to be named.

### Browser coverage

**Resolved 2026-10-09: WebKit is at 84 passed, 0 failed, 1 skipped — the same as Chromium.**
Full account in [70](docs/experiments/70-webkit-parity.md). The position had been unchanged
since the 0.5.x CHANGELOG, at 42 passed and 37 failed, with the failures untriaged.

Three causes, in the order they were found:

- **Playwright 1.63.0 could not navigate while offline in WebKit.** 23 of the 37 failures were
  this one message. Four workarounds were measured and all four failed before the dependency
  itself was suspected; upgrading to 1.64.0 fixed it and recovered 24 tests. The dependency
  should have been the first suspect, not the last.
- **WebKit cannot store a Blob or a File in IndexedDB.** `storePDFs` wrapped every value in a
  Blob, so in Safari no attached PDF and no retained raster window could be stored at all —
  a shipped feature that did not work, found only because a second engine ran. Fixed by storing
  bytes. It was hidden for as long as it was because the abort handler asserted a full disk and
  discarded `tx.error`.
- **A controlling service worker hides requests from Playwright in WebKit.** The last two
  failures were tests whose simulated network conditions silently did not apply, so the app was
  correct and the tests were wrong. Behavioural claims now use `setOffline`, which works in both
  engines; the one test that substitutes a fixture uses `serviceWorkers: 'block'`.

Remaining here:

- **Firefox has never been run.** `playwright.config.mjs` supports it and nothing is claimed
  for it.
- `tx.error` was not the only place a failure path asserts a cause it has not observed. Worth
  a sweep: an error message that guesses is believed.

### Toolchain

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): Parity is now 67 entries over 46 widgets.*

- Four of 39 widgets have parity evidence recorded; `clip_raster` is partial, where
  all-touched with a one-pixel margin differs from the reference on 61 cells because the
  reference models the margin as a 3×3 dilation.

### Dashboards

- **chartgpu.io** — practitioner's note, 2026-10-23: worth looking at when dashboards come up.
  Nothing has been read or measured yet, so nothing is claimed for it. The question to put to it
  when we get there is whether a GPU chart renderer answers the volume problem the 1,011,401
  polylines already demonstrated for Leaflet (769 ms to add, 824 ms to zoom), or only moves it.

### Deduplicate, after the main problems are finished (practitioner, 2026-11-02)

- Polygons: same-place by overlap. Test on building footprints from two open sources.
- Point and polygon: the same facility as a point in one dataset and a polygon in another. Point inside, or within a set distance of the edge. Settle what shape a merged record has.

### Citation builder for References (practitioner, 2026-11-02, after deduplicate)

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): APA 7 and Chicago author-date renderers exist. Left: the choice in the interface, a DOI lookup.*

- Built 2026-11-02, experiment 165. Still open: an author-year style choice, and looking a work up by DOI.
- Every item in References cites something. An authored note in References is written with a citation builder, reusing `Citation` and `renderCitation` from `input-provenance.ts`, with gaps shown before saving. Nigeria's seven references then move to structured citations.

### Next worked example: NYC child asthma and ozone (practitioner, 2026-11-03)

- **Data:** Lian et al., Zenodo [10.5281/zenodo.22757330](https://zenodo.org/records/22757330), CC BY 4.0 for the authors' own materials. `Data/Core/Derived/analysis_master_raw_rebuild.csv`: 3,653 daily rows, 2016–2025, citywide asthma-syndrome ED `count` for ages 5–17, with `o3`, `pm25`, `no2`, `tmean`, lags, `stratum`, `holiday`, `total_ed`.
- **Check against:** the authors' archived Table 2, RR 1.061 (1.035–1.088) per 10 ppb ozone, time-stratified multipollutant Poisson on 3,643 days and 123,265 visits. No published or preprint paper, so "checkable" means against the archived outputs; the app computes crude comparisons only.
- **A by-hand question:** the June 2023 Canadian smoke days, 49 visits on 2023-06-07 at PM2.5 190 µg/m³ against a June 1–5 mean of 25.
- **Before shipping the data:** read NYC DOHMH EpiQuery's terms for the daily counts (the package says to check DOHMH, EPA and NOAA terms); run the package's own R code to confirm the archived numbers.
- Research notes and ranking: `reports/Climate asthma worked examples.md` in the workspace root.
- **Decided 2026-11-03:** NYC.gov reserves all rights to the counts, so they are fetched from the authors' Zenodo record at open, never republished (experiment 170). Repository `example-2025-nyc-ozone`, documents only.
- **Later (practitioner, 2026-11-03):** augment with real downloads from remote sensing providers beside the monitors the authors used, such as satellite-derived PM2.5 or ozone, aerosol optical depth, or NOAA HMS smoke for June 2023, fetched at open by the same mechanism.
- **Remote sensing: the plan (practitioner, 2026-11-04).** [EO discovery and tabular integration for the NYC asthma example](docs/research/eo-stac-nyc-architecture-and-plan-2026-11-04.md), a research note generated with ChatGPT and committed by the practitioner: an EO Satellite Viewer and a STAC Browser as widgets, a STAC branch that creates a daily measurement table, and a merge with the Zenodo table by date. Proposed, nothing established. Its phases:
  - **0 · contracts first**, as a numbered experiment with an admission review: the original variable and lag definitions (now in the authors' dictionary, readable through experiment 172), one NYC boundary, the time basis, a short NO₂ pilot interval, and the table representation. The note flags two limits this application has: `DataTable` carries one value per row, so several numeric measures need an adapter or a contract change; and tables are capped at 20,000 rows (7 measures × 3,653 days is 25,571).
  - **1 · access, all three tracks**: a source matrix for NO₂, PM2.5 and ozone with real bytes decoded in a browser, not metadata alone (experiment 91 is where STAC access was first examined).
  - **2 · table preparation and a numeric merge**: a left join from the Zenodo table that never multiplies the counts, with duplicate keys, missing dates and name collisions shown before committing. Relate and Append are not to be widened into it silently; this is the "Relate as a merge" item with a concrete case.
  - **3 · NO₂ end to end**, then **4 · PM2.5** (AOD kept as AOD; a surface estimate only from a product that makes one) and **5 · ozone** (total column, partial column and surface kept apart; an 8-hour maximum needs the within-day sampling to support it), each with its own exit evidence.
  - **6 · full period and new models**, and **7 · practitioner evaluation**.
  - The measurement dictionary it asks for (variable, unit, spatial and temporal statistic, coverage, product and lineage) is experiment 172's column descriptions extended, not a separate mechanism.

### Next: what the columns mean (practitioner, 2026-11-03)

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): Stata's value labels are now kept (src/stata.ts). Left: value codings, a CSVW sidecar.*

Design and first measurement in [experiment 172](docs/experiments/172-what-the-columns-mean.md). Describing columns is the practitioner's step.

- A Columns step in Table input: label, unit, description per kept column, as a CSVW table schema with QUDT units.
- Pre-fill from Stata variable labels (the reader skips them today) and from an imported dictionary (CSVW, Frictionless, or a CSV dictionary mapped by the practitioner); unconfirmed until accepted.
- **Match a codebook mechanically** against its tables (names, declared codes against values, missing counts) and test it on the three examples that ship metadata: NYC (all 92 agree), London (labels in the file), Salmonella (68 of 82 columns unmatched by name, `sex` as text, `schule`/`ausbildung`/`biolm` values outside the declared coding). The Salmonella codebook is xlsx, which Fieldwork does not read.
- An undescribed kept column is a finding; declarations travel on the table, reach receipts and figures, make a run stale when edited, and export as a sidecar.
- Write the Salmonella findings into that example's README data notes when the match is built, so the authored notes can cite them.

### Worked example manuals (practitioner, 2026-11-04)

Experiment 173. The Manual tab is built and NYC has a manual.

- Manuals for South London, Oswego, Nigeria and Salmonella, each performed by its from-scratch test.

### Regression (practitioner, 2026-11-04)

Built (experiment 167): NYC's 1.061 and Salmonella's 96 and 18 reproduced on the authors' data.

- Later, as the design said: conditional logistic regression for individually matched studies, interactions.

## Known and recorded, not yet scheduled

- **Several CSVs from a folder, or a hierarchy of folders** (2026-12-10). The practitioner: *"what if we have a
  scenario where we need to read several CSVs in a folder or a hierarchy of folders."* Today Tabular data reads one
  file; several are accepted only when all are PSMSL's `.rlrdata` (0.29.0, bundled into one zip and read as one
  table). Anything else is refused with "Choose one file".

  **What the browser allows.** A file input with `webkitdirectory` picks a whole folder, subfolders included, in
  Chromium, WebKit and Firefox; each file carries its path in the folder (`webkitRelativePath`). A zip of the folder
  works the same way through `fflate`, already used for PSMSL. Neither needs a server.

  **To settle with the practitioner before building:**
  - Stacked into one table, with a column naming the file each row came from, or one table per file.
  - Whether the folder names become columns, as in `country/2024/week-12.csv` giving country and year. The path
    states them, so carrying them forward is the default: what the data states is carried, not typed again.
  - Files whose columns differ: diagnosed on the widget and the data quality tab, never refused. Which file lacks
    which column is the finding.
  - No cap on the number of files or their total size unless one is decided.

  Check the closest widgets first: Tabular data's reader and the PSMSL bundling are the base; this is widget
  evolution, not a new widget and not an experiment.

- **GeoPackage boundaries** (2026-12-08, [Gemini's review](docs/audits/code-review-2026-12-08.md)). `src/wkb.ts`
  decodes every WKB geometry and nothing in the application uses it; Point data's GeoPackage reader lists point layers
  only, and no other reader opens a GeoPackage. Whether Polygon layer should read boundaries from one through it is
  the practitioner's call. `abortMessage` likewise has no application caller and is kept for its tests. **Done
  2026-12-08** for the boundaries (the practitioner: *"Yes to Geopackage"*): Polygon layer 0.9.0 reads a GeoPackage's
  polygon and multipolygon layers through `wkb.ts`. Not done: line layers from a GeoPackage, and a layer declared
  `GEOMETRY` that holds polygons, which is not offered. `abortMessage` stands as it was.

- **Checks 26 and 40 cannot run in the lab's browser kernel**: neither rapidfuzz nor jellyfish is in Pyodide v314.0.6.
  Both pass in CPython only. Check 41 passed in the browser kernel on 2026-11-09. A Jaro-Winkler written in the lab
  would run there, but would not be by other authors.
  *Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): The lab's browser kernel is now gated in CI; only checks 26 and 40 are excluded.*

**A computations audit: does the code state the equation the source paper states?** Named by the
practitioner on 2026-10-30, while refusing an argument made in
[151](docs/experiments/151-typesetting-an-equation-a-practitioner-wrote.md): *"How can a formula be
rendered wrongly in a publication if that formula actually comes from the widget that did the
computation? The provenance trail there is direct, all the way to the authors who originated the
equations. We just need to validate that what came from the source papers is what got translated
into code, that's a computations audit."*

The distinction it draws is one this project had not been making. A renderer can only be faithful
to the LaTeX it is handed, and a unit test can only be faithful to the arithmetic somebody wrote
down in it. **Neither checks the step before both**: that `rate`, `rate_ratio`, `epi_estimate`,
`two_by_two`, the geoprivacy displacement and the travel-time model compute what the papers they
came from say they compute. Every one of those already carries a citation in its widget record, so
the audit has a list to work from and a defined finish: for each computation, the source, the
equation as that source states it, the implementation, and whether they agree.

It is worth more than it looks, because it is what secures a number in a publication. Rendering an
equation, which was built on 2026-10-30, does nothing for it either way.

**Raised the same day, by the thing that does not close it.**
[151](docs/experiments/151-typesetting-an-equation-a-practitioner-wrote.md)'s amendment of 2026-10-30 made `rate`, `rate_ratio` and
`two_by_two` machine their equations into a Methods note, typeset, with a citation where a source
has been read. Every formula in those notes was read off the implementation, so a reader now meets
a typeset equation attributed to Katz or to Woolf whose agreement with Katz or Woolf nothing has
checked. The gap did not widen; what changed is that it is now in front of a reader rather than in
a source file, and a formula set in mathematics is read as more checked than a number, not less.

**The worked-example audit, 2026-10-29, and what the practitioner took from it.** Generated by
`scripts/audit-worked-examples.mjs` into
[docs/audits/worked-example-audit.md](docs/audits/worked-example-audit.md), wired as
`validate:example-audit` so the document cannot drift from the code. The practitioner's reading
of it, the same day:

> My takeaway from the audit is to develop more robust worked examples like the John Snow ones.

**That reframes the list below.** Four of the seven recommendations are answered by building
examples rather than by changing the palette — R1, R4, R5 and R7 — and a fifth, R2, may dissolve
once an example poses the problem those widgets solve. The audit measures a shortage of worked
examples at least as much as a surplus of widgets, and the five Snow-related examples already
reach 32 of 54 widgets, which is the evidence for the direction: an example that poses a real
problem exercises a great deal of the palette at once.

The numbers, as measured on 2026-10-29:

- **R2 · 7 widgets no workflow reaches**: `buffer_point`, `deduplicate_points`,
  `fill_interior_gaps`, `measure_area`, `sample_raster`, `slr_threshold_comparison`,
  `summarize_combined_area`. Not a retirement list; D11 is the question and this audit does not
  answer it.
  *Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): The audit now lists 10 widgets, and `deduplicate_points` is `deduplicate_records`.*
- **R3 · What a monolith and its decomposition owe each other in evidence.** Use propagates from
  a composition to its members and not from an equivalent monolith, so four widgets read as
  unreached while a workflow performs their work. An admission-criteria question, left uncounted
  until it is settled.
- **R4 · `south-london-1854` is the sole evidence for 11 widgets.** Restructuring it could take
  that evidence with it and nothing would report the loss.
  *Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): The only such example now is `snow-geoprivacy`, for 3 widgets.*
- **R5 · One workflow of six has a from-scratch rebuild.**
  `tests/recreate-from-scratch.browser.mjs` proves `south-london/ground` can be built from an
  empty canvas and published files; the other five and all 11 shipped examples are unproven. It
  is the only test that can show a parameter is reachable from its own panel.
- **R6 · A declared source is read as present, never as reachable.** `validate:examples` verifies
  the pinned bundle's digests; nothing verifies a shipped example's declared source, so a dead
  URL reads as declared.

And then, on the same reading:

> Many examples are half baked.

Measured, so it is a number rather than an impression. Four conditions, none of them invented for
the purpose: every data-carrying node names its source, no widget is attached to the example by
name, the inputs are published as files a reader can download, and a rebuild from an empty canvas
exists as a test.

**No shipped example meets more than two of the four.** `hagelloch` and `raster` meet two,
`sea-level` meets none, and the pinned `south-london-1854` meets three. Node count does not
predict it: `snow-isochrone` is the largest example at 18 nodes and meets one.

**The cause is one decision, not eleven oversights.** Every shipped example fails the published-
inputs condition for the same structural reason — a shipped example's data lives in this
repository's source, not as files a reader fetches. That is also what makes a from-scratch rebuild
impossible for all eleven and possible for the pinned one. So "more robust worked examples" has a
precondition: an example's inputs have to be publishable, which the pinned-repository shape
already solves and the shipped shape does not.

What a robust example looks like, read off the one that passes: every input a published file with
provenance and a digest, no widget attached to it by name, a from-scratch rebuild as a test, and
a question worth asking rather than a tour of the palette. South London meets the first three as
of 2026-10-29 and is the only example that does.

**`case_series` has taken a table since 2026-10-16 and has never offered a control for it.** Its
`source` param switches the `cases` port between points and a table, and nothing in the Inspector
sets it, so table mode is reachable only by opening an example workflow that already has it — the
Soho curve. `rate` gained the same param on 2026-10-24 and got the control at the same time
([experiment 134](docs/experiments/134-a-rate-from-a-table.md)), which is what made the older gap
visible. Two widgets with the same shape should not differ on whether the practitioner can reach
half of it.

Its release is stale for the same reason: `widgets/releases/case_series/0.1.0.json` declares the
points port only, and the table variant arrived without a release. That is not a registry
violation — the port check compares the release against the static `TYPES` declaration, not against
`nodeInputs`, so a per-param variant is invisible to it and lives in the release note instead. Both
`rate` 0.2.0 and `case_series` state the variant in prose. Whether a port whose type depends on a
param should be expressible in the release schema rather than described in a note is the open
question, and it governs every widget that does this.

**A record can no longer be excluded by judgement, and nothing replaces that.** `coverage_check`
was retired on 2026-10-21 at the practitioner's decision, as redundant with `clip_points_to_area`
and the map — which it was, for the SPATIAL question. It also did something no widget now does:

- A reviewer could exclude one record with a **written reason**, and the reason travelled into the
  N3 as `fw:exclusionReason`.
- The exclusion was pinned to a **signature of the record's whole content**, so editing the record
  lapsed the exclusion instead of letting a stale judgement ride on changed data.
- The decision came from an **N3 rule the reasoner evaluated** — `{ ?r fw:excluded true. } => { ?r
  fw:coverageDecision fw:Excluded. }` — rather than from code, which is one of the few places this
  application reasoned rather than computed.

A clip answers "is this point in the area". It cannot answer "this record is wrong, and here is
why", and the two are different questions. Saved workflows that held exclusions carry them in the
migration stamp, inert, so nothing was lost from a file — but there is no way to make a new one.

What would settle it: whether the capability belongs to a widget of its own (a record review that
takes any point layer and emits decisions with reasons), to the existing `apply_ruleset`, or
nowhere because a judgement about a record belongs in the source data. That is a question for the
practitioner, and it is recorded here rather than assumed.

**Built 2026-10-21: `deduplicate_points`.** The practitioner asked for it on 2026-10-20 — *"health
facilities can be deduplicated by name and point location. By name can be algorithmic match or
exact match, but we can study the OSM and Overture Places data sets before we decide what would
work"* — and this entry said the rule was the unknown and should be measured first.

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): The widget is `deduplicate_records`. Left: the threshold measurement on North Kivu.*

What changed is where the rule came from. On 2026-10-21 the practitioner pointed at a record-linkage
command in an earlier repository of their own, where the contracts were already settled:
blocking before comparison, binary contributions rather than a blended score, three classes rather
than merge-or-not, missing never agreeing with missing, and an authority boundary that classifies
without deciding. The widget takes those and adds the spatial comparison.

So the rule is not guessed — but **the thresholds still are**, and the release says so: they are
proposals, not measurements. What this entry asked for is still owed, and is now cheaper to get
because the widget reports it: run it over North Kivu's OSM, Overture and HDX layers with a
generous blocking distance, and read off how many pairs match exactly by name, how many only after
normalisation, and the distance distribution of the candidates. That is the evidence the defaults
should be set from.

**The street network has no travel mode, and a travel time has no bound.** The download applies
one walking filter, while `reachable_nodes` already offers walking, cycling, driving or other with
per-mode speed bands — the mode is declared where it cannot be honoured and absent where it would
be. On the Soho walk graph this repository ships, 56.7% of edges and 48.1% of edge length are
types a driving filter excludes, and 28.1% carry a vehicle one-way restriction the parser ignores.
The practitioner, 2026-10-20: *"For current day investigations, these speed limits matter as a
ceiling (best case travel time). Worst case travel time can be researched."* So a time computed
from a posted limit is a bound, and the bound points the wrong way for an access claim: it can
rule a site out of a catchment and cannot rule one in. `maxspeed` is read nowhere today, is free
text where it exists, and covers 66.9% of drive-usable edges in central London. Recorded as
[126](docs/experiments/126-travel-time-as-a-bound.md), with the two directions
`street-network-declares-a-travel-mode` and `travel-time-from-a-posted-limit-is-a-best-case`.

**A narrative framing stage, before the first widget.** The practitioner, 2026-10-17: *"There
must be something in the beginning that helps the user design the frames of the story … And this
step precedes the use of the study area widget."* Recorded as a **framework incompleteness**
rather than a caveat in [119](docs/experiments/119-can-this-tell-a-story.md), because under
developmental evaluation finding the framework incomplete is a result. Today the first question
this application asks is spatial; nothing asks what the work is for. Frames are **not** the
medium — *"could be a scientific publication or a poster or an infographic but nevertheless needs
the rigor required to achieve the narrative goal"* — so the structure and the form are separate
choices. Candidates: person/place/time (native, already this project's vocabulary), STROBE (22
items, and notably silent on figures and maps), Segel and Heer's genres (form, not frame). The
smallest useful step is one declared frame that a run reports against, **including when the run
does not support it**.

Refined the same day, and this is what makes the idea safe. **A frame states a question, not a
conclusion** — *where did the outbreak reach*, not *it clustered around one pump*. **Or, for a
scientific publication, it declares the result as a null hypothesis**, which is the falsifiable
form the field already has: STROBE's item 3 asks for specific objectives *"including any
prespecified hypotheses"*, so a frames stage would be producing what the reporting standard
already requires. Prespecification is also the recognised guard against **HARKing** —
hypothesising after results are known — which is the formal name for the hazard of fitting data
to a frame.

**And the arc must be revisable, with the revision recorded.** Mintzberg's deliberate, emergent
and realized strategy applied to an account: what was intended before the data was seen, what
contact with it forced, and what the published thing actually argues. All three are provenance,
which this project already knows how to carry. The difference between the first and the third is
the number nothing records today — and it is also the evidence that a prespecified hypothesis was
not quietly rewritten after the fact.

**Revisit the Gaborone ABM notebooks for smaller worked examples.** (Old Naledi retired 2026-11-11; the notebooks remain
the source for a later Gaborone example, and for experiment 199.) Worked example 02 Old
Naledi was derived from them, and the practitioner, 2026-10-17: *"That's a complex set of
notebooks and has a lot of potential smaller examples."* 02 currently carries two pinned
rulesets and a whole diagnostic-access chain in one canvas; the notebooks behind it are a
source of narrower exercises that would each demonstrate one thing. Map them the way
[`cholera-notebooks-to-primitives.md`](docs/research/cholera-notebooks-to-primitives.md) maps the
cholera studies — operation by operation, against the palette — before deciding which become
examples.

**Multi-member study areas.** The widget stays — `fw:studyArea` is
`rdfs:subPropertyOf prov:used` with `rdfs:range fw:StudyArea`, so a parameter could not
satisfy the declared range and the receipt would weaken. But `fw:StudyArea`'s own comment
already proposes membership: *"multiple named, disconnected features without requiring a
dissolved aggregate geometry"*. That turns the three-cities comparison from three nodes
into one area with three members — the clutter the practitioner described, removed without
touching twelve port contracts or any receipt.
[120](docs/experiments/120-the-study-area-as-a-declared-resource.md).

**Measurement scale on a field binding.** A binding declares `kind: number | boolean | term`,
and `term` covers both *clinic / pharmacy / health post* (unordered) and *NoDeaths / Few / Many*
(ordered). The ruleset worked example produces the second kind and nothing records the order, so
a map drawing those bands cannot know a sequential ramp is right and a qualitative palette is
wrong. Found 2026-10-17 while assessing cartographic design research
([research/cartographic-ontologies.md](docs/research/cartographic-ontologies.md)); it blocks any
honest design advice, and the place to declare it is the authored rule form, where the bands are
written and the practitioner already knows the answer. Nominal, ordinal, interval, ratio — a
second fact, orthogonal to `kind`.

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): Chart and Point data read the scale; Map's colour scheme does not.*

**2026-11-13:** declared on the column instead, where its meaning is: [211](docs/experiments/211-the-measurement-scale-of-a-column.md)
built the scale and codes on Tabular data, with its data dictionary as a project asset. The binding's `kind` is
unchanged; Chart, the map's colour scheme and Point data do not read the scale yet.

**Hypothesis, the practitioner's, 2026-10-12: a decision class is its own widget.**
Not scheduled, and recorded so it is not re-derived. The claim: *"the policy widget after all may
be just a ruleset based widget that emits a decision class which can be defined externally within
a decision class widget."*

What makes it worth an experiment rather than a note is that today's work points the same way
without having set out to. With its ruleset extracted, `policy`'s only residual is an explanation
sentence, and that sentence restates the ruleset's conditions in prose — so the widget is already
close to "a ruleset-based widget and nothing else". The part the hypothesis adds is where the
**output vocabulary** lives. Today each ruleset declares its own: `fw:decision` over
Review/NoFlag/Unknown, `fw:zone` over five values, `fw:evidenceLevel` and `fw:service` over four
each. Under the hypothesis those are not ruleset-internal — they are a declared artefact of their
own that a ruleset *targets*, and that a practitioner can define.

Three things that would decide it, none of them done:

- **Do two rulesets ever target the same class?** `outreach-criteria` and `access-review` both
  conclude `fw:decision` over the same three values, which is evidence for the hypothesis: one
  class, two rulesets. `nb06-evidence` concludes two predicates nothing else uses, which is
  evidence against, or evidence that a class can be private to one ruleset.
- **Would it collapse widgets or add one?** A decision-class widget is a new palette entry, so it
  must retire more than it adds or it is the failure this project spent 2026-10-12 undoing.
  Against: the four rule widgets are already collapsing to one.
- **Where does the unknown value belong?** Every vocabulary must include one
  ([65](docs/experiments/65-ruleset-as-data.md)), and if the class is external then the class owns that
  rule rather than each ruleset repeating it.

Related: the explanation gap named in [65](docs/experiments/65-ruleset-as-data.md) may belong to the
decision class too — a class that owns its values is the natural owner of how each value reads.

**Audit the worked examples for their exact derivation and source.** The practitioner's
request, 2026-10-12. Not scheduled. What is already known, measured the same day, is enough to say
the audit will find something:

Nine example variants ship. **Four** carry a `provenance.json`, and the four use **four different
schemas** — no shared key beyond `files`:

| Example data | Declares |
| --- | --- |
| `john-snow` | `retrieved`, `pointsRevision`, `networkRevision`, `files`, `transforms`, `notice` |
| `snow-gboh` | `retrieved`, `source`, `sourceDigest`, `publisher`, `documentation`, `originalSource`, `licence`, `files` |
| `manila-sea-level` | `builtAt`, `builtBy`, `environment`, `projections`, `sites`, `facilities` |
| `old-naledi` | `repository`, `commit`, `files`, `notes` |

So only one of the four declares a **licence** and a **publisher**, and only one declares an
`originalSource` distinct from where the file was fetched from. Nothing validates any of this,
because there is no shape to validate against — which is the same failure the widget releases had
before `validate:widgets`, one level out.

And the heat demo, the geoprivacy example and the raster example have **no data directory at all**:
they are synthetic, built in code. That is legitimate and it is not declared anywhere a reader or a
script can see. "Synthetic, authored for this demonstration" is a provenance claim, and an absent
file is not that claim — it is indistinguishable from an omission.

What the audit should answer per example, which is the shape the four files between them already
half-declare: what the original source is, who published it, under what licence, what was retrieved
and when, what digest it had, what transforms were applied, what is synthetic, and what a reader may
not conclude from it. `snow-gboh` is the closest thing to a model.

Why it matters beyond tidiness: [56](docs/experiments/56-basis-behind-identity.md) is about the basis
behind an identity, and the ruleset work of 2026-10-12 found that the one ruleset claiming a
*published* basis cites three papers that resolve to nothing a reader can open. The examples are the
other half of that question, and nothing has asked it of them yet.

**A `table` → `points` widget: the gate by which table values become GIS coordinates.**
The practitioner's framing, 2026-10-12, and recorded rather than built because it is a **new
widget** — plus one against a target of 41 at 46 — and that trade should be made deliberately.

**It would be the first addition where adding is clearly right.** The budget is answerable to
empowering practitioners in field workflows, and today a practitioner who imports their own CSV
with latitude and longitude columns **cannot make it spatial inside a workflow**. Measured: three
widgets consume `table` and all three emit a table or decisions; the only ways to obtain `points`
are `observations` (edits data), `samples` (generates a grid) and `find_health_facilities`
(fetches from a source). None converts.

**The conversion already exists in code and is unreachable from the graph.** `csvPoints` in
`src/input-data.ts` is exactly `points_from_xy`: it names the x and y columns and declares the
unit. It is called from two **file-import dialogs** only — the ordinary import, which reads
degrees, and `reproject-ui`, which reads UTM metres and converts. So the capability exists for a
*file* and not for a `table` already in the workflow.

The contract, which the 2026-10-12 work already settled:

- in `table`, out `points`
- the x column and the y column, chosen by the practitioner, with the explicit mapping longitude
  is x and latitude is y
- `units`, required and undefaulted — `'degree'` or `'metre'`, because geopandas will not build a
  GeoDataFrame without a CRS and this project's one CRS is an invariant, not an absence
- for metres, the UTM zone and hemisphere, reusing `reprojectToCRS84`, since a projected CSV is
  the case `reproject` exists for

**What it must say it cannot do.** An axis swap is undetectable by range whenever |longitude| ≤ 90,
which includes both worked examples this project ships: a swapped Soho pump lands off Somalia and a
swapped Gaborone facility lands in Algeria, both as perfectly valid coordinate pairs. What catches a
swap is the study area — every record reads Outside and `coverage_check`'s `canProceed` goes false.
The widget should not imply otherwise.

**What it unlocks beyond the obvious.** `case_series` builds a FeatureCollection with every
geometry null from a table and casts it `as unknown as PointCollection` to reuse the point-based
path; with a real conversion it consumes the table directly and the cast goes.

**Shared mechanism, not a second one.** Choosing which column means what is
[61](docs/experiments/61-input-dimensions.md)'s problem, and the role binding
[65](docs/experiments/65-ruleset-as-data.md) needs for rulesets is the same mechanism. 65 already says
whichever lands first should be built so the other can use it; this is the second caller arriving.

**Finish aligning the vocabulary to standards.** Started 2026-10-12 and parked deliberately, so
housecleaning is not displaced by it. The ledger is `ontology/vocabulary-basis.json`.

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): 76 terms aligned, not 3. Left: CiTO, ADMS and VoID candidates; nothing reads `departedCeiling`.*

Where it stands: **3 of 263** declared `fw:` terms carry an alignment, up from **0**. The three are
`fw:byteSize` ≡ `dcat:byteSize`, `fw:member` ≡ `rdfs:member`, and `fw:memberOf` ⊑
`dcterms:isPartOf`. SHACL conforms.

**The decision is settled and makes this cheap: align, do not rename.** An axiom is data — no
migration, no saved workflow touched, receipts byte-identical — so this can be done a term at a
time with no big-bang. That is why it can wait.

What remains, in the order it should be done:

- **Read three specifications.** The candidates were *recalled*, not searched, and the ledger says
  so: **CiTO** for `fw:referenceRole`'s four citation roles, **ADMS** for
  `fw:implementationStatus`, and **VoID** for the roughly fifteen count properties. Partial
  coverage is the interesting answer — two roles aligned and two not would be a more useful result
  than either extreme.
- **Search the ten likely-conduct terms** rather than assume them cleared. `fw:claimsNoComputation`,
  `fw:valueUnitStatus`, `fw:basisStatus` and the rest are recorded as **unsearched**, which is not
  the same as none-found.
- **Then the ratchet**, in the shape `rulesets/ledger.json` already uses: a departed count that may
  fall and never rise, and every *none-found* entry carrying which standards were checked and on
  what date. That last part is the practitioner's point that the DE work is the discovery — a
  negative search result is a dated claim like any other, and a term cleared in October may not be
  cleared in November.

**An on-surface guide — a tour, and something that answers questions.** Asked for as an
exploration by the practitioner on 2026-10-15: *"add a Clippy like agent on the UI surface as a
guide to the UI — can provide a guided tour and answer questions."*

**Three different things wear that description, and they have almost nothing in common.** Which
one is meant decides everything about the cost, so they are separated here rather than scoped
together:

| | What it is | Needs | Offline |
| --- | --- | --- | --- |
| A | **A scripted tour.** Steps through the interface pointing at things, in a fixed order, with text written by hand | nothing new | yes |
| B | **An assistant that answers from the canvas.** "Why is this step refused?", "what produced this number?", "what can I connect here?" — answered from the workflow, the port contracts and the run receipts | query surfaces over things that already exist | yes |
| C | **An assistant backed by a language model** | a network call carrying the practitioner's canvas to somebody else's service | **no** |

**What already exists and should be counted first.** The playback behind *Play back the build*
is a guided tour of a worked example — it steps a real workflow one widget at a time and says
what each step revealed. The manual is one page per widget. Dive Deeper explains the assumption
behind ten of them. Experiment [44](docs/experiments/44-ontology-competency-questions.md) is
literally a list of questions the graph is supposed to answer, several of which it does. A
guide built on those would be assembling what is here; one built on a model would be answering
beside it.

**C has a cost this application has otherwise refused to pay.** Everything here runs locally:
no widget is fetched at run time, the reasoner is WASM on the device, and the one feature that
contacts an outside service — a basemap — says so in the interface and is off by default. An
assistant that sends the canvas away would be the first thing to break that, and a canvas is
not neutral: it holds case locations.

**What Clippy actually got wrong is worth keeping in view.** Not that it was an assistant, but
that it **interrupted** — it appeared uninvited, read what you were doing, and offered help
nobody asked for. The feature to copy is the one a practitioner opens.

**What would decide it:** which of A, B or C is wanted. A is small and could be built now. B is
the interesting one for this project, because every answer it would give has to come from
something the application can already show — which is a test of whether the ontology and the
receipts are good enough to answer a practitioner's question, and that is a finding worth having
either way. C needs a decision about sending a canvas off the device, which is a bigger
question than a help feature.

### The proposed shape: a **Field guide**, running an OODA loop

**The name.** A field guide is a book you carry and open *when you choose* — the invitation is
in the metaphor, which is the one thing Clippy got wrong. Its organising question is *"what is
this thing in front of me?"*, which is option B. It absorbs the manual rather than competing
with it: a field guide has an entry per species, so the per-widget pages become its entries.
And it claims no intelligence — nobody expects a field guide to be clever, only accurate and
indexed. *Assistant* and *Helper* claim agency and invite questions it cannot answer; *Compass*
implies it tells you which way to go; *Scout* implies going ahead unasked. A character or a
person's name is worse than all of them: anthropomorphism makes a reader trust a thing past its
evidence, which is what most of the effort in this project goes into preventing.

**What it looks like.** No face, no animation, no idle presence. An entry in the header beside
Help, opening a dialog in the same family as the manual and the catalog, which is a pattern
already here. Three sections: **this step** (the selected widget's entry, its ports, what it
will not do), **this canvas** (answered from the workflow, the port contracts and the last run's
receipts), and **a tour** (the playback, which exists, pointed at the current example).

**It opens when asked.** One exception is worth allowing: a refused run already names its cause,
so an *explain this* link there opens the guide at that entry — invited by a failure rather than
by idle watching.

**The loop.** The practitioner's framing, 2026-10-15: *Observe → Orient → Decide/Act.* It fits
because each phase maps onto something the application already computes, which is the whole
argument for building B rather than C:

| | What it does | Where it comes from |
| --- | --- | --- |
| **Observe** | what is on the canvas, what cannot run, what the last run found, what is declared and what is not | listed below — all of it exists |
| **Orient** | name the problem in the practitioner's terms, **with the evidence it came from** | the citation rule, below |
| **Decide / Act** | the options with what each costs, and where the action is unambiguous, a button that takes it | the zone advice already works this way: it states the cost and offers *Use zone 30N* |

**Twelve things Observe could read today, without anything new being computed:**

| | Signal | Already computed by |
| --- | --- | --- |
| 1 | a step with no ruleset chosen | `executionPlan`, which refuses it by name |
| 2 | a required input not connected | `requiredInputs` |
| 3 | a map with nothing wired to it | the run's refusal, in layer terms |
| 4 | a UTM zone that disagrees with the data, and what it costs | `suggestUTM`, `utmScaleFactor` |
| 5 | a ruleset pinned to a superseded version | `supersession` |
| 6 | provenance a step has not declared | `DeclarationGap` |
| 7 | sites the street network could not reach | the run alert |
| 8 | records no rule matched | `fw:unmatchedSubjectCount` in the receipt |
| 9 | a comparison whose units disagree | `authoredUnitProblems` |
| 10 | rules near the compile ceiling | `compiledRuleCount` |
| 11 | a cached build older than the one installed | the service worker's version report |
| 12 | a download that failed, and which instances were tried | the Overpass failover's message |

**The rule that makes it this project's rather than a generic help bot: every answer cites
where it came from — a receipt, a port contract, a manual page, a measurement — and links to
it. When it has no citation it says it does not know.** That is the provenance discipline
applied to a help feature, and it is also the honest constraint: it knows the application, not
the epidemiology. It must not guess, must not paraphrase a receipt into something friendlier
and less true, and must not answer a question about what the data *means*.

**The cheapest thing building it would prove.** Six of the eight refusals measured in
[112](docs/experiments/112-progressive-widget-reveal.md) already name the step that should have come
first. A Field guide that can answer *"why was this refused?"* from the receipt is reading
something the application already writes — and if it cannot, that is a finding about the
receipts rather than about the guide.

**Four concepts worth taking from ArcGIS Model Builder**, from the sideways sweep in
[116](docs/experiments/116-model-builder-sideways.md) over screenshots the practitioner uploaded on
2026-10-15. Each is independently useful and none depends on another:

2. **Validate without running.** `executionPlan` already computes whether a canvas is coherent
   and only Run reaches it. **Smallest of the four:** the reason first given — that a run
   downloads street networks — was wrong, and the practitioner corrected it. `network_input`
   downloads on its own button before the run, so the expensive unreliable part is already
   outside it, and a run costs seconds of local reasoning.
3. **Say on the node that it cannot run yet.** An unconfigured step says so in the Inspector, to
   somebody who has already selected it. The canvas is where the shape of the work is read.
4. **Declare the metric frame once per workflow.** *Partly built 2026-10-15: the study area now
   suggests the zone and, when an area straddles a boundary, names each candidate with the worst
   stretch it would cost. What remains is the Environments shape itself.* ArcGIS calls it an *Environment*: declared
   for the model, inherited by every tool, overridable per tool. Ours is a UTM zone in every
   measuring widget's parameters, refused when two disagree, with the cost of a wrong one
   measured in [100](docs/experiments/100-choosing-the-metric-crs.md). The better shape, and the only
   one of the four that changes what a saved workflow holds.

**A building-footprint widget.** Asked for by the practitioner on 2026-10-15. Specified in
[docs/widget-specs/find_building_footprints.md](docs/widget-specs/find_building_footprints.md),
which carries the source evaluation from
`digitaltwin-aas/gaborone/03a-Building-Footprint-Augmentation.ipynb` — five products compared
against one city, with Overture and 3D-GloBFP used for their height and Google Open Buildings
and Microsoft GlobalML excluded because they have none and their counts in informal settlements
are inflated by sliver detections. **The data question is closed; the contract question is
open:** of the five, only OpenStreetMap is reachable from a browser, so the widget either
acquires from OSM alone or imports a file prepared elsewhere. The specification recommends
import first and says why.

**Nothing converts a table into points.** Moved here from the blocker ledger on 2026-10-15, where
it had been `standing` while gating nothing. No widget takes `table` and outputs `points`, and no
widget anywhere names which columns hold coordinates — there is no `latField`, `lonField` or
equivalent in `src/`. So a practitioner who imports a CSV with latitude and longitude columns
cannot make it spatial. Three widgets consume `table` and all three emit a table or decisions; the
only ways to obtain points are the data editor, the grid generator and the facility search. Two
consequences are already paid for: `case_series` builds a FeatureCollection of null geometries and
casts it `as unknown as PointCollection` to reuse the point path, and `SpatialRelation` keeps a
`MissingLocation` value that conflates "the source omitted a location" with "this has no
location". **Lifts when** a widget takes a table plus a declared binding of which columns are
longitude and latitude, with a CRS, and outputs points; `SpatialRelation` becomes three-valued;
and `case_series` consumes the table directly. This is experiment 61's problem exactly — *"the
ability to say which column means what"* — and the same role-binding mechanism 65 needs for
rulesets, so whichever lands first should be built for the other to use.

**A workflow cannot require an old widget version, because a widget version labels code and only
one version of it is in the build.** Established 2026-10-15, correcting a claim made the same day
and withdrawn within the hour. The practitioner's question: *"Isn't the widget version a
representation of the overall code version?"* It is, and that settles it.

A widget release file declares *about* code — `implementation.files` lists source paths — rather
than carrying any. One build compiles one version of each of the 53 widgets, so there is no
mechanism by which a saved workflow could run an earlier one and nothing a node could usefully
pin: a per-node version would record what the workflow was *authored* against, not what can run
it. A ruleset is the opposite, and that is the whole reason the alert was buildable there: rules
are data, every published version ships in the same build, and a node selects one at run time.

**Withdrawn:** the claim that *"a receipt's widget version describes the build that wrote the
receipt, not the code that produced the result."* False. No receipt is persisted — only the
workflow is saved, and `result` is cleared on load — so every receipt is written by the build
that ran it, about the code that ran. `fw:catalogVersion` is truthful for its run.

What is left is smaller and is a real gap: nothing records which version a workflow was authored
against, so re-opening it under a later build cannot say "this was built against map_output 0.7.0
and you are now on 0.9.0, which changed the following." That is a question about authorship
rather than about computation, and whether it is worth a field on every node is the
practitioner's call — the Inspector already says what the current version changed, which may be
enough.

**The release change vocabulary has ten values and no definition.** Measured 2026-10-15 across
147 release files: `initial` (44), `baseline` (20), `added` (13), `changed` (4), `enhancement`
(1), `feature` (1), `minor` (48), `major` (6), `patch` (10), and one entry with no `kind` at all.
Four are semver, six are prose categories, and nothing says which means a practitioner must act.
`scripts/release-notes.mjs` derives `breaking` from three signals — `kind: major`, an explicit
`breaking`, a stated `migration` — and records the vocabulary in its output rather than quietly
normalising it, because a warning derived from a vocabulary nobody has agreed will be wrong at
some point and should be readable when it is. The ruleset layer is now the stricter of the two:
`major | minor | patch`, enforced.

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): Now 15 values across 882 release files.*

**Metres and angles are related through a constant, in nine places, with the same error.**
Audited 2026-10-12 by `npm run audit:metres`, which measures every site against a Vincenty
geodesic, in both directions. Metres into angles: `buffer_point`, `buffer_area`, `area` (circle
and box dimensions), `donut_geomask`, `samples`, `network_input`, `measure_area`. Angles into
metres, via the shared `distanceKm` haversine: `nearest`, `access`, `facilities`,
`slr_site_assignment` — the same magnitudes with the sign reversed. Three conversion methods that
look unrelated — a Turf buffer, a great circle on a mean radius, a flat 111,195 m per degree —
give the **same** answer to two decimals, because they are one approximation written three
ways. The error is directional and latitude-dependent: **−0.56% to +0.11% at the equator**,
−0.49% to +0.13% at Manila, 0.06% to 0.32% at Soho. So it is worst in the tropics, which is
where this project is aimed: a 500 m buffer in Manila is 497.6 m north–south and 500.7 m
east–west, and a 5 km scope spans 31 m. The two directions differ in consequence: a reported
distance that is 0.5% out is a reporting error, while `facilities` uses a radius as a
**membership** test, where a facility on the boundary can fall either side. Nothing is
corrected, because correcting it changes every one of those outputs and means re-pinning the
Lab's parity for the buffer widgets and everything downstream. Record: [101](docs/experiments/101-metres-into-angles.md).

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): gis-kernel-6 moved distances to the WGS84 geodesic (2026-12-02). Left: earth-8 and earth-9.* *Both fixed 2026-12-11 (0.227): earth-9 in `audit:metres`, earth-8 in `src/geodesic-buffer.ts`.*

**Numeric Inspector fields revert visually after a change.**
The model updates and the field does not. Affects every numeric parameter, not
one panel; measured on `mean-center-zone`, which predates the micro-workflow
work. Recorded in [92](docs/experiments/92-micro-workflow-on-the-canvas.md).

**A desktop build now has a settled rationale and no plan.**
Three reasons converge on it: acquisition no browser will permit
([69](docs/experiments/69-healthsites-acquisition.md)), STAC assets behind CORS or
authentication ([91](docs/experiments/91-stac-browser-integration.md)), and a
durable learning record, which as of 2026-10-11 is where learning belongs at all
([desktop and browser for learning](docs/research/desktop-and-browser-for-learning.md)).
Nothing is scheduled, nothing is designed, and the WebKit gate below comes
first. Recorded so that "the desktop app will do it" stops being a way of
agreeing with an idea without doing it.

**The widget audit covers 39 of 51 widgets.** It ran on 2026-10-09 and twelve widgets have
been added since without going through D1 in that table: `buffer_point`, `fill_interior_gaps`,
`find_health_facilities`, `micro_workflow`, `reachable_corridor`, `reachable_nodes`,
`sample_raster`, `snap_to_network`, `stack_polygons`, `summarize_combined_area`,
`summarize_hull`, `travel_time_band`. Each had an admission review at the time, which states a
kind, so the gap is in the audit's counts rather than in the record — but the counts should not
be read as current. Noted 2026-10-12 while restructuring the table.

*Checked 2026-12-11 ([sweep](docs/audits/todo-sweep-2026-12-11.md)): 62 live widgets now; the audit was last run 2026-10-19.*

### Found 2026-11-02, Nigeria report

- An input widget has no form to declare its source, so `derived` notes and automatic References need `provenance` written into the file. South London's was. Nigeria's works are authored notes.
- Machined notes on a map are one caption sentence. The report's findings are authored; nothing machines a sum of zero-dose children over years.
- Interactive map names no places, because labels need fonts from a server.
- Import tiles: confirm an import in WebKit against the real archive, and the map offline afterwards.

### Found 2026-11-03, building NYC

- **Worked example charts were left raw** (practitioner, 2026-11-03: *"That's the reason it's called a "worked" example."*). NYC's chart finished; `tests/worked-example-charts-are-finished.test.mjs` requires every pinned example's chart to carry its own title. Axis labels wait for column metadata. Nigeria's six maps and Oswego's map have no subtitle or source note; not written here, because captions are the practitioner's.
