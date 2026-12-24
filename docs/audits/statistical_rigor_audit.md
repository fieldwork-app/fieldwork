# Biostatistical audit of Fieldwork and the Validation Lab: strengths, estimator vulnerabilities, and verification gaps

_Created 2026-12-18 · Updated 2026-12-23_

**Status:** an audit, not a disposition. Nothing is built, gated, renamed, or scheduled by this document. Every estimator,
interval rule, parity count, and check script cited below was read directly from `src/`, `kernel/src/`, `widgets/parity.json`,
and `../validation-lab/content/checks/` on 2026-12-18.

The practitioner, 2026-12-18: *"If you were a statistician and were to review fieldwork from that perspective where would
you look for strengths and weaknesses?"*, *"Let's write this up as well as an audit under docs/audit pick a filename"*,
and *"You can include validation lab in the review"*.

---

## 1. Scope of the statistical and validation surface audited

Fieldwork's statistical inference spans ten TypeScript modules (`src/`), five Rust WebAssembly kernel modules
(`kernel/src/`), and `78` recorded parity entries in `widgets/parity.json` pinned to `../validation-lab` (commit
`c3c0684691f7`, which holds `76` notebooks under `content/`; the parity entries name `73` distinct ones):

| Surface / step | Primary source files | Estimators & tests currently implemented | Lab checks (`widgets/parity.json`) |
| --- | --- | --- | --- |
| **Design & estimand licensing** | `src/study-design.ts`, `src/study-design-questions.ts`, `src/diagnostic-accuracy.ts` | Seven declared designs gating which `two_by_two` and `regression` estimands exist, how ratios are named, and when `PPV`/`NPV` or causal phrasing is withheld | `70` (via `two_by_two`), `71` (`sample-size`) |
| **Shared interval & quantile substrate** | `src/epi-estimate.ts`, `src/normal-tail.ts`, `kernel/src/lib.rs` | Double-precision normal quantiles (`90%`, `95%`, `99%`), separated `method` vs. `conventionalLabel` + `conventionalLabelSource` | `27`, `30`, `55`, `58`, `70` |
| **Two-by-two tables (crude, stratified, matched, rate)** | `src/two-by-two.ts`, `src/two-by-two-strata.ts`, `src/two-by-two-matched.ts`, `src/two-by-two-rates.ts`, `kernel/src/lib.rs` | Katz log-RR, Wald log-OR, conditional MLE OR, unpooled Wald RD; Pearson, Mantel–Haenszel, Yates, Fisher exact, mid-p exact; MH pooled RR/OR + Woolf/Breslow–Day dispersion (`<= 1,024` strata); McNemar matched pairs; log-normal rate ratio | `27`, `30`, `55`, `58`, `59`, `70` |
| **Rates with a denominator** | `src/rate.ts` | Declared denominator unit & vintage gap; Clopper–Pearson exact CI (`n < 300`) and Wilson score CI (`n >= 300`) for proportions | `57` (point rate only; see `lab-1`) |
| **Descriptive statistics** | `src/descriptive-statistics.ts` | Count, missing count, mean, SD, Type-7 quantiles (`quantile7`), median, IQR, min/max, mode (with ties), category proportions | `72`, `73` |
| **Generalised linear & linear models** | `src/regression.ts`, `kernel/src/glm.rs` | Linear, logistic, and Poisson IRLS (`<= 250,000` rows, `<= 64` columns); R-compatible `model.matrix` treatment coding & cubic B-splines (`bs`); absorbed conditional-Poisson fixed-effect strata; Pearson overdispersion, Newey–West HAC, and profile-likelihood CIs; multi-exposure/lag screening (`fitEachExposure`) | `33`, `37`, `38`, `64` |
| **Meta-analysis of proportions** | `src/pool-estimates.ts`, `kernel/src/pool.rs` | Random-effects logit pooling (Paule–Mandel & DerSimonian–Laird, optional Hartung–Knapp, prediction intervals for `k >= 3`) and exact ML binomial–normal GLMM (`Lin & Chu`); Cochran's *Q*, `I²`, `τ²`, subgroup *Q*-between | `62`, `65` |
| **Spatial autocorrelation** | `src/spatial-autocorrelation.ts`, `kernel/src/moran.rs` | Global Moran's *I* and Anselin Local Moran's *I* (LISA) with Queen contiguity, Assunção–Reis Empirical Bayes rate standardization, and seeded conditional permutation (`999` shuffles) | `63` |
| **Space-time cluster scan** | `src/space-time-scan.ts`, `kernel/src/scan.rs` | Kulldorff space-time permutation scan (`llrOf`, WGS84 geodesic cylinders, seeded `mulberry32` Monte Carlo + Besag–Clifford sequential stopping in `spaceTimeReplay`) | `46` |
| **Temporal aberration, sample size & geomasking** | `kernel/src/surveillance.rs`, `src/sample-size.ts`, `kernel/src/donut.rs` | EARS (`C1`, `C2`, `C3`), Page CUSUM, Roberts EWMA, Noufaily/Farrington flexible quasi-Poisson regression, Stroup historical limits; survey (`designEffect`, FPC) & Kelsey/Fleiss two-group sample size; donut geomasking | `53` (EARS/CUSUM/EWMA only), `71`; **`donut_geomask` uncovered (`lab-4`)** |

---

## 2. Seven statistical and verification strengths rarely seen in applied software

A biostatistician reviewing Fieldwork and `../validation-lab` alongside R, Stata, SAS, or SPSS would highlight
seven places where this stack prevents errors that mainstream packages silently permit:

1. **Estimand-first gating tied to the sampling mechanism (`src/study-design.ts:69-120`, `src/diagnostic-accuracy.ts:38-46`):**
   Mainstream packages treat a 2×2 table or binary regression as context-free numbers, printing a "Risk Ratio" on a
   case-control sample (where `a + b` and `c + d` are investigator-chosen quotas) or `PPV`/`NPV` under two-gate case-control
   enrolment (`DA1.2`). Fieldwork blocks non-identifiable estimands, renames cross-sectional quantities to `prevalence` and
   `prevalence ratio`, tags ecological units as `group`, and refuses epidemiological ratios on bibliometric corpora.
2. **Strict anti-self-grading boundary in the Validation Lab (`../validation-lab/README.md:11-22`, `scripts/lab-source.mjs`):**
   Neither repository imports numerical code from the other; fixtures carry `declaredParameters` and `input` without
   intermediate values, verified by canonical-JSON SHA-256 digests before comparison; tolerances are stated before running;
   and checks execute in both CPython and the browser's Pyodide WASM kernel (`check_09_notebooks_browser.mjs`). That
   architecture has caught real numerical bugs rather than rubber-stamping code: `33-regression` exposed a `4e-6` IRLS
   stopping-tolerance gap in `statsmodels` (`1e-8` vs. `1e-12`) and an unreported separated age stratum (`80+`),
   `63-spatial-autocorrelation` exposed float-rounding tie splits in local permutation p-values and a one-way island bug in
   `libpysal.attach_islands`, and `70-diagnostic-accuracy` caught `z = 1.96` kernel rounding and `300/300 -> 100%` intervals
   mislabelled as Wilson score.
3. **Exact combinatorial permutation oracles where enumerable (`check_63_spatial_autocorrelation.py:28-33`):**
   Rather than comparing Fieldwork's 999 Monte Carlo shuffles only against another noisy 999-draw simulation, Check 63
   enumerates the **exact** permutation distribution whenever `n! <= 200,000` (global) or `C(n-1, k) <= 200,000` (local
   conditional randomization), isolating true Monte Carlo sampling error from tie-handling defects.
4. **Separating true estimator names from legacy software labels (`src/epi-estimate.ts:10-30, 60-87`):**
   Historical tools mislabel Woolf's weighted log-odds dispersion as "Breslow–Day" and round `qnorm(0.975)` to `1.96`.
   Fieldwork records `method` (*the formula actually computed*) separately from `conventionalLabel` and
   `conventionalLabelSource`, and in `src/rate.ts:60-79` displays both `z = 1.96` and exact-quantile Wilson bounds with
   explicit provenance.
5. **Modern small-sample and zero-cell meta-analysis (`src/pool-estimates.ts:15-42`, `kernel/src/pool.rs`):**
   Offering **Paule–Mandel**, **Hartung–Knapp** `t_{k-1}` scaling (floored at `1`), **95% prediction intervals** (withheld
   below `k = 3`), and the **maximum-likelihood binomial–normal GLMM** (`Lin & Chu`, checked against `metafor` in Check 65)
   avoids `+0.5` continuity-correction bias in zero-event AMR and prevalence reviews.
6. **High-dimensional absorbed Poisson strata and ridge refusal (`kernel/src/glm.rs:11-16`, `src/regression.ts:54-56`):**
   Absorbing fixed effects via conditional Poisson likelihood fits 250,000-row, 840-stratum time series in ~2 seconds
   (verified in Check 33 against full dummy-indicator `statsmodels` GLM + 14-lag Newey–West HAC to `< 1e-6`), while marking
   separated categorical levels `unavailable` (`NaN`) rather than printing `10⁸` odds ratios.
7. **Seeded randomization receipts and Empirical Bayes spatial rates (`kernel/src/moran.rs:12-16`,
   `src/space-time-scan.ts:92-96`, `kernel/src/surveillance.rs:8-10`):**
   Monte Carlo p-values record deterministic PRNG seeds in `PROV-O` receipts, Moran's *I* supports Assunção–Reis Empirical
   Bayes rate standardization, and `Detect unusual counts` implements Noufaily (2013) flexible Farrington aberration
   regression (`φ` dispersion + seasonal blocks).

---

## 3. Ten statistical weaknesses in Fieldwork's estimators (`stat-1` to `stat-10`)

Where a biostatistician would push hardest in the application is the gap between **what Study design and prose caveats
diagnose** and **what the variance, interval, and multiplicity formulas actually compute**.

### `stat-1` — Universal i.i.d. / simple-random-sampling variance (`DEFF = 1`) outside time-series GLM
- **Evidence:** `src/sample-size.ts:66,83` uses `designEffect` for planning, and `src/regression.ts:40` offers Pearson
  overdispersion and Newey–West HAC standard errors for time-ordered rows. Everywhere else — `src/two-by-two.ts`,
  `src/descriptive-statistics.ts`, `src/rate.ts`, `src/diagnostic-accuracy.ts`, and logistic/linear `src/regression.ts` —
  point estimates are unweighted and intervals assume `i.i.d.` observations.
- **Statistical hazard:** Field data cluster within households, clinics, villages, and survey `PSU`s. Currently **Study
  design** (`X4.4`, `X6.2`, `G1.4` in `src/study-design-questions.ts`) warns in `Discussion` that naive intervals are too
  narrow, while `Results` still prints those too-narrow SRS 95% intervals.
- **Remedy:** Add cluster-robust sandwich variance (`vcovCL`) to `Regression`, and add survey-design bindings (`weight`,
  `stratum`, `cluster`) with Taylor linearization to `Descriptive statistics` and `Two-by-two table` (`data-2` in
  [data_types_audit.md](data_types_audit.md)).

### `stat-2` — Small-sample, boundary, and count-rate confidence interval gaps
- **Evidence:**
  1. `src/two-by-two.ts:26` uses **unpooled Wald** intervals for risk difference (`RD`).
  2. `src/rate.ts:52-58` and `src/diagnostic-accuracy.ts` report **`100% to 100%`** (zero width) when `k = n >= 300` by
     legacy convention (named honestly after Check 70 caught it, though Wilson's actual 95% lower bound at `300/300` is
     `98.74%`).
  3. `src/rate.ts:109,114` **refuses confidence intervals entirely** when `rateKind === 'ratio'` (person-time or event
     incidence rates).
  4. `src/two-by-two-rates.ts:19-21,47` uses asymptotic **log-normal** rate-ratio intervals only, warning below `5` events
     rather than offering exact conditional binomial intervals.
- **Statistical hazard:** Unpooled Wald `RD` intervals undercover severely in small outbreak tables (`n = 30`–`80` or sparse
  cells) and can overshoot `[-1, +1]`; `100% to 100%` on `300/300` visually implies zero sampling uncertainty; and
  person-time rates in `Rate` lack precision bounds.
- **Remedy:** Offer **Newcombe (hybrid Wilson score)** or **Miettinen–Nurminen** `RD` intervals, print Wilson's lower bound
  beside the `100%` convention at `k = n >= 300`, add **exact Poisson (Garwood) / Byar** intervals for `rateKind === 'ratio'`
  in `Rate`, and add **exact conditional binomial / mid-p** rate-ratio intervals in `two-by-two-rates.ts`.

### `stat-3` — Uncontrolled multiplicity in Local Moran's *I* (LISA) maps and multi-exposure screening
- **Evidence:** `src/spatial-autocorrelation.ts:24` classifies every polygon at marginal `SIGNIFICANCE = 0.05`, and
  `fitEachExposure` (`src/regression.ts:453`) screens arbitrary exposure or lag lists at unadjusted `level` (95%).
- **Statistical hazard:** On a 200-district map under complete spatial randomness, marginal `α = 0.05` flags ~10 false LISA
  clusters on average (Anselin 1995), and screening 30 exposures yields ~1.5 false positives by chance.
- **Remedy:** Add multiplicity options (`none` [exploratory], **Benjamini–Hochberg FDR**, **Holm–Bonferroni**) to `Spatial
  autocorrelation` (allowing `9,999` shuffles when `m` is large, since `999` shuffles floors pseudo-`p` at `0.001`), and
  report test counts and `q`-values on `fitEachExposure` screens.
- *(Corrected 2026-12-19, when `stat-3` was taken up. The multiplicity is unadjusted but not uncontrolled in silence.
  The LISA sentence says "of N areas tested one by one; about X would be labelled by chance alone", and the screening
  sentence ends "none adjusted for the number of comparisons". Experiment 161 recorded it as a limitation, stated.
  What stands: no adjustment is offered, in either place.)*

### `stat-4` — The "Table 2 Fallacy" in multivariable `Regression` presentation
- **Evidence:** `regressionTable` (`src/regression.ts:342`) prints primary `exposure` ratios and all `adjust` confounder
  ratios in one uniform table.
- **Statistical hazard:** Adjustment covariates' mutually adjusted coefficients do not estimate their own total causal
  effects (Westreich & Greenland 2013), yet uniform presentation invites equal causal reading.
- **Remedy:** Separate the target exposure row(s) from adjustment covariates in `regressionTable` with an explicit caption.

### `stat-5` — Poisson equidispersion default (`errors: 'model'`) and missing interaction terms in `Regression`
- **Evidence:** `src/regression.ts:9,40` defaults `errors` to `'model'` (`Var(Y) = μ`) and omits `exposure × modifier`
  interaction terms.
- **Statistical hazard:** Overdispersed disease counts (`dispersion = 4`) make naive `'model'` Poisson SEs 2× too small;
  omitting interaction terms blocks regression tests of effect modification.
- **Remedy:** Warn loudly (or prompt `'overdispersed'`) whenever Poisson `dispersion > 1.5`, consider a **Negative Binomial
  (NB2)** option, and support a declared `exposure × modifier` interaction term.
- *(Checked 2026-12-19, when `stat-5` was taken up. The hazard is as stated: with Wald or likelihood-ratio intervals
  the Pearson dispersion was computed and shown nowhere. `Regression` 0.12.0 states it after the sentence and records
  it in the receipt, with no threshold. The flag at 1.5, a negative binomial family and the interaction term wait on
  the practitioner.)*

### `stat-6` — Thin regression diagnostics, collinearity checks, and spatial residual tests
- **Evidence:** `src/regression.ts:66,571` outputs `loglik`, `dispersion`, `residualDf`, and row residuals without `VIF` /
  condition-number warnings, Cook's distance / leverage flags, or spatial residual checks.
- **Remedy:** Report `VIF` from `INFO_INVERSE`, include standardized deviance residuals and Cook's `D_i` in
  `rowsWithResiduals`, and allow piping polygon-level residuals directly into `Spatial autocorrelation`.

### `stat-7` — No censoring, truncation, survival, or reporting-delay nowcasting estimators
- **Evidence:** **Study design** (`C1`–`C4`, `S4`, `BIB3.2`) diagnoses left truncation, variable follow-up, right censoring,
  and reporting-delay right truncation, while no step computes survival curves, `<LOD` censored summaries, or delay-adjusted
  counts. *(Confirmed 2026-12-18 by a second reader: `src/` and `kernel/src/` hold no Kaplan–Meier, log-rank, censoring or
  nowcasting estimator — the only matches for "survival" are a chi-square survival probability in `kernel/src/lib.rs:438`
  and a word in a verb list. The gap is sharper than the finding states: **Study design** does not merely diagnose the
  condition, it tells the practitioner what to use instead. Option `C2.2` reads "Person-time or survival methods; give
  risk at a named horizon" (`src/study-design-questions.ts:152`) — so the design layer prescribes a method Fieldwork
  cannot run, and the practitioner is sent elsewhere with no step named.)*
- **Remedy:** Add Kaplan–Meier / log-rank / person-time (`data-1`), `<LOD` left-censored summaries (`data-5`), and trailing
  incomplete-period handling in `Cases by period` (`0.234` item 4).

### `stat-8` — Complete-case deletion without missing-data sensitivity bounds
- **Evidence:** `src/regression.ts:64` and `src/two-by-two-strata.ts:18` count dropped rows accurately, and **Study design**
  `C3.3` notes *"Sensitivity bounds needed"*, without computing bounds.
- **Remedy:** Offer deterministic **Manski extreme-case bounds** and tipping-point counts on `Two-by-two table` and
  `Descriptive statistics` when exposure or outcome cells are missing.

### `stat-9` — Silent nearest-neighbour wiring of islands in Moran's *I* and unstandardized age structure
- **Evidence:** `kernel/src/moran.rs:5-6` connects every island to its nearest polygon (`w_ij = 1.0` after row
  standardization), and `src/rate.ts` lacks direct or indirect (`SMR`) age standardization.
- **Remedy:** Expose an explicit island rule (`exclude` vs. `nearest`, named in the receipt) in `Spatial autocorrelation`,
  and add direct/indirect age standardization to `Rate with a denominator`.
- *(Corrected 2026-12-19, when `stat-9` was taken up. The wiring is not silent, and was not when this was written. Since
  `Spatial autocorrelation` 0.1.0 (2026-12-08), four places state it: the result sentence names each island and says
  it was given the nearest by centroid; the receipt carries `fw:neighbourRule` and `fw:islandCount`; the method says it;
  the manual page says it. Experiment 247 records the rule as set for 0.219, and lab check 63 tests it, two near islands
  included. What stands is narrower: the rule is fixed, with no choice to leave islands out.)*

### `stat-10` — Meta-analysis (`Pool estimates`) restricted to single proportions
- **Evidence:** `src/pool-estimates.ts` pools `events / total` only.
- **Remedy:** Add two-arm `(a, b, c, d)` and pre-computed `(log_effect, se)` comparative pooling (`log-OR`, `log-RR`,
  `log-HR`, mean differences) with REML `τ²` and leave-one-out influence tables.

---

## 4. Six statistical and verification gaps in the Validation Lab (`lab-1` to `lab-6`)

Auditing `../validation-lab/content/checks/` and running `node scripts/validate-parity.mjs --lab ../validation-lab` against
pinned commit `c3c0684691f7` surfaces six gaps in the verification layer itself:

### `lab-1` — Major statistical sub-engines added after initial checks remain unverified in the Lab
- **Evidence:**
  1. **`detect_unusual_counts` (`Check 53`, covering `0.3.0`; current widget is `0.5.1`, 8 releases ahead):**
     `check_53_detect_unusual_counts.py:33-34` states *"Nor does it check a seasonal baseline (Farrington), which Fieldwork
     does not have."* Since `2026-12-02`, `kernel/src/surveillance.rs` (`881` lines of Rust) **does** implement both
     **Noufaily/Farrington flexible quasi-Poisson IRLS** (`φ` dispersion, `2/3` power transform, Anscombe residuals, 10
     seasonal blocks) and **Stroup CDC historical limits** — neither has a Validation Lab check.
  2. **`rate` (`Check 57`, covering `0.8.1`; current widget is `0.9.0`):** `check_57_rate.py:5` states *"No interval is
     reported, so the reference is a pandas group-by"*, leaving `src/rate.ts`'s `interval: true` Clopper–Pearson / Wilson /
     exact-quantile branch unverified on `Rate` itself.
- **Remedy:** Add a `Check 53b` (or expand `Check 53`) comparing Fieldwork's Farrington flexible and Historical Limits
  outputs directly against R's `surveillance::farringtonFlexible` and `surveillance::algo.cdc`, and update `Check 57` to
  verify `Rate`'s proportion intervals across `n < 300`, `n >= 300`, and `k = n`.

### `lab-2` — Custom `numpy` re-implementations where third-party reference packages exist
- **Evidence:** `../validation-lab/README.md:262-264` states the Lab's core rule: a hand-written routine in the Lab is
  *"one more hand-written implementation set against Fieldwork's rather than one by other authors, which is what the
  libraries are there for."* However:
  - **`Check 46` (`check_46_space_time_scan.py:8`):** Re-implements Kulldorff's space-time permutation scan in `numpy`
    rather than comparing against an external package (such as R's `scanstatistics::scan_pb_poisson` / `rsatscan`).
  - **`Check 53` (`check_53_detect_unusual_counts.py:16`):** Re-implements EARS, CUSUM, and EWMA in `numpy` (comparing only
    one 40-day series against frozen R values embedded in the fixture).
  - **`Check 62` (`check_62_pool_estimates.py:21-26`):** Uses `statsmodels` `combine_effects` for DerSimonian–Laird, while
    hand-writing Paule–Mandel root-finding, the Hartung–Knapp floor at `1`, the `t_{k-2}` prediction interval, `I²`, and
    between-group *Q* in Python — all quantities that R's `metafor::rma` + `predict.rma` compute independently by another
    author.
- **Remedy:** Add R helper scripts (`check_53_surveillance.R` using `surveillance`, `check_62_metafor.R` using `metafor`,
  and `check_46_scanstatistics.R` using `scanstatistics`) alongside the Python checks, matching the dual-oracle pattern of
  Checks `70`, `71`, `76`, `77`, and `78`.

### `lab-3` — All six live R reference oracles skip silently (`not available`) in GitHub Actions CI
- **Evidence:** Six checks (`58`, `70`, `71`, `72`, `76`, `77`) invoke `Rscript` (`epiR`, base R, `ape`), and Check `65`
  reads a pre-saved `check_65_metafor.json` file because `../validation-lab/.github/workflows/pages.yml` installs Python
  `3.12` and Node `22` **without R** (`../validation-lab/README.md:85-88`). When `Rscript` is absent, helpers exit with
  status `3` and record `"not available"` without failing.
- **Statistical hazard:** Now that `pages.yml` gates pull requests on `validation-lab` (PR #15), any regression that breaks
  agreement with `epiR`, `ape`, or base R while agreeing with a Python formula passes CI completely unseen.
- **Remedy:** Install R and the pinned CRAN packages (`epiR`, `ape`, `metafor`, `surveillance`, `jsonlite`) in
  `validation-lab/.github/workflows/pages.yml` (cached via `r-lib/actions/setup-r`) and fail CI if an R helper returns
  `"not available"` on the CPython runner.

### `lab-4` — Parity currency drift (`51` of `78` entries sit behind `currentVersion`, `67` carry no `computation` digest) and `donut_geomask` has no Lab check
- **Evidence:** Running `validate-parity.mjs --lab ../validation-lab` on 2026-12-18 reports:
  - **`51` of `78` entries** sit `1` to `36` widget releases behind `currentVersion` (including `regression` Checks `33`,
    `37`, `38` at `0.9.0` vs. `0.11.3`, and `two_by_two` Checks `27`, `30`, `55`, `58`, `59` at `0.8.3`–`0.9.1` vs.
    `0.10.0`), while **`2` entries** (`69` and `70`) report `computation-changed`.
  - Separately, **`67` of `78` entries** carry no `computation` digest at all: only `11` have the field. *(Corrected
    2026-12-18 by a second reader. The first draft gave one figure, `51`, for both conditions. They are different
    conditions with different counts: `51` is the validator's "N releases since" line, and `67` is the absence of a
    digest. Being behind `currentVersion` and having no digest recorded are not the same drift.)*
  - **`20` of `65` live widgets** have no parity entry; while most are pure inputs or outputs, **`donut_geomask` (`Move
    points in a donut`, `kernel/src/donut.rs`)** is a stochastic spatial-privacy transformation whose annulus distance
    bounds `[r_min, r_max]`, angular/radial distribution, and *k*-anonymity displacement guarantees have **zero Validation
    Lab verification**.
- **Remedy:** Add a Validation Lab check for `donut_geomask` (verifying hard inner/outer geodesic bounds, zero identity
  leaks, and distributional uniformity via Kolmogorov–Smirnov / chi-square goodness-of-fit in `scipy.stats`), and backfill
  `computation.sha256` digests as statistical fixtures are refreshed.

### `lab-5` — Worked-example "happy-path" fixtures vs. adversarial numerical conditioning and null p-value calibration
- **Evidence:** Most statistical Lab checks run on one or two real worked-example fixtures (Snow, Hagelloch, Salmonella
  Germany, NYC ozone) and, for stochastic permutation methods (`Check 46` and `Check 63`), compare **one seed** within a
  `3`–`4 SE` band (`|p_fw - p_ref| <= 4 * sqrt(p(1-p)/999) + 0.002`).
- **Statistical hazard:**
  1. Real worked examples rarely exercise **ill-conditioned numerical corner cases**: near-collinear GLM columns
     (`cond(X'WX) > 10¹⁰`), extreme Poisson offsets (`10⁻⁶` vs. `10⁸`), huge counts (`10⁸`+) prone to catastrophic
     cancellation in variance formulas, or `1,000+` sparse strata in Mantel–Haenszel.
  2. Testing one PRNG seed within `4 SE` confirms two streams estimate a similar number on one dataset, whereas subtle bugs
     in **Besag–Clifford sequential Monte Carlo stopping** (`STOP_AFTER = 50` in `src/space-time-scan.ts:53`) or
     permutation sampling without replacement only show up as **non-uniform p-values under `H₀`** (e.g. `P(p <= 0.05) != 0.05`).
- **Remedy:** Add synthetic adversarial stress fixtures for `glm.rs`, `pool.rs`, and `two-by-two`, and add a null-calibration
  check (200–500 synthetic `H₀` realizations verifying `p ~ Uniform(0, 1)` via `scipy.stats.kstest` for `space_time_scan`
  replay and `moran.rs`).

### `lab-6` — Live external Zenodo range-request dependency in `Check 33` skips Pyodide and couples CI to network uptime
- **Evidence:** `check_33_regression.py:9-11, 62-63` fetches the NYC asthma dataset from Zenodo via HTTP range requests at
  runtime and raises `ImportError` under Pyodide (`README.md:257`).
- **Hazard:** First, if Zenodo throttles or blips during `validation-lab`'s 37-minute PR check, unrelated notebook PRs fail.
  Second, **Poisson IRLS + 840 absorbed strata + 14-lag Newey–West HAC standard errors never run in the browser Pyodide
  kernel**, even though a compact synthetic 2,000-row, 200-stratum autocorrelated count fixture committed directly in
  `content/fixtures/` would verify the exact same estimator offline in both CPython and Pyodide.
- **Remedy:** Keep the published NYC Zenodo reproduction for CPython (with local/CI cache fallback) and add a committed
  synthetic multi-stratum Poisson + HAC fixture that runs offline in both CPython and Pyodide.
- **Built 2026-12-23 (offline half):** lab check 88, 2,000 synthetic days, 200 strata, HAC at 14 and 3 lags, agrees in
  CPython and Pyodide (validation-lab #30). It found that a dropped stratum's rows keep their place in Fieldwork's HAC
  sum, which statsmodels' fit removes; now declared. The CI cache of the New York counts is declined (the
  practitioner, 2026-12-23: *"no CI cache for New York"*): they are all rights reserved, so check 33 keeps fetching them
  at run time and check 88 is the offline check. Closed.

---

## 5. Prioritized roadmap across Fieldwork and the Validation Lab

| Priority & ID | Layer | Vulnerability | Recommended action | Reference oracle |
| --- | --- | --- | --- | --- |
| **1 · `lab-1` & `lab-3`** | Validation Lab | Farrington flexible, Historical Limits, & `Rate` CIs unchecked in Lab; 6 R checks skipped in CI | Expand Check 53 (against R `surveillance`) & Check 57 (intervals); install R + `epiR`/`surveillance`/`metafor`/`ape` in `validation-lab` `pages.yml` | R `surveillance 1.25+`, `epiR`, `metafor`, `scipy` |
| **2 · `stat-2`** | Fieldwork Kernel | Unpooled Wald `RD` CIs; `300/300 -> 100%` without Wilson bound; no Poisson `Rate` CIs; asymptotic `<5`-event rate-ratio CIs | Add Newcombe `RD` CI; show Wilson lower bound beside `100%` convention; add Garwood/Byar Poisson `Rate` CIs & exact binomial rate-ratio CIs | R `epiR::epi.2by2`, `DescTools::BinomDiffCI`, `scipy.stats` |
| **3 · `stat-3`** | Fieldwork Epi | Unadjusted `p <= 0.05` across all LISA polygons and `fitEachExposure` screens | Add Benjamini–Hochberg FDR / Holm options (and `9,999`-shuffle option) to LISA; show test count & `q`-values on exposure screens | `statsmodels.stats.multitest`, `esda.Moran_Local` |
| **4 · `stat-5` & `stat-4`** | Fieldwork GLM | Silent Poisson equidispersion default (`errors: 'model'`), missing interactions, and "Table 2 Fallacy" layout | Flag `dispersion > 1.5` (prompt `'overdispersed'` / NB2), allow `exposure × modifier` interaction, and separate exposure vs. confounder rows | `statsmodels` GLM / NB2, R `glm` / `MASS::glm.nb` |
| **5 · `lab-2`, `lab-4`, `lab-6`** | Validation Lab | Custom `numpy` checks in `46`/`53`/`62`; `donut_geomask` unchecked; `Check 33` live Zenodo fetch skips Pyodide | Add R `metafor`/`scanstatistics` helpers, add `Check 79` for `donut_geomask`, and commit an offline synthetic stratified-HAC fixture for Pyodide | R `metafor`, `scanstatistics`, `pyproj.Geod` + `scipy.stats.kstest` |
| **6 · `stat-1`** | Fieldwork Epi/GLM | Universal `DEFF = 1` / `i.i.d.` variance on clustered & survey-weighted field data (`X4`, `X6`, `G1`) | Add cluster-robust sandwich `vcovCL` to `Regression` and survey `weight / stratum / PSU` variance to `Descriptive statistics` & `Two-by-two` | R `sandwich::vcovCL`, R `survey`, Python `samplics` |
| **7 · `stat-8` & `lab-5`** | Both | No missing-data sensitivity bounds (`C3.3`); few adversarial ill-conditioned or null-calibration (`U(0,1)`) Lab fixtures | Add Manski bounds on `Two-by-two` / `Descriptive statistics`; add collinearity/extreme-count & Besag–Clifford `H₀` uniformity checks in Lab | Closed-form bounds & `scipy.stats.kstest` over `H₀` draws |
| **8 · `stat-9`, `stat-6`, `stat-10`, `stat-7`** | Fieldwork Epi/GLM | Silent island nearest-neighbour weights & no age standardization; missing `VIF`/Cook's `D_i`; proportion-only pooling; no survival/`<LOD`/nowcast | Explicit island policy + age-standardized `Rate`; `VIF`/Cook's `D_i` + residual Moran's *I*; comparative `Pool estimates`; survival & `<LOD` steps | `libpysal`, `epiR::epi.directadj`, `car::vif`, `metafor::rma`, `lifelines`, `NADA` |
