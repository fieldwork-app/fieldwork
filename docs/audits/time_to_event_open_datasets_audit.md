# Time-to-Event Open Datasets Audit and Inventory

_Created 2026-12-26 · Updated 2026-12-26_

**Scope:** Empirical validation of four real-world open-data candidates for exercising Fieldwork's **Time to event** (`urn:fieldwork:widget:time_to_event`, release `0.1.0`, `data-1`).
**Method:** Each candidate was fetched from its upstream repository or open mirror, inspected at the raw file and column level, and profiled with `lifelines 0.30.3` using the exact timing, exclusion, right-censoring, and `multivariate_logrank_test` rules verified in Validation Lab Check 98.

---

## 1. Widget Requirements (Baseline for Screening)

Fieldwork's **Time to event** `0.1.0` expects an individual-level line list with:

- **Calendar start date** (ISO `YYYY-MM-DD`; optional time-of-day suffix ignored).
- **Calendar end date** (event date or censoring date), plus an optional **follow-up end date** (`followUpEnds`) for right-censored records without an end date.
- **Event column** and explicit event values (e.g., `Death`).
- **Grouping column** (`groupBy`) for multi-arm Kaplan–Meier curves, 95% exponential Greenwood intervals, median survival, cumulative risk at chosen days, person-days, and the log-rank test.

Candidates that store only coarse time buckets (e.g., month of admission) or pre-computed integer follow-up days without calendar dates cannot be loaded directly without an upstream transform or a future duration-input mode.

---

## 2. Validation Summary Matrix

| # | Candidate | Source & Identifier | License | Raw Files Validated | Calendar Dates | Verdict for Time to Event |
|---|---|---|---|---|---|---|
| 1 | **Avian Influenza A(H7N9), China 2013** | `reconhub/outbreaks` (`fluH7N9_china_2013`; Kucharski et al. 2014) | GPL-3 / open data | `fluH7N9_china_2013.RData` (136 rows × 8 cols) | `date_of_onset`, `date_of_hospitalisation`, `date_of_outcome` | **PASS — Tier 1 Prime Candidate** |
| 2 | **Hospitalized Adult Malaria, Bo Government Hospital, Sierra Leone 2019** | Dryad `10.5061/dryad.5hqbzkh9s` / Zenodo `7627291` (Aimone et al. 2023) | CC0-1.0 | `Bo_-_malaria_Clinical_and_Lab_revised_for_GOR_(20230209).csv` (149 rows × 43 cols) + data dictionary | None (`Admission_month` 1–12 only) | **DISQUALIFIED** (re-route to 2×2 / logistic regression) |
| 3 | **Global.health Filovirus Line Lists** (Uganda 2022 Sudan Ebola; 2026 Ebola BVD; Marburg) | `globaldothealth/ebola@init`, `globaldothealth/outbreak-data`, `globaldothealth/marburg` | CC-BY-4.0 | `latest.csv` (129 rows × 54 cols); `Ebola BVD 2026 linelist - PUBLIC VIEW.csv` (14,140 rows × 68 cols) | Sparse `Date_onset` (24/129 in Uganda; 9/14,140 in BVD); mostly same-day `Date_confirmation` = `Date_death` | **CONDITIONAL / POOR FIT** (useful only as a data-hygiene counterexample) |
| 4 | **Tuberculous Meningitis Clinical Cohort (HIV+ vs HIV−)** | Dryad `10.5061/dryad.s4mw6m9gf` / Zenodo `13854396` | CC-BY-NC-4.0 (Zenodo) | `submitted_scripts.zip` (12 `.Rmd` scripts only; no patient CSV) | Not available in open mirror; Dryad direct download returned HTTP 403 | **DISQUALIFIED** (non-commercial license + missing open patient table) |

---

## 3. Detailed Dataset Findings

### 3.1 Candidate 1: Avian Influenza A(H7N9), China 2013 (`fluH7N9_china_2013`) — PASS (Tier 1)

- **Provenance:** Collated by Adam Kucharski et al. (*Eurosurveillance*, 2014) from WHO, ProMed, FluTrackers, and published case reports; archived in `reconhub/outbreaks` (`data/fluH7N9_china_2013.RData`).
- **Dimensions & Completeness:** 136 individual cases × 8 columns (`case_id`, `date_of_onset`, `date_of_hospitalisation`, `date_of_outcome`, `outcome`, `gender`, `age`, `province`).
  - `date_of_onset`: 126 non-null (`2013-02-19` to `2013-07-27`).
  - `date_of_hospitalisation`: 62 non-null.
  - `date_of_outcome`: 71 non-null (`2013-03-04` to `2013-08-11`).
  - `outcome`: 32 `Death`, 47 `Recover`, 57 missing (unresolved at cutoff).
  - `gender`: 95 `m`, 39 `f`, 2 missing.
  - `age`: 134 numeric (range 2–91 years), 2 missing.
  - `province`: 136 non-null (Zhejiang 46, Shanghai 33, Jiangsu 28, Jiangxi 6, Fujian 5, Anhui 4, others 14).
- **Date Integrity:** Zero negative durations (`date_of_outcome < date_of_onset`: 0; `date_of_hospitalisation < date_of_onset`: 0; `date_of_outcome < date_of_hospitalisation`: 0) and zero day-0 outcome ties. Two deaths lack both `date_of_onset` and `date_of_outcome`; six recoveries lack `date_of_outcome`.
- **Verified Survival Profiles (`lifelines 0.30.3`):**
  1. **Onset → Death by Province (4 groups: Shanghai, Zhejiang, Jiangsu, Other; `followUpEnds = 2013-08-11`):**
     - `N = 126`, 30 deaths, 10 left out (`no start`), 57 unresolved right-censored.
     - 28-day cumulative mortality risk: **Shanghai 40.1%** (`14 / 29`), **Zhejiang 13.7%** (`6 / 46`), **Jiangsu 13.3%** (`4 / 24`), **Other 14.9%** (`6 / 27`).
     - Log-rank test: `χ² = 18.59`, `df = 3`, **`p = 0.00033`**.
  2. **Onset → Death by Age Band (`<60` vs `60+`; `followUpEnds = 2013-08-11`):**
     - `N = 126`, 30 deaths, 10 left out (`no start`).
     - `60+` (`n = 68`, 20 deaths, 4,833 person-days): 14-day risk **17.6%**, 28-day risk **25.6%**.
     - `<60` (`n = 58`, 10 deaths, 3,696 person-days): 14-day risk **5.5%**, 28-day risk **12.1%**.
     - Log-rank test: `χ² = 1.70`, `df = 1`, `p = 0.193`.
  3. **Sensitivity / Pedagogical Contrast — Resolved Cases Only (`followUpEnds` omitted):**
     - Dropping the 57 unresolved cases leaves `N = 69` (57 left out for `no end and no follow-up`, 10 for `no start`) and inflates 28-day risk to **51.8%** (`60+`, median **22 days**) vs **23.6%** (`<60`, median **67 days**; log-rank `χ² = 7.61`, `p = 0.0058`).
     - This provides a direct, real-data demonstration of why ignoring right-censoring biases outbreak mortality estimates upward.
  4. **Onset → Death by Sex (`followUpEnds = 2013-08-11`):**
     - `N = 126`, 30 deaths (`m`: `n = 89`, 21 deaths, 28-day risk 23.3%; `f`: `n = 37`, 9 deaths, 28-day risk 11.5%; log-rank `χ² = 0.015`, `p = 0.901`).
  5. **Onset → Hospitalisation (Delay to Care) by Age Band (`followUpEnds = 2013-08-11`):**
     - `N = 126`, 62 hospitalisations (`<60`: median **27 days**, 50% hospitalised by day 14; `60+`: 47.1% by day 14; log-rank `χ² = 0.076`, `p = 0.783`).
- **Recommendation:** **Primary candidate** for a dedicated Time-to-Event worked example or a second real-world validation fixture in `validation-lab`. Exercises multi-arm (`df = 3`) log-rank separation, real right-censoring via `followUpEnds`, left-out accounting, and a dual-endpoint workflow (survival + delay to care) from one clean 136-row table.

---

### 3.2 Candidate 2: Hospitalized Adult Malaria, Bo Government Hospital, Sierra Leone 2019 — DISQUALIFIED

- **Provenance:** Aimone et al. (2023), Dryad `doi:10.5061/dryad.5hqbzkh9s`, mirrored on Zenodo record `7627291` under **CC0-1.0**.
- **Dimensions:** 149 confirmed adult malaria admissions × 43 clinical and laboratory variables (`Outcome`: 112 discharged, 22 death, 3 other/transfer, 12 unknown `888`).
- **Why Disqualified for Time to Event:** Inspection of both the CSV and data dictionary (`Bo_-_malaria_Clinical_and_Lab_data_dictionary_(20230206).csv`) confirms that the **only** temporal column is `Admission_month` (integer `1`–`12`). There are no admission dates, no discharge or death dates, and no length-of-stay counts.
- **Re-routing Value:** High-quality CC0-1.0 clinical dataset with rich symptom, vital-sign, RDT/microscopy parasite-count, hemoglobin, and severity fields — well suited for **2×2 risk/odds ratios**, **diagnostic accuracy**, or **logistic regression**, not Time to event.

---

### 3.3 Candidate 3: Global.health Filovirus Line Lists — CONDITIONAL / POOR FIT

- **Provenance:** `globaldothealth/ebola` (`init` branch `latest.csv`), `globaldothealth/outbreak-data` (`Ebola BVD 2026 linelist - PUBLIC VIEW.csv`), and `globaldothealth/marburg` (CC-BY-4.0).
- **Findings by Repository:**
  1. **`globaldothealth/marburg`:** Contains only ingestion/report unit-test fixtures (`447`–`691` bytes) in GitHub; live line lists are hosted outside GitHub on S3. Not directly usable.
  2. **`globaldothealth/ebola@init/latest.csv` (Uganda 2022 Sudan Ebola, 129 rows × 54 cols):**
     - `Outcome`: 51 `Death`, 34 `Recovery`, 44 missing. `Location` is complete (129/129; Mubende 82, Kassanda 22, Kampala 18).
     - `Date_onset` is populated in only **24 of 129** rows (18.6%); `Age` in 17; `Gender` in 11.
     - Among the 24 rows with both `Date_onset` and an end date (`Date_death` or `Date_recovered`), all 24 have positive durations (median 17 days), but `N = 24` is too sparse for multi-group survival analysis.
     - Using `Date_confirmation` (109/129) as the start date yields 31 rows with both confirmation and death dates, of which **14 (45.2%) are day-0 ties** and **1 is negative** (`death < confirmation`, reflecting post-mortem lab confirmation).
  3. **`globaldothealth/outbreak-data` (`Ebola BVD 2026 linelist - PUBLIC VIEW.csv`, 14,140 rows × 68 cols):**
     - `Date_onset` is present in only **9 of 14,140** rows; `Age` in 20; `Gender` in 25.
     - Among 5,631 rows with both `Date_confirmation` and `Date_death`, **4,966 (88.2%) have 0-day intervals** (sitrep-scraped confirmation and death reported on the same date) and **3 have negative intervals**.
- **Recommendation:** Do **not** use as a primary survival worked example. Public sitrep-scraped line lists systematically conflate reporting dates with clinical event dates, producing near-vertical day-0 drops and post-mortem negative durations. Worth documenting as a field-epidemiology caution on when *not* to fit a Kaplan–Meier curve.

---

### 3.4 Candidate 4: Tuberculous Meningitis Clinical Cohort — DISQUALIFIED

- **Provenance:** Dryad `doi:10.5061/dryad.s4mw6m9gf` / Zenodo record `13854396` (*Data from: Whole blood transcriptional profiles and the pathogenesis of tuberculous meningitis*).
- **Why Disqualified:**
  1. **License incompatibility:** Zenodo record `13854396` is licensed under **CC-BY-NC-4.0** (non-commercial), which conflicts with Fieldwork's permissive open-data distribution standards.
  2. **Missing open patient data:** Zenodo `13854396` contains only `submitted_scripts.zip` (12 `.Rmd` figure/table scripts) and zero patient-level CSV files; Dryad's direct file download endpoint returned `HTTP 403`.

---

## 4. Actionable Inventory & Next Directions

1. **Adopt `fluH7N9_china_2013` first:** It is the only candidate among the four that passed every gate (real outbreak data, clean calendar dates, zero date inversions, meaningful right-censoring, multi-arm `p = 0.00033` province separation, age-stratified censoring bias contrast, and secondary onset-to-hospitalisation delay curve).
2. **Keep `Bo Government Hospital Malaria` (`doi:10.5061/dryad.5hqbzkh9s`, CC0-1.0) in the clinical-epi backlog** for 2×2 / logistic regression examples, not Time to event.
3. **If a second Time-to-Event cohort with reached median survival is needed:** Search specifically for open clinical cohorts (CC0 / CC-BY-4.0) that publish **exact admission and death/discharge calendar dates** (or evaluate whether **Time to event** `0.2.0` should add an optional numeric `duration` column input alongside calendar start/end dates, which would immediately unlock dozens of de-identified CC0/CC-BY clinical survival cohorts).
