# Calculate area

_Created 2026-11-20 · Updated 2026-12-25_

**How large the study area is.** The denominator of a density, in the unit you choose.

## What it does

It measures the study area on the curved Earth, not on the flat map: its area on the WGS84 ellipsoid, the shape GPS
uses for the Earth, with each edge straight in longitude and latitude, as GeoJSON defines an outline and as the map
draws it. It passes the same study area on, with its size attached, so a later step or a map can state it.

## What you connect

| Input | What it takes |
| --- | --- |
| **Study area** | the area to measure |

## How to use it

Choose the study area under **Inputs**. **Configure…** sets the **Area unit**: square metres, square kilometres,
hectares, square feet, acres or square miles. Nothing is written until **Apply**. **Show me how it works**, in the
dialog, measures a made-up district step by step in the unit you have chosen.

**Result** gives the area calculated at the last run.

## What it will not do

- **It will not measure on a projection.** An area measured on a flat map differs, more so far from the equator.
- **It will not subtract water or uninhabited land.** The area is the polygon's, as drawn.
- **It will not change the shape.** The area passed on is the one it was given.

## Where it is used

No worked example uses it today.

## History

### 2026-12-25 · Area follows the outline’s straight edges (0.5.0)

**Changed:** The area is measured on the WGS84 ellipsoid with each edge straight in longitude and latitude, as GeoJSON defines an outline and as the map draws it. Until now each edge was taken as the shortest path over the Earth. On administrative boundaries the two differ by 0.2% or less; on a drawn box several degrees wide, by up to about 1%.

### 2026-12-11 · The outline check runs in the kernel (0.4.2)

The check that an outline can be measured by adding its parts is twice as fast. Its answers are the same.

### 2026-12-01 · A published outline whose parts overlap is not measured (0.4.0)

An outline kept as it was published may have parts that overlap: one reaching into another outside its hole, or edges
that cross. Adding the parts would count that ground twice, so the step says so and measures nothing, and Configure…'s
preview says the same. Parts that only share a border, as neighbouring municipalities do, are measured.

The world's 233 countries, as Study area holds them, are not measured: geoBoundaries' simplified files overlap at a few
borders (Mexico and Guatemala, Honduras and Nicaragua among them), each country simplified on its own.
