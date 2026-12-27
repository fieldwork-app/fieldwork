# Writing Towards Targets Audit and Recommended Defaults

_Created 2026-12-27 · Updated 2026-12-27_

**Scope:** Audit of `"Writing towards"` (`project.targets`) assignments across all 23 curated worked examples in `widgets/examples.json` and their local `fieldwork-project.json.gz` bundles, plus recommended default targets so every declared output format in `widgets/report-formats.json` is exercised and planned cleanly.

---

## 1. Executive Summary

- **Total curated worked examples audited:** **23** (100% match between `widgets/examples.json` and local `example-*/fieldwork-project.json.gz` bundles).
- **Examples with `project.targets` set:** **6 of 23 (26.1%)**.
- **Examples with no `project.targets` (`[]` or omitted):** **17 of 23 (73.9%)**.
- **Target-format blind spot:** Of the **9** targets offered in the Project UI (`src/outline.ts` + `widgets/report-formats.json`), **6 targets currently have zero worked examples**:
  - `sitrep-who` (*Situation report, WHO style*) — **0**
  - `sitrep-ocha` (*Situation report, OCHA style*) — **0**
  - `surveillance-ecdc` (*Surveillance report, ECDC style*) — **0**
  - `surveillance-mmwr` (*Surveillance summary*) — **0**
  - `mmwr-report` (*Full report, with a three-question summary*) — **0**
  - `bibliometric-review` (*Bibliometric review*) — **0**
- **Secondary drift found:**
  - **6 untargeted examples already carry substantive authored `project.notes`** (`1` to `18` notes across IMRaD sections), meaning their Notes outline is currently invisible until a target is selected.
  - **4 examples carry `project.gallery` marks without `'gallery'` in `project.targets`** (`example-2015-mers-korea`, `example-2026-syndromic-surveillance`, `example-2026-drc-street-networks`, `example-2026-sea-level-rise-philippines`), so gallery markings are hidden by `writingTowardsGallery()` in `src/app.ts`.

---

## 2. Target Format Coverage (Current vs. Recommended)

| Target ID | UI Label | Outline Slots | Current Examples | Recommended Examples |
|---|---|---:|---:|---:|
| `publication` | Publication | 15 | 1 | 7 |
| `sitrep-who` | Situation report, WHO style | 13 | 0 | 2 |
| `sitrep-ocha` | Situation report, OCHA style | 13 | 0 | 3 |
| `surveillance-ecdc` | Surveillance report, ECDC style | 11 | 0 | 3 |
| `surveillance-mmwr` | Surveillance summary | 11 | 0 | 1 |
| `mmwr-report` | Full report, with a three-question summary | 14 | 0 | 2 |
| `bibliometric-review` | Bibliometric review | 17 | 0 | 1 |
| `gallery` | Gallery | 0 (marks) | 1 | 3 (5 with drift sync) |
| `story-map` | Story map | 7 | 5 | 7 |
| *(none)* | `[]` (intentional utility / synthetic) | — | 17 | 1 |

Adopting these defaults raises target-format coverage from **3 of 9 (33%)** to **9 of 9 (100%)**.

---

## 3. Current Inventory of Already-Targeted Examples (6 of 23)

| Worked Example | Current `targets` | Workflows | Notes | Story Marks | Gallery Marks | Follow-Up Action |
|---|---|---:|---:|---:|---:|---|
| `example-2014-west-africa-ebola-genomics` | `['story-map']` | 6 | 16 (D/M/R) | 10 | 0 | Keep as-is |
| `example-2018-western-cape-dr-tb` | `['story-map']` | 6 | 12 (D/M/R) | 10 | 0 | Keep as-is (optional: add `publication`) |
| `example-2025-africa-hiv-drug-resistance` | `['story-map']` | 6 | 14 (D/M/R) | 11 | 0 | Keep as-is (optional: add `publication`) |
| `example-2026-drc-street-networks` | `['story-map']` | 9 | 12 (I/M/R/D) | 7 | 1 | Sync drift: add `'gallery'` or remove the 1 unused gallery mark |
| `example-2026-sea-level-rise-philippines` | `['publication', 'story-map']` | 9 | 48 (I/M/R/D) | 7 | 10 | Sync drift: add `'gallery'` so the 10 gallery marks are active |
| `example-charts` | `['gallery']` | 53 | 0 | 0 | 0 | Keep as-is (verify gallery marks if intended for showcase) |

---

## 4. Untargeted Examples and Recommended Defaults (17 of 23)

| Worked Example | Current State (Workflows / Notes / Marks) | Recommended Default `targets` | Rationale |
|---|---|---|---|
| `example-1855-cholera-south-london` | 9 wfs · 13 notes (I/M/D) · `cohort`, `ecological` | `['publication', 'story-map']` | Classic monograph investigation with 13 authored notes, georeferenced Map 2, and multi-workflow spatial narrative. |
| `example-1940-oswego-church-supper` | 6 wfs · 0 notes · `case_series`, `two_by_two` | `['mmwr-report']` | Archetypal acute foodborne outbreak investigation; natural fit for a full report with a three-question summary. |
| `example-1976-los-angeles-endometrial` | 2 wfs · 0 notes · `case-control`, `regression`, `two_by_two` | `['publication']` | Classic matched case-control study (Breslow & Day); academic IMRaD format fits best. |
| `example-2002-london-ozone` | 3 wfs · 0 notes · `regression` | `['publication']` | Time-series environmental regression tutorial paper (Bhaskaran et al.); peer-reviewed publication structure. |
| `example-2015-mers-korea` | 12 wfs · 0 notes · 1 gallery mark · `case_series`, `transmission_chains`, `time_to_event` | `['sitrep-who', 'gallery']` | High-consequence hospital-amplified outbreak with epicurve, transmission chains, CFR, and time-to-event; activates existing gallery mark. |
| `example-2016-brazil-chikungunya` | 1 wf · 0 notes · `case_series`, `query_tables` | `['surveillance-ecdc']` | Routine arbovirus case-series surveillance dataset. |
| `example-2016-sri-lanka-leptospirosis` | 1 wf · 0 notes · `query_tables` | `['surveillance-ecdc']` | Weekly district-level notifiable disease surveillance table. |
| `example-2019-sierra-leone-measles` | 5 wfs · 0 notes · `case_series`, `find_health_facilities`, `rate` | `['sitrep-who', 'sitrep-ocha']` | Multi-year measles outbreak over OCHA COD-AB districts and GRID3 health facilities; exercises both WHO and OCHA sitrep outlines. |
| `example-2021-salmonella-germany` | 8 wfs · 5 notes (R/D) · `case-control`, `regression`, `two_by_two` | `['mmwr-report', 'publication']` | Multi-state acute foodborne case-control investigation (Łuczyńska et al.); already has Results/Discussion notes. |
| `example-2024-brazil-dengue` | 7 wfs · 18 notes (I/M/D) · `case_series`, `rate`, `regression`, `spatial_autocorrelation` | `['surveillance-ecdc', 'publication']` | Largest epidemic surveillance record in Rio de Janeiro state plus climate lag modeling and 18 authored notes. |
| `example-2024-nigeria-immunization` | 5 wfs · 14 notes (I/M/R/D) · `apply_ruleset`, `map_output` | `['sitrep-ocha', 'story-map']` | Operational prioritization of 774 LGAs for zero-dose children and DTP coverage; already has 14 notes across all four sections. |
| `example-2025-nyc-ozone` | 6 wfs · 1 note (I) · `regression`, `sample_raster`, satellite NO₂ | `['publication']` | Environmental epidemiology study (Lian et al.) with satellite comparison and an existing Introduction note. |
| `example-2026-drc-ebola` | 2 wfs · 0 notes · `find_health_facilities`, `buffer_point`, `appraise_works` | `['sitrep-ocha']` | Operational spatial exposure assessment (mining sites, fruit bats, health facilities, rapid literature appraisal) in Democratic Republic of the Congo. |
| `example-2026-open-access-epi-journals` | 1 wf · 0 notes · `find_literature_for_terms`, `appraise_works`, `network_output` | `['bibliometric-review']` | Built specifically to exercise literature search, appraisal, and citation/co-authorship networks; fills the sole bibliometric-review gap. |
| `example-2026-syndromic-surveillance` | 6 wfs · 0 notes · 1 gallery mark · `case_series`, `detect_unusual_counts` | `['surveillance-mmwr', 'gallery']` | Weekly syndromic aberration detection (NSSP ESSENCE); directly matches Surveillance summary and activates its existing gallery mark. |
| `example-population-models-census` | 2 wfs · 6 notes (I/M/R/D) · `sample_raster`, `apply_ruleset` | `['publication']` | Methodological comparison of gridded population models against a census; already has 6 notes spanning all four IMRaD sections. |
| `example-workflows-rulesets` | 7 wfs · 0 notes · synthetic `apply_ruleset` showcase | `[]` *(intentional none)* | Synthetic feature testbed for `apply_ruleset`, not an epidemiological report. Leaving `targets: []` also keeps the "none yet" UI state exercised. |

---

## 5. Phased Implementation Plan

1. **Wave 1 — Zero-cost metadata + existing notes/gallery wins (8 examples):**
   - Set `project.targets` on the 6 untargeted examples that already have authored notes (`example-1855-cholera-south-london`, `example-2021-salmonella-germany`, `example-2024-brazil-dengue`, `example-2024-nigeria-immunization`, `example-2025-nyc-ozone`, `example-population-models-census`) so their Notes outlines light up immediately.
   - Reconcile `'gallery'` target drift on `example-2026-sea-level-rise-philippines`, `example-2026-drc-street-networks`, `example-2015-mers-korea`, and `example-2026-syndromic-surveillance`.
2. **Wave 2 — Close the 6 unexercised target formats (6 examples):**
   - `example-2015-mers-korea` (`sitrep-who`), `example-2019-sierra-leone-measles` (`sitrep-who`, `sitrep-ocha`), `example-2026-syndromic-surveillance` (`surveillance-mmwr`), `example-2024-brazil-dengue` (`surveillance-ecdc`), `example-1940-oswego-church-supper` (`mmwr-report`), `example-2026-open-access-epi-journals` (`bibliometric-review`).
   - Re-pin updated `fieldwork-project.json.gz` digests in `widgets/examples.json` as each example repo is updated.
3. **Wave 3 — Remaining untargeted examples (5 examples):**
   - `example-1976-los-angeles-endometrial`, `example-2002-london-ozone`, `example-2016-brazil-chikungunya`, `example-2016-sri-lanka-leptospirosis`, `example-2026-drc-ebola`.
   - Keep `example-workflows-rulesets` at `targets: []` intentionally.
