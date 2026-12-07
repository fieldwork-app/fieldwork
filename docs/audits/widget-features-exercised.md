# Widget features exercised and not exercised by the worked examples

_Created 2026-12-06 · Updated 2026-12-06_

The practitioner, 2026-12-01: *"An audit of exercised and unexercised widget features based on existing worked
examples. We need to find out why we have unexercised features."* And the same day: *"For both the exercised and
unexercised options, there must have been a recorded reason why they were included or offered. For the exercised
options, we can confirm that the reasons for inclusion were met based on use."* The second part is
[Why each was offered, and whether use meets it](#why-each-was-offered-and-whether-use-meets-it).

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
| Of those, used by an example | | 288 |
| A choice no example makes | | 118 |
| A default no example stores | | 29 |
| A record Fieldwork keeps | | 30 |

Two widgets in service declare no setting beyond their name, Fill interior gaps and Clip polygons; both are in no
example, so neither adds a row.

## Findings

**features-1: 21 widgets in service are in no pinned worked example.** Eight of them are used by projects built into
Fieldwork, which this count leaves out: Voronoi catchments, Clip polygons and Summarize points to polygons
(`src/john-snow.ts`, South London's catchments), Convex hull (South London's extent), Move points in a donut, Mean
center and Aggregate points to H3 cells (`src/geoprivacy-example.ts`), and Space-time scan (`src/hagelloch-example.ts`). All 21 are classed standard. They fall in three families: the geometry steps (Keep points inside the area, Clip polygons, Clip raster, Summarize points to polygons, Convex hull,
Combined area, Voronoi catchments, Point grid, Geometry buffer, Calculate area, Mean center, Move points in a donut,
Aggregate points to H3 cells, Fill interior gaps); the network steps (Snap to street network, Reachable junctions,
Reachable corridor, Travel time band, Travel time over ground); and two single steps, Space-time scan and Map a column’s
terms to a vocabulary. The street networks example reaches networks through Street network and Network isochrone
instead. Each has a recorded reason for being offered ([below](#widgets-in-service-that-no-example-uses)).

**features-2: Detect unusual counts is set three ways out of eight, by one example.** The syndromic surveillance
example runs EARS C2, CUSUM and EWMA, in 5 steps. EARS C1 and C3, Farrington flexible, Farrington–Noufaily and historical limits are
in no example, and neither are the ten settings that tune them (`baseline`, `alpha`, `k`, `h`, `lambda`, `L`,
`periodsPerYear`, `years`, `window`, `minSigma`). Farrington and historical limits read earlier years' counts; whether
the example's span holds enough of them was not checked.

**features-3: no example stratifies a two-by-two table.** `stratumColumn` is set in none of the 10 Two-by-two table
steps. Strata in Oswego's, MERS's and Salmonella's own workflows were queued in this batch (TODO, item 7). **Closed the same
day:** Oswego within sex, MERS within age class and Salmonella
within sex, each in the workflow that asks the question, equal to the lab's check 58
([237](../experiments/237-tests-inside-two-by-two.md)). The tables below are measured after that change, and before the changes closing features-9 and features-12.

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

## Why each was offered, and whether use meets it

Each setting and value above was traced to the reason recorded for it, in this order: the comment on the setting in
`ParamsByType`, the experiment it names, the widget's manual page History, the CHANGELOG, its release file, and the
commit that added it. A reason counts as recorded only with a file and line, or a commit, that states it. For each
setting an example uses, the example's own step was read at its pinned commit and set against that reason: **met**,
**partly** or **not met**. Read on 2026-12-06 by four read-only searches, one for each group of widgets, and checked by
hand where a finding says a setting is not read. Every row, with its reason and source, is under
[Each setting's recorded reason](#each-settings-recorded-reason).

| | Settings and values |
| --- | --- |
| In the 36 widgets the examples use | 465 |
| With a recorded reason | 455 |
| With none recorded | 10 |
| Used by an example | 288 |
| Of those, the use meets the reason | 248 |
| Partly meets it | 28 |
| Does not meet it | 10 |
| Not judged, having no reason to judge against | 2 |

All 21 widgets in service that no example uses have a recorded reason ([below](#widgets-in-service-that-no-example-uses)).

**What it does not establish.** A reason found is the one written down; where a setting was added for one reason and is
used for another, only the written one is judged. "Met" is read from what a step stores and what the code does with it,
not from a run, except where a test is named. The search for a reason cites a source for each row; the sources were not
all reread by hand.

**features-9: ten settings the examples store are never read.** Deduplicate records in both table-format examples
(open-access journals, DR Congo Ebola) stores a name field, a fuzzy threshold, two distances and two match thresholds;
in table mode it reads only the columns to block on and compare and how to match them
(`src/deduplicate-table.ts:60-106`), and both match exactly, so the fuzzy threshold is never read either. Sierra
Leone's Find health facilities runs from a list and returns before it reads its source, its kinds, its country, which is
`PHL`, the Philippines, or its confidence (`src/health-facilities.ts:265`). Point data in Oswego, the rulesets and sea
level store sequential pin IDs on imported layers where no pin is placed. Appraise works in the open-access example is
set to one class a work, and no work is classed. Each looks exercised in the count above and is not. **Closed the same
day** (the practitioner: *"We have to fix the rest of these settings."*): a step now keeps only the settings its form
reads, one rule (`src/unread-settings.ts`) applied when a workflow is opened and when a dialog applies; Sierra Leone's
`PHL` came from the conversion of the retired healthsites widget, which stood it in, and no longer does. The six
examples were rebuilt without them, and `tests/examples-keep-only-read-settings.test.mjs` fails on any example that keeps
one (Deduplicate records 0.7.0, Find health facilities 0.6.0, Point data 0.21.0). The test found two more than the
audit: sea level's confidence on its facilities step, which only Overture reads, in all three workflows, and its third
workflow's pin IDs, stored in the packaged form the audit's reader missed.

**features-10: some settings are used, but not for the case they were added for.** Total within groups' aggregate was
added for South London's Dulwich assumptions, done by hand; South London has no such step. Map's class of each pin was
added for Snow's water intakes and tidal limit; it is used for burden and case counts. Regression's overdispersed errors
were added for London ozone, which is not pinned; Brazil uses them. Brazil's elevation step stores a column name and a
unit that a satellite source does not read: the product names the column, and the names agree by coincidence
(`src/run-raster.ts:39-59`). 28 uses are judged partly met in all; each is in the table below with what falls short.

**features-11: unused settings were mostly added for a named case that a reachable example holds.** Polygon layer's
file source for Snow's three supply zones, whose file the South London example carries and no step reads; its margin
for South London's 5,000 m; Append rows' numeric labels for Brazil's lag-response figure; column descriptions for the
NYC and Salmonella codebooks (experiment 172); Regression's offset for person-time or population, where Brazil fits
Poisson models on counts and holds population; Farrington and historical limits for a seasonal baseline (experiment
228). Several more are met by the projects built into Fieldwork, not by a pinned example: the p = 0.05 line on a panel,
columns as panels and the population pyramid (Hagelloch), a line to the case that infected each (Hagelloch), the
pump-handle date marked on the axis and points drawn for context (South London).

**features-12: the literature examples never appraise.** Both stop before any work is decided, as their READMEs say, so
the appraisal, its classes, *included only* and the decisions and classes tables are never used. They were added for
PRISMA counts from each reviewer's decisions ([232](../experiments/232-terms-looked-up-and-appraised.md)). **Closed the
same day** (the practitioner: *"Literature should have option to be single class or multi-class per work … Exercising
this means giving a few examples within the worked example."*): the journals example decides six works on title and
abstract and gives each one literature type; DR Congo Ebola decides seven and classes them by what they are about, any
number of classes a work, from a class table of its own. Both add the decisions and classes tables. The decisions and
classes are drafted under the examples' name, *Fieldwork worked example*, for the practitioner's review. *Included
only* and full-text decisions are still in neither.

**features-13: provenance is missing where the record asks for it on every input** (`src/input-provenance.ts`, the
practitioner, 2026-10-27). Tabular data in 4 of the 15 examples that use it, Point data in 1 of 7, Nigeria's and
Salmonella's polygon layers (a digest only), the sea-level example's three rasters, every Street network step in DR
Congo, and three study areas in South London and one in the rulesets without who drew them. South London's Table IX
records 0 bytes and no digest.

**features-14: ten settings have no recorded reason.** Map's and Table's count of point inputs, Map's network input
mode, Rate's multiplier, Regression's interval level, Tabular data's source, Study area's one source (drawn), Find
health facilities' *require a name* either way, and Network's chart title, which no control sets. For these, the reason
is a question for the practitioner.

**Unused and expected.** Chart's and Table's earlier input modes exist so a workflow saved under them keeps drawing what
it drew (`src/types.ts:842`); their being unused is not a gap.

## The four candidate reasons, against the record

The practitioner's four candidate reasons for a feature no example uses were: built for a question no example asks,
superseded, waiting on data, and never asked for. Against the recorded reasons above: **built for a question no pinned
example asks** covers most of them (features-11), several of which a built-in project asks instead; **superseded** covers
the earlier input modes, kept so saved workflows still draw; **waiting** covered strata, closed the same day
(features-3). **Never asked for** fits only the ten settings with no recorded reason (features-14). A first attempt to
date each setting's origin from commits returned unrelated commits for common values such as `'none'`, so origin dates
are not reported.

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
| Two-by-two table (`two_by_two`) | 5 | 12 of 13 | 0 | 1 | 0 |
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
| presentation | 109 |
| totalsAsserted = `false` (the default) | 106 |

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

| Widget | Recorded reason | Source | Used in Fieldwork itself | What an example would need |
| --- | --- | --- | --- | --- |
| Aggregate points to H3 cells (`aggregate_points_to_h3_cell`) | Geoprivacy 'Group data': "count locations in each cell, then release only cells meeting a minimum occupancy... Admit as a distinct processing primitive" (from the CDC Ma… | docs/experiments/35-cholera-geoprivacy-workflow.md:15; widgets/releases/aggregate_points_… | Yes: built-in workflow snow-geoprivacy, src/geoprivacy-example.ts:31; listed as its only… | Release point locations at H3-cell level with a minimum occupancy. Recorded plan: TODO.md:2247 (item 32): spin geoprivacy off as worked exa… |
| Geometry buffer (`buffer_point`) | "the useful case is a point and a distance: the area this gauge speaks for, everything within 5 km of this facility"; previously welded inside `facilities`. | docs/experiments/68-area-around-a-point.md:12-16; widgets/releases/buffer_point/0.1.0.jso… | Walkthrough only (src/spatial-walkthroughs.ts); tests/buffer-point.test.mjs etc. No built… | Recorded first case, TODO.md:879: South Sudan and DR Congo -> Line layer (shared border) -> Area around (1 mile, South Sudan's side) -> Fin… |
| Keep points inside the area (`clip_points_to_area`) | A North Kivu facility search returned 961 places, 526 in Uganda and Rwanda; "no widget answered 'keep the ones inside this area'". | commit f591f7b4 (2026-10-20) body; widgets/releases/clip_points_to_area/0.1.0.json:63 | Walkthrough (TODO.md:670 says it got Show me how in 0.163.0); 15 test files. No built-in… | Clip a bounding-box-sourced point layer (e.g. Find health facilities over North Kivu, the DRC Ebola example's ground) to the jurisdiction's… |
| Clip polygons (`clip_polygons`) | John Snow catchment primitives: "Can a practitioner distinguish proximity allocation, network reachability and population aggregation by connecting reusable widgets"; Vo… | docs/experiments/32-john-snow-primitives.md:9,19-21; widgets/releases/clip_polygons/0.1.0… | Yes: snow-voronoi and snow-isochrone, src/john-snow.ts:17 (src/project.ts:182 (built-in p… | Already met by the built-in Snow workflows; an external example would clip catchments or bands to a reporting area before counting points i… |
| Clip raster (`clip_raster`) | Practitioner: study area as "a 'cookie cutter' for raster zonal statistics, remote-sensing/NetCDF clipping"; kept 2026-11-11: "Not duplicated; they stay, with no worked… | docs/experiments/02-area-computation-and-resource-scope.md:14; widgets/releases/clip_rast… | No built-in workflow now; tests (tests/raster.test.mjs and 8 others). | Mask a (non-streamed) raster to a study area and pass a raster on, where Sample a raster's totals are not what is wanted (old-naledi-audit.… |
| Move points in a donut (`donut_geomask`) | Geoprivacy 'Move data': "move each located point a sampled distance within a configured annulus... Admit as a distinct processing primitive." | docs/experiments/35-cholera-geoprivacy-workflow.md:12; widgets/releases/donut_geomask/0.1… | Yes: snow-geoprivacy, src/geoprivacy-example.ts:15; worked-example-audit.md:48 | TODO.md:2247 (item 32, practitioner 2026-11-12): geoprivacy worked examples of their own, 'moving points (donut geomasking, and how far the… |
| Fill interior gaps (`fill_interior_gaps`) | "isochrone's fillHoles as a step of its own, and it is what Advanced-1 NB03 does"; asked first whether a hole-filling primitive is reusable elsewhere. | widgets/releases/fill_interior_gaps/0.1.0.json:54; docs/experiments/88-filling-interior-g… | No built-in workflow; tests/fill-interior-gaps.test.mjs only. No manual page docs/widgets… | A walking-catchment composition (snap -> reachable junctions -> corridor) presented as solid bands, the choice isochrone's fillHoles makes… |
| Map a column’s terms to a vocabulary (`map_terms_to_vocabulary`) | Practitioner 2026-11-24: "Can we create a WikiData data retriever widget that takes a table, enables user to select a column and adds a column with a Wikidata link". | docs/experiments/232-terms-looked-up-and-appraised.md:20-22; widgets/releases/map_terms_t… | No built-in workflow; tests (tests/vocabulary-map.test.mjs and 3 browser tests). | 232:458 names it for the literature search: 'a worked example's literature step, the first candidate being the Ebola and mining question...… |
| Mean center (`mean_center`) | Geoprivacy comparison: "Compute the unweighted arithmetic mean of projected point coordinates... Admit as a reusable processing primitive, once for each point branch." | docs/experiments/35-cholera-geoprivacy-workflow.md:13; widgets/releases/mean_center/0.1.0… | Yes: snow-geoprivacy, src/geoprivacy-example.ts:18-19 (two nodes, original and moved); wo… | Measure how far a point set's centre shifts after masking (TODO.md:2247 item 32), or describe location balance of any point layer. |
| Calculate area (`measure_area`) | Practitioner, prototype feedback 2026-10-05: "Calculate the area bounded by the polygon; select metric or imperial units", then "Or should that be a computation?" | docs/experiments/02-area-computation-and-resource-scope.md:11-12; release 0.1.0.json:54 i… | No built-in workflow; 12 test files. | State a study area's or a unit's area (e.g. as a rate denominator); note 0.4.0 refuses outlines with overlapping parts (docs/widgets/measur… |
| Point grid (`point_grid`) | Old Naledi's sample locations, generalised 2026-10-12; kept 2026-11-11 by the practitioner: "Not duplicated; they stay, with no worked example". Audit: "Generating a reg… | docs/audits/old-naledi-audit.md:36,47; docs/audits/widget_audit.md:60; commits 6b796942,… | No built-in workflow now; tests/shared-samples.* and tests/widget-renames.test.mjs. No ma… | Regular sample locations at a stated spacing inside an area, e.g. points to time to the nearest facility or to sample a raster at. |
| Reachable corridor (`reachable_corridor`) | "Fifth of the six primitives an isochrone composition needs, and the one that makes the chain produce a polygon"; answers experiment 78: can visible steps do what the mo… | commit 595c92af; widgets/releases/reachable_corridor/0.1.0.json:59; docs/experiments/84-r… | No built-in workflow; tests. No manual page docs/widgets/reachable_corridor.md exists. Pr… | Build the Snow walking catchment from the components instead of Network isochrone (84:66: 'replacing it is the next question'); or accept t… |
| Reachable junctions (`reachable_nodes`) | "Fourth of six primitives an isochrone composition needs"; Dijkstra lifted from isochrone unchanged; settles the carrier question without a new port type. | commit 53682e10; widgets/releases/reachable_nodes/0.1.0.json:58; docs/experiments/83-reac… | No built-in workflow; tests. Covered by the 2026-10-29 ruling (64:582). | Same as reachable_corridor; also TODO.md:543 (0.219): compare Reachable junctions along streets against Travel time over ground for Nigeria… |
| Snap to street network (`snap_to_network`) | Extracted from isochrone, which snaps inside and admits the distance is 'reported but not charged'; "on a node of its own that admission is visible and mappable." | commit 1290029a; widgets/releases/snap_to_network/0.1.0.json:58; docs/experiments/82-snap… | No built-in workflow; 12 test files. Covered by the 2026-10-29 ruling. | Route from sites not on a road and show how far each moved (snapDistanceM), e.g. Snow's pumps on the Soho network (82:60). |
| Space-time scan (`space_time_scan`) | Practitioner 2026-11-10: "Let's do space time"; the first widget under Detect (experiment 200). | docs/experiments/200-operational-epidemiology.md:228-229; widgets/releases/space_time_sca… | Yes: hagelloch-cluster, src/hagelloch-example.ts:202,223 (src/project.ts:183 (built-in pr… | A line list with dates and places, no population, over a span where a retrospective permutation scan discriminates (the Sierra Leone remova… |
| Combined area (`summarize_combined_area`) | "Second of the six primitives an isochrone composition needs"; competency question "What area do all of these cover together?" | docs/experiments/81-combined-area.md:7-10,38 (D10 'Not yet'); commit fac04725; widgets/re… | No built-in workflow; 2 test files. Its manual page has no History section. | Several facilities' or outbreaks' areas treated as one, reporting overlap (81:10-12). |
| Convex hull (`summarize_hull`) | "What area do these points cover?" Derived from PHI notebooks: Advanced-2 NB02 hulls deaths to bound Voronoi; Advanced-1 NB03 hulls the reached network. | docs/experiments/80-convex-hull.md:10-18; commit 7521cccf (2026-10-10, as summarise_hull)… | Yes: snow-extent, src/john-snow.ts:98 (src/project.ts:182 (built-in project cholera-londo… | 80:39: 'The Snow examples would use it where they currently draw a rectangle' (met by snow-extent); externally, the observed extent of case… |
| Summarize points to polygons (`summarize_points_to_polygon`) | John Snow catchment primitive (summarize_polygons): count deaths per catchment; same experiment-32 question as Voronoi and Clip polygons. | docs/experiments/32-john-snow-primitives.md:9,22; widgets/releases/summarize_points_to_po… | Yes: snow-voronoi and snow-isochrone, src/john-snow.ts:18 | Count or total points per polygon (cases per catchment or per unit) in an external example. |
| Travel time over ground (`travel_over_ground`) | "Added for campaign microplanning, where most of the walk to a settlement is not on a mapped road"; GRID3 roads are CC BY-SA, MAP friction surface CC BY 4.0. | docs/widgets/travel_over_ground.md:59-62; docs/experiments/231-travel-time-over-ground.md… | No built-in workflow; tests/travel-over-ground.browser.mjs. | TODO.md:606 (item 4) and :543 (0.219/0.221): Nigeria immunization microplanning, a state's cells timed to the nearest facility over the Mal… |
| Travel time band (`travel_time_band`) | "The rings of an isochrone map... are not four traversals: a cumulative band is a subset"; isochrone recomputes the whole Dijkstra per threshold. | docs/experiments/85-travel-time-bands.md:13-19,83 (D10 'Not yet'); commit 170728af; widge… | No built-in workflow; tests. No manual page docs/widgets/travel_time_band.md exists. Cove… | Snow's 1/5/10/15-minute rings built from one traversal banded four ways, instead of Network isochrone's thresholds. |
| Voronoi catchments (`voronoi`) | John Snow 'which pump was nearest' catchments: "Can a practitioner distinguish proximity allocation, network reachability and population aggregation by connecting reusab… | docs/experiments/32-john-snow-primitives.md:9,13; widgets/releases/voronoi/0.1.0.json:58;… | Yes: snow-voronoi, src/john-snow.ts:16 (src/project.ts:182 (built-in project cholera-lond… | Nearest-site catchments for sites in an external example (e.g. nearest facility). |

## Each setting's recorded reason

Every setting and value of the 36 widgets the examples use. *Used* is by a pinned example. Where the use only partly meets the reason, or does not, what falls short follows.

**Append rows** (`append_rows`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| nameSource = `true` | yes | Practitioner 2026-11-03: "naming the source of rows should be an option in the Inspector." | docs/experiments/166-append-and-merge.md:42-48 | met |
| nameSource = `false` | no | Default: rows are stacked without a source column (same record). | docs/experiments/166-append-and-merge.md:42-48; src/append-rows.ts:271 | unused |
| sourceColumn | yes | The column naming each row's table, when the source is named. | commit 86c778b8; docs/experiments/166-append-and-merge.md:48 | met |
| firstLabel | yes | Label for the first table's rows, when the source is named (0.1.0, two tables). | commit 86c778b8 | met |
| secondLabel | yes | Label for the second table's rows (0.1.0). | commit 86c778b8 | met |
| newKey | yes | Practitioner 2026-11-03: create a new primary key when appended keys repeat, keeping source and old key as an alternate key. | docs/experiments/166-append-and-merge.md:42-50 | met |
| tableCount | yes | Experiment 181: Append rows takes any number of tables, not four in a chain. | src/types.ts:347; docs/experiments/181-lag-response-figure.md:68,100 | met |
| labels | yes | A label per table (experiment 181). | docs/experiments/181-lag-response-figure.md:100 | met |
| labelsAreNumbers | no | Experiment 181: a lag label becomes a number by declaration, with a unit, for the lag-response figure. | docs/experiments/181-lag-response-figure.md:85-88,100 | unused |
| stackUnder | no | A table's own column stacked under the first table's name (2026-11-20): DR Congo's census names provinces in province, models in name. | src/types.ts:349-350; docs/widgets/append_rows.md History 0.4.0 | unused |
| valuesAs | no | Every table's value column under one name (2026-11-29): a census arrives as total beside models' population. | src/types.ts:351-352; docs/widgets/append_rows.md History 0.7.0 | unused |

**Apply ruleset** (`apply_ruleset`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| ruleset | yes | 'the palette offers one rule-application widget and the practitioner says what it should apply' (2026-10-14) | src/types.ts:529-534; commit f36c0a40 | met |
| parameters | yes | 'the numbers a practitioner can change without rewriting a rule' | src/types.ts:561-562; commit f36c0a40 | met |
| bindings | yes | Exp 200: 'which column fills each input a published ruleset declares' | src/types.ts:543-545; commit 96d2157d | met |
| declaredFacts | no | Heat alert retired into it: 'an unstated condition is not a false one' | src/types.ts:546-556; commit 60cd87ac | unused |
| authored | yes | Practitioner 2026-10-15: 'a worked example just for the ruleset widget to exercise different ruleset conditions' | commit d700eed6; src/types.ts:557-565 | met |

**Appraisal summaries** (`appraised_works_table`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| mart = `authors` | yes | Marts: "authorships for networks" (the practitioner, 2026-11-30: "Appraise works for marts"). | docs/experiments/232-terms-looked-up-and-appraised.md:815-817,826-830 | met |
| mart = `countries` | yes | "work by country for the map". | docs/experiments/232-terms-looked-up-and-appraised.md:815-817,826-830 | met |
| mart = `journal-year` | no | "journal by year for reach". | docs/experiments/232-terms-looked-up-and-appraised.md:815-817,826-830; widgets/releases/a… | unused |
| mart = `decisions` | no | "decisions with reasons for the PRISMA flow". | docs/experiments/232-terms-looked-up-and-appraised.md:815-817,826-830 | unused |
| mart = `classes` | no | "One row per class of a work" (0.2.0), after the class table of 2026-12-04. | widgets/releases/appraised_works_table/0.2.0.json; src/appraise-works.ts:57-60 | unused |

**Appraise works** (`appraise_works`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| includedOnly = `true` | no | Works out "one row per work ... a setting giving included only"; "included only never counts them as excluded". | docs/experiments/232-terms-looked-up-and-appraised.md:495,500-501 | unused |
| includedOnly = `false` | no | Every work, with where it stands (the default). | docs/experiments/232-terms-looked-up-and-appraised.md:501; src/appraise-ui.ts:24 | unused |
| classMode = `single` | yes | The practitioner, 2026-12-04: "a custom classification table so I can classify papers ... either as single class or multi-class label". | src/appraise-works.ts:57-60 | not met: Open access sets single with 19 Literature types connected, but no work is classed (README:34-35 "none given yet"), so the mode constrains nothing. |
| classMode = `multiple` | no | Same quote; multiple is the default (CLASS_DEFAULT_MODE). | src/appraise-works.ts:57-67 | unused |
| classificationsApplied | no | Apply gives the steps after it the decisions made so far; the panel says how many are not yet applied. | widgets/releases/appraise_works/0.3.0.json; commit 5c0801d6 | unused |
| appraisal | no | Decisions "each a person's with who and when, appended and never written over"; PRISMA 2020 counts read from them. | src/types.ts:615-616; docs/experiments/232-terms-looked-up-and-appraised.md:537-540 | unused |
| appraisalRef | no | Decisions "kept in the payload store under appraisalRef". | src/types.ts:615-616; docs/experiments/232-terms-looked-up-and-appraised.md:876 | unused |
| applied | no | "How many of the decisions the steps after are given, set by Apply; absent, every one." | src/types.ts:617-618; widgets/releases/appraise_works/0.3.0.json (commit 18ab9e8a) | unused |

**Cases by period** (`case_series`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| source = `points` | no | Cases by period 'reading either a point layer or a keyed table' | commit 9e1c3c8b | unused |
| source = `table` | yes | Same record; 'give it John Snow's own daily table' | commit 9e1c3c8b | met |
| dateField | yes | Counts per period 'from a declared date attribute' | commit 9e1c3c8b | met |
| dateKind | yes | 'the kind of date is required: fw:CaseSeriesShape rejects a series that does not say what it is a series of' | commit 9e1c3c8b | met |
| period | yes | 'counts cases per day, week or month'; periods with no cases kept | commit 9e1c3c8b | met |
| weightField | no | 'optionally weighted where one row stands for several cases' | commit 9e1c3c8b | unused |
| splitBy | yes | 'an epidemic curve stacked by a column; Hagelloch's curve by school class' (exp 210) | src/types.ts:513; commit a829c317 | met |
| rowAsCase = `true` | yes | 'a table whose rows are each one case, counted once by a named case column' (MERS waves) | src/types.ts:514; commit 4d9cd1f1 | met |
| rowAsCase = `false` | no | Same record; absent, a table row counts as many cases as its value | src/types.ts:514 | unused |
| caseId | yes | 'the column naming each case, so a case in several rows counts once' | src/types.ts:515 | partly: Set by Oswego (ID), MERS (id), syndromic (visit_id); whether any case spans several rows there was not checked. |

**Chart** (`chart_output`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| figure = `bars` | no | A table 'with categories with numeric values... can be presented as a chart' (bars; 'the default', types.ts:815) | commit 9744d58e; src/types.ts:815 | unused |
| figure = `tree` | yes | Who infected whom 'as chains over time (experiment 200, step 5)' | src/types.ts:815-816; commit c4a44db8 | met |
| figure = `pyramid` | no | 'Chart draws a population pyramid'; Hagelloch's cases by age and gender drawn this way (exp 210) | commit dd2300c1 | unused |
| figure = `stacked` | yes | 'Stacked bars for a split series, one Okabe-Ito colour a value' (Hagelloch's curve by school class) | commit a829c317 | met |
| figure = `series` | yes | SERIES TOGETHER (2026-11-21): values of a column in one panel as bars, line or dashed line | src/types.ts:820-822; commit a6d26eb1 | met |
| figure = `dots` | yes | EVERY ROW A MARK (exp 235): 'Made for Rio de Janeiro's 8,188 ground temperature rows' | src/types.ts:818; commit cb2462d0 | met |
| figure = `strip` | yes | EVERY ROW A MARK (exp 235): 'Made for Rio de Janeiro's 8,188 ground temperature rows' | src/types.ts:818; commit cb2462d0 | met |
| figure = `heatmap` | yes | EVERY ROW A MARK (exp 235): 'Made for Rio de Janeiro's 8,188 ground temperature rows' | src/types.ts:818; commit cb2462d0 | met |
| figure = `xy` | yes | EVERY ROW A MARK (exp 235): 'Made for Rio de Janeiro's 8,188 ground temperature rows' | src/types.ts:818; commit cb2462d0 | met |
| points | yes | The columns the dots, range, heat map or two-number forms read (exp 235) | src/types.ts:818 | met |
| seriesMarks | yes | 'only those given a mark are drawn' in series together (2026-11-21) | src/types.ts:820-821 | met |
| signals | yes | 'the periods where the series from is 1, marked by a triangle on the series on' | src/types.ts:821-822 | met |
| tree | yes | Columns naming each case, its infector and date; a written value for no source (2026-11-12) | src/types.ts:816,825; commit dc04f481 | met |
| panelsBy | yes | Practitioner 2026-11-04: 'How do we show the dependent and independent variables moving together through time?' | docs/experiments/174-variables-moving-together-through-time.md:9; src/types.ts:827 | met |
| panelMarks | yes | 'panelMarks names a mark per panel' (bars or a line per panel, exp 174) | src/types.ts:828; commit 8693dd16 | met |
| shade | yes | 'shade marks a period across every panel' (0.16.0: 'a period shaded across them all') | src/types.ts:828; commit 8693dd16 | met |
| panelColumns | no | COLUMNS AS PANELS: 'as Hagelloch's daily scan draws its p-value over the cases known' | src/types.ts:830-831; commit 97ae292f | unused |
| panelLines | no | A LINE AT A STATED VALUE in a panel, dashed, labelled: 'p = 0.05 on a p-value' | src/types.ts:833 | unused |
| markedDates | no | Dates marked with the practitioner's label; 'Snow's curve marks the day the pump handle came off' (exp 210) | src/types.ts:835; commit ce49b378 | unused |
| ratioScale = `log` | no | For a ratio estimate, 'a log scale and a dashed line at 1, on unless turned off' (exp 181) | src/types.ts:836-837; commit 77370255 | unused |
| ratioScale = `linear` | no | Same record: the log scale 'on unless turned off' -- linear is the turning off | src/types.ts:836; docs/widgets/chart_output.md:206-207 | unused |
| referenceLine = `true` | no | 'a dashed line at 1' marks no association (exp 181) | src/types.ts:836; docs/widgets/chart_output.md:206 | unused |
| referenceLine = `false` | no | Turnable off ('on unless turned off'); no reason for turning it off recorded | src/types.ts:836 | unused |
| keyColumn | yes | Which key column labels the bars; 'a stated choice for one with several. Nothing is guessed' | src/types.ts:838-841 | met |
| inputMode = `decisions` | no | 'Retained so a workflow saved under the old modes keeps drawing what it drew' | src/types.ts:842-843 | unused |
| inputMode = `polygons` | no | Same: retained for workflows saved under the old modes | src/types.ts:842-843 | unused |
| renderer = `html` | no | Exp 37: 'classic HTML bars (default)' kept so saved workflows stay compatible | docs/experiments/37-vega-lite-chart-spike.md:9,24 | unused |
| renderer = `vega-lite` | yes | Exp 37: 'locally bundled Vega-Lite' with title, legend and SVG export; spec kept in the receipt | docs/experiments/37-vega-lite-chart-spike.md:9,24 | met |
| mark = `bar` | yes | Exp 37: bars or dots as the presentation mark ('A chart mark is not a new epidemiological measure') | docs/experiments/37-vega-lite-chart-spike.md:9 | met |
| mark = `point` | no | Exp 37: 'Vega-Lite bars/dots' | docs/experiments/37-vega-lite-chart-spike.md:9,18 | unused |
| mark = `line` | no | Added with 0.16.0 'variables moving together through time'; no reason for a line mark itself recorded | commit 8693dd16; docs/widgets/chart_output.md:47 | unused |
| orientation = `horizontal` | yes | 'Bars read best horizontally when the labels are long or there are many of them; 32 sub-districts is many' | docs/widgets/chart_output.md:48-49; exp 37:9 | met |
| orientation = `vertical` | yes | Exp 37: bars 'horizontally or vertically' | docs/experiments/37-vega-lite-chart-spike.md:9 | met |
| chartTitle | yes | Exp 37: title, subtitle, axis labels and source note 'included in the rendered SVG' so the figure stands alone | docs/experiments/37-vega-lite-chart-spike.md:9,24 | met |
| subtitle | yes | Exp 37: title, subtitle, axis labels and source note 'included in the rendered SVG' so the figure stands alone | docs/experiments/37-vega-lite-chart-spike.md:9,24 | met |
| xAxisTitle | yes | Exp 37: title, subtitle, axis labels and source note 'included in the rendered SVG' so the figure stands alone | docs/experiments/37-vega-lite-chart-spike.md:9,24 | met |
| yAxisTitle | yes | Exp 37: title, subtitle, axis labels and source note 'included in the rendered SVG' so the figure stands alone | docs/experiments/37-vega-lite-chart-spike.md:9,24 | met |
| colorByCategory = `true` | no | Exp 37: 'optional category-color legend'; at most six hues (manual) | docs/experiments/37-vega-lite-chart-spike.md:9; docs/widgets/chart_output.md:51-52 | unused |
| colorByCategory = `false` | no | Same record; off is the default (one fixed colour) | docs/experiments/37-vega-lite-chart-spike.md:35 | unused |
| sourceNote | yes | Exp 37: title, subtitle, axis labels and source note 'included in the rendered SVG' so the figure stands alone | docs/experiments/37-vega-lite-chart-spike.md:9,24 | met |
| bandMeasure = `cumulative` | no | 'Cumulative stays the default and emits no transform at all' | commit c268bdc6 | unused |
| bandMeasure = `difference` | no | To draw 'the chart NB04 prints, which shows the difference between neighbouring bands' (exp 86) | commit c268bdc6 | unused |
| barOrder = `category` | no | Practitioner 2026-10-31: 'category name-ordered (current display)' | tests/a-chart-orders-its-bars.test.mjs:8-10 | unused |
| barOrder = `largest` | yes | Practitioner 2026-10-31: bars 'ordered from largest to smallest'; South London's chart was labelled 'ranked' yet drew alphabetically | tests/a-chart-orders-its-bars.test.mjs:7-11 | met |
| barOrder = `smallest` | yes | Same quote: 'or reverse' | tests/a-chart-orders-its-bars.test.mjs:8-9 | met |

**Deduplicate records** (`deduplicate_records`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| pointInputCount | no | Record of how many point layers are linked (record linkage across point layers). | src/types.ts:665-669 | unused |
| nameField | yes | Practitioner 2026-10-20: facilities deduplicated by name and point location; the name column. | src/deduplicate-points.ts:7-9 | not met: Stored ("name") in both table-format examples, where it is not read: table mode reads blockColumns and compareColumns. |
| format = `points` | no | Absent means points, as every workflow before 2026-11-02; OSM and Overture facilities over one area (2026-10-20). | src/types.ts:670; src/deduplicate-points.ts:7-9 | unused |
| format = `table` | yes | Practitioner 2026-11-02: the deduplicate widget generalised to other formats; a repeated key is a problem inside one table. | src/deduplicate-table.ts:6-13 | met |
| blockColumns | yes | Only rows sharing the blocking columns are candidates; by default the declared primary key. | src/deduplicate-table.ts:14-15 | met |
| blockMatch = `exact` | no | Identifying columns matched as written, the default. | src/deduplicate-table.ts:21-24 | unused |
| blockMatch = `folded` | yes | 2026-12-05, a literature search's titles: case and punctuation set aside, so two spellings of one title are one. | src/deduplicate-table.ts:21-24 | met |
| compareColumns | yes | Every compared column must agree to merge on its own; any disagreement goes to a person. | src/deduplicate-table.ts:16-18 | met |
| nameMatch = `exact` | yes | "By name can be algorithmic match or exact match" (2026-10-20). | src/deduplicate-points.ts:7-9 | met |
| nameMatch = `fuzzy` | no | Same quote: algorithmic (Jaro-Winkler) name match. | src/deduplicate-points.ts:7-9,18-19 | unused |
| fuzzyThreshold | yes | Practitioner 2026-10-21: "Thresholds are knobs and settings should show up in N3 receipts." | src/types.ts:665-668 | not met: 0.88 stored in both, but read only when nameMatch is fuzzy; both use exact. |
| blockDistanceM | yes | Only pairs within this distance are candidates; a knob in the receipt (2026-10-21). | src/deduplicate-points.ts:16-17 | not met: 500 stored in both table-format steps, where distance is not read. |
| nearDistanceM | yes | Points this near agree on location (record-linkage contracts, 2026-10-21). | src/deduplicate-points.ts:7-10; src/deduplicate-points.ts:162 | not met: 50 stored in both table-format steps, where it is not read. |
| matchThreshold | yes | At or above it a pair is a match, merged automatically when uncertainty is very low (2026-10-21). | src/deduplicate-points.ts:20-24 | not met: 2 stored in both table-format steps; table mode requires every compared column to agree instead. |
| reviewThreshold | yes | Between review and match a pair waits for a person: "a human gate when uncertainty is at a certain threshold". | src/deduplicate-points.ts:20-24 | not met: 1 stored in both table-format steps, where it is not read. |
| decisions | no | The review band's human answers, each pinned to a signature of the pair so editing a record lapses it. | src/types.ts:667-669 | unused |

**Detect unusual counts** (`detect_unusual_counts`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| timeField | yes | Exp 228 D3: 'The periods' column must be named' | docs/experiments/228-detect-unusual-counts.md:35 | met |
| groupField | yes | 'one series or one per groupField' (2026-11-21) | src/types.ts:341-342 | met |
| method = `ears-c1` | no | Practitioner 2026-11-21: 'Then let's do CUSUM, EWMA and syndromic surveillance'; 'a practitioner asks for CUSUM, EWMA or EARS by name' | docs/experiments/228-detect-unusual-counts.md:13-14,33 | unused |
| method = `ears-c2` | yes | Practitioner 2026-11-21: 'Then let's do CUSUM, EWMA and syndromic surveillance'; 'a practitioner asks for CUSUM, EWMA or EARS by name' | docs/experiments/228-detect-unusual-counts.md:13-14,33 | met |
| method = `ears-c3` | no | Practitioner 2026-11-21: 'Then let's do CUSUM, EWMA and syndromic surveillance'; 'a practitioner asks for CUSUM, EWMA or EARS by name' | docs/experiments/228-detect-unusual-counts.md:13-14,33 | unused |
| method = `cusum` | yes | Practitioner 2026-11-21: 'Then let's do CUSUM, EWMA and syndromic surveillance'; 'a practitioner asks for CUSUM, EWMA or EARS by name' | docs/experiments/228-detect-unusual-counts.md:13-14,33 | met |
| method = `ewma` | yes | Practitioner 2026-11-21: 'Then let's do CUSUM, EWMA and syndromic surveillance'; 'a practitioner asks for CUSUM, EWMA or EARS by name' | docs/experiments/228-detect-unusual-counts.md:13-14,33 | met |
| method = `farrington` | no | Open item 7: Farrington flexible for 'the seasonal baseline (2) and the weekly pattern (3)' | docs/experiments/228-detect-unusual-counts.md:105,142-149 | unused |
| method = `farrington-noufaily` | no | Same record: Farrington 'with Noufaily's settings' (Noufaily et al. 2013) | docs/experiments/228-detect-unusual-counts.md:105,148 | unused |
| method = `historical-limits` | no | Open item 8: 'what weekly notifiable tables used; computable by hand' | docs/experiments/228-detect-unusual-counts.md:106,149 | unused |
| baseline | no | EARS: periods in the baseline (7); D5: the method's settings 'live on the step' | src/aberration.ts:28; docs/experiments/228-detect-unusual-counts.md:37 | unused |
| alpha | no | EARS: 'the false-alarm rate a threshold is set for' | src/aberration.ts:29 | unused |
| minSigma | no | 'so a flat baseline does not alarm on any rise' | src/aberration.ts:30 | unused |
| baselinePeriods | yes | CUSUM, EWMA: 'the first periods, whose mean... is the expected level' | src/aberration.ts:31 | met |
| k | no | CUSUM slack, 'R's defaults' (1.04) | src/aberration.ts:32 | unused |
| h | no | CUSUM decision interval, 'R's defaults' (2.26) | src/aberration.ts:32 | unused |
| reset = `true` | yes | CUSUM: 'start again from zero after a signal' -- no reason for offering it recorded | src/aberration.ts:33 | partly: Syndromic sets it on every CUSUM; why to reset is not on record, only what it does. |
| reset = `false` | no | Same record; absent, the sum carries on | src/aberration.ts:33 | unused |
| lambda | no | EWMA: 'the weight on the newest period (0.3)' | src/aberration.ts:34 | unused |
| L | no | EWMA: 'the width of the limit in standard deviations (3)' | src/aberration.ts:34 | unused |
| periodsPerYear | no | Farrington/historical limits: periods in a year (52), years of the past (5), periods either side (3) | src/aberration.ts:35-36; docs/experiments/228-detect-unusual-counts.md:147 | unused |
| years | no | Farrington/historical limits: periods in a year (52), years of the past (5), periods either side (3) | src/aberration.ts:35-36; docs/experiments/228-detect-unusual-counts.md:147 | unused |
| window | no | Farrington/historical limits: periods in a year (52), years of the past (5), periods either side (3) | src/aberration.ts:35-36; docs/experiments/228-detect-unusual-counts.md:147 | unused |

**Find health facilities** (`find_health_facilities`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| mode = `area` | yes | Facilities inside a study area, the widget's first form; the study area is required. | docs/experiments/71-health-facility-sources.md:108-112; src/types.ts:597-598 | met |
| mode = `list` | yes | Practitioner 2026-11-06/08: geocode the line list's organisation units by matching registers. | docs/experiments/190-find-health-facilities-from-a-list.md:9-14 | met |
| list | yes | The list's settings: name column, registers in order, spelling allowed, area markers (experiment 190). | docs/experiments/190-find-health-facilities-from-a-list.md:24-30; docs/widgets/find_healt… | met |
| registerRetrieved | yes | Record Fieldwork keeps: which registers, under what licence, when; a register with no such record is refused. | src/health-facilities.ts:257-258; src/types.ts:597-600 | met |
| source = `openstreetmap-live` | yes | Live Overpass is current at retrieval: a real reason to prefer it for a small area (47 found where the export found 30). | docs/experiments/71-health-facility-sources.md:69-76 | not met: Stored only on Sierra Leone's list-mode step, where source is not read (health-facilities.ts:265 returns before it). |
| source = `hdx-hot-export` | yes | A real reason to prefer the export when a country is wanted at once or when Overpass is busy. | docs/experiments/71-health-facility-sources.md:72-74 | met |
| source = `overture-places` | no | Reachable from a browser with no account; independent of OpenStreetMap, under a non-share-alike licence. | src/health-facilities.ts:18-27; commit 9b943a41 | unused |
| kinds | yes | The kinds offered were measured from the HOT Philippine export and an Overpass query over Metro Manila; the counts are why these. | src/health-facilities.ts:71-74 | partly: Sea level reads hospital and clinic in area mode; Sierra Leone stores the same kinds in list mode, where they are not read. |
| requireName = `true` | yes | No reason recorded | docs/widgets/find_health_facilities.md:22; looked in types.ts, exp 71, commit 9b943a41, h… | met |
| requireName = `false` | no | No reason recorded | src/health-facilities.ts:197; looked as above | unused |
| country | yes | The HOT export is per country (needsCountry); practitioner: pick the country once, from a list, not twice. | src/health-facilities.ts:45-55; commit 250802b2 | partly: Sea level's PHL drives the export; Sierra Leone's list-mode step also stores "PHL", unread and the wrong country. |
| minConfidence | yes | Overture's median health-place confidence in Manila was 0.71; a default admitting everything hands over a list to clean. | src/overture-places.ts:59-63; commit 9b943a41 | not met: 0.7 stored by both examples, but read only for Overture Places, which neither uses. |
| retrieved | yes | Record Fieldwork keeps: source, licence, attribution, counts kept and dropped; facilities with no such record are refused. | src/health-facilities.ts:259; commit 9b943a41 | met |

**Find literature for each term** (`find_literature_for_terms`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| conceptColumn | yes | "The concept is a column of the terms table, not a setting of the step, so a table written once carries its own grouping." | docs/experiments/232-terms-looked-up-and-appraised.md:437-438 | met |
| termColumn | yes | Each concept block is "a term and its synonyms, OR'd", supplied by the terms table. | docs/experiments/232-terms-looked-up-and-appraised.md:246-249 | met |
| exclude | no | The query is "concept blocks ... AND'd, a NOT block, and filters". | docs/experiments/232-terms-looked-up-and-appraised.md:247; src/literature-query.ts:3-4 | unused |
| years | yes | Filters (years, open access, language, type) "are the query's, recorded with each search, because they say what was asked". | docs/experiments/232-terms-looked-up-and-appraised.md:247,437-439 | met |
| openAccessOnly = `true` | yes | Same filter list; each source's open-access test is its own and the translation says which it applied. | docs/experiments/232-terms-looked-up-and-appraised.md:247; src/literature-query.ts:13-14 | met |
| openAccessOnly = `false` | no | Same: all works, open or not. | docs/experiments/232-terms-looked-up-and-appraised.md:247 | unused |
| language | no | Filters include language; ISO 639-1, applied by OpenAlex, Europe PMC and PubMed Central. | docs/experiments/232-terms-looked-up-and-appraised.md:247-248; src/literature-query.ts:30… | unused |
| scope = `title-abstract` | no | Full text is the default; "title-abstract narrows a source that can be narrowed" (953 vs 13 works in OpenAlex measured). | src/literature-query.ts:32-36 | unused |
| scope = `everything` | no | The practitioner, 2026-11-28: "yes full text is better". | src/literature-query.ts:32-35 | unused |
| sources | yes | Semantic Scholar removed ("It's not very reliable"); PubMed Central added the same day. | src/literature-query.ts:16-18; widgets/releases/find_literature_for_terms/0.3.0.json | met |
| cochraneOnly = `true` | no | "Cochrane systematic reviews only (2026-11-30)", the practitioner's question "What about the COCHRANE database for systematic reviews?". | src/types.ts:612; docs/experiments/232-terms-looked-up-and-appraised.md:752-757 | unused |
| cochraneOnly = `false` | no | Same setting, off. | src/types.ts:612 | unused |
| preprints = `include` | no | "Preprints, medRxiv's among them, kept unless left out (2026-11-30)"; the practitioner asked for "Pubmed Central, MedArxiv". | src/types.ts:613; docs/experiments/232-terms-looked-up-and-appraised.md:752-756 | unused |
| preprints = `exclude` | no | Same: "Leave out preprints removes them" (64 medRxiv works for field epidemiology in Europe PMC). | src/types.ts:613; docs/experiments/232-terms-looked-up-and-appraised.md:756 | unused |
| search | yes | "We need the results to be reproducible and the query to be part of provenance"; "timestamped and user recorded as the one who did the search". | docs/experiments/232-terms-looked-up-and-appraised.md:242-244; src/types.ts:608-609 | partly: Both kept searches carry the query and startedAt, but "by" is {"name":"Fieldwork worked example"}, not a person from their open identity (232:267). |
| searchRef | no | A search of every page is tens of MB; local storage holds about 5 MB, so it goes to the payload store. | CHANGELOG.md:446-449; docs/experiments/232-terms-looked-up-and-appraised.md:880-883 | unused |

**Find satellite products** (`find_satellite_products`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| question | yes | "Type a topic or a measurement, or pick one: the dialog shows the chain from question to collection" (adapted from JLT's EO Guide). | widgets/releases/find_satellite_products/0.1.0.json; src/types.ts:498; docs/experiments/1… | met |
| topic | yes | "Type a topic or a measurement, or pick one: the dialog shows the chain from question to collection" (adapted from JLT's EO Guide). | widgets/releases/find_satellite_products/0.1.0.json; src/types.ts:498; docs/experiments/1… | met |
| route | yes | "Type a topic or a measurement, or pick one: the dialog shows the chain from question to collection" (adapted from JLT's EO Guide). | widgets/releases/find_satellite_products/0.1.0.json; src/types.ts:498; docs/experiments/1… | met |

**Georeferenced map image** (`map_image_input`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| dataRef | no | Record Fieldwork keeps: the image's digest, so workflows showing the same plate share one copy (experiment 143). | src/types.ts:288-295 | unused |
| image | yes | The image's own facts, so a figure can say what it drew without decoding it. | src/types.ts:296-297 | met |
| bounds | yes | West, south, east, north in CRS84; a rotated world file is refused rather than drawn as a box in the wrong place. | src/types.ts:298-300 | met |
| opacity | yes | A plate a practitioner wants to read through is the ordinary case. | src/types.ts:301-303 | met |
| source | yes | Title, URL, licence and note of the image; no reason recorded in a comment; experiment 143 places the plate with its terms. | src/types.ts:304 (no comment); docs/experiments/143-a-georeferenced-plate-as-ground.md | met |
| placement = `world-file` | yes | How it was placed, kept so the placement can be read, repeated and corrected (experiment 201). | src/types.ts:305-308 | met |
| placement = `points` | yes | Experiment 201: place a plan by matched points on the scan and today's map; the pairs kept on the step. | src/types.ts:305-308; docs/experiments/201-georeferencing-by-matching-points.md:36-46 | met |
| world | yes | The placement either way, in CRS84 with the origin at the top-left pixel's centre. | src/types.ts:305-308 | met |
| controlPoints | no | The pairs are kept on the step so how the plan was placed can be read, repeated or corrected. | docs/experiments/201-georeferencing-by-matching-points.md:41-42; src/types.ts:309 | unused |
| placementModel = `north-up` | yes | A scale and offset per axis from two pairs or more (experiment 201). | src/georeference.ts:26-28,38; docs/experiments/201-georeferencing-by-matching-points.md:1… | met |
| placementModel = `affine` | no | An old plan is rarely north-up: rotation and shear allowed, three pairs or more (experiment 201). | docs/experiments/201-georeferencing-by-matching-points.md:39-44 | unused |
| placementModel = `shift` | no | Moves a starting placement such as a GeoTIFF's own tags by matched pairs; one pair is enough (TODO 35, 2026-11-15). | src/georeference.ts:26-27 | unused |
| tagsWorld | no | Record of where a GeoTIFF's own tags put it, kept beside the placement a shift moved it to (TODO 35). | src/types.ts:310-312 | unused |
| tagsSaid | no | Record of what the GeoTIFF said of its projection (TODO 35). | src/types.ts:310-312 | unused |
| tagsGeographic | no | Record of the GeoTIFF's geographic tags (TODO 35). | src/types.ts:310-312 | unused |
| tagsDatum | no | Record of the GeoTIFF's datum (TODO 35). | src/types.ts:310-312 | unused |
| guide | yes | A worked example's features to find, in order; written by the example, never by a click (experiment 201). | src/types.ts:313-314 | met |
| offered | yes | The image a worked example offers, fetched by digest only when the learner asks (2026-11-13: Snow's Map 2). | src/types.ts:315-317 | met |

**Join a table to the study area** (`join_table_to_area`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| keyField | yes | The table column holding the name of a part. | src/types.ts:689-692 | met |
| normalisation = `exact` | yes | Declared rather than assumed, so a reader can disagree with the match. | src/types.ts:689-692 | met |
| normalisation = `fuzzy` | yes | Folding punctuation takes South London from 23 of 32 matches to 32 of 32, and a reader is owed the chance to disagree. | src/types.ts:689-692 | met |
| valueColumn | no | Which column of a wide file is mapped (2026-11-30); unset is the file's first. | src/types.ts:693-694 | unused |
| frameField | yes | A key column whose values are frames, one value per frame per part (experiment 168, a map that plays through the years). | src/types.ts:695-696 | met |
| categoryField | no | A second column carried as each part's class; a class is an extra claim made on purpose, so unset by default. | src/types.ts:697-702 | unused |

**Line layer** (`line_input`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| inputMethod = `file` | yes | Practitioner 2026-11-22: "That's an important gap no line layer", "Line layer can be transportation routes". | docs/experiments/229-a-line-layer.md:9-13; src/types.ts:367-368 | met |
| inputMethod = `border` | no | Practitioner 2026-11-22: a mile buffer on the border line between two countries, to find health facilities just inside it. | docs/experiments/229-a-line-layer.md:11-12, D6 | unused |
| inputMethod = `drawn` | no | Routes and flows drawn on a map, as pushpins place points; click order is the direction of a flow. | src/types.ts:369-371; docs/widgets/line_input.md History 0.2.0 | unused |
| file | no | Record of the file a layer was read from; no reason recorded beyond the type. | src/types.ts:372 (no comment); looked in docs/experiments/229-a-line-layer.md | unused |
| toleranceM | no | The border is the stretch of the first area's outline within toleranceM of the second's; the distance lives on the step with its measured default (D5). | src/types.ts:367-368; docs/experiments/229-a-line-layer.md D5 | unused |

**Map** (`map_output`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| shadeFeatures = `each` | no | Practitioner 2026-11-23: polygons 'can be just context for the points'; 'each' says outright a hue per feature | src/types.ts:743-747; commit 8c448c97 | unused |
| shadeFeatures = `plain` | no | Same record: 'plain' says outright a neutral wash | src/types.ts:743-747 | unused |
| lineArrows = `all` | no | 'A LineString is ordered, so this only shows what the data already states'; 'all' overrides the drawn-only default | src/types.ts:747; commit 393e4997 | unused |
| lineArrows = `none` | no | Same record: 'none' overrides marking hand-drawn lines | src/types.ts:747 | unused |
| leftOutAreas | no | 'A map of four countries' study areas... had no way to show some and not others' (2026-11-22) | docs/widgets/map_output.md:511-514; src/types.ts:747 | unused |
| inset | yes | An enlarged part or a locator on the static figure, 'Marks keep their size' (exp 213) | src/types.ts:749; commit 506d766b | met |
| pointInputCount | yes | No reason recorded | commit 41e6f999; docs/widgets/map_output.md:232 | not judged |
| polygonInputCount | yes | Each polygon layer on its own input, up to six, as Collect polygon layers did (retired) | src/types.ts:751; commit f29ef108 | met |
| linesInputCount | yes | Exp 243: 'so the routes along the streets and the straight lines for the same pairs draw together' | commit 8d3fe80b; src/types.ts:753 | met |
| rasterInputCount | yes | 'up to four rasters, each a panel of people per km2... one set of quantile classes' (exp 212) | src/types.ts:755; commit f29ef108 | met |
| rasterShading | no | Raster panels shown by their unit; chosen in Configure; 'absent, each raster's stated unit decides' (2026-11-17) | src/types.ts:757; commit ec600b6e | unused |
| arrangement | yes | Maps side by side 'on one scale and one key; interactive panels linked' (exp 212) | src/types.ts:759; commit f29ef108 | met |
| layers | yes | Practitioner 2026-10-14: ports and layers 'do not correspond one to one'; a map's layers are a list the practitioner owns | commit 5f1a97b9; src/types.ts:761-765 | met |
| layerGroups | yes | Practitioner 2026-10-29: 'begin with the ontology representation in mind'; a group 'has an identity' | commit b5815402; src/types.ts:766-767 | met |
| layerSymbols | yes | Symbol per layer kept by source; COLOUR BY CLASS '(2026-11-13, MERS's hospitals)' so small marks are not hidden | src/types.ts:769-775 | met |
| pinClassField | yes | Practitioner 2026-10-29: 'I should be able to name pins to classes... water intake, tidal limit' | commit 21ed406b; src/types.ts:776-781 | partly: Rulesets (burden) and SL (cases bands) class their marks; the South London intake/tidal-limit case that motivated it does not. |
| labelField | yes | 'Snow's Map 3 wanted its four points named'; nominated, never inferred | commit 01dc1440; src/types.ts:782-788 | met |
| linkField | no | A line from each point to the point it names (exp 200 step 4): 'Hagelloch's cases: infector, found by case_ID' | src/types.ts:789-792; commit af3ccc41 | unused |
| markHalo = `true` | no | 'a mark in the palette's own values over OpenTopoMap was hard to pick out'; on by default | src/types.ts:793-797 | unused |
| markHalo = `false` | no | 'a map on a pale ground, or one going into a printed figure, may not want it' | src/types.ts:796-797 | unused |
| outlineStyle | no | Practitioner 2026-12-05: 'options for display - dashed, solid, thick, thin, color, shade... depends on basemap used' | TODO.md:451-453; commit a6058eb0 | unused |
| tileExtract | yes | 'one-time tile import on the interactive map; the workflow keeps the spec, the device keeps the tiles' (exp 163) | commit 0026e677; src/types.ts:800 | met |
| partLabel | yes | 'Nigeria's LGAs are joined on ID, because 769 names cover 774 places, and now read by shapeName' | commit ff6e06d9 | met |
| frameCaption | yes | 'The practitioner names what a frame is; frames keep the data's names' (exp 168) | commit b02e18db; src/types.ts:804 | met |
| inputMode = `spatial` | yes | Exp 112: map_output's contracts are selected by inputMode; 'three types are genuinely ambiguous' | docs/experiments/112-progressive-widget-reveal.md:864 | partly: South London stores it, but the connection now decides; the stored mode is a record, not a choice the example tests. |
| inputMode = `decisions` | no | Same record (exp 112); no reason for the decisions mode itself recorded (baseline 502ddcbc) | docs/experiments/112-progressive-widget-reveal.md:864 | unused |
| inputMode = `raster` | no | Same record: 'raster as subject or overlay' is ambiguous | docs/experiments/112-progressive-widget-reveal.md:864 | unused |
| inputMode = `polygons` | yes | Same record: 'polygons with context or without'; exp 38 'polygons with optional context points' | docs/experiments/112-progressive-widget-reveal.md:864; docs/experiments/38-standalone-map… | met |
| inputMode = `network` | no | No reason recorded | commit 8edf2a13; docs/experiments/112-progressive-widget-reveal.md:864 | unused |
| groundInputCount | no | 'How many map images the map draws as ground, each its own port (TODO 35)' | src/types.ts:806; commit 0f09cad7 | unused |
| presentation = `plot` | yes | Exp 38: the map records its 'selected presentation'; SVG is a static communication artifact | docs/experiments/38-standalone-map-communication.md:16,36 | met |
| presentation = `interactive` | yes | Exp 38: interactive maps with a basemap selector | docs/experiments/38-standalone-map-communication.md:44 | met |
| contextPoints = `true` | no | Exp 38: 'polygons with optional context points'; exp 112: 'points as subject or context' | docs/experiments/38-standalone-map-communication.md:9; docs/experiments/112-progressive-w… | unused |
| contextPoints = `false` | no | Same record; off is the default | docs/experiments/38-standalone-map-communication.md:9 | unused |
| mapTitle | yes | Exp 38: a map records 'a title, subtitle... source/method note' so the figure stands alone | docs/experiments/38-standalone-map-communication.md:16-17,35 | met |
| mapSubtitle | yes | Exp 38: a map records 'a title, subtitle... source/method note' so the figure stands alone | docs/experiments/38-standalone-map-communication.md:16-17,35 | met |
| mapSourceNote | yes | Exp 38: a map records 'a title, subtitle... source/method note' so the figure stands alone | docs/experiments/38-standalone-map-communication.md:16-17,35 | met |
| showLegend = `true` | yes | Exp 38: 'legend visibility'; existing maps 'default to... a visible key' | docs/experiments/38-standalone-map-communication.md:16,24 | met |
| showLegend = `false` | no | Exp 38: legend visibility is a choice; no reason for hiding it recorded | docs/experiments/38-standalone-map-communication.md:16 | unused |
| basemap | yes | Exp 38: basemap choice saved as presentation; local geometry default works offline | docs/experiments/38-standalone-map-communication.md:44-54 | met |

**Network** (`network_output`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| chartTitle | no | No reason recorded | Looked in: src/types.ts:811-813, docs/experiments/241-shaping-data-as-networks.md, docs/w… | unused |

**Network isochrone** (`isochrone`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| zone | yes | "Measuring happens in metres, so the UTM zone is part of the answer"; it applies to snapping and partial edges. | docs/widgets/isochrone.md:37-39; docs/experiments/32-john-snow-primitives.md:67 | met |
| hemisphere = `north` | yes | Same: part of the UTM zone. | docs/widgets/isochrone.md:37-39 | met |
| hemisphere = `south` | yes | Same. | docs/widgets/isochrone.md:37-39 | met |
| minutes | yes | "a single configurable cumulative time threshold". | docs/experiments/32-john-snow-primitives.md:67 | met |
| thresholds | yes | "an optional ordered list of up to six unique thresholds", to draw NB04's 1/5/10/15-minute bands. | docs/experiments/33-isochrone-plot-and-interactive-map.md:9,15 | met |
| fillHoles = `true` | yes | "An explicit Fill interior holes option approximates the notebook's filled regions." | docs/experiments/33-isochrone-plot-and-interactive-map.md:17 | met |
| fillHoles = `false` | no | "defaults off for existing workflows"; infill may include unreachable off-network places. | docs/experiments/33-isochrone-plot-and-interactive-map.md:17 | unused |
| speedMPerMin | yes | Shortest paths use "edge length / configured metres per minute". | docs/experiments/32-john-snow-primitives.md:67; docs/widgets/isochrone.md:31-32 | met |
| bufferM | yes | "bufferM is a cartographic halo standing in for D3", the last walk off the street, charged. | docs/experiments/114-the-three-segments-of-a-walk.md:94; widgets/releases/isochrone/0.3.0… | met |
| maxSnapM | yes | Snapping "with a maximum distance"; past it a site is routed anyway and marked off-network. | docs/experiments/32-john-snow-primitives.md:67; docs/experiments/114-the-three-segments-o… | met |
| direction = `inbound` | no | "Inbound reverses graph traversal"; it "answers who can reach the site rather than where the site can reach". | docs/experiments/32-john-snow-primitives.md:67; docs/widgets/isochrone.md:82-83 | unused |
| direction = `outbound` | yes | Same: where the site can reach. | docs/experiments/32-john-snow-primitives.md:67; docs/widgets/isochrone.md:82-83 | partly: All six steps are outbound, though the workflow asks which streets reach the hospital. On a walking graph pedestrians ignore one-ways (32:63), so res… |

**Point data** (`point_input`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| fromTable | yes | Points read from a table a workflow computed or fetched; practitioner 2026-11-05 chose points from a table for NYC's air monitors ("points_from_xy"). | src/types.ts:78-79; docs/experiments/178-points-from-xy.md:9-14 | met |
| fields | yes | Shared pin form fields across an input, with types and allowed values; Category and Notes are the standard fields. | docs/experiments/04-map-layers-and-attribute-contracts.md:30-42; docs/experiments/09-push… | partly: Oswego, rulesets and sea level store only the two default fields (category, notes) on imported GeoJSON; no example defines its own field. |
| attributeRules | no | Per-pin attribute definitions kept apart from shared fields, so defining a property does not add it to every pin. | docs/experiments/04-map-layers-and-attribute-contracts.md:42 | unused |
| sourceInfo | yes | Record of where points came from (format, URL); one of the four pre-standard provenance shapes the 2026-10-27 provenance record generalises. | src/input-provenance.ts:6-9; docs/audits/worked-example-audit.md:290 (R1) | met |
| pinIdStrategy = `uuid` | no | User asked 2026-10-05 for an option to generate UUIDs for new pins; it governs newly placed pins only. | docs/experiments/09-pushpin-editing-and-identity.md:10,28 | unused |
| pinIdStrategy = `sequential` | yes | Sequential IDs for new pins, the behaviour of workflows without the setting; imported records keep their own IDs. | docs/experiments/09-pushpin-editing-and-identity.md:28-30 | not met: Stored by Oswego, rulesets and sea level on imported GeoJSON layers with no pin placed, so the choice governs nothing there. |
| repairs | yes | Experiment 117: a column read as another kind is recorded on the node, because altered data that does not say so is what Fieldwork exists not to produce. | src/types.ts:70-75 | met |
| pinPhotos | no | Practitioner 2026-11-22: "Can pushpins also include photos?"; digests and captions on the step, bytes on the device. | src/types.ts:81-82; docs/experiments/09-pushpin-editing-and-identity.md open item 13 | unused |
| edits | no | Experiment 214: a hand edit in Data quality, applied after repairs to a copy, recorded and reversible. | src/types.ts:83-84; docs/experiments/214-editing-a-table-inline.md:10-11 | unused |
| provenance | yes | What the points are and where they came from, as Tabular data records it: 2026-11-14, Hagelloch's cases were cited nowhere in the publication. | src/types.ts:85-87 | partly: Only South London's Thames sites carry it; the 6 other examples with points rely on sourceInfo or nothing (Oswego, NYC and MERS points carry no citat… |
| columns | no | What the records' columns mean, as Tabular data's (experiments 172, 211); Hagelloch's class is why Point data has them too. | src/types.ts:88-90 | unused |
| dictionaryCheck | no | Same as Tabular data: the last dictionary checked against the file (experiments 172, 211). | src/types.ts:88-91 | unused |
| dictionary | no | Same as Tabular data: the dictionary imported with the records; Hagelloch's class read as codes (experiment 211). | src/types.ts:88-92; docs/experiments/211-the-measurement-scale-of-a-column.md:4-6 | unused |
| dictionaryRef | no | Record Fieldwork keeps: where the point layer's dictionary is held, by digest. | src/types.ts:92 | unused |
| dataRef | yes | Record Fieldwork keeps: payload held once by digest; 131,552 of 401,576 bytes in the four cholera workflows' inputs were redundant copies. | src/types.ts:58-67 | met |
| spatialReference | yes | Experiment 05 A23: a datum alone cannot interpret coordinates; sources store a CRS84 longitude-latitude contract. | docs/experiments/05-coordinate-reference-systems.md:7-11 | met |

**Polygon layer** (`polygon_input`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| hidden | yes | Practitioner 2026-10-29, after an extract returned 606 water features where two were wanted: view the polygons and hide the ones not wanted. | commit de8c2a0f message | met |
| clipToBox = `true` | yes | Practitioner 2026-10-29: "discard the polygons outside the bounding box, and essentially clip those that overlap"; applied at run, so the cut is a recorded choice. | src/types.ts:375-378; commit 8a33fd9c | met |
| clipToBox = `false` | no | Unset keeps the read untouched; the cut is a choice the receipt records. | src/types.ts:375-378 | unused |
| names | yes | Practitioner 2026-10-29: "name polygons ... That's a major gap if we were to have maps showing polygons with meaningful names." | src/types.ts:379-382; commit 0465ca70 | met |
| merges | yes | Practitioner 2026-10-29: polygon input enables keep/discard, clip and merge selected adjacents; two reaches of one river are one thing. | src/types.ts:383-385; commit 0465ca70 | met |
| dataRef | yes | Record Fieldwork keeps: an acquired layer goes to the payload store once; South London's water was 788 kB of params, 15% of the workspace. | src/types.ts:388-400 | met |
| nameField | yes | Which property names each feature, chosen by the practitioner rather than guessed from a column name. | src/types.ts:401-403 | met |
| layerName | yes | What to call the layer where a reader toggles it. | src/types.ts:404-405 | met |
| provenance | yes | So a published boundary is not redistributed through a workflow without saying whose line it is. | src/types.ts:406-408 | partly: South London's sub-districts and Thames extract carry it; Nigeria's LGAs and Salmonella's Länder, both published boundaries, carry only a file digest. |
| source | yes | Record Fieldwork keeps of the file read (name, bytes, SHA-256, features); no reason recorded beyond the type. | src/types.ts:409 (no comment); looked in docs/experiments/145-polygons-as-a-source.md | met |
| inputMethod = `file` | no | Polygons read as published from a file; nothing could read one until 2026-10-28, and Snow's three Map 2 supply zones had never reached a workflow. | src/types.ts:353-366,410-413; commit 3ec5f210 | unused |
| inputMethod = `extract` | yes | Areas of chosen kinds read from an .osm.pbf the practitioner holds, within the study area's bounds; practitioner: "street network does as well based on study area". | src/types.ts:410-413; commit e2b35d67 | met |
| inputMethod = `areas` | no | 2026-11-21: each part of each connected study area is a feature, so one layer can cross a border (an outbreak in DR Congo, Uganda and South Sudan). | src/types.ts:414-416; docs/widgets/polygon_input.md History 0.7.0 | unused |
| areaInputCount | no | Record of how many study-area inputs the areas source offers (area, area_2, …). | src/types.ts:417-418 | unused |
| kinds | yes | Which kinds of area to read from an extract, stated, never inferred. | src/types.ts:419-421 | met |
| minVertices | no | The threshold below which a feature is too small to be the study's own geometry, stated, never inferred. | src/types.ts:419-422 | unused |
| marginM | no | Metres beyond the study area's bounds; South London needed 5,000 because Teddington Lock sits 4,460 m outside. | src/types.ts:423-425 | unused |
| retrieval | yes | Record Fieldwork keeps: what was read and on what terms, beside the features. | src/types.ts:426-427 | met |

**Raster input** (`raster_input`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| provenance | no | Practitioner 2026-10-27: all inputs carry provenance and licence; raster_input carried nothing before. | src/input-provenance.ts:1-11 | unused |
| asset | yes | The raster window as a portable asset with provenance. | commit 41e6f999 (2026-10-06) title: "add portable raster workflows with provenance"; src/… | partly: Census's 6 assets carry title, provider and citation; sea level's 3 carry an empty provenance {}. |
| populationYear | no | Which published WorldPop year the download button offers; it chooses a link, never the data. | src/types.ts:703-705; commit 07bb9122 | unused |
| populationCountry | no | Which country's surface the download offers when the study area states none; practitioner: "pick country once. Not twice." | src/types.ts:706-708; commit 250802b2 | unused |

**Rate with a denominator** (`rate`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| source = `points` | no | Rate 'on the input's own attributes' -- Snow's 1,852-house digitisation, a rate per house | commit 12396fae | unused |
| source = `table` | yes | 'Let rate read a long table... the widget built for exactly this comparison could not read the data that motivated it' | commit f1fa45d3 | met |
| tableForm = `long` | no | 'one row per measure (long, the default)' | src/types.ts:321-322 | unused |
| tableForm = `wide` | yes | 'Rate reads a table with both numbers on each row' (0.67.0) | commit f0cbe851; src/types.ts:321-322 | met |
| measureKey | yes | 'the named key column holds the measure names' -- Snow's Table IX | commit f1fa45d3 | met |
| numeratorField | yes | 'divides counted events by a declared population at risk, grouped by an attribute' | commit 12396fae | met |
| denominatorField | yes | 'divides counted events by a declared population at risk, grouped by an attribute' | commit 12396fae | met |
| groupBy | yes | 'divides counted events by a declared population at risk, grouped by an attribute' | commit 12396fae | met |
| bandWidth | no | Same record: grouped 'or by bands of a numeric one' (distance to the pump) | commit 12396fae | unused |
| denominatorUnit | yes | 'deaths per house is not a mortality rate and the two are indistinguishable once printed' | commit 12396fae | met |
| rateKind | yes | 'A proportion... is a different quantity from a ratio of events per unit' | commit 12396fae | met |
| multiplier | yes | No reason recorded | commit 12396fae; commit 9744d58e | not judged |
| minimumDenominator | yes | 'a rate from a handful of units is unstable rather than precise' | commit 12396fae | met |
| numeratorPeriod | yes | 'The numerator's period and the denominator's vintage are both required and compared, so a rate that joins two different years says so' | commit 12396fae | met |
| denominatorVintage | yes | Same record | commit 12396fae | met |

**Regression** (`regression`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| family = `logistic` | yes | Exp 167: binomial for 'case-control and cross-sectional studies' | docs/experiments/167-regression-in-the-kernel.md:27 | met |
| family = `poisson` | yes | Exp 167: 'counts over time or area' | docs/experiments/167-regression-in-the-kernel.md:28 | met |
| outcome | yes | Exp 167: each fit takes an outcome, one exposure, adjustment variables | docs/experiments/167-regression-in-the-kernel.md:30 | met |
| cases | yes | Widget 0.1.0: 'Outcome, cases and controls' | docs/experiments/167-regression-in-the-kernel.md:74 | met |
| controls | yes | Same record | docs/experiments/167-regression-in-the-kernel.md:74 | met |
| exposure | yes | Exp 167: one exposure per fit; splines because 'NYC's model adjusts for temperature as bs(...)' | docs/experiments/167-regression-in-the-kernel.md:30,76 | met |
| exposureColumns | yes | ONE MODEL PER COLUMN (exp 185) | src/types.ts:333-335; commit 8505f2d5 | met |
| adjust | yes | Exp 167: adjustment variables; Salmonella 'adjusted for age group and sex' | docs/experiments/167-regression-in-the-kernel.md:13,30 | met |
| strata | yes | Exp 167: 'optional strata as fixed effects'; several together (exp 182) | docs/experiments/167-regression-in-the-kernel.md:30; src/types.ts:339 | met |
| offset | no | Exp 167: Poisson 'with an offset for person-time or population' | docs/experiments/167-regression-in-the-kernel.md:28,30 | unused |
| errors = `wald` | no | Exp 167: the fit 'returns... Wald intervals' | docs/experiments/167-regression-in-the-kernel.md:31 | unused |
| errors = `profile` | yes | Exp 167: Salmonella's published intervals 'asymmetric on the log scale, 96 (15-2100)'; Wald gives 10.3-903 | docs/experiments/167-regression-in-the-kernel.md:78-79 | met |
| errors = `overdispersed` | yes | Exp 167: London ozone 'Poisson... allowing for overdispersion'; 'Overdispersion is a choice' | docs/experiments/167-regression-in-the-kernel.md:15,32,53 | met |
| errors = `hac` | yes | Exp 167: 'HAC standard errors... are what NYC's published interval uses' | docs/experiments/167-regression-in-the-kernel.md:79 | met |
| hacLag | yes | Same record (HAC, Newey-West) | docs/experiments/167-regression-in-the-kernel.md:72,79 | met |
| order | yes | 'order is the column rows are sorted by for HAC errors' | src/types.ts:330 | met |
| level | no | No reason recorded | commit 2f9109e9 | unused |

**Relate a column from another table** (`relate_table`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| on | yes | RELATE, not MERGE: earned on South London's Tables VIII and XII sharing sub_district | commit 95ee08bf | met |
| bring | yes | Same record: 'a category brought across can only be a key column and the row count does not change' | commit 95ee08bf | met |
| several = `each` | yes | One row per match where a key matches several rows; MERS's tree in its build test (2026-11-12) | src/types.ts:429; commit dc04f481 | met |
| bringAs | yes | 'where the first table has one called bring' (exp 200); 'so a table can be related to itself' | src/types.ts:431; commit 7d51ceaa | partly: MERS relates its line list to its own counts (secondary_cases); Salmonella, Brazil, census rename for legibility, not a clash. |
| rightOn | yes | Exp 193: SL's line list writes 'Bo District', OCHA's 'Bo' in a column called district; 'none of the sixteen met' | docs/experiments/193-relate-allows-for-spelling.md:13-17; src/types.ts:433 | met |
| spelling | yes | Same record: names matched allowing for spelling (Falaba/Fabala) | docs/experiments/193-relate-allows-for-spelling.md:13-17 | met |
| within | yes | 'A date matched to the period containing it' -- Brazil's lag workflow (exp 180) | src/types.ts:435; commit 31a8694c | met |
| shiftDays | no | 'the days it is shifted first' (exp 180); superseded: with shifts, 'shiftDays is then unused' | src/types.ts:435-438 | unused |
| shifts | yes | SEVERAL SHIFTS IN ONE STEP (exp 185): one column per shift, every row kept | src/types.ts:437-438; commit ecb71c6f | met |
| alsoOn | yes | More key columns matched together; NYC satellite workflow (exp 179) | src/types.ts:440; commit cde25993 | met |
| normalisation = `exact` | yes | Comparison 'in join_table_to_area's vocabulary'; no reason for choosing exact recorded | src/types.ts:442-444 | partly: Salmonella and census choose exact; the record says it exists, not when to prefer it. |
| normalisation = `fuzzy` | yes | '23 of Snow's 32 sub-districts match... exactly and 32 of 32 folded, every difference one comma' | commit bce28de6 | met |
| measureKey | no | 'so the join's effect is reported per variable. The same pivot rate names measureKey' | src/types.ts:445-447 | unused |
| unmatched | yes | Practitioner: be 'transparent about the effects of table joins'; 'the choice changes the totals' | commit bce28de6; src/types.ts:448-451 | met |

**Sample a raster at points or over areas** (`sample_raster`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| attribute | yes | "The attribute name to write. Must be a valid attribute key and must not already exist on the layer." | docs/experiments/67-sample-raster-at-points.md:44 | partly: Met where a Raster input is read: sea level egm2008_m, mss_m, ground_m; census population. Brazil DEM step stores elevation_m, but the satellite-file… |
| valueUnit | yes | "What the sampled numbers measure, author-stated. Blank is recorded as unstated, never as dimensionless." | docs/experiments/67-sample-raster-at-points.md:45 | partly: Met for rasters: sea level "metres above the WGS84 ellipsoid", "metres above EGM2008"; census "people". Brazil DEM step stores "m", which the satelli… |
| method = `cell` | no | The cell containing the point is the default reading. | src/types.ts:640-641; widgets/releases/sample_raster/0.1.0.json (PixelIsArea, no interpol… | unused |
| method = `bilinear` | yes | "between the four nearest cell centres, for a smooth field such as a geoid (experiment 198)" | src/types.ts:640-641; docs/experiments/198-a-published-grid-read-at-points.md:72 | met |
| source = `raster` | yes | One sampler for a Raster input or satellite files; the practitioner 2026-11-11: "sample satellite files does not explicitly say it takes rasters". | src/types.ts:637,642-643; widgets/releases/sample_raster/0.3.0.json | met |
| source = `satellite-files` | yes | Satellite files retired into this widget so one sampler reads a grid (experiment 205). | widgets/releases/sample_raster/0.3.0.json; widgets/releases/sample_satellite_files_at_poi… | met |
| over = `points` | yes | Read at points (the default), as the widget always did. | src/types.ts:644-645; widgets/releases/sample_raster/0.3.0.json | met |
| over = `areas` | yes | "Over areas from a raster, new: each area ... carries the total of the cells whose centre is inside or on it." | widgets/releases/sample_raster/0.3.0.json | met |
| cellStatistics = `true` | yes | The practitioner, 2026-11-11: "Let's add it anyway and have a checkbox to display it as an option for the output." | widgets/releases/sample_raster/0.4.0.json; src/types.ts:646-647 | met |
| cellStatistics = `false` | no | "Off by default; the total and its counts are unchanged." | widgets/releases/sample_raster/0.4.0.json | unused |
| qaOperator = `>=` | no | TROPOMI documents disagree: "above" in the readme, ">=" in the manual's table; compare stored integers and state the operator used. | docs/experiments/179-eo-and-stac-for-the-nyc-monitors.md:226,340; src/types.ts:500 | unused |
| qaOperator = `>` | no | Same: the readme's "above" reading is offered because the documents differ. | docs/experiments/179-eo-and-stac-for-the-nyc-monitors.md:226 | unused |
| layer | yes | "Day and night are different variables: one variable per read; both are offered." | docs/experiments/180-brazil-dengue-and-area-exposures.md:207; src/types.ts:647-648 | partly: Brazil reads "day" (LST) and "surface" (DEM), one per read; the night layer, offered for the same reason, is read by no example (180:300 "Not establi… |
| qualityRule = `produced-2k` | yes | Settled 2026-11-06: "Produced, error <= 2 K" as the default, stated on every row; MODIS documents bits and no rule. | docs/experiments/180-brazil-dengue-and-area-exposures.md:217-219 | met |
| qualityRule = `good` | no | "good quality only, and everything produced, are the alternatives offered." | docs/experiments/180-brazil-dengue-and-area-exposures.md:217-219 | unused |
| qualityRule = `produced` | no | Same alternative: everything produced. | docs/experiments/180-brazil-dengue-and-area-exposures.md:217-219 | unused |
| qualityRule = `reliability-good` | no | MODIS vegetation pixel reliability: 0 "Good data - Use with confidence"; a rule says which ranks it keeps (0.149.0). | src/satellite-areas.ts:57-59; widgets/releases/sample_raster/0.7.0.json | unused |
| qualityRule = `reliability-useful` | no | Ranks 0 and 1 kept, the vegetation default (0.149.0). | src/satellite-areas.ts:57-59; examples/eo/routes-fieldwork.json (pc-modis-vi-16day qualit… | unused |
| qualityRule = `all-cells` | yes | "for a product with no quality layer (Copernicus DEM, experiment 235): every cell with a value counts." | src/satellite-areas.ts:60 | met |
| placeColumn | yes | "what the place column is called"; manual: "call it as the table you will relate it to does, such as municipio". | commit 6ee41ec4 (src/types.ts); docs/widgets/sample_raster.md:113 | met |
| unit = `K` | no | The practitioner: "I think we should have Kelvin, Celsius and Fahrenheit as well"; the file states kelvin. | docs/experiments/180-brazil-dengue-and-area-exposures.md:305-308; src/satellite-grid-samp… | unused |
| unit = `°C` | yes | The practitioner chose "Offer °C, stated" as the default. | docs/experiments/180-brazil-dengue-and-area-exposures.md:305-307 | met |
| unit = `°F` | no | Offered at the practitioner's request beside kelvin. | docs/experiments/180-brazil-dengue-and-area-exposures.md:306-308 | unused |

**Search a satellite catalog** (`search_satellite_catalog`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| from | yes | Search the product's collection "over the study area's extent and a date range". | widgets/releases/search_satellite_catalog/0.1.0.json | met |
| until | yes | Same: the end of the date range. | widgets/releases/search_satellite_catalog/0.1.0.json; 0.6.0.json | met |
| box | yes | Typed W/S/E/N edges when no Study area is connected; the practitioner: "the search catalog UI is not enough for the search". | widgets/releases/search_satellite_catalog/0.2.0.json; src/types.ts:507 | met |
| search | yes | The catalog records found, kept so a run reads them without searching (experiment 179). | widgets/releases/search_satellite_catalog/0.1.0.json; docs/experiments/179-eo-and-stac-fo… | met |
| kept | yes | "Keep or drop items"; one overpass not sampled twice (0.3.0); a satellite kept or dropped whole, "This workflow is still slow" (0.7.0). | widgets/releases/search_satellite_catalog/0.1.0.json; 0.3.0.json; 0.7.0.json | met |
| searchRef | yes | "A search is saved in the payload store ... 5.9 MB is more than local storage holds." | docs/experiments/182-brazil-across-years.md:88; src/types.ts:510 | met |

**Select rows by value** (`select_rows`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| keyColumn | yes | 'SELECT is the command epidemiologists already know for choosing a subset before analysis' | commit 056e19b9 | met |
| values | yes | Same record: practitioners 'ask to keep deaths and survivors, or to drop a total' | commit 056e19b9 | met |
| range | yes | Practitioner 2026-11-03: select rows by value 'is not frictionless' (exp 171) | docs/experiments/171-a-range-of-values.md:12; src/types.ts:325 | met |
| leaveOut = `true` | yes | Exp 182: leave out the 12 doubled weeks -- 'Twelve ticks instead of 821' | docs/experiments/182-brazil-across-years.md:84; src/types.ts:328 | met |
| leaveOut = `false` | no | Same record; absent keeps the named values | src/types.ts:328 | unused |

**Shape as a network** (`shape_table_as_network`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| shape = `links` | no | "A link table: one row per link ... Contacts, referrals, citations ..., movements." | docs/experiments/241-shaping-data-as-networks.md:54-55; src/network-shape.ts:5-6 | unused |
| shape = `membership` | yes | "Two members are linked when they share a group ... co-authorship (author and work), institutions and countries". | docs/experiments/241-shaping-data-as-networks.md:56-58 | met |
| from | no | "LINKS: the columns naming each end." | src/network-shape.ts:20-21; docs/experiments/241-shaping-data-as-networks.md:54 | unused |
| to | no | "LINKS: the columns naming each end." | src/network-shape.ts:20-21; docs/experiments/241-shaping-data-as-networks.md:54 | unused |
| weight | no | "with a weight ... where the table has one"; rows naming the same two nodes have weights added. | docs/experiments/241-shaping-data-as-networks.md:54; src/network-shape.ts:5-6 | unused |
| directed = `true` | no | "Directed or not is declared." | docs/experiments/241-shaping-data-as-networks.md:55 | unused |
| directed = `false` | no | Same declaration; undirected is what an unset value gives. | docs/experiments/241-shaping-data-as-networks.md:55; src/network-shape.ts:70 | unused |
| member | yes | "MEMBERSHIP: the member and the group it belongs to." | src/network-shape.ts:22-23 | met |
| group | yes | Same. | src/network-shape.ts:22-23 | met |
| thenBy | yes | The practitioner, 2026-12-04: "Can we assign a UUID also for authors ..."; an author by ORCID, else OpenAlex's ID, else name. | docs/experiments/241-shaping-data-as-networks.md:90,109-111; src/network-shape.ts:24 | met |
| name | yes | "a name, shown as the node's label and used for a member with no identifier." | src/network-shape.ts:26; docs/experiments/241-shaping-data-as-networks.md:276 | met |
| noIdentifier = `name` | yes | Options, the practitioner 2026-12-04: "these could be options"; kept by name chosen as the default. | docs/experiments/241-shaping-data-as-networks.md:271-283 | met |
| noIdentifier = `leave-out` | no | Same option: "or left out". | docs/experiments/241-shaping-data-as-networks.md:276-277 | unused |
| counting = `full` | yes | Counting full or fractional, "both offered"; full chosen as the default; "the counting is a declared setting, never implied". | docs/experiments/241-shaping-data-as-networks.md:69-73,147,275,281 | met |
| counting = `fractional` | no | Same; fractional so "one large group weighs no more than one of two". | docs/experiments/241-shaping-data-as-networks.md:71-72,275 | unused |
| gives = `nodes` | yes | "It gives the nodes or the links ... or both through two steps." | docs/experiments/241-shaping-data-as-networks.md:122 | met |
| gives = `links` | yes | Same. | docs/experiments/241-shaping-data-as-networks.md:122 | met |
| layout = `force` | yes | Positions computed in the kernel, seeded, kept in the nodes table so the figure can be redrawn. | docs/experiments/241-shaping-data-as-networks.md:47-49,149; src/network-shape.ts:32 | met |
| layout = `none` | no | "a nodes table only counted needs none." | src/network-shape.ts:32 | unused |
| seed | yes | "the same seed and network give the same positions." | src/network-shape.ts:34; docs/experiments/241-shaping-data-as-networks.md:149 | met |

**Street network** (`network_input`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| provenance | no | Practitioner 2026-10-27: all inputs carry provenance and licence; network_input carried nothing. | src/input-provenance.ts:1-11 | unused |
| dataRef | yes | Record Fieldwork keeps: the graph kept by digest; a town-sized network could not be saved inline in a 5,226,496-byte store. | widgets/releases/network_input/0.4.0.json changes | met |
| inputMethod = `osm` | no | An explicit button sends the area's envelope plus margin to Overpass (experiment 32). | docs/experiments/32-john-snow-primitives.md:37 | unused |
| inputMethod = `file` | no | Accepts OSMnx GraphML, Fieldwork graph JSON and Overpass JSON files (experiment 32). | docs/experiments/32-john-snow-primitives.md:35 | unused |
| inputMethod = `extract` | yes | No province extracts are published for most countries; a country .osm.pbf held on the device serves every province. | widgets/releases/network_input/0.8.0.json changes | met |
| inputMethod = `overture` | yes | Practitioner 2026-12-03 on Overture Transportation: explicit connectors, routable as published; compare sources side by side. | TODO.md:338-346; commit fabae359 | met |
| inputMethod = `detections` | yes | Practitioner 2026-12-03: "compare side by side with Geofabrik in a worked example like population rasters." | TODO.md:352-355 | met |
| inputMethod = `lines` | yes | A network built from a Line layer so a river reach or ferry crossing can carry a distance. | widgets/releases/network_input/0.18.0.json changes | met |
| marginM | yes | Envelope plus 0–2,000 m margin; an extract keeps the margin so a bridge the outline leaves out is not cut (Albert Nile at Pakwach). | docs/experiments/32-john-snow-primitives.md:37; widgets/releases/network_input/0.18.0.json | met |
| maxNodes | no | The graph ceiling as a knob, not a fixed cap; 2,000 the measured default. | src/types.ts:676-679; commit 607d321a | unused |
| pauseSeconds | no | Minimum wait between OSM requests; can only raise the 60-second floor, being more respectful of a public service. | src/types.ts:680-683; commit fc815c6e | unused |
| travelMode | yes | Walking and driving are different graphs, not labels; filters follow OSMnx so graphs are comparable. | widgets/releases/network_input/0.3.0.json; commit 1943d35e | met |

**Study area** (`study_area`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| source = `drawn` | yes | No reason recorded | src/types.ts:201; commit 502ddcbc; src/project.ts:758 | met |
| selectionMode = `bbox` | yes | "Bounding boxes provide a quick coarse selection" (Decision A02). | docs/experiments/01-study-area.md:27-29 | met |
| selectionMode = `polygon` | yes | "Polygons let participants express an irregular study boundary" (Decision A02). | docs/experiments/01-study-area.md:29 | met |
| selectionMode = `circle` | no | "A circle around a point. Quick"; a point-and-buffer mode dragged and resized by two handles. | docs/widgets/study_area.md:13; commit 9b943a41 | unused |
| geometry | yes | Persist the selected geometry as GeoJSON in longitude-latitude, independent of renderer and tile provider (Decision A02). | docs/experiments/01-study-area.md:27-29 | met |
| spatialReference | yes | Experiment 05 A23: geographic sources store a CRS84 contract. | docs/experiments/05-coordinate-reference-systems.md:7-11 | met |
| country | no | Said once on the area rather than in every widget; practitioner: "we should not make the user type 3 letter ISO codes"; replaced by countries. | src/types.ts:180-182,202; commit 250802b2 | unused |
| countries | yes | Practitioner 2026-11-10: a cross-border study area, countries detected by overlap or named explicitly. | src/types.ts:202-203; docs/experiments/204-a-study-area-across-a-border.md:9-15 | partly: Only the census example sets it, one country each (RWA, BWA); DRC's Ituri–Central Equatoria area carries its two countries in boundary levels instead. |
| unitName | yes | What its units are called, said once (2026-11-20); figures read it as {units}. | src/types.ts:204-206 | met |
| countryOutline | no | Practitioner 2026-11-23: with a province, "the option to include the ADM0 boundary as well for context". | src/types.ts:207-216 | unused |
| revisions | yes | Practitioner 2026-10-17: a study area "can be revisited and expanded"; versions selectable "so investigators can go back to previous assumptions". | src/types.ts:161-179 | partly: Stored in 9 examples, but no area holds more than one entry, so no example shows a revision or a restore. |
| boundary | yes | Practitioner 2026-10-18: a polygon with provenance is a claim to authenticity; the receipt must say whose line it is. | src/types.ts:94-101,139-147 | met |
| drawnBy | yes | Practitioner 2026-10-29: a study area not from geoBoundaries is credited to the person who drew it. | src/types.ts:183-199 | partly: Set on 2 South London areas; three other South London boxes and the rulesets box carry neither boundary nor drawnBy. |
| areaRef | yes | Record Fieldwork keeps: an acquired outline and its revisions go to the payload store by content (Uganda ADM0's 1.4 MB was refused before). | src/types.ts:217; commit 2ad18dff | met |

**Study design** (`study_design`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| design | yes | Practitioner 2026-10-28: 'Case control, cohort, cross-sectional studies carry with them pathways to specific epidemiology computations' | src/types.ts:486-490 | met |
| period | yes | Exp 154: 'the design feeds <time> through its period' in a machined title | docs/experiments/154-a-workflow-declares-how-as-well-as-where.md:37; src/types.ts:492-496 | partly: South London '1854'; Salmonella and LA leave it empty. |
| unitOfAnalysis | yes | Exp 154: for ecological 'the unit of analysis is the group and not a person' | docs/experiments/154-a-workflow-declares-how-as-well-as-where.md:113 | met |
| note | no | Manual: 'Record how you sampled controls in the note field'; 'the note says what is unknown' | docs/widgets/study_design.md:40,100 | unused |
| computations | no | Practitioner asked for a dialog 'to select or unselect the computations downstream' | commit c23922b5 | unused |
| answers | no | 'Selecting a design opens paged questions... each answer writes a sentence into Methods' (exp 159) | commit af6afaa6 | unused |
| table | no | Same record: 'Cohort and ecological designs start from the 2x2 in the practitioner's words, with a source for each quantity' | commit af6afaa6 | unused |

**Table** (`table_output`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| pointInputCount | no | No reason recorded | commit 502ddcbc | unused |
| presentation | no | Table 0.15.0: 'Every table now follows the rules the standards agree on' (title, decimals, absent values, notes, source) | docs/widgets/table_output.md:145-148 | unused |
| inputMode = `spatial` | no | Exp 112: on table_output 'the connection determines the mode completely and asking is redundant' | docs/experiments/112-progressive-widget-reveal.md:864 | unused |
| inputMode = `decisions` | no | Same record; no reason for this mode recorded (baseline 502ddcbc) | docs/experiments/112-progressive-widget-reveal.md:864 | unused |
| inputMode = `polygons` | no | Same record; added with catchment workflows (8edf2a13, no body) | docs/experiments/112-progressive-widget-reveal.md:864 | unused |
| inputMode = `table` | yes | 'Table output gains a Tabular data mode that presents an imported table' | commit 61fe0fc1 | partly: South London stores it; the connection now decides the mode (exp 112), so storing it tests nothing. |
| totalsAsserted = `true` | yes | 'An epidemiologist reads the margins first, and South London's derived 2x2 had none' | commit 84046108 | met |
| totalsAsserted = `false` | no | Same record; off by default, 'Offered only where the table does not already state a unit' | commit 84046108 | unused |
| coordinates | no | Points in metres in a UTM zone: 'the one job of Reproject points, which retired into it' | src/types.ts:808-810; docs/widgets/table_output.md:155-158 | unused |

**Tabular data** (`table_input`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| typedText | no | Kept beside the rows so reopening Configure shows what was written, not retyping it to change one cell (2026-11-23). | src/types.ts:229-232; commit b2a71843 | unused |
| provenance | yes | Practitioner 2026-10-27: "All inputs to the workflow should carry their provenance and license data with them." | src/input-provenance.ts:1-4 | partly: Set in 4 of the 15 examples with a table (South London, MERS, census, Los Angeles); Oswego, Salmonella, NYC, Nigeria, Brazil, Sierra Leone and 5 more… |
| valueColumn | no | A long read's value named otherwise: the file's column it is read from (2026-11-20); DR Congo's census read long gave total beside models' population. | src/types.ts:233; docs/widgets/table_input.md History 2026-11-20 (0.15.0); commit 69568125 | unused |
| edits | no | Practitioner 2026-11-10: edit tables inline in Data quality; an edit is a declared change on the step, never a write to the file. | docs/experiments/214-editing-a-table-inline.md:10-11,30-33; src/types.ts:234 | unused |
| remote | yes | Practitioner 2026-11-03: "download data at open time" because NYC.gov reserves all rights to the counts; keep the spec, not the rows. | docs/experiments/170-a-table-fetched-at-open.md:9-14; src/remote-table.ts:6-9 | met |
| keys | yes | Columns that identify a row are declared as keys; every key tuple must be unique so a dropped key is named, not collapsed. | commit 61fe0fc1 (2026-10-08) message | met |
| valueField | yes | One column holds the value; a non-numeric value is refused rather than coerced (long-format import). | commit 61fe0fc1 (2026-10-08) message | met |
| unit | yes | "A unit is recorded only as the person states it and never inferred from the file"; unstated shows as unit unstated. | commit 61fe0fc1 (2026-10-08) message; src/data-table.ts:386-387 | met |
| dataRef | yes | Record Fieldwork keeps: payload held once in the project's dataset store by digest instead of inline in each workflow (experiment 122). | src/types.ts:58-64 | met |
| source | yes | No reason recorded | src/data-table.ts:19 (no comment); src/input-provenance.ts:9; looked in types.ts, commit… | partly: Record kept in 13 examples; South London's Table IX step records bytes 0 and sha256 "", so its source has no digest. |
| distinctValuesFor | no | Experiment 115 P3: distinct values are a knob on the input, so a constraint is met at import where it can be acted on. | src/types.ts:239-245; docs/experiments/115-decomposing-the-projection-extract.md | unused |
| wide | yes | Records the shape the file was in and the columns taken, so the editor reopens on the file's headers and the receipt cites which columns were melted. | src/types.ts:246-262 | met |
| sourceTable | yes | The file as published, kept so the melt happens during the run; South London's baked long tables were 52,619 bytes against 3,972 of CSV. | src/types.ts:264-275; commit 1e4bc8fe | met |
| columns | yes | Practitioner 2026-11-03: a mapping of raw columns to readable labels; metadata is the user's responsibility; codebook matching tested on the examples. | docs/experiments/172-what-the-columns-mean.md:11-21,48-56; src/types.ts:276 | partly: Declared in 2 of 15 examples (MERS, Los Angeles). NYC and Salmonella, two of the three examples 172 measured as shipping a codebook (172:48-56), decl… |
| dictionaryCheck | yes | Matching a codebook to the tables is mechanical and deterministic, a way to catch errors (experiment 172). | docs/experiments/172-what-the-columns-mean.md:21,34 | met |
| dictionary | yes | The data dictionary imported with the table, kept as a project asset so a column's scale and codes are declared, not guessed (experiment 211). | src/types.ts:279-281; docs/experiments/211-the-measurement-scale-of-a-column.md:9-25 | met |
| dictionaryRef | yes | Record Fieldwork keeps: where the imported dictionary is held, by digest (experiment 211). | src/types.ts:282 | met |
| sourceRef | yes | Where sourceTable is kept on the device, out of the saved workflow, because a 92-column wide file did not fit in it (2026-11-04, NYC). | src/types.ts:283-285 | partly: Used only by the census example's two small tables; NYC, the case named, uses remote instead and stores no sourceRef. |
| convertOnRun = `true` | yes | A melt done by the run is a step with a receipt; a melt done once in a dialog is invisible. | src/types.ts:267-275,286-287 | met |
| convertOnRun = `false` | no | Absent/false reads the stored data, as every table before 2026-10-27 did (same comment). | src/types.ts:286-287 | unused |

**Total within groups** (`group_table`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| by | yes | 'group_table names the columns KEPT... a column added later is then dropped' | commit 95ee08bf | met |
| aggregate | yes | Practitioner's test: 'do the Dulwich assumptions by hand from an empty canvas' -- needed an extremum | commit 573259d2; src/types.ts:460 | partly: count, median, maximum used widely; the Dulwich extremum in South London that motivated it is not in the example. |
| excludeMissing = `true` | yes | Snow's Table XII leaves Dulwich's 1854 cell BLANK; 'a way to say the source says this blank is a none' | commit ddcba50b; src/types.ts:464-467 | met |
| excludeMissing = `false` | no | 'Declared, never assumed: the default is that a group holding an empty cell totals to nothing known' | src/types.ts:464-467 | unused |
| share | yes | Practitioner 2026-11-08: 'explicitly show in an analysis table the proportion...' (exp 191) | docs/experiments/191-shares-within-groups.md:13; src/types.ts:468 | met |
| total | yes | 0.114.0 'Mean, Median and Column to total; MERS's epidemiology' | commit 876cd3fe; src/types.ts:470 | met |

**Transmission chains** (`transmission_chains`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| id | yes | "The id and infected-by columns must be named"; column meanings live on the step's settings. | docs/experiments/216-each-case-its-chain.md:62,64; src/types.ts:457 | met |
| parent | yes | Same: the infected-by column. | docs/experiments/216-each-case-its-chain.md:62,64 | met |
| none | yes | "the written value meaning none"; "An empty cell always means no source." | docs/experiments/216-each-case-its-chain.md:64; docs/widgets/transmission_chains.md:32-33 | met |
| date | yes | "the date that orders children"; optional, "it only orders the cases under each source". | src/types.ts:457; docs/widgets/transmission_chains.md:34 | met |

**Two-by-two table** (`two_by_two`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| exposureColumn | yes | Epi kernel's first operations, 'earned': South London's contingency table 'nothing could produce'; groups NAMED because Snow's table has three strata | commit 95ee08bf | met |
| exposed | yes | Epi kernel's first operations, 'earned': South London's contingency table 'nothing could produce'; groups NAMED because Snow's table has three strata | commit 95ee08bf | met |
| unexposed | yes | Epi kernel's first operations, 'earned': South London's contingency table 'nothing could produce'; groups NAMED because Snow's table has three strata | commit 95ee08bf | met |
| outcomeColumn | yes | Epi kernel's first operations, 'earned': South London's contingency table 'nothing could produce'; groups NAMED because Snow's table has three strata | commit 95ee08bf | met |
| caseValue | yes | Epi kernel's first operations, 'earned': South London's contingency table 'nothing could produce'; groups NAMED because Snow's table has three strata | commit 95ee08bf | met |
| nonCaseValue | yes | Epi kernel's first operations, 'earned': South London's contingency table 'nothing could produce'; groups NAMED because Snow's table has three strata | commit 95ee08bf | met |
| level | yes | Each estimate carries 'an interval with its level'; the 95% quantile 'exists ONCE' | commit 95ee08bf | partly: Every step uses 95; 90 and 99 are offered and never chosen. |
| rowsAreSubjects = `true` | yes | 'two_by_two 0.6.0 reads a line list directly... Oswego goes from 46 nodes to two workflows of 3' | commit cb1485b8; src/types.ts:473 | met |
| rowsAreSubjects = `false` | no | Same record; absent, cells are read from a summary table | src/types.ts:473 | unused |
| unitsAtRiskValue | yes | Rate layout: 'South London's water-company workflow reads Table IX through the two-by-two: 8.4018...' | commit cc848c1e; src/types.ts:475 | met |
| exposureColumns | yes | 'compares several exposures on one node, in one unranked table that... states the number of comparisons' | commit cb1485b8; src/types.ts:478 | met |
| stratumColumn | yes | 'A third column, one table per value (experiment 237, step 2)'; practitioner 2026-12-01: tests 'sit within Two-by-two' | src/types.ts:481; docs/experiments/237-tests-inside-two-by-two.md:17 | met |
| matchColumn | yes | 'Matched sets, one case and one control each (experiment 237, step 3)' | src/types.ts:483 | met |

**measure_distance** (`measure_distance`)

| Setting | Used | Recorded reason | Source | Use meets it |
| --- | --- | --- | --- | --- |
| unit = `metres` | no | Distance reported "in the unit the practitioner picks"; a mismatch with policy is refused, not converted. | commit 39f1666a; src/types.ts:904 | unused |
| unit = `kilometres` | yes | Same knob. | commit 39f1666a | met |
| candidateFilter | no | Narrows eligible candidates by their own attributes; Old Naledi asks for "evidence at least Contextual". | src/types.ts:716-729; widgets/releases/measure_distance/0.4.0.json | unused |
| named | yes | Pin pairs as routes from local knowledge: "the candidate each point names", the point's pair matched to the candidate's. | TODO.md:471-475; commit 1b94a988 | met |
| speedMPerMin | yes | The practitioner, 2026-12-04: outputs "(2) distance and travel time between two points for those routes". | TODO.md:380-382; src/types.ts:732-733 | met |
