# 235 · Elevation beside ground temperature

_Created 2026-12-01 · Updated 2026-12-01_

**Status:** tried. The files read, the reader built and checked against rasterio over Rio de Janeiro's 92 municipalities (below); the Rio example's scatter not yet made.

## The question

Can a terrain model be read over each area the way MODIS is, so that a workflow can ask how far height explains where
the ground is hot?

It came from the Rio de Janeiro land surface temperature workflow ([180](180-brazil-dengue-and-area-exposures.md)). Its
2024 values, drawn for every municipality, put Nova Friburgo, Teresópolis and Paraty coolest and São João de Meriti,
Belford Roxo and Nilópolis hottest. The practitioner, 2026-12-01: *"So a map will also help because there is a spatial
component to hit ground (coastal)"*, then *"So that means we can include a DEM"*, then *"There is Copernicus DEM. I
think we also use DEM for sea level rise"*. Offered a product route (A) or a file cut outside Fieldwork and read by
Raster input (B), as the sea-level example reads DeltaDTM: *"Let's go with A for DEM. For map let's go with 1 and 2.
For charts let's try 1-4. All interactive."* Recorded as said.

DeltaDTM, the sea-level example's terrain, does not serve: it models low coasts and stops at 30 m, and Rio's serra
towns stand at 800 m and more. The [terrain survey](../research/terrain-models-vertical-datum-2026-11-07.md) lists the
open models.

## The files, read 2026-12-01

From Planetary Computer's collection `cop-dem-glo-90` and three of its files over Rio de Janeiro state (S23 W044,
S24 W045, S21 W041), opened by range in Node with Fieldwork's header reader and terrio.

| Fact | Read |
| --- | --- |
| What it is | A surface model: *"the surface of the Earth including buildings, infrastructure, and vegetation"*, from TanDEM-X (the collection's description) |
| Grid | One file per 1° square, 1200 × 1200 cells of 3 arc-seconds, EPSG:4326 |
| Registration | **Point**: `GTRasterTypeGeoKey` 2. A cell is centred on the tie point, so the grid's corner is half a cell (about 46 m) west and north of it. Planetary Computer's `proj:transform` agrees: −44.000416°, not −44° |
| Values | 32-bit floats, −15.2 m to 2,242.7 m in the three files |
| Unit | Not stated by the files: no GDAL metadata. Metres, from the product's documentation |
| No data | None declared. The sea is stored as 0: 1,209,081 of S24 W045's 1,440,000 cells |
| Heights measured from | Not in the files (no vertical key). EGM2008, from the terrain survey |
| Dates | One for every file: 2021-04-22, the catalogue's, not when the surface was observed |
| Access | Anonymous token (`elevationeuwest/copernicus-dem`); range reads answered 206 with `Access-Control-Allow-Origin: *` |
| Licence | Planetary Computer's record says *proprietary* and links none. The terrain survey read *free worldwide, credited "© DLR e.V."* from Earth Engine's catalogue; the licence itself was not read here |
| Citation | OpenTopography's dataset page, doi:10.5069/G9028PQB, named by the collection's description |

MODIS files, for comparison, mark their cells as areas (`GTRasterTypeGeoKey` 1: `modis-11A2-061` and `modis-13Q1-061`
read the same day).

## A finding: the satellite reader placed a point grid half a cell out

`openImage` (src/terrio.ts), which places every satellite file Sample a raster reads, took the tie point as the grid's
corner. For an area-registered file that is right. For a point-registered one every cell is half a cell out, and
nothing said so. Raster input's `inspectRaster` already corrects for it (experiment 198); this path did not. No live
product was affected: every route read until today is area-registered. It would have placed the DEM about 46 m off.

## What is built, proposed

1. **The route.** `pc-cop-dem-glo-90` in `examples/eo/routes-fieldwork.json`, under a new topic, elevation, with the
   facts above and a reader for a north-up EPSG:4326 Cloud-Optimized GeoTIFF of one layer and no quality layer.
2. **No dates.** A route that states it has none is searched without them, and the search says so: one surface, its
   catalogue date 2021-04-22.
3. **The reader.** Sample a raster reads it over areas as it reads MODIS: cells chosen by centre, tiles added before
   anything is divided, so a municipality across two files is read from both. Each row gives the mean, smallest and
   largest height of its cells. No quality rule: every cell with a value counts.
4. **The correction.** `openImage` shifts a point-registered grid's corner by half a cell, and the run says it did.
5. **In the Rio example.** Each municipality's height beside its median ground temperature, drawn as an x–y scatter.

## What is measured, written before the result

| Question | Measured as |
| --- | --- |
| Are the cells where the file says? | A synthetic point-registered file read by Sample a raster: the cell under a point is the one the tag places there. Fails before the correction |
| Does a municipality across tiles get all its cells? | Cell counts for Rio de Janeiro's 92 municipalities against the count from the files' grids, by area |
| Do the heights agree with an independent reader? | The 92 means against rasterio over the same tiles, cells chosen by centre |
| How long does it take in a tab? | Seconds for 19 files over the 92 municipalities, Chromium |
| Does height explain the pattern? | The scatter, read by eye; no model is fitted here |

**The observation that can come out badly:** that a practitioner reads "height" as the ground's. A surface model gives
roofs and treetops; over a forest it can be 20 m or more above the ground. Whether the sentence, the column's
description and the chart's axis are enough to stop that reading is for a practitioner to say, not the tests.

## Built and measured, 2026-12-01 (0.210.0)

Sample a raster 0.11.0, Search a satellite catalog 0.6.0 and Find satellite products 0.5.0.

| Question | Result |
| --- | --- |
| Are the cells where the file says? | `tests/raster-point-registration.test.mjs`: a synthetic point grid served by range is placed half a cell out, and the reader says it is point-registered. It failed before the correction |
| Does the search work with no dates? | 19 files over Rio de Janeiro state, the 20th square being sea with no file, in 0.8 s |
| Does a municipality across tiles get all its cells? | 91 of the 92 cell counts equal rasterio's, choosing cells by centre over the same 19 files merged. Quatis has 35,951 against 35,956 |
| Do the heights agree with an independent reader? | Every mean within 0.013 m of rasterio's (Quatis); the rest within 0.001 m, the table's rounding. rasterio 1.5.2 in the validation lab's CPython environment, reading the files' `AREA_OR_POINT=Point` and placing the corner at −41.000416°, as Fieldwork now does |
| How long does it take? | 23 s in Node for the 19 files; a tab not yet timed |

**The sea is in some means.** Araruama's lowest cell is 0 m: its outline holds most of the Araruama lagoon, stored as 0
like the sea, and its mean of 25.3 m counts the lagoon's cells as height 0. The same holds wherever an outline takes in
water. The column's description says the sea is stored as 0; whether a reader of the table sees that is not established.

## Chart: every row a mark, 2026-12-01 (Chart 0.27.0)

The practitioner, the same day, of the 8,188 ground temperature rows: *"Let's see what interactive charts show the range
of hot grounds for all municipalities. Perhaps a scatter plot?"* Four were drawn from the rows on a page outside
Fieldwork, then: *"For charts let's try 1-4. All interactive."* Built as four forms of Chart: every value through time,
the range of each, a heat map, and two numbers against each other (Chart's manual page).

| Checked | Result |
| --- | --- |
| Each form built, compiled and drawn to SVG from the 8,188 rows, headless | 52 to 210 ms each |
| Two numbers, Terra and Aqua paired on municipality and period | 3,941 pairs, as on the page outside Fieldwork; 107 pairs with a value missing and 92 rows with no pair, said |
| Picked from the list, in Chromium | Rio de Janeiro drawn as a line for each satellite, the rest faded |
| Picked by clicking a mark, in Chromium | the list followed: Cabo Frio |
| The heat map's satellite chosen | Terra's 4,140 cells drawn, Aqua's hidden |
| `tests/chart-points.test.mjs` | 7 tests: fits, order by median, refusals, pairing counts, the list and the choice compiled |

`tests/chart-points.browser.mjs` (Chromium): each form chosen in Configure…, its columns filled from the table, drawn in
Results with a list of nine places and, for the heat map, a choice of two satellites. It found a defect on its first run:
choosing a second form kept the first one's columns, so Range of each opened with no row column and drew nothing. Each
form now fills its own columns when chosen. WebKit not yet run.

## The Rio de Janeiro example, extended 2026-12-01

`example-2024-brazil-dengue` at 6fc7780, made by its `scripts/build_project.mjs`, every workflow run headless first:

| Workflow | Added | From its run |
| --- | --- | --- |
| How hot was the ground in each municipality? | Terra's ground through 2024 as a map played period by period; each municipality's median as a map; the four charts | 92 of 92 municipalities joined, 45 periods; the median of Terra's 4,140 rows, 50 empty cells excluded from 36 municipalities, as declared |
| Is the ground cooler where the land is higher? (new) | Copernicus DEM over the 92 municipalities, related to each one's median, drawn as two numbers against each other | 19 files, 92 rows; 92 related |

Read from those tables, not by any step: mean height against median Terra ground temperature correlates at −0.85
(Pearson; Spearman −0.86) over the 92. Paraty, Angra dos Reis and Mangaratiba, coastal and cool, have mean heights of
566, 420 and 340 m. Arraial do Cabo (10 m, 26.1 °C) is 3.6 °C cooler than Cabo Frio (7 m, 29.7 °C). No model is fitted;
this is the scatter read by eye, and by two coefficients.

The project's notes: the fifteen conclusions of the example's literature review, lost from its project file in the
re-export of 2026-11-11 and unnoticed until today, are restored; three notes on Terra and Aqua were drafted at the
practitioner's request (*"We need to also describe Aqua and Terra in the notes, simulating them as authored notes"*) from
the CEOS mission database's records in JLT's EO Satellite Guide. That database gives Terra's crossing as 09:00 to 09:30
and Aqua's as 13:50 in 2026, not the 10:30 and 13:30 used on the page of candidate charts, which was corrected.

## The licence and citation, read 2026-12-01

From the Copernicus Data Space page for the DEM, and the licence PDF it links
(`copernicus_contributing_mission_data_access_v2_cop_dem_licenses.pdf`, 499,914 bytes, sha256 bb4a01dc…, downloaded with
the practitioner's permission). GLO-90 has its own licence, *Licence for the use of the Copernicus WorldDEM-90*, marked
Full, Free & Open: reproduction, distribution, communication to the public, and adaptation, modification and combination
with other data, free of charge, worldwide, without limit in time, and no restriction on commercial use stated. The
restrictions in the same PDF are the 30 m and 10 m instances'. Distributing it obliges a notice, a different one for
modified data, and a sentence that the organisations in charge of Copernicus incur no liability. The producer asks for
doi:10.5270/ESA-c5d3d65 and gives no fuller citation. Its page also says the datasets *will be maintained until 2026*;
what happens after is not stated. Find satellite products shows the licence as read; the dengue example's NOTICE carries
the notice and the sentence.

## What this does not establish

- That height explains the coast. Distance from the sea and how built-up a place is are other candidates, and neither
  is read here.
- That cells of 0 m inside a coastal municipality are land at sea level rather than water inside its outline.
- The licence's own terms.
