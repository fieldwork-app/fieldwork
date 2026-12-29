# Study area

_Created 2026-10-19 · Updated 2026-12-28_

**An input widget.** It defines where your work takes place: one shape, kept on this device, that
every later step can be scoped to.

## What it does

A study area holds one piece of geography and makes it available to the rest of the workflow. You
can draw it, or take it from a published administrative boundary.

**Drawn.** A bounding box, a polygon you click out, or a circle around a point. Quick, and it is
yours — nothing outside the workflow knows what it means.

A drawn shape cannot be fetched by anybody else, so the thing worth recording about it is **who
drew it**. If a GitHub login is set on the area, the receipt names that person as the author of the
geometry and says whether the login was simply entered here or confirmed by GitHub. With no login
set, nobody is named: the receipt reports the shape and leaves the author blank rather than
assuming it was whoever opened the file. This also applies if you take a published boundary and
then move it — the source is credited for what the shape came from, and you are credited for the
shape.

**From a boundary source.** Chosen by country and level from geoBoundaries: ADM1 is usually a
province or region, ADM2 a district or city, and what each level means differs by country. The
level is checked before anything is downloaded, so you see how many units there are and how
detailed they are before committing. You then pick the units you want, and the shape you get is the
one the source published, vertex for vertex.

The shape is stored in longitude, latitude order (WGS84, EPSG:4326; CRS84), shown under **Coordinate reference system**
in the editor. Applying it writes N3 facts you can read in the **N3 & evidence** tab.

## What you connect

It has no input. Its output is an `area`, which the map, the buffer, the raster window, the
facility search, the point grid, the coverage check and the area measurement all accept.

## How to use it

The step's panel holds its **Label**, one sentence saying what shape it holds and its countries, and **Configure…**, which
opens the map where the area is chosen, with its countries and what its units are called beside it. **Result** says what it
holds, what the boundary repair removed, and every extent it has had. Under that, **Manual**, **Evidence** and
**Version**.

**Countries, one or more.** A study area can lie in several countries, at a border. In **Configure…**, add
them from the list, or press **Find the countries**: it proposes the countries the area falls in, each with the share of
the area inside it (*86% Botswana, 14% South Africa*). Tick the ones to keep, press **Use the ticked countries**, then
**Apply**. Nothing is kept until you apply it. A share is of the area as drawn, not of the people in it. The proposal
comes from Natural Earth's outlines, which are generalised to about 10 km, and the share from each country's national
outline from geoBoundaries; a country without a published outline is listed but not measured. Each widget that needs a
country reads the list.

1. Add the step and open it in the Inspector.
2. Press **Configure…**. Pan to where you are working.
3. Either draw — **Bounding box**, **Polygon** or **Point and radius** — or open **Use an
   administrative boundary**, enter a country, pick a level, press **Check this level**, and choose
   the units you need. Or open **Use a boundary file you already have**, name the property holding each boundary's
   name, and choose a boundary file: GeoJSON, a GeoPackage (`.gpkg`), KML, KMZ, or a zipped Shapefile with its `.prj`.
   A GeoPackage or zip with more than one polygon layer offers **Which layer**; its first is read until you choose
   another.

   **An area across a border.** Press **Use** for the first units. Then enter another country or level, choose its
   units, and press **Add to the area**. The area keeps what it had and adds them. Each part keeps its own boundary's
   source and licence, and the area names every country it covers.

   **Too big?** Each unit in the area is listed under **In the area**. Tick the ones to take out and press **Remove the
   ticked units**. A unit's every part goes with it. A boundary no unit is left from goes too, with its source and
   licence. At least one unit stays; to start again, use the units you want.
4. Press **Apply**. Cancel, × and Escape ask before discarding a changed area.
5. Name it in the panel's **Label** field and press **Apply label**. The name says what the area is, and it travels
   into the receipts and onto the map inside **Configure…**.

**Its parts.** An area acquired as administrative units keeps each unit as a part, named as its boundary names it.
The panel's Result says how many, and **View the parts** lists each part's name and id. A table joined to the area is
matched against these names.

**What a level holds.** geoBoundaries numbers its levels ADM1, ADM2 and so on, and the number says nothing of the units:
in one country ADM2 holds counties, in another districts. **Check this level** says the level's own name where
geoBoundaries states one, and, where Census tables holds the country's census, how many units each census level counts
beside this level's. Where no census level, or two together, has as many units, it says so: check what the level holds
before relating the census to it.

Changing the shape later keeps the old one: the Inspector lists every extent you have kept and
restores any of them, which records a new extent carrying the old shape rather than overwriting
anything.

### The boundary repair

Published boundaries sometimes carry two faults that change no outline, and that this step would otherwise refuse:

| Fault | What is removed |
| --- | --- |
| A point written twice in a row | The second copy |
| A zero-width spike: the outline goes out along a line and comes straight back along it | The vertex at the tip |

Neither changes the area any outline encloses. Every other vertex is kept as published. The repair runs on every
boundary as it is read, a downloaded level or a file, and the dialog says what it removed, by district for a spike.

**It is recorded, so it can be redone.** The evidence says how many of the published vertices were removed, by this
rule, and lists each one by unit, kind and position.

A ring that touches itself anywhere else is not repaired, and is still refused, because that is a different shape.

### Boundaries Fieldwork holds

Some levels are held in [boundaries](https://github.com/digital-twin-ph/boundaries): those the worked examples use,
among them DR Congo's provinces and territories, Rwanda's districts, Brazil's municipalities and the United States'
counties. Choosing one reads it from there, as geoBoundaries published it, checked against what this version names, and
keeps it on this device, so choosing it again needs no network. The status line says so. Any other level is asked of
geoBoundaries, as is a held one that cannot be read.

### The world's countries, two ways

**The world's countries** are geoBoundaries' 233 countries, each as its own source drew it: for anything measured.
**The world's countries, for a world map** are Natural Earth's countries at 1:50 million, drawn for maps of the whole
world and far lighter. They are for a world map whose table is joined by
country code. Three changes give every country a unit to join to: France's overseas departments (French Guiana,
Guadeloupe, Martinique, Mayotte, Réunion) are units of their own, Gibraltar is geoBoundaries' outline, and Kosovo has
the code XKX. That makes 248. A step that measures or places points refuses them and says why; use geoBoundaries' for that.

### What its units are called

Beside its countries, **Its units are called** says, once, what the area's units are: *provinces*, *districts*. Charts
and maps read it where their text says {units} or {unit}. Where it is left empty, the boundary's own name for its level
is used, if it gives one; geoBoundaries gives *Unknown* for some, and a file read from disk none. Editing the area on
the map keeps it, and the countries.

### Measuring in metres: the UTM zone

A study area has no zone of its own, but it is where the zone is decided: whatever measures in metres afterwards (area,
distance, a buffer, travel time) projects to a UTM zone, and the first measuring step is offered the zone that holds most
of the coordinates on the canvas. Nothing is set by the study area. Each measuring step shows the zone it suggests in its
own Configure dialog, with how far that zone stretches ground distance over this area.

An area that spans two zones has no single right one. The choice is which side to keep whole: the zone holding most of
the area stretches the far side more. A coordinate more than 6 degrees from the zone's central meridian is refused.

## What it will not do

It does not simplify a boundary you took from a source. A published polygon is a claim about where
a jurisdiction is, and thinning it would quietly change that claim. The boundary repair above removes only what
encloses no area, and says so.

It does not fetch data by itself. It says *where*; a source widget says *what*.

It does not let a step measure *The world's countries, for a world map*, or place points in them: their outlines are drawn
for a map at 1:50 million.

A drawn shape is not a jurisdiction. If your result needs to be about a named place, take the
boundary from a source so the receipt can say whose line it is.

Several selected units stay several shapes. They are not merged into one outline and never become a
bounding box around the group.

It does not refuse units that share a border, or rings that meet at a single point, such as an island touching
another at a corner or a hole touching its outline. Both are valid shapes. It
refuses shapes whose interiors overlap, and rings that cross or run along each other.

## Worked examples that use it

**Measles in Hagelloch, 1861** uses the village. The four **1854 Cholera Outbreak in
London** workflows each use their own Soho extent, which is why three of them differ.

**Street networks: three sources, and routes across a border** uses Bunia and Goma, Ituri with North Kivu, and Central Equatoria with Ituri across the border.

## History

### 2026-12-29 · Lines widened faster, their arcs finer (0.20.2)

**Changed:** the margin around an area reaching more than 100 km, used to find the countries it meets, is widened in the kernel, faster, with its rounded ends cut twice as finely.

### 2026-12-28 · Short Shapefile records (0.20.1)

**Fixed:** A zipped Shapefile whose record is shorter than its shape, or counts more points or parts than it holds, or names its parts out of order, is refused with the record’s number, where it read past the record.

### 2026-12-26 · Boundaries from a zipped Shapefile (0.20.0)

**Added:** A zipped Shapefile is read too: the zip's `.shp`, `.dbf` and `.prj`, the `.prj` required, in WGS 84 or a WGS 84 UTM
zone, which is converted to longitude and latitude. A zip of several layers asks which. The reader is the one every
vector input uses, and the lab checks it against GDAL (check 95).

### 2026-12-25 · Boundaries from a GeoPackage, KML or KMZ (0.19.0)

**Added:** **Use a boundary file you already have** reads a GeoPackage, KML or KMZ as well as GeoJSON, as Polygon layer
does. A GeoPackage's polygon layers are read in EPSG:4326 or a WGS84 UTM zone, and where it holds more than one,
**Which layer** chooses. A KML polygon keeps its holes, and a placemark's name, description and extended data are its
properties, so a district code kept there can name each boundary. A pin or a path in the file is counted as skipped.

### 2026-12-25 · Area follows the outline’s straight edges (0.18.1)

**Changed:** The share of the area each candidate country holds is measured on the WGS84 ellipsoid with each edge straight in longitude and latitude, as GeoJSON defines an outline and as the map draws it. Until now each edge was taken as the shortest path over the Earth. On administrative boundaries the two differ by 0.2% or less; on a drawn box several degrees wide, by up to about 1%.

### 2026-12-24 · The map editor in the standard dialog (0.18.0)

**Changed:** the map editor for the study area is the standard step dialog: its heading, a 44 px ×, and **Cancel** and
**Apply** at its foot. **Apply** stays disabled until the shape is valid, and Cancel, × and Escape now ask before
discarding a changed study area; before, Cancel discarded a drawn shape without asking.

### 2026-12-21 · One place to name a study area (0.17.5)

**Changed:** **Configure…** no longer asks for the step's name. It carried a second field for the same name, *Study
area label*, beside the panel's **Apply label** form, so the name could be typed in two places and the two could
disagree. The map inside the dialog still draws the name the step carries. The question the 0.17.4 entry below left
open is answered: the second control is gone, not kept.

### 2026-12-21 · Named by the shared form, not one of its own (0.17.4)

The step is named by the same form as every other step, with its **Apply label** button. This widget had a form of its own that looked the same: its own ids, its own handler, its own refusal of an empty
name. There is one of each now. Names of up to 100 characters are still allowed here, where other steps allow 60.

A study area can also be named in **Configure…**, under *Study area label*. That is a second control for the same
name, and whether to keep it is a separate question.

### 2026-12-11 · Countries found by intersection in the kernel (0.17.3)

**Changed:** which countries the area reaches, and its share in each, are found by intersection in the kernel, where
polyclip-ts did it.

**Fixed:** a buffer that leaves nothing gives no shape, where it gave a polygon with an empty ring. A line or area across
180° is widened about its own middle, where it had been widened about the far side of the Earth.

**Fixed:** a polygon with a coordinate that is not a number is refused by name, where it stopped the kernel; a hole
whose outer ring is too small to be one is dropped with it.

### 2026-12-11 · The candidate countries' margin is measured on the ellipsoid (0.17.2)

The 10 km an area is widened by before countries are named as candidates is measured on the WGS84 ellipsoid rather than a sphere.

### 2026-12-05 · The country outline of every country (0.17.1)

With **Include the country outline, for context** ticked, an area across a border is outlined for each of its
countries, each with its own licence. A country whose units are all removed loses its outline.

### 2026-12-04 · Units from more than one country (0.17.0)

**Add to the area** adds the units chosen to the area already there, from another country or level. Before, **Use**
replaced the area, so an area could hold units of one level of one country. Joining two study areas through a Polygon
layer gave polygons, which Street network would not take. Each part keeps its own source and licence, the receipt cites
every boundary, and the Inspector names every country.

Units can be taken out again with **Remove the ticked units**. The area a step receives states its countries, and each
unit its own country, so steps after it can read them. A figure's **{country}** names every country of the area, and
**{units}** each boundary's own name for its units.

### 2026-12-04 · The world's countries, for a world map (0.16.0)

A second world choice: Natural Earth's countries at 1:50 million, for a map of the world joined by country code. The
study area records the scale they were drawn for, and a step that measures or places points refuses them. France's
overseas departments are units of their own, Gibraltar is geoBoundaries' outline and Kosovo is coded XKX, so a table
naming any of them joins.

### 2026-12-04 · A study area of many parts opens in its map (0.15.1)

**Configure…** on the world's countries held the page and then closed it. The map now draws all the parts on one
canvas.

### 2026-12-04 · One Configure… (0.15.0)

The panel holds the sentence and **Configure…**, which opens the map. The countries and **Its units are called** are set
there, beside the shape, and kept on Apply. They had been on the panel with their own controls, and Configure countries…
had a dialog of its own.

A step that takes no input shows no Inputs heading.

### 2026-12-03 · The country outline on the preview (0.14.1)

Ticking **Include the country outline, for context** draws the outline on the preview map, dashed; unticking removes it.
It had been read only when the area was used, so the preview never showed it.

### 2026-11-30 · The world's countries (0.14.0)

Type **The world's countries** as the country to get all 233 countries at once (ADM0), from geoBoundaries' simplified
files. Fieldwork holds them in two parts by licence and reads both. Each country keeps its ISO code, so a table of
country codes can be joined to it. The countries are listed by the names their files give: India's file names its
country Puducherry, and Italy's Nord-Ovest.

A boundary you take from geoBoundaries is kept as published, as long as you do not change it: the United States,
Russia and Fiji, which cross the 180° line, and countries whose simplified outlines have rings or edges a drawn outline
may not, are taken as they are.

### 2026-11-23 · The country outline, for context (0.13.0)

A province acquired on its own was drawn with nothing around it, which makes it hard to place. Picking a level below
**ADM0** now offers **Include the country outline, for context**. It is read from the same geoBoundaries release as the
units, as the simplified geometry, and it carries its own licence, which is not the unit's to inherit.

It is drawn under everything as a line with no fill, and it can be switched off in the layer list like any other layer.
Nothing clips, counts or joins to it: it says where the country is and nothing else. If it cannot be read, the units
are unaffected and the dialog says so.

### 2026-11-22 · A second study area's picker starts empty (0.12.1)

Adding a second study area, the boundary could not be applied: the dialog, reused for every study area, still showed the last one's country, units and terms, with none of what was behind them,
so a unit chosen there answered "Select at least one unit". Each opening now starts the picker empty.

### 2026-11-20 · Its parts, by name (0.12.0)

A study area acquired as administrative units says how many parts it holds, and **View the parts** lists each one's
name and id: the names a table joined to the area is matched against.

### 2026-11-20 · Boundaries Fieldwork holds (0.11.0)

A level held in the boundaries repository, the worked examples' ten, is read from there, pinned and checked by digest,
and kept on this device, before geoBoundaries is asked. The study area records where its shapes were read.

**Check this level** says what the level holds: its own name where geoBoundaries states one, and its units beside each
level of the country's census in Census tables, saying where none has as many.

### 2026-11-20 · Large boundaries quick to choose; the shape named by its digest (0.10.0)

A large boundary, such as DR Congo's 26 provinces, is chosen, applied and reopened more quickly. Every receipt names
the shape by the SHA-256 of its GeoJSON instead of writing out its coordinates. The dialog's summary counts several polygons. **Its units are called** is
new, read by figures as {units}; an edit on the map no longer drops the countries the area states.

### 2026-11-19 · Holes that touch are accepted (0.9.4)

An outline whose holes meet was refused with "Interior rings must not contain one another". Two holes
in an outline can meet, and the check asked whether one hole was inside the other from a single corner that lay on the
other's edge, where a point can read as inside. It now asks from a corner that is not on the other hole. A hole inside
another hole is still refused.

---

*How this widget is built, and the decisions behind it: [docs/widget-specs/study_area.md](../widget-specs/study_area.md).*
