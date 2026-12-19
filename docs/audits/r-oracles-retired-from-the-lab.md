# The Validation Lab's R oracles, retired

_Created 2026-12-19 · Updated 2026-12-19_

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

Each notebook that asked a package now carries a dated record of what it agreed on and at which version. Two of those
are why asking was worth it:

- **`epiR` found a defect in Fieldwork.** Check 71's first run, 2026-12-15: Fieldwork rounded a survey's
  population-corrected sample size to the nearest whole number, as the program its formulas came from does. At 99.99%
  that gave 1,511 for 1,511.38 — one fewer than the margin needs. `epiR` gave 1,512. Fieldwork now rounds up once, at
  the end.
- **`metafor` showed its own limits, which is also evidence.** On check 65's west group, with tau² near 12, its
  7-node quadrature stopped 4e-5 short of the maximum in log likelihood (tau² 12.08 against 12.17 from `scipy` and
  Fieldwork), and it could not fit four identical studies at all. That is how the lab came to treat `scipy` as the
  reference on this model.

## What was given up, which is also written down

Check 58 lost two readings that Python does not replace. Both are recorded in that notebook's *What this does not
show*, with the fault that now passes:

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
two are now treated differently for no reason but where each was stored. The gate lists it as a dated gap, and the
choice is the practitioner's: retire check 53's fifth comparison as check 65's was, or declare held figures a fixture
section that carries the versions that made them.

## What this does not establish

That Python's libraries are correct. Agreement means two implementations give the same numbers on these fixtures; it
does not make either right, and nine fewer opinions is nine fewer chances to catch a shared error. What the retirement
rests on is that R's opinions were never the ones deciding a check, were never visible to a reader, and in seven of
nine cases duplicated a Python library of equal standing rather than a formula read from its source.

Nothing here was re-measured against the R packages after they were removed; the agreements recorded in the notebooks
are as last run, at `epiR` 2.0.91, `metafor` 4.8.0, `lme4` 2.0.1, `ape` 5.8.1, `bibliometrix` 5.2.1 and `jsonlite`
2.0.0 under R 4.4.1.
