# The Validation Lab's R oracles, retired

_Created 2026-12-18 · Updated 2026-12-19_

**2026-12-19.** Nine of the Validation Lab's 76 checks asked an R package for a second opinion. All nine now validate
in Python alone. The nine `.R` helpers, the one recorded figures file and every live `Rscript` call are gone from
`validation-lab`, and PR #18 — which had just added an R install and an oracle gate to the lab's CI — was closed
unmerged. One held R figure the retirement missed, in a fixture rather than a check, is recorded
[below](#one-r-figure-the-retirement-missed).

This is an audit result, not an experiment: nothing new was built, and the finding is about what the lab was already
doing.

## What was there

| check | package | asked for |
| --- | --- | --- |
| 58 | `epiR`, `metafor` | Mantel-Haenszel risk ratio and interval; Breslow-Day with and without Tarone |
| 65 | `metafor` (figures held in a JSON) | `rma.glmm(measure = "PLO", method = "ML")`, the binomial-normal fit |
| 70 | `epiR` | `epi.tests(method = "exact")`, exact intervals for se, sp, ppv, npv |
| 71 | `epiR` | `epi.sssimpleestb`, `epi.sscohortc`, `epi.sscc`, unrounded sample sizes |
| 72, 73 | base R through `jsonlite` | `mean`, `sd`, `median`, `quantile(type = 7)`, `min`, `max`, `table` |
| 76 | `ape` | `dist.dna`, TN93 and p-distance |
| 77 | `ape` | `read.tree`, tip count, node total, rootedness, branch lengths, root-to-tip |
| 78 | `bibliometrix` | `biblioAnalysis`, each author's works counted whole and shared out |

## Why they went

The lab's README has said since it was written that it recomputes Fieldwork's results **in Python**, and
`check_65_metafor.py` stated the working rule: *"the lab runs Python, so metafor's figures are held, with the versions
that made them."* The nine live arms contradicted a rule the repository had already written down. Three findings
settled what to do about it.

**1. No check needed R.** Every one of the nine already computed the same quantities in Python. Where no library
offered a quantity, the check wrote it from the published source — TN93 from Tamura and Nei (1993) in 76, the
Mantel-Haenszel risk ratio's variance from Greenland and Robins (1985) in 58, Kish, Kelsey and Fleiss in 71, Wilson
(1927) in 70. A formula written from its source is a *stronger* independent reading than a second package, because it
can catch a slip the package shares. R was the third or fourth opinion everywhere and the reference nowhere. Check 58
labels its R criterion "More opinions"; check 65's criteria already anticipated `metafor` stopping short of the
maximum while `scipy` and Fieldwork agreed, which is to say `scipy` was the better of its two references on that model.

**2. No reader ever saw an R answer.** The lab publishes to a JupyterLite browser kernel, which cannot spawn a
subprocess. Every arm opened with `if sys.platform == "emscripten"` and returned *the browser kernel has no R*. The
oracle existed for CI and for a maintainer's laptop, and for nobody who opened the published site.

**3. Putting R in the browser is possible, and the price is wrong for this audience.** Measured on 2026-12-19 against
r-wasm's WebAssembly repository, which carries 25,761 packages:

| oracle | packages in its closure | download |
| --- | ---: | ---: |
| `jsonlite` | 1 | 1.0 MB |
| `ape` | 5 | 6.9 MB |
| `metafor` | 9 | 13.2 MB |
| `epiR` | 78 | 93.9 MB |
| `bibliometrix` | 194 | 190.3 MB |
| all five | 215 | **226.3 MB** |

webR's runtime adds about 11.6 MB (`R.bin.wasm` 5.6, `R.bin.data` 5.1, loader 0.9). The native stacks that broke this
lab's CI install three times — `sf` for `epiR`, `igraph` for `bibliometrix` — are solved upstream, so the obstacle is
not feasibility. Two things decide it: `bibliometrix` **cannot** be installed at all, its `pubmedR` and `rentrez`
dependencies needing an `XML` build the repository lists but does not serve (`AccessDenied`); and 94 MB to see
`epiR`'s confidence interval is not a price to ask a reader on a poor connection, which is the reader this is built
for. For comparison, the whole Fieldwork application precaches 26.1 MB.

## What R established, which is kept

Each package's agreement, version and findings are recorded [below](#the-record-each-check-carried), check by check;
the lab's notebooks no longer carry them. Two of those findings are why asking was worth it:

- **`epiR` found a defect in Fieldwork.** Check 71's first run, 2026-12-15: Fieldwork rounded a survey's
  population-corrected sample size to the nearest whole number, as the program its formulas came from does. At 99.99%
  that gave 1,511 for 1,511.38 — one fewer than the margin needs. `epiR` gave 1,512. Fieldwork now rounds up once, at
  the end.
- **`metafor` showed its own limits, which is also evidence.** On check 65's west group, with tau² near 12, its
  7-node quadrature stopped 4e-5 short of the maximum in log likelihood (tau² 12.08 against 12.17 from `scipy` and
  Fieldwork), and it could not fit four identical studies at all. That is how the lab came to treat `scipy` as the
  reference on this model.

## What was given up, which is also written down

Check 58 lost two readings that Python does not replace. Both limits are stated, without naming R, in that notebook's
*What this does not show*, with the fault that now passes:

- **`epiR` was the only reading of Greenland and Robins' variance by a different route.** `metafor` uses the same
  variance, so it never guarded against a shared misreading; `epiR` did, on the three of five cases it could answer.
  Nothing guards against it now.
- **`metafor` was the only reading of Breslow-Day's stratum rule that was not by construction.** The rule was written
  in the check and Fieldwork adopted it, and `statsmodels` is given only the strata the rule keeps — so that
  comparison tests the arithmetic and not the rule. Mis-counting Breslow-Day's degrees of freedom was caught by
  `metafor` and now passes. The rule rests on the SAS/STAT User's Guide and on `metafor`'s code as read on 2026-12-13.

Both figures are still checked twice for arithmetic. It is the *rule*, and one route to the variance, that are no
longer corroborated. Neither was visible to a reader of the published notebook in any case.

## A defect found while retiring them, worth keeping on the record

Reviewing PR #18 turned up a silent-failure gap in three checks: `76`, `77` and `78` reported `agrees: True` when
their R helper failed **at run time** after the package had loaded. `check_78_fractional_shares.py` mapped every
non-zero exit to `"not available"`, and `76` and `77` skipped a `"failed"` status the same way they skipped an absent
package. Measured before the retirement: with `stop()` injected into `r_genetic_distance.R`, `r_phylo_tree.R` and
`bibliometrix_author_shares.R`, all three checks passed green; with a `"failed"` status made to count against
agreement, all three went to `agrees: False`. The arms are gone, so the defect is moot, but the principle is not —
**absent is no finding, broken is one** — and it carries to any held or recorded figure: a missing one is a reported
figure, never a silent pass.

## One R figure the retirement missed

**Found the same day, by the charter gate, not by the search that made the table above.** That search read
`content/checks/`, where every R arm lived. It did not read `content/fixtures/`, and one fixture carries R's answer
itself: `detect-unusual-counts-001.json` holds an `rReference` section with R's figures for the made-up-40 series,
from `surveillance` 1.25.0 on R 4.4.1, run 2026-11-21. Check 53 reads them in its fifth comparison, as a third reading
of the same days beside its own recomputation and the paper's method: EARS C1 and C2 thresholds within 1e-6 and
CUSUM's the same, with C3 reported and not judged.

It surfaced because the gate gained a rule that a fixture carries declared sections only, and `rReference` is not one.

It breaks no Python-only rule: the figures are held, not run, so a reader of the published site does see them. But
it is the same thing check 65's held metafor figures were, and those were removed as part of this retirement. So the
two are now treated differently for no reason but where each was stored. The gate listed it as a dated gap, and the
choice was the practitioner's.

**Retired the same day.** The practitioner: "There should be no more R lingering for cleaner validation set up." The
fifth comparison is gone from check 53, and its fixture was re-exported from Fieldwork's current exporter, which no
longer writes `rReference`. Re-exporting moved the fixture from Detect unusual counts release 0.3.0 to 0.5.1 as well,
with a `computation` digest; thresholds moved by about 5e-9 relative, Fieldwork's normal quantile now being exact,
and all 24 runs agree. Release 0.5.1 has three seasonal methods the fixture does not run, Farrington flexible, its
Noufaily settings and the CDC's historical limits, and the check now says so where it had said Fieldwork had none.

## The second pass: no R left in the lab

The retirement left R in the lab as dated history: a paragraph per check, an entry per notebook, a long note in
`requirements-checks.txt`. On the practitioner's instruction above, that history moved here and the lab now describes
only what it computes. The sweep read fixtures and results as well as checks and notebooks, and found three things that
were not history but false:

- **Notebook 76 still listed `ape::dist.dna` among its comparisons** — a criterion a reader was told was checked, and
  was not.
- **Check 76 still built an `ape` entry into its environment record**, from a variable that could no longer be set.
- **Check 77's comments and recorded strings still said `ape` answered the rootedness criterion.** It is read from the
  root's own degree.

Conventions once named by their R function are now named by their method or source: Hyndman and Fan's type 7 for the
quartiles, the exact normal quantile, a profile-likelihood interval, a cubic B-spline basis (the last re-exported in
`regression-linear-001`, release 0.11.0 to 0.11.3, its figures unchanged). Check 58's degrees-of-freedom rule had
`metafor`'s code as its only stated basis; it now says the count is the check's own choice, which no open published
source was found to state, and the reading of `metafor`'s code is recorded below.

**Left in place, on purpose:**

- **Where data came from.** Hagelloch and MERS come from the R package `outbreaks`, the endometrial data from `Epi`.
  That is provenance, and removing it would misstate the source.
- **Check 33's comparison with the NYC paper's archived result.** It reproduces a published result, whatever software
  the authors used; the lab's prose no longer says "R", but the fixture's key `authorsArchivedR` is Fieldwork's and
  needs the NYC data package to re-export.
- **Fieldwork's own unit test** holds the 40 made-up days to `surveillance`'s figures, in
  `tests/fixtures/aberration-r-surveillance.json`. That is Fieldwork's test suite, not the lab; the exporter now
  takes only the series' counts from it.

The lab's gate also gained a rule from this: a listed gap that no longer occurs fails the build, because left in place
it would let the thing it listed come back without anyone deciding it may. `rReference`'s entry was its first case.

## The record each check carried

What each R package agreed on and found, moved here from the lab's checks and notebooks on 2026-12-19.

| check | package, version | asked | recorded |
| --- | --- | --- | --- |
| 53 | `surveillance` 1.25.0, R 4.4.1, run 2026-11-21, figures held in the fixture | EARS C1, C2, C3 and CUSUM on the 40 made-up days | C1, C2 and CUSUM: identical thresholds and signal days. C3 differed on the first day of the rise, because R leaves the current day out of C3 and Hutwagner (2003) counts it. |
| 58 | `epiR` 2.0.91, `metafor` 4.8.0, each given every stratum with no rule | Mantel-Haenszel risk ratio and interval; `metafor` also Breslow-Day with and without Tarone | Both agreed on Oswego, 5.73 (1.99 to 16.51), Salmonella, 4.70 (2.49 to 8.89), and the three strata of counts. `metafor` also on MERS, 1.97 (0.77 to 5.00), and the stratum where everyone is a case, 1.22 (0.91 to 1.62). |
| 65 | `metafor` 4.8.0 `rma.glmm(measure = "PLO", method = "ML")`, through `lme4` 2.0.1, R 4.4.1, figures held | the binomial-normal fit, within 1e-4 relative | Agreed on every case it could fit. Pooled logit 4e-6 from Fieldwork's, at a log likelihood 1.1e-10 lower; standard error 4e-5 below scipy's. |
| 70 | `epiR` 2.0.91 `epi.tests(method = "exact")` | every exact interval, within 1e-6 relative | Agreed on every one. |
| 71 | `epiR` 2.0.91 `epi.sssimpleestb`, `epi.sscohortc`, `epi.sscc` | unrounded sizes, within 1e-9 relative | Agreed on every case, bar the design differences below. |
| 72, 73 | base R through `jsonlite` | `mean`, `sd`, `median`, `quantile(type = 7)`, `min`, `max`, `table` | Agreed on every figure; 73 through 72's helper. numpy's "linear" quantile *is* type 7, so on the quartiles the two shared an estimator. |
| 76 | `ape` 5.8.1 `dist.dna` | TN93 and p-distance on the five canonical-ACGT cases, masked columns deleted first | Agreed on all five, largest difference 2.2e-9; 1,302 sites for the unmasked drug-resistance pair and 1,173 masked, the mask's 129 positions removed. Never asked the three ambiguity cases or the gapped cluster. |
| 77 | `ape` 5.8.1 `read.tree` | tip count, node total, rootedness, branch lengths, root-to-tip, on three Newick trees | Agreed on all five quantities for all three; its own `is.rooted` called the trifurcating tree unrooted and the cladogram rooted. Like Bio.Phylo, it kept the underscore in tip labels. |
| 78 | `bibliometrix` 5.2.1 `biblioAnalysis` | each author's works, counted whole and shared out (`Authors`, `AuthorsFrac`) | The same digest over all 130,010 authors. Never asked the countries: its country tally counts the corresponding author's country, a different quantity. Its arm took about 100 of the check's 104 seconds. |

**What the packages found, beyond agreeing:**

- **Check 58: `epiR` stopped with an error on two cases**, MERS and the stratum where everyone is a case:
  `epi.2by2 -> zRRkoopman -> uniroot`, "missing value where TRUE/FALSE needed". It works out each stratum's own
  interval before the Mantel-Haenszel one, and that step fails on a stratum with nobody without the disease. Until
  2026-12-13 the check reported this as "not available", the words it used when R was not installed; the
  lab-checks-hardening audit caught it, and absent-is-not-broken was the result.
- **Check 58: `metafor` read the Breslow-Day stratum rule independently.** Given all eight of MERS's age classes, it
  kept five and gave 1.93, p 0.75, the same as Fieldwork. A planted fault counting 7 degrees of freedom (p 0.96)
  diverged against `metafor` alone; it now passes. `metafor`'s `rma.mh`, read in its code on 2026-12-13, sets aside
  the strata with a zero row or column and counts only those kept in the degrees of freedom — the basis of the
  check's choice.
- **Check 65: `metafor` fell short where the variance was large**, in the west group (one study 60 events of 60, tau²
  about 12): its 7-node quadrature stopped 4e-5 short of the maximum in log likelihood, tau² 12.08 against 12.17 from
  scipy and Fieldwork. It could not fit four identical studies at all ("Cannot fit ML model"), where both give tau²
  0. The criteria had carried a standing allowance for it.
- **Check 71: `epiR` found the rounding defect** (2026-12-15), 1,512 where Fieldwork gave 1,511 for 1,511.38 at
  99.99%. It also differs from the formulas checked by design, recorded rather than counted: it rounds the second
  group up and multiplies by the ratio, where Fieldwork rounds each group; `epi.sscc` weights the controls' variance by
  the ratio where Fleiss, Levin and Paik weight the cases' (at four controls a case, 176 cases against Fleiss's 211,
  statsmodels agreeing with Fleiss); and `epi.sssimpleestb` corrects with N - 1 (Cochran) where Kish has N, the
  largest unrounded gap 0.24 in a population of 500.

## What this does not establish

That Python's libraries are correct. Agreement means two implementations give the same numbers on these fixtures; it
does not make either right, and nine fewer opinions is nine fewer chances to catch a shared error. What the retirement
rests on is that R's opinions were never the ones deciding a check, were never visible to a reader, and in seven of
nine cases duplicated a Python library of equal standing rather than a formula read from its source.

Nothing here was re-measured against the R packages after they were removed; the agreements recorded in the notebooks
are as last run, at `epiR` 2.0.91, `metafor` 4.8.0, `lme4` 2.0.1, `ape` 5.8.1, `bibliometrix` 5.2.1 and `jsonlite`
2.0.0 under R 4.4.1.
