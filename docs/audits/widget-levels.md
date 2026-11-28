# The palette by level, for the training mission

_Created 2026-11-28 · Updated 2026-11-28_

**Status:** a draft classification, for the practitioner to judge. Nothing in the application reads it, and no widget
is changed, hidden or renamed by it.

## Why this exists

The practitioner, 2026-11-28, on the training mission ([233](../experiments/233-a-cooperative-turn-based-training-mission.md)):
the game is played in one afternoon, at three levels; more advanced levels use more advanced widgets and more complex
workflows, so the widgets need classifying with input, process and output as the framework: what is a level 1 input
(a CSV, against satellite images), a level 1 process, a level 1 output (a simple map, against advanced maps and
analytics).

## Method

- **The frame** is the glossary's: Input, Process (Check, Compute, Relate, Summarise, Classify) and Output.
- **The level** follows [79](../experiments/79-emergent-palette-slicing.md): a level is the set of concepts a learner
  meets for the first time, and a widget sits at the level where its concept is first met.
- **The widgets** are the 53 not retired in `widgets/classification.json` on 2026-11-28, named as the palette names them.
- Each placement is a judgement made here, not measured. The test is below.

| Level | The concepts a learner meets |
| --- | --- |
| 1 | A table of cases, points on a map, boundaries, counting by period and by area, a centre |
| 2 | Distance and area in metres, buffers, joining by key and by location, rates with a denominator, hexagon cells, moving points to protect privacy, a study design |
| 3 | Street networks and travel time, rasters and satellite products, regions built from sites, statistics that test (scan, regression, unusual counts), vocabularies and rulesets |

## Input · 12

| Level | Widgets |
| --- | --- |
| 1 · 4 | Study area · Tabular data · Point data · Polygon layer |
| 2 · 3 | Line layer · Find health facilities · Study design |
| 3 · 5 | Street network · Raster input · Find satellite products · Search a satellite catalog · Georeferenced map image |

## Process · 38

| Stage | Level 1 · 7 | Level 2 · 14 | Level 3 · 17 |
| --- | --- | --- | --- |
| Check | Deduplicate records | | Detect unusual counts |
| Compute | | Geometry buffer · Calculate area · Measure distance · Move points in a donut | Point grid · Snap to street network · Travel time band · Travel time over ground · Sample a raster at points or over areas · Clip raster · Network isochrone · Reachable junctions · Reachable corridor · Voronoi catchments · Fill interior gaps |
| Relate | Join a table to the study area | Relate a column from another table · Append rows · Keep points inside the area · Clip polygons | Map a column's terms to a vocabulary |
| Summarise | Mean center · Cases by period · Total within groups · Summarize points to polygons | Rate with a denominator · Aggregate points to H3 cells · Convex hull · Combined area · Compare point sets · Two-by-two table | Transmission chains · Space-time scan · Regression |
| Classify | Select rows by value | | Apply ruleset |

## Output · 3

There are three output widgets: Map, Table and Chart. **Every level uses all three**, so an output's level is in what
it shows, not in which widget shows it.

| Level | Map | Table | Chart |
| --- | --- | --- | --- |
| 1 | Points and boundaries on a basemap | Counts | Cases by period |
| 2 | Rates by area, buffers, hexagon cells, several layers at once | Counts with percentages, a two-by-two table | Rates compared across areas |
| 3 | Rasters, travel time, catchments, scan clusters, a historical map beneath | A regression's estimates | Transmission chains, unusual counts flagged |

## Where this departs from what is written

- **The PHI case studies' order** ([79](../experiments/79-emergent-palette-slicing.md)) puts the street network at
  Advanced-1 and the convex hull, Voronoi, spatial join and clipping at Advanced-2. This draft puts the hull, the join
  and clipping at level 2, and the network and Voronoi at level 3.
- **Study design** has no input port and is not data. It is listed with the inputs because it starts a workflow.

## How it would be tested

Count which widgets each worked example uses. If the classification holds, a level 1 example uses only level 1 widgets,
and each example's highest-level widget says which level it teaches. A widget no example at its level uses is a
placement to question.

## What this does not establish

That these are the concepts learners find hard, in this order. No learner or facilitator has seen it.
