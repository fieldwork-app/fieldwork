# Spatial autocorrelation

_Created 2026-12-08 · Updated 2026-12-21_

## What it does

It asks two questions of a value measured over areas, such as ground temperature or dengue per 100,000 in each
municipality:

- **Across the whole map, are neighbouring areas more alike than chance?** It gives Moran's I for the layer, the value
  expected if there were no pattern, its z-score and its p-value, worked out as ArcGIS does, and beside them a second
  p-value from shuffling.
- **Which areas sit among neighbours like themselves?** It gives each area one label:

| Label | The area | Its neighbours |
| --- | --- | --- |
| High among high | above the average | above the average |
| Low among low | below | below |
| High among low | above | below |
| Low among high | below | above |
| Not distinguishable from chance | either | either, or p ≥ 0.05 |

Two areas are **neighbours** when their outlines touch, even at one corner. An area that touches none, such as an
island, is given the nearest area as its neighbour, and the result names these areas. Or, if you choose, it is left
out of the test, named in the result and drawn as **Left out: no shared border**.

The layer's **z-score and p-value** are worked out by formula, as ArcGIS's Spatial Autocorrelation tool does: z is how
far Moran's I is from its expected value, and p counts both directions, clustered and dispersed. So a z beyond ±1.96
has p < 0.05. This needs at least four areas.

The other p-values come from **shuffling**: the values are moved between areas at random, 999 times by default, and the
step counts how often a shuffle looks as clustered as the map, in the direction the map leans. Each area's p-value is
counted this way, and so is the layer's second p-value. The **seed** is shown, so the same run gives the same p-values.

For a **rate**, give the events and the population instead of a value. Each area's rate is then adjusted for its size
first (Assunção and Reis), so a small area's high rate from a few cases does not show as a cluster.

It is a step that **takes a polygon layer** (`polygons`) and **gives a polygon layer**. It sits under **Epidemiology**.

## How to use it

1. Connect a polygon layer whose areas carry the value, such as the output of **Join a table to the study area**.
2. Run the workflow once, so the step can offer the layer's columns.
3. Press **Configure…** and choose **What to test**:
   - **A value in each area**, then the column;
   - **A rate**, then the **Events** column and the **Population at risk** column.
4. Under **An area that shares no border with another**, keep **Give it the nearest area as its neighbour**, or choose
   **Leave it out of the test**. An island whose nearest area is across open water may be better left out.
5. Leave **Shuffles of the values** at 999, or change it. Press **Apply**, then **Run**.
6. The result says Moran's I, its z-score and p-value, the p-value from the shuffles, and how many areas carry each label.
7. Connect the result to **Map** to shade each area by its label: high among high red, low among low blue, high among
   low light orange, low among high light blue, not distinguishable from chance pale grey, and an area left out white, or to **Table** to list each area's local Moran's I
   (`local_moran_i`), its p-value (`local_p`) and its label (`cluster`). One test is run for every area, so
   **Adjust for the number of areas** offers Benjamini–Hochberg or Holm: each area is then labelled from its adjusted
   value, in a `local_q` column beside its p. Unadjusted is the default.
8. Under the Map, **Moran's I against chance** places the run's z on a bell curve: the further right, the more alike
   neighbours are; the further left, the more unlike. The p beside it is the one each band names; the shuffles' p
   follows it.

## What it will not do

- It does not say why areas are alike. Neighbouring areas share weather, height, the coast and services.
- A label is not an outbreak. With 92 areas tested at p < 0.05, about 5 are labelled by chance alone; the result says
  how many to expect.
- Other boundaries over the same ground can give another answer. The result names the layer and its number of areas.
- An area with no value is left out, named in the result, and drawn as **Left out: no value**.
- It does not decide whether an island belongs with its nearest area. You choose, and the result says which.
- It needs at least three areas with a value, and values that differ.

## History

### 2026-12-20 · The adjustment in the kernel (0.6.1)

**Changed:** each area's adjusted p is computed in the Fieldwork kernel. The values are the same.

### 2026-12-20 · Adjusted for the number of areas, if you choose (0.6.0)

**Added:** **Each area's p-value, with many areas tested at once** in Configure…: as it is, adjusted by Benjamini and
Hochberg, or adjusted by Holm. Adjusted, each area is labelled from its adjusted value, **q**, in a `local_q` column, and
the sentence says which method was used and what it holds. With few shuffles no area may be able to reach q < 0.05;
the sentence then says so, and that more shuffles would let one. Unadjusted stays the default, so a workflow saved
before runs as it did.

### 2026-12-19 · Islands left out, if you choose (0.5.0)

**Added:** **An area that shares no border with another** in Configure…: give it the nearest area as its neighbour, as
before, or leave it out of the test. An area left out is named in the result, with the reason, and drawn white as **Left out: no shared border**.
The receipt states which rule was used. Giving it the nearest stays the default, so a workflow saved before runs as it
did. Moran's I, z and each area's local I with islands left out agree with esda 2.10.0 on the 4 × 4 grid with its
island left out. From the statistical rigor audit's `stat-9`, which also called the nearest rule silent: it was not,
since 0.1.0 the result named each island so joined.

### 2026-12-11 · No z from a variance of zero (0.4.1)

**Fixed:** where the variance under randomization is zero, as on a 2 by 2 grid where every area borders every other,
z and p by formula are not computed. Before, a rounding residual gave a z and a p of 1.000.

**Fixed:** where z by formula is not computed over four areas or more, the reason given is that the variance is zero.

**Fixed:** a two-sided p by formula is never above one; at z = 0 it was 1.00000003.

### 2026-12-11 · The layer's z and p as ArcGIS states them (0.4.0)

**Changed:** the layer's z-score is now worked out by formula, (I − E[I]) / √V[I] with V[I] under randomization, and its
p-value from both tails of the normal curve, as ArcGIS's Spatial Autocorrelation tool states them. Before, z was how
far Moran's I was from the shuffles' mean, and the layer's p was the shuffles' one-sided count, so a z of 1.80, in the
band of p < 0.10, could be stated with p = 0.04 (PR #42's review). The bands are unchanged. The shuffles' p is still
stated, beside the formula's. Each area's p-value is unchanged, counted from the shuffles. A run with no shuffles now
gives the layer a p-value. z and p agree with esda 2.10.0's `z_rand` and `p_rand` on a 4 × 4 grid with an island and on a row
of seven areas, by values and by rates.

### 2026-12-10 · Moran's I against chance, under its map (0.3.0)

**Added:** a Map of the tested layer draws, under the map, Moran's I against chance: a bell curve of z, shaded at
±1.65, ±1.96 and ±2.58 from dispersed to clustered, with the run's z marked. A z beyond the drawn scale is marked at
its edge with its value. z is how far Moran's I is from the shuffles' mean, in their standard deviations. The curve is
a normal approximation of the shuffles; the p beside it is counted from the shuffles themselves. In the Brazil
example, dengue per person is at z 5.58.

**Fixed (PR #42 review, 2026-12-11):** Under the map, a z not computed, or a run with no shuffles, is said as not
computed, not as "not distinguishable from chance". A z of -1.96 and of 1.96 now fall in bands of the same strength, as
do ±1.65 and ±2.58.

### 2026-12-09 · No finding drawn pale grey (0.2.0)

On the Brazil example's map of dengue per person, most of the state was "not distinguishable from chance", and it was
drawn in a strong blue, the most noticeable colour on the map. Each label now has its own colour, in the order the key
lists them: high among high red, low among low blue, high among low light orange, low among high light blue, not
distinguishable from chance pale grey, and an area left out white.

### 2026-12-08 · Ties counted the same way every time (0.1.1)

A shuffle that matches the observed value exactly now always counts as at least as extreme. Before, rounding could
count it either way, and on whole-number values an area's p-value could come out too small.

Also on 2026-12-09: two islands near each other are each joined to their nearest, where the second had been left
out. An area with no outline is left out and named, as an area with no value is. z is left blank where every shuffle
gives the same value.

On 2026-12-09 this was extended to both tails. A shuffle that matches counts whether the value is high or low. Before,
a low value's p-value could come out too small, and an area at the layer's average could be labelled.

Below a step that makes a polygon layer, such as Join a table to the study area, Configure… now offers the layer's
columns after a run. Before, the list stayed empty and the step could not be set up.

### 2026-12-08 · Added (0.1.0)

Tests a polygon layer for areas more alike their neighbours than chance: Moran's I over the layer and local Moran for
each area, neighbours by shared outline, an island given its nearest, p-values from 999 shuffles with the seed shown. A
rate is adjusted for each area's size first.
