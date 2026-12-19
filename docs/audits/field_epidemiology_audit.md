# Field epidemiology audit of Fieldwork: outbreak response, IDSR surveillance, and operational gaps

_Created 2026-12-18 · Updated 2026-12-18_

**Status:** an audit, not a disposition. Nothing is built, gated, renamed, or scheduled by this document. Every line-list
operation, epidemic-curve rule, denominator check, case-classification ruleset, transmission-chain builder, two-by-two
screen, surveillance detector, and DHIS2 connector cited below was inspected directly in `src/`, `kernel/src/`, `widgets/`,
and existing epidemiology audits on 2026-12-18. Any numeric threshold or ceiling mentioned in a recommendation requires a
practitioner decision and an empirical measurement before adoption.

The practitioner, 2026-12-18: *"Pretend you are a field epidemiologist- can you write up the similar audit for this
domain? And write it up under docs/audit?"*

---

## 1. Scope: evaluating Fieldwork across the 10-step field investigation and surveillance cycle

Where [statistical_rigor_audit.md](statistical_rigor_audit.md) examined mathematical variance formulas and Validation Lab
oracles and [gis_audit.md](gis_audit.md) examined geodesy, projections, and spatial topology, a **field epidemiologist**
(an FETP resident, district surveillance officer, Emergency Operations Centre analyst, or rapid-response team lead) judges
software against the **operational realities of an active outbreak or routine IDSR surveillance cycle**: messy clinic
spreadsheets, evolving case definitions, incomplete right-censored epidemic curves, silent non-reporting facilities,
1-to-many specimen registers, household/ward contact tracing, vehicle hypothesis screening, vaccine effectiveness, and
daily Situation Report (`SitRep`) updates under intermittent connectivity.

| Field-epidemiology stage | Primary Fieldwork steps & modules inspected | Operational worked-example coverage |
| --- | --- | --- |
| **1. Routine surveillance & signal detection** | `Tabular data` DHIS2 tab (`src/dhis2-source.ts`, `src/data-table-ui.ts`), `Detect unusual counts` (`src/aberration.ts`, `src/detect-ui.ts`, `kernel/src/surveillance.rs`) | Syndromic surveillance (NSSP ESSENCE), Brazil dengue, NYC asthma |
| **2. Line-list intake, cleaning & deduplication** | `Tabular data`, `Data quality` (`src/data-quality-ui.ts`), `Edit records` (`src/edit-records-ui.ts`), `Deduplicate records` (`src/deduplicate-points.ts`) | Sierra Leone 2019 measles, DRC facilities, Oswego 1940 |
| **3. Case definitions & `7-1-7` timeliness** | `Apply ruleset` (`src/ruleset-ui.ts`, `src/authored-rules.ts`, `src/authored-application.ts`), `Select rows by value` | 2015 Korea MERS (`7-1-7`), NSSP syndromes |
| **4. Descriptive epi — Time (epidemic curves)** | `Cases by period` (`src/case-series.ts`), `Chart` (`src/chart-output.ts`, `src/chart-ui.ts`) | Soho & South London cholera, Oswego (`hour`), Hagelloch, MERS, Sierra Leone |
| **5. Descriptive epi — Person & denominators** | `Descriptive statistics` (`src/descriptive-statistics.ts`), `Total within groups` (`src/group-table.ts`), `Rate with a denominator` (`src/rate.ts`) | South London cholera, Nigeria immunization, Kenya/Rwanda census pyramids |
| **6. Descriptive epi — Place, access & privacy** | `Join a table to the study area`, `Network isochrone`, `Space-time scan` (`src/space-time-scan.ts`), `Spatial autocorrelation`, `Move points in a donut`, `Aggregate points to H3 cells` (`src/geoprivacy.ts`) | Soho cholera, DRC street networks & Ebola, Hagelloch, Rio dengue |
| **7. Contact tracing, chains & genomic linkage** | `Transmission chains` (`src/transmission-chains.ts`, `src/transmission-tree.ts`), `Shape as a network`, `Sequence data`, `Call mutations`, `Genetic distance`, `Phylogenetic tree` | Hagelloch measles, Korea MERS, West Africa Ebola genomics, Western Cape DR-TB, Africa HIVDR |
| **8. Analytical epi & vehicle screening** | `Study design` (`src/study-design.ts`, `src/study-design-questions.ts`), `Two-by-two table` (`src/two-by-two.ts`, `src/exposure-table.ts`, `src/two-by-two-strata.ts`, `src/two-by-two-matched.ts`), `Regression` (`src/regression.ts`) | Oswego supper, South London cholera, Salmonella Germany, LA endometrial matched pairs, London/NYC ozone |
| **9. Synthesis, sample size & transmission sims** | `Pool estimates across studies` (`src/pool-estimates.ts`), `Study design` sample size (`src/sample-size.ts`), kernel SEIR ABM (`kernel/src/abm.rs`) | Africa HIVDR meta-analysis |
| **10. Actionable communication (`SitRep` / brief)** | `Notes` (`src/notes-ui.ts`, `src/note-plain-language.ts`), `Table` small-count withholding, `Story map`, `Publication` | All `21` worked examples (`widgets/examples.json`) |

---

## 2. Eight operational strengths a field epidemiologist immediately values

1. **True offline execution and local data sovereignty over identifiable line lists (`index.html`, `src/seal-ui.ts`, `src/geoprivacy.ts`):**
   During an acute outbreak, ministries of health rightly forbid uploading patient line lists (carrying names, household
   GPS coordinates, clinical outcomes, and lab IDs) to third-party cloud SaaS platforms. Fieldwork runs 100% locally on a
   field laptop without internet after first load, seals project backups to multi-recipient `.fwid` keys (`src/seal-ui.ts:35-99`),
   withholds small cell counts in `Table`, and supports spatial disclosure control (`Move points in a donut`, `Aggregate
   points to H3 cells`).
2. **Mandatory date-kind semantics, case-row deduplication, and right-censored epidemic-curve honesty (`src/case-series.ts:12-67, 128-130`):**
   One of the most common SitRep mistakes is plotting notification dates and reading the shape as symptom-onset dynamics.
   `Cases by period` requires declaring `DATE_KINDS` (`'onset'`, `'report'`, `'death'`, `'specimen-collection'`, `'other'`),
   supports sub-daily `'hour'` curves (point-source foodborne outbreaks), `N`-day periods (`'days'`), both ISO 8601 Monday
   weeks (`'week'`) and CDC/PAHO Sunday epidemiological weeks (`'week-sunday'`), `caseId` deduplication when a case spans
   multiple exposure rows (`src/case-series.ts:50, 130`), active-presence spans (`endField`/`openUntil`), and **`latestPeriod:
   'incomplete'`** (`src/case-series.ts:63-67`) so an unfinished current week is never misread as a declining outbreak.
3. **Denominator-unit clarity and census-vintage gap detection (`src/rate.ts:21-90`, `src/two-by-two.ts:8-23`):**
   Fieldwork explicitly separates `'people'`, `'houses'`, `'households'`, and `'person-time'` (`DENOMINATOR_UNITS`),
   distinguishes `'proportion'` (bounded at `1`) from `'ratio'`, refuses to compute a misleading overall rate when a
   group contributes events against a zero denominator (`overallWithheld`, `src/rate.ts:83-86`), and reports `vintageGap`
   in years when an outbreak numerator (`2026`) is divided by an older census (`2019`).
4. **Auditable, version-pinned case definitions and `7-1-7` timeliness rules (`src/ruleset-ui.ts`, `src/authored-rules.ts:528`, `src/authored-application.ts:233`):**
   Instead of fragile spreadsheet `IF()` formulas that silently drift across district copies, tiered case classifications
   (Suspected / Probable / Confirmed), syndromic definitions (NSSP ESSENCE, Check 54), and `7-1-7` detection-notification-
   response targets run as explicit, version-pinned rulesets over records, paired with `Data quality` audits and undoable
   `Edit records` logs.
5. **Sampling-aware `Study design` guardrails and multi-exposure food/vehicle screening (`src/study-design.ts`, `src/exposure-table.ts:1-89`, `src/two-by-two.ts:104-109`):**
   Fieldwork prevents reporting a Risk Ratio on a case-control sample or `PPV`/`NPV` on two-gate enrolment, screens an
   entire banquet menu or risk-factor list in one `Two-by-two table` step (`computeExposures`, keeping unchosen order so
   trainees read the evidence rather than blindly picking row 1, `src/exposure-table.ts:7-13`), explicitly states the
   unadjusted comparison count (`"14 exposures compared on one outcome, 14 95% intervals, none adjusted"`,
   `src/exposure-table.ts:76-77`), and surfaces `strataLeftOut` and `outcomesLeftOut` (`src/two-by-two.ts:104-108`) so
   `"Unknown"` recall or third exposure categories never vanish silently.
6. **Time-ordered transmission trees, multi-infector superspreading links, and offline genomic epidemiology (`src/transmission-chains.ts:13-49`, `src/transmission-tree.ts:25-89`):**
   `Transmission chains` appends `chain`, `generation`, `offspring`, and `chain_size` directly onto the case table while
   distinguishing `"no infector recorded"`, `"infector not in the table"`, and impossible cycles (`inLoop`), and drawing
   multiple plausible infectors as dashed `alsoFrom` links (e.g., nosocomial MERS exposures, `src/transmission-tree.ts:31-33`)
   colour-harmonized with `Map` transmission lines and paired with in-browser FASTA alignment, mutation calling, SNP
   distances, and phylogenetic trees.
7. **Emergency-ready aberration detection + native DHIS2 `/api/analytics` intake (`kernel/src/surveillance.rs`, `src/dhis2-source.ts:54-65`):**
   Supports zero-history emergency baselines (`EARS C1/C2/C3`), `CUSUM`, `EWMA`, `Historical Limits`, and seasonal
   `Noufaily/Farrington` quasi-Poisson regression alongside token-authenticated DHIS2 aggregate pulls.
8. **Traceable SitRep and briefing authorship (`src/notes-ui.ts`, `src/note-plain-language.ts`, `src/story-map-view.ts`):**
   Every rate, ratio, map, and structured limitation flows into human-written, plain-language-checked, cryptographically
   signable notes ready for `Publication` or `Story map` briefings.

---

## 3. Ten field-epidemiology operational gaps and vulnerabilities (`fepi-1` to `fepi-10`)

### `fepi-1` — Missing Saturday-start WHO/EMRO epidemiological weeks, `YYYY-Www` week numbering, and declared-format date parsing on raw clinic sheets
- **Evidence:**
  - `PERIODS` (`src/case-series.ts:24`) offers `'week'` (ISO 8601 Monday–Sunday) and `'week-sunday'` (CDC MMWR / PAHO
    Sunday–Saturday), omitting **Saturday–Friday epidemiological weeks** used by WHO EMRO ministries of health and several
    polio/measles surveillance systems, and labels weekly bins `"Week beginning 2024-03-18"` (`src/case-series.ts:117`)
    rather than standard **`2024-W12` (`Epi Week 12`)** notation (which DHIS2 itself emits in `period_id`,
    `src/data-table-ui.ts:186`).
  - `parseDate` (`src/case-series.ts:70-85`) parses **ISO 8601 (`YYYY-MM-DD[ HH:MM]`) only**, classifying every
    `DD/MM/YYYY`, `18-Mar-2026`, Excel serial day integer, or `2024W12` cell as `undatedRecords`.
- **Field impact:** Refusing to *guess* between `03/04/2026` (3 April vs. 4 March) is essential (`src/case-series.ts:73-74`),
  yet field line lists exported from district Excel registers, paper-tally transcriptions, or DHIS2 week codes almost
  never arrive pre-formatted as `YYYY-MM-DD`. Without an explicit **declared date-format conversion** inside Fieldwork,
  responders must drop out to Excel or Python before they can plot their first epidemic curve.
- **Recommendation:**
  1. Add `'week-saturday'` to `PERIODS` and optionally display standard epidemiological week numbers (`2026-W12`) beside
     start dates on `Cases by period` and `Chart`.
  2. Add an explicit, never-guessed **`Declared date format`** reader in `Tabular data` / `Data quality` (`DD/MM/YYYY`,
     `MM/DD/YYYY`, `DD-MMM-YYYY`, `YYYYWww`, Excel 1900 serial days with the 1900 leap-year bug documented), flagging
     out-of-range dates (`month > 12`) for `Edit records` rather than silently coercing them.

### `fepi-2` — Missing public-health impact and causal-gradient measures in `Two-by-two table`: `% of cases exposed`, Attributable Fractions (`AF_e`, `PAF`), Vaccine Effectiveness (`VE` & screening method), and already-compiled dose-response trend
- **Evidence:**
  - `src/two-by-two.ts:24-29` and `src/exposure-table.ts:57-72` report group risks, `RR`, `OR`, and `RD`, **without**:
    1. **`% of all cases exposed` ($a / (a + c)$)** on multi-exposure outbreak tables (`src/exposure-table.ts:57-72`);
    2. **Attributable Fraction among the exposed ($AF_e = (RR - 1)/RR$, or $(OR - 1)/OR$)** and **Population Attributable
       Fraction ($PAF = \frac{a}{a+c} \cdot AF_e$)** (Miettinen 1974);
    3. **Vaccine Effectiveness ($VE = 1 - RR$ or $1 - OR$)** and **Farrington's (1993) rapid field VE screening method**
       ($VE = 1 - \frac{PCV}{1 - PCV} \cdot \frac{1 - PPV}{PPV}$, estimating field `VE` during a measles, cholera, or
       meningitis outbreak from the proportion of cases vaccinated `PCV` and population vaccine coverage `PPV` when rapid
       control enrolment is infeasible);
    4. **Cochran–Armitage / Mantel chi-square test for dose-response trend:** `kernel/src/lib.rs:377-455` already compiles
       and unit-tests `trend_set_row`, `trend_chi_square`, `trend_p_value`, and `trend_odds_ratio` (`lines 2351-2387`), yet
       **zero TypeScript module in `src/` calls them**! *Sharpened 2026-12-18 (section 5): they are not declared in `src/kernel.ts`'s binding interface either, so wiring them up means adding the declarations too.*
  - Furthermore, `src/two-by-two-ui.ts:41, 116` disables `stratumColumn` whenever `d.exposures.length > 1`, so re-screening
    a banquet menu *stratified by the primary vehicle* (e.g., testing Oswego's remaining 13 foods stratified by vanilla
    ice cream to unmask confounding of chocolate ice cream) must be done one food at a time.
- **Field impact:** In an outbreak briefing, `RR = 4.5` on a garnish eaten by `4` of `46` cases (`8.7%` of cases exposed,
  $PAF = 6.8\%$) cannot explain the outbreak, whereas `RR = 5.57` on vanilla ice cream eaten by `43` of `46` cases
  (`93.5%` of cases exposed, $PAF = 76.7\%$) identifies the primary vehicle immediately; and demonstrating a monotonic
  dose-response gradient (`0`, `1`, `2`, `3+` servings) via `trend_chi_square` is the classic field proof of causation.
- **Recommendation:** Add `% of cases exposed` and optional `AF_e` / `PAF` / `VE (= 1 - RR/OR)` columns to `Two-by-two
  table` (gated appropriately by `Study design`), allow `stratumColumn` across multi-exposure line-list screens, wire up
  the kernel's existing `trend_*` dose-response table mode, and add a `Farrington VE screening` option (or `Study design`
  template) with exact/Wilson intervals.

### `fepi-3` — Ongoing-outbreak Case Fatality Ratio (`CFR`) censoring bias and missing age/sex standardization (`Direct` & `SMR`) in `Rate with a denominator`
- **Evidence:** `src/rate.ts:21-37` computes crude group `'proportion'` and `'ratio'` rates with Clopper–Pearson / Wilson
  intervals, without **outcome-resolution status** (for ongoing-outbreak `CFR`) or **age/sex standardization** (`Direct`
  standardization against a reference population or `Indirect` Standardized Mortality/Incidence Ratios `SMR` / `SIR`).
- **Field impact:**
  1. **Mid-outbreak `CFR` distortion (Ghani et al. 2005):** Dividing cumulative deaths to date by total notified cases
     during a growing Ebola, cholera, Lassa, or MERS wave treats recently admitted patients whose outcome is still
     `"Hospitalized / Active"` as survivors — severely underestimating `CFR` during exponential growth, while computing
     resolved-only `deaths / (deaths + recovered)` alongside naive `deaths / total` bounds the true severity while
     outcomes are pending.
  2. **Demographic confounding of district rates:** Comparing crude mortality or hospitalization rates across districts
     with different age pyramids (e.g., an older rural district vs. a young peri-urban settlement) misdirects resources
     unless rates are age-standardized against WHO World Standard or national census strata.
- **Recommendation:** Add an **ongoing-outbreak `CFR` mode** (or guidance + dual naive vs. resolved estimator reporting
  unresolved count `u`) and add **Direct / Indirect (`SMR`) standardization** to `Rate with a denominator` when a stratum
  column (`age_group`) and reference population weights are supplied.

### `fepi-4` — Routine IDSR surveillance blind spots: "true zero" vs. "silent non-reporting facility", reporting completeness/timeliness, and multi-week reporting-delay backfill
- **Evidence:** `src/dhis2-source.ts:54-65` ingests DHIS2 aggregate rows (`data, period, org_unit, value`), `src/case-series.ts:63-67`
  flags a single `latestPeriod: 'incomplete'` bin, and `kernel/src/surveillance.rs` runs EARS, CUSUM, EWMA, Farrington,
  and Historical Limits directly on the supplied counts.
- **Field impact:**
  1. **Silent facilities masquerading as declining transmission:** In weekly IDSR surveillance, the single most dangerous
     artifact is reading a drop from `42` cases in `W10` to `18` cases in `W11` as outbreak control when reporting
     completeness fell from `95%` to `48%` due to telecom outages or strike action — or treating a missing district row
     as `0` cases when immediate-notifiable IDSR requires explicit **zero-reporting (`0` submitted vs. `NULL` silent)**.
  2. **Multi-period right-tail truncation (backfill):** Specimen transport and lab confirmation routinely delay the last
     **2 to 4 periods** of an onset curve, not only the single final bar; running aberration detectors without accounting
     for reporting completeness or onset-to-report lag misses emerging surges in late-reporting districts.
- **Recommendation:** Track **reporting completeness (`reporting_units / expected_units`) and timeliness (`on_time /
  expected`)** alongside weekly counts (warning when completeness drops below WHO IDSR's standard `80%` target, or any
  target the practitioner sets), distinguish `zero-reported` from `unreported` units on maps and time series, and compute
  empirical **onset-to-report lag quantiles** (plus optional reporting-delay nowcast bands) when both `onset_date` and
  `report_date` exist on a line list.

### `fepi-5` — Contact-tracing and transmission-dynamics gaps: no empirical serial-interval / incubation summary, $R_t$ / superspreading $k$, active 21-day contact monitoring status, or ward exposure Gantt chart
- **Evidence:** `src/transmission-chains.ts:13-48` and `src/transmission-tree.ts:35-42` compute `chain`, `generation`,
  `offspring`, and `chain_size` and draw the case-to-case tree over time, **without** summarizing the quantitative
  distributions embedded in those exact links.
- **Field impact:** During the first week of a person-to-person outbreak (measles, Ebola, mpox, MERS, DR-TB), the field
  team immediately needs five quantities that `Transmission chains` nearly holds in its hands:
  1. **Serial-interval distribution** ($t_{\text{infectee}} - t_{\text{infector}}$ across linked pairs: mean, SD, median,
     IQR, and count of `<= 0`-day intervals that flag co-primary exposure or reversed infector/infectee attribution);
  2. **Incubation-period summary** from `[exposure_start, exposure_end]` to `onset_date` (median, range, 95th percentile
     used to set quarantine/follow-up windows);
  3. **Case / instantaneous reproduction number ($R_t$)** (Wallinga–Teunis over the tree or Cori sliding-window $R_t$) and
     **offspring overdispersion ($k$)** (quantifying superspreading concentration);
  4. **Active contact-tracing daily roster** (`last_exposure_date + follow_up_window`, e.g., Day 1..21 monitoring status:
     *active today*, *missed yesterday*, *developed symptoms*, *completed follow-up*, *lost to follow-up*) and **Secondary
     Attack Rate (`SAR`)** by household or exposure setting;
  5. **Hospital ward / household exposure-window Gantt chart** (`admission_date`..`discharge_date` + symptom/isolation
     markers) to identify unrecorded nosocomial overlap (critical in MERS, Ebola, and C. auris investigations).
- **Recommendation:** Extend `Transmission chains` (or pair it with a summary mode) to emit a **pair-level serial-interval
  & offspring summary** (flagging negative serial intervals), add a **Gantt / interval-span mark** to `Chart` (`start_date`
  to `end_date` per subject with point event overlays), and support an **active contact follow-up status ruleset/template**
  plus sliding-window $R_t$.

### `fepi-6` — Exclusion of `1:M` variable-ratio matched case-control sets (`src/two-by-two-matched.ts:6-7, 42`) and 1-to-many specimen-to-patient collapse friction
- **Evidence:**
  - `matchedPairsOf` (`src/two-by-two-matched.ts:42`) excludes every matched set with more than one control
    (`excluded['more than one control']++`), and `src/regression.ts` has no conditional logistic regression (`clogit`,
    noted as open since [planned-epidemiology-enhancements-2026-12-01.md](planned-epidemiology-enhancements-2026-12-01.md),
    `line 28`).
  - ~~`Relate a column` (`src/relate-table.ts`) enforces unique right-hand keys (`1:1` / `N:1`), stopping when a
    laboratory table holds multiple specimens per patient (`acute IgM`, `convalescent IgM`, `PCR`, `culture`).~~
    **Corrected 2026-12-18 (section 5): this is wrong.** `several: 'each'` (`src/relate-table.ts:72-76`) keeps one
    row per match, counted and said, and was added on 2026-11-12 for MERS's cases and their recorded sources. The
    step stops only when nothing asks for the one-to-many join. What is genuinely absent is the **priority-hierarchy
    rollup** below.
- **Field impact:**
  1. In small field outbreaks (`15`–`40` cases), FETP guidelines routinely prescribe **`1:2`, `1:3`, or `1:4` matched
     neighborhood/clinic controls** to achieve statistical power, and field attrition inevitably leaves mixed `1:1`,
     `1:2`, and `1:3` sets. Dropping every `1:2+` set discards most of the investigation's data, while analysing matched
     sets with unconditional logistic regression biases odds ratios away from the null.
  2. Collapsing multi-specimen lab registers to one deterministic patient status (*Confirmed PCR+ > Confirmed IgM+ >
     Pending > Tested Negative*) currently requires multi-step grouping or custom SQL (`Query tables with SQL`) rather
     than a guided priority-Hierarchy rollup.
- **Recommendation:** Add **Mantel–Haenszel `1:M` variable-ratio matched odds ratios** to `Two-by-two table` (each matched
  set $j$ of 1 case + $m_j$ controls treated as an informative stratum, requiring zero iterative solver!) plus exact/Breslow
  **conditional logistic regression** in `Regression` for multivariable `1:M` adjusted models; and add a **"First / highest-
  priority value per key"** rollup mode to `Total within groups` (or `One row per value`) for collapsing multi-specimen
  lab registers cleanly.

### `fepi-7` — DHIS2 connector reads aggregate counts only (refined 2026-12-18: it also reads four metadata endpoints) — missing DHIS2 Tracker/Event case line lists, org-unit boundary fetch, and Go.Data / SORMAS / ODK / Kobo presets (`src/dhis2-source.ts:54-65`)
- **Evidence:** `src/dhis2-source.ts:54-65` fetches `/api/analytics` (`dx`, `pe`, `ou`), with no `/api/tracker/events`
  case-based event reader and no `/api/organisationUnits.geojson` boundary fetcher.
- **Field impact:** Immediate-notifiable outbreak line lists in 70+ LMIC ministries of health live in **DHIS2 Tracker /
  Event Capture**, **WHO Go.Data**, **SORMAS**, or **ODK / KoboToolbox** (where household surveys export parent-child
  repeat groups and raw XLSForm option codes alongside human labels). Fetching `org_unit` counts from DHIS2 `/api/analytics`
  without fetching the matching `org_unit_id` polygons from `/api/organisationUnits.geojson` also forces error-prone
  district-name spelling joins against external geoBoundaries files.
- **Recommendation:** Extend the DHIS2 tab with (1) **`/api/organisationUnits.geojson` boundary import** keyed directly on
  `org_unit_id` (`Polygon layer` / `Study area`) and (2) **DHIS2 Tracker Event line-list import** (`/api/tracker/events`),
  and document/support ODK/Kobo XLSForm dictionary-mapped CSV/XLSX imports.

### `fepi-8` — No day-over-day line-list snapshot diff ("What changed since yesterday's SitRep?")
- **Evidence:** Re-importing today's updated CSV/XLSX file into `Tabular data` (`src/data-table-ui.ts`) replaces the stored
  rows in place with no comparison against the prior snapshot.
- **Field impact:** In an Emergency Operations Centre producing daily or weekly SitReps, the first operational block of
  every SitRep is **$\Delta$ since last report**: *how many new cases were added (`+14`), in which newly affected health
  zones (`+1`), which existing `case_id`s were reclassified (`3 Suspected -> Confirmed`, `2 Discarded as non-cases`) or
  updated in outcome (`1 Hospitalized -> Died`), and whether any previously reported `case_id` disappeared silently*.
  Computing that delta by hand across daily spreadsheets is tedious and error-prone.
- **Recommendation:** When replacing a table in `Tabular data` that declares a primary/case ID column (or via a lightweight
  **`Compare table snapshots`** check), generate an optional **SitRep Revision Summary** (`added`, `removed`, `reclassified
  by key columns`) that can be inspected and inserted as a dated methods/findings note.

### `fepi-9` — Unexposed kernel outbreak simulator (`kernel/src/abm.rs`) and milestone-cascade (`7-1-7`) delay tables
- **Evidence:**
  - `kernel/src/abm.rs:1-160` (`abm_prepare`, `abm_run`, wired in `src/kernel.ts:56-60`) already implements a seeded
    household + school-class + village network SEIR agent-based model (built for Hagelloch measles in Experiment 199), yet
    no live step in `docs/widget-names.md` exposes counterfactual intervention comparison (e.g., *school closure on Day $d$*
    or *household ring vaccination at coverage $p$*).
  - While `Apply ruleset` evaluates `7-1-7` pass/fail thresholds (`<= 7d` detection, `<= 1d` notification, `<= 7d`
    response), computing multi-leg **delay cascades** (`onset -> presentation -> specimen -> lab receipt -> lab result ->
    isolation`, reporting median/IQR days and % meeting target per leg) requires assembling separate derived columns and
    group steps by hand.
- **Recommendation:** Either expose `kernel/src/abm.rs` as an explicit teaching/counterfactual step (with clear `"what a
  simulation does not establish"` guardrails) or keep it scoped to *Dive Deeper* notebooks; and provide a built-in
  **Timeliness & `7-1-7` delay-cascade template** that outputs leg-by-leg median/IQR days and bottleneck shares from date
  columns.

### `fepi-10` — Missing field-standard outbreak Table 1 ("Characteristics of cases", stratified by classification or outcome) and rapid two-stage cluster (`30×7` / WHO EPI) sample-size helper
- **Evidence:**
  - `Descriptive statistics` (`src/descriptive-statistics.ts`) summarizes selected columns overall or within one group,
    whereas every outbreak SitRep and MMWR/Eurosurveillance report requires a **standardized descriptive line-list Table 1**
    (*Age median [IQR] & age-group breakdown, Sex n (%), Clinical symptoms fever/rash/vomiting/diarrhoea n (%) among non-
    missing, Vaccination status, Hospitalization & Death n (%), stratified side-by-side by `Confirmed / Probable /
    Suspected`*).
  - `src/sample-size.ts` supports single-proportion survey sample size (`designEffect` + finite-population correction) and
    Kelsey/Fleiss two-group cohort/case-control sample size, without translating `N_effective * DEFF` into **cluster-survey
    field logistics** (`number of clusters C × respondents per cluster m`, intracluster correlation `ICC` ->
    $\text{DEFF} = 1 + (m - 1)\rho$, and non-response inflation `1 / (1 - r)`), which field teams need when planning an
    emergency nutrition, mortality, or vaccination-coverage (`VCQI`) cluster survey.
- **Recommendation:** Add a multi-symptom / multi-characteristic stratified **Outbreak Table 1** layout to `Descriptive
  statistics` (handling binary symptom columns with per-item non-missing denominators automatically), and add `ICC`
  ($\text{DEFF} = 1 + (m - 1)\rho$), cluster count $C \times m$, and non-response adjustment to `Study design`'s sample-size
  calculator.

---

## 4. Prioritized field-epidemiology roadmap

| Priority & ID | Operational stage | Field gap | Concrete recommendation | Reference guidance / oracle |
| --- | --- | --- | --- | --- |
| **1 · `fepi-2`** | Outbreak Vehicle & Vaccine Analysis | No `% of cases exposed`, `AF_e` / `PAF`, `VE` / Farrington VE screening, multi-exposure stratification, or UI access to compiled `trend_*` | Add `% cases exposed`, `AF_e`, `PAF`, `VE = 1 - RR/OR`, & Farrington VE screening to `Two-by-two`; enable `stratumColumn` on multi-exposure screens; wire `kernel/src/lib.rs` `trend_*` | CDC *Field Epidemiology Manual* Ch. 6–8, Farrington (1993), R `epiR::epi.2by2` |
| **2 · `fepi-1`** | Line-List Intake & Epi Curves | Missing Saturday WHO/EMRO epi weeks, `YYYY-Www` labels, and declared non-ISO date parsing (`DD/MM/YYYY`, `YYYYWww`, Excel serials) | Add `'week-saturday'` & `YYYY-Www` labels to `Cases by period`; add explicit, never-guessed `Declared date format` converter in `Tabular data` / `Data quality` | WHO IDSR 3rd Ed., CDC MMWR week spec, ISO 8601 |
| **3 · `fepi-4`** | Weekly IDSR Surveillance | Silent non-reporting facilities indistinguishable from zero cases; no reporting completeness `%` or onset-to-report lag backfill summary | Track reporting completeness/timeliness (`reporting / expected`), separate `0` vs. `unreported` on maps/series, and summarize onset-to-report lag quantiles | WHO *IDSR Technical Guidelines* (80% completeness/timeliness), R `EpiNow2` / `scoringutils` |
| **4 · `fepi-6`** | Matched Case-Control & Lab Linkage | `1:M` (`1:2..1:4`) matched sets excluded in `Two-by-two`; multi-specimen lab registers hard to collapse to patient status | Add Mantel–Haenszel `1:M` matched OR to `Two-by-two` & conditional logistic (`clogit`) to `Regression`; add priority-order rollup to `Total within groups` / `One row per value` | Breslow & Day Vol. 1 Ch. 5, R `survival::clogit` |
| **5 · `fepi-5`** | Contact Tracing & Transmission | `Transmission chains` omits serial-interval distribution, negative-SI flags, $R_t$ / $k$,ward Gantt timelines, and 21-day contact status | Output empirical serial-interval stats + negative-SI warnings from `Transmission chains`; add Gantt span mark to `Chart`; add Wallinga–Teunis / Cori $R_t$ & 21-day contact template | Cori et al. (2013) `EpiEstim`, Wallinga & Teunis (2004), Lloyd-Smith et al. (2005) |
| **6 · `fepi-3`** | Severity & Mortality Comparison | Naive mid-outbreak `CFR` ignores unresolved hospitalized cases; no age-standardized `Rate` (`Direct` / `SMR`) | Add resolved-vs-naive `CFR` reporting (with unresolved count) and Direct / Indirect (`SMR`) age standardization in `Rate` | Ghani et al. (2005), WHO World Standard Population, `epiR::epi.directadj` |
| **7 · `fepi-8` & `fepi-7`** | Daily SitReps & Field Platforms | No day-over-day line-list delta (`+new`, `reclassified`, `dropped`); DHIS2 reads aggregate `/api/analytics` only without org-unit GeoJSON or Tracker events | Add keyed line-list snapshot diff on table reload; add DHIS2 `/api/organisationUnits.geojson` & `/api/tracker/events` readers + ODK/Kobo dictionary preset | WHO EOC SitRep standards, DHIS2 Web API v40+ |
| **8 · `fepi-10` & `fepi-9`** | SitRep Table 1, Surveys & `7-1-7` | No multi-symptom stratified Outbreak Table 1; no `ICC` / `C × m` cluster-survey sizing; manual `7-1-7` leg delay cascades | Add stratified Outbreak Table 1 to `Descriptive statistics`; add `ICC` (`1 + (m-1)ρ`) + non-response to `Sample size`; add `7-1-7` leg-cascade workflow template | WHO *Vaccination Coverage Cluster Surveys* (`VCQI`), Resolve to Save Lives `7-1-7` |

---

## 5. Validation pass, 2026-12-18

Asked for on the day the audit was committed, as the GIS audit's was. Every claim below was re-read in the source at
the cited location, in the `batch-0.234` tree. This checks the **evidence**, not the recommendations: nothing in
section 4 is adopted by it.

**Confirmed, as written:**

| Claim | Checked against | Result |
| --- | --- | --- |
| `fepi-1` no Saturday week | `src/case-series.ts:24` | exact: `hour, day, days, week, week-sunday, month, quarter, weekday, month-of-year` |
| `fepi-1` ISO-only dates | `src/case-series.ts:70-78` | exact, and deliberate: the comment says a widget guessing day-first would be "wrong silently for a third of the year". The audit agrees refusing to guess is right, and asks for a **declared** format instead, which is the same reasoning |
| `fepi-2` `trend_*` unreached | `kernel/src/lib.rs:371-455` | five exports (`trend_reset`, `trend_set_row`, `trend_chi_square`, `trend_p_value`, `trend_odds_ratio`), two Rust tests at `2351` and `2374`, **zero callers in `src/`, `tests/` or `scripts/`** |
| `fepi-2` stratum dropped on a list | `src/two-by-two-ui.ts:41` | exact: `!(list&&d.exposures.length>1)` deletes `stratumColumn` |
| `fepi-3` no standardization | `src/rate.ts` | exact: the string `standardi` does not occur in the module |
| `fepi-5` chains omit the distributions | `src/transmission-chains.ts` | exact: `chain`, `generation`, `offspring`, `chain_size` and no interval summary |
| `fepi-6` `1:M` sets excluded | `src/two-by-two-matched.ts:42` | exact: `if(cases===1&&controls>1){excluded['more than one control']++;continue;}` |
| `fepi-6` no conditional logistic regression | `src/regression.ts` | exact: it exists only as prose, in `src/study-design-questions.ts:158` |
| `fepi-7` no Tracker, no org-unit boundaries | `src/dhis2-source.ts` | exact: neither `tracker` nor `geojson` occurs in the module |
| `fepi-9` the ABM reaches no step | `src/kernel.ts:56-60`, `src/core.ts`, `src/palette.ts` | exact: `abm_prepare`/`abm_run`/`abm_ptr` are declared bindings, and no node type names them |
| `fepi-10` grouping has no priority rollup | `src/group-table.ts:67` | exact: `sum`, `mean`, `median`, `count` only; `one_row_per_value` takes a column and a separator, not a precedence order |

**Corrected — `fepi-6`'s second half.** It says `Relate a column` "enforces unique right-hand keys (`1:1` / `N:1`),
stopping when a laboratory table holds multiple specimens per patient". It does stop **by default**, and says which
key it stopped on — but `several: 'each'` (`src/relate-table.ts:72-76`, `src/types.ts:465`) keeps one row per match,
counted and reported, and its comment records that it was added on 2026-11-12 **for exactly this case**: "the
practitioner, 2026-11-12, for MERS's cases and their recorded sources". So the one-to-many join exists. What remains
true, and is the part worth scheduling, is the **priority-hierarchy rollup** — collapsing many specimen rows to one
patient status by precedence (`PCR+ > IgM+ > Pending > Negative`) — which nothing offers.

**Refined — `fepi-7`'s heading.** "reads aggregate `/api/analytics` only" is true of the data pull and not of the
module, which also reads `/api/system/info`, `/api/dataElements`, `/api/indicators` and
`/api/organisationUnitLevels`. The finding is unchanged: there is no case-based event reader and no boundary fetcher.

**Sharpened — `fepi-2`'s fourth point.** The `trend_*` family is not merely uncalled: it is **not declared in
`src/kernel.ts`'s binding interface at all** (its only `trend` is `trendP`, a Farrington parameter). So it is
unreachable from TypeScript rather than reachable and unused, and wiring it up means adding the declarations too.

**A pattern across two audits, named here because neither audit names it.** `Study design` prescribes two analyses
Fieldwork cannot run. `C2.2` tells a practitioner to use "person-time or survival methods", which `data-1` records
has no estimator; `CC4.2` and `CC4.3` tell them matched data typically need conditional logistic regression, which
`fepi-6` records has none. In both the declaration is right and the capability is absent, so the surface sends a
trainee somewhere the application cannot follow. That is one finding about `Study design`, not two about estimators.

**What this pass does not establish.** Nothing was run, and no worked example was re-read. The eight strengths in
section 2 were not re-verified. Every "missing" finding above is missing *from the modules cited* — a capability
reachable by some other route would not have been found by this method, which is how the `Relate a column` claim
went wrong and is the reason it was checked at all.

---

## 6. The two kinds of finding this audit produced

The practitioner, 2026-12-18, reading it: *"With the Epi audit, it points us to what we have can and can improve
versus what we don't and could have."*

That cut is not the same as section 4's priority order, and it is checkable rather than a matter of judgement: for
each finding, either the capability is in the code and the gap is a mode, an option, a column or a binding over it,
or there is nothing to extend. The validation pass in section 5 already read every one of these modules, so the
column below is evidence and not an estimate.

### Have it, and can improve it

| Finding | What already exists | What the gap actually is |
| --- | --- | --- |
| `fepi-2` dose-response | `trend_reset`, `trend_set_row`, `trend_chi_square`, `trend_p_value`, `trend_odds_ratio` in `kernel/src/lib.rs:371-455`, with two Rust tests | a declaration in `src/kernel.ts` and a table mode. **The estimator ships in the binary already** |
| `fepi-2` impact measures | `a, b, c, d`, `RR`, `OR`, `RD` in `src/two-by-two.ts:24-29` | arithmetic over numbers already computed: `a/(a+c)`, `(RR-1)/RR`, `1-RR` |
| `fepi-2` stratified screens | `stratumColumn` works on a single exposure | one condition in `src/two-by-two-ui.ts:41` that deletes it when a list has more than one exposure |
| `fepi-1` Saturday weeks | `PERIODS` with nine members including two week starts (`src/case-series.ts:24`) | a tenth member, and a label format |
| `fepi-3` ongoing-outbreak `CFR` | `src/rate.ts` with Clopper-Pearson and Wilson intervals, `overallWithheld`, `vintageGap` | an outcome-resolution column and an unresolved count beside the naive figure |
| `fepi-5` serial intervals | the linked pairs themselves, in `src/transmission-chains.ts:13-48` | arithmetic over links the step has already resolved, plus a flag for intervals at or below zero |
| `fepi-6` `1:M` matched sets | the matched path, which already classifies and counts its exclusions (`src/two-by-two-matched.ts:34-42`) | Mantel-Haenszel over sets of one case and `m` controls -- **no iterative solver** |
| `fepi-6` specimen rollup | `several: 'each'` on `Relate a column`, and four grouping functions | a fifth: highest-priority value per key |
| `fepi-9` `7-1-7` cascade | `Apply ruleset` evaluating the thresholds, and the group steps | a template that assembles the legs, not a new computation |
| `fepi-10` outbreak Table 1 | `Descriptive statistics` summarising columns overall or within a group | a stratified layout, and per-item non-missing denominators for binary symptom columns |

### Do not have it, and could

| Finding | Why there is nothing to extend |
| --- | --- |
| `fepi-1` declared date formats | `parseDate` is ISO-only on purpose; a format *reader* is a new cleaning surface, and a decision about whether cleaning happens in Fieldwork at all |
| `fepi-3` age standardization | no reference-population machinery exists anywhere; `Direct` and `SMR` are new estimators |
| `fepi-4` reporting completeness | needs an **expected-units denominator** that no module carries. The hardest of the ten, and the one whose absence most often reverses a conclusion |
| `fepi-4` onset-to-report nowcast | a new estimator over a lag distribution nothing computes |
| `fepi-5` $R_t$, contact roster, Gantt | Wallinga-Teunis or Cori is a new estimator; a roster is new state; a span mark is new in `Chart` |
| `fepi-6` conditional logistic regression | `src/regression.ts` has no conditional likelihood and no solver for one |
| `fepi-7` Tracker, org-unit boundaries, Go.Data, ODK | four new readers, and `the-formats-a-trainee-actually-has` already bears on them |
| `fepi-8` SitRep delta | no snapshot of a previous table is kept, so there is nothing to diff against |
| `fepi-9` the ABM as a step | the kernel code exists, but exposing a counterfactual simulation is a new widget **and a teaching commitment** |
| `fepi-10` cluster-survey sizing | `ICC` and `DEFF = 1 + (m-1)rho` are a new formula in `src/sample-size.ts` |

### What this cut must not be allowed to become

It splits ten findings into roughly half, and the two halves are differently priced — the left is mostly a day each
and carries its own tests, the right is a widget, an example and a lab check each. The reading that follows most
easily from that is "do the improvements, defer the rest", and
[`the-real-debt-is-unexplored-opportunity`](../directions.json) (2026-10-26) forbids exactly that reading: *"The only
debt we have to worry about in a DE project, the real debt, is the debt of opportunity we create by not exploring."*
Its argument is that a register which counts things counts cost, and cost is the cheap half of the ledger — the
expensive half, what was not tried, appears in no file. A table like the one above is such a register, and it is
biased the same way by construction.

So the cut is useful for **sequencing within a batch** and is not a reason to defer the right-hand column. Its own
test applies: name what a delay buys in the same terms as what it costs. On this audit the one item where that test
plainly fails is `fepi-4` — reporting completeness is in the expensive column, and the thing it prevents is reading a
reporting collapse as outbreak control, which is the most consequential error on the list.

---

## 7. Why this audit carries weight, and what "emphasis" changes

The practitioner, 2026-12-18: *"I would put a lot of emphasis on that audit since one fieldwork audience is field
epidemiologists."*

The audience is not new here; it is twice settled in [`docs/directions.json`](../directions.json), and both
statements land directly on section 3's findings:

- **`fetp-trainees-bring-line-lists`** (2026-10-27): *"FETP trainees deal with linelists, CSVs and Excel
  documents."* `fepi-1` is that direction meeting an Excel register whose dates are `DD/MM/YYYY`.
- **`recognisable-not-identical-an-epi-kernel-of-our-own`** (2026-10-26): an FETP-trained reader needs to
  **recognise** the output — *"which statistics appear, in what order, under what labels, with which warnings"* —
  and that is presentation, not floating point. `fepi-2` is almost entirely that: `% of cases exposed`, `AF_e`,
  `PAF` and `VE` are the statistics an FETP reader expects to find on an outbreak table and does not.

So emphasis is not a new preference being added on top of the schedule. It is the consequence of a direction already
recorded, and the audit's value is that it says concretely where that direction is unmet.

**What it changes in practice: which findings a shipped example can already exercise.** D10 requires an example to
instantiate a widget, and `the-real-debt-is-unexplored-opportunity` made the same argument for FREQ — that it was
*"exercisable on data the South London example already ships"*. Checked against the examples:

| Finding | Exercisable on shipped data today? |
| --- | --- |
| `fepi-2` `% cases exposed`, `AF_e`, `PAF` | **Yes.** `example-1940-oswego-church-supper` ships a 46-case line list with 14 binary food columns; the multi-exposure screen over them is already the example's workflow |
| `fepi-2` stratified multi-exposure screen | **Yes**, and it is the audit's own worked case: the remaining 13 foods stratified by vanilla ice cream |
| `fepi-2` dose-response (`trend_*`) | ~~**Only partly** … a graded exposure column no example carries~~ **Wrong, corrected in section 8: yes.** `los-angeles-endometrial-1976` ships `dur` and `cest`, Breslow and Day's own ordered dose variables, and `sierra-leone-measles` ships `MEA Routine measles doses`. Oswego's foods are indeed all binary; the mistake was stopping at Oswego |
| `fepi-5` serial intervals | **Yes.** Hagelloch and MERS both ship linked infector/infectee pairs with dates |
| `fepi-6` `1:M` matched sets | ~~**No.**~~ **Half-built, corrected in section 8:** that example's own README records it as *"the 1:1 subset of a study that matched four controls to each case"*, and ships the source package the 1:4 form comes from |
| `fepi-3` `CFR`, `fepi-4` completeness | **Partly wrong, corrected in section 8.** `sierra-leone-measles` does carry `Patient status at time of report`, with 6 deaths — enough to show the censoring distinction, not to estimate from. Completeness still has no expected-units denominator, but `syndromic-surveillance-2026` can be made to supply one |

That table is the honest form of the emphasis: several of the cheapest findings can be built and exercised on data
already in the repository, and the rest need an example before they can be called done.

**Superseded 2026-12-18 by section 8**, which asked the same question of all ten findings and opened the data files
rather than reading the examples' descriptions. Four of the answers above were wrong, each in the same direction —
too pessimistic — and the corrections are marked in place. The method error is recorded because it is the useful
part: an example's README and its catalogue entry describe what the example *demonstrates*, not every column its
data carries.

---

## 8. Can a filled gap be exercised validly, and if not, what example is needed?

The practitioner, 2026-12-18: *"The unexercised opportunity is can the gaps if filled be exercised validly in our
existing worked examples? If not what worked examples do we need and are they implementable?"*

**Validly** is the word that does the work. A trend test will run over any ordered column, so "exercisable" is cheap;
what D10 and `recognisable-not-identical` ask is whether the result means what its label says. Each row below was
checked against the example's shipped data files, not against its description. **Four of section 7's answers were
wrong, and this question is what found them.**

### Exercisable, validly, on data already in the repository

| Gap | Example and the column that carries it | Why it is valid, not merely runnable |
| --- | --- | --- |
| `fepi-2` `% cases exposed`, `AF_e`, `PAF` | `oswego-1940`, 46 cases × 14 binary foods | A cohort of identified attendees, so a population attributable fraction is defined. On a case-control sample it would not be, and `Study design` already refuses that |
| `fepi-2` stratified multi-exposure screen | `oswego-1940` | The canonical analysis: the other 13 foods stratified by vanilla ice cream |
| **`fepi-2` dose-response (`trend_*`)** | **`los-angeles-endometrial-1976`: `dur` (0, 1–11, 12–47, 48–95, 96+ months) and `cest` (0, 0.1–0.299, 0.3–0.625, 0.626+ mg/day). Also `sierra-leone-measles`: `MEA Routine measles doses` (0: 589, 1: 244, 2: 98, 3: 33, 4: 39)** | Both are **ordered dose variables from the published study design**, not ordinal columns pressed into service. Breslow and Day's own dose-response analysis is over `dur` and `cest`. Measles doses give a *protective* gradient, which exercises the same test in the direction a vaccination programme cares about |
| `fepi-5` serial intervals | `mers-korea-2015`: `mers_korea_2015_contacts.csv` carries `from`, `to`, `exposure`, **`diff_dt_onset`** | The interval is in the shipped file. Fieldwork would be computing something the source already states, which is the strongest form of check |
| `fepi-9` `7-1-7` delay cascade | `mers-korea-2015`: `mers_event_milestones.csv` carries `emergence_date`, `detection_date`, `notification_date`, `early_response_date` | The four legs are columns. Nothing to acquire |
| `fepi-10` outbreak Table 1 | `sierra-leone-measles`: `Age (years)`, `Sex`, and nine binary symptom columns (Fever, Rash, Cough, Coryza, Koplik Spots, Sore Throat, Runny Nose, Conjunctivitis, Muscles Pain), stratified by `MEA Case meet definition for Measles` | Exactly the shape Table 1 is for, including the per-item non-missing denominators the finding asks for: 1,377 of 2,606 rows are blank on the definition column |
| **`fepi-1` week-number input** | **`mers-korea-2015`: `kdca_mers_2015_cases.csv` keys cases by `신고 주차` — notification *week number* (23, 24, 25, 26), not a date** | A shipped line list already arrives keyed by epidemiological week rather than by day. This is `fepi-1`'s `YYYY-Www` case, in the repository, today |
| **`fepi-6` `1:M` matched sets** | **`los-angeles-endometrial-1976`, by using the full form of the dataset it already ships.** Its README states the limit itself: *"This is the 1:1 subset of a study that matched four controls to each case"* | Same study, same publication, same R package (`Epi` 2.66) already in `source/`. No new acquisition, no new licence question. **The cheapest worked example on this list, and it is already half-written** |

### Not exercisable on shipped data — what is needed, and whether it can be built

| Gap | What is missing | Implementable? |
| --- | --- | --- |
| `fepi-4` reporting completeness and onset-to-report lag | An expected-units denominator, and a reporting collapse to detect | **Yes, and the host already exists.** `syndromic-surveillance-2026` is a made-up district whose generator ships `visits.csv` (with `facility`, `date`, `diagnosis_received`) and `truth.csv`. Expected units are constructible because the facilities are enumerated, a dropped facility-week can be seeded, and `truth.csv` is the pattern for checking a detector against what was planted. The most consequential gap has the most tractable example |
| `fepi-8` SitRep day-over-day delta | Two dated snapshots of one line list | **Yes**, in the same synthetic example, by emitting the register on two consecutive days with known additions and reclassifications |
| `fepi-3` ongoing-outbreak `CFR` | A resolved-outcome column with enough deaths to estimate | **Partly.** `sierra-leone-measles` has `Patient status at time of report` (Alive 2,572, Dead 6, Unknown 5) — which *demonstrates the defect*, since "Alive at time of report" is precisely not "recovered", but 6 deaths will not carry an estimate. A severity example needs an outbreak with resolved outcomes; none of the 21 carries one |
| `fepi-3` age standardization | An age-structured reference population | **Yes, cheaply.** `population-models-census` ships `name,population` only — no age bands. The WHO World Standard Population is open, tiny, and a published table; adding it is a data step, not a hunt |
| `fepi-6` specimen rollup | A **long** lab register, several rows per patient | **Needs a new source.** `sierra-leone-measles` is wide (`LRS Specimen test 01 - result`), so the many-rows-per-patient shape the rollup is for does not occur in any shipped file |
| `fepi-6` conditional logistic regression | Nothing in the data — the `1:M` example above supplies it | Data yes, estimator no. The example is ready before the method is |
| `fepi-5` $R_t$, contact roster | Rosters need follow-up state no example records; $R_t$ needs only the MERS tree | $R_t$ **yes**, on MERS. A contact-monitoring roster needs a new synthetic register |
| `fepi-7` DHIS2 Tracker, Go.Data, ODK | A server, not a dataset | **Only as recorded fixtures.** `offline-is-a-planned-flow` and `live-check-workflow-allowed` both bear on it: a worked example must not need a live server |
| `fepi-10` cluster-survey sizing | Nothing — it is a planning calculation | **Yes**, as a survey plan beside `nigeria-immunization-2024`'s coverage data, with no new data at all |
| `fepi-1` declared date formats | A raw source whose dates are `DD/MM/YYYY` | **Open question.** Every shipped CSV was normalised before it was committed, so the defect cannot be reproduced from the repository. A fixture of a raw district register would have to be made, and making one risks `widgets-not-configured-for-examples` — a file shaped to the feature |

### What this changes

Seven of the ten findings can be exercised validly on data already here, two of them on columns that **already hold the
answer** (`diff_dt_onset`, the four `7-1-7` milestone dates), which makes them checks rather than demonstrations. One
more — the `1:M` matched sets — needs only the fuller form of a dataset whose own README names the limit. And the
single most consequential gap, reporting completeness, has the most tractable example of all, because the synthetic
district can be made to fail on purpose and already ships a truth file.

**Corrections to section 7, which this pass overturned:** the dose gradient does have shipped data, in two examples and
in both directions; a shipped line list does carry an outcome column, though too thin to estimate from; a shipped line
list does arrive keyed by week number; and the `1:M` example is not missing but half-built. The error in each case was
reading an example's description rather than opening its data files.
