# Planned epidemiology enhancements, audited

_Created 2026-12-01 · Updated 2026-12-01_

**Status:** an audit, not a plan. It finds what was planned and not done, what reads as open and is done, and what was
planned twice; the batches from 0.211 (TODO, "The batches from 0.211") are where the open items went.

## Why this exists

The practitioner, 2026-12-01: *"I also want to find out if there are any more epidemiology enhancements we planned for
in the past. It's been a while. So this is an audit."* Then: *"Let's plan to distribute these in batches."*

## How it was read

Read-only, at fieldwork-batch 18485f21 (2026-12-01): TODO.md, every experiment's status line and the epidemiology
experiments in full, `docs/directions.json`, `widgets/blockers.json`, `docs/audits`, `docs/research`, the node types in
`src/core.ts`, and CHANGELOG.md. Verified by hand: the kernel's matched-pairs functions (`matched_*`), trend functions
(`trend_*`) and `cohort_sample_size` had no caller in `src/` or `tests/`; `src/two-by-two.ts` still said a group with
no subject "has nobody in it, so it has no risk".

## Planned and not done, by theme

| Theme | Planned | Where it went |
| --- | --- | --- |
| Analysis of tables | Tests inside Two-by-two: chi-square, Yates, Fisher, mid-P (`docs/widgets/two_by_two.md`, experiment 161) | 0.211: built, experiment 237 step 1 |
| | Stratified Mantel-Haenszel (experiment 161; Two-by-two's manual) | 0.211: experiment 237 step 2 |
| | Matched odds ratio, McNemar (regression manual; experiment 167) | 0.211: experiment 237 step 3 |
| | Conditional logistic regression (regression manual; experiment 167) | not in a batch |
| | Trend chi-square and sample size, the kernel's arithmetic unused (TODO, the classic package's commands) | 0.216 |
| | Age groups in age order in Total within groups (TODO, 2026-11-15) | 0.211, small fixes |
| | Two-by-two's wording for an empty group (`src/two-by-two.ts`) | 0.211, small fixes |
| Surveillance | Farrington flexible (TODO, threads from 0.154.0; experiment 228) | 0.212 |
| | Historical limits, seasonal baselines, day of week, MEM, count CUSUM, ESSENCE's methods, EWMA's lower limit (experiment 228's ranked list) | historical limits in 0.212; the rest not in a batch |
| | New York City's daily series as a test bed and a live feed (experiment 228) | not in a batch |
| | Synthetic vaccine-preventable disease data on the DHIS2 test server (TODO) | not in a batch |
| Clusters and spatial statistics | Moran's I and local clusters (TODO; experiment 200) | 0.213 |
| | A Poisson spatial scan over areas (TODO; experiments 200 and 228) | not in a batch |
| | Kernel density ratios, HDBSCAN, nearest-neighbour index, hot spots (TODO) | not in a batch |
| | A space-time scan on area counts; SaTScan's own example sets, licences first (TODO) | not in a batch |
| Regression | London ozone, crude then adjusted (Bhaskaran 2013); interaction terms (TODO; regression manual) | 0.216 |
| Denominators | Snow's deaths per house by distance (TODO); periods carried on to Sample, Relate and Join (experiment 230) | Snow in 0.216; periods not in a batch |
| Line lists and outbreaks | Points revealed in time order on the map; Snow's 1849 against 1854 (TODO) | not in a batch |
| | Sierra Leone case classification, postponed (TODO) | not in a batch |
| | Stegen and the Thai sports-day outbreak, licences first (TODO) | not in a batch |
| | Uncertainty reaching a map or a rule (TODO) | not in a batch |
| Disease models | A step that runs the model (TODO; no node type in `src/core.ts`); the Hagelloch fit's tail; care cascade, contact tracing, calibration; TB and Ebola declared (experiments 199, 220) | 0.214, experiment 220 reopened with 236 |
| | Lab checks for Transmission chains and Rate (TODO item 36) | 0.211 |
| Operational epidemiology | A 7-1-7 example per bottleneck theme, South Sudan first; the Lancet appendix and Sierra Leone Ebola terms (TODO; experiment 200) | not in a batch |
| | A VCQI survey example (TODO); the microplan simulated, teams as agents (TODO; experiment 220) | microplanning in 0.215 |
| Study design | The decision tree and design walk (TODO; `docs/research/study-design-decision-tree-2026-11-01.md`) | not in a batch |
| Checking methods | The computations audit against source papers (TODO) | not in a batch |
| Future case studies | Genomic epidemiology, road traffic injuries, heat stress (TODO) | not in a batch |

## Read as open, and done (18)

Each closed in 0.211 where it stands, with the release that did it.

| Record | Read as | Found |
| --- | --- | --- |
| Experiment 139, a rate ratio with an interval | asked; nothing computes one | Built, carried into Two-by-two's rate layout; lab check 27. Now *validated* |
| Experiment 153, a two-by-two is not a table | asked; nothing draws it | The complete table, letters and margins, drawn since 2026-10-31. Now *tried* |
| Experiment 189, a measles line list made safe to teach with | asked; no workflow built | The Sierra Leone example is in the catalogue. Now *tried* |
| Experiment 200, operational epidemiology | asked; nothing built | Its first slice, the MERS 7-1-7 review, is built (TODO item 8 still in progress). Now *tried* |
| TODO, the curve by chain | needs a step handing on each case's chain | Transmission chains (experiment 216) |
| TODO, Nigeria's year slider | designed, not built | Frames built; whether its classes hold across years is not checked. Partly closed |
| TODO, attack rates by exposure | Oswego and Stegen together | Done for Oswego; Stegen not started. Partly closed |
| TODO, a weighted mean centre | `mean_center` unweighted | Takes a weight field |
| TODO, London's adjusted models | the app cannot fit them | Regression fits adjusted models (experiment 185); London's own in 0.216 |
| TODO, a lab check of the NYC and Salmonella models | owed | Lab check 33 |
| TODO, Cases by period's table control | none offered | Its dialog offers points, a table of counts, or a row per case |
| Direction: the epi kernel is a kernel | open | Built: one table of counts, a family of measures. Now *built* |
| Direction: FETP trainees bring line lists | open | Built: line lists read wide and counted by row. Now *built* |
| The classic package's commands, `GRAPH` | bars only | Chart's four row forms (0.27.0) |
| The classic package's commands, `REGRESS`, `LOGISTIC` | no implementation | Regression, Poisson and logistic (experiment 167) |
| The FETP training reading, small counts | no suppression rule | Table withholds small counts (0.205.0), in two places |
| Experiment 230, periods carried on | one row read as not built | Not verified; left as it stands |

Of the eighteen the gathering counted, fourteen are closed and two partly; experiment 230's row is unchanged, because
what it says could not be confirmed; and TODO item 8's MERS review stays in progress, as recorded.

## Planned twice

| Planned | Where |
| --- | --- |
| Farrington | TODO (twice); experiment 228 |
| Density and spatial autocorrelation | TODO (three places); experiment 200 |
| A Poisson scan over areas | TODO; experiments 200 and 228; Space-time scan's manual |
| Microplanning | TODO (twice); experiments 220 and 231 |
| A model run as a step | TODO (twice); experiments 199 and 220 |
| Tests inside Two-by-two | TODO (twice); Two-by-two's manual; experiment 161; the classic package's commands audit |
| Conditional logistic regression | regression manual; experiment 167; TODO |
| Road traffic injuries | TODO (twice) |
| Points revealed in time | TODO (twice) |
| Cluster detection's example data | TODO; experiment 200 |

The batch plan in TODO names each once; the records themselves are not yet joined.

## Planned nowhere

No plan was found for age standardisation, survival analysis, nowcasting, reproduction numbers or the estimation of
incubation periods. They are unplanned, not unfinished.

## What this does not establish

- Whether the kernel's table functions are tested in Rust beyond the cases seen.
- Whether the South London repository draws 1849 against 1854.
- TODO's "Urgent" and "Known and recorded" sections were not read line by line; most experiments were read by their
  status line only.
