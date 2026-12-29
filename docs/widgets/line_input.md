# Line layer

_Created 2026-11-22 · Updated 2026-12-28_

**A source.** It holds lines: a vaccination team's GPS track, a planned route, a road, or the border two study areas
share. Map draws them over the study area and under the points.

## What it does

It reads lines from a file, or takes them from two study areas:

- **From a file.** GPX tracks and routes, from a GPS device or a phone app; KML or KMZ lines, from Google Earth and many
  field apps; GeoJSON lines; a GeoPackage's line layers, or a zipped Shapefile's with its `.prj`, in EPSG:4326 or a WGS84 UTM zone, as a national road layer
  comes. Each line keeps its name and attributes. Points and areas in the file are counted and said,
  and left out: Point data reads the points.
- **The border of two study areas.** The stretch of the first area's outline that lies within a distance of the
  second's. Two countries' outlines, drawn apart, rarely meet exactly, so the distance is what lets them meet. It is
  500 m unless changed.

All positions are longitude and latitude on WGS84, as every one of these formats states them; nothing is converted.

## What you connect

| Port | What goes there |
| --- | --- |
| **area** | in border mode only: a study area |
| **area_2** | in border mode only: the study area it borders |

Read from a file, it takes no input. Its output is **lines**, which Map takes on its **lines** port, and which
**Street network** takes on its **lines** port to build a network along them.

## How to use it

In **Configure…**:

1. **Where the lines come from**: a file, or the border of two study areas.
2. **A file**: choose it. **After** draws the lines and lists each with its length.
3. **A border**: connect the two study areas on the canvas, or choose them under **Inputs** in the Inspector. **Before**
   draws the two areas; **After** draws the border over them and gives its length. Change **Outlines within, metres**
   where the border is broken into pieces or does not appear.

Nothing reaches the workflow until **Apply**.

## What it will not do

- **Route along its lines.** A line is not a street network: no routing step takes it.
- **Find roads in OpenStreetMap.** Not built yet; read a GeoJSON of roads instead.
- **Draw on every map.** Map draws lines on a map with a study area and on a map of lines alone; on a map that leads
  with polygons, a raster or a street network the lines are carried and not yet drawn, and the key does not list them.

## History

### 2026-12-28 · Short Shapefile records (0.7.1)

**Fixed:** A zipped Shapefile whose record is shorter than its shape, or counts more points or parts than it holds, or names its parts out of order, is refused with the record’s number, where it read past the record.

### 2026-12-26 · Lines from a zipped Shapefile (0.7.0)

**Added:** A zipped Shapefile is read too: the zip's `.shp`, `.dbf` and `.prj`, the `.prj` required, in WGS 84 or a WGS 84 UTM
zone, which is converted to longitude and latitude. A zip of several layers asks which. The reader is the one every
vector input uses, and the lab checks it against GDAL (check 95).

### 2026-12-25 · Lines from a GeoPackage (0.6.0)

**Added:** a GeoPackage's line and multiline layers are read, in EPSG:4326 or a WGS84 UTM zone, which is converted to
longitude and latitude. Each column is a property of its line. Where the file holds more than one line layer,
**Which layer** chooses, and the layer read is named as the layer's source.

### 2026-12-12 · Up to 10,000 lines drawn by hand (0.5.1)

**Changed:** one layer drawn by hand holds up to 10,000 lines. It held 200. Measured, the drawing map opens 10,000 lines
in 2.6 s and slows past that.

### 2026-11-24 · Reopening shows your lines, not the whole world (0.5.0)

Open a layer you had already drawn on and the map opened zoomed right out. The fit
now waits until the panel is really there.

It fits **once**. After that the view is yours: resizing the dialog or going full screen will not drag you back to
where it decided to start.

### 2026-11-24 · The map pans until you start a line (0.4.0)

Press **Start a line**, then click to lay down each position. Until you press it, dragging pans the map and a click
does nothing.

Finishing a line now returns
the map to panning, so the next click starts nothing you did not ask for.

You can still pan while drawing: drag to move the map, click to lay down a position.

The mode is shown three ways — the button looks pressed, the pointer becomes a crosshair, and the map gets an
outline — because one small visual cue is easy to miss. The line of text under the map says what the mouse will do
next, and it was blank when the dialog opened until now.

### 2026-11-24 · An arrowhead, and a map that shows (0.3.0)

The line you are drawing now ends in an **arrowhead** pointing the way it runs, instead of a filled dot. The hollow
marker at the start is unchanged, so one glance tells you both which end is which and which way the line goes — and
it is the same arrowhead Map draws when you set it to mark direction, so what you draw here is what the figure shows.

The drawing map also used to open as a single tile in one corner with grey around it. It was measuring a panel that
had no size yet; it now waits for the layout, and keeps up when the panel changes size or goes full screen.

### 2026-11-24 · Routes and flows drawn on a map (0.2.0)

A third way to make a layer, beside a file and a border: **draw it**. Click the map to lay down each position of a
route or a flow, press **Finish the line**, and name it. It is what pushpins are for points.

**The order you click is the direction.** A flow drawn from a camp to a clinic is not the same as one drawn from
the clinic to the camp, so the map shows where each line starts and where it ends, and **Reverse** turns one round
rather than making you draw it again.

A drawn layer names no file, because there is none — what it has instead is you and the day you drew it. One click
is a place rather than a route, so a line of one position is refused and says how to continue it. Two hundred
lines is as many as drawing one by one is good for; past that, read them from a file.


### 2026-11-22 · First release (0.1.0)

Lines read from a file or taken as the border of two study areas, and drawn on Map. Its first
use, a buffer along a border to find the health facilities just inside it, waits on Geometry buffer taking lines.
