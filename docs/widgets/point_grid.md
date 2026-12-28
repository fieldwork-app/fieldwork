# Point grid

_Created 2026-12-18 · Updated 2026-12-27_

Places a point every so many metres inside a study area, in rows and columns. These are places to
sample or to visit, not records of anything that happened.

## What it does

Given a study area and a spacing, it fills the area with points on a regular grid: one every 150 m
to 1,000 m, as you choose. Each point carries the note that it came from a regular grid, so nothing
downstream can mistake it for an observation.

A grid is what you want when the question is *where should we look*, not *what did we find*: points
to walk to, places to take a reading, a frame to sample from.

## What you connect

| port | what it takes |
|---|---|
| `area` | the study area to place points in |

## How to use it

1. Add the widget and connect a study area with a boundary.
2. Open **Configure…** and set **Metres between points**. The preview draws the points inside the
   area and says how many there are.
3. Run the workflow. Give the points to a Map to see them, to a Table to list them, or to
   anything else that takes points.

**Closer together is many more points.** Halving the spacing makes about four times as many, so
check the count in the preview before you run.

## What it assumes

**That a grid is a sampling frame and not data.** Every point is marked as generated. Nothing here
claims a case, a facility or a reading at that place.

**That the area's boundary decides the extent.** Points fall inside the boundary; the grid is not
clipped to anything else.

## What it will not do

- It will not sample anything by itself. Give the points to **Sample a raster** to read values at
  them.
- It will not space the points along a road or a river: the grid is rows and columns.
- It will not go closer than 150 m or wider than 1,000 m.
- It will not make more than 250,000 points. Widen the spacing, or use a smaller area.

## What the receipt says

`fw:GridSampleGeneration` as the activity, the study area it used, the spacing in metres, and how
many points were generated — with each point's own coordinates as a feature, so the grid can be
checked rather than taken on trust.

## History

### 2026-12-28 · Only the cells the boundary’s parts reach (0.5.1)

**Fixed:** Every cell of the boundary’s whole extent was tested, so a few small parts far apart, such as islands, made millions of cells for a few hundred points: about 800 points over two islands 4° apart took 4.3 s. Each row is now tested only over the columns some part reaches. The points, their order and their numbers are unchanged, checked against the whole-extent scan on a boundary with a hole, on islands and on overlapping parts.

### 2026-12-27 · A province's grid (0.5.0)

**Changed:** a grid can have up to 250,000 points, the most a map or table of points is measured to draw. Before, it
stopped at 2,000 points, so a province could not be gridded at any spacing. Rwanda's Western Province at 250 m is
94,075 points and took about 11 s to run.

**Changed:** the grid is made about a fifth faster.
