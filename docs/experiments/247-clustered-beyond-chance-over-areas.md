# 247 · Clustered beyond chance, over areas

_Created 2026-12-08 · Updated 2026-12-08_

**Status:** asked. Written before anything is built.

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

**3. The carrier.** The local result gives every area its own value and label, so it rides on the polygon layer it
read, one row per area, as Join a table to the study area does. The global result is one row: I, its expected value
under no pattern, the shuffles' p-value, and the neighbour rule. It is given as a table beside the layer, the way
Space-time scan gives its clusters as a table beside its circles. No new carrier.

**4. The zone problem.** The answer changes with the zoning: municipalities and districts over the same ground can give
different patterns. The result names the layer and its number of areas, and the manual page says this once.

## What is proposed

One widget, its name for the practitioner to settle: **Clustering over areas**, a working label only.

- **Reads:** a polygon layer and one numeric column.
- **Neighbours:** queen contiguity, areas sharing a border or a corner. An area with none, an island, takes its nearest
  area by centroid, as set for 0.219, and the result counts how many did. Weights row-standardised, PySAL's default.
- **Shuffles:** 999 by default, as Space-time scan, with the seed shown so a run repeats.
- **Gives:** the layer with each area's local I, its p-value and its label; and the one-row global table.
- **Arithmetic:** in the kernel, as the scan's and pooling's are.
- **Missing values:** an area with no value is left out and counted, and its neighbours are found without it.

**Smoothing first, for rates.** Dengue per 100,000 over Rio's municipalities needs smoothing before testing. Two ways,
neither chosen: Rate gains an empirical Bayes smoothed rate (each area pulled toward the overall rate, more so where
its population is small), or this widget offers the rate-adjusted Moran's I (Assunção and Reis 1999, PySAL's
`Moran_Rate`), which takes counts and populations directly.

**Height accounted for.** Ground temperature once height is accounted for is a regression's residual per area.
Regression gives no residuals today. Without them, the Rio worked case can test temperature itself, not temperature
beyond height.

## Checked in the lab

Against PySAL (`libpysal` for the neighbours, `esda` for Moran and local Moran), on made-up layers and on Rio's 92
municipalities:

- the neighbour lists, area by area;
- global I and its expected value exactly; the shuffles' p-value within what the shuffles allow, or exactly with a
  shared random sequence;
- local I exactly, and each area's label.

Agreement would show the arithmetic matches PySAL's on those cases. It would not show the method suits the data.

## Decisions for the practitioner

1. **Rates:** smoothing in Rate (empirical Bayes), or the rate-adjusted Moran's I in this widget.
2. **Residuals:** whether Regression gives a residual per row in this batch, so the Rio question can be asked as it was.
3. **The name.**

## What would close it

The widget passing its admission review, a lab check agreeing with PySAL on the cases above, and the Rio de Janeiro
example gaining the workflow with its result recorded here.

## What this does not establish

- Anything yet: nothing is built.
- That clustering in Rio's temperature or dengue has a cause, or a public health meaning.
- Point patterns, kernel density, hot spots by Getis-Ord, or scans over areas; these stay in TODO's *Gap: spatial
  statistics*.
