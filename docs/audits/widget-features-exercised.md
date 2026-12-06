# Widget features exercised and not exercised by the worked examples

_Created 2026-12-06 · Updated 2026-12-06_

The practitioner, 2026-12-01: *"An audit of exercised and unexercised widget features based on existing worked
examples. We need to find out why we have unexercised features."*

`npm run usage:widgets` and `examples:uses` count widgets: a widget in one example counts as exercised, whatever it was
set to. This audit goes one level down, to each widget's settings and to each value a setting can take, and reads which
of them the pinned worked examples use.

## What was read

- **What a widget offers:** the settings declared for it in `ParamsByType` (`src/types.ts`), top level only, with each
  setting's values where the type lists them (`'bars'|'pyramid'|…`, or `true` and `false`). Named types, unions and
  imported types were followed. Settings inside a setting (Chart's `points`, Relate's `spelling`) are counted as one
  setting, not opened.
- **What the examples use:** every step of every workflow in the 16 pinned bundles (`widgets/examples.json`, each read
  with `git show` at its pinned commit, the Sierra Leone example at `f3c5fa0`). A setting counts as used when a step
  stores a value for it; a value counts as used when a step stores that value.
- **Three kinds of unused entry, kept apart:**
  - **A choice no example makes:** a value or setting the Configure dialog offers that no example step stores.
  - **A default no example stores:** the value a widget uses when the setting is left unset. Fieldwork does not store
    a default, so an example that relies on it shows nothing in the file. These are found by the fallback in the code
    (`setting??'value'`, `setting!=='other'`, and Chart drawing bars when no other form is set), so they are exercised
    in every step that leaves the setting unset.
  - **A record Fieldwork keeps:** what Fieldwork writes about a step, not something the practitioner chooses: which
    input a map was given, the GeoTIFF's tags as read, the search or appraisal kept by digest, counts of extra inputs.

Measured with a one-off script on 2026-12-06, on this batch's tree (0.218). The script was not kept in the repository.

**What it does not establish.** A setting used in an example is not proof that it works, only that an example sets
it; the examples' own checks say whether it runs. The default detection reads code patterns: a default written any
other way is listed as a choice. And the reason a feature is unexercised is not in the files. Where the record says
why, it is given below; everywhere else the reason is a question for the practitioner.

## The count

| | Widgets | Settings and values |
| --- | --- | --- |
| Declared in `ParamsByType` | 81 | 475 settings |
| Retired (`widgets/classification.json`), in no example | 20 | not counted |
| In service, in no example | 21 | not counted |
| Used by at least one example | 36 | 465 settings and values |
| Of those, used by an example | | 287 |
| A choice no example makes | | 119 |
| A default no example stores | | 29 |
| A record Fieldwork keeps | | 30 |

Two widgets in service declare no setting beyond their name, Fill interior gaps and Clip polygons; both are in no
example, so neither adds a row.

## Findings

**features-1: 21 widgets in service are in no worked example.** All are classed standard. They fall in three families:
the geometry steps (Keep points inside the area, Clip polygons, Clip raster, Summarize points to polygons, Convex hull,
Combined area, Voronoi catchments, Point grid, Geometry buffer, Calculate area, Mean center, Move points in a donut,
Aggregate points to H3 cells, Fill interior gaps); the network steps (Snap to street network, Reachable junctions,
Reachable corridor, Travel time band, Travel time over ground); and two single steps, Space-time scan and Map a column’s
terms to a vocabulary. The street networks example reaches networks through Street network and Network isochrone
instead. Why each is unused is not in the record.

**features-2: Detect unusual counts is set three ways out of eight, by one example.** The syndromic surveillance
example runs EARS C2, CUSUM and EWMA, in 5 steps. EARS C1 and C3, Farrington flexible, Farrington–Noufaily and historical limits are
in no example, and neither are the ten settings that tune them (`baseline`, `alpha`, `k`, `h`, `lambda`, `L`,
`periodsPerYear`, `years`, `window`, `minSigma`). Farrington and historical limits read earlier years' counts; whether
the example's span holds enough of them was not checked.

**features-3: no example stratifies a two-by-two table.** `stratumColumn` is set in none of the 10 Two-by-two table
steps. Strata in Oswego's, MERS's and Salmonella's own workflows are queued in this batch (TODO, item 7). The reason is
on record: it waits on that work. **Closed the same day:** Oswego within sex, MERS within age class and Salmonella
within sex, each in the workflow that asks the question, equal to the lab's check 58
([237](../experiments/237-tests-inside-two-by-two.md)). The tables below are as measured, before that change.

**features-4: the three examples with a Study design answer none of its questions.** South London, Salmonella and Los
Angeles name the design (8 steps). In all 8, the note is empty and `answers`, `computations` and `table` are unset, so the
design's questions and the computations it implies are shown in no example.

**features-5: Chart's added forms are exercised; its lines, marks and scales are not.** Of Chart's nine forms, eight
are used: tree and stacked (MERS), series (syndromic surveillance), dots, strip and xy (Brazil dengue), the heat map
(Brazil dengue, and Sierra Leone since 2026-12-06), and bars by default. The population pyramid is in no pinned example
(the charts gallery in [244](../experiments/244-a-gallery-of-a-projects-figures.md) draws one, but that gallery is not
pinned). None of these is used: a line at a stated value in a panel (`panelLines`), marked dates on a time axis
(`markedDates`), columns as panels (`panelColumns`), points or a line in place of bars (`mark`), a colour per category,
the cumulative or difference band (`bandMeasure`), a linear scale for a ratio, and the HTML renderer.

**features-6: Point data is used without describing its columns.** Point data is in 7 examples (34 steps). None stores
column descriptions (`columns`), a dictionary, attribute rules, photos, hand edits or the UUID pin IDs. Tabular data's
own column descriptions are used; Point data's are not.

**features-7: a widget in one example shows one way of using it.** Eight widgets are in one example each. Street
network is read one way of three (not from OpenStreetMap or a file); Line layer one way of four (not a border, drawn
lines or a file); Shape as a network not as links, nor directed, nor with fractional counting; Network isochrone
outbound only; Network (`network_output`) with no title of its own.

**features-8: Find literature for each term uses 6 of its 16 settings.** Two examples. Both search open access only.
Exclusions, language, the Cochrane filter, preprints either way, the title-and-abstract scope, and a search beyond open
access are in neither.

## Why, as far as the record says

The practitioner's four candidate reasons were: built for a question no example asks, superseded, waiting on data, and
never asked for. The files settle one of them. Strata (features-3) are waiting, by the batch plan. For every other
finding the reason is not recorded. One pattern can be checked: the forms Chart gained for an example (the heat map,
dots, strip and xy for Brazil dengue on 2026-12-01) are exercised, while settings added from a design or an
experiment before any example asked for them (panel lines, marked dates, bands) are not. This audit does not test that
pattern; it would need each setting's origin, and the commit search tried for that returned unrelated commits for
common values such as `'none'`, so it is not reported.

## Each widget the examples use

| Widget | Examples using it | Settings and values exercised | Choices no example makes | Defaults no example stores | Records Fieldwork keeps, not choices |
| --- | --- | --- | --- | --- | --- |
| Tabular data (`table_input`) | 15 | 15 of 20 | 2 | 1 | 2 |
| Table (`table_output`) | 15 | 2 of 9 | 1 | 1 | 5 |
| Map (`map_output`) | 13 | 23 of 40 | 11 | 2 | 4 |
| Total within groups (`group_table`) | 12 | 5 of 6 | 0 | 1 | 0 |
| Select rows by value (`select_rows`) | 11 | 4 of 5 | 0 | 1 | 0 |
| Study area (`study_area`) | 11 | 11 of 14 | 3 | 0 | 0 |
| Chart (`chart_output`) | 10 | 26 of 45 | 12 | 5 | 2 |
| Relate a column from another table (`relate_table`) | 9 | 12 of 14 | 2 | 0 | 0 |
| Apply ruleset (`apply_ruleset`) | 9 | 4 of 5 | 1 | 0 | 0 |
| Join a table to the study area (`join_table_to_area`) | 7 | 4 of 6 | 2 | 0 | 0 |
| Point data (`point_input`) | 7 | 8 of 16 | 6 | 0 | 2 |
| Two-by-two table (`two_by_two`) | 5 | 11 of 13 | 1 | 1 | 0 |
| Cases by period (`case_series`) | 5 | 7 of 10 | 1 | 2 | 0 |
| Append rows (`append_rows`) | 4 | 7 of 11 | 3 | 1 | 0 |
| Sample a raster at points or over areas (`sample_raster`) | 4 | 13 of 23 | 7 | 3 | 0 |
| Rate with a denominator (`rate`) | 3 | 12 of 15 | 2 | 1 | 0 |
| Regression (`regression`) | 3 | 14 of 17 | 3 | 0 | 0 |
| Polygon layer (`polygon_input`) | 3 | 12 of 18 | 4 | 1 | 1 |
| Study design (`study_design`) | 3 | 3 of 7 | 4 | 0 | 0 |
| Find satellite products (`find_satellite_products`) | 2 | 3 of 3 | 0 | 0 | 0 |
| Search a satellite catalog (`search_satellite_catalog`) | 2 | 6 of 6 | 0 | 0 | 0 |
| Find health facilities (`find_health_facilities`) | 2 | 11 of 13 | 2 | 0 | 0 |
| Find literature for each term (`find_literature_for_terms`) | 2 | 6 of 16 | 8 | 1 | 1 |
| Appraise works (`appraise_works`) | 2 | 1 of 8 | 1 | 2 | 4 |
| Appraisal summaries (`appraised_works_table`) | 2 | 2 of 5 | 3 | 0 | 0 |
| Deduplicate records (`deduplicate_records`) | 2 | 11 of 16 | 1 | 2 | 2 |
| Raster input (`raster_input`) | 2 | 1 of 4 | 2 | 0 | 1 |
| measure_distance (`measure_distance`) | 2 | 3 of 5 | 2 | 0 | 0 |
| Georeferenced map image (`map_image_input`) | 1 | 10 of 18 | 2 | 1 | 5 |
| Detect unusual counts (`detect_unusual_counts`) | 1 | 7 of 23 | 15 | 1 | 0 |
| Line layer (`line_input`) | 1 | 1 of 5 | 4 | 0 | 0 |
| Transmission chains (`transmission_chains`) | 1 | 4 of 4 | 0 | 0 | 0 |
| Shape as a network (`shape_table_as_network`) | 1 | 11 of 20 | 8 | 1 | 0 |
| Street network (`network_input`) | 1 | 7 of 12 | 4 | 0 | 1 |
| Network isochrone (`isochrone`) | 1 | 10 of 12 | 1 | 1 | 0 |
| Network (`network_output`) | 1 | 0 of 1 | 1 | 0 | 0 |

## The choices and defaults no example uses, by widget

Each row is a setting, or a setting at one value, that no example step stores. The count is the example steps of that widget that leave the setting unset.

**Tabular data** (`table_input`), in 15 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| valueColumn | 79 |
| edits | 79 |
| convertOnRun = `false` (the default) | 72 |

**Table** (`table_output`), in 15 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| presentation | 106 |
| totalsAsserted = `false` (the default) | 103 |

**Map** (`map_output`), in 13 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| shadeFeatures = `each` | 36 |
| shadeFeatures = `plain` | 36 |
| lineArrows = `all` | 36 |
| lineArrows = `none` | 36 |
| leftOutAreas | 36 |
| rasterShading | 36 |
| linkField | 36 |
| markHalo = `false` | 36 |
| outlineStyle | 36 |
| contextPoints = `true` | 36 |
| showLegend = `false` | 35 |
| markHalo = `true` (the default) | 36 |
| contextPoints = `false` (the default) | 36 |

**Total within groups** (`group_table`), in 12 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| excludeMissing = `false` (the default) | 49 |

**Select rows by value** (`select_rows`), in 11 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| leaveOut = `false` (the default) | 58 |

**Study area** (`study_area`), in 11 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| selectionMode = `circle` | 0 |
| country | 31 |
| countryOutline | 31 |

**Chart** (`chart_output`), in 10 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| figure = `pyramid` | 18 |
| panelColumns | 33 |
| panelLines | 33 |
| markedDates | 33 |
| ratioScale = `linear` | 33 |
| referenceLine = `false` | 33 |
| renderer = `html` | 21 |
| mark = `point` | 32 |
| mark = `line` | 32 |
| colorByCategory = `true` | 33 |
| bandMeasure = `cumulative` | 33 |
| bandMeasure = `difference` | 33 |
| figure = `bars` (the default) | 18 |
| ratioScale = `log` (the default) | 33 |
| referenceLine = `true` (the default) | 33 |
| colorByCategory = `false` (the default) | 33 |
| barOrder = `category` (the default) | 31 |

**Relate a column from another table** (`relate_table`), in 9 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| shiftDays | 20 |
| measureKey | 20 |

**Apply ruleset** (`apply_ruleset`), in 9 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| declaredFacts | 34 |

**Join a table to the study area** (`join_table_to_area`), in 7 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| valueColumn | 22 |
| categoryField | 22 |

**Point data** (`point_input`), in 7 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| attributeRules | 29 |
| pinIdStrategy = `uuid` | 29 |
| pinPhotos | 34 |
| edits | 34 |
| columns | 34 |
| dictionary | 34 |

**Two-by-two table** (`two_by_two`), in 5 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| stratumColumn | 10 |
| rowsAreSubjects = `false` (the default) | 3 |

**Cases by period** (`case_series`), in 5 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| weightField | 8 |
| source = `points` (the default) | 0 |
| rowAsCase = `false` (the default) | 3 |

**Append rows** (`append_rows`), in 4 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| labelsAreNumbers | 9 |
| stackUnder | 9 |
| valuesAs | 9 |
| nameSource = `false` (the default) | 4 |

**Sample a raster at points or over areas** (`sample_raster`), in 4 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| qaOperator = `>` | 15 |
| qualityRule = `good` | 10 |
| qualityRule = `produced` | 10 |
| qualityRule = `reliability-good` | 10 |
| qualityRule = `reliability-useful` | 10 |
| unit = `K` | 11 |
| unit = `°F` | 11 |
| method = `cell` (the default) | 13 |
| cellStatistics = `false` (the default) | 9 |
| qaOperator = `>=` (the default) | 15 |

**Rate with a denominator** (`rate`), in 3 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| tableForm = `long` | 5 |
| bandWidth | 6 |
| source = `points` (the default) | 0 |

**Regression** (`regression`), in 3 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| offset | 4 |
| errors = `wald` | 0 |
| level | 4 |

**Polygon layer** (`polygon_input`), in 3 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| inputMethod = `file` | 9 |
| inputMethod = `areas` | 9 |
| minVertices | 10 |
| marginM | 10 |
| clipToBox = `false` (the default) | 9 |

**Study design** (`study_design`), in 3 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| note | 8 |
| computations | 8 |
| answers | 8 |
| table | 8 |

**Find health facilities** (`find_health_facilities`), in 2 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| source = `overture-places` | 0 |
| requireName = `false` | 0 |

**Find literature for each term** (`find_literature_for_terms`), in 2 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| exclude | 2 |
| openAccessOnly = `false` | 1 |
| language | 2 |
| scope = `title-abstract` | 2 |
| cochraneOnly = `true` | 2 |
| cochraneOnly = `false` | 2 |
| preprints = `include` | 2 |
| preprints = `exclude` | 2 |
| scope = `everything` (the default) | 2 |

**Appraise works** (`appraise_works`), in 2 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| includedOnly = `true` | 2 |
| includedOnly = `false` (the default) | 2 |
| classMode = `multiple` (the default) | 1 |

**Appraisal summaries** (`appraised_works_table`), in 2 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| mart = `journal-year` | 0 |
| mart = `decisions` | 0 |
| mart = `classes` | 0 |

**Deduplicate records** (`deduplicate_records`), in 2 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| nameMatch = `fuzzy` | 0 |
| format = `points` (the default) | 0 |
| blockMatch = `exact` (the default) | 0 |

**Raster input** (`raster_input`), in 2 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| populationYear | 9 |
| populationCountry | 9 |

**measure_distance** (`measure_distance`), in 2 examples.

| Setting | Example steps that leave it unset |
| --- | --- |
| unit = `metres` | 0 |
| candidateFilter | 16 |

**Georeferenced map image** (`map_image_input`), in 1 example.

| Setting | Example steps that leave it unset |
| --- | --- |
| controlPoints | 3 |
| placementModel = `shift` | 2 |
| placementModel = `affine` (the default) | 2 |

**Detect unusual counts** (`detect_unusual_counts`), in 1 example.

| Setting | Example steps that leave it unset |
| --- | --- |
| method = `ears-c1` | 0 |
| method = `ears-c3` | 0 |
| method = `farrington` | 0 |
| method = `farrington-noufaily` | 0 |
| method = `historical-limits` | 0 |
| baseline | 5 |
| alpha | 5 |
| minSigma | 5 |
| k | 5 |
| h | 5 |
| lambda | 5 |
| L | 5 |
| periodsPerYear | 5 |
| years | 5 |
| window | 5 |
| reset = `false` (the default) | 2 |

**Line layer** (`line_input`), in 1 example.

| Setting | Example steps that leave it unset |
| --- | --- |
| inputMethod = `border` | 0 |
| inputMethod = `drawn` | 0 |
| file | 2 |
| toleranceM | 2 |

**Shape as a network** (`shape_table_as_network`), in 1 example.

| Setting | Example steps that leave it unset |
| --- | --- |
| shape = `links` | 0 |
| from | 4 |
| to | 4 |
| weight | 4 |
| directed = `true` | 4 |
| noIdentifier = `leave-out` | 2 |
| counting = `fractional` | 0 |
| layout = `none` | 2 |
| directed = `false` (the default) | 4 |

**Street network** (`network_input`), in 1 example.

| Setting | Example steps that leave it unset |
| --- | --- |
| inputMethod = `osm` | 0 |
| inputMethod = `file` | 0 |
| maxNodes | 12 |
| pauseSeconds | 12 |

**Network isochrone** (`isochrone`), in 1 example.

| Setting | Example steps that leave it unset |
| --- | --- |
| direction = `inbound` | 0 |
| fillHoles = `false` (the default) | 0 |

**Network** (`network_output`), in 1 example.

| Setting | Example steps that leave it unset |
| --- | --- |
| chartTitle | 2 |

## Widgets in service that no example uses

| Widget | Classification |
| --- | --- |
| Aggregate points to H3 cells (`aggregate_points_to_h3_cell`) | standard |
| Geometry buffer (`buffer_point`) | standard |
| Keep points inside the area (`clip_points_to_area`) | standard |
| Clip polygons (`clip_polygons`) | standard |
| Clip raster (`clip_raster`) | standard |
| Move points in a donut (`donut_geomask`) | standard |
| Fill interior gaps (`fill_interior_gaps`) | standard |
| Map a column’s terms to a vocabulary (`map_terms_to_vocabulary`) | standard |
| Mean center (`mean_center`) | standard |
| Calculate area (`measure_area`) | standard |
| Point grid (`point_grid`) | standard |
| Reachable corridor (`reachable_corridor`) | standard |
| Reachable junctions (`reachable_nodes`) | standard |
| Snap to street network (`snap_to_network`) | standard |
| Space-time scan (`space_time_scan`) | standard |
| Combined area (`summarize_combined_area`) | standard |
| Convex hull (`summarize_hull`) | standard |
| Summarize points to polygons (`summarize_points_to_polygon`) | standard |
| Travel time over ground (`travel_over_ground`) | standard |
| Travel time band (`travel_time_band`) | standard |
| Voronoi catchments (`voronoi`) | standard |
