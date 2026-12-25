# Clinical epidemiology worked examples audit: open datasets, diagnostic accuracy blueprints, and widget coverage

_Created 2026-12-24 · Updated 2026-12-24_

_Created 2026-12-24 · Updated 2026-12-24 (Section 1 corrected: Western Cape DR-TB already declares a diagnostic-accuracy design; 0.238 takes Blueprints 1 and 2)_

**Status:** an audit, not a disposition. Nothing is built, gated, renamed, or scheduled by this document. Every dataset
count and diagnostic accuracy figure in Sections 3 and 4 was measured directly from the downloaded CC0 files on
2026-12-24.

---

## 1. Current clinical epidemiology coverage in Fieldwork

Fieldwork already ships core clinical epidemiology machinery — `Study design` (`diagnostic-accuracy`), `Two-by-two table`
(sensitivity, specificity, LR+, LR−, PPV, NPV, validated in lab check 70), `Rate with a denominator` (`0.10.0` unresolved
outcomes, `0.11.0` direct/indirect standardization), `Apply ruleset` (deterministic clinical scoring and cutoff rules),
`Descriptive statistics` (`0.3.0` arbitrary tail percentiles for length of stay and turnaround lags), `Pool estimates across
studies` (`0.2.2`), and `Regression` — yet **none of the 21 pinned worked examples** currently exercises:

- `Study design: diagnostic-accuracy` on an unselected patient series, where predictive values are reported across
  prevalence (the one example that declares a diagnostic-accuracy design, Western Cape DR-TB, uses an enriched
  laboratory sample, `DA1.2`, so Two-by-two reports sensitivity and specificity and withholds PPV and NPV);
- `Rate`'s `unresolvedField` (in-hospital case fatality while patients remain admitted);
- Hospital-level Healthcare-Associated Infection (HAI) Standardized Infection Ratios (`O/E` indirect standardization); or
- Phenotypic antimicrobial resistance (AMR) antibiograms (`data-3a` in [data_types_audit.md](data_types_audit.md)).

---

## 2. Open, redistributable clinical epidemiology landscape

Every candidate below carries an open redistribution licence (CC0-1.0, CC BY 4.0, or U.S. Public Domain), avoiding
credentialed-DUA clinical repositories (such as PhysioNet MIMIC-IV / eICU / HiRID, which cannot be bundled in public
Fieldwork worked examples) and older benchmark tables with unclear provenance.

| Clinical epi pillar | Open dataset & licence | Core clinical questions | Widgets exercised (*existing* + **gap**) | Ready today? |
| --- | --- | --- | --- | --- |
| **1. Diagnostic accuracy: malaria RDTs & bacteremia biomarkers** *(downloaded & profiled below)* | **Burkina Faso acute febrile illness & bacteremia cohort** — Dryad `doi:10.5061/dryad.rjdfn2z9m` (CC0-1.0, Zenodo mirror; `IMS_DRYAD-2.xlsx`, 914 patients × 129 variables) | 1. How do HRP2 RDT, pLDH RDT, and thick-smear microscopy compare against PCR, and how does recent antimalarial treatment erode HRP2 specificity?<br>2. What sensitivity/specificity trade-offs do CRP and PCT cutoffs show against blood culture at 13.5% prevalence? | *Existing:* `Tabular data`, `Study design` (`diagnostic-accuracy`), `Apply ruleset`, `Select rows by value`, `Two-by-two table`, `Descriptive statistics` (LOS 90th/95th percentiles), `Regression`, `Chart`, `Table` | **Yes** (zero new widgets) |
| **2. Diagnostic accuracy: pediatric TB Xpert vs. smear & culture** *(downloaded & profiled below)* | **South Africa MVA85A pediatric TB Xpert MTB/RIF study** — Dryad `doi:10.5061/dryad.tt29d` (CC0-1.0, Zenodo mirror; 1,214 admission events + codebook) | 1. How does Xpert MTB/RIF compare against MTB culture on induced sputum vs. gastric washing, and what does a second specimen add?<br>2. How should contaminated cultures, MOTT, invalid runs, and reagent stockouts be accounted for rather than silently dropped? | *Existing:* `Tabular data`, `Map a column's terms to a vocabulary` / `Apply ruleset`, `Study design` (`diagnostic-accuracy`), `Two-by-two table`, `Total within groups`, `Chart`, `Table` | **Yes** (zero new widgets) |
| **3. Hospital infection control (HAI / SIR)** | **CMS / CDC NHSN Healthcare-Associated Infections — Hospital** (`data.cms.gov/provider-data/dataset/77hc-ibv8`, U.S. Public Domain) | Which hospitals have CLABSI, CAUTI, SSI, MRSA, or *C. difficile* counts significantly above expected (`O/E` SIR with exact Poisson intervals)? | *Existing:* `Tabular data`, `Rate with a denominator` (indirect standardization), `Descriptive statistics`, `Map`, `Chart`, `Table` | **Yes** (zero new widgets) |
| **4. Clinical prognosis & time-to-event** | **Open hospitalized clinical cohorts** (Dryad / Zenodo / PLOS CC BY 4.0 / CC0; e.g., pediatric dengue scoring `doi:10.5061/dryad.wpzgmsbpp`, CC0-1.0) | 1. What sensitivity and specificity does a bedside warning-sign score achieve across cutoffs?<br>2. How does censored survival differ from crude in-hospital CFR when patients are still admitted? | *Existing:* `Apply ruleset`, `Rate` (`unresolvedField`), `Descriptive statistics`, `Regression`<br>**Gap:** Kaplan–Meier / log-rank (`data-1`) | **Partial** (binary/LOS/unresolved today; KM waits for `data-1`) |
| **5. Phenotypic AMR & hospital antibiograms** | **NCBI MicroBIGG-E / BV-BRC** (U.S. Public Domain / CC0) | After CLSI M39 first-isolate deduplication and MIC breakpoints, which wards cross the 20% empirical resistance threshold? | *Existing:* `Deduplicate records`, `Apply ruleset`, `Cases by period`, `Two-by-two table`, `Call mutations`<br>**Gap:** censored `<=` / `>` MIC comparisons (`data-3a`) | **Mostly** (needs censored MIC rules in `Apply ruleset`) |
| **6. Evidence synthesis & trial registries** | **ClinicalTrials.gov API v2** (U.S. Public Domain) + open-access RCT meta-analysis tables (CC BY 4.0) | What is the pooled treatment effect across trials, and how timely is trial results reporting? | *Existing:* `Pool estimates across studies` (`0.2.2`), `Appraise works`, `Descriptive statistics`, `Chart` | **Yes** (zero new widgets) |

---

## 3. Verified blueprint 1: Burkina Faso Acute Febrile Illness & Bacteremia

- **Source:** *Differentiating causes of febrile illness in Burkina Faso: data from an accuracy study comparing gold standard
  culture techniques with a haemocytometry based algorithm (IMS), procalcitonin (PCT) and C-reactive protein (CRP)*,
  Dryad `doi:10.5061/dryad.rjdfn2z9m` (CC0-1.0 Public Domain, mirrored on Zenodo; local copy in
  `~/Downloads/Fieldwork/diagnostic-accuracy/febrile-bacteremia-burkina/IMS_DRYAD-2.xlsx`).
- **Structure:** **914 patients × 129 variables** (435 children `<5` years, 479 patients `≥5` years) plus a complete
  `Legend` sheet. Includes 125 blood-culture-positive bacteremia cases (`13.7%` overall; `13.5%` among the 882 with
  CRP/PCT), 400 malaria PCR-positive cases (`44.2%` among the 906 with paired PCR and RDT/smear), `pretreatment_malaria`
  (600 none, 274 current, 32 recently finished, 8 code `3`), `pretreatment_antibiotics`, hospital length of stay
  (`Days_of_hospitalisation`: median 3 days, 90th percentile 10 days, 95th percentile 12 days, max 31 days), and hospital
  exit status (`Cured`: 700 cured, 131 referred, 50 code `4`, 33 left against medical advice).

### Measured diagnostic accuracy figures (from `IMS_DRYAD-2.xlsx`)

| Comparison (index test vs. reference standard) | N (TP / FP / FN / TN) | Prevalence | Sensitivity | Specificity | PPV | NPV | LR+ | LR− |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **HRP2 RDT vs. Malaria PCR** (all paired) | 906 (327 / 60 / 73 / 446) | 44.2% | 81.8% | 88.1% | 84.5% | 85.9% | 6.89 | 0.21 |
| **pLDH RDT vs. Malaria PCR** (all paired) | 906 (212 / 9 / 188 / 497) | 44.2% | 53.0% | 98.2% | 95.9% | 72.6% | 29.80 | 0.48 |
| **Thick smear vs. Malaria PCR** (all paired) | 906 (234 / 6 / 166 / 500) | 44.2% | 58.5% | 98.8% | 97.5% | 75.1% | 49.33 | 0.42 |
| **HRP2 RDT vs. PCR — no recent antimalarial** (`0`) | 594 (184 / 33 / 54 / 323) | 40.1% | 77.3% | 90.7% | 84.8% | 85.7% | 8.34 | 0.25 |
| **HRP2 RDT vs. PCR — recent/current antimalarial** (`1, 2`) | 304 (142 / 26 / 17 / 119) | 52.3% | 89.3% | **82.1%** | 84.5% | 87.5% | 4.98 | 0.13 |
| **pLDH RDT vs. PCR — recent/current antimalarial** (`1, 2`) | 304 (77 / 4 / 82 / 141) | 52.3% | 48.4% | **97.2%** | 95.1% | 63.2% | 17.56 | 0.53 |
| **CRP ≥ 20 mg/L vs. Blood culture** | 882 (89 / 432 / 30 / 331) | 13.5% | 74.8% | 43.4% | 17.1% | 91.7% | 1.32 | 0.58 |
| **CRP ≥ 40 mg/L vs. Blood culture** | 882 (76 / 312 / 43 / 451) | 13.5% | 63.9% | 59.1% | 19.6% | 91.3% | 1.56 | 0.61 |
| **CRP ≥ 80 mg/L vs. Blood culture** | 882 (56 / 170 / 63 / 593) | 13.5% | 47.1% | 77.7% | 24.8% | 90.4% | 2.11 | 0.68 |
| **PCT ≥ 0.5 µg/L vs. Blood culture** | 882 (86 / 408 / 33 / 355) | 13.5% | 72.3% | 46.5% | 17.4% | 91.5% | 1.35 | 0.60 |
| **PCT ≥ 2.0 µg/L vs. Blood culture** | 882 (55 / 240 / 64 / 523) | 13.5% | 46.2% | 68.5% | 18.6% | 89.1% | 1.47 | 0.78 |

### Planned workflows (`example-burkina-febrile-diagnostics`, name to confirm)
1. **Who presented with fever, and how long did they stay?** — `Tabular data` → `Descriptive statistics` (age category, sex, diagnosis group, CRP/PCT distributions, and `Days_of_hospitalisation` with 90th and 95th percentiles).
2. **How accurate are HRP2 RDT, pLDH RDT, and microscopy against malaria PCR?** — `Study design` (`diagnostic-accuracy`) + `Two-by-two table` for each of the three tests, showing the rule-out (HRP2, LR− 0.21) vs. rule-in (pLDH / microscopy, LR+ 29.8 / 49.3) contrast.
3. **Does recent antimalarial treatment erode HRP2 specificity?** — `Select rows by value` (`pretreatment_malaria` = `0` vs. `1, 2`) → `Two-by-two table`, demonstrating persistent HRP2 antigenemia (specificity dropping from 90.7% to 82.1%) while pLDH stays at 97.2%.
4. **Can CRP or procalcitonin cutoffs rule in or rule out bacteremia?** — `Apply ruleset` deriving binary thresholds (`CRP ≥ 20 / 40 / 80`, `PCT ≥ 0.5 / 2.0`) → `Two-by-two table` (`diagnostic-accuracy`), illustrating the sensitivity/specificity trade-off and why PPV stays below 25% at 13.5% prevalence while NPV exceeds 90%.
5. **What clinical features predict culture-confirmed bacteremia?** — `Regression` (logistic regression on age, prior antibiotics, CRP/PCT, and clinical signs).

---

## 4. Verified blueprint 2: South Africa Pediatric TB — Xpert MTB/RIF vs. Smear & Culture

- **Source:** *Evaluation of Xpert® MTB/RIF assay in induced sputum and gastric lavage samples from young children with
  suspected tuberculosis from the MVA85A TB vaccine trial*, Dryad `doi:10.5061/dryad.tt29d` (CC0-1.0 Public Domain,
  mirrored on Zenodo; local copy in
  `~/Downloads/Fieldwork/diagnostic-accuracy/tb-xpert-sputum-gastric/Diagnostic accuracy_minimalist dataset_2nd revision.xlsx`
  and accompanying codebook `.docx`).
- **Structure:** **1,214 admission events** (1,038 first admissions, 152 second, 23 third, 1 fourth; 613 intervention arm,
  601 placebo arm) with paired smear microscopy (`AAFB`), `MTB_Culture`, and `Xpert MTB/RIF` across two induced sputum
  specimens (`IS_1`, `IS_2`) and two gastric washing specimens (`GW_1`, `GW_2`).
- **Built-in data-quality & clinical-reporting lessons:**
  - **Non-binary lab outcomes that must never be silently dropped:** On `IS_1`, culture has 45 `contaminated`, 40
    `missing`, and 22 `mott` (nontuberculous mycobacteria); on `GW_1`, 69 `contaminated`, 31 `missing`, and 20 `mott`.
    `Xpert_IS_1` has 46 `missing` (reagent stockout during the trial, documented in the codebook) and 11 `invalid`;
    `Xpert_GW_1` has 47 `.m` and 13 `.i`.
  - **Inconsistent lab value encodings across columns:** `Xpert_IS_1` codes negatives/positives as `no mtb` /
    `mtb present`, whereas `Xpert_GW_1` codes them as `-ve` / `+ve` (and `.m` / `.i` instead of `missing` / `invalid`),
    making `Map a column's terms to a vocabulary` or `Apply ruleset` an authentic cleaning step before analysis.

### Measured diagnostic accuracy figures (from `Diagnostic accuracy_minimalist dataset_2nd revision.xlsx`)

| Specimen (Xpert vs. MTB Culture, valid pairs) | N (TP / FP / FN / TN) | Prevalence | Sensitivity | Specificity | PPV | NPV | LR+ | LR− |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Induced sputum 1 (`IS_1`)** | 1,092 (6 / 1 / 10 / 1,075) | 1.5% | 37.5% | 99.9% | 85.7% | 99.1% | 403.50 | 0.63 |
| **Induced sputum 2 (`IS_2`)** | 1,105 (3 / 1 / 5 / 1,096) | 0.7% | 37.5% | 99.9% | 75.0% | 99.5% | 411.38 | 0.63 |
| **Gastric washing 1 (`GW_1`)** | 1,065 (2 / 1 / 12 / 1,050) | 1.3% | 14.3% | 99.9% | 66.7% | 98.9% | 150.14 | 0.86 |
| **Gastric washing 2 (`GW_2`)** | 1,112 (5 / 5 / 9 / 1,093) | 1.3% | 35.7% | 99.5% | 50.0% | 99.2% | 78.43 | 0.65 |

### Planned workflows (`example-south-africa-pediatric-tb-xpert`, name to confirm)
1. **What happened to every specimen?** — `Tabular data` → `Total within groups` / `Descriptive statistics` auditing culture contamination, MOTT, invalid GeneXpert runs, and reagent-stockout missingness across `IS_1`, `IS_2`, `GW_1`, and `GW_2`.
2. **Harmonizing lab codes & comparing induced sputum vs. gastric washing** — `Apply ruleset` / `Map a column's terms to a vocabulary` harmonizing `-ve`/`+ve`/`.m`/`.i` with `no mtb`/`mtb present`/`missing`/`invalid` → `Study design` (`diagnostic-accuracy`) → `Two-by-two table` for `IS_1` and `GW_1`.
3. **Why a 99.9% specific test still has 50%–86% PPV in low-prevalence pediatric TB** — side-by-side comparison of `IS_1` (prevalence 1.5%, PPV 85.7%) and `GW_2` (prevalence 1.3%, specificity 99.5%, PPV 50.0%), plus incremental yield when combining specimen 1 and specimen 2 via `Apply ruleset`.

---

## 5. Analyses and visualizations these two examples bring to Fieldwork

Neither example is spatial; together they deepen Fieldwork's clinical, laboratory, and diagnostic-reasoning catalog by
exercising `Study design: diagnostic-accuracy` and `Two-by-two table`'s diagnostic metrics in real worked examples for
the first time.

### Analyses added
1. **Diagnostic test accuracy & likelihood ratios:** Sensitivity, specificity, LR+, LR−, PPV, and NPV with 95% intervals
   and typeset Methods equations across multiple index tests against a reference standard (malaria HRP2/pLDH RDTs and
   microscopy vs. PCR; pediatric TB Xpert MTB/RIF and smear vs. MTB culture).
2. **Spectrum, pretreatment, and prevalence effects:**
   - *Pretreatment bias (Burkina Faso):* stratifying by `pretreatment_malaria` shows HRP2 specificity dropping from
     90.7% to 82.1% after recent antimalarial use while pLDH holds at 97.2%.
   - *Low-prevalence predictive values (both):* shows why CRP/PCT bacteremia PPV stays under 25% at 13.5% prevalence
     (NPV > 90%), and why even a 99.5%–99.9% specific Xpert test yields 50%–86% PPV at 1.3%–1.5% pediatric TB
     prevalence.
3. **Rule-based cutoff & multi-specimen sensitivity analysis (`Apply ruleset`):** Transparently tests biomarker cutoffs
   (`CRP ≥ 20 / 40 / 80 mg/L`, `PCT ≥ 0.5 / 2.0 µg/L`) and paired-specimen incremental yield (`IS_1` + `IS_2` vs.
   `GW_1` + `GW_2`) in-workflow without external scripts.
4. **Indeterminate-result & lab-encoding audit (`Map a column's terms to a vocabulary` + `Total within groups`):**
   Accounts explicitly for contaminated cultures, MOTT, invalid GeneXpert runs, and reagent-stockout missingness rather
   than silently dropping them, and harmonizes mismatched lab encodings (`no mtb` vs. `-ve`, `missing` vs. `.m`).
5. **Clinical distributions & multivariable prediction (`Descriptive statistics 0.3.0` + `Regression`):** Right-skewed
   hospital length of stay (median 3 days, 90th percentile 10 days, 95th percentile 12 days) and biomarker summaries by
   age/diagnosis, plus logistic regression of culture-confirmed bacteremia on clinical signs, prior antibiotics, and
   biomarkers.

### Visualizations added
- **Diagnostic 2×2 figures (`Two-by-two table`):** Annotated `a`, `b`, `c`, `d` cells and margins paired directly with
  Sensitivity, Specificity, LR+, LR−, PPV, and NPV intervals.
- **Test-comparison & cutoff interval plots (`Chart`):** Side-by-side estimate-and-interval plots comparing HRP2 vs.
  pLDH vs. microscopy, CRP/PCT sensitivity–specificity trade-offs across thresholds, and induced sputum vs. gastric
  washing yield.
- **Specimen-fate & etiology bar charts (`Chart`):** Grouped and stacked breakdowns of culture contamination, MOTT,
  invalid tests, and stockout gaps (South Africa) and fever diagnoses/discharge outcomes by age group (Burkina Faso).
- **Clinical tail & regression charts (`Chart`):** Right-skewed length-of-stay and CRP/PCT distributions alongside
  adjusted odds-ratio interval plots for bacteremia predictors.

---

## 6. Recommended build order & house rules

1. **Build both through the live browser UI** (per `AGENTS.md`: no hand-assembled workflow JSON; each example ships with a from-scratch Playwright build test and a plain-language manual).
2. **Order:** Build **Blueprint 1 (Burkina Faso febrile illness)** first because it exercises the widest clinical epidemiology surface (`diagnostic-accuracy`, `Apply ruleset` biomarker cutoffs, pretreatment stratification, `Descriptive statistics` 90th/95th percentiles, and `Regression`) and simultaneously fills the queued malaria worked-example gap. Follow with **Blueprint 2 (South Africa pediatric TB Xpert)** as a focused lesson on low-prevalence predictive values, specimen comparison, and indeterminate/contaminated lab outcomes.
3. **Validation Lab alignment:** Both examples' diagnostic-accuracy metrics (sensitivity, specificity, LR+, LR−, PPV, NPV, Wilson/exact intervals) are already covered by **Check 70** (`70-diagnostic-accuracy-vs-scipy-and-statsmodels`). Any new composite-reference or multi-specimen rule added later would be checked in Python (`scipy` / `statsmodels`) before shipping.
