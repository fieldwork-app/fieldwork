# Worked Examples Enhancement Audit

_Created 2026-12-28 · Updated 2026-12-28_

**Date:** 2026-12-27  
**Scope:** All 23 curated worked examples pinned in `widgets/examples.json` (on `batch-0.237`, `cc2a4b04`) and their local `fieldwork-project.json.gz` bundles.  
**Companion audit:** `docs/audits/working_towards_audit.md` (tracks `"Writing towards"` targets across all 23 examples).

## Summary

| Dimension | Present | Missing | Notes |
| --- | --- | --- | --- |
| `"Writing towards"` targets (`project.targets`) | 7 / 23 | 16 / 23 | 5 of 9 target formats (`sitrep-who`, `surveillance-ecdc`, `surveillance-summary`, `full-report`, `bibliometric-review`) still have 0 examples |
| Authored notes (`project.notes`) | 12 / 23 | 11 / 23 | 11 examples carry zero authored notes |
| Story Map (`project.story`) | 6 / 23 | 17 / 23 | All 6 Story Maps also carry `project.publication` write-up keys (`5–6` keys each) |
| Worked-example manual (`manual.json`) | 10 / 23 | 13 / 23 | Optional guided walkthrough beside the project |
| Functional `notYet` gaps now unblocked | 5 | — | Shipped widgets (`line_input`, `polygon_input`, `apply_ruleset` datetime/hours, PRISMA 2020 `flow`, `sequence_input`/`genetic_distance`) now cover gaps still advertised as *"not yet"* |

---

## Full 23-Example Inventory

| Example ID | Workflows | Targets | Notes | Story Map (marks / explore) | Publication keys | Manual | Tier | Primary enhancement opportunity |
| --- | ---: | --- | ---: | --- | ---: | --- | --- | --- |
| `south-london-1854` | 9 | — | 13 | 0 / 0 | 0 | No | Tier 1 | Wire `thames-tidal-limit.geojson` (`line_input`) and `map2-water-supply-zones.geojson` (`polygon_input`); add `publication` + `story-map` targets and Story Map |
| `oswego-1940` | 6 | — | 0 | 0 / 0 | 0 | No | Tier 1 | Add epidemic curve and incubation-period workflow using `apply_ruleset` `datetime` + `hours`; add notes and `surveillance-summary` target |
| `open-access-epi-journals-2026` | 1 | — | 0 | 0 / 0 | 0 | No | Tier 1 | Complete bibliometric screening pass (marked as requiring human validation) + PRISMA 2020 flow + `bibliometric-review` target |
| `syndromic-surveillance-2026` | 6 | — | 0 | 0 / 0 | 0 | No | Tier 1 | Add workflow comparing EARS C1 and C3 (currently README-only); add notes and `surveillance-summary` target |
| `los-angeles-endometrial-1976` | 2 | — | 0 | 0 / 0 | 0 | Yes | Tier 1 | Add oestrogen dose and duration regression workflow; add notes and `publication` target |
| `mers-korea-2015` | 12 | — | 0 | 0 / 0 | 0 | No | Tier 2 | Largest outbreak example with 0 notes; add authored notes, `sitrep-who` + `publication` targets, and Story Map |
| `brazil-dengue-rj-2024` | 7 | — | 18 | 0 / 0 | 0 | Yes | Tier 2 | Already has 18 authored notes; add `surveillance-ecdc` + `publication` targets and Story Map |
| `nigeria-immunization-2024` | 5 | — | 14 | 0 / 0 | 0 | No | Tier 2 | Already has 14 notes; add `full-report` + `story-map` targets, Story Map, and optional persistence/facilities workflows |
| `salmonella-germany-2021` | 8 | — | 5 | 0 / 0 | 0 | No | Tier 2 | Add `surveillance-ecdc` + `publication` targets, expanded notes, and Story Map |
| `africa-hiv-drug-resistance-2025` | 6 | `story-map` | 14 | 11 / 3 | 5 | Yes | Tier 2 | Phase A complete; ready for Phase B direct FASTA alignment / mutation calling (`sequence_input`, `containsToken`, `genetic_distance`) |
| `sierra-leone-measles` | 5 | — | 0 | 0 / 0 | 0 | Yes | Tier 3 | Add notes and `sitrep-who` / `surveillance-summary` target (WHO case classification still awaits FETP dictionary) |
| `nyc-asthma-ozone-2016-2025` | 6 | — | 1 | 0 / 0 | 0 | Yes | Tier 3 | Expand authored notes beyond 1 note; add `surveillance-summary` / `publication` target |
| `london-ozone-2002-2006` | 3 | — | 0 | 0 / 0 | 0 | Yes | Tier 3 | Add authored notes and `publication` target |
| `population-models-census` | 2 | — | 6 | 0 / 0 | 0 | No | Tier 3 | Add `full-report` target and `publication` summary text |
| `sri-lanka-leptospirosis-2016` | 1 | — | 0 | 0 / 0 | 0 | Yes | Tier 3 | Add authored notes and `surveillance-summary` target (specimen-to-patient rollup remains open) |
| `brazil-chikungunya-2016` | 1 | — | 0 | 0 / 0 | 0 | Yes | Tier 3 | Add authored notes and `surveillance-summary` target |
| `workflows-rulesets` | 7 | — | 0 | 0 / 0 | 0 | Yes | Tier 3 | Add brief authored notes and `full-report` target |
| `sea-level-rise-philippines` | 9 | `publication`, `story-map` | 48 | 7 / 9 | 6 | Yes | Tier 4 | Complete reference example |
| `drc-street-networks` | 9 | `story-map` | 12 | 7 / 5 | 6 | No | Tier 4 | Complete reference example (`manual.json` optional) |
| `west-africa-ebola-genomics-2014` | 6 | `story-map` | 16 | 10 / 6 | 5 | Yes | Tier 4 | Complete reference example |
| `western-cape-dr-tb-2018` | 6 | `story-map` | 12 | 10 / 2 | 5 | Yes | Tier 4 | Complete reference example |
| `drc-ebola-2026` | 5 | `sitrep-ocha`, `story-map` | 13 | 8 / 3 | 5 | No | Tier 4 | Complete after 2026-12-27 build (`manual.json` optional; automated bibliometric screen awaits human validation) |
| `charts-from-the-worked-examples` | 53 | `gallery` | 0 | 0 / 0 | 0 | No | Tier 4 | Gallery showcase (`2` remaining chart forms noted in README) |

---

## Detailed Enhancement Priorities

### Tier 1 — High-Impact Functional Gaps (Unblocked by Shipped Features)

1. **`south-london-1854`**
   - **Current `notYet`:** Advertises `geo/map2-water-supply-zones.geojson` and `geo/thames-tidal-limit.geojson` (a `LineString`) as unread.
   - **Enhancement:** Wire `thames-tidal-limit.geojson` through `line_input` and `map2-water-supply-zones.geojson` through `polygon_input`, clear the stale `notYet` text, set `targets: ['publication', 'story-map']`, and assemble a Story Map from its 9 workflows and 13 existing notes.
2. **`oswego-1940`**
   - **Current `notYet`:** Advertises *"No epidemic curve or incubation period: onset times are text here."*
   - **Enhancement:** Use `apply_ruleset`'s `datetime` (`on: '1940-04-18'`, `clock`) and `compute` (`minus`, `per: 'hours'`) to add an epidemic curve and incubation-period distribution workflow, add authored notes, and set `targets: ['surveillance-summary']`.
3. **`open-access-epi-journals-2026`**
   - **Current `notYet`:** Only 6 works screened; rest unscreened.
   - **Enhancement:** Follow the `drc-ebola-2026` pattern — add a transparent bibliometric screening pass (explicitly marked as requiring human validation), wire `appraised_works_table` (`mart: 'flow'`) to `chart_output` (`figure: 'flow'`) for a PRISMA 2020 flow diagram, and set `targets: ['bibliometric-review']` (first example to exercise `bibliometric-review`).
4. **`syndromic-surveillance-2026`**
   - **Current `notYet`:** EARS C1 and C3 comparison is only in `README.md`, not in a workflow.
   - **Enhancement:** Add a comparison workflow contrasting EARS C1 and C3 alert counts, add authored notes, and set `targets: ['surveillance-summary']`.
5. **`los-angeles-endometrial-1976`**
   - **Current `notYet`:** Dose and duration of oestrogen use not yet modelled.
   - **Enhancement:** Add a conditional logistic regression workflow for oestrogen dose and duration strata, add authored notes, and set `targets: ['publication']`.

### Tier 2 — Flagship Examples Missing Targets, Story Maps, or Notes

- **`mers-korea-2015`:** 12 workflows (transmission chains, 7-1-7 timeliness, epidemic curves) but **0 authored notes** and no target. Adding `targets: ['sitrep-who', 'publication']`, authored notes, and a Story Map will also make it the first `sitrep-who` example.
- **`brazil-dengue-rj-2024`:** Already has **18** authored notes and `manual.json`; needs `targets: ['surveillance-ecdc', 'publication']` and a Story Map (`project.story` + `project.publication`).
- **`nigeria-immunization-2024`:** Already has **14** authored notes; needs `targets: ['full-report', 'story-map']` and a Story Map (with optional follow-up workflows for multi-year persistence and facility access).
- **`salmonella-germany-2021`:** 8 workflows and 5 notes; add `targets: ['surveillance-ecdc', 'publication']` and complete the narrative notes.
- **`africa-hiv-drug-resistance-2025`:** Already well-furnished for Phase A; optional Phase B upgrade to add direct FASTA alignment and mutation calling (`sequence_input`, `containsToken`, `genetic_distance`) matching `western-cape-dr-tb-2018`.

### Tier 3 — Smaller / Zero-Note Examples (Quick Wins)

- Add `"Writing towards"` targets (from `docs/audits/working_towards_audit.md`) and concise authored notes to `sierra-leone-measles`, `nyc-asthma-ozone-2016-2025`, `london-ozone-2002-2006`, `population-models-census`, `sri-lanka-leptospirosis-2016`, `brazil-chikungunya-2016`, and `workflows-rulesets`.

### Tier 4 — Already Complete / Well-Furnished

- `sea-level-rise-philippines`, `drc-street-networks`, `west-africa-ebola-genomics-2014`, `western-cape-dr-tb-2018`, `drc-ebola-2026`, and `charts-from-the-worked-examples` require no structural work (optional `manual.json` on `drc-ebola-2026` and `drc-street-networks`).

---

## Validation, 2026-12-28

Checked against each example's pinned `fieldwork-project.json.gz` (read from its repository at `HEAD`), `widgets/examples.json`, `widgets/report-formats.json`, `src/publication.ts`, `widgets/registry.json` and `widgets/classification.json`.

### What holds

- Workflow counts, target counts (7/23), examples with authored notes (12/23) and their note counts, Story Maps (6/23) with their marks (sea level 7, DRC Ebola 8, DRC street networks 7, West Africa Ebola 10, HIV 11, Western Cape 10) and explore counts (9, 3, 5, 6, 3, 2), and the publication keys all match the bundles.
- The manual column is right on every row.
- Each `notYet` quoted matches `widgets/examples.json`.
- The widgets named as shipped exist and are standard: `line_input`, `polygon_input`, `sequence_input`, `genetic_distance`, `appraised_works_table` with `mart: 'flow'`, `chart_output` with `figure: 'flow'`, Apply ruleset's `datetime` conclusion, and `compute` with `per: 'hours'`.
- Syndromic surveillance's workflows run EARS C2, CUSUM and EWMA only; C1 and C3 are in its README alone, as the audit says.
- The Los Angeles data carry `cest` (conjugated oestrogen dose), `dur` and `duration` beside the matched sets, and Regression already fits conditional logistic regression on them. The dose and duration workflow needs no new widget.

### What does not hold

1. **The summary's manual count.** `manual.json` is present in **12/23** and missing in **11/23**, as the table's own rows show. The summary says 10/23 and 13/23.
2. **Two target kinds do not exist.** The nine product kinds are `publication`, `gallery` and `story-map`, plus the six report formats: `sitrep-who`, `sitrep-ocha`, `surveillance-ecdc`, `surveillance-mmwr`, `mmwr-report` and `bibliometric-review`. The audit's `surveillance-summary` and `full-report` are labels, not ids. They belong to `surveillance-mmwr` ("Surveillance summary") and `mmwr-report` ("Full report, with a three-question summary"). Set as written, they would not be product kinds.
3. **The targets disagree with the companion audit.** `working_towards_audit.md` is already scheduled as TODO 0.239 item 1, and its defaults govern:

   | Example | This audit | Writing towards audit |
   | --- | --- | --- |
   | Oswego | `surveillance-summary` | `mmwr-report` |
   | Syndromic surveillance | `surveillance-summary` | `surveillance-mmwr`, `gallery` |
   | MERS Korea | `sitrep-who`, `publication` | `sitrep-who`, `gallery` |
   | Nigeria immunization | `full-report`, `story-map` | `sitrep-ocha`, `story-map` |
   | Salmonella Germany | `surveillance-ecdc`, `publication` | `mmwr-report`, `publication` |
   | `example-workflows-rulesets` | Tier 3: add a target | none, on purpose |

4. **Oswego's Tier 1 item is already built.** The pinned bundle (`55d074c`) has *When did they fall ill?* (onset by `datetime`, Cases by period by hour, an epidemic-curve chart) and *How long from the meal to illness?* (`incubation_hours` by `minus`, `per: 'hours'`, the median among the ill). What is wrong is the `notYet` in `widgets/examples.json`, "No epidemic curve or incubation period", which no longer describes the example. That line is a defect in Fieldwork's repository, not work on the example.
5. **South London's `notYet` is half stale.** Both files are still unread by any workflow: the Thames is read as polygons, and the tidal limit as a point among the intakes. But "no widget takes a line as a layer" is no longer true now that `line_input` is standard. The enhancement stands.

### Constraints the enhancements carry

- **Built through the interface.** Every worked-example workflow is built by driving the live interface (AGENTS.md, 2026-12-16): each one is re-exported and re-pinned in `widgets/examples.json` and lands on a green gate.
- **Notes are drafts for review.** Authored notes an agent writes are drafts until a person reviews them. No note or product text is published as a finding before that.
- **Screening is marked for validation.** Automated bibliometric screening uses declared, transparent rules, as Apply ruleset runs them, and every decision is marked for human validation, as in DRC Ebola.
- **The Los Angeles regression gets a lab check.** The dose and duration model is a new use of an estimator, so it is checked against an independent Python implementation in the Validation Lab before it is called a result.
- **The HIV Phase B is tracked with its paper.** It is Gemini's work for that paper and is not scheduled from here.
- **Two examples are waiting:**
  - Sierra Leone's classification waits on the FETP data dictionary;
  - MERS is mid-way through TODO item 8, so its notes follow that item's state.
