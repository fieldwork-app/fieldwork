# Polygon layer

_Created 2026-10-28 · Updated 2026-12-28_

**An input widget.** It supplies a layer of polygons — many areas, each with its own name and
attributes — as distinct from a study area, which is the single boundary your work sits inside.
Sub-districts, water bodies, supply zones, parishes, building footprints: anything that is a set of
areas rather than one frame.

## Three ways in

All are in **Configure…**. Choosing one shows that method's steps and hides the others', so the dialog describes the
path you are on. Nothing is read until **Apply**, which is the read.

**A published file of polygons.** A GeoJSON `FeatureCollection`, a GeoPackage (`.gpkg`), a KML or KMZ from Google
Earth, or a zipped Shapefile with its `.prj`, of polygons and multipolygons you already have. It is read as published; a GeoPackage in a WGS84 UTM zone is
converted to longitude and latitude. A KML placemark's name, description and extended data are its properties.

**Areas from a published `.osm.pbf` extract.** An OpenStreetMap extract — Geofabrik's country and
region files, or any other — chosen with the file picker. You say which kinds of area you want and
the widget reads those, within your study area's bounds.

**The parts of connected study areas.** No file: each part of each study area you connect is a feature, named, with
its geoBoundaries ID, and with the country and level its boundary states (`COD-ADM2-…`). Connect one study area per
country, each at the level you want, with **+ Add a study area** for the next, or drop each study area onto the layer's
input on the canvas, where each takes the next input: DR Congo's provinces and South Sudan's
counties become one layer across the border. **After** lists the parts before anything runs. A table of cases by unit
can then be joined onto the layer on the IDs, which are unique across countries where names are not. Parts at different
levels are said to be: a count compares only units at one level, and a rate compares across them. To make one study
area of several instead, for a raster or a street network over the whole outbreak, use **Combined area**.

## What it does

It reads polygons into the workflow and emits them as a polygon layer, which maps, tables, charts
and every polygon step already accept.

**Read as published.** Nothing is clipped, simplified or reprojected. A file whose coordinates are
not longitude and latitude in degrees is refused rather than converted, because a converted shape
is not the shape its author published.

**Which property names each feature** is yours to choose, and is never guessed from a property
name. Leave it unset and the features are numbered. Name a property the file does not carry and the
import is refused rather than silently leaving the names blank.

**Reading from an extract** needs a study area connected, because the study area is the scope: its
bounds, widened by the margin you set, are the box the widget reads. The extract file is read where
it sits and is never copied into this browser — only the areas it yields are kept, and they are
kept on this device by digest rather than inside the workflow, so a large layer does not crowd out
everything else you have saved.

**Which kinds of area** is a closed list, because each entry is a claim about which OpenStreetMap
tags mean an area of that kind. Water covers lakes, rivers, basins and docks. Buildings covers
anything tagged as a building. Nothing is matched on a feature's name.

**A vertex threshold.** A kind on its own is usually too coarse. Setting a
minimum number of vertices keeps the large features and leaves the small ones unread. If what you
asked for is more than a layer can hold, the refusal tells you which threshold would fit, worked
out from the features actually found rather than guessed, so the second attempt is informed.

**The licence travels with the layer.** Areas read from an OpenStreetMap extract are ODbL, which is
share-alike: a figure built on them carries the same terms, and its credits must name
OpenStreetMap. The panel and the run's receipt both say so, and the attribution is attached to the
layer rather than remembered separately.

## How to use it

The step's panel holds its **Label**, its **Study area**, one sentence saying what it holds, and **Configure…**. Under
**Result**, the layer it read.

**From a file.** Add the widget and press **Configure…**. Leave the method on *A file: GeoJSON, GeoPackage, KML, KMZ or Shapefile*, choose
your file, and if your features carry a name, type that property's name into *Which property names each feature*. A
GeoPackage with more than one polygon layer offers *Which layer*; its first is read until you choose another. Each
column of the layer is a property. The features appear
under **Preview** as soon as the file is chosen, so you can choose among them before **Apply**. The panel then shows how
many features and vertices it read.

**Opened again,** Configure… says which file the layer holds, and **Apply** needs no file: choose a file only to replace
the features. A different naming property names the held features again.

**From an extract.**

1. Add **Study area** and define it, press **Configure…** and choose it under *Study area to read inside*. The
   dialog shows the box it will read from, so you can see what the margin does before anything is
   read.
2. Tick the kinds you want.
3. Set the margin if the features you need reach outside your bounds. A river's course, a reservoir
   or a lock can sit kilometres beyond the edge of a study area and still belong to the question.
   There is no ceiling: a larger box costs you a slower read, and the read is local.
4. If you do not have an extract, use the download button the dialog offers. It names the smallest
   catalogued file that covers your box and your browser downloads it directly — this application
   cannot fetch it for you, because that host does not permit it. Come back to the file picker when
   it has landed.
5. Choose the file, then press **Apply**. The read reports each stage in the dialog, which stays open until the
   layer is kept; if the read fails, the dialog says why and nothing on the step changes.
6. Read what the panel says came back: how many features, how many vertices, how many were below
   your threshold, and how many fell outside the box. If the counts surprise you, change the
   threshold and read again.

**Moving the study area afterwards.** A layer read for one study area is refused for another: if
the area grows past the box the layer was read for, the run stops and says so rather than drawing a
map with a hole in it. Read the extract again. The file is not kept, so this means choosing it
again — the panel records its name and digest so you know which file to look for.

## What it will not do

**It will not clip.** The box decides which features are read, in or out; it never cuts one. A
feature that crosses the edge of your study area arrives whole. Clipping is a separate step you
choose and a receipt records.

**It will not reproject, beyond one case.** A GeoPackage that states a WGS84 UTM zone is converted to longitude and
latitude, as Point data converts one. A GeoJSON in metres, a national grid or any other projected system is refused.
Convert it before you bring it in, so the conversion is yours and is recorded.

**It will not find features by name.** Searching an extract for "Thames" is not available, and is
not an oversight: a name is not a reliable statement of what something is. You ask for a kind, and
you get every area of that kind in the box.

**It will not fetch an extract for you.** The file has to be on your device. The widget works out
which published file covers your box and links it; your browser does the downloading.

**It will not keep the extract.** Only the areas read out of it are kept. Reading again means
choosing the file again.

**How many features is not a limit.** What refuses is vertices — two hundred thousand of them,
because that is the thing that costs. If a layer does pass the vertex budget, the refusal tells you which
vertex floor would fit, read off the features the read actually found.

## Choosing which features to keep

A read of a published extract gives you everything of the kinds you asked for inside your box.

Under **Preview** in Configure…, every feature the read returned is a row, beside a map of all of
them. An extract's areas are listed once they are read: press **Apply**, then open Configure… again. Select a row and its polygon is marked on the map, so you can tell which one it is
before deciding. Clear a row's box and that feature leaves the layer when you
press **Apply**; **Cancel** leaves the layer as it was.

Nothing is deleted. The read is unchanged, so a feature you set aside comes back by ticking it
again rather than by reading the file a second time. The receipt records how many the read returned
and how many you set aside.

Setting every feature aside is refused: a layer that holds nothing is not a layer.

**Three reductions, and a name.**

| | What it does |
| --- | --- |
| **Keep or discard** | Choose features on the map or in the list, then keep only those or discard them. Or clear a single row's box. |
| **Clip to the box** | Cut every feature to the box the read used. What falls wholly outside drops; what straddles the edge is cut at it. |
| **Merge** | Union the features you chose into one, keeping the group's first name. Two reaches of one river, or a dock drawn as four touching basins, are one thing your workflow counts once. |

Adjacency is not checked before a merge. Features that do not touch become one feature of two
parts, which is a real answer — a river above and below a lock is one river whether or not the
data drew it sharing an edge.

**And you can name them.** Type over any feature's name. A map whose polygons read "Feature 37"
names nothing a reader can use, and the file does not always carry a property worth naming them
by. **Set aside the unnamed** does it in bulk: it asks whether the property you nominated carried
a value for each feature, never whether the name looks automatic.

All four are decisions applied when the workflow runs, not edits to the data. The read stays as
it was published, so every one of them is reversible, and the receipt records what you chose.

## Worked examples that use it

**Snow's South London water supply study, 1854** reads the registration sub-districts and the two
reaches of the Thames as layers inside one study area, which is what lets the tidal and non-tidal
reaches be drawn as separate exposures.

## History

### 2026-12-28 · Short Shapefile records, and land never negative (0.13.2)

**Fixed:** A zipped Shapefile whose record is shorter than its shape, or counts more points or parts than it holds, or names its parts out of order, is refused with the record’s number. Where a unit’s lakes and river areas measure more than the unit, `land_km2` is empty rather than negative; below the lists’ rounding it is 0.

### 2026-12-28 · River areas for DR Congo, South Korea and Brazil's Sudeste (0.13.1)

**Changed:** land leaves out OpenStreetMap's river areas for DR Congo, South Korea and Brazil, as it already did for
Rwanda and Sierra Leone. Brazil's are for Espírito Santo, Minas Gerais, Rio de Janeiro and São Paulo only, so a unit
in another state has no land figure, and the step's receipt says so.

### 2026-12-26 · Land leaves out river areas too, where they are held (0.13.0)

**Changed:** Where the boundaries repository also holds the part's level with OpenStreetMap's river areas (Rwanda's ADM1
and ADM2, Sierra Leone's ADM0 so far), each part also has `rivers`, `river_km2` and `river_km2_not_lake`, as that list
publishes them, and `land_km2` is the unit less its lakes and its river areas not already lake. A part that list does
not hold has no `land_km2`. The step's record names the river list, OpenStreetMap through Geofabrik, the extract's date
and its licence, ODbL 1.0. A river mapped only as a line has no area and is not left out. Where a level has no river
list, land is the unit less its lakes, as before.

### 2026-12-26 · Each part's land, where its level is held with its lakes (0.12.0)

**Added:** A layer made of the parts of connected study areas gives each part its area, the lakes in it and its land in
km², where the boundaries repository holds the part's level with its lakes. The columns are the level's list as
published (`lakes`, `lake_km2`, `unit_km2`, `lake_share`), and `land_km2`, the unit less its lakes. Parts merged into one
feature add their areas, and their lake count is left empty. A part the list does not hold has the columns empty. Rate
with a denominator can divide by `land_km2`. Rivers are not left out of the land.

### 2026-12-26 · Polygons from a zipped Shapefile (0.11.0)

**Added:** A zipped Shapefile is read too: the zip's `.shp`, `.dbf` and `.prj`, the `.prj` required, in WGS 84 or a WGS 84 UTM
zone, which is converted to longitude and latitude. A zip of several layers asks which. The reader is the one every
vector input uses, and the lab checks it against GDAL (check 95).

### 2026-12-25 · Polygons from KML and KMZ (0.10.0)

**Added:** a KML or KMZ file is read, as Study area reads one: each placemark's polygons, holes kept, with its name,
description and extended data as properties. A pin or a path among them is refused by what it is, as a point in a
GeoJSON layer is. Which format a file is, is read from its bytes, not its name.

### 2026-12-12 · An extract read in slices (0.9.2)

**Changed:** an OpenStreetMap extract is read a block at a time where it sits on your computer, and its digest in
slices, so a country's extract of several gigabytes is not read into memory whole. Greater London's 130 MB extract
read at about half the memory, 6% slower.

### 2026-12-11 · Merges and cuts in the kernel (0.9.1)

**Changed:** merged features are unioned, and features cut to a box, in the kernel, where polyclip-ts did it.

**Fixed:** a polygon with a coordinate that is not a number is refused by name, where it stopped the kernel; a hole
whose outer ring is too small to be one is dropped with it.

### 2026-12-08 · Boundaries from a GeoPackage (0.9.0)

A GeoPackage's polygon and multipolygon layers are read, in EPSG:4326 or a WGS84 UTM zone. Where it holds more than one,
**Which layer** chooses; the layer read is named beside the file when Configure… is opened again.

### 2026-12-07 · On the standard Inspector (0.8.4)

On the standard Inspector: the panel opens with its **Label**, and ends with **Learn and record**.

### 2026-12-04 · An extract is read without a second copy, each block no further than it says (0.8.3)

Reading areas from an extract copied it before handing it to the worker, so it was held twice while it was read. It is
handed over as it is.

Each data block of an extract says how large it is uncompressed, and the format allows at most 32 MiB. A block that
inflated past that was inflated whole, however far it went; the read now stops there and says the file is damaged.

### 2026-12-03 · Extract links open Geofabrik's page (0.8.2)

The links offered for an extract covering the box open the region's page at download.geofabrik.de, where the current
`.osm.pbf` is listed. Geofabrik moved its files, and the file addresses now redirect over plain http, which the browser
blocks as an insecure download.

### 2026-11-22 · Moved out of the application's main file (0.8.1)

Its Inspector and its Configure… moved into a module of their own, unchanged. Nothing it does changed.

### 2026-11-22 · Study areas dropped on the canvas (0.8.0)

A second study area connected on the canvas replaced the first, so a layer of several areas could be made only in
Configure…. Now a study area dropped on an input another one holds takes the next input, a new one added when all are
held, up to six. A layer read from a file or an extract keeps its one area, which says where to read.

### 2026-11-21 · The parts of connected study areas (0.7.0)

A study area could feed this widget only as the box an extract is read inside, so its own shape could not become a layer,
and two countries' areas could not be drawn or joined to as one layer for an outbreak across a border. A third source makes a layer of the connected study areas'
parts, up to six study areas, each part with its name, geoBoundaries ID, country and level.
