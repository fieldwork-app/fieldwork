# 250 · Contour lines from a DEM

_Created 2026-12-09 · Updated 2026-12-09_

**Status:** answered 2026-12-09, for the 0.223 batch; to be built after Relate's dialog. Written before anything is built. The practitioner, 2026-12-09:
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
