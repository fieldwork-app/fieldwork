# Audit of Audits — Open Issues, Ledger Hygiene & Re-run Queue

_Created 2026-12-11 · Updated 2026-12-15_

**Audited state:** `next-batch-0.226` @ `02e2303b` (`0.226.0` in development; Validation Lab pinned at `3ccf026e`).
**Scope:** All **50** audit documents in [`docs/audits/`](.) plus the live tracking ledgers [`widgets/audit-queue.json`](../../widgets/audit-queue.json), [`widgets/blockers.json`](../../widgets/blockers.json), [`widgets/check-coverage.json`](../../widgets/check-coverage.json), [`widgets/parity.json`](../../widgets/parity.json), [`widgets/caps.json`](../../widgets/caps.json), and [`widgets/registry.json`](../../widgets/registry.json).
**Method:** Every audit file was read in full and cross-checked against `CHANGELOG.md` (`0.150–0.226`), current `src/`, `kernel/src/`, `.github/workflows/`, and live validator scripts (`validate:audit-queue`, `validate:blockers`, `validate:check-coverage`, `validate:parity:quiet`, `validate:ontology-usage`, `validate:test-assertions`, `measure:buttons`, `audit:metres`) so findings already resolved in recent releases are separated from genuinely open issues.


**Corrections, for the record (reviewed 2026-12-11 against the code at 10815655, after this audit was written at 02e2303b).** Eight of ten claims checked hold as written: the five retired widgets pending in the audit queue, live-check's six hardcoded examples with London at 356884ab, `audit:metres` failing on `build/old-naledi.js`, the empty rules in Apply ruleset's direct-evaluation receipt, Snap to network's `sourceKind: 'input-points'`, the withdrawn term at `ontology-audit.md:755`, manuals in 6 of 18 example repositories, and the sizes of `src/`. Corrected:

- **Parity drift.** 51 of 67 entries cover a release older than the widget's current one (44 is the count after retired widgets, checks made through another widget, and the rulesets' checks are set aside, the three filters at `scripts/validate-parity.mjs:79`; the rulesets' filter was left out of this line until Gemini's review of PR #43). Older is not stale: many of those releases changed wording or the Inspector, not the computation. Parity is keyed to the version alone, so the count cannot yet tell drift from noise; that is an open TODO item (*Parity is keyed to a version*) and the first item of the next batch.
- **Built-in examples.** There are 2 built-in projects (Snow 1854 and Hagelloch 1861) holding 11 workflows, not 11 examples.
- **The audit queue.** A widget leaves the queue only by being audited (`scripts/validate-audit-queue.mjs`), so the five retired widgets move to `audited`, each pointing at its retirement audit, rather than being deleted.
  *Corrected 2026-12-11 (Gemini's review of PR #43): the five point at one document, [audit-queue-retired-entries-2026-12-11.md](audit-queue-retired-entries-2026-12-11.md), which records where each was retired (`alert` in experiment 64, `slr_threshold_comparison` in experiment 197, among them). The validator refuses a retired widget left in `pending`; it does not refuse an entry deleted from the queue outright, since the queue may shrink.*
- **Later the same day.** The TODO was checked item by item ([todo-sweep-2026-12-11.md](todo-sweep-2026-12-11.md)) and sixteen early release files were reworded ([widgets/release-amendments.json](../../widgets/release-amendments.json)); several re-runs listed here repeat open TODO items, which the next batch takes together.
- **Lifted 2026-12-13.** `ruleset-pin-has-no-digest`, named standing below, is lifted in 0.229: a pin and its receipt carry the ruleset's digest and a changed ruleset at the same version is refused (experiment [255](../experiments/255-rulesets-curated-and-read-from-a-repository.md), `tests/a-ruleset-pin-carries-its-digest.test.mjs`).

---

## Executive summary

As of `0.226.0` (`02e2303b`), Fieldwork has **62 active widgets** (24 retired, 86 total), **18 catalogue + 11 built-in worked examples**, **1,164 declared `fw:` ontology terms**, and **67 Validation Lab parity entries** (65 notebooks; 39 of 48 computing widgets checked). Across the 50 audit documents:

| Category | Count | Meaning |
| --- | ---: | --- |
| **Tier 1 — Full re-run / major refresh** | **23** | Substantially stale counts, regressed baselines, or missed `0.214–0.226` surfaces (Story map, SQL, Contours, Moran's I, Pool estimates, PRISMA 2020, Gallery, Relief) |
| **Tier 2 — Targeted / partial refresh** | **15** | Core scope closed, but specific stale rows, follow-up surfaces, or manual verification passes remain open |
| **Closed / historical / superseded** | **12** | Completed retirements, closed point-in-time reviews, or superseded audits (no re-run needed) |

Four cross-cutting findings stand out immediately:

1. **Validation Lab hardening and parity freshness have both fallen behind.** 16.5 of 18 findings in [`lab-checks-hardening.md`](lab-checks-hardening.md) remain open, **44 parity entries** in [`widgets/parity.json`](../../widgets/parity.json) have drifted behind their widget's current release (up from 2 on 2026-11-26), and 9 new checks (`59–67`) have not been hardening-audited.
2. **Several tracking ledgers are stale or self-contradictory.** Five of the 7 `pending` entries in [`widgets/audit-queue.json`](../../widgets/audit-queue.json) are already `retired`; both standing blockers in [`widgets/blockers.json`](../../widgets/blockers.json) have not been revisited since `2026-10-29` (44 days); `npm run audit:metres` crashes on a retired module; and `.github/workflows/live-check.yml` still hardcodes only 6 of 18 pinned examples (with London on an old commit).
3. **Accessibility and print/screen output audits lag behind major UI additions.** Section 508 manual checks (VoiceOver, 200% zoom/reflow, PDF tags, VPAT) have not started; the automated axe scan runs on Chromium only across 6 older examples; and print/screen output audits predate Gallery, Story map, Network output, Moran's I, Hillshade, and PRISMA 2020.
4. **Ontology drift and manual-walkthrough coverage worsened as new widgets shipped.** Zero of 62 active widgets are `mapped` (`gap` grew from 16 to 24); `fw:` terms rose from 1,014 to 1,164 with 148 unsaid and 71 orphaned; `ontology/vocabulary-basis.json` has been frozen since `2026-10-13`; and catalogue `manual.json` coverage fell from 42% (`5/12`) to 33% (`6/18`).

---

## 1. Live ledger hygiene

| Ledger | Live status (`2026-12-11`) | Open hygiene issues |
| --- | --- | --- |
| [`widgets/audit-queue.json`](../../widgets/audit-queue.json) | 7 pending (ceiling 7), 3 audited | **5 of 7 pending entries are already `retired`** (`facility_audit` v1.0.0, `slr_threshold_comparison` v1.0.0, `alert` v0.2.0, `facilities` v2.0.0, `comparison_map` v1.0.1). [`scripts/validate-audit-queue.mjs`](../../scripts/validate-audit-queue.mjs) checks registry existence without rejecting retired widgets. Of the 2 live entries: `isochrone` has both cited defects fixed in `src/catchments.ts:197–274` (needs closing audit doc + lab check); `snap_to_network` fixed the `maxSnapM` throw but **still emits `sourceKind: 'input-points'`** at `src/network-snap.ts:107` after moving points to junctions. |
| [`widgets/blockers.json`](../../widgets/blockers.json) | 2 standing, 1 narrowed, 2 findings, 8 lifted, 2 withdrawn | Both standing blockers — `filter-values-from-a-connected-port` (note: `slr_site_assignment` it blocks is now retired!) and `ruleset-pin-has-no-digest` — were last revisited `2026-10-29` (44 days ago). Narrowed blocker `typed-field-schema` and findings `undeclared-rule-applications` & `table-to-points-conversion-missing` remain unclosed. |
| [`widgets/check-coverage.json`](../../widgets/check-coverage.json) | 39/48 covered, 9 awaiting, 1 blocked, 13 none | **9 awaiting:** `clip_points_to_area`, `donut_geomask`, `isochrone`, `line_input`, `measure_distance`, `point_grid`, `polygon_input`, `table_input`, `travel_over_ground`. **1 blocked:** `find_health_facilities` (needs frozen external response). `extract-contract` ruleset has no check; Check 67 (`query_tables`) does not yet test the 4 table steps' `As SQL` output. |
| [`widgets/parity.json`](../../widgets/parity.json) | 67 entries (lab `3ccf026e`) | **44 entries are checked at an older widget release** (e.g., `map_output` 23 releases behind, `chart_output` 15, `sample_raster` 10, `apply_ruleset` 8–9, `relate_table`/`group_table` 8, `contour_lines` 4, `clip_raster` 2, `regression` 3). Checks 23 & 25 still cover retired rulesets; Check 50 (`50-population-districts`) still cannot re-export without the raster directory layout. |
| [`widgets/caps.json`](../../widgets/caps.json) | 12 watched files, 41 caps | Unchanged since `0.217`; misses `DRAWN_LINE_LIMIT`, `MAX_FACILITY_RECORDS`, 13+ capacity constants, all worker timeouts, and new `0.215–0.226` limits. |
| [`ontology/usage-ceilings.json`](../../ontology/usage-ceilings.json) | 1,164 declared `fw:` terms | `unsaid: 148` (ceiling 148), `orphaned: 71` (ceiling 71), `proposed: 6`. [`ontology/vocabulary-basis.json`](../../ontology/vocabulary-basis.json) is frozen at `2026-10-13`. |

---

## 2. Open issues by theme (verified still open in `0.226.0`)

Items already resolved in `0.150–0.226` (such as `apply_ruleset` bugs 1–11, `table-1/2/3/7/9/11`, `verify.yml` dynamic example checkouts, `parser-5`/`worker-1`/`worker-5..7`, `earth-1..7`, Story map Chromium WCAG fixes, and `two_by_two` tests) are excluded below.

### A. Validation Lab, Parity & Scientific Correctness

- **Lab check hardening backlog (`High` — [`lab-checks-hardening.md`](lab-checks-hardening.md#L58-L101)):**
  - `hardening-1` & `hardening-2` (Check 58 `two_by_two_strata`): still swallows `epiR` exceptions as `None`; notebook cell 3 still misclaims 3-way agreement on MERS; undocumented pre-filtering before `statsmodels`/`epiR`.
  - `hardening-4` (Checks 27 & 30): Check 27 still reads counts from Fieldwork output rather than input tables; Checks 27 & 30 still compare against literal `1.96`.
  - `hardening-5` remainder (Check 42): PR #14 fixed per-facility margins, empty-list refusal, and strict shift parsing, but Check 42 still does not verify count against the 194 input facilities or compare against the lab's own AR6 extract.
  - No deliberate-break / mutation test harness in `validation-lab/scripts/run_notebooks.py`.
  - `hardening-6` through `hardening-18` remain untouched (Checks 01, 03, 04, 08, 13–16, 19, 21–23, 25, 31, 33, 37–38, 46 `p <= 0.1` filter, 47, 50, 53, 57 refusal).
  - Checks `59–67` have never been audited against the 6 hardening criteria.
- **44 drifted parity entries & unchecked new computational modes (`High` — [`validation-lab-audit.md`](validation-lab-audit.md#L214-L250)):**
  - New `0.225–0.226` modes have no fresh parity reruns: `contour_lines` `0.4.0` (polygons & depth bands below level), `clip_raster` `1.4.1` (below-level clip), `chart_output` `0.32.0` (PRISMA 2020 flow), `map_output` `0.63.0` (hillshade/relief, inset, story map), `regression` `0.11.0` (residuals/splines/groups in Checks 33/37/38).
- **CI & gating gaps (`High` / `Medium` — [`ci-verification-audit.md`](ci-verification-audit.md#L128-L174), [`gating-audit.md`](gating-audit.md#L155-L291)):**
  - `.github/workflows/live-check.yml:35–72` still hardcodes only 6 examples (with London pinned to old commit `356884ab`), unlike `verify.yml:173–184` which was updated in `0.225` to check out all 18 catalogued examples dynamically. Weekly `live-check.yml` pass status remains unverified.
  - `validate:sentence-numbers` still skips 17 workflows (including missing-column stops in Oswego/Sierra Leone and 2 workflows requiring a PDF reference store).
  - Root cause of WebKit service-worker refusal of `reasoning-worker.js` and 4 Linux WebKit click-timeout flakes remains open.
- **Earth measurement & antimeridian gaps (`Medium` — [`earth-measure-standards.md`](earth-measure-standards.md#L56-L57), [`antimeridian-study-areas.md`](antimeridian-study-areas.md#L41-L53)):**
  - `npm run audit:metres` (`earth-9`) crashes with `ERR_MODULE_NOT_FOUND` importing retired `build/old-naledi.js`.
  - `@turf/buffer` spherical buffers (`earth-8`) remain deferred for lines, areas, catchment corridors, and country margins.
  - `unwrapped()` (`src/study-area.ts:52`) is unused outside unit tests: maps do not unwrap across 180°, Inspector west/east bounds still use `geometryBounds`, and 0°–360° rasters near 180° remain untested.
- **SQLite silent footguns in hand-written SQL (`Medium` — [`sqlite-and-duckdb-sql.md`](sqlite-and-duckdb-sql.md#L45-L71)):**
  - Free-typed SQL in `query_tables` still silently truncates integer division (`SUM(a)/COUNT(*)`) and silently compares text against numbers (`'34' < 9`); `lower_quartile`/`upper_quartile` definitions are not stated in UI; browser performance/memory on 100k+ rows is unmeasured.

### B. Provenance, Correctness & Security

- **`apply_ruleset` direct-eval receipts omit rules (`High` — [`apply_ruleset_audit-2026-12-08.md`](apply_ruleset_audit-2026-12-08.md#L123-L143)):** `src/run-ruleset.ts:114` still passes `rules = ''` and `conclusions = []` into `authoredReceipt(...)` on the direct-evaluation path. **Corrected 2026-12-13:** this was already fixed when the audit was written. 0.227 (c2571129, 2026-12-11) passes `writtenRules(authored,bound)` there, and `tests/apply-ruleset-audit.test.mjs` (lines 137–140) holds that the receipt names its rules and that its input contains them. `conclusions = []` stands: a direct evaluation has no reasoner conclusions, and what it concluded is in the receipt's facts.
- **Ruleset pins carry no content digest (`Medium` — [`widgets/blockers.json`](../../widgets/blockers.json#L296-L320)):** `ruleset-pin-has-no-digest` remains standing; receipts cite `id`/`version` only, without verifying the ruleset text digest.
- **`snap_to_network` provenance & incomplete retirement (`Medium` — [`widgets/audit-queue.json`](../../widgets/audit-queue.json#L58-L62), [`widget_audit.md`](widget_audit.md#L686-L692)):** `src/network-snap.ts:107` still sets `sourceKind: 'input-points'` after moving every point to a junction; retirement steps 3–4 remain unfinished despite the step-4 objection being withdrawn. **Corrected 2026-12-13:** step 3 done in 0.228 (Snap to network 0.4.0): the point stays where the site is, so `sourceKind: 'input-points'` (now line 103) says what it is; lab check 19 holds the returned position to be the site's own. Step 4, the retirement flag, is the practitioner's.
- **Missing N3 facts on `append_rows` and `measure_distance` (`Medium` — [`compare-point-sets-retirement.md`](compare-point-sets-retirement.md#L69-L72), [`ontology-gaps-and-drift-2026-11-29.md`](ontology-gaps-and-drift-2026-11-29.md#L151)):** Neither module emits `fw:` facts, leaving `snow-geoprivacy`'s N3 graph without centre/pump distances.
- **Sealed-file authenticity & unclassified plain exports (`Medium` — [`independent-review-2026-12-02.md`](independent-review-2026-12-02.md#L244-L246), [`export-encryption-audit.md`](export-encryption-audit.md#L21-L28)):** `.fwsealed` headers remain unsigned (`encryption-4`); post-Nov-21 plain exports (`Edit records… → Download as CSV`, `Save as StoryMapJS…`, `Save as TimelineJS…`, `.ruleset.json`, SVG/PNG figures, Gallery/Drafts) are not yet classified in the encryption inventory.

### C. Accessibility (Section 508 / WCAG) & Outputs

- **Manual Section 508 & Story Map accessibility verification unbegun (`High` — [`section-508-audit.md`](section-508-audit.md#L26-L60), [`story-map-wcag-audit.md`](story-map-wcag-audit.md#L7-L87)):**
  - No DHS Trusted Tester / VoiceOver pass, no 200% zoom & 320 px reflow pass on the main application, no focus-order/return audit across hand-built dialogs, no live-region screen-reader verification, no PDF tag/reading-order check (Publication, Sit rep, Full report, Story map), and no VPAT/508 conformance report.
  - `tests/a11y-scan.browser.mjs` runs on **Chromium only** and covers only **6 older examples** — none of the `0.214–0.226` widgets/dialogs (`query_tables`, `contour_lines`, `spatial_autocorrelation`, `pool_estimates`, `one_row_per_value`, PRISMA, Relief, Gallery, Edit records) are scanned.
  - Story map's WebKit 1.4.10 status-line fix is not yet confirmed passing on WebKit; WCAG 2.2.2 timing before reaching Pause is deferred to the VoiceOver pass.
- **Printed / target output defects (`High` / `Medium` — [`target-outputs-audit.md`](target-outputs-audit.md#L25-L162)):**
  - Structural gaps: Methods still reads as step-by-step run logs; no in-text citations or figure/table cross-references; missing masthead roles (authors/affiliations/suggested citation/contacts); References not auto-populated from declared input sources.
  - Formatting/prose defects still live in code: `"The step shows all of them."` (`src/write-up-figures.ts:172`), `keyed by ...` captions (`src/artifact-notes.ts:89`, `src/chart-output.ts:94`), `"Inside the study area (filled)"` / `"Missing location (not plotted)"` legend strings (`src/presentation.ts:371,375`), `.pub-table { break-inside: avoid }` page gaps (`styles.css:1510`), duplicate chart titles (`src/publication.ts:287,339`), SVG fine print (`A8`), unrounded 13–14 decimal cells & `p = 0`.
  - Gallery (`0.218`) and Story map (`0.225`) have never been print-audited; no WebKit print check.
- **On-screen outputs inconsistencies (`Medium` — [`outputs-on-screen-audit.md`](outputs-on-screen-audit.md#L27-L53)):**
  - Inconsistent left-out-record reporting across Map/Table/Chart (`O2`, `O7`); hardcoded `#map` SVG `viewBox="0 0 850 295"` (`O4`); 4 fixed `.map-legend` slots relabelled per mode (`O5`); separate sortable point-table and unsortable data-table renderers (`O8`).

### D. Table UX, Inspector, Previews & Codebase Health

- **Remaining wide-format leaks & table UX gaps (`High` / `Medium` — [`table-widgets-audit-2026-12-08.md`](table-widgets-audit-2026-12-08.md#L31-L158), [`melted-counts-audit.md`](melted-counts-audit.md#L52-L57)):**
  - **`table-4` (`High`):** `relate_table` **And also bring** (`src/relate-ui.ts:270`, `src/relate-table.ts:388,595`) still excludes wide numeric columns. **Corrected 2026-12-13:** fixed in 0.228 item 6 (Relate a column 0.20.1): And also bring offers a wide table's columns, each a number in the table's unit (`tests/relate-wide.test.mjs`); after Gemini's review of PR #45, each record's own.
  - **`table-5` & remaining melted-count leaks (`Medium`):** **Corrected 2026-12-15:** Relate's preview now says the records (Relate a column 0.20.2); `src/data-table-ui.ts:364` is the long branch, whose rows are its records, and the wide branch counts records; the table viewer's wide note says *values in all*; a published table held melted now states `fw:artifactRecordCount` beside `fw:artifactRowCount`. Open: none of the four. As found: `src/relate-ui.ts:346,396–397` (`"one value per row"` + `table.rowCount`), `src/data-table-ui.ts:364` (`${shown.length} of ${table.rowCount} rows shown.`), `src/table-viewer.ts:296–298` fallback, and provenance `fw:artifactRowCount` in `src/artifact-notes.ts:254` (no record-count companion).
  - **`table-8` / `table-13` & Sections 2–3 (`Medium`):** `two_by_two` on aggregated wide tables needs a worked case; `table_input` melt prose awaits wording; Configure progressive disclosure / `"Shape in → Shape out"` banner / cold-start pre-run fixes and "Show me how" walkthrough alignment remain unacted.
- **Inspector & dialog preview gaps (`High` / `Medium` — [`inspector-surface-audit-2026-12-04.md`](inspector-surface-audit-2026-12-04.md#L53-L212), [`preview-audit.md`](preview-audit.md#L42-L268)):**
  - **5 live widgets** remain outside `STANDARD_INSPECTOR` (`src/app.ts:1150`): `fill_interior_gaps`, `point_grid`, `reachable_corridor`, `summarize_combined_area`, `travel_time_band`.
  - ~~`measure_distance` (`src/distance-ui.ts:175`) and `sample_raster` (`src/sample-raster-ui.ts:155`) still render raw `<input>` without `kit.name()` / **Apply label**~~ **closed 2026-12-21**, with `map_output`, `table_output` and the study area's own form, and checked for every palette widget by `tests/a-step-is-named-the-same-way.browser.mjs`; `raster_input` uses `#prepare-raster` instead of `#configure-step`; `clip_raster`, `point_input`, `find_health_facilities`, and `case_series` retain extra Result/action buttons (`inspector-3`/`4`).
  - Post-run Inspector panels (including `As SQL`, Gallery, Story map, Add another raster) and 7 newest widgets have never been audited.
  - Sentence-only Configure previews remain on `Point data` from a table (`src/point-data-ui.ts:60–71`), 4 async raster/network dialogs (`clip_raster`, `sample_raster`, `travel_over_ground`, `reachable_nodes`), and 2 new dialogs (`contour_lines`, `spatial_autocorrelation`).
- **Architectural regrowth, test hygiene & kernel leftovers (`High` / `Medium` — [`code-review-2026-11-23.md`](code-review-2026-11-23.md#L27-L169), [`kernel-coverage-audit.md`](kernel-coverage-audit.md#L19-L53), [`test-reliance-audit.md`](test-reliance-audit.md#L76-L90), [`buttons-and-ports-audit.md`](buttons-and-ports-audit.md#L32-L201)):**
  - `src/` grew ~27% since Nov 23 (307 → **408 files**, 70.9k → **89.7k LoC**); `src/app.ts` regrew to **9,041 lines** (`renderInspector` 613 lines); `src/core.ts` regrew to **2,151 lines**; `as unknown as` rose 288 → **360**; `!.` rose 739 → **931**.
  - Unstyled buttons grew from 23 to **35** (`measure:buttons` excludes `unstyled`/`control` from role checks).
  - `validate:test-assertions` holds its 139 ceiling with 0 net reduction; `not.toContainText` timing hazards, per-test flake logs, SVG text, and `0.210–0.226` browser tests remain unmeasured under `FIELDWORK_VISIBLE_TEXT`/`FIELDWORK_STRIP`.
  - In the kernel/geometry layer: `kernel/src/surveillance.rs:423–577` still runs a duplicate quasi-Poisson IRLS instead of sharing `glm.rs` (`epi-kernel-1`); `src/area-overlap.ts` (`gis-kernel-5`, 6.9 s across 233 countries) remains in TypeScript; DRC example still pays ~0.7 s double-hash on open + 610 ms map draw ([`efficiency-and-effectiveness-gains.md`](efficiency-and-effectiveness-gains.md#L178-L189)).

### E. Ontology, Rulesets, Epidemiology & Worked Examples

- **Ontology drift & frozen governance (`High` — [`ontology-gaps-and-drift-2026-11-29.md`](ontology-gaps-and-drift-2026-11-29.md#L30-L151), [`ontology-audit.md`](ontology-audit.md#L463-L806)):**
  - **0 of 62 live widgets** are `mapped` (`partial: 38`, **`gap: 24`**, up from 16; every widget added in Dec entered as `gap`).
  - `148` unsaid and `71` orphaned `fw:` terms remain untriaged; `ontology/vocabulary-basis.json` is frozen at `2026-10-13`; `widgets/admission.json` was last measured `2026-11-22`; `431+` unlabelled terms and `61+` unshaped classes remain; `dct:` / `dcterms:` prefixes are still mixed across 82 sites; `fw:AcquisitionBoundary` is never emitted; competency questions remain hand-reviewed.
  - `scripts/validate-widgets.mjs:97,183` still hard-blocks release files from leaving `validationStatus: 'application-only'`, `shaclShapes: []`, and `evidence.status: 'not-individually-certified'`.
  - [`ontology-audit.md`](ontology-audit.md#L753-L755) contradicts `0.226.0` by defining a placed widget as a "node" and an execution under the two-word execution term withdrawn in `0.226.0` (now "step" for a placed widget and "run of a step" for an execution).
- **Worked-example manuals & widget exercise gaps (`High` / `Medium` — [`worked-example-standards-audit.md`](worked-example-standards-audit.md#L26-L61), [`worked-example-audit.md`](worked-example-audit.md#L30-L267), [`widget-features-exercised.md`](widget-features-exercised.md#L58-L184)):**
  - `manual.json` coverage **dropped from 42% (`5/12`) to 33% (`6/18`)** (5 of 6 new catalogue repos shipped without a manual, and 0/11 built-ins have one); `widgets/examples.json` still lacks a `teaches` field; no worked-example standard has been ratified.
  - **10 live widgets** have zero workflow usage (`buffer_point`, `clip_points_to_area`, `fill_interior_gaps`, `map_terms_to_vocabulary`, `measure_area`, `one_row_per_value`, `point_grid`, `pool_estimates`, `summarize_combined_area`, `travel_over_ground`); **9 live widgets** sit on a single example.
  - `south-london/ground` primary-source reproducibility remains blocked on polygon feature selection (`select_rows` equivalent for polygons).
- **Study-design gating, Ruleset roadmap & Open Science (`Medium` — [`study-designs-and-our-computations.md`](study-designs-and-our-computations.md#L47-L107), [`apply_ruleset_audit-2026-12-08.md`](apply_ruleset_audit-2026-12-08.md#L84-L153), [`open-science-inventory.md`](open-science-inventory.md#L16-L53), [`chart-gallery-inventory.md`](chart-gallery-inventory.md#L349-L468)):**
  - `rate` still has no `study_design` port (cannot gate/label cross-sectional prevalence); receipts across `rate`, `pool_estimates`, `spatial_autocorrelation`, and `detect_unusual_counts` do not uniformly emit formal `estimand` / `sampling design`.
  - `apply_ruleset` still hits the hardcoded `UNIT_IRIS` map (`src/ruleset-ui.ts:165`), lacks field-to-field/date/k-of-n/unary-math operators, has no UI path back to a published ruleset (`src/ruleset-ui.ts:454`), and lacks project-level reusable/versioned rulesets.
  - Open Science: `src/contributions.ts` (CRediT) remains `TEST_ONLY` in `build.mjs:20`; ORCID/ROR, SPDX project licence, `CITATION.cff`, and Zenodo DOI remain unbuilt.
  - Chart gallery: 2 IDSR items remain *"To check against Chart"* (`Years compared by week`, `Deaths on the epidemic curve`); 2 of 39 drawable gallery charts remain un-reproduced in `example-charts`; key public-health forms (histogram, Wilkinson dot plot, dated event arrows, dynamic threshold lines, box plots, Kaplan-Meier step curve) remain in the backlog.

---

## 3. Audits to re-run (prioritized)

### Tier 1 — High-priority full re-runs / major refreshes (23 docs)

1. **[`lab-checks-hardening.md`](lab-checks-hardening.md)** *(Dec 2, `0.212`)* — 16.5/18 findings still open; **9 new lab checks (`59–67`)** never audited against the 6 hardening criteria.
2. **[`validation-lab-audit.md`](validation-lab-audit.md)** *(Nov 26, `0.200`)* — **44 parity entries drifted behind** again; 14 new checks (`54–67`); 9 awaiting widgets; new `0.225–0.226` computational modes unchecked; Pyodide coverage of notebooks `54–67` unverified.
3. **[`section-508-audit.md`](section-508-audit.md)** *(Nov 16 / Dec 11 link, `0.130`)* — Automated axe scan covers only 6 old examples on Chromium; misses all `0.214–0.226` widgets/dialogs and all manual Trusted Tester, VoiceOver, zoom/reflow, and PDF tag passes.
4. **[`target-outputs-audit.md`](target-outputs-audit.md)** *(Nov 19, `0.149`)* — ~Half of `A1–A13` fixed in `0.150–0.224` without updating the audit; Gallery, Story map, PRISMA, Moran, Contour, and Relief figures never print-audited.
5. **[`ontology-gaps-and-drift-2026-11-29.md`](ontology-gaps-and-drift-2026-11-29.md)** *(Dec 1, `0.210`)* — `fw:` terms 1,014→1,164, `gap` widgets 16→24 (0 mapped), `vocabulary-basis.json` frozen since Oct 13, 148 unsaid / 71 orphaned untriaged.
6. **[`ontology-audit.md`](ontology-audit.md)** *(Oct 19)* — Procedure counts/widgets severely stale, `admission.json` stale (`2026-11-22`), D5/D8/D11 never swept on Dec widgets, and lines 753–755 directly contradict `0.226.0`'s step/node terminology ruling.
7. **[`ci-verification-audit.md`](ci-verification-audit.md)** *(Dec 7, `0.220`)* — Misses `0.225` `verify.yml` checkout fix and newly spotted `.github/workflows/live-check.yml` gap (still hardcoded to 6/18 examples); shard durations/test counts stale.
8. **[`gating-audit.md`](gating-audit.md)** *(Dec 4, `0.214`)* — 12 releases of test/check growth since last measurement; 17 skipped `validate:sentence-numbers` workflows and weekly `live-check.yml` pass status still unresolved.
9. **[`inspector-surface-audit-2026-12-04.md`](inspector-surface-audit-2026-12-04.md)** *(Dec 4, `0.213`)* — Misses **7 new live widgets** (`contour_lines`, `network_output`, `one_row_per_value`, `pool_estimates`, `query_tables`, `shape_table_as_network`, `spatial_autocorrelation`) and all post-run panels (`As SQL`, Story map, Gallery).
10. **[`preview-audit.md`](preview-audit.md)** *(Nov 28, `0.204.6`)* — +10 widgets / ~12 new dialogs (including 2 new sentence-only previews: `contour_lines`, `spatial_autocorrelation`); `point-data-ui.ts` and 4 async dialogs still open.
11. **[`outputs-on-screen-audit.md`](outputs-on-screen-audit.md)** *(Nov 26, `0.168`)* — Original read never ran the browser; misses 4th output `network_output`, Gallery, Story map, Moran curve, Hillshade, and PRISMA flow.
12. **[`limits-outside-the-ledger.md`](limits-outside-the-ledger.md)** *(Dec 5, `0.217`)* — Still only 12 watched files; needs a fresh `src/*.ts` limit scan covering 12 releases of new modules (`query_tables`, `contour_lines`, `spatial_autocorrelation`, `pool_estimates`, PSMSL, GeoPackage, Regression 64 cols, Quick look 2k page).
13. **[`widget-features-exercised.md`](widget-features-exercised.md)** *(Dec 6, `0.218`)* — Roster grew 81→86 widgets, 16→18 examples, plus major new settings across Map/Chart/Tabular/Relate/SQL; turn the one-off script into a kept script under `scripts/`.
14. **[`worked-example-standards-audit.md`](worked-example-standards-audit.md)** *(Nov 27)* — Catalogue grew 12→18, `manual.json` coverage fell 42%→33%, and expanded workflows (Brazil, Hagelloch, London, Philippines sea-level) are unaudited.
15. **[`study-designs-and-our-computations.md`](study-designs-and-our-computations.md)** *(Oct 28)* — Never updated after items 0–2a shipped; omits `pool_estimates`, `detect_unusual_counts`, `spatial_autocorrelation`, linear `regression`, and PRISMA; `rate` design-gating remains open.
16. **[`kernel-coverage-audit.md`](kernel-coverage-audit.md)** *(Dec 2, `0.212`)* — **6 new Rust kernel modules** (`abm`, `graph`, `moran`, `neighbours`, `pool`, `street_parts`) + new TS compute (`contour_lines`, hillshade, `query_tables`) missing from inventory.
17. **[`code-review-2026-11-23.md`](code-review-2026-11-23.md)** *(Nov 27, `0.200`)* — Codebase grew ~27% (+101 files, +19k LoC); Dec 8 code review only checked 6 narrow duplication/dead-code items and did not re-measure monolith size, casts, `!.`, `unsafe`, or dependency drift.
18. **[`widget_audit.md`](widget_audit.md)** *(Oct 19)* — Misses 35+ newer widgets, the exhaustive D3 pass, `validate-widgets.mjs` ceiling, and `snap_to_network` retirement steps 3–4.
19. **[`widget-levels.md`](widget-levels.md)** *(Nov 28)* — Lists retired `compare_point_sets` and omits 10 active widgets (including 4th output `Network`); unvalidated draft.
20. **[`process-frames.md`](process-frames.md)** *(Oct 19)* — 14 classified widgets are now retired and 30 active widgets are missing (re-run or explicitly archive).
21. **[`rule-audit.md`](rule-audit.md)** *(Nov 5)* — Misses post-Nov-5 ratchets and full D3 pass; 44 of 252 experiments still lack `**Status:**`.
22. **[`validation.md`](validation.md)** *(Nov 26, `0.200`)* — Stale counts (39/51 vs 62/65), wrong `validate:packs` gate claim, and uses retired `reproject` as its flagship example.
23. **[`planned-epidemiology-enhancements-2026-12-01.md`](planned-epidemiology-enhancements-2026-12-01.md)** *(Dec 1, `0.210`)* — ~1/3 of planned items shipped in `0.211–0.226`; refresh against `TODO.md` and experiments.

### Tier 2 — Targeted / partial refreshes (15 docs)

- **[`story-map-wcag-audit.md`](story-map-wcag-audit.md):** Confirm WebKit 1.4.10 CI pass, run VoiceOver pass, check printed PDF tags.
- **[`table-widgets-audit-2026-12-08.md`](table-widgets-audit-2026-12-08.md):** Add `query_tables` and `pool_estimates`, fold in the 4 remaining melted-count leaks, and close `table-4`/`5`/`8`.
- **[`independent-review-2026-12-02.md`](independent-review-2026-12-02.md):** Mark `parser-5`, `worker-1`, and `worker-5..7` closed (fixed in `0.214`); optionally run a targeted review on new binary/SQL/kernel surfaces (`sql.js`, GeoPackage, PSMSL, `moran`/`neighbours`/`pool`/`street_parts`).
- **[`open-science-inventory.md`](open-science-inventory.md):** Refresh stale rows L29 (Validation Lab counts/checks), L35 (literature/appraisal & PRISMA 2020 built), and L48 tense.
- **[`efficiency-and-effectiveness-gains.md`](efficiency-and-effectiveness-gains.md):** Remove 6 already-done `0.214` rows left in "Queued", log `query-tables` transaction speedup + browser 100k-row SQL benchmark, and re-time all 18 examples. *Done 2026-12-14 (0.230): the six 0.214 rows taken out of Queued; each was already under Recorded.*
- **[`worked-example-audit.md`](worked-example-audit.md):** Numbers are fresh (`2026-12-11`), but update `scripts/audit-worked-examples.mjs` R5 prose/table to reflect all **13** `*-from-scratch.browser.mjs` tests (currently claims only 1). *Done 2026-12-14 (0.230): R5 is now read from `tests/*-from-scratch.browser.mjs`: 13 tests, 13 of 20 pinned examples.*
- **[`chart-gallery-inventory.md`](chart-gallery-inventory.md):** Update Chart `0.30–0.32` forms, Regression residuals (`0.222`), L477 count (`27` → `37`), and check the 2 open IDSR rows.
- **[`export-encryption-audit.md`](export-encryption-audit.md):** Close "in progress" status and classify post-Nov-21 plain interchange exports (CSV, StoryMapJS, TimelineJS, figures/drafts).
- **[`buttons-and-ports-audit.md`](buttons-and-ports-audit.md):** Audit growth from 23 → 35 `unstyled` buttons and port binding on post-`0.204` multi-input widgets (`query_tables`, `contour_lines`, `clip_raster` levels, `network_output`).
- **[`test-reliance-audit.md`](test-reliance-audit.md):** Sweep `0.210–0.226` browser tests under `FIELDWORK_VISIBLE_TEXT`/`FIELDWORK_STRIP` and measure `not.toContainText` hazards.
- **[`antimeridian-study-areas.md`](antimeridian-study-areas.md):** Spot-check post-Dec-4 spatial steps (`contour_lines`, `spatial_autocorrelation`, `clip_raster`, Map hillshade/inset/story-map) for `geometryBounds` vs `geometryExtent`.
- **[`earth-measure-standards.md`](earth-measure-standards.md):** Fix/retire `scripts/audit-metre-conversions.mjs` (`earth-9`) and spot-check new spatial modules for spherical constants.
- **[`manual-for-the-interface.md`](manual-for-the-interface.md):** Check the 5 post-Dec-5 widget manual pages against the manual-hygiene rule.
- **[`melted-counts-audit.md`](melted-counts-audit.md)** & **[`wide-format-audit.md`](wide-format-audit.md):** Operationally superseded by [`table-widgets-audit-2026-12-08.md`](table-widgets-audit-2026-12-08.md); fold the 4 remaining melted-count leaks there and spot-check `query_tables`/`pool_estimates`.

---

## 4. Complete 50-document disposition table

| # | Audit document | Last covered | Classification | Re-run? | Key open / stale signal |
| ---: | --- | --- | --- | --- | --- |
| 1 | [`antimeridian-study-areas.md`](antimeridian-study-areas.md) | Dec 4 (`0.215`) | Living gap inventory | **Partial** | Maps don't unwrap (`unwrapped()` unused); check post-Dec-4 spatial steps |
| 2 | [`apply_ruleset_audit-2026-12-08.md`](apply_ruleset_audit-2026-12-08.md) | Dec 8 (`0.221`) | Sec 1 closed; Sec 2–3 roadmap | **No** | ~~Fix direct-eval receipt `rules: ''`~~ fixed in 0.227 (corrected 2026-12-13); prioritize Sec 2–3 |
| 3 | [`buttons-and-ports-audit.md`](buttons-and-ports-audit.md) | Nov 27 (`0.204`) | Closed; CI-gated | **Partial** | `unstyled` buttons 23→35; new multi-input widgets untested |
| 4 | [`chart-gallery-inventory.md`](chart-gallery-inventory.md) | Dec 9 (`0.222`) | Living inventory | **Partial** | Update Chart `0.30–0.32` & residuals; check 2 open IDSR rows |
| 5 | [`ci-verification-audit.md`](ci-verification-audit.md) | Dec 7 (`0.220`) | Living ops audit | **Yes** | `live-check.yml` hardcoded to 6/18 examples; stale counts/timings; WebKit flakes |
| 6 | [`code-review-2026-11-23.md`](code-review-2026-11-23.md) | Nov 27 (`0.200`) | Batch closed | **Yes** | +27% LoC (`src/app.ts` 9k), 360 casts, 931 `!.`; not superseded by Dec 8 |
| 7 | [`code-review-2026-12-08.md`](code-review-2026-12-08.md) | Dec 8 (`0.221`) | Closed review | **No** | All 6 findings fixed & CI-guarded (`abortMessage` minor leftover) |
| 8 | [`collect-polygon-layers-retired.md`](collect-polygon-layers-retired.md) | Nov 13 | Closed retirement | **No** | `stack_polygons` retired v1.0.0 |
| 9 | [`compare-point-sets-retirement.md`](compare-point-sets-retirement.md) | Nov 30 (`0.209`) | Closed retirement | **No** | Retired v1.0.0; remaining `append_rows`/`measure_distance` N3 gap tracked in ontology |
| 10 | [`comparison-map-retired.md`](comparison-map-retired.md) | Nov 20 | Closed retirement | **No** | Retired v1.0.1; remove stale entry in `widgets/audit-queue.json` |
| 11 | [`earth-measure-standards.md`](earth-measure-standards.md) | Dec 4 (`0.215`) | Standards audit | **Partial** | `audit:metres` (`earth-9`) broken; spherical Turf buffers (`earth-8`) deferred |
| 12 | [`efficiency-and-effectiveness-gains.md`](efficiency-and-effectiveness-gains.md) | Dec 10 (`0.225`) | Living ledger | **Partial** | 6 done `0.214` rows still in Queued; add `query_tables` & 18-example timings |
| 13 | [`epidemiology-commands-and-our-widgets.md`](epidemiology-commands-and-our-widgets.md) | Dec 1 (`0.210`) | Historical conceptual | **No** | Framing settled (optionally add short 0.211–0.226 addendum) |
| 14 | [`export-encryption-audit.md`](export-encryption-audit.md) | Nov 21 | Marked "in progress" | **Partial** | Close status; classify CSV, StoryMapJS, TimelineJS & figure exports |
| 15 | [`gating-audit.md`](gating-audit.md) | Dec 4 (`0.214`) | Living perf audit | **Yes** | 17 skipped `sentence-numbers` workflows; `live-check.yml` unverified; stale counts |
| 16 | [`independent-review-2026-12-02.md`](independent-review-2026-12-02.md) | Dec 4 (`0.215`) | Security review | **Partial** | Mark `parser-5`, `worker-1`, `worker-5..7` fixed; `encryption-4` open; review new SQL/kernel |
| 17 | [`inspector-surface-audit-2026-12-04.md`](inspector-surface-audit-2026-12-04.md) | Dec 4 (`0.213`) | Point-in-time audit | **Yes** | 5 non-standard widgets remain; 7 new widgets + all post-run panels unaudited |
| 18 | [`kernel-coverage-audit.md`](kernel-coverage-audit.md) | Dec 2 (`0.212`) | Architecture audit | **Yes** | 6 new Rust modules + new TS compute uninventoried; `epi-kernel-1`, `gis-kernel-5` open |
| 19 | [`lab-checks-hardening.md`](lab-checks-hardening.md) | Dec 2 (`0.212`) | Living hardening audit | **Yes** | 16.5/18 findings untouched + 9 new checks (`59–67`) unaudited |
| 20 | [`limits-outside-the-ledger.md`](limits-outside-the-ledger.md) | Dec 5 (`0.217`) | Living cap inventory | **Yes** | Only 12 watched files; 12 releases of new modules unscanned |
| 21 | [`manual-for-the-interface.md`](manual-for-the-interface.md) | Dec 5 (`0.216`) | Prose archive | **Partial** | Check 5 post-Dec-5 widget manual pages against manual hygiene |
| 22 | [`melted-counts-audit.md`](melted-counts-audit.md) | Nov 30 (`0.209`) | Mostly closed / superseded | **Partial** | Fold 4 remaining leaks (`artifact-notes:254`, `data-table-ui:364`, `table-viewer:296`, `relate-ui`) into Dec 8 table audit |
| 23 | [`old-naledi-audit.md`](old-naledi-audit.md) | Nov 11 | Closed retirement | **No** | Remove stale `facilities`/`facility_audit` entries from `audit-queue.json` |
| 24 | [`ontology-audit.md`](ontology-audit.md) | Oct 19 | Living procedure | **Yes** | Contradicts `0.226` step/node ruling; stale `admission.json`; unswept Dec widgets |
| 25 | [`ontology-gaps-and-drift-2026-11-29.md`](ontology-gaps-and-drift-2026-11-29.md) | Dec 1 (`0.210`) | Living drift audit | **Yes** | 0/62 mapped (`gap` 16→24), 1,164 terms, 148 unsaid, 71 orphaned, basis frozen Oct 13 |
| 26 | [`open-science-inventory.md`](open-science-inventory.md) | Dec 11 | Living inventory | **Partial** | Fix stale rows L29 (lab counts) & L35 (literature/PRISMA built); CRediT/ORCID/SPDX/CFF open |
| 27 | [`outputs-on-screen-audit.md`](outputs-on-screen-audit.md) | Nov 26 (`0.168`) | Open (code-only) | **Yes** | Never run in browser; misses `network_output`, Gallery, Story map, Moran, Hillshade, PRISMA |
| 28 | [`overture-maps-themes.md`](overture-maps-themes.md) | Dec 4 (`0.215`) | Closed feasibility | **No** | Immediate actions shipped; unbuilt themes are optional backlog |
| 29 | [`planned-epidemiology-enhancements-2026-12-01.md`](planned-epidemiology-enhancements-2026-12-01.md) | Dec 1 (`0.210`) | Planning snapshot | **Yes** | ~1/3 shipped in `0.211–0.226`; refresh against `TODO.md` & experiments |
| 30 | [`preview-audit.md`](preview-audit.md) | Nov 28 (`0.204.6`) | Living inventory | **Yes** | +10 widgets / ~12 dialogs (2 new sentence-only); `point-data-ui` & 4 async dialogs open |
| 31 | [`process-frames.md`](process-frames.md) | Oct 19 | Stale classification | **Yes** | 14 retired, 30 missing active widgets (re-run or explicitly archive) |
| 32 | [`reproject-retired.md`](reproject-retired.md) | Nov 22 (`0.169`) | Closed retirement | **No** | `reproject` retired v1.0.0 |
| 33 | [`rule-application-audit.md`](rule-application-audit.md) | Oct 19 (`0.1.0`) | Superseded | **No** | Superseded by `apply_ruleset_audit-2026-12-08.md` |
| 34 | [`rule-audit.md`](rule-audit.md) | Nov 5 | Living meta-audit | **Yes** | New post-Nov-5 ratchets unaudited; full D3 pass never run; 44 experiments missing Status |
| 35 | [`sea-level-widget-audit.md`](sea-level-widget-audit.md) | Oct 13 | Superseded | **No** | All 3 `slr_*` widgets retired; remove `slr_threshold_comparison` from `audit-queue.json` |
| 36 | [`section-508-audit.md`](section-508-audit.md) | Nov 16 / Dec 11 | Living audit (in progress) | **Yes** | Axe scan covers 6 old examples (Chromium-only); manual VoiceOver/reflow/PDF/VPAT unbegun |
| 37 | [`sqlite-and-duckdb-sql.md`](sqlite-and-duckdb-sql.md) | Dec 9 | Closed decision input | **No** | SQLite chosen (`query_tables` + Check 67); log browser 100k-row benchmark in gains ledger |
| 38 | [`story-map-wcag-audit.md`](story-map-wcag-audit.md) | Dec 11 (`0.225`) | Living audit | **Partial** | Chromium automated done; WebKit CI confirmation, VoiceOver, and printed PDF open |
| 39 | [`study-designs-and-our-computations.md`](study-designs-and-our-computations.md) | Oct 28 | Living design audit | **Yes** | Built items 0–2a never reflected; omits Dec epi suite; `rate` lacks `study_design` port |
| 40 | [`table-widgets-audit-2026-12-08.md`](table-widgets-audit-2026-12-08.md) | Dec 9 (`0.222`) | Living audit | **Partial** | Close `table-4`/`5`/`8`; add `query_tables` & `pool_estimates`; prioritize Sec 2–3 UX |
| 41 | [`target-outputs-audit.md`](target-outputs-audit.md) | Nov 19 (`0.149`) | Stale print audit | **Yes** | ~Half fixed without updating doc; Gallery & Story map never print-audited; A3/4/5/7/8/12/13 open |
| 42 | [`test-reliance-audit.md`](test-reliance-audit.md) | Nov 30 (`0.209`) | Living audit (CI-gated) | **Partial** | Ceiling holds (139); sweep `0.210–0.226` tests & measure `not.toContainText` |
| 43 | [`validation-lab-audit.md`](validation-lab-audit.md) | Nov 26 (`0.200`) | Living audit | **Yes** | **44 parity entries drifted**; 14 new checks (`54–67`); 9 awaiting; new modes unchecked |
| 44 | [`validation.md`](validation.md) | Nov 26 (`0.200`) | Living overview | **Yes** | Stale counts (39/51 vs 62/65), wrong `validate:packs` gate claim, retired `reproject` example |
| 45 | [`wide-format-audit.md`](wide-format-audit.md) | Nov 25 (`0.195`) | Closed / superseded | **Partial** | Followed up by Dec 8 table audit; spot-check `query_tables` & `pool_estimates` |
| 46 | [`widget-features-exercised.md`](widget-features-exercised.md) | Dec 6 (`0.218`) | Point-in-time audit | **Yes** | 86 widgets / 18 examples + new settings; make one-off script permanent |
| 47 | [`widget-levels.md`](widget-levels.md) | Nov 28 | Unvalidated draft | **Yes** | Lists retired `compare_point_sets`; misses 10 active widgets (incl. `Network` output) |
| 48 | [`widget_audit.md`](widget_audit.md) | Oct 19 | Historical Oct audit | **Yes** | 35+ newer widgets unswept; `validate-widgets.mjs` ceiling, `snap_to_network` & D3 open |
| 49 | [`worked-example-audit.md`](worked-example-audit.md) | Dec 11 (`0.226`) | Auto-generated | **Partial** | Numbers current; update `scripts/audit-worked-examples.mjs` R5 prose for 13 from-scratch tests |
| 50 | [`worked-example-standards-audit.md`](worked-example-standards-audit.md) | Nov 27 | Living pedagogy audit | **Yes** | Catalogue 12→18, `manual.json` fell 42%→33%; new workflows unaudited |

**Totals across all 50 documents:** **23** Yes (full re-run / major refresh) · **15** Partial (targeted refresh) · **12** No (closed / historical / superseded).

---

## 5. Recommended cleanup sequence

1. **Immediate ledger & CI hygiene:**
   - Remove the 5 retired widgets from [`widgets/audit-queue.json`](../../widgets/audit-queue.json) (and make [`scripts/validate-audit-queue.mjs`](../../scripts/validate-audit-queue.mjs) reject retired entries in `pending`).
   - Update `.github/workflows/live-check.yml` to check out all 18 catalogued examples dynamically, matching `.github/workflows/verify.yml`.
   - Fix or retire [`scripts/audit-metre-conversions.mjs`](../../scripts/audit-metre-conversions.mjs) (`npm run audit:metres`).
   - Revisit both 44-day-old standing blockers in [`widgets/blockers.json`](../../widgets/blockers.json) (noting `slr_site_assignment` is now retired).
2. **Concrete code defects surfaced by the audits:**
   - ~~Emit rules in direct-evaluation receipts (`src/run-ruleset.ts:114`).~~ Done in 0.227; corrected 2026-12-13.
   - ~~Fix `relate_table` **And also bring** for wide numeric columns (`table-4`).~~ Done in 0.228; corrected 2026-12-13.
   - ~~Fix `snap_to_network` `sourceKind: 'input-points'`~~ true since 0.4.0 (corrected 2026-12-13); its retirement's step 4 is the practitioner's.
3. **Highest-leverage audit re-runs next:**
   - [`validation-lab-audit.md`](validation-lab-audit.md) + [`lab-checks-hardening.md`](lab-checks-hardening.md) (address the 44 drifted parity entries + hardening backlog + checks `59–67`).
   - [`section-508-audit.md`](section-508-audit.md) + [`story-map-wcag-audit.md`](story-map-wcag-audit.md) (expand axe coverage to `0.214–0.226` widgets, confirm WebKit, schedule VoiceOver & PDF tag passes).
   - [`target-outputs-audit.md`](target-outputs-audit.md) + [`inspector-surface-audit-2026-12-04.md`](inspector-surface-audit-2026-12-04.md) (cover Gallery, Story map, PRISMA, Moran, Relief, and the 7 newest widgets).

---

## What this does not establish

- This review did not execute browser tests, Playwright axe scans, VoiceOver, or `validation-lab` notebooks; it relied on reading all 50 audit files, checking `src/` / `widgets/` / `.github/workflows/`, and running local Node validators.
- Items marked **Fixed** in `CHANGELOG.md` were cross-checked in code for key seams, not re-verified end to end in every browser (especially WebKit).
- Practitioner prioritization decisions (e.g., `apply_ruleset` Sections 2–3, `table-widgets` Sections 2–3, `encryption-4`, `widget-levels`, worked-example standards) remain open for human judgement rather than technical verification.
