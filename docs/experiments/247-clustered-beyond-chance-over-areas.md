# 247 · Clustered beyond chance, over areas

_Created 2026-12-08 · Updated 2026-12-12_

**Status:** asked. Written before anything is built.
*Corrected 2026-12-12 ([TODO sweep](../audits/todo-sweep-2026-12-11.md)): built as Spatial autocorrelation 0.1.0 on
2026-12-08, now 0.4.1, and used in the Rio de Janeiro dengue example (w7). The record below stands as written before it.*

## The question

Can a practitioner ask, of a value measured over areas, whether neighbouring areas are more alike than chance would
make them, and where the alike neighbours are, and read the answer without over-reading it?

The practitioner, 2026-12-01, of Rio de Janeiro's ground temperature: *"can spatial autocorrelation be applied to these
types of data?"*, then *"Yes to autocorrelation queueing"*. Recorded in TODO as global Moran's I and local clusters over
polygons, with the neighbours' rule stated, checked against PySAL. Set for 0.219 with *neighbours by queen contiguity,
the nearest for islands*; carried to 0.220, 0.221 and 0.222, where the practitioner put it first, 2026-12-08: *"Let's
do carryover and foundational stuff first"*.

## What exists, examined 2026-12-08

| Widget | What it does here | Why it is not this |
| --- | --- | --- |
| Space-time scan | Most likely clusters of cases in time and place, by SaTScan's permutation scan | A line list of points with dates, no population, circles not neighbours; asks *when* as well as *where* |
| Join a table to the study area | A value per area | Gives the values this would read; says nothing of their pattern |
| Rate | A rate per area, with its interval | No smoothing: a small area's rate is as it is |
| Regression | A model's coefficients | No residual per row, so "once height is accounted for" cannot be asked of an area yet |
| Mean centre, Compare point sets | Where points sit on average, and whether two sets differ | Points, not values over areas |

Nothing in Fieldwork finds an area's neighbours. `src/area-overlap.ts` tests whether two areas overlap and treats
areas that only touch as not overlapping, which is the opposite question. The TODO's *Gap: spatial statistics*,
2026-10-10, names this absence and four things to settle first; each is answered below.

## Settled before building

**1. The question, in a practitioner's words.** Two questions, not one:

- *Across the whole map, are neighbouring areas more alike than chance?* One figure for the map: global Moran's I, with
  the share of shuffles that came out at least as extreme.
- *Which areas sit among neighbours like themselves?* A label per area: high among high, low among low, high among low,
  low among high, or not distinguishable from chance. Local Moran (Anselin 1995), the map PySAL calls LISA.

**2. What the result must not be read as.**

- *Clustered is not caused.* Neighbouring areas share weather, height, coast and services; a cluster says they are
  alike, not why.
- *A high-among-high area is not an outbreak.* For counts, reporting effort varies by place, and a cluster of reports is
  not a cluster of cases.
- *A small area's rate is noisy.* Twelve cases over 3,000 people makes a large rate by chance. Rates are smoothed
  before they are tested (below), or the test is of noise.
- *The local labels are many tests at once.* Ninety-two municipalities give ninety-two tests; at 0.05, about five
  would be labelled by chance alone. The result says so, and states how many were tested.
- *Different neighbours give a different answer.* The rule is stated on the result (below).

**3. The output and its port type.** The local result gives every area its own value and label, so it rides on the polygon layer it
read, one row per area, as Join a table to the study area does. The global result, I with its expected value under no
pattern and its p-value, is said in the step's result sentence and kept in its receipt; a step has one output, and a
one-row table beside the layer would need a second. No new port type.

**4. The zone problem.** The answer changes with the zoning: municipalities and districts over the same ground can give
different patterns. The result names the layer and its number of areas, and the manual page says this once.

## What is proposed

One widget, its name for the practitioner to settle: **Spatial autocorrelation**, the practitioner's own term (2026-12-01).

- **Reads:** a polygon layer and one numeric column.
- **Neighbours:** queen contiguity, areas sharing a border or a corner. An area with none, an island, takes its nearest
  area by centroid, as set for 0.219, and the result counts how many did. Weights row-standardised, PySAL's default.
- **Shuffles:** 999 by default, as Space-time scan, with the seed shown so a run repeats.
- **Gives:** the layer with each area's local I, its p-value and its label as columns; the global figures in the sentence.
- **Arithmetic:** in the kernel, as the scan's and pooling's are.
- **Missing values:** an area with no value is left out and counted, and its neighbours are found without it.

**Smoothing first, for rates.** Dengue per 100,000 over Rio's municipalities needs smoothing before testing. Two ways,
neither chosen: Rate gains an empirical Bayes smoothed rate (each area pulled toward the overall rate, more so where
its population is small), or this widget offers the rate-adjusted Moran's I (Assunção and Reis 1999, PySAL's
`Moran_Rate`), which takes counts and populations directly.

**Height accounted for.** Ground temperature once height is accounted for is a regression's residual per area.
Regression gives no residuals today. Without them, the Rio worked case can test temperature itself, not temperature
beyond height.

## Admission review, 2026-12-08

Written after the decisions above and before the step's code. One widget is proposed.

| | |
| --- | --- |
| Type, title | `spatial_autocorrelation`, **Spatial autocorrelation** (name pending the practitioner's review) |
| Group | Epidemiology, beside Space-time scan |
| Inputs | `polygons:polygons`: a polygon layer whose areas carry a value, or events and a population |
| Output | `polygons`: the same layer, each area carrying `local_moran_i`, `local_p` and `cluster`, the label as the category a map shades by |

**D1, what it is.** A computation over areas and their neighbours: whether the layer's values are more alike next door
than chance, and where. So it is a **primitive**. It is asked for by name (the question above), so it is **on the
palette**.

**D2, does it exist under another name?**

| Near match | Why it differs in meaning |
| --- | --- |
| **Space-time scan** | a line list of points with dates; circles, not neighbours; whether cases came close in time *and* place |
| **Join a table to the study area**, then **Map** | shows the values; says nothing of whether the pattern is beyond chance |
| **Mean centre** | where points sit on average; not values over areas |

**D3, the distinctions.**

| Distinction | How it is held |
| --- | --- |
| Alike is not caused, and a cluster is not an outbreak | **limitation**, a machined note in Methods on every run |
| Ninety-two local tests are not one | **output naming**: the sentence says how many areas were tested and how many would be labelled by chance alone |
| A small area's rate is noise | **declared setting**: a rate is standardised by Assunção and Reis first; the sentence and receipt say so |
| Different neighbours, different answer | **receipt**: the neighbour rule, the row standardisation and the islands joined are stated |
| An area with no value | **run-time check**: left out, named with why, its outline kept and labelled; never refused |
| The zoning changes the answer | **limitation** in the machined note and the manual |

**D4, conditions in their place.** The wrong kind of input is a hard stop (port type `polygons`). Fewer than three areas
with a value, or one value throughout, stop the step with the reason.

**D5, qualifiers on the input.** Value or rate, the columns, the shuffles and their seed are declared settings, said in
the step's sentence and its receipt.

**D6, the workflow end to end.** Study area (present) → Sample a raster over its municipalities (present) → Join a table
to the study area (present) → **Spatial autocorrelation** (missing) → Map, shaded by label (present); for height
accounted for, Regression's residual per row (missing, decided for 0.222).

**D11, the residual function.** Finding neighbours from outlines and testing a value against them. No existing step
does either.

## Built, 2026-12-08 (0.1.0)

The neighbours in `kernel/src/neighbours.rs` and the arithmetic in `kernel/src/moran.rs`, both in the Rust kernel (the
practitioner, 2026-12-08: *"Yes to Rust kernel"*, asked whether neighbour-finding should move there from TypeScript); the
areas, the layer and the receipt in `src/spatial-autocorrelation.ts`. The kernel has no allocator, so the neighbours are
found by sorting every vertex by its coordinates: a run of equal coordinates is one shared point. Agreement
with esda 2.10.0 and libpysal 4.15.1, run in the lab's environment, on two made-up layers:

| Case | What agreed | To |
| --- | --- | --- |
| A chain of 7 areas (kernel test) | global I, each local I and quadrant, the rate-adjusted I | 1e-14 |
| The same grid, and two squares meeting at one corner beside one a hair apart (kernel tests) | the neighbour lists and islands | exactly |
| A 4 × 4 grid and an island (unit test) | the neighbour lists, the island joined both ways, global I, each local I and quadrant, the rate-adjusted I | 1e-12 |

Not yet compared: the p-values against esda's (different random streams, so within what 999 shuffles allow), and a real
layer. Both are for the lab check. The agreement is with esda's definitions on these cases; it does not show the
definitions suit a layer of 92 municipalities, or that the labels mean anything.

## Checked in the lab, 2026-12-08 (check 63)

Against PySAL (`libpysal` 4.15.1 for the neighbours, `esda` 2.10.0 for Moran and local Moran) on four made-up layers: a
4 × 4 grid and an island, by value and by rate; a layer with an area in two parts, one with no value, a square meeting
the grid at a corner, one a millionth of a unit away and a far square; and a 6 × 6 grid of 1 to 36 in a fixed order.

| What | Criterion | Result |
| --- | --- | --- |
| Areas left out, islands, neighbours area by area | exactly | agree on all four |
| Global I, E[I], each local I | 1e-12 relative | agree |
| Each quadrant | exactly | agree |
| Global p (999 shuffles) | 4 standard errors + 0.002 of esda's, 99,999 permutations | agree |
| Each local p (999 shuffles) | the same, of the exact p from listing every draw | agree, 83 of 83 |

The first run used esda's local p as the reference and six of 83 fell outside, all on whole-number values. The cause
was ties: a draw whose lag equals the observed one in exact arithmetic, which every area meets at least when it draws
its own neighbours. Summed in a different order, a tie came out a rounding error above or below, and was counted on
either side. Area a0 of the grid has 22 of 560 draws at or above its observed lag, 18 of them ties; Fieldwork gave 0.008.
Repaired in 0.1.1: a draw within 1e-9 of the observed counts as at or above it, esda's rule, with a failing test first.
esda splits the same ties by rounding: on 16 areas its own p is further from the exact p than its permutations allow
(an area with one neighbour, 0.50 against an exact 5/12). That is recorded in the check as a finding about esda; the
reference for local p is now the exact enumeration, written in the lab.

**The review of the lab's check, 2026-12-09, found a second defect.** esda's rule, which 0.1.1 had followed, takes
the smaller tail as the draws at or above the observed value or all the rest, so a tie counts on the upper tail and
never on the lower. An area at the layer's mean, where every draw ties, got p = 1/1000. Against an exact count with a tie
on either tail, nine local p-values on three layers fell outside the criterion, all too small; the "corner" square was
labelled at 0.026 where the count gives 0.076. Repaired in 0.1.1 before it was published: both tails are counted and the
smaller taken, the same p as esda's where there are no ties, with a failing kernel test first. The check, run again on a
fixture exported after the repair, agrees on 364 of 364 figures; esda's own p is off the exact count on 21 areas. The
Rio de Janeiro figures did not change: satellite temperatures have no ties.

**Gemini's review of PR #39, the same day, found the neighbours wrong with two islands.** Where the first island's
nearest was the second, the second was taken for joined and never given its own nearest, and both were cut off from the
rest. Repaired, with a kernel test first: an island is found by shared vertices alone. A fifth layer in check 63 tests it,
and found libpysal's `attach_islands` joining the same layer one way only. The lab now joins islands both ways from
libpysal's nearest-neighbour search and lists `attach_islands`' result as a finding about libpysal. Check 63 agrees on
388 of 388 figures. The same review found an area with no outline made an island, z minus infinity where every shuffle
gives the same I, and the kernel taking fresh room on every run; each repaired with a failing test first.

Agreement shows the arithmetic matches PySAL's and the exact count on these layers. It does not show the method suits a
real layer, and a published boundary file has not been tried: simplified, its areas may not share vertices.

## The Rio de Janeiro case, 2026-12-08

The question as the practitioner asked it, built as the example's seventh workflow, *Is the ground hotter than its
height explains, in clusters?*: the sixth workflow's median Terra ground temperature for 2024 and mean Copernicus DEM
height per municipality, the temperature fitted on height by linear regression (Regression 0.11.0, Gives each row),
both columns joined to the 92 municipalities from geoBoundaries, and Spatial autocorrelation over each. Run headless
by `scripts/add_autocorrelation.mjs` in the example, with the satellite files read live.

| Tested | Moran's I | p (999 shuffles) | Labelled at p < 0.05 |
| --- | --- | --- | --- |
| Ground temperature | 0.610 (expected −0.011) | ≤ 0.001 | 10 high among high, 17 low among low, 1 low among high |
| What height leaves (the residual) | 0.348 | ≤ 0.001 | 7 high among high, 4 low among low, 3 high among low, 1 low among high |

The fit: −0.006 °C per metre (95% −0.007 to −0.005), 92 municipalities. About 5 of 92 would be labelled by chance alone
in each test. **No municipality was an island**: geoBoundaries' outlines for the state share vertices where
municipalities meet, so the worry that a simplified boundary file would find false islands did not arise here. It may
elsewhere.

What this shows: height accounts for some of the likeness between neighbours, and not all of it. What it does not
show: why. The coast, built-up land and vegetation are candidates and are not tested; the ground's temperature is not
the air's; and a residual of one linear model is only what that model leaves.

## Decisions

The practitioner, 2026-12-08, offered the choices above:

1. **Rates:** *"Rate-adjusted Moran's I"*. The widget takes counts and populations directly (Assunção and Reis 1999,
   PySAL's `Moran_Rate`); Rate is unchanged.
2. **Residuals:** *"Yes, in 0.222"*. Regression gives each row its fitted value and residual, so the Rio case is asked
   as it was. Built 2026-12-08 as Regression 0.11.0: residuals needed a measured outcome, so linear regression came
   with it (the practitioner: *"Add linear regression"*). Gives, set to each row, returns the input with `fitted` and
   `residual`. Linear regression agrees with statsmodels 0.15.0 OLS on one six-row case; lab parity is owed.
3. **The name:** open, for the practitioner.

## What would close it

The widget passing its admission review, a lab check agreeing with PySAL on the cases above, and the Rio de Janeiro
example gaining the workflow with its result recorded here. All three met on 2026-12-08: the admission review above,
check 63 (pending merge as validation-lab PR #10), and the Rio case.

## What this does not establish

- Anything yet: nothing is built. *(Corrected 2026-12-12: see the status line.)*
- That clustering in Rio's temperature or dengue has a cause, or a public health meaning.
- Point patterns, kernel density, hot spots by Getis-Ord, or scans over areas; these stay in TODO's *Gap: spatial
  statistics*.
