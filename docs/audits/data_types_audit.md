# Field data types audit: what Fieldwork reads today, what is missing, and how open worked examples would exercise each gap

_Created 2026-12-18 · Updated 2026-12-18_

**Status:** an audit, not a disposition. Nothing is built, gated, renamed, or scheduled by this document. Every count in
it was read from the repository on 2026-12-18.

The practitioner, 2026-12-18: *"What type of data are we still missing in fieldwork that will be valuable to process in
the field? So far we have literature work, outbreak data, surveillance data, genomic data, network, raster."*, followed by
*"What kind of worked examples with open data sets would exercise the data types?"* and *"Can you write this up under
docs/audit as data_types_audit.md? Include the recommendations in table format - data type, example, field question,
widgets exercises, lab oracle"*.

---

## 1. Inventory of what Fieldwork reads and processes today

Measured from `src/types.ts`, `docs/widget-names.md`, `src/study-design.ts`, `src/study-design-questions.ts`, and
`widgets/examples.json`:

- **65 live widgets** (`13` Sources, `18` Spatial operations, `1` Comparisons and checks, `5` Semantic reasoning,
  `11` Epidemiology, `13` Summaries, `4` Outputs). *(Re-counted from `docs/widget-names.md` on 2026-12-18 by a second
  reader: the Epidemiology and Summaries figures were first given as `12` and `12`. The total of 65 is unaffected, and
  agrees with `widgets/classification.json`: 91 widgets, 26 retired.)*
- **21 port types (`PortType` in `src/types.ts:1083`):** `area`, `polygons`, `points`, `lines`, `raster`, `ground`,
  `network`, `table`, `sequences`, `design`, `satellite-product`, `satellite-files`, `distances`, `mean-center`,
  `point-comparison`, `facilities`, `gradedFacilities`, `access`, `coverage-check`, `decisions`, and `alert`.
- **21 pinned worked examples (`widgets/examples.json`)** spanning six established domain families:
  1. **Outbreak line lists and 2×2 comparisons:** South London 1854, Oswego 1940, Salmonella Germany 2021, MERS-CoV
     Korea 2015, Endometrial cancer Los Angeles 1976, Ebola DR Congo.
  2. **Surveillance time series and syndromic alerts:** Measles Sierra Leone 2019–2023, Dengue Rio de Janeiro 2024,
     Ozone & asthma New York City 2016–2025, Ozone & deaths London 2002–2006, Syndromic surveillance 2026.
  3. **Genomic epidemiology:** West Africa Ebola 2014–2015, Africa HIV drug resistance 2013–2025, Western Cape DR-TB
     2008–2013 (`Sequence data`, `Phylogenetic tree`, `Call mutations`, `Genetic distance`).
  4. **Street and relational networks:** Street networks across three sources, MERS transmission chains, co-authorship and
     citation networks (`Street network`, `Shape as a network`, `Transmission chains`, `Network`).
  5. **Rasters, terrain, and satellite catalogs:** Sea-level rise Manila, Population models beside a census, Nigeria DTP
     coverage (`Find satellite products`, `Search a satellite catalog`, `Raster input`, `Sample a raster at points or over
     areas`).
  6. **Bibliometric and literature corpora:** Open-access field epidemiology 2020–2025, DR Congo Ebola literature
     (`Appraise works`, `Appraisal summaries`, `Find literature for each term`).

---

## 2. Seven missing field data types (`data-1` to `data-7`)

Comparing Fieldwork's current 13 source widgets and 53 **Study design** refinement questions against frontline field
epidemiology, One Health, and low-resource public-health operations exposes **seven missing data shapes**. Notably, the
first two are **already asked about in `src/study-design-questions.ts`** (`C1`–`C4` for variable cohort follow-up and
censoring; `X4` and `X6` for complex survey weights, strata, and clusters) without any downstream step reading or
computing on those variables yet.

### `data-1` — Time-to-event and person-time follow-up episodes (`start`, `stop`, `event`, `censoring`)
- **Gap:** `Tabular data` holds static counts or cross-sectional attributes, and `Two-by-two table` accepts pre-aggregated
  `unitsAtRiskValue` totals, while no step reads individual entry dates, exit/censoring dates, time-varying exposure split
  dates, or event indicators.
- **Why plain tables fall short in the field:** During 14- or 21-day contact tracing (Ebola, MERS, measles), DR-TB or HIV
  treatment cohorts, and acute hospital waves, subjects enter on staggered dates and are right-censored or lost mid-window.
  Dividing crude deaths by total cases mid-outbreak understates case fatality, and **Study design** `C1`–`C4` currently
  emits prose limitations because no step accumulates person-days from dates or computes Kaplan–Meier / cumulative
  incidence curves and log-rank or hazard comparisons.

### `data-2` — Complex survey microdata (`weight`, `stratum`, `cluster/PSU`) and age–sex population schedules
- **Gap:** **Study design** `X4` and `X6` ask whether a sample was stratified, clustered, or multistage and whether weights,
  strata, and clusters are in the data, while `src/sample-size.ts` is currently the only module knowing `designEffect`.
  `Descriptive statistics`, `Two-by-two table`, `Rate with a denominator`, and `Regression` treat rows as unweighted
  independent observations, and `Rate with a denominator` computes crude or stratum-specific rates without direct or
  indirect (`SMR`) age standardization against a standard population schedule.
- **Why plain tables fall short in the field:** WHO EPI vaccination coverage surveys, SMART nutrition surveys, and
  seroprevalence surveys use cluster designs (`DEFF` routinely `1.8`–`4.0`) where naive binomial intervals are far too
  narrow, and comparing crude mortality across districts with different age pyramids confounds demographic structure with
  risk.
- **Open-data licence trap to avoid:** Raw DHS and MICS microdata require registration agreements prohibiting public GitHub
  redistribution; worked examples must use genuinely open public-domain or CC BY 4.0 complex survey microdata (such as CDC
  NHANES or CC BY 4.0 humanitarian cluster surveys on Zenodo).

### `data-3` — Clinical, LIMS / phenotypic AMR panels, and structured FHIR field-capture records
- **Gap:** Outbreak hospitals and reference laboratories produce nested patient-encounter-specimen records (HL7 FHIR R4
  `QuestionnaireResponse`, `Observation`, `Condition`, `DiagnosticReport`, IHE mCSD `Location`, covered in
  [fhir-field-collection-and-resource-optimization-2026-12-17.md](../research/fhir-field-collection-and-resource-optimization-2026-12-17.md))
  and **WHONET-style phenotypic antimicrobial-resistance (AMR) susceptibility panels** (MIC dilutions and disk-diffusion
  zone diameters across antibiotics, specimen types, and wards).
- **Why plain tables fall short in the field:** Clinical and LIMS feeds contain multiple isolates per patient (requiring
  CLSI M39 first-isolate-per-patient episode deduplication), censored MIC strings (`<=0.25`, `>64`), and coded terminologies
  (LOINC, SNOMED CT, ICD-11) that complement Fieldwork's genotypic resistance steps (`Call mutations` + `Apply ruleset`).

### `data-4` — Spatial mobility: origin–destination (OD) flows and time-stamped field GPS trajectories
- **Gap:** `Point data`, `Line layer`, `Street network`, and abstract `Network` represent static places, static roads, or
  non-geographic graphs. Fieldwork lacks:
  1. **Geographic origin–destination flow matrices** (`origin_area`, `dest_area`, `period`, `flow_volume`) for commuting,
     patient clinic referrals, displacement, and livestock/market movement; and
  2. **Time-stamped GPS tracks** (`track_id`, ordered `(lon, lat, timestamp)` breadcrumbs, currently stripped to isolated
     points by `src/gps-import.ts`).
- **Why plain tables and points fall short in the field:** Responders need geographic desire-line / referral flow maps and
  spatial importation risk rankings, as well as **operational sweep verification** — intersecting spray-team or polio
  vaccinator GPX tracks against `Street network` to flag unvisited inhabited streets before a team leaves the district.

### `data-5` — One Health, vector/entomological traps, and wastewater sensor streams (`<LOD` and effort denominators)
- **Gap:** Satellite rasters (`Raster input`) provide regional environmental grids, whereas local One Health surveillance
  arrives as **irregular station time series with sampling-effort denominators and left-censored assay limits of detection
  (`<LOD` / `<LOQ`)**: mosquito trap-nights and larval household indices (House, Container, Breteau Index), sewershed
  wastewater viral concentrations (`copies/L`, flow-normalized over sewershed polygons), village water-quality tests, and
  livestock sentinel bleeding.
- **Why plain tables and rasters fall short in the field:** Substituting `0` or `LOD/2` for `<LOD` non-detects distorts low-transmission
  trends and distributed-lag regressions, and entomological counts mean nothing without trap-night or inspected-container
  effort denominators.

### `data-6` — Supply chain, cold chain, and dynamic facility readiness ("effective access")
- **Gap:** `Find health facilities` and static facility files treat every mapped clinic as equally capable. Building on
  Open Health Assets (`TODO.md`), field operations generate **facility readiness and commodity stock time series** (vaccine,
  RDT, oral rehydration, rabies PEP, or snakebite antivenom stockouts; oxygen and GeneXpert availability; cold-chain logger
  temperature excursions).
- **Why static facility points fall short in the field:** A 30-minute `Network isochrone` to a clinic stocked out of rabies
  PEP or antivenom overstates true protective coverage; pairing readiness status with `Apply ruleset` and `Network
  isochrone` / `Travel time over ground` measures **effective population access** rather than distance to an empty building.

### `data-7` — Event-based surveillance (EBS) text alerts and standardized Verbal Autopsy interviews
- **Gap:** `Appraise works` handles academic literature metadata, whereas early outbreak intelligence and mortality
  surveillance in settings without vital registration (`SRC.4`) arrive as **semi-structured event reports** (community
  hotline and rumor logs, media / WHO Disease Outbreak News sitreps, triage chief complaints) and **WHO standardized Verbal
  Autopsy symptom questionnaires**.
- **Why plain tables fall short in the field:** Event-based alerts require deterministic place, date, and syndrome extraction
  plus multi-report event deduplication before mapping, and out-of-hospital deaths require symptom-to-cause scoring to
  estimate cause-specific mortality fractions (`CSMF`).

---

## 3. Recommendations: worked examples, open datasets, field questions, widgets exercised, and lab oracles

Every dataset below is **openly licensed and redistributable** in a pinned `fieldwork-app/example-*` repository (Public
Domain, CC0, CC BY 4.0, or Open Government Licence), avoiding restricted registration-only microdata; FHIR patient examples
use synthetic records only and remain encrypted at rest under Fieldwork's 2026-12-12 rule.

| ID & Data type | Proposed worked example & open dataset (licence) | Core field questions | Widgets exercised (*existing* + **new / extended**) | Validation Lab oracle |
| --- | --- | --- | --- | --- |
| **`data-1`**<br>Time-to-event & person-time episodes | **1a. West Africa Ebola 21-day contact quarantine & censored CFR, 2014–2015** — WHO ERT / Dryad & PMC open clinical/contact supplements (CC0 / CC BY 4.0)<br><br>**1b. DR-TB time-to-sputum-conversion & treatment retention** — Zenodo / Dryad open cohort supplement (CC BY 4.0) | 1. What is the 21-day cumulative onset risk among traced contacts when 18% drop out mid-quarantine?<br>2. How much does crude `deaths / cases` understate true case fatality mid-wave versus censored survival? | *Existing:* `Tabular data`, `Study design` (`C1`–`C4`), `Select rows by value`, `Rate with a denominator`, `Two-by-two table` (rate layout), `Chart`, `Table`<br>**New / extended:** **Person-time & survival** step (interval person-days, Kaplan–Meier / cumulative incidence, log-rank test) + survival step-curve form in `Chart` | Python `lifelines` (`KaplanMeierFitter`, `logrank_test`) and R `survival` (`survfit`, `survdiff`, `pyears`) |
| **`data-2`**<br>Complex survey microdata (`weight`, `stratum`, `PSU`) & age–sex pyramids | **2a. Measles/rubella seroprevalence & blood-lead cluster survey** — CDC NHANES public-use files (U.S. Public Domain, carrying `WTMEC2YR`, `SDMVSTRA`, `SDMVPSU`) or MSF/LSHTM Zenodo vaccination cluster survey (CC BY 4.0)<br><br>**2b. Age-standardized regional mortality** — CDC WONDER / ONS OGL mortality + 5-year census age pyramids + WHO World Standard Population | 1. How much wider is the cluster- and weight-adjusted 95% CI (`DEFF > 2`) than a naive SRS binomial interval?<br>2. Does a district's 40% crude mortality excess persist after direct and indirect (`SMR`) age standardization? | *Existing:* `Tabular data`, `Study design` (`X4`, `X6`), `Relate a column from another table`, `Join a table to the study area`, `Map`, `Chart`, `Table`<br>**New / extended:** Survey-design bindings (`weight`, `stratum`, `cluster`) on `Descriptive statistics` & `Two-by-two table`; **direct & indirect age-standardization** mode on `Rate with a denominator` | R `survey` (`svymean`, `svyciprop`, `svychisq`) / Python `samplics`, and R `epiR::epi.directadj` / `epi.indirectadj` |
| **`data-3`**<br>Clinical, LIMS / phenotypic AMR panels & FHIR field forms | **3a. District hospital bloodstream & UTI antibiogram** — NCBI MicroBIGG-E / BV-BRC AST MIC & disk-diffusion panels (U.S. Public Domain / CC0)<br><br>**3b. Synthetic outbreak case-investigation IG + facility continuity** — Synthea + WHO SMART L3 `Questionnaire` + DOH mCSD `Location` (Apache-2.0 / synthetic, always encrypted) | 1. After CLSI M39 first-isolate-per-patient deduplication and MIC breakpoint rules, which wards cross the 20% empirical resistance threshold?<br>2. Do offline-captured FHIR case responses and EHR observations flatten into one consistent line list and facility spot map? | *Existing:* `Tabular data`, `Point data`, `Deduplicate records`, `Apply ruleset` (CLSI/EUCAST MIC breakpoint ruleset), `Cases by period`, `Two-by-two table`, `Map`, `Table`<br>**New / extended:** FHIR IG form capture + HL7 SQL on FHIR v2 `ViewDefinition` tab in `Tabular data` / `Point data`; censored-interval (`<=`, `>`) numeric comparisons in `Apply ruleset` | R `AMR` (`as.sir`, `first_isolate`, `antibiogram`) and HL7 `sql-on-fhir` reference JS/Python runner |
| **`data-4`**<br>Spatial mobility: Origin–Destination (OD) flows & field GPS sweep tracks | **4a. Commuter & referral corridors in dengue spread** — Brazil IBGE municipal commuting/health-region referral flows + SINAN dengue onset weeks (Public Domain / CC BY, pairing with Rio 2024)<br><br>**4b. Vector-control / vaccination street-sweep audit** — Open GPX sweep tracks + OSM streets (CC0 / ODbL) | 1. Which currently unaffected municipalities receive the highest daily commuter and patient-referral volume from active dengue hotspots?<br>2. Which inhabited street segments inside the catchment were missed by yesterday's spray or vaccination sweep? | *Existing:* `Study area`, `Tabular data`, `Street network`, `Shape as a network`, `Snap to street network`, `Measure distance`, `Network`, `Map`<br>**New / extended:** Geographic OD flow / desire-line layer in `Map`; **GPX track layer & street-segment coverage** mode (`Line layer` / `Street network` track-buffer coverage check) | Python `networkx`, `geopandas`, and `shapely` (OD flow centrality, gravity scores, and track-to-edge coverage share) |
| **`data-5`**<br>One Health, vector traps & wastewater streams (`<LOD` & effort) | **5a. Sewershed viral lead time before hospital surges** — CDC NWSS SARS-CoV-2 / Influenza A wastewater solids & sewershed polygons (U.S. Public Domain) or Swiss Eawag open wastewater series (CC BY 4.0)<br><br>**5b. *Anopheles* trap-night density & pyrethroid bioassays** — VectorBase East Africa series (CC0 / CC BY 4.0) | 1. Does flow-normalized wastewater viral concentration lead clinical admissions by 7–10 days when `<LOD` weeks are modelled as left-censored rather than zero?<br>2. Where do high `mosquitoes / trap-night` densities coincide with pyrethroid resistance and >60-minute travel times to care? | *Existing:* `Polygon layer` (sewersheds), `Point data` (traps), `Tabular data`, `Sample a raster at points or over areas`, `Rate with a denominator` (trap-night effort), `Regression` (lagged), `Chart`, `Map`<br>**New / extended:** Left-censored (`<LOD`) indicator handling in `Descriptive statistics` & `Regression`; larval/entomological index rulesets (House, Container, Breteau) | R `NADA` / `survival` (Kaplan–Meier / Tobit left-censored `<LOD` summaries) and Python `statsmodels` distributed-lag GLM |
| **`data-6`**<br>Supply chain, cold chain & facility readiness | **6. Rabies post-exposure prophylaxis (PEP) & snakebite antivenom effective-access gap** — PLOS NTD open clinic-stockout & cold-chain readiness supplements on Zenodo/Dryad (CC BY 4.0) + OSM streets + WorldPop raster | 1. 80%+ of rural residents live within 60 minutes of *any* clinic — what share actually lives within 60 minutes of a clinic **with working cold chain and PEP / antivenom in stock**? | *Existing:* `Find health facilities`, `Point data`, `Relate a column from another table`, `Apply ruleset` (WHO readiness & cold-chain excursion rules), `Select rows by value`, `Network isochrone`, `Travel time over ground`, `Sample a raster at points or over areas`, `Map`<br>**New / extended:** Minimal new widget surface needed — exercises readiness time-slice filtering before catchment & population-coverage steps | Python `osmnx` / `networkx` + `rasterio` zonal population sums comparing all-clinic vs. stocked-clinic catchments |
| **`data-7`**<br>Event-based surveillance (EBS) text logs & Verbal Autopsy | **7a. Out-of-hospital mortality without vital records** — PHMRC Gold-Standard Open Verbal Autopsy dataset across Tanzania, India, Philippines, and Mexico (CC BY 4.0)<br><br>**7b. Epidemic-intelligence alert triage** — WHO Disease Outbreak News open corpus (`outbreak-news`, CC0 on Zenodo) | 1. Where >60% of deaths occur outside hospitals without death certificates (`SRC.4`), what cause-specific mortality fractions (`CSMF`) emerge from standardized Verbal Autopsy interviews?<br>2. How reliably do deterministic place, date, and syndrome rules deduplicate and map early outbreak sitreps? | *Existing:* `Tabular data`, `Study design` (`SRC.4`, `S5`), `Map a column's terms to a vocabulary`, `Apply ruleset` (symptom scoring & token matching), `Deduplicate records`, `Total within groups`, `Join a table to the study area`, `Map`<br>**New / extended:** Gazetteer place-name extraction helper (`Map a column's terms to a vocabulary` → `Study area` admin codes) and WHO Verbal Autopsy ruleset pack | R `openVA` / `InterVA5` (`CSMF` parity) and exact precision/recall against PHMRC / gold-standard geocodes |

---

## 4. Recommended prioritization (highest ratio of field value to new surface area)

Ordering the seven gaps by **how much existing Fieldwork machinery they unlock per line of new code** (honouring Fieldwork's
65-widget budget discipline):

1. **First — `data-6` (Facility readiness & stockouts) and `data-3a` (Phenotypic AMR antibiograms):**
   - **Zero new port types and zero new widgets required.** `data-6` runs end-to-end today by combining facility stock
     tables, `Apply ruleset` readiness rules, `Select rows by value`, `Network isochrone` / `Travel time over ground`, and
     WorldPop `Sample a raster`, while `data-3a` needs only censored-MIC (`<=`, `>`) comparison support in `Apply ruleset`
     plus first-isolate episode selection.
2. **Second — `data-2` (Complex survey `weight / stratum / PSU` + age standardization) and `data-1` (Person-time & censored
   survival):**
   - Directly discharges two of the largest unacted-on branches found in
     [study-design-reach-2026-12-17.md](study-design-reach-2026-12-17.md) (`X4`/`X6` and `C1`–`C4`), turning existing
     **Study design** caveats into real design-adjusted computations backed by clean `epiR`, `survey`, and `lifelines` Lab
     oracles.
3. **Third — `data-4` (OD mobility flows & GPX street-sweep coverage), `data-5` (Wastewater / vector `<LOD` series),
   `data-3b` (Laptop-first FHIR IG capture & `ViewDefinition` reader), and `data-7` (Verbal Autopsy & EBS logs):**
   - Extends Fieldwork into movement/operational coverage, One Health `<LOD` environmental series, encrypted clinical/field
     capture, and civil-registration-gap mortality estimation.
