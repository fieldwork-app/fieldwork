# Map

_Created 2026-10-14 · Updated 2026-12-25_

**An output widget.** It draws what your workflow produced. It computes nothing, changes
nothing and decides nothing — if a number looks wrong on the map, the step that produced it is
where to look.

## What it does

A map is a stack of **layers**, drawn in order from the ground up:

1. a **basemap**, if you choose one — streets or terrain, under everything else
2. a **study area**, as the ground your results sit on
3. **polygons** — catchments, hulls, cells or bands
4. **points** — your records, sites, or anything with a location
5. a **raster** or a **street network**, where you have one

You connect what you want drawn. There is no setting that says what kind of map this is.

## What you connect

| Connect | To draw |
| --- | --- |
| a study area | the boundary your work is inside; without one, the study areas a polygon layer was read from |
| a point layer | records with locations — up to eight separate layers |
| a polygon layer | areas: districts, catchments, cells or bands — up to six separate layers |
| a raster | prepared or clipped cells |
| a street network | the streets themselves |
| a line layer, or a Measure distance result | routes, tracks and borders, over the area and under the points; a Measure distance result's routes thick — as many separate layers as you connect |

## How to use it

1. **Add the Map** from the palette, under Outputs.
2. **Connect your first layer.** Drag from any step that produced something drawable onto the
   map's **+ Add a layer** port, or pick it from **Add a layer** under *Inputs* in the Inspector. The
   map works out which port it belongs to.
3. **Add more layers** the same way, or onto any row that holds several. The canvas shows at most four rows of inputs:
   past four layers, layers of one kind share a row, and past four kinds the last row counts the rest. A second point source gets a layer of its own rather than
   replacing the first.
4. **Open Configure…** for everything about how it is drawn. Nothing changes until **Apply**, and
   Apply redraws the map without running the workflow again. The settings are in groups: Presentation, Basemap,
   Layers, the marks, Lines between records, and Title, key and note. Once the workflow has run, the dialog draws the
   map beside its settings, as it will look with them: change a mark's size or the basemap and see it before Apply.
   On an interactive map, **Import tiles** (PMTiles, fetched while connected and kept on this device) is under Basemap.
5. **Choose how it is drawn.** *Static plot* exports as an SVG with a scale bar and a north
   arrow. *Interactive map* can be panned and zoomed.
6. **The basemap is OpenStreetMap** unless you choose otherwise. On a static plot its tiles are fetched once and
   drawn into the figure, with their credit, so the SVG and PNG carry them. Choose *None* for a map that fetches no
   tiles.
   With your own CARTO or Esri key in your credentials, an interactive map also offers CARTO's light, Voyager and
   dark styles, or Esri's satellite imagery, streets and outdoor maps, while your credentials are unlocked. See
   *Credentials* for how to get a key. A static plot draws OpenStreetMap in their place.
7. **Title it**, and write the source note. Both appear on the map and in its export.
8. **Run the workflow.** The map appears as a Results tab. **Manage layers…** orders, groups and switches off the
   layers it draws; **Apply** keeps the changes, and Cancel asks before discarding them. On an interactive map a group
   is one entry in the layer list: its box switches every layer in it.

### Reading what you get

- The **key** names every layer drawn.
- The **scale bar** and **north arrow** appear on a static plot. An interactive map has no
  single scale, so it shows neither.
- The **source note** carries whatever you wrote, plus the licence of anything the map used. With none written it says
  **No source**.

### Symbols and colour

Two things about a point are shown at once, in two separate channels, so neither has to be read
off the other.

- **Colour says which layer the point came from.** Each point layer you connect gets its own hue
  from the categorical palette, so two searches of two different sources are told apart on the map
  and listed separately in the layer control, where either can be switched off. To choose a
  layer's colour, open **Configure…**: each point layer has a **Colour** menu beside its mark and
  size, offering the same six colour-blind-safe colours by name (blue, vermillion, bluish green,
  orange, reddish purple, sky blue), or **Default**. Over a black-and-white scan, such as an old
  sheet map, pick a strong colour such as vermillion so the points stand apart from the drawing.
- **Fill says where the point stands.** Filled inside the study area, hollow outside it, grey when
  the record has no usable location — those are not drawn on the map and are listed instead.
- **Each layer also gets a mark**: circle, square, triangle, star, cross or X. A mark is chosen per
  layer in this widget's settings, and the legend draws the same mark the map draws. Colour alone
  is not readable by every reader, and a figure printed in greyscale has no colour at all.
- **Every symbol carries a dark outline**, so it reads over any basemap — a terrain basemap runs
  through the same colours the palette uses, and a hollow mark over one is hard to pick out. It is
  a neutral, not a seventh colour, and a checkbox turns it off for a pale ground or a printed
  figure.
- **Ordered values use an ordered ramp.** Travel-time bands run light to dark through one hue,
  which is a ColorBrewer sequential scheme. A category palette on an ordered variable invites the
  reader to see difference where there is sequence.

The map's receipt records all of this — which channel carries which variable, the palette and the
authority it comes from, and each layer's mark and colour with whether you chose it or the map
derived it — so a figure in a publication can be attributed.

### Marks sized by a number: proportional symbols

In **Configure…**, under a point layer's symbol, **Size by** offers each attribute that holds a number on its records.
Choose one, such as `DEATHS`, and each mark's area is in proportion to its value: four times the value, four times the
area, twice the radius. The largest value takes three times the layer's mark radius. Large marks are drawn first and
are partly transparent, so a small one is never hidden under a large one. The key says what the size shows and over
what range, such as *the area of each mark shows DEATHS, 1 to 15*. A count suits it; a rate or a share belongs on areas,
as shading. John Snow's *Where were the deaths?* draws each address this way.

### Marks coloured by a number

Where places are close together, a large mark hides its neighbours. **Colour by**, under Size by, draws every mark one size and colours
it by its value instead, in five classes from light to dark, the highest drawn on top. The classes hold about equal
numbers of marks, as a shaded map's quantile classes do, and the key gives each class's range and how many marks are in
it, such as *coloured by cases: 1 (4)*. A mark with no value is drawn grey. Choosing Colour by clears Size by, and the
other way round.

### Where it goes in the write-up

**In the write-up, under**, in **Configure…**, chooses the part of the Notes write-up this output's figure and its note go in:
Introduction, Methods, Results or Discussion. **Results** is the default. A map of the study area belongs in the
Introduction; a figure that shows how the analysis was done can go in Methods. References is not offered, because it
holds works and not figures. The run's receipt states the section and whether you chose it, and a validation rule
checks that the note describing the figure is filed in that same section.

**Not in the write-up**, the last choice, keeps the figure in Results and out of Notes and the publication: the run writes no note for it, and its receipt says it was left out. Hagelloch's day-by-day map is left out this way.

## Worked examples that use it

| Example | What the map shows |
| --- | --- |
| **John Snow: where were the deaths?** | the deaths where they fell and the eight pumps, as Snow drew them |
| **John Snow: which pump was nearest?** | one catchment per pump, with deaths overlaid |
| **John Snow: who lived within a walk of the pump?** | travel-time bands, as a plot and as an interactive map |
| **John Snow: how far did it spread?** | the outline of 250 death locations, with the pumps |
| **Sea-level rise at Manila’s health facilities** (its own repository) | the study area, 194 facilities and the eight AR6 tide gauges |
| **Geoprivacy** | the same records before and after being moved |
| **Hagelloch · who infected whom** | a line from each infector's house to the case's |
| **Street networks: three sources, and routes across a border** | three walking isochrones side by side; a route drawn over a faint street network |

### It states its own shape in the write-up

Every run machines a note into **Results** on the Notes tab stating what this map is made of. The layers bottom to top, their feature counts, and any layer that is connected and **not** drawn — which is a fact about the figure a reader is owed. It is read off the same layer list the figure and the key draw from, so it cannot disagree with the picture.

**The caption is yours.** A caption states the subject, the population, the place and the period
in your words, and none of that can be read off a map. What this writes is what the map
declares about itself — the material you write the caption from, sitting beside it in the same
section.

**And it carries no number.** A figure's number depends on where it sits in the write-up and on
the venue you are preparing — set one figure aside and the ones after it move up — so the number
is worked out when the document is rendered. Nothing here says "Figure 1".

Edit it and it forks into a note of your own, like any machined note; the machined one goes on
being rewritten by every run.


### Words from the workflow

A map's title, subtitle or source note may say **{country}**, **{units}**, **{unit}** or **{census}**. Each is
filled from the workflow where the figure is drawn: the study area's country, what its units are called (stated on the
study area, or its boundary's own name for them), and the year of a census read from **Census tables**. A copy of the
workflow over another country reads that country. An area across a border reads every country, for example *South
Sudan and Democratic Republic of the Congo*. A word the workflow does not state is written as such, for example
*[country not stated]*, never guessed. The dialog says what each reads here.

## What it will not do

- **It cannot draw everything at once.** A map with both a raster and polygons connected draws
  the raster. The layers stay connected; only one is drawn. A street network is no longer one of
  these cases: points, a study area and a street network wired to one map are all drawn together,
  on the interactive presentation.
- **The static plot does not draw a street network beside points.** The streets are drawn in a
  frame of their own size, so a map carrying both draws the points in the plot and says where the
  streets are. Set the presentation to interactive to see all of it in one picture.
- **A layer of more than 2,000 marks gives up its marks' names.** On the static figure its marks of one colour are one
  shape, so a mark cannot be focused or picked in the records table. On the interactive map a click still opens a
  mark's details.
- **The interactive map draws at most 100,000 marks as squares, triangles, stars or crosses.** Past that they are drawn
  as circles in their colour, and the map says so; the static plot draws their shapes. Circles are drawn to 250,000.
  The interactive map's large layers are drawn by the graphics card with MapLibre,
  which is fetched while connected. Where it has not been fetched, or on a computer without WebGL, they are drawn as
  circles in their colour, and the map says so.
- **An interactive map's basemap is not included in its export.** Its tiles come from an outside service as you
  look at the map, so it exports as a static plot. A static plot's OpenStreetMap or OpenTopoMap tiles are drawn into
  the figure and its SVG and PNG.
- **A CARTO or Esri basemap needs your own key, unlocked.** Someone opening your project without one sees
  OpenStreetMap. The key is never kept in the project, but it is visible in the address of every tile.
- **A basemap sends the area you are viewing to its service**, and OpenStreetMap is the default. A map drawn without a
  connection needs its tiles imported, and MapLibre fetched, while connected. For maps of sensitive locations, choose *None* first.
- **It cannot tell you whether a map is honest.** Emphasis, framing and colour all change how a
  map reads, and none of them changes a number. See the layers you connected, and say in the
  source note what the map is about.

## Shading by value

A polygon layer carrying a value, such as a rate joined to districts, is shaded in five classes, and the key prints
the value at each class edge. Unless you choose otherwise, the classes are quantiles: each holds about the same number
of places, so the shade shows rank. Each place counts once, however many parts its outline has; a district of 83 islands is one district,
and every one of its parts is drawn in its class.

**Tied values make fewer classes.** Where many places share one value, two class edges can fall on it. They are
merged, so no class is empty: Salmonella's 16 Länder, nine of them with no case in the study, are shaded in four
classes, 0, 1, 2 to 5 and 6 to 11, and the key says the tied values were kept in one class. Those classes do not hold
about equal numbers of places.

**The colours for that many classes.** Five classes are the default. A layer in three to nine classes, from tied
values or classes you set, is drawn in ColorBrewer's colours for that many, as Cynthia Brewer chose them: three
classes are Brewer's three, not three of the five. YlOrRd goes to eight. Past the most a scheme has, the darkest class
is shared, and the key says so. viridis is drawn as before.

**The colours are chosen in Configure… → Polygons → Colours for a value**: yellow to blue (YlGnBu), yellow to red
(YlOrRd), viridis or blues. The lowest class is the lightest, except in viridis, which runs from dark to yellow. The
figure, its key and the interactive map use the colours chosen. Left at the first, a layer that asks for its own
colours keeps them: Contour lines' bands below a level ask for blues.

**The classes are chosen in Configure… → Polygons → Classes for a value**:

- **Quantiles**, about as many places in each, the shade showing rank.
- **Equal steps** from the lowest value to the highest, the shade showing how large a value is.
- **At values I give**, such as *10*, or *5, 10*. Each value starts a class: a place at 10 is in the class *10 or more*.
  The key names each class by the values given, *Under 10* and *10 or more*, and keeps a class with no place in it.
- **Diverging at a value**, such as 0 for a change: blue below it, red above, and a pale neutral class around it. The
  classes are equal steps either side, so a place 3 below and a place 3 above are each the same number of steps from
  the neutral class. These colours, ColorBrewer's RdBu, are read by most people with colour-blindness, and replace the
  colours for a value.

The figure, its key, the interactive map and the preview in Configure… use the classes chosen.

**The key has its own band under the map**, as tall as it needs, so a basemap never runs under the class labels.

**Whole numbers are keyed as whole numbers.** Where every value is a whole number, such as a count of cases, each
class is labelled under its shade with the values it holds, "2 to 5", rather than with the edges between shades.

**The figure in Notes and the downloaded SVG are the map in Results**, with its title above and its sources below: the
key's line saying what the shade is and how it was classed stays under the ramp, and the classes run along one line.

## A study area under polygons

Where a Study area is connected beside polygon layers, such as a space-time scan's clusters, the static figure draws the
area first, under the polygons, and frames the figure to take it in. Without one, the polygons fill the frame.

## The country outline

Where a Study area carries its country outline, **Configure…** has a **Country outline** group. Choose the line
(dashed, solid or dotted), its thickness (thin, medium or thick), its colour, and whether to shade the country. A pale
line can disappear on a light basemap and a dark one on satellite imagery, so pick what reads over the ground you use,
on the static and the interactive map. The change is drawn at once; nothing is run again.

## Boundaries

Where the Map draws a study area or polygons, **Configure…** has a **Boundaries** group. **Line thickness** sets the
study area's outline and the borders between polygons: *Very thin*, *Thin* (as they always were), *Medium* or *Thick*,
on the static and the interactive map. On a world map, choose Very thin so small countries and islands show their
colour; on a busy basemap, a thicker line keeps the area visible.

## The table under the map

Where the polygons carry attributes, Results shows a table under the map: one row per place, and a column for every
attribute, named as the file or the join names it. A place drawn in several parts, a district with its islands, is one
row. Choose a column heading to sort by it, numbers as numbers. Choose a row and its place is outlined in red on the
map, brought into view and its popup opened; choose a place on the map and its row is marked. On Salmonella's Länder:
16 rows, with each Land's name, its codes and its cases.

The table is in Results only, not in Notes or the write-up, and not under maps side by side. A layer with no
attributes, such as catchments, has none.

## Several sheets as ground

A map takes up to four map images as ground, each its own input, as it takes several point layers: two published
sheets of one place, each placed and cut on its own. They are drawn in the order of their inputs, a later one over an
earlier one, and each is its own layer to switch off.

## Maps side by side

**Arrange**, in **Configure…**, puts the polygon layers in panels side by side instead of over each other: in one row,
two by two, or in one column. Each panel draws one layer, by its name, and can be given a title; a layer can be left
out. The panels share **one scale**, so a shade is the same number in every panel, and the figure has one key. On an
interactive map each panel is a small map of its own, and **Move the panels together** keeps them on the same view.

**Rasters too.** Connect up to four rasters and each is a panel of its grid cells. What a panel shows comes from the
raster's unit, as Raster input records it in **Pixel value units** (filled in for WorldPop, GRID3 and GHS-POP):

| The unit | The panel shows | Colours |
| --- | --- | --- |
| A count per cell: *people per pixel*, *buildings per cell* | The count per km² of each cell's own area | Yellow to red |
| Any other unit: *NDVI*, *metres*, *mm of rain* | The cell's value, as it is | Viridis |
| None stated | Read as a count per km², and the key says the unit was not stated | Yellow to red |

Panels showing the same thing in the same unit share one scale and one key; a count and an NDVI raster side by side
have two. A panel is drawn at no more than 1,000 cells a side: each drawn cell is the count in the cells under it over
their area, or the mean of their values. The figure says how large a drawn cell is.

**One raster follows the same rule.** A Map given a single raster shades it the same way, at the raster's own resolution:
a count per km² in yellow to red, any other unit as its value in viridis, keyed under the map with each class's range,
and named in the layer list by its source and what it shows.

**Raster panels**, in **Configure…**, overrides what the unit decides, for one raster or several: **Each cell shows** a count per km² or the cell's
value; **Colours**, yellow to red or viridis; **Classes**, quantiles (about as many cells in each) or equal steps from the
lowest value to the highest.

**Relief**, for a map of one raster, draws its cells as heights: **Hillshade under the colours** darkens each colour by
the shade, and **Hillshade alone, in grey** draws the shade only. The light comes from the north-west, 45° above the
horizon. The cells are read as metres.

Side by side shows where layers differ. It does not say which is right, and the key says so. The population example
shows four sources' shares of each district's people this way.

## When there is no basemap

A static figure drawn with no basemap, because none is chosen or its tiles could not be read, says so: *Basemap not
shown*, at the foot of the map, adds a scale bar, and does not credit a basemap it did not draw. A single dot on an
empty map then still says how large the area is.

Where there are five marks or fewer, each is named from its record, with or without a basemap: the tiles show the
streets, not which building the marks are.

## An inset

Where marks crowd each other at the scale of the whole map, enlarge a part of it beside the whole. In **Configure…**,
**Centre the inset on the study area** centres it on the study area's centroid and holds the whole area. To enlarge
another part, zoom the interactive map in Results and choose **Use this view as the inset**, on the map at its top left;
or, for a map shown as a static figure, zoom the preview in **Configure…** and choose **Use the preview's view as the
inset**. The view is kept as the inset's box, as it was on screen. **Clear the inset** removes it. The inset is drawn
over the map's basemap.

There are two kinds, each with its own shape, so a reader can tell them apart:

| Kind | Shape | What the figure shows | Its name |
| --- | --- | --- | --- |
| **Focus inset** | circle | the whole map, a circle round the part, and the part enlarged in a circle in a corner, the two circles joined by two lines, with its own scale bar | the boundary unit the part's centre falls in, such as *Gyeonggi* |
| **Overview inset** | square | the part as the figure, and the whole map small in a square frame in a corner with the part's extent as a red box, for a reader who needs to know where the place is | the study area's unit, such as *New York*; the country where the boundary joins several units; or the study area's label |

The names come from the study area's boundary record, never typed. Where the units have no names, the focus inset has
none.

In **Configure…**, under **Inset**:

- **Show**: *Focus inset* or *Overview inset*.
- **Where it goes**: where it covers nothing the map shows, or a corner you prefer. An inset never covers the study
  area's boundary, its marks or the north arrow. A chosen corner is used where it is clear; otherwise the inset goes to
  the clear place nearest the part (a focus) or nearest a corner (an overview), and where nothing is clear, into a band
  added below the map. A boundary that encloses the whole map, such as New York State around Lycoming, is the map's
  background: its inside does not count.
- **Its size**: a third (the default) or half of the figure's width. A focus circle is never more than 40% of the
  map's shorter side, so on a wide or short map it may be drawn smaller than chosen; Configure… says so.

Marks keep their size on the page in the focus inset, so marks that overlap on the whole map stand apart: the inset
enlarges the distances, not the marks, and the same mark is the same colour in both. How far apart they stand depends on
the box and the frame's width. An inset is offered for a map over its study area; maps in panels have
none. The basemap is drawn under the large frame only.

## Playing through frames

Where the layer carries frames, from a join given **Frames from**, the interactive map shows a frame control: a
slider, **Play**, **Pause**, a step each way and a pace. Every frame shares one key, with classes computed across all
of them, so a part darker in one frame than another is higher. **What a frame is** sets a caption such as "Birth
cohort"; the frame keeps the name the data gives it. Play works only while every part is in view, and pauses if one
moves out. The static figure draws the last frame.

## Naming the parts

On an interactive map, **Label parts with** chooses which attribute names a polygon part when it is clicked.
The key it was joined on is shown beneath, so a layer keyed by `ID` can still be read by name.

## A story map's journey

While the project writes towards a story map, **Configure…** has a **Story map** part. It lists the lines this
workflow's chapters draw, each a leg of the journey. Choose the column that puts the legs in order and the one that says
how each was travelled; an icon is offered for each way of travelling, guessed from its word until you choose one. The
table names each leg, with its order, how it was travelled, its icon and the way it plays. **Reverse** plays a leg from
its end. A chapter's **Story chapters…** dialog, under **In the story map**, chooses which of these legs it plays.

## Lines between records

A map can draw a line from each point to another point it names. Use it for who infected whom, or who was traced
from whom.

1. Select the map and press **Configure…**.
2. Under **Lines between records**, choose **Line to the record named in**, such as `infector`.
3. Choose **Found by**: the column holding each record's own id, such as `case_ID`.
4. Press **Apply**, then **Run**.

Each line runs from the named record to the one naming it, and an arrowhead shows the direction. The lines are
drawn under the marks. On the interactive map they are a layer of their own, and they can be turned off.

**Each line is coloured by the generation of the record it runs into**: 2 for a case infected by a chain's first
case, 3 for the next, and so on, counted as Chart's transmission tree counts it and in the same colours. The key
lists each generation with how many lines run into it.

Every record is counted under one outcome. The counts are shown above the map and written in the receipt:

- **drawn**;
- **at one place**: both records are at the same point, so the line has no length. They are counted, not drawn;
- **names nothing** in the column;
- **names a record the layer does not hold**;
- **names itself**;
- **names an id that more than one record holds**, so which one is meant cannot be read;
- **has an end with no location**.

A line joins two records of the same layer. It does not join records of two different layers.

## Tiles imported for this map

On an interactive map, **Import tiles** fetches an OpenStreetMap extract once, while connected, for the area
the map draws, and keeps it on this device. Run the workflow first, because the boundary comes from the run.

The workflow keeps the source, boundary, zoom range and build date, not the tiles. On another device the map
says it holds no tiles, and **Import tiles** fetches what is published then. The map has no place names, because labels need fonts from a server.

## The basemap is context

No value on a map depends on the tiles under it. They come from an online service and can change or stop
being served, so another machine may show different ground. A map over an online basemap writes this into
Methods as a limitation, by itself. Natural Earth is bundled and writes no such note.

## History

### 2026-12-25 · A raster in UTM, drawn (0.68.0)

**Added:** a raster in WGS84 UTM is drawn. Its cells are taken onto longitude and latitude by nearest cell, for drawing
only, and every measure still reads the raster's own cells. The receipt says it was drawn from its zone, and no longer
says the raster was drawn without resampling.

### 2026-12-25 · The interactive map across 180° (0.67.1)

**Fixed:** the interactive map of a study area that crosses 180°, such as Fiji's, draws its two sides side by side and
fits to the area, as the static map has since 0.66.0. Both were drawn at the two edges of the world, and **Fit all
layers** showed the whole world. Every layer turns with the area, in the Results map, Configure's preview and story maps,
and the basemap's tiles are fetched either side of 180°. A map of an area that does not cross 180° is drawn as before.

### 2026-12-24 · Manage layers… keeps its changes on Apply (0.67.0)

**Changed:** Manage layers… is the standard step dialog. Each move, group and switch was kept on the step the moment it
was made; now they are a draft until **Apply**, and Cancel, × and Escape ask before discarding, as in every step dialog.

**Fixed:** a layer switched off in Manage layers…, opened from inside Map's Configure…, came back on when that dialog's
Apply was pressed: it wrote every setting from its own draft, taken before. It now keeps the layers as the step holds
them.

### 2026-12-22 · A study area across 180° (0.66.0)

A study area that crosses 180°, such as Fiji's, is drawn in one piece on the static map, in the notes, the gallery and a draft: its two sides side by side on its own extent, where they were drawn at the two edges of the world. Importing tiles for it asks for the tiles either side of 180°, not for a band round the whole planet. The interactive map still draws the two sides at the two edges.

**Fixed:** under such an area, the bundled Natural Earth coastline no longer tears across the figure where it meets the turn, and land east of 180° is counted, so the note no longer says the figure has no ground under land it shows.

### 2026-12-21 · Named by the same form as every other step (0.65.3)

The step is named by the same form as every other step, with its **Apply label** button. It was a plain field with no button, which took the name when you left it. Leaving the field still names the step.
An empty name is refused rather than quietly replaced by “Map”.

### 2026-12-20 · The key names the area it was given (0.65.2)

Inside and outside are said of the area connected to the map, by its name. A map given a 50 km band says a point is outside that band, not outside the study area.

### 2026-12-20 · A key and a north mark that read (0.65.1)

A shaded map drawn smaller than its full width keeps the values in its key clear of the line under them. A map with an inset or a locator marks north once.

### 2026-12-15 · ColorBrewer's colours for the number of classes (0.65.0)

**Changed:** a layer shaded in three to nine classes takes ColorBrewer's colours for that many (YlGnBu, YlOrRd to eight,
Blues), not that many of the five. Five, the default, is unchanged; a map in four classes, such as Salmonella's
Länder, is drawn in Brewer's four.

### 2026-12-15 · A count over a context layer, and one class said as one (0.64.1)

**Fixed:** a count shaded on areas, drawn with a context polygon layer whose areas carry no value, keeps its name,
its colours and its data issue, *A count shaded on areas*. The context layer dropped all three.

**Fixed:** one class reads *1 quantile class*, on the key and a raster's key. The source note's placeholder says what an
empty note gives. Classes saved empty are refused in words.

### 2026-12-15 · Two repairs from the review (0.64.0)

**Fixed:** **At values I give** reads *1,000* as one value. A story map's inset removed as it opens no longer raises an
error, and nothing inside its frame is reached by Tab. Colours and classes chosen in Configure… show in Results and
Notes on Apply, and the default colours come back when chosen again. A diverging key reads low to high and starts as
far below the centre as it ends above it; a value as far below the centre as another is above it is as many classes
from neutral. A key of whole numbers names the numbers each class holds, or **none**. The step's evidence says the
classes drawn and a count shaded on areas.

### 2026-12-14 · Classes for a value (0.64.0)

**Added:** **Classes for a value**, in Configure… → Polygons: quantiles, as before; equal steps; at values you give,
such as 10; or diverging at a value, in blue and red either side of a neutral class. The figure, its key, the
interactive map and the preview say the classes chosen.

**Changed:** with no source note written, the source line says **No source**, then the coordinates and method. It
named the map's inputs.

**Added:** a story map draws the map's focus inset too: a ring round the part, the part enlarged in a round frame,
two lines joining them, its name and a scale.

**Added:** a map shading areas by a count, such as cases, says so on the step: **A count shaded on areas**, with the
column and how many areas. The map is drawn as asked. To shade how common something is, divide the count by the
people or the area first, with **Rate with a denominator**.

### 2026-12-14 · Lines over a raster; an inset's name and scale bar clear of its marks (0.63.3)

**Fixed:** contours, routes and other lines connected beside a raster are drawn over its cells. The key named them and
the map drew none.

**Fixed:** a focus inset's name is above its circle and its scale bar below it, so neither covers a mark. Both were
drawn inside the circle, over the marks it enlarges. The inset is placed where its name, circle and scale bar all
cover nothing, and a long name near the edge stays on the page.

**Fixed:** a layer switched off in **Manage layers** is not drawn on the Results tab's map. It was drawn there while
the key and Notes left it out.

### 2026-12-12 · Every ground sheet in the layer list, each polygon layer measured on its own, one row per kind (0.63.2)

**Fixed:** a second, third or fourth georeferenced sheet connected as ground is listed in Manage layers, as the first
was, so it can be renamed, reordered or switched off and reaches the run's receipt. It was drawn and listed nowhere.

**Fixed:** a small polygon layer drawn beside a large one is said, in the map's note, to be smaller than the marks over
it. Every polygon layer was measured at the size of all of them together, so it never was.

**Faster:** a Map with many polygon layers runs in time that grows with the layers. 192 layers of 20 areas took 5.4 s,
and now take 0.6 s.

**Changed:** the canvas shows at most four rows of inputs, however many layers arrive. Past four layers, layers of one
kind share a row that says how many and names them, *3 Areas: Districts 1, Districts 2, Districts 3*; past four kinds,
the last row counts the rest, *3 more: 1 Points, 2 Lines*. A Map of 24 layers was about 720 px tall. Drop another layer
on a shared row to add it. Each layer is still listed by name in the Inspector and in Manage layers.


**Fixed:** a map in a draft is drawn at the width of the page's column, its words inside the map enlarged to match, so
every one reads at 14 px. It was drawn 850 px wide and shrunk into the column, where its text read at 10.2 px.
### 2026-12-11 · Streets drawn in strokes of 500 (0.63.1)

**Fixed:** an interactive map draws a street network in strokes of at most 500 segments, in a pane that carries the
network's opacity, so crossings are no darker than before. A story map's 174,907 segments had stopped WebKit, Safari's engine,
drawing for 10 to 20 seconds after the story opened; they now draw in 34 ms there.

### 2026-12-11 · A story map's journey in Configure… (0.63.0)

**Added:** a **Story map** part in **Configure…**, while the project writes towards a story map: the column that orders
the legs, the one that says how each was travelled, an icon for each, and a table of the legs by name with **Reverse**.
It was a separate Configure… in the story map itself.

**Fixed (PR #42 review, 2026-12-11):** Centre the inset on the study area finds the centre of an area whose parts a
source wound opposite ways, or whose hole is wound as its outer ring. A raster drawn as hillshade alone is no longer
said, in the step's facts, to be drawn in classes. An interactive Moran map's curve no longer stays under the next
map shown.

**Fixed,** from the pull request's review before release: the way of travelling chosen before the order column is
kept; choosing another order column lets each chapter play every leg again, since the legs it chose were the old
column's. On a map of polygons, an inset picked on the map or centred on the study area is measured against the
polygons drawn, and was refused as nearly the whole map where they reach past the study area; an inset's frames are as
tall as their drawings, and a locator's enlarged part is grounded on the tiles it covers.

### 2026-12-10 · Blues for a polygon layer's value (0.62.0)

**Added:** blues in **Configure… → Polygons → Colours for a value**, for water and depth. Left at the first choice, a
layer that asks for its own colours, such as Contour lines' bands below a level, is shaded in them.

### 2026-12-10 · The inset where it was picked (0.61.0)

An inset picked from a view reaching past the map's edge is now centred where the view was, not moved toward the map.
A focus inset's two circles cover the same ground, and the inset carries the basemap. **Centre the inset on the study
area** is new in **Configure…**.

### 2026-12-10 · Relief (0.60.0)

**Relief**, in **Configure…** for a map of one raster, draws its cells as hillshade, under its colours or alone, with
GDAL's own shading. The static figure now shows the raster's key in full; its lower part had been cut off.

### 2026-12-10 · Moran's I against chance (0.59.0)

Under a map of a layer Spatial autocorrelation tested, a bell curve of Moran's I against chance, with its caption and
key: in Results, and under the map's figure in Notes and every draft.

### 2026-12-09 · Contour lines, labelled with their heights (0.58.0)

Draws the lines from Contour lines in brown: thin, and thicker every fifth level, as a printed map does. Each thicker
line is labelled with its height at its middle, on the figure and the interactive map. The key says the interval.

Every line layer now has its line in the key, whatever else the map draws; before, only a map over a street network
keyed its lines. A key line has an arrowhead only where the lines mark their direction.

### 2026-12-09 · A key of five classes (0.57.1)

On the Brazil example's cluster map, the fifth of five classes in the key was printed over the line under it. The key
is now a row taller for each row of classes past the second, and the rows stand a full line apart from the line under
them, on one map and on maps in panels.

### 2026-12-09 · Colours for a value (0.57.0)

On the Brazil dengue example's map of ground temperature, the polygons could be shaded only in yellow to blue; the
rasters already offered yellow to red and viridis. **Configure… → Polygons → Colours for a value** now offers yellow
to blue, yellow to red and viridis, on the figure, its key and the interactive map. Left alone, yellow to blue.

### 2026-12-08 · One label per mark (0.56.1)

A map names up to five marks after their records. Where a layer also had a label column, chosen in **Configure…**,
each mark was named twice a few pixels apart and read smudged. A layer with a label column is now named by that column
alone.

### 2026-12-08 · The thickness of boundaries (0.56.0)

On a world map of tasks by country, the borders and coastlines covered the colour of small countries. **Configure… →
Boundaries → Line thickness** now sets the study area's outline and the borders between polygons, from very thin to
thick, on every map that draws them, including maps in panels, on the figure and the interactive map. Left alone,
they are as before.

### 2026-12-08 · An area with no value is not green (0.55.3)

On a world map of tasks by country, with the world as the study area, every country with no tasks was drawn light
green: the study area's green fill showed through the grey of an area with no value. Under areas shaded by value or
class, the study area is now an outline with no fill, on the figure and on the interactive map.

### 2026-12-07 · One key for a map in panels (0.55.2)

A map in panels printed two keys in the Notes, a draft and a gallery: the panels' own, under them, and a second one
whose travel-time colours were paler than the panels' and which named observations. The panels draw no observations.
The figure now has the panels' key alone, and it names only what the panels draw.

### 2026-12-06 · Hidden layers stay hidden (0.55.1)

The interactive map opens as **Manage layers** says. A layer hidden there was drawn when it was in a group, and a hidden
line layer was always drawn. A group starts switched on when any of its members is shown; switching it on draws every
member. A layer's name is listed as written.

### 2026-12-06 · A group switches as one (0.55.0)

A group of layers is one entry in the interactive map's layer list, and its box switches every layer in it, as a group
of rasters already did. Line layers take their place, name and group from **Manage layers**.

### 2026-12-06 · Several line layers (0.54.0)

A map takes as many line layers as you connect, such as the routes along the streets and the straight lines for the same pairs,
each keyed and listed on its own in **Manage layers**. A map of line layers needs no study area.

### 2026-12-06 · Basemap choices without an offline promise (0.53.1)

**None** and **Natural Earth 1:110m** no longer say they work offline.

### 2026-12-05 · The country outline, drawn as chosen (0.53.0)

The country outline can be drawn dashed, solid or dotted, thin, medium or thick, in any colour, and shaded.

Configure…'s preview draws a study area and a street network together; it had said the preview could not be drawn.

### 2026-12-04 · Routes from Measure distance (0.52.0)

The lines input takes a **Measure distance** result. With a street network, it draws each point's route to its nearest
candidate along the streets. Without one, it draws a straight line from each point to its nearest candidate. Routes are
drawn thick, and a street network on the same map is drawn faint under them.

A map of a street network with no point layer had dropped every line layer, and keyed and counted points it did not
have. It now draws the lines over the streets, keys the streets and each line layer, and counts junctions and lines.

### 2026-12-04 · Isochrones drawn in their panels (0.51.3)

Isochrones arranged in panels are now drawn one to a panel, each with its travel-time bands and its sites as squares.
The key's colours match the bands. Before, every isochrone was drawn on one map, over the others.

### 2026-12-04 · CARTO's styles drawn from its vector tiles (0.51.2)

On an interactive map, CARTO's light, Voyager and dark styles are now drawn from CARTO's vector tiles rather than its
pictures of tiles. Your key goes with every request, as before. Pins and density panels still use the pictures.

Inputs holds only Map's own lists of what is connected, and **Manage layers…** is there, moved from Settings.

### 2026-12-03 · The basemap under a world figure (0.51.1)

A basemap baked into a figure sits under the map at world extent. Each tile is drawn in bands of a degree of latitude or
less, each placed by its own latitudes.

### 2026-11-27 · Carried points drawn as their own layer, alike in the preview and the result (0.51.0)

Points that arrive inside a polygon layer, such as the deaths a **Summarize points to polygons** step counted, are a layer of the map, named for the step they came from. **Configure…** offers their size, colour and shape like any point layer, and the preview and the result draw them with that one setting, on top of the polygons. Before, the interactive map sized them by a column named DEATHS written into its code, and the static figure drew them at one small size. Snow's maps now choose *size by DEATHS* themselves.

### 2026-11-26 · H3 cells and Summarize's polygons shaded by class (0.50.0)

H3 cells carrying a count are shaded by class and keyed by range, on the figure and on the key beside the interactive
map. Polygons from Summarize points to polygons are shaded by the total or count they now carry. A layer saved before
keeps its old colours until the workflow is run again.

### 2026-11-24 · Lines are a layer, and they show which way they run (0.49.0)

Hand-drawn routes showed on the interactive map and on no figure — not in Results, not in Notes, not in a download.
A map carrying polygons is drawn by a different renderer, and that one had never been given the lines. Both draw
them now, over the areas and under the points, and both take them into the frame, so a route running past the
polygons no longer has its end cut off.

**Lines are a layer in Manage layers.** Until now the port was missing from the list the dialog is built from, so a
line layer could not be renamed, reordered, put in a group or switched off, and no receipt recorded that the map had
drawn one. It sits above the street network and below the points, which is where it is drawn.

**A line you drew shows which way it runs.** The order you clicked its positions *is* its direction — a flow from a
camp to a clinic is not the same as one from the clinic to the camp — so an arrowhead marks it, and the Line layer
step reverses a line drawn the wrong way round. A layer read from a GPX, or taken as the border two study areas
share, is left unmarked: the order of positions in a published track or a computed border is an artefact of how the
file was written, so an arrowhead there would claim a direction nobody chose. Configure… offers the three ways —
**where the lines were drawn by hand**, **always**, **never** — and the last two are you saying so outright.

**Polygons under lines are ground, not categories.** Where lines cross study areas, those areas lose their
colour-each and are drawn in one wash — the rule points have followed since yesterday. The route is the subject; the
areas are what it crosses. A layer read from a file, or one carrying a value, keeps its colours.

### 2026-11-24 · A locator's marks sit where its areas do (0.48.1)

On a map carrying a **polygon layer**, a locator inset drew the areas zoomed to its box while the point marks, the
link lines and the basemap stayed at the whole map's extent. All are now drawn in the locator's frame.

### 2026-11-23 · A pane per layer, and the stride retired (0.45.0)

Each point layer now draws in its own pane at its place in the stack, between Leaflet's marker pane and its tooltips,
and the sites have a pane of their own.

**Not fixed by this.** A point layer past 2,000 marks is drawn by the GPU renderer, which is one canvas in one pane
below the marker pane, so such a layer draws under every smaller layer wherever it is placed, and GPU layers order
among themselves by arrival.

### 2026-11-23 · The layer stack and the marks read one identity (0.45.0)

The layer list now reads the same identity the marks do, so a layer that comes through a step such as Clip points to
area keeps the place and the classes Manage layers gives it.

The default stack was arrival order among point layers, which put one pin under a swarm. The smaller layer is now
drawn on top — the reading `KIND_DEPTH` already applies between kinds — and a position set in Manage layers still wins.
The dialog shows each layer's count.

### 2026-11-23 · Polygons as the ground a point stands on (0.44.0)

A layer built from the study areas connected to a workflow was drawn with a colour for each polygon. Where points are
drawn over them the polygons are the ground the points stand on, and a colour each says they are different things, so
they are now drawn in one wash and keyed by the layer. Each is still named, in the layer list and in its popup.

**Configure… → Polygons → A colour for each polygon** chooses: *Where no points are drawn over them*, *Always*,
*Never*. A layer read from a file keeps its colours whatever else the map draws, and a layer carrying a value keeps its
classes either way, so a table joined to the study area is still a choropleth with its points over it.

### Lines (0.43.0)

_2026-11-22._ A **lines** input takes a Line layer: routes, tracks and borders, drawn over the study area and under the
points, on the static figure and the interactive map, where each is a layer of its own and each line is named on hover.
A map of lines alone is drawn in their own frame. Not yet drawn on a map that leads with polygons, a raster or a street
network, and not yet in the key ([experiment 229](../experiments/229-a-line-layer.md)).

### Points placed against the study areas behind a polygon layer (0.42.1)

_2026-11-22._ Where nothing is on Map's area input, Map follows its polygon layers back to the study areas they were
read from and places the points against those areas together: inside where inside either, outside where outside both.
The map's notes name the area as derived from them. Only Polygon layers that read their parts from study areas are
followed.

### Rasters on one map, and Manage layers for rasters (0.42.0)

_2026-11-22._ Four countries' WorldPop rasters on one Map were drawn as four panels, though **Arrange** said *One map*:
for rasters, nothing arranged meant panels two by two. Now *One map* draws every raster over one frame, static and
interactive, each with its study area's outline, on one key per unit. Where two overlap, the later input is drawn on
top, and the map says how many drawn cells of which raster it covers. Panels are drawn when Arrange chooses them. The
population example chooses panels in one row, so it is unchanged.

Found with it, and fixed in the same release:

| Found | Now |
| --- | --- |
| Configure…'s preview drew the first study area's outline and no cells | it draws the rasters as Results does |
| A point layer wired to a Map with rasters was not drawn, a single pin included | the points are drawn over the cells, named where a layer has 12 or fewer, on one map and in every panel |
| Manage layers' order, names, groups and switches reached no raster | a map of rasters is drawn as Manage layers lists it, bottom to top; a group is one entry in the interactive map's layer list, switching its members together; the Map's own study area is a layer of its own |
| A panel map closed between two frames was fitted after it was gone, a page error | a closed map is left alone |

### Study areas left out, and a refused key says why (0.41.0)

_2026-11-22._ A map of four countries' study areas, made into one Polygon layer, had no way to show some and not
others. Where a map's polygon layers are made of two or more study areas, Configure… now lists them with a checkbox
each. Unchecked, a study area is left out of the map in Results, the preview and the write-up, and the map's notes
name it; the layer still holds it. One stays checked: the last cannot be left out.

When a tile on a key fails, the map now asks the provider once for the same tile and says its status and its own words,
and that a key locked to the published address is refused on any other; never the key. The pin editor's basemap says
the same.

### The key's ranges, laid out so none touches (0.40.0)

_2026-11-21._ A class is now as wide as its longest range. Where the ranges do not fit across the 790 px the map is
drawn in, each is said on two lines, "31,641" over "to 111,254", and the key's band is one line taller, so nothing lies
on the map. The ramp never runs wider than the map, and the text stays 14 px.

### 2026-11-20 · A mean centre as a point (0.39.0)

A Mean center connects to a point layer and is drawn as one point, named by its step. The geoprivacy example's map of
the original and moved points shows both mean centres and the pumps beside them, where Comparison map, now retired,
drew them.

### 2026-11-20 · A study area named by its digest; words from the workflow (0.38.0)

The receipt names a study area's shape by the SHA-256 of its GeoJSON instead of writing out its coordinates. The title,
subtitle and source note take {country}, {units}, {unit} and {census} from the workflow; a copy of a workflow leaves
the subtitle empty.

### 2026-11-19 · Maps of many points (0.37.0)

A map took at most 2,000 point records across its layers. It was lifted.

- **The static figure counted each layer again for every mark** to decide whether to name its marks. It counts once.
- **A layer of more than 2,000 marks is one shape per style** on the static figure, labelled with how many marks it
  holds, instead of one focusable element per mark.
- **The interactive map draws such a layer on the graphics card** (MapLibre GL), one image per shape, colour and size.
  A click opens the mark's details, the layer list hides it, a timeline filters it.
- **The limits are measured**: 250,000 records (the table limit, which the static figure and the table reached), and
  100,000 marks drawn as shapes other than circles on the interactive map. Both are in `widgets/caps.json`.

Circles, the default mark, are now a circle layer over a halo layer; only the other shapes are icons.

Its Inspector and Configure dialog also moved out of `app.ts`, into `src/map-ui.ts`, with nothing a practitioner sees
changed.

### 2026-11-19 · A country's outline is drawn (0.36.3)

DR Congo at the first level drew a blank map with nothing said. The figure's frame is now measured one vertex at a
time, and a map that cannot be drawn says why where it would be.

### 2026-11-19 · The interactive map's key is the figure's (0.36.2)

On the interactive map, Hagelloch's clusters were keyed as a solid blue square and an orange one, over a red ring, blue
rings and orange discs: the static figure's key had learnt rings on 2026-11-15 and the interactive map's had not. Both
now read one rule.

### 2026-11-19 · The source line ends at its source (0.36.1)

A map's default source line ended "See N3 & evidence for method." where the step stated no method of its own, and the
pointer, an instruction for someone in the application, was printed in every figure and draft. It now names the inputs
and the CRS and stops; a method the step states is still printed.

### An inset in a map (0.31.0)

_2026-11-14._ On the interactive map, pan and zoom to the part to enlarge and press **Use this view as the inset**. The
view on screen becomes the inset's box, stored in longitude and latitude, and **Clear the inset** removes it. The static
figure draws the main map with the box on it, the inset in a corner with its own scale bar, and two lines from the box
to the inset's frame. In Configure…, **Arrange** offers both: *Inset*, the part enlarged in a corner of the whole;
*Locator*, the whole small in a corner of the part. The inset is also picked on Configure…'s preview. MERS's hospitals
and Oswego's Lycoming use it.

_2026-11-15._ The small frame's marks and lines are drawn larger by as much as the frame is shrunk, so marks keep their
size on the page. **A locator's box is now drawn at least 18 px on the page** (Map 0.31.3), centred where it is.

### Maps side by side, arranged in Configure (0.29.0)

_2026-11-13._ Collect polygon layers retired into Map. A Map takes each polygon layer on its own input, `polygons` to
`polygons_6`, so four sources' districts reach one Map as four layers, each by its join's name.

**Arrange**, in Map's Configure…: one map, or panels in one row, two by two, or one column; each layer the last run drew
can be put in a panel or left out, and given a title. Stored as `arrangement` on the Map (0.29.0).

- **Static:** one figure, the panels in their grid on one frame, each titled, one key beneath (`polygonPanelsSvg`).
- **Interactive:** one small map per panel, **Move the panels together** on by default (adapted from JLT's viewer,
  `jltobias/JupyterLite-Population-Data-Comparison`, *Synchronize map navigation*).

Map takes up to four rasters, `raster` to `raster_4`, each a panel of people per km² in each cell, drawn at no more than
1,000 screen cells on a side, on one scale. Only cells whose centre is inside or on the study area are drawn or
classed, Sample a raster's rule, and each panel draws the study area's outline.

---

*How this widget is built, what it assumes, and what has been measured about it:
[docs/widget-specs/map_output.md](../widget-specs/map_output.md).*
