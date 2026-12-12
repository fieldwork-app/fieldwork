# Audit — the TODO, checked item by item against the record

_Created 2026-12-11 · Updated 2026-12-11_

The practitioner, 2026-12-11, after reading the older backlog: *"So we need to update and clean up our TODO first."*
TODO.md had grown to 5,622 lines, and much of it described work since done, retired or decided against. Its own rule
is that an item leaves by being done or by being recorded as decided against, never by being forgotten.

## Method

TODO.md at 02e2303b was split into six ranges, and each range was read by a separate agent with no write access. Every
item was given a verdict from evidence, not from the TODO's own wording: a release file under `widgets/releases/`, a
CHANGELOG entry, an experiment's Status line, an audit, a commit, or the code or test that implements it. The verdicts
are **done**, **partly** (what is left named), **open**, **declined** or **superseded** (what replaced it named), and
**unclear** (what was looked for named). Line numbers below are TODO.md's at 02e2303b.

## What moved

124 blocks, 1,253 lines, judged done, superseded or declined, moved word for word (the withdrawn term aside, as the history's note says) to
[docs/todo-history.md](../todo-history.md) under *Moved 2026-12-11, after a checked sweep*. TODO.md is now 4,414 lines, with the dated notes.
An item judged done but holding an open part inside it (for example the 0.215 to 0.220 batch entries, and the two-by-two
reading at line 1765, whose labels are still unread) stayed, so nothing open left with something closed.

## Corrected in the same pass

- Line 736 (Query tables with SQL): the parity entry for check 67 and the lab pin, named as left, were recorded in
  02e2303b the same day; the name was accepted (880da3ba).
- The sixteen release files the 4817–5622 range found naming another product were reworded the same day on the
  practitioner's decision (c4e5659d, `widgets/release-amendments.json`).

## What it does not establish

- **That every verdict is right.** Each rests on evidence one reader found; an item marked done may have a part nobody
  looked for. Items marked *unclear* need a look in the running application or a word from the practitioner.
- **That the TODO's remaining wording is current.** Each range's *stale wording* list names text that no longer matches
  the code; some of it was corrected in this pass (below), the rest is listed here to be corrected as each item is touched.
- **Sibling repositories beyond their local checkouts**, which may be behind their remotes.
- **Order.** No item was reordered; what comes next is the practitioner's to set.

## Lines 65–822: The batches from 0.211

Widget names below are as the TODO and CHANGELOG spell them. Release files are under widgets/releases/<widget>/<version>.json, and "CL" means the version section in CHANGELOG.md.

| Line | Item | Verdict | Evidence | What is left |
|---|---|---|---|---|
| 67 | 0.211 batch (Two-by-two tests, Chart ramp, epi audit, lab checks) | done | CL 0.211.0 (lines 693–758): Chart 0.28.0, Mantel-Haenszel/McNemar, lab checks for Transmission chains and Rate (line 739); measure_area/0.4.1.json; docs/audits/planned-epidemiology-enhancements-2026-12-01.md | — |
| 77 | 00 Outside review of 0.203–0.210 (nine findings) | done | CL 0.212.0 lines 586–597 (Find literature 0.4.1, Appraise works 0.1.1, Join 0.9.1, Lock, Supabase, Credentials Check) | Still unverified: the reviewer's earlier v0.202 P0/P1 list, which the practitioner has not pasted |
| 101 | 00 Geography into the kernel (gis-kernel-1…6) | partly | kernel-coverage-audit.md Fixed table, lines 48–53 (1–4 and 6); lab moved to geodesic by validation-lab PRs #4/#6 (3ce245b) | gis-kernel-5 is open: src/area-overlap.ts is still TS and there is no Fixed row (moved to 0.213, see row 247) |
| 110 | 01 Independent review: ten findings plus encryption-2 | done | CL 0.212.0 lines 598–635; independent-review-2026-12-02.md Fixed section | — |
| 120 | 0 Lab-checks hardening audit | partly | docs/audits/lab-checks-hardening.md exists; the lab requires PRs | Audit written; its eight lab fixes are mostly not done (see row 698) |
| 125 | 1 Two-by-two tests under a closed section | done | two_by_two/0.9.1; CL line 636 | ASA statement not read (its page refused) |
| 130 | 2 Los Angeles endometrial example | done | exp 239 "tried"; parity.json line 1102 (check 59); ../example-1976-los-angeles-endometrial | — |
| 133 | 3 WorldPop R2025A, age/sex, 1 km | done | raster_input/0.17.0; CL line 667 | — |
| 135 | 4 Farrington and historical limits | done | detect_unusual_counts/0.4.0; CL line 661; kernel/src/surveillance.rs | No lab check yet (row 698) |
| 138 | 5–10 moved to 0.213 | superseded | Commit 62dfd8be; replaced by "Re-batched 2026-12-03" | — |
| 146 | 0 Inspector surface audit against 186's standard | partly | inspector-surface-audit-2026-12-04.md: inspector-3 (Study area only), 5, 6, 7, 8 marked Done in 0.214; CL 0.214; patch releases exist (e.g. append_rows 0.7.2, two_by_two 0.9.2, detect_unusual_counts 0.4.2) | inspector-1, 2, 4, 9, 10, 11, 12 open; inspector-3 for widgets other than Study area; Find health facilities' Retrieve not confirmed |
| 146 (sub) | DRAWN_LINE_LIMIT, MAX_FACILITY_RECORDS pushed | partly | limits audit section of 2026-12-04; src/line-draw.ts:32 (200), src/health-facilities.ts:78 (20,000) | Practitioner to decide both caps. Not pushed yet: MAX_MANAGED_LAYERS 24, LAYER_LABEL_LIMIT 60, MAX_BUFFER_M 50 km, MAX_EXPOSURE_LEVELS 12, polygon/raster port counts |
| 146 (sub) | Project backup shares data by digest | done | CL 0.214 (151.8 → 50.6 MB) | PDF or raster windows still go in each workflow's bundle |
| 211 | 0 Example load timing and pushing inputs to the brink | partly | efficiency-and-effectiveness-gains.md lines 101–132 (Chromium only, three-run median); silent cuts, MAX_LAYER_VERTICES 6M, snap/origins/edits removed, keep-last-run (limits audit) | No WebKit timing; time not yet split among network, parse, kernel, runs and drawing; raster cells, junctions, satellite files and works-in-search not pushed (still in "Queued" table, lines 174–190); vertex compaction |
| 247 | 1 Kernel: right results, then speed | partly | independent-review audit: kernel-2…8 fixed 2026-12-03; CL 0.213 | gis-kernel-5, bilinear sampling, convex hull and donut displacement not done (Queued table); epi-kernel-1 deferred (see row 665) |
| 254 | 1a Census example carries its windows | done | CL 0.213 ("carries its raster windows") | Botswana run from fetched windows not tested (as stated) |
| 261 | 2 0.214: fewer calls, less memory, faster gate, 240 step 4, spreads | done | CL 0.214; gating-audit.md lines 267–326; appraise_works/0.4.0; src/extremes.ts, tests/spreads-at-the-brink.test.mjs | The remaining capacity limits (see row 146 sub) |
| 294 | 3 Networks (Shape as a network, Network) | partly | shape_table_as_network/0.1.0, network_output/0.1.0; lab checks 60 and 61 in parity.json; exp 241 | Citation network waits for the search to keep references (241 line 282); both names "pending" in widgets/name-review.json lines 558 and 568; ROR matching of affiliations undecided |
| 294 | Earth-measure standards | done | docs/audits/earth-measure-standards.md; lab PR #4 | — |
| 294 | Classifying works in Appraise works | done | appraise_works/0.5.0; Appraisal summaries 0.2.0 (appraised_works_table/0.2.0); CL 0.215 | Canvas alert deliberately not used |
| 294 | Antimeridian study areas | partly | docs/audits/antimeridian-study-areas.md | Maps draw the two sides apart; rasters stored past 180°; Inspector's west/east (audit "Not established") |
| 294 | Review's remaining findings (service worker, parser, worker, encryption) | partly | independent-review audit Fixed section; CL 0.215 | encryption-4: whoever sealed a file is still unproven (audit line 244); a question for the practitioner |
| 294 | Imported workflow joins its project; two WebKit failures | done | CL 0.215 ("A workflow file…", "two WebKit failures on main") | — |
| 294 | Overture Maps audit and Overture Transportation | done | docs/audits/overture-maps-themes.md; network_input/0.16.0 | — |
| 294 | Microsoft roads and side-by-side example | done | network_input/0.16.0; ../example-2026-drc-street-networks | — |
| 294 | Routes across a border | partly | study_area 0.17.0, network_input 0.16.0, measure_distance 0.9.0, map_output 0.52.0; CL 0.215 | Bends of collapsed chains, speeds by road class, units a route crosses, lab check against OSMnx shortest_path (none in parity.json) |
| 389 | 4 0.216: public transport networks | open | Sources read and Kampala/Kinshasa GTFS downloaded 2026-12-06; no GTFS code in src | How Fieldwork reads a feed, after a widget survey |
| 389 | Extract read in pieces | done | src/pbf-thin.ts, src/extract-parts.ts | — |
| 389 | Every country's outline; outline display options | done | study_area/0.17.1; map_output/0.53.0 | — |
| 389 | Save the network to this device | done | network_input/0.17.0 | — |
| 460 | 5 Networks moved to 0.215 | superseded | Same item as row 294 | — |
| 460 (0.217) | Works with no ISSN; 240's tables and figures; DRC Ebola search | done | find_literature_for_terms/0.5.0, appraised_works_table/0.3.0, appraise_works/0.6.0; CL 0.217 | — |
| 460 (0.217) | Manual sweep | done | docs/audits/manual-for-the-interface.md (2026-12-05); map_output/0.53.1 removes the "works offline" promise | — |
| 460 (0.217) | Pin pairs and routes over water | done | measure_distance/0.11.0, network_input/0.18.0; exp 243 "tried" | — |
| 495 | 6 0.218: pins checked on imagery | done | exp 243 | Moving the four misplaced pins is the practitioner's decision |
| 495 | 243's reports as authored notes | open | Prepared in DATA-NOTES only | Humans write the notes |
| 495 | Two journeys' map grouped by case | done | Commit 756c6609; map_output/0.55.0 ("group of layers switches as one") | — |
| 495 | Two racing browser tests | done | Commit dd007aca (draft-products, rule-editor) | — |
| 495 | Gallery as a product; charts example; gallery marks | done | exp 244 "tried"; CL 0.218; ../example-charts | — |
| 495 | Story map / Timeline | partly | Story map built in 0.225 (exp 251, 253); "Save as TimelineJS…" in CL 0.225.0 | Timeline as a render kind of its own |
| 495 | Exercised-features audit; strata; Botswana; Edit records; SL heat map; Safari wheel | done | widget-features-exercised.md; TODO line 1002; commit 82162886 | — |
| 495 | Synthetic data for a data-quality example | open | No experiment, research note or commit found (grep "synthea"/"synthetic") | All of it |
| 547 | 7 0.219 fixes (study-area race, Draw name, captions) | done | CL 0.219 lines 328–333; commits e21d2036, c698d141, 7972ce93 | — |
| 547 | Maps from examples in the gallery; Network's figures | done | chart-gallery-inventory.md line 304 (figures 33–38); network_output/0.2.0; example-charts README "Networks" | — |
| 547 | Two galleries as a Venn diagram | partly | exp 244 line 371 (regions counted) | Not organised that way in the inventory, the example-charts README or a snapshot grid |
| 547 | Chart's gaps, family by family | partly | Chart 0.29.0 closed five; inventory lines 315–326: 102 gaps left; evidence section line 354 | 102 gaps; two examples wait for data |
| 547 | Gallery datasets outside the examples; snapshot grid | open | No snapshot grid found; inventory lines 345–348 | Both (the five "missing step" examples are done, 0.222) |
| 547 | Planner (a)–(d), Apply ruleset follows the connection, Gemini's PR #37 note | done | table_input/0.28.0, point_input/0.22.0, group_table/0.10.0, apply_ruleset 0.19.2/0.20.0/0.21.0; src/canvas-fit.ts, tests/canvas-fit.test.mjs | Planner Effort not yet accepted as hours (the practitioner's step); MMWR not checked against CDC's calendar file |
| 547 | Planner (e) countries, Map fixes, And also bring | done | relate_table 0.17.0/0.18.0; map_output 0.55.3/0.56.0/0.56.1; CL 0.221 | — |
| 547 | Planner (f) one row per value | done | select_rows/0.7.0, one_row_per_value/0.1.0; exp 246 | Planner workflows don't use it yet |
| 547 | Planner (g) staff in post | partly | case_series/0.12.0; CL line 234 | Roster from the practitioner; Rate over staff in post on the Planner project not shown |
| 547 | Planner (h) "Choose key columns…" wording | done | table_input/0.28.1 "Include these columns" (CL 0.221); string gone from src | — |
| 547 | Dryad in credentials | open (blocked) | Measured 2026-12-07: no CORS on /oauth/token or /api/v2 | Ask Dryad, or find another route |
| 547 | NCBI key; PubMed as a source | done | find_literature_for_terms/0.6.0 | — |
| 547 | 245 pooling | done | pool_estimates 0.1.0/0.2.0; checks 62 and 65 in parity.json; CL 0.222 | Coverage not established |
| 547 | 245's widget gaps | partly | Rate 0.7.0 proportion interval; Chart 0.30.0 line at a value; PRISMA in 0.225; span-over-periods via Cases by period 0.12.0 | No CL entry found for: second reviewer/agreement, forest plot, database export, interval through Derive value, studies on Map, extraction/risk-of-bias, systematic-review format |
| 547 | Small items 0.220 | done | map_output/0.55.2, network_output/0.2.1, rate/0.7.0, chart_output/0.30.0 | "Small items the backlog sweep finds": unclear |
| 547 | Spatial stats, MeSH, Hagelloch chains | done | spatial_autocorrelation/0.1.0; CL 0.222 lines 175, 183, 217 | — |
| 547 | 238 dengue niche model | open (deferred) | exp 238 "asked"; files downloaded 2026-12-09; deferred 2026-12-10 | Admission review, then the build |
| 547 | Street network against friction surface | open | No experiment written (none in 230–253) | Experiment first |
| 663 | 8 Disease models (220 with 236) | open | exp 220 "tried" (spike); exp 236 "asked" | The model work |
| 665 | 9 Nigeria microplanning; malaria example | open | No malaria example or CL entry | Both (Nigeria refers to "item 4 below", outside this range) |
| 665 | London ozone; table widgets audit | partly | ../example-2002-london-ozone, regression/0.11.0; table-widgets audit validation lines 139+ | Audit still open: table-4, table-5, table-8, table-13, Phases 2–3. Also open: Snow's deaths per house, trend, sample size (no design yet); epi-kernel-1 deferred |
| 686 | 10 Genomic epidemiology example | open | Practitioner chose HIV and TB (line 744); exp 249 "asked" | Everything after that choice |
| 698 | Lab: Geod, hardening fixes, Farrington check | partly | Geod done (lab 3ce245b, PR #4/#6) | Hardening fixes 2–8 not found (no deliberate breaks in scripts/run_notebooks.py); check 53 says Fieldwork has no Farrington (check_53 lines 34, 252), so no Farrington check |
| 701 | Field evaluation (242) | open | exp 242 "asked"; nothing in src | All of it |
| 706 | Unscheduled: FHIR; sibling repos under fieldwork-app | open | No FHIR in src; example README links still name digital-twin-ph | — |
| 707 | Shaping data as networks | done (repeats row 294) | As row 294 | Citation network |
| 713 | Marking a paper's text for notes (240) | partly (repeats rows 261 and 460) | appraise_works 0.2.0, 0.4.0, 0.6.0; exp 240 "tried" | The practitioner's own try |
| 718 | 0.212 also: cancer example | done (repeats row 130) | As row 130 | bdendo 1:4 waits on conditional logistic regression |
| 726 | 11 SQL query, experiment 248 | superseded by 12.2 | — | — |
| 733 | 12.1 Population pyramids | done | chart_output/0.31.0; CL 0.223; example-charts README workflow 46 | — |
| 736 | 12.2 SQL (Query tables with SQL) | partly | query_tables/0.1.0; name accepted in name-review.json line 250; sea-level sixth workflow; lab PR #16 "Check 67… DuckDB" MERGED 2026-12-11 | parity.json has no check-67 entry, and its lab pin is still 6740cd9 (PR #14), so it also misses check 63's PR #15 |
| 744 | 12.3 Drug resistance, HIV and TB (249) | open | exp 249 "asked; answered" | Admission review, then the build |
| 754 | Map 0.57.0 colours | done | map_output/0.57.0 | — |
| 756 | 12.4 Relate dialog columns before a run | done | relate_table/0.18.2 | — |
| 758 | 12.5 Contour lines (250) | partly | contour_lines/0.1.0–0.4.0; check 66 in parity.json; exp 250 "tried" | gdal_contour not in check 66 (GDAL is installed at /opt/homebrew/bin; deferred 2026-12-10) |
| 770 | Brazil Moran's I; colours | done | spatial_autocorrelation/0.2.0, map_output/0.57.1 | — |
| 776 | Closed: Brazil satellite workflow (HTTP 429) | done | Ran by hand, as recorded | — |
| 778 | Experiment 238 | open (deferred) | exp 238 | Admission review |
| 782 | Manila contours; sea-level example completed | partly | CL 0.225: five workflows, Relief/hillshade map_output/0.60.0, clip_raster/1.4.0, contour bands 0.4.0 | Slope waits for a use |
| 787 | GDAL for check 66 | open (deferred) | Installed, but not used by the check | Use it in check 66 |
| 789 | Experiment 236 | partly | Decided and written into exp 236 lines 166+ (commit bc260e1d) | Nothing built; record format not placed in the order |
| 793 | 0.224 | done | CL 0.224; PR #41 merged | Its carry-overs are 248, 249, 238, genomic, GDAL (rows above) |
| 800 | 0.225: nightly fetch, PRISMA, story map, Moran's against chance, hillshade | done | verify.yml line 170 (every catalogue example at its pin); CL 0.225; spatial_autocorrelation/0.3.0, map_output/0.59.0 and 0.60.0; exp 251 | Story map's seven notes await review; 249 and genomic still to do |

**Wording that is out of date:**
- Lines 467–468 (0.217): public transport described as "nothing checked or downloaded". The sources were read and two GTFS files downloaded on 2026-12-06 (lines 405–426).
- Lines 501–502 (0.218): "switches none as a whole… decided when it is reached". Map 0.55.0 now switches a group with one click (CL 0.218).
- Line 535 (0.218): the Sierra Leone heat map and Safari's wheel are still marked "(below)" with no "done". Both are done (TODO line 1002; commit 82162886).
- Line 599 (Planner h): no "done" mark, but Tabular data 0.28.1 already renamed the button "Include these columns".
- Line 627 (245): still lists the binomial-normal model and the Data quality flag as "still to do". Both shipped in 0.222 (Pool estimates 0.2.0, check 65).
- Lines 639–640 ("Where 0.222 stands"): says the table audit's "fixes made", but table-4, table-5, table-8 and table-13 are still Open in the audit.
- Line 741: "Left: the DuckDB lab check". Lab PR #16 (check 67) merged on 2026-12-11. What remains is the parity.json entry and moving the lab pin.
- Line 787: "GDAL installed for lab check 66" reads as done, but check 66 does not use gdal_contour, and line 820 puts it "for later".
- Line 805: 236's interval/sample-size/distribution "not yet written in". The shape is written into exp 236 (commit bc260e1d); only the code is missing.
- Line 323: "Owed: citations, and the practitioner's review of the two widget names" is still accurate. But exp 241's Status line ("the literature example's authors still owed") is stale, since check 61 is merged.
- Line 247: "Then gis-kernel-5 … each timed before and after" carries no status, and those items are still open.

## Lines 823–1222: Queued after 0.210, Next in order, and the threads

Sibling repositories were read from their local checkouts: validation-lab at 748a84e, the Sierra Leone example at ef62913, census-tables and example-population-models-census. Those checkouts may be behind their remotes.

None of these items is in docs/todo-history.md. The one duplicate is inside TODO.md itself: Farrington appears as done at TODO:135.

### Queued for the batch after 0.210 (823)
| Line | Item | Verdict | Evidence | Left |
|---|---|---|---|---|
| 827 | 1 ABM parameters from literature | open | exp 236 Status "asked", written before anything is built (mockup approved 2026-12-09, interval/n/distribution added 2026-12-10); no src code | build the recording step; configure 220's measles model from it |
| 833 | 2 Spatial autocorrelation | done | widgets/releases/spatial_autocorrelation 0.1.0 (2026-12-08) to 0.4.0; src/spatial-autocorrelation.ts (Assunção–Reis rate mode); lab check 63 (63-spatial-autocorrelation-vs-pysal.ipynb); exp 247's Rio case; Brazil dengue rate mode 2026-12-09 (TODO:770) | widget name still open (247 "Decisions" 3) |
| 838 | 3 Farrington for syndromic surveillance | done | detect_unusual_counts 0.4.0 (CHANGELOG:661); src/aberration.ts:22 `farrington`, `farrington-noufaily`; also TODO:135 "Done 2026-12-02" | — |
| 841 | 4 Nigeria microplanning | open | commit 942d33b8 moved it to 0.222; nothing in CHANGELOG; no workflow in examples.json | every cell timed to the nearest facility; team routes as lines |
| 844 | 5 Works with no ISSN, typed | done (as asked); two findings open | find_literature_for_terms 0.5.0 (venue_type, work_type, issn_from); appraised_works_table 0.3.0; re-run pinned 7cc6a8d | PubMed Central-only works carry no type; Europe PMC's type lists make 178 type pairs |
| 867 | 6 WorldPop R2025A | done | raster_input 0.17.0 (2026-12-02) | — |
| 875 | 7 Also queued (pointer) | partly | heat map done (1002); features audit done (976); satellite files partly (1018) | FETP informatics candidates (handled at TODO:545, outside my range) |
| 878 | 8 Dengue niche model | partly | exp 238 Status "asked; answered 2026-12-09": sources read, presence records counted, widgets inventoried, compendium downloaded | admission review, then build; deferred "for later" 2026-12-10 (TODO:815) |

### Next, in order (896)
| Line | Item | Verdict | Evidence | Left |
|---|---|---|---|---|
| 898 | 1 Tabular data sources as tabs | done | CHANGELOG 0.153.0 to 0.155.0 | — |
| 899 | 1a Table stress tests | done | tests/table-stress.test.mjs (14 tests by grep against 13 stated); 0.167.0 and 0.168.0 | — |
| 900 | 1b Table operations as challenges | open | exp 226 Status "asked"; no example-table-operations in examples.json or on disk | everything |
| 901 | 2 GHS-POP streaming | done | CHANGELOG 0.154.0 | — |
| 902 | 3 WebGPU spike | done (spike); rest parked | exp 225 "tried" | ordered summation, receipt of path, Windows and field laptop: "when a widget needs it" |
| 903 | 4 Hagelloch ABM vs record | partly | models/parameter-sets/measles-hagelloch-fitted-rash-fixed-split/1.0.0.json; scripts/abm-hagelloch-fit.mjs; CHANGELOG:2130 (peak made) | the tail to day 82; which reading of the dates holds |
| 904 | 5 Gate: recordings, workers, live check | done | docs/audits/gating-audit.md; .github/workflows/live-check.yml | — |
| 905 | 6 Show-me-how for spatial steps | done | CHANGELOG 0.163.0 | — |
| 906 | 7 Census tables, 15 countries | partly | ../census-tables holds only BRA, BWA, COD, KEN, MWI, NGA, RWA, SLE; exp 224 "tried" | USA, ZMB, TZA, GHA, PHL, KOR, UGA; names paired with geoBoundaries; BRA/MWI/KEN licences |
| 907 | 8 DHIS2 tab | partly | CHANGELOG 0.155.0; ../dhis2-test has no VPD data | synthetic vaccine-preventable-disease data on the test server |

### Threads from 2026-11-25 and 2026-11-26 (910)
| Line | Item | Verdict | Evidence | Left |
|---|---|---|---|---|
| 912 | WebKit offline reload | done | 0.204.0 (commit 7f1eadf2) | service-worker refusal tracked at 1145 |
| 918 | Table presented to a standard | done | table_output 0.15.0 and 0.16.0; CHANGELOG 0.206.0 lines 1106–1110 cover both "Left" items | the measure (titled tables etc.) not reported |
| 928 | Worked-example standards | open | docs/audits/worked-example-standards-audit.md (2026-11-27): "the standard itself is for the practitioner to set" | the practitioner decides the outline; the surfaces built |
| 935 | Previews that show only words | partly | CHANGELOG 0.206.0:1090–1103; preview-audit.md:152,230 | Raster input still shows numbers with no reason |
| 943 | 0.209 agreed parts | done | 0.209.0 (PR #14 merged, 7721d3c6); (3) and (4) went out in 0.210.0 | — |
| 958 | DRC Ebola Find literature | done | 0.217, pinned 33ef8a3 (per TODO; not re-checked in the example) | mining sites and bats not in that workflow |
| 964 | Carried 0.209 to 0.210 | done | CHANGELOG 0.210.0 (every page, ISSN, ORCID, ROR, the open-access example) | — |
| 969 | Study area refuses 23 countries | partly | docs/audits/antimeridian-study-areas.md | maps: `unwrapped` exists but no map uses it (audit:50–52); the Inspector's west and east |
| 976 | Widget features exercised audit | done; follow-ups open | docs/audits/widget-features-exercised.md; src/unread-settings.ts; tests/examples-keep-only-read-settings.test.mjs | 10 settings with no reason (a question for the practitioner); drafted decisions and classes for review |
| 998 | Siblings under fieldwork-app | open (deferred by the practitioner) | examples.json still names digital-twin-ph repositories | the move, later |
| 1002 | Sierra Leone measles heat map | partly | examples.json pin f3c5fa0, 5 workflows; local manual.json has 4 workflows (at ef62913) | walkthrough for the fifth workflow |
| 1011 | Safari detached manual scroll | done | tests/a-detached-manual-scrolls-over-a-dialog.browser.mjs | not checked in real Safari |
| 1018 | Sample a raster reads three files | partly | gains audit row 75 (144 to 96 files opened); CHANGELOG 0.214 | not timed against the live server; the clear-day file is needed after all (`clear_days`) |
| 1023 | Payloads inline in project file | done | gains audit row 74 (151.8 MB to 50.6 MB), 0.214 | — |
| 1027 | Copilot after PR #14 into 0.210 | unclear | a standing procedure; commit 61f1e27b records it; no post-merge finding fixed was found | whether any late comments came |
| 1031 | Overture Maps audit | done | docs/audits/overture-maps-themes.md (2026-12-04) | — |
| 1037 | Read from a FHIR server | open | no FHIR code in src; "Not scheduled" | spike; which resource first |
| 1046 | 0.210 agreed (ontology, Appraise, Edit records, Botswana) | done | validate:ontology-usage (0.210.0); appraise_works 0.1.0 to 0.7.0; Edit records CHANGELOG:365 (0.218); Botswana TODO:535 (2026-12-06, 112/112) | wording stale (see below); "the DOI check" unclear |
| 1051 | Next batch 2026-11-27 (4 items) | partly | (1)–(3) done; appraisal widget, full text, add-by-DOI, every page, worked example all done (0.209 to 0.210, appraise_works 0.2.0, find_lit 0.8.0) | OpenCitations (no code); PRISMA-S counts partly (find_lit 0.8.0 counts PRISMA 2020's first boxes) |
| 1062 | Cooperative training mission | partly (parked) | exp 233 "tried, one spike; a second drafted, not run" | spike 2's SQL; ten questions for the practitioner |
| 1066 | Code review leftovers | partly | verify.yml:57 timeout 120 and 4-machine shard (2026-12-06), so the time-limit item is resolved | latest release JSONs still list src/core.ts (e.g. widgets/releases/apply_ruleset/0.22.2.json; 768 files in all) |
| 1070 | Validation Lab leftovers | partly | item 6 merged (lab PR 1); check 56 (transmission chains) and 57 (rate) now exist | 9 of 11 widgets still owe a check (isochrone only partly in nb 07); Find health facilities; extract-contract; checks 23, 25, 50 notes unclear |
| 1078 | 0.202 to 0.204 UI order | done | CHANGELOG 0.202.0 (high contrast:1375), 0.203.0, 0.204.0 (7f1eadf2) | — |

### Threads from 2026-11-22 (1085)
| Line | Item | Verdict | Evidence | Left |
|---|---|---|---|---|
| 1087 | Order set 2026-11-22 | done except Hagelloch | 0.169.0, 0.170.0, 0.172.0, 0.187.0 | Hagelloch (903) |
| 1090 | Pins, exp 09 | done; field checks open | 0.166.0 and 0.167.0 | real phone, GPS fix, HEIC, GPX |
| 1092 | Line layer and buffer | partly | line_input 0.1.0 to 0.5.0; buffer_point 0.8.0 | exp 229 (updated 2026-11-22) still says the buffer is not built (229:38) |
| 1126 | Travel time to care / WebGPU | partly | travel_over_ground 0.1.0 and 0.2.0; 0.170.0 kernel | WebGPU path only if needed; use in Nigeria microplanning |
| 1134 | Small multimodal models | declined (deferred) | the practitioner's deferral, 2026-11-22 | — |
| 1140 | Study design dialog | done | study_design 0.8.0 | — |
| 1141 | Conditional gating replay | done | gating-audit "Replayed 2026-11-22" | "two workers in CI" superseded by verify.yml's 4-machine shard; Brazil from-scratch floor still there |
| 1145 | WebKit SW refuses reasoning worker | open | no fix found | cause unknown |
| 1149 | Columns whose values match | partly | src/column-matches.ts (0.167.0) | codes and names only said (codesFacingNames), not bridged; "01" vs "1" and year vs date not folded |
| 1155 | 206 closed into 228 | done | exp 206 Status "retired, 2026-11-22"; repeated at 1170 | — |

### Threads from 0.154.0 and 0.155.0 (1157)
| Line | Item | Verdict | Evidence | Left |
|---|---|---|---|---|
| 1159 | Detect unusual counts methods | partly | check 53; Farrington in 0.4.0 | name review of "Detect unusual counts"; ESSENCE-style day-of-week regression (not in src/aberration.ts) |
| 1162 | Syndromic example on NSSP | done | 0.201.0; exp 228 "validated"; lab 54 | — |
| 1170 | 206 into 228 | done; duplicate of 1155 | — | — |
| 1172 | Sentinel-2 Zarr | open (watch) | exp 227 "tried", spike only | Africa coverage watch; European example; browser reader |
| 1178 | Private worked examples | open | no code | everything |
| 1182 | Synthetic venue covariates | open | no code or experiment | everything |
| 1186 | DR Congo table leftovers | done | 0.155.0 | — |
| 1187 | Inspector move A–E | done | 0.164.0 to 0.172.0 | — |
| 1193 | Coastal sea-level | partly | PSMSL reader: Tabular data 0.29.0 (src/psmsl-records.ts, CHANGELOG:114) | CF standard name, the practitioner's choice |
| 1195 | Boundary levels as published | done | 0.155.0 | — |
| 1198 | Gate's gap, population chain | done for Rwanda | tests/example-windows-fetched.browser.mjs; commit 145bd667 (2026-12-03) | Botswana's chain not in that test |
| 1203 | GHS-POP local copy | done | raster_input 0.15.0; 0.173.0 | — |
| 1205 | Years carried (exp 230) | partly | src/reference-period.ts; 0.193.0 and 0.194.0; exp 230 "tried, first step" | the later steps 230 names |
| 1208 | Long table on the surface | partly | melted-counts-audit.md:134 "Open" (updated 2026-11-30); fw:artifactRowCount still at src/artifact-notes.ts:254; later fixes CHANGELOG:209–211 | rows 2/3/5/6 of that audit, the receipt count, the remaining dialogs; whether a line list should melt. Which have closed since 2026-11-30 is unclear |
| 1216 | Polygons as context; Excel points | done | 0.175.0 | — |
| 1218 | DRC Ebola example (bats, Kibali) | done | examples.json urn:fieldwork:example:drc-ebola-2026 | — |

### Stale wording
- 838 (item 3) and 1160 call Farrington "proposed, not decided", but it shipped in Detect unusual counts 0.4.0 on 2026-12-02 (TODO:135 says so).
- 833 (item 2) reads as unbuilt, but the widget is at 0.4.0. Exp 247's own Status line still says "asked. Written before anything is built", and its section "What this does not establish" still says "nothing is built". Both are stale.
- 878 says "Experiment 238, in 0.213". 238 was written 2026-12-09, moved to 0.222, and then deferred "for later" (TODO:815).
- 918 "Left" (percentages in point and polygon tables; rounded parts said) was done in 0.206.0.
- 1046 says Appraise works' "notes, the DOI check, full text in Fieldwork and the PRISMA figure not yet". Notes and full text came in appraise_works 0.2.0 to 0.4.0, and the PRISMA flow in appraised_works_table 0.4.0 and appraise_works 0.7.0.
- 1051 "Left" lists the appraisal widget, more than the first page, add-by-DOI and a worked example; all are done. Only OpenCitations, and arguably PRISMA-S, remain.
- 1066 "nightly WebKit time limit" is resolved (verify.yml timeout 120 and 4-machine shard).
- 1070 lists Rate and Transmission chains as owing checks; lab checks 57 and 56 exist.
- 1098 says the line layer is "Not yet designed"; it was designed and built (Line layer 0.1.0).
- 1141 "two workers in CI's verify (asked)" is superseded by the 4-machine shard of 2026-12-06.
- 1193 lists the PSMSL archive reader as open; it is built in Tabular data 0.29.0.
- 1198 "Open: a check that runs the chain on small windows" is done for Rwanda (2026-12-03).
- Exp 229 (updated 2026-11-22) still says the buffer is not built. 1092 already flags this.

## Lines 1223–2095: Urgent, through Notes as the place every result is

None of these items also appear in docs/todo-history.md. The genomic example (2027) does repeat item 10 at TODO:686, which is outside my range.

| Line | Item | Verdict | Evidence | What is left |
|---|---|---|---|---|
| 1225 | Fast gate cannot see stale browser assertions | open | `check:fast` (package.json:57) still runs no browser suites. No script picks suites by the fixture they use. | A cheap run of the suites that use a changed fixture, or counts that are read rather than written |
| 1247 | Check a deploy the way a reader reaches it | partly | Fix in place; `tests/run-outlives-its-canvas.browser.mjs` exists. pages.yml has no step after publishing; live-check.yml tests outside services, not the deploy. | The reader-sequence pass after deploy (arrive, fetch from catalog, switch, run) |
| 1261 | Readable N3: pretty-print and colour | open | `#n3-preview` is still set with `textContent` (src/app.ts:1991-1993, 3478). No formatter or tokenizer anywhere. | All of it |
| 1282 | Map reveals points in date order (Play) | open | Exp 168 built frame playback for joined polygons (Nigeria). map_output.md:327-333 covers frames only. Nothing reveals points by a date column. | The point reveal itself, its rules (every point drawn individually and in view), the date and its kind in the Inspector, and an experiment record |
| 1337 | Catalog entry `opensAs` field | open | No `opensAs` anywhere. State still comes from the `fieldwork-fetched-examples-v1` list (src/app.ts:6853). | The field, and reading state from the device |
| 1345 | WebKit `sw.js` access-control error | done | It recurred and is now filtered with a port-agnostic pattern (tests/page-errors.mjs:31-46). | — |
| 1358 | input-data-ui save message bypasses `saveFailureMessage` | open | src/input-data-ui.ts:525 still throws its own "Edits could not be saved…" | Send it through the shared message |
| 1363 | Measure OPFS against IndexedDB for large rasters | open | No OPFS code. Only a payload-store comment mentions it (payload-store.ts:12). 121 has no measurement. | The measurement at several sizes, in both engines |
| 1387 | Busy guard on `deleteProject` | open (undecided) | src/app.ts:6438 has no run check; the handler at 7959 calls it directly. | A decision |
| 1394 | Unexplained Chromium `large-network-storage` timeout | unclear | The test exists. No later record of the cause. | — |
| 1399 | Storage capped by the smallest store | mostly done | Budgets removed 2026-11-05; areas moved to the payload store under `areaRef` (src/study-area.ts:77-83). `dropPayload` exists (payload-store.ts:152). Exp 121 status: write timing and eviction unmeasured. | Persistence probe and write timing. Memory says storage is settled, so do not reopen the quota. |
| 1414 | A check for "below": release claims against code | partly | `implementationStatus` is now read (palette.ts:67, validate-widgets.mjs:369). `standardization` is now read (scripts/validate-standardization.mjs). | A general check of release claims against code |
| 1424 | 1 · Sweep D3/D4/D4a/D5/D6/D8/D8a | open | widgets/admission.json: D3 and D4 "sampled" (6); D4a "partial"; D5, D6, D8, D8a coverage "never". | All of these sweeps |
| 1438 | 2 · Shrink the widget set | done (listed retirements) | classification.json: 24 retired, 62 standard, 0 domain. Every candidate in the 1495-1496 table is retired except `nearest`, which became `measure_distance`. A retired type is now refused by name (src/core.ts:896-905). | Exp 64's status line still says "Phases 2 to 6 are not" (stale). The code-level factoring is unverified. |
| 1474 | Phase 2 first task: honour `implementationStatus` | done | palette.ts:67 `RETIRED_FROM_PALETTE` | — |
| 1501 | Usage counted as runs ("Runs here") | superseded / removed | `src/widget-usage.ts` was deleted in 8ef63b06 (0.172.1, "the per-browser run count shown nowhere since 2026-11-09"). | — |
| 1528 | …tally read by nothing but a human | moot | The tally is gone (8ef63b06) | — |
| 1532 | …two measures with similar names | moot / done | Only `usage:widgets` is left; glossary.md:197 separates coverage from firing. | — |
| 1535 | …`forgetRuns()` has no caller | moot | The file is removed | — |
| 1537 | …no browser test of the count | moot | The file is removed | — |
| 1553 | Node types that only declare values (`alert`, `slr_extract_import`) | done | Both retired in classification.json. The mechanised check is validate-standardization.mjs. | — |
| 1578 | Pack gone; nothing checks that a "standard" widget is domain-agnostic | partly | The example-specific ratchet exists (validate-standardization.mjs). All 3 sea-level widgets retired; domainCount 0. `classifyWidgets` still classifies by namespace only (validate-widgets.mjs:355). | Check whether that classification needs more than the ratchet |
| 1627 | The composite fork (narrow vs all 19) | unclear | Exp 64's amendment of 2026-10-12 (64:51, 89) kept composites as micro-workflows. `micro_workflow` is now retired, and memory says micro-workflows are not pursued. | No current decision recorded |
| 1637 | 3 · Computing widgets with no lab check | partly | check-coverage.json (2026-12-10): 38 covered, 10 awaiting, 13 none, 1 blocked (37 covered once 0.227 retired Reachable corridor and Travel time band) | 10 awaiting |
| 1663 | 4 · There is no user manual | partly | Per-widget manual pages exist (docs/widgets/*.md, manual-pages.json). | Wording is stale |
| 1668 | …micro-workflow decomposition exercise | declined | `micro_workflow` retired (classification.json:180). Memory: micro-workflows not pursued. | — |
| 1674 | …what a widget does, with a route to Dive Deeper | mostly done | The manual pages are this. Dive Deeper is deferred (memory). | — |
| 1681 | Classic command set as a coverage checklist | partly | Built: `select_rows`, `relate_table`, `group_table` (now count, mean, median, min, max), `two_by_two`, `regression` (logistic and Poisson), and `query_tables` (SQL joins; exp 248, in 0.226 development). | MATCH, FREQ, MEANS and RECODE not checked one by one. The table at 1710-1713 is stale. |
| 1743 | Disposition vocabulary (deprecated vs retired) | open | Still a boolean `retired` in classification.json. Nothing adopts the vocabulary. | — |
| 1749 | Reference adaptation pattern as a checklist | open | Nothing found | — |
| 1753 | "Unsupported source remains visible" vs refuse to open | open (question) | Refusal is implemented (core.ts:896-905). No record of the question being revisited. | — |
| 1765 / 1818 | 2x2 measures: RR, OR, RD with named intervals | done, and more | Exp 142; the tests were built later (87269ffd "Tests inside Two-by-two"; lab check 55 against scipy; two_by_two.md:142-156 shows Pearson, Mantel-Haenszel, Yates, Fisher and mid-P). | — |
| 1848 | Labels read off the original program | open | All sources are still `'results-panel'` (two-by-two.ts:66, strata:57, matched:53) | — |
| 1853 | Input-stage palette looks like a failed load | done | src/app.ts:2347 "…the other widgets appear once one is on the canvas." | — |
| 1869 | Table output carries title and source | done | table-presentation.ts:10-15, 179; table_output.md:56-61 | — |
| 1880 | A stated unit read as permission to add | open | data-table-ui.ts:1330 still sets `addable=assertCommensurable‖Boolean(table.unit?.trim())` | A unit per measure, or a declared flag |
| 1901 | 2x2 margins (partly done) | partly | The output-level assertion is built (`assertCommensurable`, data-table-ui.ts:1447). | A unit per measure in `DataTable` |
| 1929 | Manual sweep for commentary and "offline" (0.217) | done | 33272cd2 "Build for 0.217: … manual sweep". No Pyeongtaek or Kibali left in docs/widgets. Map 0.53.1 "no offline promise" (CHANGELOG 0.217.0). | The heading still reads as pending |
| 1947 | Reminders to keep large assets locally, and a storage view | open | "Thoughts offered, none decided"; no build found | A practitioner decision (and their wording) |
| 1962 | Polygon layer from an OSM extract read whole | open (partly eased) | fad34ac4 (worker-5) hands the extract to the worker without a copy. polygon-input-ui.ts:280 and 389 still read `file.arrayBuffer()` whole. | Reading in slices |
| 1966 | Two-by-two / Total within groups / Länder | (1), (2) done; (3) unclear | Releases two_by_two/0.9.0 and group_table/0.9.0 exist; CHANGELOG 0.211.0. For (3), 503be75b (0.207.0) made "a list needs no numbers" (table_input.md:19-20), and relate can bring across a non-number column (relate_table.md:49). I did not check Salmonella's Länder workflow in its sibling repo. | Confirm (3) in the Salmonella example |
| 1976 | Onboarding materials for the FETP graduate | unclear | Nothing in this repo or its siblings. docs/presentations holds only "browser-based-applications". Memory notes two onboarding slide drafts were rejected by 2026-11-22. | Location and state of the drafts |
| 1992 | Collaborative projects | partly | (0) Identity spike, exp 218: steps 1, 2, 4, 5, 6 built; 3 in part; 7 not. (1) and (2) are built as "Get the latest", a file-by-file merge with a choice asked by name (exp 150:1316-1343, `tests/shared-project.*`). | (0) step 7; (3) the contribution path through a pull request; (4) the second-author pilot, which has no record after 2026-11-17 |
| 2008 | Zonal statistics in the population workflows | partly | Switched on in both workflows: e1637cc9 (0.114.1). Lab notebook 50 contains no median, standard deviation or density. | Extend check 50 |
| 2015 | Case study: road traffic injuries on a network | open | Methods surveyed in docs/research/street-network-analytics-2026-12-03.md:74, 157. No network kernel density or betweenness in src. | Verify the leads, design, admission review |
| 2027 | Case study: genomic epidemiology | open (researched) | docs/research/genomic_epidemiology_worked_example.md. Queued at TODO:686 (item 10), outside my range. Not built. | The worked example |
| 2050 | Found 2026-11-14 (4 sub-items) | (1)-(3) done; (4) open | (1) src/append-ui.ts:2 standard dialog; Join a table to the study area also standard (area-join-ui.ts:72). (2) Map 0.32.0, CHANGELOG 0.122.0. (3) Table output 0.12.0, CHANGELOG 0.123.0. (4) The two articles have no trace of being read. | Read the two articles |
| 2072 | For the next batch (3 sub-items) | partly | (1a) Not in the write-up: CHANGELOG 0.117.0. (2) Formulas in an Appendix: CHANGELOG 0.117.0 (line 3094). (3) Sierra Leone scan built then removed at the practitioner's word (CHANGELOG 0.126.0, "Remove scan for SL"). | (1b) Hagelloch's six days as panels: unclear; Map panels exist but no Hagelloch six-day figure was found. (3) Scans for MERS and Brazil not done. |
| 2082 | Notes as the place every result is; publication open items | partly | Offspring distribution in 0.116.0. Transmission chains, exp 216 (tried). Publication 0.117.0 / 0.118.0. Still open, confirmed in code: `CITATION_TYPES` has no `thesis` (input-provenance.ts:97); no Word export in src; figures are numbered in captions only (publication.ts:302), not cited in the text. | Figures cited by number in the text, a thesis citation type, Word, and the practitioner's check of the basemap |

### Stale wording

- **1501-1537:** describes a run tally ("Runs here", `forgetRuns`) that was deleted in 8ef63b06 (0.172.1). The four "What remains" bullets no longer apply.
- **1444-1449 and 1498:** speak of 51 widgets, "Phases 2 to 6 are not" and "about ten palette retirements". There are now 24 retired and 62 standard, and every listed candidate is retired. Exp 64's status line has the same stale wording.
- **1495:** says `nearest` must be made general. That is now `measure_distance`, and `access` is retired.
- **1663:** says "There is no user manual", but per-widget manual pages exist. The first bullet (micro-workflows) is retired.
- **1710-1713:** says nothing covers FREQ, MEANS or LOGISTIC. Total within groups now computes count, mean and median, Regression has logistic, and Query tables with SQL does joins.
- **1818-1823:** says the 2x2 tests "are not built". They are (87269ffd, lab check 55).
- **1929:** the heading reads as pending, but the sweep shipped in 0.217 (33272cd2).
- **1998:** "reading a repository back … is unbuilt" is stale; "Get the latest" was built 2026-11-16. The header comment in src/project-repository.ts:7-10 says the same stale thing.
- **2011:** "switched on in neither population workflow" is stale; it was switched on in 0.114.1 (e1637cc9).
- **1474-1480 and 1553ff:** still name `slr_*`, `alert` and others as live. All are retired.
- **1594-1599:** says 3 of 49 widgets are classified domain. It is 0 now.
- **1345-1356:** says the error is "deliberately not filtered yet". It is now filtered (tests/page-errors.mjs:31-46).
- **1399-1402:** still lists the study-area budgets as a problem. They were removed 2026-11-05 (src/study-area.ts:77).

## Lines 2096–3037: items 3 to 36 and the sections among them

| Line | Item | Verdict | Evidence | What is left |
|---|---|---|---|---|
| 2096 | 3 Sierra Leone | partly | example-2019-sierra-leone-measles: 01b2ba5 (rates by district over the 2021 census), f3c5fa0, scan removed 2d251ce, manual.json present, tests/sierra-leone-from-scratch.browser.mjs. The "Deduplicate links two tables" mode was replaced by Relate allowing for spelling (exp 193:5–9; lab check 40) | GeoPrism Registry not read (no mention anywhere except TODO); case classification postponed (21-row contact question, needs the FETP dictionary); edit exercise in the manual (see 12) |
| 2135 | 4 Table output on standard | done | Table output 0.8.0 (2026-11-09) "On the standard Inspector and dialog"; in STANDARD_INSPECTOR, src/app.ts:1150 | — |
| 2139 | 7 188 validated (South London) | open | exp 188:5–7 "Not validated… South London has no build from an empty canvas"; no south-london from-scratch test (tests/recreate-from-scratch.browser.mjs builds part of it, not through the rules dialog); South London repo has no manual.json | South London built from empty canvas through Apply ruleset's dialog, played back |
| 2145 | 8 MERS 7-1-7 slice | partly (in progress, per memory) | example-2015-mers-korea: 7f22f4e (7-1-7), 9b5d7ef (tree), 9e8432c/de79282 (hospitals), 4c7bf0c (KDCA 185 cases, outbreak-level 7-1-7, README), ddf30f6, c31d497, 2fcc8cf, a73d233; lab 49, 51 | Lancet 41-event appendix (mmc1.pdf) unread; SL Ebola 2014 terms; whatever the practitioner adds |
| 2196 | 10 Open data per bottleneck theme | partly (research only) | exp 200:129–153 table of candidates, nothing downloaded | No theme worked example; South Sudan key dates "first to try", not tried |
| 2204 | 11 Cluster detection under Detect | partly | Space-time scan 0.1.0 → 0.8.1; lab check 46 vs numpy (validation-lab/content/46-…) | SaTScan on its benchmark not run (exp 200:281); Poisson spatial scan not built; "Describe where points are dense" not built (src/density.ts:3 "Not yet used by any widget") |
| 2212 | 12 Edit table values inline | partly | exp 214 validated, 0.114.0 (CHANGELOG:3146) | Edit exercise in a worked example's manual: none in any manual.json, SL included |
| 2224 | 14 Hagelloch study area admin area | open | src/hagelloch-example.ts:62–63 still `selectionMode:'bbox'` | Everything (boundary source below ADM3) |
| 2235 | 15 Georeference Hagelloch map in widget | partly | exp 201 status: fit and dialog 0.81.0, lab check 48 vs GDAL, 1824 Flurkarte placed in 0.83.0 (examples/hagelloch-1861/flurkarte-…jpg) | No 1861 plan exists (Pfeilsticker has none, exp 201:82); houses (x_loc, y_loc) through the fitted plan, step 3 (exp 201:94), not done |
| 2250 | 16 Sketch pad in Notes | open | no "sketch" in src | All |
| 2258 | 17 Faster space-time scans | partly | releases space_time_scan/0.5.0, 0.6.0 | Lab check 46's own speed: its log (bb11278, c952d16, 393d86d, 22e76af) shows no speed work |
| 2273 | 18 History rewrite | done | docs/history-rewrite-2026-11-11.tsv; memory note | Only PR #1 refs remain (GitHub Support, the practitioner's call) |
| 2289 | 19 Manual for Hagelloch | open | no manual.json in examples/hagelloch-1861/; only commit is 94dca359 (deferral) | All |
| 2298 | 20 One record, several products | partly | src/outline.ts:21 TARGETS = publication, gallery, story-map; exp 202 Stages A/B (0.128–0.129), planning note 0.143.0; exp 244 gallery 0.218; exp 251/253 story map (on DRC Ebola) | Field report, poster, dashboard; versions flagged on change not verified; "story map on Hagelloch's six scenes" was done on DRC Ebola instead |
| 2305 | 21 Collaboration through GitHub | partly | exp 150 sections dated 2026-11-16 (read back, save, get latest, roles, discussions) | @mention trial; two-author save on project-test-collaboration; products on Pages. No later record found |
| 2329 | 23 "Made with Fieldwork" watermark | open | no watermark, "Made with" or branding in src | All |
| 2336 | 24 GRID3 and GHSL rasters | partly | 0.90.0 (GRID3 SSA, src/grid3-catalogue.ts), 0.93.0 GHS-POP, 0.94.0 merged sampler (Sample a raster 0.3.0); comparison example urn:…population-models-census (exp 209, lab check 50 vs rasterio) | GRID3 country-specific estimates (not in catalogue); a live read of a real GHS window |
| 2381 | 25 Study area across a border | partly | exp 204 (0.85.0); polygon_input 0.9.0 / 0.159.0 | Find health facilities per country's register; Raster input across two files |
| 2391 | 26 Repo of georeferencing sheet examples | open | no such sibling repo | All |
| 2401 | 27 Open Science components | partly | docs/audits/open-science-inventory.md; exp 218 identity (ORCID/ROR) tried; exp 219 asked; exp 234 "asked; one spike run… no repository made" | Statement of principles; journal-requirements repo and research; gated "after MERS" |
| 2434 | 28 1854 map under John Snow | open | only commit 9636d84d (adding the item); examples/john-snow has no map image | All |
| 2450 | 29 ABM spike vs Starsim | done (spike) | exp 199:5–8 (run 2026-11-17, agrees with Starsim 3.7.4); exp 220 tried | Next step is the practitioner's choice; "nothing of it is in the application" |
| 2463 | 30 Heat stress example on real data | open | heat example retired in 0.96.0 (0330e4cc); no research note in docs/research | All |
| 2473 | 31 Syndromic aberration | mostly done | exp 228 validated; lab checks 53, 54; urn:…syndromic-surveillance-2026; NSSP re-scope done (exp 228:117–136) | 206's open questions only |
| 2487 | High-contrast theme in the order | done | TODO 0a / 0.202.0 (CHANGELOG:1373) | — |
| 2491 | 32 Geoprivacy examples and map encryption | open | snow-geoprivacy still in src/app.ts:1834; encryption only linked out (src/geoprivacy-example.ts:7) | All; experiment record first |
| 2500 | 33 Python notebooks per example | open | exp 217 "asked… Nothing built"; no example-*/notebooks/ | All |
| 2510 | 34 Two-by-two readings | open | src/two-by-two*.ts gives only the zero-cell "no interval" reason; no above/below/across-1 or small-cell reading; CHANGELOG:2973, 3013 just reference the item | All, including the Salmonella authored notes |
| 2533 | 35 Lycoming 1943 sheets | partly | Enhancements (1)–(4) in 0.125.0 (CHANGELOG:2986) | Sheets not in the Oswego repo (geo/ holds only lycoming-church.geojson; last commit 55d074c) |
| 2553 | GHS-POP over DRC (8-byte cells) | partly | raster_input/0.13.0, sample_raster/0.8.0 releases | Browser-tab run through the dialog; JRC read by range |
| 2569 | WebGPU accelerator | done (spike) | exp 225 "tried, 2026-11-22: the spike ran on four browsers"; src/density.ts | Not used by any widget (by design) |
| 2576 | DHIS2 table source and Docker | partly | Docker server in ../dhis2-test (compose.yml, setup.sh); src/dhis2-source.ts, src/dhis2-tab.ts (f8c961d6, 0.204.3, 0.208.0) | Org-unit geometry as a polygon layer not built (dhis2-source has no geometry); export recognition (step 1) not built; a country server |
| 2582/2585/2587 | DHIS2 sub-bullets (CORS, read, token) | done | Measured 2026-11-20 (TODO text); token via Credentials in dhis2-source.ts:1–5 | Geometry read (see above) |
| 2607 | DHIS2 step 1, export via Your file | open | DHIS2 tab only says "export a…" as fallback (dhis2-tab.ts:18); no column recognition | Recognising export columns |
| 2611 | DHIS2 step 2, Docker server | done | ../dhis2-test | — |
| 2620 | DHIS2 step 3, connection | partly | dhis2-source.ts analytics as table | Organisation-unit geometry |
| 2650 | Declare caps in caps.json | done | widgets/caps.json:375, 507 | — |
| 2651 | Boundary "select all" | open/unclear | no "select all" in src | Not checked in the app |
| 2653 | Uncertainty to map or rule | unclear | nothing found | — |
| 2654 | Priority map value vs class key | partly | exp 163 end: keys share `polygonShading` | Diverging scale at zero not checked |
| 2655 | Rule's layer note "Values on the study area" | unclear | string only as Join's default label, src/area-join-ui.ts:178 | Check in the app |
| 2657 | PMTiles on the map | mostly done | exp 163 (Source Cooperative read in Chromium; Nigeria import 49.2 MB); basemap 'tile-extract' (src/basemaps.ts:20); maplibre-gl and pmtiles in package.json | The "MapLibre new dependency" note was not found in docs, so it is probably already gone |
| 2663 | Nigeria 20 years and campaigns | partly | exp 168 (frames built) | Classes held across years unchecked; campaigns unused |
| 2673 | Hypothesis as hypothesis | open | no hypothesis role in src/notes.ts or src/outline.ts | All |
| 2682 | Attack rates: Oswego and Stegen | partly | Oswego done (exp 161) | Stegen not started |
| 2688 | Thai sports-day 1990 | open | no repo, no record | — |
| 2692 | Salmonella example built | done | urn:…salmonella-germany-2021 @10e03829 | Relate-as-merge (exp 166) not built |
| 2693 | Luczynska case-control list | done | that is the Salmonella example (provenance.json cites zenodo 7333295) | — |
| 2697 | Two-by-two dialog disabled upstream | unclear | not checked | — |
| 2700 | Tidy overlaps nodes | unclear | not checked | — |
| 2701 | "Point data undefined" | likely done | the string is absent from src | — |
| 2702 | Y/N sentence | unclear | phrase not found in src/two-by-two*.ts | — |
| 2704 | Line list must name a value column | unclear | not checked | — |
| 2705 | group_table says "adds up" | open | src/core.ts:188 still "Add up the values…" | Reword |
| 2712 | Brazil temperature on a map | partly | Brazil repo fbabdc8 (LST per municipality), c645a40, 1ef600f | Map stepping through 8-day frames not confirmed |
| 2715 | Brazil vegetation | partly | reader in 0.149.0 | Not in Brazil's workflows (no NDVI in fieldwork-project.json.gz) |
| 2732 | 0 Text size | done | 0.45.0 (CHANGELOG:4224) | — |
| 2740 | 0a High contrast | done | 0.202.0 | — |
| 2750 | 7 Fewer worked examples | partly | built-ins down to 2 (BUILT_IN_PROJECTS: Snow 1854, Hagelloch 1861); 18 catalog repos | Snow and Hagelloch each earn a repo or retire; the measure |
| 2759 | 1 Design explanation on screen | partly | passes 0.202.0, 0.203.0; `measure:prose` | Glossary words on screen (naming review); rendered-text measure |
| 2789 | 2 Controls without a pattern | done | 0.204.0, docs/audits/buttons-and-ports-audit.md | — |
| 2794 | 3 One standard Inspector | partly | 57 of 62 live widgets in STANDARD_INSPECTOR | fill_interior_gaps, point_grid, reachable_corridor, summarize_combined_area, travel_time_band; "controls that change nothing" |
| 2808 | 4 Input ports | done | 0.204.0 | — |
| 2815 | 5 Spatial steps as black boxes | partly | docs/audits/preview-audit.md (Clip polygons drawn since 2026-11-27) | The measure (widgets that show what they changed) |
| 2818 | 6 Next step from ontology | open | ontology/widgets.ttl has no port predicates; shaclShapes empty in all 62 live latest releases | (a), (b), (c) all |
| 2831 | From Claude Design (header) | n/a | — | — |
| 2852 | Palette 1, long names wrap | open | styles.css `.studio` 205px unchanged | — |
| 2855 | Palette 2, order | done | 0.220 | — |
| 2859/2862/2865 | Palette 3–5 (groups, icons, colour) | open (not recounted) | no change found | — |
| 2867 | Palette 6, three words | done | 0.204.1, 0.220 | — |
| 2872 | Palette 7, phone width | partly | search shows (styles.css:33) | Groups still hidden below 530px |
| 2875 | Palette 8, hidden description match | open | renderLibrary filters title + description (app.ts ~2351) | — |
| 2887 | Inspector 1, internal id | done | title() prints the group only (app.ts:2454) | Wording at 2834 is stale |
| 2889 | Inspector 2, two shapes | partly | 57/62 | the 5 listed above |
| 2892/2898/2902 | Inspector 3, 4, 5 | done | 0.220 notes | — |
| 2906 | Inspector 6, narrow panel | open | 292px still in styles.css | — |
| 2920 | Canvas 1, 28 controls | open | not measured | — |
| 2923 | Canvas 2, one bar | open | index.html:24 delete-workflow still between add-workflow and workflow-template | — |
| 2927 | Canvas 3, Run far away | open | run-button index.html:22, workflow-state :34 | — |
| 2929 | Canvas 4, canvas height | open | `.canvas-view{max-height:510px}` | — |
| 2931 | Canvas 5, unnamed ports | unclear | 0.204.0 redrew ports | Re-check |
| 2935 | Canvas 6, node actions | partly | said under the buttons, 0.220 | — |
| 2939 | Outputs on screen O1–O11 | open | docs/audits/outputs-on-screen-audit.md; not ordered | — |
| 2946 | Plain checks on a note | open | no causal-wording or no-cited-work check in src; exp 183:82 still prospective | All four checks |
| 2962 | Next after Brazil: SL review | done | exp 189 tried; exp 190 (0.60.0) | — |
| 2976/2984/2993 | Geocode names; FHF from a list; measured | done | exp 190 (GRID3 247/333) | healthsites not measured |
| 2995 | GeoNames as a source | open | no GeoNames in exp 189 or 190; src matches are affiliations only | All |
| 3002 | 36 Lab check per computing widget | partly | widgets/check-coverage.json: 38 covered, 10 awaiting, 13 none, 1 blocked; Rate (57) and Transmission chains (56) done | 7 of the original eleven still await (Measure distance, Clip points to area, Network isochrone, Point grid, Donut, Polygon layer, Line layer, Travel time over ground; Point comparison retired); table_input and query_tables now also await (check 67 exists in the lab but is not claimed); reasons missing for donut_geomask, isochrone, measure_distance, point_grid, query_tables |

**Stale wording**
- **2194:** "the appendix… not yet read", while 2147–2163 still say "Next: a workflow placing the cases by hospital; KDCA file; outbreak-level review; README corrections". All four are built (MERS repo 9e8432c, de79282, 4c7bf0c).
- **2206–2208:** Space-time scan is cited as "0.1.0; owes a lab check". It is now at 0.8.1, and lab check 46 exists. Only the SaTScan benchmark is owed.
- **2380 and exp 205's status line:** "Still owed: the lab check against an external zonal sum". Lab check 50 (population districts vs rasterio, exp 209) appears to cover it; exp 205 was not updated.
- **2475:** "Left: … and the NSSP re-scope". The re-scope is done (exp 228:117–136, lab check 54).
- **2141:** Item 7 is about validating 188. Exp 188's status says South London has no from-scratch build, so the item is open, but its placement ("after #5") is old.
- **2834–2844 and 2887:** The 2026-11-26 note says the Inspector subtitle still prints `n.id`. It does not any more (app.ts:2454). STANDARD_INSPECTOR is now 57, not 45 or 33; Inspector finding 2 counts 51 live widgets, and there are now 62.
- **3004–3021 (item 36):** Two of its premises are out of date:
  - Its counts ("31 covered, 11 awaiting", "53 live widgets") are now 38 / 10 / 13 / 1 of 62.
  - "scikit-image is not in requirements-checks.txt" is no longer true: validation-lab/requirements-checks.txt:39 pins scikit-image==0.26.0 (for check 66), so the Travel time over ground pin question may be settled.
- **Exp 199's Status word:** it still says "asked" although the spike ran (2026-11-17).
- **2657:** "Next: fetch from Source Cooperative… measure a Nigeria extract" was done (exp 163 table). The import is on the map as the 'tile-extract' basemap.
- **2869–2876 vs CHANGELOG:** the TODO dates the 0.220 changes 2026-12-07, but CHANGELOG:286 dates 0.220.0 to 2026-12-08.

## Lines 3038–4816: Deferred, through Regression

The `## Deferred` items are deferred-open unless the evidence shows them done or declined. Only two items in this range also appear in docs/todo-history.md: the WebKit-gate decision (history line 478) and DHIS2 (done in the live TODO at line 907).

| Line | Item | Verdict | Evidence | Left |
|---|---|---|---|---|
| 3043 | Widget/node/step one meaning each | done | CHANGELOG 0.226.0 "Step, not node"; package.json:55 `validate:step-word`; docs/withdrawn-vocabulary.json (the term withdrawn that day) | – |
| 3063 | Largest part = most junctions | done | commit aad66dc8; kernel/src/street_parts.rs:10-12; CHANGELOG 0.226.0 | An OSMnx lab check for street-network measures. widgets/parity.json has none for network_input. |
| 3073 | Conflict events layer | declined/shelved | ACLED a non-starter, GDELT shelved (practitioner, in the item itself) | Starting again means UCDP terms and the attacks-on-health-care sources |
| 3083 | Immunization microplanning example | deferred-open | travel_over_ground 0.1.0 (7e58b8f2, 0.187.0; src/friction-travel.ts) gives the travel-cost piece | No `example-2026-nigeria-microplanning` repo. Catchments over the cost surface, team allocation and the simulation are not built. |
| 3099–3108 | Plan / simulation / handbook / data bullets | deferred-open | as above | all except the travel-cost surface |
| 3114–3130 | Road traffic injury example, plus several focus insets | deferred-open | nothing in docs/research; src/map-inset.ts:15 `InsetSettings` holds a single box | everything, including insets as a list |
| 3134 | VCQI fetched on first use | deferred-open | only listed in docs/audits/planned-epidemiology-enhancements-2026-12-01.md:49 | licence read, then the example |
| 3141–3145 | Elevation in the SLR example (3 parts) | partly | (1) "the ground's heights" maps in the sea-level example project. (2) Hillshade: CHANGELOG 0.225.0 line 88; the example uses `relief:"under"`. (3) "Manila/Surigao: ground below the 2100 level"; Contour lines bands (0.225.0) | **Slope** is not built (no slope anywhere in src) |
| 3147 | Target outputs next pass | open | target-outputs-audit.md:39-47 (A4, A5, A7, A8, A13) carries no fix markers; experiment 202 gap 10 (line 328) still open | the five defects and 202's gaps 4, 10 and 13 |
| 3156 | Infographic output | deferred-open | no infographic code in src | all |
| 3161 | Keyed basemaps in figures | partly | CARTO's terms were read 2026-12-04 (TODO:193) | Whether CARTO allows tiles in figures is still not recorded (experiment 222:93) |
| 3168 | Localisation | deferred-open | index.html `<html lang="en">`, no locale files | all |
| 3181–3214 | Satellite catalog: keep full files | deferred-open | no File System Access code in src | Everything. Related work: readings are cached on the device (src/satellite-reading-store.ts, 2026-11-09), and h5wasm WORKERFS reads a local file in parts (src/netcdf-worker.ts:2, experiment 198). |
| 3224 | Act on the widget design audit | partly | widget_audit.md was last updated 2026-10-19. Action 4 is done through retirements (xpert, facilities, alert, policy). Action 6 is done: `rate` is used by south-london, brazil-dengue and sierra-leone | Exhaustive D3 pass not recorded. Actions 2, 3 and 5 unclear. |
| 3240 | Snow step 1: wire up snow-gboh | open | snow-gboh is mentioned only in a comment (src/example-catalog.ts:11); no workflow in src or sibling repos reads `deaths_nd_by_house` | the workflow |
| 3284 | Snow step 2: South London repo | done | ../example-1855-cholera-south-london; widgets/examples.json `south-london-1854` | – |
| 3320 | Workflow still called its example | done | src/app.ts:824 `divergedFromExample`; commit 9de62922 | – |
| 3353 | Parity keyed to a version | open | src/catalog-ui.ts:37 still matches `coversRelease` exactly; `checkedThrough` (validate-parity.mjs:56) means "checked through another widget", not a release range | A release range or a "computation touched" flag. The notebook version notice waits with Dive Deeper (deferred). |
| 3394–3474 | Planning stage / why notes / note shape | done (largely) | experiment 141 (tried); experiment 202: Notes tab stages A and B plus the planning note (0.128–0.143); src/notes.ts:52 IMRaD parts; src/notes.ts:127 `KNOWN_NOTE_FUNCTIONS` (the functional axis) | Copepod note on South London not found |
| 3552 | Note widget is not an operation | superseded | Notes are a tab, not a widget; there is no note type in registry.json | – |
| 3557 | How far a widget note travels | unclear | nothing found | – |
| 3562 | Runtime markdown renderer | done | src/prose.ts:100 `toHTML` | – |
| 3567 | What a note does to a run | unclear | no staleness logic for notes found | – |
| 3597 | Blocker: raster value onto a point | done | sample_raster, used in 4 examples | – |
| 3603 | Blocker: no typed field schema | partly | tables carry declared columns (src/data-table.ts:73-74, experiment 172) | raster and network still carry none |
| 3618 | Discussions (experiment 155) | open | 155 Status: "asked — nothing is built" | all |
| 3626 | Bar chart ordering | done | src/chart-output.ts:290 `BAR_ORDERS`; experiment 156 | – |
| 3643 | Snow 1849 vs 1854 shown | done | South London project: "1849 and 1854 by sub-district", `barOrder` largest/smallest | – |
| 3659 | group_table note misses its receipt | open (defect present) | src/run-tables.ts:157 calls `withNote` before `receipts.push` at :159 | the fix and a failing test |
| 3663 | study_design on Hagelloch | open | no study_design in src/hagelloch-example.ts | all |
| 3667 | Stage 2 notes | open | option sentences cite sources in plain text (src/study-design-questions.ts); new steps still default to cohort (src/app.ts:2427) | links to evidence; the default |
| 3672 | Cohort plus case series together | open | waits on the guided questions; stage-1 questions not built | – |
| 3678 | Study design dialog | partly | built 2026-11-01 (experiment 154) | `designFor` (src/study-design.ts:278) is called only by tests, not by the run; decision tree unbuilt; rate ratio not in the tick list (DESIGN_LICENCES :59-61) |
| 3705 | Facets and literature (experiment 158) | open | 158 Status: "search is not built" | the faceted search (find_literature_for_terms exists, but for terms, not designs) |
| 3710 | MERGE of two keyed tables | done | append_rows 0.1.0 (86c778b8, 2026-11-03); query_tables 0.1.0 (93b132d6) | – |
| 3731 | Classic analysis command names | partly | audit epidemiology-commands-and-our-widgets.md exists | manual-pages.json names none of the commands (0 hits); no renames |
| 3755 | STATCALC / sample size | partly | kernel has `cohort_sample_size`, `unmatched_case_control_sample_size` and `trend_chi_square` (kernel/src/lib.rs:234, 321, 412) | no host caller or widget (none in src/kernel.ts); the D2 two-by-two overlap is unsettled |
| 3800 | Chart and map validation (experiment 156) | partly | src/figure-check.ts; tests/a-drawn-figure-matches-its-claim.browser.mjs | maps; non-bar figures; running the check over the worked examples (it is used only in tests) |
| 3847 | Regression: separated term reported as an odds ratio | open | no separation detection in src/regression.ts:70-76 or kernel/src/glm.rs | flag the term and print no number |
| 3853 | Rate ratio into Two-by-two | done | rate_ratio retired (classification.json) | No rate difference anywhere. Rate ratio not offered by the design dialog. |
| 3859 | Offline page error from the service worker | done | marked fixed 2026-10-31 (src/sw.ts) | – |
| 3880 | slr_threshold unchecked datum | superseded | slr_threshold_comparison retired (releases/slr_threshold_comparison/1.0.0.json "retired") | – |
| 3886 | Sea-level pack work postponed | superseded | pack PARKED and archived 2026-10-26 (widgets/packs.json); the example repo uses real AR6 data (CHANGELOG 0.226.0) | – |
| 3972 | check-pack.py fails | superseded | pack repo archived | – |
| 3975 | SLR release files say blocked | done | the 1.0.0/2.0.0 release files are `implementationStatus: retired` | – |
| 3981 | Street network from a CSV edge list | partly | Street network builds a network from a line layer (8e24c594); shape_table_as_network is non-spatial by design (experiment 241:180) | edge list with node coordinates and lengths |
| 3994 | Settle experiment 66 before port work | open | 66 Status "reframing"; src/types.ts:1019 still has 20 port types | – |
| 4003 | Ruleset widget | partly | apply_ruleset (f36c0a40, 2026-10-12); policy, access_policy and xpert retired | `gradedFacilities` still in PortType (types.ts:1019) |
| 4009 | Sample a raster at a point | done | sample_raster | – |
| 4013, 4020 | Vertical reference on the input / enumerated | superseded | slr widgets retired | – |
| 4023 | Narrow wrong-producer port types | superseded | `assignments` appears only in the retired slr_threshold_comparison contract; series and projection-extract are gone | – |
| 4028 | Keyed join as an internal primitive | superseded/partly | access and slr_site_assignment retired, so only measure_distance remains; src/area-join.ts is a keyed join for tables | no shared nearest-join |
| 4032 | Example nodes off the palette | done | xpert, facilities and alert retired | – |
| 4036 | NB06 bottom-up primitives table | partly | clip_points_to_area, buffer_point, select_rows, measure_distance, apply_ruleset | representative point / centroid widget |
| 4070 | Study area label fixed | done | as stated | – |
| 4074 | Point-and-radius study area | done | src/study-area-map.ts:180 "Set a shape by centre coordinates" (circle) | – |
| 4080 | Getting to a place | partly | typed centre coordinates; the map follows chosen units (study-area-map.ts:734); Nominatim search exists only in the pins dialog (src/input-data-ui.ts:302) | place search in the study area editor |
| 4085 | Examples are the default world | open | study-area-map.ts:126 and :189 still open at Gaborone (-24.685, 25.901) | – |
| 4114 | sample_raster has no consumer | done | used in nyc, brazil, sea-level and population examples (examples.json) | – |
| 4118 | buffer_point never used | open | 0 uses in examples.json; only in app.ts and walkthroughs | – |
| 4125 | find_health_facilities in an example | done | as stated | – |
| 4162–4167 | Reprojection steps 1–3 | partly/superseded | Step 2 superseded: reproject retired in 0.169.0 (docs/audits/reproject-retired.md). Step 1 partial: `ProjectedReference` exists (types.ts:45). | Step 3: metric widgets still take `zone` params (app.ts:2426-27) |
| 4176 | "Junction" counts vertices | open | the term is not withdrawn (withdrawn-vocabulary has only two withdrawn terms); "Reachable junctions" is still the title (app.ts); `junctions3` added in src/network-measures.ts:12 | the vocabulary decision; the 2,000 default unmeasured |
| 4221 | DHIS2 import demo | done (duplicate) | TODO:907 "Done in 0.155.0"; src/dhis2-tab.ts; ../dhis2-test | synthetic data on the test server (TODO:907) |
| 4264 | Stress-test caps | partly | widgets/caps.json. Raised: MAX_TABLE_ROWS 250,000 (data-table.ts:16), MAX_RASTER_CELLS 166.4M, MAX_POINT_RECORDS 250,000. The OSM pause reads /api/status (street-network.ts:86). | Still unmeasured: workflow 50 steps / 100 connections (core.ts:736), layers 8/6, facilities 20,000 |
| 4296 | Version drift is silent | partly | renames are now stamped with `sourceMigration` (core.ts:877-879); country no longer rewritten | All release files still `versionPersistence: not-yet-persisted`; dropped facilities still silent (tests/composition-drift.test.mjs:34-43) |
| 4331 | Label examples by scenario | open | no scenario field in widgets/examples.json | – |
| 4351 | GIS 101 teaching tier | open | draft docs/audits/widget-levels.md (2026-11-28); nothing reads it | the two observations |
| 4390 | Weighted mean centre | done | src/mean-center.ts:10 `weight` | – |
| 4396 | Convex hull | done | summarize_hull ("Convex hull", points to polygons) | – |
| 4399 | Routing between two points | done | measure_distance along the streets to the named candidate (CHANGELOG 0.217.0; 0.215.0 routes) | – |
| 4407 | WASM geometry kernel | deferred-open | docs/audits/kernel-coverage-audit.md:39 calls union, intersection and buffer "a project of its own"; @turf/buffer still in package.json | all |
| 4465 | Mark size from a count | done | Size by / proportional symbols (src/map-ui.ts:656; CHANGELOG 1245, 3349) | – |
| 4497 | Curve and map joined in time | partly | space-time replay "Play" day by day (Space-time scan 0.3.0, CHANGELOG 3744) | general time slicing on Map |
| 4530 | Spatial statistics gap | partly | spatial_autocorrelation (Moran's I global and local, 2d5fac4e); space_time_scan; detect_unusual_counts; kernel density only as a spike (kernel/src/density.rs, experiment 225) | NN index, hot spots (Getis-Ord), a kernel density widget |
| 4559 | Closed: health facility sources | done (closed) | – | "General licence gate" unclear: no licence-gate code found |
| 4597 | Licence declaration on imports | done | src/input-provenance.ts (ccc53d28, 2026-10-27): SPDX/unstated/none-applies with obligations; select_rows | – |
| 4643 | Service-coverage rate example | done | rate used in 4 examples; reproject retired | – |
| 4649 | Runbooks / guided tour | done | experiment 173 Status: playback dialog built 2026-11-13 | – |
| 4653 | SLR example with a real extract | done | the sea-level example uses AR6 projections (CHANGELOG 0.226.0) | – |
| 4659 | Per-port evidence in the registry | open | all releases still `application-only` | – |
| 4666 | Generated connection matrix | open | no test or script found | – |
| 4673 | Sea-level competency questions into experiment 44 | open | 0 sea-level mentions in docs/experiments/44-* | – |
| 4676 | Fix experiment 47's stale navigation | open | 47:7-11 still says "host lacks the tabular port" and "eight file digests" | also the 2026-10-26 archival |
| 4679, 4686 | Pack stages / glossary 38 GB | done | as stated; glossary.md:232 | – |
| 4690 | Rename parity to concordance | open | widgets/parity.json, validate-parity.mjs | – |
| 4693 | Ten-check design audit | open/unclear | no decision found | – |
| 4696 | Rename xpert, policy, access_policy, access, nearest, output | done/superseded | five retired; nearest renamed to measure_distance (a29bfae3) | – |
| 4702 | Drop "internal primitive" | open | docs/glossary.md:269 | – |
| 4703 | Link the glossary from README | open | README.md has no glossary.md link | – |
| 4704 | Term rule in AGENTS.md | open | not present | – |
| 4715–4724 | WebKit causes 1–3 | done | experiment 70 | – |
| 4731 | Should WebKit join the gate? | done (decided) | AGENTS.md: CI runs WebKit, local gate Chromium only since 2026-11-03; todo-history:478 | – |
| 4737 | Firefox never run | open | playwright.config.mjs:44 "opt-in" | – |
| 4739 | Sweep error paths that guess | unclear | evidence-storage.ts:41-43 fixed; no sweep record | – |
| 4744 | Toolchain: 4 of 39 parity | stale | 67 parity entries over 46 widgets; clip_raster still partial at 1.3.0 | – |
| 4750 | chartgpu.io | deferred-open | nothing | – |
| 4757–4758 | Dedupe polygons; point vs polygon | open | deduplicate_records takes points and table rows only (port-contracts) | both bullets |
| 4762–4763 | Citation builder extras | partly | APA 7 and Chicago author-date renderers exist (input-provenance.ts:170-177) | no style choice in the interface found; no DOI lookup; Nigeria's references unchecked |
| 4765–4773 | NYC asthma example | done | ../example-2025-nyc-ozone; examples.json; experiments 167 and 170 | – |
| 4774 | NYC remote sensing plan | partly | NYC uses find_satellite_products, search_satellite_catalog and sample_raster | phase-by-phase exit evidence (PM2.5, ozone, practitioner evaluation) not verified |
| 4782–4787 | London ozone (Bhaskaran) | done | ../example-2002-london-ozone README:22-26 reproduces 0.991, 1.007 and 1.003; Regression 0.11.0 | – |
| 4794–4798 | What the columns mean | partly | experiment 172: Columns dialog, matching and findings built; Stata labels (src/stata.ts:17); Salmonella README:84-92 | value codings; CSVW sidecar export (172 Status) |
| 4804 | Manual playback | done | experiment 173 | – |
| 4805 | Manuals for SL, Oswego, Nigeria, Salmonella | open | none of those four sibling checkouts has a manual.json; six other examples do | four manuals and their from-scratch tests |
| 4806 | "Node library" heading | done | index.html:27-28 "Widget library", "Find a widget…" | – |
| 4812 | Lab check of NYC and Salmonella | done | lab check 33 | – |
| 4814 | London models | done | as at 4782 | – |
| 4815 | Conditional logistic, interactions | open | glm.rs has a conditional Poisson only | both |

### Wording that no longer matches the code
- 3057-3061 says "To settle after the release… Nothing is renamed before then", but the item's own header and CHANGELOG 0.226.0 say it is done.
- 3166: "CARTO's terms are still to read". They were read 2026-12-04 (TODO:193).
- 3184 and 3219-3220 name "Sample satellite files at points". That widget is retired and migrates to sample_raster with source `satellite-files` (core.ts:2122-2126). Readings are already cached (satellite-reading-store.ts).
- 3209: "Not yet tried" for h5wasm WORKERFS. It now reads local NetCDF in parts (netcdf-worker.ts, experiment 198).
- 3224: the widget audit is described as live, but it was last updated 2026-10-19.
- 3603-3610 says `attribute-schema.ts` covers points only and "table… nothing". Tables now carry declared column metadata.
- 3700-3702: the rate ratio strike-through is fine, but "designFor's walk is not called" is still true, so that part stays.
- 3880-3977 describe live sea-level widgets, the pack and check-pack. All are retired or archived.
- 4074 "No point-and-radius option" and 4114 "sample_raster has no consumer" are both now false.
- 4143-4172: the reprojection plan predates the retirement of reproject (0.169.0).
- 4277-4285: the cap values in the table are stale (table rows are 250,000 now, not 2,000; raster cells 166.4M; geometry byte budgets are gone).
- 4445 onward ("Not urgent… before building the graduated mark"): proportional symbols are built.
- 4536 "That is the whole of its spatial statistics" is false. Moran's I, the space-time scan and unusual counts exist.
- 4643 says `rate` and `reproject` are in no example. Rate is in 4; reproject is retired.
- 4744 "Four of 39 widgets have parity" should be 46 widgets, 67 entries.
- 4762 "author-year style" is open, yet APA and Chicago author-date renderers exist. Only the choice in the interface is unconfirmed.
- 4795 "the reader skips them today" (Stata labels): the reader now keeps the labels (stata.ts:17).
- 4806 "Not renamed yet": it was renamed to "Widget library".

## Lines 4817–5622: Known and recorded, not yet scheduled

| Line | Item | Verdict | Evidence | What is left |
|---|---|---|---|---|
| 4819 | Several CSVs from a folder or folder tree | open | No `webkitdirectory` or `webkitRelativePath` in src or tests. The only multi-file path is PSMSL: `src/psmsl-records.ts:111` still says "Choose one file" | All of it. The four shape questions still need the practitioner's answer |
| 4839 | GeoPackage boundaries | partly (TODO already says so) | `src/geopackage-polygons.ts` (reads through `wkb.ts`), polygon_input 0.9.0. `abortMessage` has no app caller (`src/street-network.ts:467`) | GeoPackage line layers; layers declared `GEOMETRY` |
| 4847 | Routes and flows drawn on a map | done | `src/line-draw.ts` (2026-11-24), line_input 0.3.0–0.5.0 (arrowheads, pan/draw modes) | — |
| 4869 | Checks 26 and 40 can't run in the browser kernel | open (a standing limitation) | validation-lab `content/checks/check_40_relate_spelling.py:44-45` raises "run this check in CPython" | Still CPython-only |
| 4873–4899 | Computations audit: code against source papers' equations | open | No audit file in docs/audits/. `src/equations.ts:40` says "No such audit exists"; listed "not in a batch" in `docs/audits/planned-epidemiology-enhancements-2026-12-01.md:51` | All of it |
| 4900–4915 | Worked-example audit as a generated document | done | `docs/audits/worked-example-audit.md` (updated 2026-12-11), `scripts/audit-worked-examples.mjs` | — |
| 4917 | R1: nodes declaring no source | done | Audit line 296; `tests/examples-name-their-sources.test.mjs` | — |
| 4923 | R2: widgets no workflow reaches | open | Audit line 298 now lists 10 different widgets | D11 per widget. The TODO's list of 7 is stale |
| 4927 | R3: monolith vs decomposition evidence | open | Audit line 300 | Admission-criteria decision |
| 4931 | R4: one example as sole evidence | partly | Audit line 302: the sole evidence is now `snow-geoprivacy` (3 widgets), not south-london (11) | A second workflow for those 3, or accept the fragility |
| 4933 | R5: from-scratch rebuild for one workflow only | open | Audit line 304: still only `south-london/ground` | The other 5 South London workflows and the 11 shipped examples |
| 4937 | R6: declared source never checked as reachable | open | Audit line 306 | A source-resolution check |
| 4940 | R7: 4 widgets tied to one example | superseded | All 4 retired in `widgets/classification.json` (facilities, facility_audit, comparison_map, slr_site_assignment). R7 no longer appears in the audit | — |
| 4944–4962 | "Half baked": the four conditions | partly | Audit lines 174–202: every shipped example meets 2/4, south-london 3/4 | Published inputs and rebuilds for shipped examples (one structural decision) |
| 4964–4980 | Fold Old Naledi, sea level, heat, raster, coverage | done | CHANGELOG:3532 (Old Naledi and heat retired), CHANGELOG:4044 (0.59.0, coverage removed). Sea level rebuilt as a pinned example (CHANGELOG:11). Shipped examples are now only snow-* and hagelloch-* (audit table) | — |
| 4982 | Track widgets used across examples | done | Audit section "Used across examples", line 63 | — |
| 4995 | case_series table control | done (marked closed) | TODO says audit 2026-12-01; case_series runs to 0.12.0 | — |
| 5004 | Release can't express a port whose type depends on a parameter | partly | `widgets/port-contracts.json` (generated) gives case_series `source=table`/`source=points` contracts. But `widgets/releases/case_series/0.12.0.json` still declares points only, and `widgets/undeclared-ports.json` still lists `case_series.cases` | The release schema itself |
| 5012 | Excluding a record by judgement (retired coverage_check) | open | No point-record exclusion with a reason in src. The closest thing is literature exclusion with reasons in `src/appraise-works.ts:159` | The practitioner's call: own widget, apply_ruleset, or nowhere |
| 5033 | deduplicate_points thresholds from measurement | partly | Widget exists as deduplicate_records 0.1.0–0.8.0; experiment 164 is "tried" | The North Kivu OSM/Overture/HDX threshold measurement: nothing found |
| 5051 | Street network travel mode and time as a bound | partly | Experiment 126 status: "half built", the mode can be downloaded, bound semantics not built | Reporting a travel time as a bound; provenance for speeds |
| 5064 | Narrative framing stage before the first widget | open | Experiment 119 status: "nothing built yet". study_design (0.1.0–0.8.2) is related but declares no frame or hypothesis | All of it |
| 5093 | Map Gaborone ABM notebooks to smaller examples | open | No mapping document under docs/research (only `cholera-notebooks-to-primitives.md`). Experiment 199's spike ran on Hagelloch instead | The operation-by-operation mapping |
| 5103 | Correct the geoBoundaries licence claim | done | `docs/glossary.md:223` and experiment 47 line 264 both say "per boundary, not per source" | Practitioner review of the 2026-12-07 wording |
| 5114 | Two buffers and their step counts | superseded | buffer_area retired in 0.37.0 (d8b940b2, 2026-11-06). Geometry buffer now draws points on the WGS84 geodesic, and lines/areas with Turf at 32 steps (`src/buffer-point.ts:39,80-97`) | earth-8 (Turf's sphere for lines and areas) is still open |
| 5126 | Multi-member study areas | partly | Adjacent multi-unit study areas allowed since 2026-10-24 (`src/study-area.ts:182`). Experiment 120 still "asked" | Named members declared as `fw:member` of one study area: not found |
| 5135 | Study area as a declared resource, not an edge | declined | Experiment 120: "The widget stays, and the friction on it stays". Memory note: "never re-propose" | — |
| 5143 | Measurement scale on a field binding | partly | Experiment 211 tried. Chart reads it (`src/chart-proposals.ts:7,73`); Point data uses the dictionary | Map colour scheme does not read it. Binding `kind` unchanged |
| 5157 | Cluster detection widget | done | space_time_scan 0.1.0 (2026-11-10) to 0.8.1; spatial_autocorrelation 0.1.0–0.4.0 | — |
| 5167–5195 | Decision class as its own widget (three questions) | open | No experiment beyond a mention at 106:196. policy and access_policy retired. The rulesets it cites (`outreach-criteria`, `access-review`) were removed as built-ins in 0.59.0 | All three questions. The evidence it cites is stale |
| 5197 | Audit examples' derivation and source | partly | R1 is closed. Provenance files still use different schemas: john-snow, snow-gboh and hagelloch-1861 share no key | A shared provenance shape plus a validator (licence, publisher, synthetic declared) |
| 5231 | table → points widget | done as widget evolution | Point data 0.4.0, experiment 178 "tried", lab check 34 against geopandas | Metres/UTM from a table (degrees only). The `case_series` cast is still at `src/case-series.ts:126` |
| 5273–5298 | Finish aligning the vocabulary to standards | partly | `ontology/vocabulary-basis.json`: aligned = 76 (was 3), `departedCeiling` 2 | CiTO, ADMS and VoID candidates still `evidence: recall`. The likely-conduct terms are unsearched. No script reads `departedCeiling`, so the ratchet is not enforced |
| 5300 | MeanCenter is not a centroid (limit recorded) | done | `ontology/fieldwork.ttl:627` comment; vocabulary-basis `disjointnessNeedsACounterpart` | — |
| 5307 | On-surface guide: A, B or C | open | No tour or guide code. Related surfaces exist (Play back, Show me how, walkthroughs) | Practitioner's choice of A, B or C |
| 5346 | Field guide (OODA) | open | No "Field guide" anywhere in src or index.html | All of it |
| 5412 | Model Builder 1: ask which port when several fit | done | `chooseInput` dialog, `src/app.ts:1447` (20760bfd, 2026-11-27) | — |
| 5418 | Model Builder 2: validate without running | open | `executionPlanOf` runs only on Run (`src/app.ts:4404`). It is re-checked on each change only after a failed run (`app.ts:1355`) | A check before Run |
| 5423 | Model Builder 3: show on the node that it can't run | open | Canvas node statuses are only running, failed and done (`src/canvas.tsx:59,98`) | All of it |
| 5425 | Model Builder 4: metric frame once per workflow | partly (as the TODO says) | Zone suggestion built (experiment 100). Each widget still has its own zone (`src/metric-crs.ts:5`) | The Environment shape |
| 5433 | Building-footprint widget | partly | Polygon layer acquires OSM "Buildings" (`src/polygon-input-ui.ts:39`, cf3868b4, 2026-10-28) and imports files. `docs/audits/overture-maps-themes.md:73`: Overture buildings "Not built" | Overture footprints and heights |
| 5444 | OpenFreeMap tiles and themes | done | `src/basemaps.ts:96-98` (Liberty, Positron, Bright); maplibre-gl in package.json | Self-hosting not built (optional) |
| 5457 | Nothing converts a table into points | partly; duplicates 5231 | Conversion exists (see 5231). `SpatialRelation` still has 4 values including `MissingLocation` (`src/types.ts:1022`), and the case_series cast remains | Three-valued relation; case_series reading the table |
| 5472 | Workflow can't require an old widget version | open | No authored-against version field in src | Practitioner's call whether it's worth a field |
| 5496 | Release change vocabulary undefined | open, worse | 882 release files now use 15 kinds (minor 315, fixed 191, changed 169, added 161, patch 142 …). No release schema | A definition and enforcement |
| 5506 | Nine example-specific widgets | done | 8 of the 9 retired (classification.json); `samples` renamed to point_grid (`point_grid/0.3.0.json:58`) | — |
| 5522 | Zone guard ±6° | declined (closed) | TODO 5529: practitioner, 2026-12-07, "keep current zone guard" | — |
| 5532 | Metres and angles through a constant | partly superseded | gis-kernel-6 moved to one Earth, WGS84 geodesic (2026-12-02); `docs/audits/earth-measure-standards.md` earth-1…7 fixed | earth-8 (Turf sphere buffers); earth-9 (`audit:metres` broken because it imports the retired old-naledi) |
| 5549 | Numeric Inspector fields revert visually | unclear | Recorded in experiment 92 (retired 2026-11-07). No fix commit or test found | Needs a manual check or a test |
| 5554 | Desktop build | open | No src-tauri or tauri dependency | No plan |
| 5564 | Widget audit covers 39 of 51 | open | `docs/audits/widget_audit.md:7,138`, last updated 2026-10-19. 62 live widgets now | Re-run D1 or the counts |
| 5572 | Validation Lab execution gate | done | validation-lab `.github/workflows/pages.yml` runs `run_notebooks.py` and, blocking, `check:notebooks-browser` (`node/check_09_notebooks_browser.mjs`) | — (26 and 40 aside, see 4869) |
| 5583 | Source declares its output CRS | superseded | Split done (experiment 111, validated), then reproject retired into Table output in 0.169.0 (`docs/audits/reproject-retired.md`). `SpatialReference` is still geographic-only (`src/types.ts:37`) | Source knob not built; projection is internal now |
| 5613 | Input widget has no form to declare its source | open (no form found) | No publisher, licence or source form on input widgets | A source form |
| 5614 | Machined map notes are one sentence | open | Nothing new found | — |
| 5615 | Interactive map names no places | open | `src/catchment-map.ts:1044`: "No labels, because labels need glyphs from a server" | — |
| 5616 | Import tiles: confirm in WebKit with a real archive, then offline | unclear | `tests/tile-import.browser.mjs` uses a small stub archive (CI WebKit). No record of the real-archive or offline check | A manual check |
| 5620 | Wide file slow to set up | done | "Untick all" in the columns dialog (`src/data-table-ui.ts:131`, b3576b40, 2026-11-04) | Previewing only the first rows was not checked |
| 5621 | Picking many values in Select rows | done | Experiment 171 "tried"; lab check 32 | — |
| 5622 | Worked example charts left raw | partly | `tests/worked-example-charts-are-finished.test.mjs` exists; axis titles carry the unit and can be set (`src/chart-vega.ts:187,224`) | Axis titles from column metadata not confirmed. Nigeria and Oswego captions are the practitioner's to write |

No item in this range is duplicated in docs/todo-history.md. Three topics are mentioned there in passing only.

**Stale wording**
- 4869–4871 and 5575: the lab's browser kernel is now gated in CI, so "the browser kernel is still unchecked" is false. Only checks 26 and 40 are excluded.
- 4923 R2: its list of 7 is old. The audit now lists 10, and deduplicate_points is now deduplicate_records.
- 4931 R4: "south-london is the sole evidence for 11 widgets" is old. It is now snow-geoprivacy, for 3.
- 4940 R7: all its widgets are retired, and R7 is no longer in the audit.
- 4953–4955 and 4969–4980: the examples named (hagelloch, raster, sea-level, old-naledi, heat, coverage) are no longer shipped as worked examples.
- 5033: the TODO calls the widget `deduplicate_points`; it is `deduplicate_records`.
- 5114–5124: buffer_area is retired, and Geometry buffer uses 32 steps for areas.
- 5155: "Chart … do not read the scale yet" is false for Chart (`chart-proposals.ts`) and for Point data.
- 5183–5189: `outreach-criteria` and `access-review` were removed as built-ins (0.59.0). "The four rule widgets are already collapsing" refers to retired widgets.
- 5216 and 5208–5209: the heat and raster examples, manila-sea-level and old-naledi provenance are gone.
- 5231–5242 and 5457–5470: "cannot make it spatial" and "no latField" are false. Point data 0.4.0 converts a table (degrees).
- 5276: "3 of 263 terms aligned" is now 76.
- 5496–5503: "ten values, 147 files" is now 15 values across 882 files.
- 5506–5515: "seven remain" is wrong; all are retired or renamed.
- 5545–5547: "Nothing is corrected" is wrong since gis-kernel-6 (2026-12-02).
- 5564: "39 of 51". There are 62 live widgets now.
- 5583–5609: reproject is retired, so the split it describes is moot.

