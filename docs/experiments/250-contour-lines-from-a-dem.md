# 250 · Contour lines from a DEM

_Created 2026-12-09 · Updated 2026-12-09_

**Status:** tried. Built 2026-12-09 for the 0.223 batch (Raster input 0.18.0, Contour lines 0.1.0, Map 0.58.0); lab check 66 agrees with scikit-image (validation-lab, merged 2026-12-09 after review); run in Chromium on a made-up DEM, and live in Node over five states. The sections up to *Closes when* were written before anything was built. The practitioner, 2026-12-09:
*"Can we add elevation contour lines using MapLibre-contour and our DEM tiles?"*, then, told what that library needs and
what it would draw, *"As an experiment and batch in TODO for this batch"*.

## The question

Can a workflow draw elevation contour lines from the DEM it already reads, on the figure, the interactive map and the
write-up, each line carrying its height, with the interval stated? For the Brazil example: Rio de Janeiro state's
Copernicus DEM, the same cells the sixth workflow's heights come from.

## What maplibre-contour would and would not do

Read 2026-12-09 from [its repository](https://github.com/onthegomap/maplibre-contour), BSD 3-Clause, with code adapted
from d3-contour (ISC):

- It reads elevation as raster-dem tiles from a URL template, Terrarium or Mapbox encoded. No COG, no custom reader is
  documented. Its demo uses Mapterhorn's Terrarium tiles; their licence and whether a browser may fetch them were not
  checked. [Experiment 72](72-manila-coastal-exposure.md) found AWS terrain tiles answered with no CORS header.
- Its contours are vector tiles inside a MapLibre map. Fieldwork's interactive map is Leaflet, with MapLibre only under
  it for vector basemaps; the default figure, the SVG download and the write-up are SVG. Contours there would be on the
  interactive map only, and the key could not name them.

So it is not used as a library. Its line tracing (marching squares, from d3-contour) is the method, credited where
the code is adapted.

## What exists, by input and output

| Step | Takes | Gives | Bears on contours |
| --- | --- | --- | --- |
| Search a satellite catalog | a product, an area | satellite files, not yet read | finds Copernicus DEM tiles (COGs) over the area |
| Sample a raster | satellite files or a raster, and areas or points | a value per area or point | reads the DEM, but only summarises it |
| Raster input | a GeoTIFF, an area | a raster | a DEM read from a file |
| Clip raster | a raster, an area | a raster | a DEM cut to the area |
| Line layer | a file, or two areas | lines | how a Map draws lines |
| Map | lines, among others | the figure and the interactive map | already draws a line layer with its key |

No step turns a raster into lines, and no step turns satellite files into a raster: the DEM that Brazil's sixth
workflow reads never exists in the workflow as a grid.

## The proposal

**A step, Contour lines:** a raster in, lines out, one line per crossing of each level, each line carrying its height
in the raster's unit. Map draws them as any line layer.

- **The levels:** an interval and a base (such as every 100 m from 0), or levels typed one by one. Every fifth line
  marked as a major line, as a printed map does; the key says the interval.
- **The method:** marching squares over cell centres, with linear interpolation along each cell edge, as d3-contour
  and GDAL's `gdal_contour` do. Saddle cells resolved by the cell's mean, as d3-contour does; the rule stated in the
  receipt.
- **No data:** a cell with no value breaks the line; nothing is filled in.
- **What it says:** the raster's source, its cell size, the levels, the count of lines and their total length.
- **The lab check:** the same raster through GDAL's `gdal_contour`, line by line at each level: count, length and
  vertices, within a stated tolerance.

## To settle before building

1. **Where the DEM comes from.** Brazil reads Copernicus DEM as satellite files. Either Contour lines also takes
   satellite files over the study area, reading and mosaicking the tiles it needs, or a new step reads satellite files
   into a raster first, which Clip raster and Map could also use. The second is more general; the first is smaller.
2. **Smoothing.** A 90 m DEM gives jagged lines at a state's scale. Draw them as traced, or offer a stated
   simplification (Douglas-Peucker at a tolerance in metres).
3. **Labels on the lines.** Printed maps label heights along the lines; Fieldwork's line layers carry no labels yet.
   Height in the popup and the key first, labels later, or both now.
4. **How many lines.** No cap is set (a rule: no limit without a decision). Measure the count and the drawing time for
   Rio de Janeiro state at 50 m and 100 m, and record them.

## Answered 2026-12-09

The practitioner, recorded as said: *"For questions: 1 - let's so b assuming this works for DEM tiles in general. For 2 -
whichever results in smaller smoother line. For 3 - labels now. For 4 - let's compare different sized ADM1 units,
number might differ by different variables."*

1. **A step that reads satellite files into a raster**, then Contour lines over that raster. It is to work for DEM
   tiles in general, not Copernicus alone: to be checked on a second DEM product in the catalog, and what it does not
   read said.
2. **Whichever gives the smaller, smoother line.** Measured, not chosen: the traced lines, Douglas-Peucker at a stated
   tolerance, and a smoothing (such as Chaikin's) after it, compared by vertex count and by how far each strays from
   the traced line, and the choice recorded with its numbers.
3. **Height labels on the lines now**, on the figure and the interactive map.
4. **The count measured over first-level units of different sizes**, not one state: the number of lines, vertices and
   the drawing time, against the unit's area, its relief, the DEM's cell size and the interval, since the count
   differs by each. Recorded as found; no cap.

## Closes when

A workflow draws Rio de Janeiro state's contours from the Copernicus DEM on the figure and the interactive map, the
lab check agrees with GDAL at every level, and the Map manual and the step's manual page say how to use it.

## What was built

- **Raster input reads satellite files** (0.18.0). Connected to Search a satellite catalog's files and a study area,
  it reads every file over the area's bounding box and joins them into one raster at the files' own cell size, with
  the product's no-data value and scale applied. It reads products on a geographic grid only; files of different
  cell sizes are refused with both sizes named. The raster limit already in force (166.4 million cells) applies.
- **Contour lines** (0.1.0), a new step in Spatial operations: a raster in, lines out. Levels by an interval and a
  base, or typed one by one; every fifth line major by default. Each line carries its height and whether it is
  major. Three shapes: as traced, simplified (Douglas-Peucker at a tolerance in metres), or smoothed (one round of
  Chaikin's corner cutting, then Douglas-Peucker). Smoothed at 45 m is the default, from the measurement below.
- **Map draws contours** (0.58.0) in brown, major lines thicker, with height labels at least 14 px on a white halo,
  kept upright, on the major lines (on every line when none is major). Labels that would overlap are left out. On
  the interactive map they are placed again after each pan and zoom. The key says the interval: *Contour lines every
  20 m, thicker every 100 m*.
- **A second DEM in the catalog:** NASADEM (NASA, 1″, about 30 m), from Planetary Computer, so the step is checked on
  more than Copernicus. DOI 10.5067/MEaSUREs/NASADEM/NASADEM_HGT.001, read from NASA's CMR (Earthdata's pages refused
  an automated read).

## The method

Marching squares over cell centres. A corner at or above the level counts as above; each crossing is placed by
linear interpolation along the edge; a saddle (two opposite corners above) is settled by the mean of its four
corners; a square with a corner without a value is skipped, so the line breaks there. Pieces are joined at shared
edges into lines; a line that returns to its start is closed.

## Lab check 66, against scikit-image

GDAL is not installed on this machine, so the check compares with scikit-image's `find_contours` (0.26.0), which
traces the same way, not with `gdal_contour` as proposed. It compares, at each level, the pieces in every square,
and the count of lines and closed lines. scikit-image settles saddles by one rule for the whole grid, so each saddle
square is traced alone with the rule its mean picks. Fixture `contours-001`: six made-up grids around one trap each
(a hill, a ramp, a value at the level, a hole, both saddles) and a live Copernicus window over Rio de Janeiro city.
**Agrees at the 34 of 37 levels held**, the other 3 being levels a cell's value equals; the DEM window has 21,758
pieces and 85 saddles. Gemini's review of the lab PR (2026-12-09) found five gaps, each shown by a corrupted fixture
the check let through: positions rounded to seven places, not held to the stated 1e-9; repeated pieces, empty lines
and wrong closed flags unchecked; a whole grid set aside where one level touched a cell's value; level labels
unchecked; and no level at all passing. All five fixed; the eight corruptions now diverge. Matched within 1e-9, the
ends lie at most 8.3e-12 of a cell apart. Recorded in parity at Contour lines 0.1.0. Neither whole-grid rule alone matches
the saddle grid, so the check can fail.

**What it does not establish:** that the lines match `gdal_contour`, which was what was proposed; whether to install
GDAL is the practitioner's to decide. It checks the tracing only, not the shaping, the labels or the drawing.

## Measured: the shape (question 2)

Copernicus GLO-90, at 100 m, read live in Node. *Turning per km* is the sum of the angle between consecutive
segments, in degrees per km of line: lower is smoother. *Strays* is the farthest a shaped line lies from its traced
line.

| Unit | Shape | Positions kept | Strays up to | Turning per km |
| --- | --- | --- | --- | --- |
| Distrito Federal | traced | all | 0 m | 318 |
| | simplified, 45 m | 24.2% | 45 m | 203 |
| | smoothed, 45 m | 22.7% | 63 m | 189 |
| Rio de Janeiro | traced | all | 0 m | 365 |
| | simplified, 45 m | 27.9% | 45 m | 248 |
| | smoothed, 45 m | 26.2% | 67 m | 237 |
| Santa Catarina | traced | all | 0 m | 347 |
| | simplified, 45 m | 25.3% | 45 m | 227 |
| | smoothed, 45 m | 23.8% | 67 m | 216 |

Smoothed (Chaikin, then Douglas-Peucker) gave both the fewer positions and the smoother line in every unit and at
both intervals, at the cost of straying up to 67 m from the traced line, under one cell (82–91 m). Chaikin *after*
Douglas-Peucker, also tried, kept 94–111% of the positions and strayed up to 294 m, so it was not used.

## Measured: the count (question 4)

Copernicus GLO-90, five first-level units of Brazil, live in Node on this laptop. The read is the files fetched and
joined; tracing is at 100 m.

| Unit | Area | Relief | Cells | Files | Read | Lines at 100 m | at 50 m | Positions traced at 50 m | Trace at 50 m |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Distrito Federal | 5,334 km² | 591 m | 0.7 M | 4 | 8.3 s | 638 | 1,278 | 0.12 M | 0.05 s |
| Sergipe | 22,855 km² | 772 m | 5.4 M | 8 | 11.4 s | 5,769 | 12,147 | 0.72 M | 0.56 s |
| Rio de Janeiro | 45,710 km² | 2,786 m | 14.9 M | 19 | 24.1 s | 55,299 | 116,130 | 6.2 M | 5.6 s |
| Espírito Santo | 47,442 km² | 2,877 m | 11.0 M | 13 | 17.2 s | 42,249 | 88,252 | 5.0 M | 4.5 s |
| Santa Catarina | 94,689 km² | 1,826 m | 25.9 M | 23 | 32.6 s | 57,247 | 115,976 | 9.0 M | 8.5 s |

Area alone does not predict the count: Rio de Janeiro, half Santa Catarina's size, has as many lines, from its
relief and its coast. Halving the interval roughly doubles the lines. Smoothed at 45 m, Rio de Janeiro's figure at
50 m is 18.3 MB of SVG (69.6 MB as traced). No cap is set.

NASADEM, about 30 m cells, over Distrito Federal: 6.4 M cells from 4 files in 6.5 s; 1,733 lines at 100 m against
Copernicus's 638, from small closed lines the finer cells resolve. At 30 m cells, smoothed at 15 m keeps 23.1% of the
positions and strays up to 21 m; at 45 m, 11.0% and 50 m.

NASADEM over Rio de Janeiro state: 133.7 M cells from 19 files in 52.7 s, under the 166.4 M raster limit. At 100 m,
89,101 lines (Copernicus: 55,299) and 9.8 M positions traced in 17.8 s; at 50 m, 154,262 lines and 19.8 M positions in
41.5 s. Smoothed at 45 m, the 50 m figure is 22.3 MB of SVG (222 MB as traced). The tolerance is in metres, not cells:
the default 45 m is half a Copernicus cell and one and a half NASADEM cells, and on NASADEM it strays up to 52 m.

## Defects found while building

- Joining Rio de Janeiro's coastline, a line of over a million positions, overflowed the call stack. Seen failing in
  a test first, then fixed.
- Rio de Janeiro's figure took about 5 s to draw, from checking every label against every other for overlap. Labels
  are now checked against a grid.
- On the interactive map the labels were placed before the map had a view, which threw and left the map empty; then,
  once placed, their group inside the lines' group broke the map's fit to its layers. Both found by
  `tests/contour-lines.browser.mjs` failing, and fixed.
- A map of a study area and lines had an empty key: line layers were keyed only over a street network. Every line
  layer is now keyed, with an arrowhead only where the lines mark their direction (Map 0.58.0).
- Gemini's review of Fieldwork PR #40 (2026-12-09) found four more, each reproduced by a test that failed first:
  where satellite files overlap, a later file's no-data cells erased an earlier file's values; a closed line narrower
  than the tolerance was simplified to a hairpin of three positions, still counted as closed (now a ring keeps a
  position on each side); whether a layer has a major line was asked once per line, scanning every line each time;
  and on the interactive map, a line leaving the view and coming back was joined across the gap, where a label could
  sit. A label's text is also now escaped in the figure. The measurements above were taken before the ring fix: a
  small ring now keeps two more positions, so the positions kept rise slightly; not re-measured.

## Not established

- The times are Node's on this laptop; the drawing time in a browser was not measured.
- Contours drawn over the DEM raster itself on Map (both layers together) were not tried.
- The vertical datum of each DEM (the geoid its heights are measured from) was not read from the products' own
  documentation, and the step does not state it. Two DEMs on different geoids give lines a few metres apart.

## Beyond elevation (2026-12-09)

The practitioner asked whether inputs other than a DEM give contour lines (*"I can imagine GeoJSON, GeoPackage"*),
and why Raster input cannot give them itself, and passed on Gemini's list of uses, recorded here as given, in short:
any continuous surface z(x, y) can be drawn as contour lines, and contours over a choropleth add a second continuous
variable without a second colour ramp.

- **Environment and climate:** temperature (isotherms, including MODIS ground temperature), rainfall (isohyets),
  humidity and soil moisture, modelled air pollution (ozone, PM2.5, NO₂, smoke), bathymetry (isobaths), groundwater
  and flood depth, salinity, pressure, wind speed, slope, solar radiation.
- **Epidemiology, access and population:** travel time to a facility (isochrones over a friction surface); kernel
  density around case locations (50% and 90% contours); geostatistical prevalence or incidence surfaces; exceedance
  probability (where P(prevalence > 10%) ≥ 0.8); vector suitability from a species distribution model; smoothed
  population density; distance to water or roads; exposure plumes.
- **Its caution:** contour only a continuous or explicitly smoothed surface. Contouring a rate per municipality from
  its centroids draws a smooth gradient across borders that the aggregated data never observed.

### What Fieldwork can contour today

Contour lines takes a raster, and only two steps give one: Raster input and Clip raster.

| Surface | Reaches Contour lines? | Why |
| --- | --- | --- |
| Copernicus DEM, NASADEM | Yes | satellite files on a geographic grid |
| Any GeoTIFF the practitioner holds (a rainfall grid, WorldPop, a prevalence surface made elsewhere) | Yes | Raster input reads the file |
| MODIS ground temperature and vegetation | **No** | Raster input reads satellite files on a geographic grid only; MODIS is on its sinusoidal grid. Sample a raster reads them, but only into values per place |
| Sentinel-5P NO₂ | **No** | swath files, not a grid |
| Travel time over ground | **No** | it writes minutes onto points, not a raster |
| Kernel density, or a surface interpolated from points | **No** | no step makes either |
| GeoJSON or GeoPackage | Not by tracing | they hold features, not a surface (below) |

**GeoJSON and GeoPackage.** A vector file can hold contour lines already drawn, as published topographic layers
do: Line layer reads them from GeoJSON, GPX or KML, not yet from a GeoPackage, and draws them as plain lines, without
heights in the key. Points with a measured value (rain gauges, air monitors) give contours only after a surface is
interpolated from them, a step Fieldwork does not have. Polygons with a value are the case the caution above is about.

**Why a step of its own, not part of Raster input.** Raster input is a source: it reads. Tracing is an operation on
any raster, so as a step it serves every raster a workflow makes, Clip raster's today and a travel-time or density
surface if one is built, where a setting inside Raster input would serve only what was read. The cost is one more
step to wire.

**Not scheduled (2026-12-09).** Isotherms from MODIS, travel time as a raster, and density or risk contours each
need a step Fieldwork does not have. The practitioner: *"I have not scheduled the other contours because we have no
potential use cases yet."* They wait for a use case.

### Not established

None of the surfaces above other than the two DEMs has been contoured in Fieldwork; whether the 45 m default suits a
1 km temperature grid was not measured.
