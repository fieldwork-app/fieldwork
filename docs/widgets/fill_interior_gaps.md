# Fill interior gaps

_Created 2026-12-18 · Updated 2026-12-18_

Makes each polygon solid by dropping the gaps inside it. A ring becomes a disc, and the shape gets
bigger by the area of the gaps it held.

## What it does

A polygon can have holes: a catchment with an unreachable block in the middle, an area drawn around
a lake, a buffer with a gap where two shapes did not quite meet. This drops every hole and keeps
the outer edge, so each shape becomes one solid piece.

It reports how many gaps it dropped and how much area that added, because both are the point: the
shape you get back covers ground the shape you gave it did not.

## What you connect

| port | what it takes |
|---|---|
| `polygons` | the polygons to make solid |

Nothing to set.

## How to use it

1. Add the widget and connect the polygons to it.
2. Open **Configure…**. The preview draws the solid shapes it would leave and says how many gaps
   would go and that each polygon becomes bigger by their area.
3. Close the dialog and run the workflow. The result says how many polygons came through.

## What it assumes

**That the gap is an artefact and not a finding.** A hole in a travel-time catchment is often the
block the roads do not reach, and that is something a reader should be told, not tidied away. Use
this where the gap is a drawing artefact — slivers between shapes, a hole left by a union — and not
where the gap is what you are reporting.

## What it will not do

- It will not keep the gaps. That is what the step is for; leave the step out to keep them.
- It will not join separate polygons. Use **Combined area** for that.
- It will not measure the result. Use **Calculate area**.

## What the receipt says

The activity, the polygons it used, how many gaps were dropped, and the area before and against the
area after — so a reader can see how much the shapes grew.

## History

### 2026-12-25 · Area follows the outline’s straight edges (0.3.0)

**Changed:** The area the gaps added is measured on the WGS84 ellipsoid with each edge straight in longitude and latitude, as GeoJSON defines an outline and as the map draws it. Until now each edge was taken as the shortest path over the Earth. On administrative boundaries the two differ by 0.2% or less; on a drawn box several degrees wide, by up to about 1%.
