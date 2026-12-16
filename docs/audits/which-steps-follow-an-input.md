# Which steps follow an input, and what loads before any is used

_Created 2026-12-15 · Updated 2026-12-15_

An audit for [experiment 215](../experiments/215-domain-packs-of-widgets-and-examples.md), domain packs. The
practitioner, 2026-12-15: *"I think key question is if we use an input widget in a workflow what are the likely
process widgets we will use?"*, and *"Experiment 215 is also about efficiency- not having unrelated domain widgets
loaded when they are not going to be used."* Asked to measure both: *"yes, essentially an audit."*

Two measurements. The first reads the worked examples' workflows. The second reads what the browser loads when
Fieldwork opens.

## 1. The steps that follow each input

**Method.** [scripts/audit-steps-after-inputs.py](../../scripts/audit-steps-after-inputs.py) reads every worked
example's `fieldwork-project.json.gz` at the commit [widgets/examples.json](../../widgets/examples.json) pins: 148
workflows from 20 examples. An input is a step with nothing connected into it and something connected out. A step
follows an input if a path of edges leads from the input to it, directly or through other steps.

**Inputs, and the steps most often after them** (workflows; one workflow can start from more than one input):

| Input | Workflows | Examples | Steps most often after it |
| --- | ---: | ---: | --- |
| Tabular data (`table_input`) | 127 | 19 | Total within groups 54, Apply ruleset 54, Select rows by value 50, Relate a column from another table 28, Cases by period 26, Join a table to the study area 18 |
| Study area (`study_area`) | 42 | 14 | Join a table to the study area 12, Sample a raster at points or over areas 10, Select rows by value 9, Relate a column from another table 9, Total within groups 9, Street network 7 |
| Point data (`point_input`) | 22 | 6 | Measure distance 13, Relate a column from another table 4, Total within groups 4, Apply ruleset 4, Sample a raster at points or over areas 3, Network isochrone 3 |
| Polygon layer (`polygon_input`) | 9 | 4 | Join a table to the study area 7, Apply ruleset 1 |
| Study design (`study_design`) | 9 | 4 | Two-by-two table 7, Regression 2 |
| Find satellite products | 6 | 2 | Search a satellite catalog 6, Sample a raster at points or over areas 6, Select rows by value 5, Relate a column from another table 5 |
| Line layer (`line_input`) | 3 | 2 | Street network 3, Measure distance 3 |
| Georeferenced map image (`map_image_input`) | 3 | 1 | none: drawn on the Map only |

**Steps by how many kinds of input they follow:**

| Follows | Steps |
| --- | --- |
| 4 kinds of input | Total within groups (16 examples), Select rows by value (14), Apply ruleset (12), Relate a column from another table (10), Join a table to the study area (10), Regression (6), Sample a raster at points or over areas (4), Contour lines (2) |
| 3 kinds | Append rows, Spatial autocorrelation, Measure distance, Clip raster |
| 2 kinds | Two-by-two table, Raster input, Search a satellite catalog, Street network, Network isochrone |
| 1 kind (Tabular data or Study area) | Cases by period (8 examples), Rate with a denominator (6), Find literature for each term, Deduplicate records, Appraise works, Appraisal summaries, Transmission chains, Detect unusual counts, Shape as a network, Pool estimates across studies, Find health facilities, Query tables with SQL |

**What it shows.**

- **The shared tools are table work.** Grouping, selecting rows, applying a ruleset, relating tables and joining to
  areas follow four kinds of input, in 10 to 16 of the 20 examples. They are no domain's: any pack depends on them.
- **The domain-shaped steps follow one kind of input, and come in groups that travel together.** Literature: Find
  literature for terms, Deduplicate records, Appraise works and Appraisal summaries, in the same 3 examples.
  Outbreaks: Cases by period, Rate with a denominator, Detect unusual counts and Transmission chains. Earth observation: Find satellite
  products, then Search a satellite catalog and Sample a raster at points or over areas, every time (6 of 6).
- **The domains meet through the shared tools, and through a few spatial steps.** Sample a raster at points or over areas follows Study area,
  Point data, Tabular data and satellite products; Measure distance follows Point data, Line layer and Study area. A street network
  is reached from Study area and from Line layer. These are the links between domains: a pack for street networks needs
  the spatial steps, and so does one for earth observation.
- **What follows an input is predictable within a group, not from the input alone.** Tabular data starts 127
  workflows of every kind. The first domain-shaped step after it (Cases by period, Find literature for each term, Two-by-two table)
  says which group the rest will come from.

## 2. What loads before any widget is used

**Method.** [scripts/audit-startup-bytes.mjs](../../scripts/audit-startup-bytes.mjs) builds the application as
[build.mjs](../../build.mjs) does, into a temporary folder, then follows `app.js` and the chunks it imports
statically: what the page loads when it opens. Chunks reached only by `import()` load when used. Sizes are minified
bytes as built, before the compression the network adds.

| | Size | Files |
| --- | ---: | ---: |
| Loaded when Fieldwork opens | 7.29 MB | 331 |
| Loaded only when used | 2.86 MB | 75 |

**What the 7.29 MB is** (7.21 MB attributed to a source):

| Kind | Size | Share |
| --- | ---: | ---: |
| Shared source: the canvas, the steps' code and dialogs that are no domain's | 2,295 KB | 31.8% |
| Data files: the manual pages (731 KB), John Snow's street network (207 KB), the world's outlines (340 KB), the registry, parity and catalogues | 2,160 KB | 30.0% |
| Libraries: JSTS (270 KB), React (210 KB), H3 (210 KB), zip (163 KB), Leaflet (149 KB), Parquet, proj4 | 1,566 KB | 21.7% |
| Domain-shaped source | 637 KB | 8.8% |
| The kernel's bytes | 551 KB | 7.6% |

The domain-shaped source, by group: street networks 194 KB, study design and two-by-two 154 KB, outbreaks 95 KB,
earth observation 63 KB, literature 50 KB, health facilities 45 KB, sea level 38 KB.

**What it shows.** Loading a domain's code only when its first step is placed would take at most 637 KB, under a
tenth, off what opens. The data files are three times as much, and most are needed only when a dialog, the manual
or an example is opened. The first efficiency gain is there, not in the packs.

## What this does not establish

- **The examples are ours.** We wrote them, so the steps after each input show how we build workflows, not how
  practitioners will. Their own workflows should replace these counts once there are enough of them.
- **Built-in projects are not counted.** John Snow's and Hagelloch's workflows are made in code, not read from a file.
- **Domain-shaped is judged by module name**, by matching names such as `literature`, `satellite` or `street`. A
  module shared by two groups is counted once, in the first that matches. The 637 KB is approximate.
- **Bytes are not time.** Neither the network's compression nor the time to parse and run is measured. A measure of
  time to first use, on an ordinary laptop, should come before any change.
- **Nothing was changed.** Moving a data file or a domain's code behind `import()` is a change with its own before
  and after, to be recorded in [efficiency-and-effectiveness-gains.md](efficiency-and-effectiveness-gains.md).
