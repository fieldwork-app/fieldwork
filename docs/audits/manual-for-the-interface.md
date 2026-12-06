# The manual is for using the interface: what left the widget pages

_Created 2026-12-05 · Updated 2026-12-05_

The practitioner, 2026-12-05: *"In general we should avoid commentaries that relate to our findings, those types of
content are best written in audit, research, experiment notes not a manual. A manual is user facing has to be
concerned only with enabling the user to use the interface effectively, not create cognitive overload from
non-relevant content."* And on offline: *"we have to be careful not to promise 'offline' features as we now know
fieldwork needs a certain flow for things to work in offline mode. Plan for and pre-cache, download assets when
connectivity is available, then go offline. Reserve collaborative activities or those that require API services for
when connectivity is available."*

Every passage below left a page in `docs/widgets/` on 2026-12-05. Each is kept word for word, under the widget it came
from and the section it sat in, so it can later be moved to the experiment or audit it belongs to.

## append_rows

From *History, 2026-11-24 · The years you are stacking are said (0.6.0)*:

This is said, not refused — unlike a unit difference, which is. Counts of people under counts of houses is wrong;
2022 under 2025 is ordinary field epidemiology, and what you need is to be able to see it.

From *History, 2026-11-24 · The years you are stacking are said (0.6.0)*:

Three tables of 1984, 2022 and 2025 are forty-one years apart at their
extremes, and calling that "three years apart" would be true of a pair and false of the stack.

From *History, 2026-11-24 · The years you are stacking are said (0.6.0)*:

— otherwise the line would appear every time and
mean only that nobody had told Fieldwork anything.

From *History, 2026-11-19 · The example's own names (0.3.1)*:

Found in use on Hagelloch's *Each case's infector* step.

## apply_ruleset

From *How to use it* (A date and time):

: Oswego's hours from the meal to onset, a median of 4.

From *What this does not establish*:

That a rule is right for its question. Rules do exactly what they say, including what was meant and not written.

## appraise_works

From *History, 2026-12-02 · Reading the full text, and keeping passages from it (0.2.0)*:

Tried on Koyie and others
2024, read in 2 to 10 seconds: three passages from three sections, kept, and found again after reopening.

From *History, 2026-12-01 · Not retrieved, apart from excluded (0.1.0)*:

Found in a review of the release.

## buffer_point

From *History, 2026-11-24 · The preview shows the ground and the point (0.6.0)*:

A radius is a claim about reach *from* something, and a picture of the reach without the thing it
reaches from cannot be checked against the ground or against the pin on the map.

From *History, 2026-11-24 · The preview shows the ground and the point (0.6.0)*:

One area was captioned "kept apart" under a step set
to **combine into one study area**, because nothing is dissolved when there is nothing to dissolve and the caption
read that absence as the layer setting.

## case_series

From *How to use it*:

Hagelloch's 188 prodrome dates: Monday 23, Tuesday 21, Wednesday 25,
Thursday 34, Friday 30, Saturday 27, Sunday 28.

From *History, 2026-11-22 · A blank count is not zero, and what is left out is counted (0.8.0)*:

Found by the stress tests of the table operations.

From *What this does not establish*:

That the kind of date chosen is the one the counts were made by: that is the source's to say. And that a weekly
count is complete: late notifications reach the last weeks after the data were taken.

## chart_output

From *Who infected whom: a transmission tree*:

Hagelloch, 1861: 188 cases in 4 chains, 184 links; the largest chain starts with case 184 and holds 173 cases over 6
generations.

From *Every row a mark: dots, ranges, a heat map, two numbers*:

92 municipalities by 45 periods by two satellites is 8,188 rows.

From *Variables moving together through time: one panel each*:

measured in Chromium, 100,000 points took about 10 seconds to draw and 250,000 about 30 (experiment 175).

From *Variables moving together through time: one panel each*:

Experiment 174.

From *An estimate with its interval: a lag-response or forest plot*:

Validation Lab check 36 rebuilds the stack and the
points with pandas and agrees with every number. Experiment 181.

From *History, 2026-12-01 · Every row a mark (0.27.0)*:

Made for Rio de Janeiro's ground temperatures, 8,188
rows (experiment 235).

From *History, 2026-11-19 · The source line ends at its source (0.23.1)*:

Found by the target outputs audit
([audit](../audits/target-outputs-audit.md)).

## clip_points_to_area

From *What it does*:

This matters beyond tidiness. A buffer wide enough to be interesting often cannot be a study area at all — a 10-mile
buffer around 656 km of border spans more than three degrees, and a study area windows every raster a workflow
reads. Kept as a polygon layer it has no such limit, and this is what lets you clip by it.

From *Why you need it*:

a
facility search inside it returned 961 places of which 526 stood in the neighbouring countries.

This widget is where that is decided, visibly, on the canvas. Before it existed the decision was
made privately inside whichever widget happened to need it, which meant it could not be seen,
changed, or recorded.

From *Seeing what it set aside*:

526 facilities in a tight cluster over one border is a different fact from 526 scattered in
every direction, and no number distinguishes those.

From *Worked examples that use it*:

It was built on 2026-10-20, from a defect found in a real study area.

From *History, 2026-11-28 · A polygon layer alone runs (0.4.1)*:

Found against a 10-mile buffer across the South Sudan–DR Congo border and confirmed with synthetic
inputs.

From *History, 2026-11-28 · A polygon layer alone runs (0.4.1)*:

A test
runs a polygon layer with no study area; it failed before the change.

From *History, 2026-11-24 · The mask may be a polygon layer (0.4.0)*:

Until now every clip in Fieldwork masked by a **study area** — this one, Clip polygons and Clip raster alike — and
nothing could clip by a polygon layer. That left a dead end: a buffer spanning degrees cannot be a study area,
because a study area windows every raster a workflow reads, so it can only be a polygon layer, and no step would
take one as a mask.

## clip_raster

From *How it was checked*:

#### How it was checked

Compared with rasterio 1.5.2 and GDAL 3.12.2 over a synthetic grid and a concave cutline. *Centre inside* agrees
exactly. *All touched* differs by 2 of 146 cells, both kept by GDAL only, where a boundary corner lies exactly on a
cell border. The margin has no GDAL equivalent and is checked only against a model of it, so it is not validated.

## deduplicate_records

From *Where the method comes from*:

The contracts are those of an earlier record-linkage command — blocking before comparison, binary contributions
rather than a blended score, three classes rather than merge-or-not, and a missing value that never
agrees with another missing value. This widget adds the spatial comparison and the merge the
thresholds licence.

From *History, 2026-11-22 · Blank on both sides is not agreement (0.4.0)*:

Found by the stress tests of the table operations.

## derive_value

From *What it does*:

and until this widget existed the only way to get it was to compute it somewhere else
and import the answer.

From *What this does not establish*:

#### What this does not establish

The widget does not know what its numbers count. Subtracting deaths from houses is sound only
because both count houses; subtracting a rate from a count is equally permitted here and is
nonsense. Nothing checks that the two values are commensurable, because nothing in the table says
so — the unit belongs to the table as a whole, not to each measure.

A derived value is also not a measurement. `houses without a death` was never observed; it is an
inference from two things that were, and it inherits every error in both.

## detect_unusual_counts

From *How it was checked*:

Against R's `surveillance` package (1.25.0) on a series with five days of excess: EARS C1 and C2 thresholds within 7e-8
and the same signals; CUSUM's sums, bounds and signals the same. EARS C3 follows the published definition, which
counts the current period; R's bound does not, so this step can signal a day earlier. EWMA is checked against its
formula. Sources: Hutwagner and colleagues, J Urban Health 2003 (EARS, open at PubMed Central); Page, Biometrika 1954
(CUSUM); Roberts, Technometrics 1959 (EWMA).

Farrington flexible and historical limits are ported from `surveillance`'s own code and checked against it on seven
years of simulated weekly counts with an outbreak: upper limits, expected counts and dispersion within 1e-7, and the
same signals, with its defaults and with Noufaily's settings; the historical limits exactly. One behaviour of
`surveillance` is kept so the two agree: after weighing down unusual weeks, its trend test and the prediction's spread
use a dispersion computed from those weights rather than the model's, which keeps a trend more readily. Sources:
Noufaily and colleagues, Statistics in Medicine 2013, and Farrington and colleagues, JRSS A 1996 (Farrington flexible);
Stroup and colleagues, Statistics in Medicine 1989 (historical limits).

From *History, 2026-12-02 · The same season in earlier years (0.4.0)*:

Farrington flexible, with its defaults or Noufaily's settings, and the CDC's historical limits, each checked against R's
`surveillance`. Every method, EARS, CUSUM and EWMA included, is now computed by the Rust kernel, the same checks against
R passing; EARS's thresholds move by under 1e-7, its normal quantile now computed as R's is.

## donut_geomask

From *How it was checked*:

#### How it was checked

No lab notebook checks it yet. The browser test asserts that every point moved within the stated ring. A unit test
checks that the least, median and most it states agree with each point's own distance and lie inside the ring.

From *History, 2026-11-30 · Says how far its points moved (0.6.0)*:

on Snow's deaths the median is within
a metre of the 88.3 m that step gave.

## find_health_facilities

From *What this does not establish*:

That a source records every facility that exists: an absence is not evidence of absence. That 0.88 suits every
country's names: it was checked by hand on Sierra Leone's. That OpenStreetMap's spellings can be trusted anywhere: on
Sierra Leone's names, 4 of 7 that could be checked against GRID3 were the wrong facility.

From *History, 2026-12-04 · Overture's files from its catalogue (0.5.2)*:

Over Bunia: 2.85 MB in 7 requests and under 3 seconds, from 44 MB in 52 requests and 8 to 12
seconds, and the same places.

From *History, 2026-11-24 · The Inspector on the standard (0.5.0)*:

The two used to share a row, swapping which of them looked like the thing to press. They are not the same kind of
act: Configure… opens a dialog, and Retrieve reaches out to the source and changes what the step holds.

## find_literature_for_terms

From *What it does*:

That does not make it evidence for your question: on one search,
"mining" found papers on data mining and on the mining industry.

From *How to use it*:

A large search takes minutes: one of 25,000 works took about five.

From *History, 2026-11-30 · Every page (0.4.0)*:

A search of three terms, open access,
2020 to 2025, kept 25,634 works where it had kept 186.

From *History, 2026-11-30 · New sources (0.3.0)*:

Semantic Scholar is no longer searched: it answered 4 of 12 requests made with a key.

From *History, 2026-11-29 · The works found, readable in Configure (0.2.0)* (an offline promise, restated on the page):

they are stored for offline use like the rest of Fieldwork.

## find_satellite_products

From *Why the licence is read, not taken from the catalog*:

Planetary Computer gives Sentinel-5P's licence as *proprietary* and links an address that no longer exists. The
licence itself, read at its new address, grants free, full and open access with attribution. So a card states the
licence as read, where and when, and says when nobody has read it.

## group_table

From *How it was checked*:

#### How it was checked

Validation Lab check **29**, `29-group-table-vs-pandas.ipynb`, against a pandas groupby. All six
totals of the Snow contingency table agree exactly — they are integer counts, so the tolerance is
zero rather than small.

The empty cell is the case worth checking, and **pandas has no option for the rule this widget
states**. `min_count=1` reads like it and is the first thing anyone writes: it bounds how many
values must be *present*, not whether any are *absent*, so on eleven numbers and one empty cell it
returns the eleven. On this data that is 147,945 people instead of nothing known — short by the one
sub-district nobody recorded. The comparison that does hold is a per-group `sum(skipna=False)`.

Validation Lab check **39**, `39-group-shares-vs-pandas.ipynb`, recomputes the shares with pandas on
the same table: each company's share of the people and of the deaths, a count's share of all, and one
emptied cell. Every number agrees exactly, in CPython and in the browser kernel.

What no check can verify is the protection that matters most here: summing is the only operation
offered, because this step cannot tell a count from a rate.

From *History, 2026-11-22 · What the keys hide, said (0.7.0)*:

Found by the stress tests of the table operations.

From *What this does not establish*:

That a share is the measure you need. A share of rows is not a rate: it has no denominator of
people unless each row is one person.

## isochrone

From *Checking it yourself*:

The lab's [snapping notebook](https://digital-twin-ph.github.io/validation-lab/lab/index.html?path=19-snap-vs-pyproj.ipynb)
measures the displacement on the example data, and the corridor check rebuilds the region from
the stated rule with Shapely.

From *History, 2026-12-04 · A site on a detached part of the network is named (0.9.0)*:

Goma's general hospital, on foot over Overture and over
Microsoft's road detections, started from a stub of two junctions.

## join_table_to_area

From *What you connect*:

A
study area is one extent of about 26,000 vertices, and Nigeria's 774 LGAs are about 218,000.

From *What you connect*:

5 of Nigeria's LGA names belong to two places each.

From *Choosing how names are matched*:

On Snow's South London files it is the difference between **23 of 32**
rows matching and **32 of 32**: the nine that fail differ only by a comma.

From *How it was checked*:

#### How it was checked

Validation Lab check **31**, `31-area-join-vs-pandas.ipynb`, against a pandas left merge. Every
part takes the value a merge gives it, nulls included, and the counts agree — 33 of 33 parts and
32 of 32 rows after folding, with Streatham's two parts carrying one value between them.

**What the folding bought, measured.** On the raw strings only 23 of 32 rows match. The nine that
need folding are all a comma: the table writes `St. George, Camberwell` where the boundary file
writes `St. George  Camberwell`. A join on raw keys would have drawn a choropleth missing 28% of
its sub-districts. The check also confirms the folding touched nothing *but* punctuation — it is
not reimplemented there, because a second copy by the same author is not a second opinion, so what
is checked is the property it must satisfy.

**And the data cannot supply a negative control**, which is worth knowing when you rely on this.
Snow's table and these boundaries contain no pair differing by more than punctuation, so nothing
in the example tests a name that *ought* not to match — 32 of 32 is also what a rule that matched
too readily would score. The check constructs one: a part renamed to `Camberwell Green`, which
this join reports unmatched. Jaro-Winkler to `Camberwell` is 0.925, so a similarity-based linkage
at the usual 0.90 threshold would have accepted it. That figure is what having no threshold here
is worth.

From *History, 2026-12-01 · Columns from the last run (0.9.0)*:

Found replaying the Rio de Janeiro example's manual.

## line_input

From *What it does*:

on Rwanda's border with DR Congo, from two sources, that found the whole border, and more found
  no stretch that is not border.

From *How it was checked*:

- `tests/line-layer.test.mjs` (Node): a GeoJSON file read with its points and areas counted; lengths on the sphere; the
  border of two drawn areas 50 m apart found within 100 m and not within 10 m.
- `tests/line-layer.browser.mjs`, Chromium and WebKit: a GPX file's tracks and routes read in Configure…, its waypoint
  counted; the border of two study areas drawn After and run; lines drawn on Map, static and interactive.
- Measured on Rwanda's Western Province and DR Congo's Kivus: [experiment 229](../experiments/229-a-line-layer.md).

From *History, 2026-11-24 · Reopening shows your lines, not the whole world (0.5.0)*:

It was fitting your lines into a panel
that had no size yet, then being told its real size afterwards and keeping the zoom it had already chosen.

From *History, 2026-11-24 · The map pans until you start a line (0.4.0)*:

Before this, every click laid down a position — and a press-and-release that barely moves *is* a click as far as the
map is concerned, so there was no way to look around without leaving a point behind.

From *History, 2026-11-24 · The map pans until you start a line (0.4.0)*:

A route can be longer than one
screen, so that had to keep working.

From *History, 2026-11-24 · Routes and flows drawn on a map (0.2.0)*:

Nothing else had to be invented for this: a line is an ordered sequence
already.

## map_image_input

From *Reading what you get*:

Snow's plate over south London, UCLA's full scan, is about 1.2 metres per pixel: zoom in and its
print can be read. It is still ink, not a survey of the streets.

From *What it will not do*:

This is the one thing the
  widget refuses by construction rather than by warning.

From *How it was checked*:

#### How it was checked

Unit tests over the world-file reader, the bounds it derives from it, the ground resolution, and
each refusal — a rotated world file, a flipped image, crossed corners and corners outside the
world. A browser test places a plate under a figure and confirms it is drawn beneath the workflow's
own layers rather than over them.

What no test establishes is whether the georeference is **correct**. See
[experiment 143](../experiments/143-a-georeferenced-plate-as-ground.md), which records that
measuring the residual at the plate's four control points against modern boundaries is what would
close it, and that it has not been done.

From *An image a worked example has already placed*:

at 12,828 × 10,097 pixels.

From *A scanned sheet as a GeoTIFF*:

A sheet of 6,600
  pixels is not decoded whole.

From *A scanned sheet as a GeoTIFF*:

USGS's *Oswego East, NY, 1943*: its tags place it 652 m east-west off its printed corners. One pair at its north-east
corner moves it 652 m east and 11 m south, the same as measured from its pixels. *West of Texas, NY, 1943*, the sheet
north of it, is placed correctly by its tags.

From *History, 2026-11-28 · A placed image from an example's repository*:

UCLA's scan
of 46 MB, too large to carry inside the project file.

## map_output

From *How to use it*:

On an interactive map, **Import tiles** (PMTiles, for a basemap that works offline) is under Basemap.

From *How to use it*:

Choose *None* to keep the map working
   with no connection at all.

From *Marks coloured by a number*:

Where places are close together, a large mark hides its neighbours: MERS's hospitals sized by their cases put Samsung
Medical Center's circle over the hospitals near it.

From *What it will not do*:

The interactive map's large layers are drawn by the graphics card with MapLibre,
  which is fetched only when online. Offline, or on a computer without WebGL, they are drawn as circles in their
  colour, and the map says so.

From *What it will not do*:

Everything else
  about this map works offline.

From *Shading by value*:

**The key has its own band under the map**, as tall as it needs, so a basemap never runs under the class labels: on
Salmonella's Länder over OpenStreetMap they had lain on Switzerland's tiles and place names.

From *An inset*:

How far apart they stand depends on
the box and the frame's width: MERS's four hospitals at Pyeongtaek, in a box about 18 km across shown half the figure
wide, stand at least two marks' widths apart.

From *Naming the parts*:

Nigeria's LGAs
are joined on `ID`, because 769 names cover 774 places, and labelled with `shapeName`.

From *Lines between records*:

In Hagelloch, 90 of the 184
  links join two children of one house.

From *Tiles imported for this map*:

Nigeria to zoom 10 was 1,344 tiles
and 49.2 MB.

From *What it will not do, History entry 2026-11-24 · A locator's marks sit where its areas do (0.48.1), moved to History*:

The two frames describe different maps, so an area
drawn around a pin appeared about **six times too wide and off to one side** of the pin it belongs to.

Reported from a 50 km buffer around the Kibali mine, and seen by two readers before it was found. The buffer was
not at fault: its circle is centred on the pin to within a millionth of a degree. The boundary renderer had always
picked the frame this way; the polygon renderer never did, which is why it showed only on a map carrying a polygon
layer *and* a point layer.

From *History, 2026-12-04 · CARTO's styles drawn from its vector tiles (0.51.2)*:

Moving the map once and zooming in twice over Rio de Janeiro asked CARTO 32 times rather than 84.

From *History, 2026-12-03 · The basemap under a world figure (0.51.1)*:

Each tile is drawn in bands of a degree of latitude or
less, each placed by its own latitudes; a tile placed by its corners alone had put land up to 70 pixels off the
countries drawn over it.

From *History, 2026-11-27 · Carried points drawn as their own layer, alike in the preview and the result (0.51.0)*:

Before, the interactive map sized them by a column named DEATHS written into its code, and the static figure drew them at one small size, under-read against the shading: the two disagreed on Snow's Voronoi map.

From *History, 2026-11-23 · A pane per layer, and the stride retired (0.45.0); the whole entry as it stood, of which the History keeps the pane sentence and Not fixed by this*:

#### 2026-11-23 · A pane per layer, and the stride retired (0.45.0)

The practitioner, reading the z-indices the fix above exposed — 10,076 and 10,000,092: *"Why do we have 10,000 layers
when the points really are a layer group?"*

They are a group, and the groups were already built. Leaflet orders markers within a pane by latitude — each marker's
own z comes from its projected y in pixels — so ordering layers by `zIndexOffset` meant reserving a band wider than any
layer's pixel spread: a stride of 10,000 per layer, and 100,000,000 to hold the sites above all of it. A FeatureGroup
reserves no depth of its own, so the groups carried visibility while a number carried order, and the two knew nothing
about each other. That is how a layer the list could not name took the 1000 fallback, times the stride, and sat over
everything.

Each point layer now draws in its own pane at its place in the stack, between Leaflet's marker pane and its tooltips,
and the sites have a pane of their own. Both numbers are gone. A layer with no position cannot outrank anything,
because it has to be in a pane to be drawn and the pane is its position. Leaflet's latitude ordering is left to do what
it is for, within one layer, which is what the stride was reserving room for. The static figure and the GPU renderer
needed no change: both already order by drawing in order.

A pane was tried for the sites on 2026-10-21 and reverted because it broke the vector basemap's attribution. Retested:
what broke was a pane the basemap bridge drew into, not panes as such. A pane nothing else draws into keeps the
attribution, checked by `tests/catchments.browser.mjs`.

**Not fixed by this.** A point layer past 2,000 marks is drawn by the GPU renderer, which is one canvas in one pane
below the marker pane, so such a layer draws under every smaller layer wherever it is placed, and GPU layers order
among themselves by arrival. One canvas cannot interleave with a pane per layer; that needs its own measurement.

From *History, 2026-11-23 · The layer stack and the marks read one identity (0.45.0); the whole entry as it stood, of which the History keeps a reworded first paragraph and the default stack*:

#### 2026-11-23 · The layer stack and the marks read one identity (0.45.0)

One mine pin and 1,171 bat records clipped to the DRC's provinces: *"This workflow keeps bat sites inside DRC ADM1
polygons but loses the mines push pin... I tried layers, putting mines as top layer on map but did not work."* The pin
was drawn — hiding the bats left exactly one mark — and buried at z 10,076 under bats at 10,000,092.

Two notions of a layer's identity were in use. The marks are keyed by the identity the data carries, which a
`clip_points_to_area` passes through from the input behind it; the layer list keyed each layer by the edge it arrived
on, which names the clip. They agree until a step sits in between. `layerRanks` lifts a layer the list cannot name
above every layer it can, so the bats went to the top and no reordering could reach them. The list now reads the same
identity the marks do, through the port, which is the one name both sides agree on. A classed layer's classes were
found by the same lookup and were lost the same way.

And the default stack was arrival order among point layers, which put one pin under a swarm. The smaller layer is now
drawn on top — the reading `KIND_DEPTH` already applies between kinds — and a position set in Manage layers still wins.
The dialog shows each layer's count.

From *History, 2026-11-23 · Polygons as the ground a point stands on (0.44.0)*:

How the panels and the inset came to be: what was asked, designed, built, checked and found, dated. Each was
once an experiment record (212 and 213).

From *History, Points placed against the study areas behind a polygon layer (0.42.1)*:

Two study areas, South Sudan and DR Congo, wired into Polygon layer and from it to Map, with a point layer
beside them: the run stopped, asking for a study area on Map itself. The areas were there, one step back.

From *History, Points placed against the study areas behind a polygon layer (0.42.1)*:

Checked in `tests/study-areas-as-layer.browser.mjs` (two areas, three pins: one in each, one away), Chromium and WebKit.

**Not established:** how a point exactly on the border two areas share is described; it is on the outline of each.

From *History, Rasters on one map, and Manage layers for rasters (0.42.0)*:

Checked in `tests/raster-one-map.browser.mjs` (two rasters half overlapping, a pin, a group, a hidden study area; five
runs) and `tests/raster-panels.test.mjs` (the overlap count), Chromium.

**Not established:** how a reader takes a later raster drawn over an earlier one where two countries' rasters overlap at
a border; the map says how much, not which value is right.

From *History, Study areas left out, and a refused key says why (0.41.0)*:

A CARTO style on the practitioner's own key drew nothing on a local server, and the map said CARTO "did
not answer for this key". CARTO had answered: 403, because the key was locked to Fieldwork's published address.

From *History, The key's ranges, laid out so none touches (0.40.0)*:

Nigeria's 774 LGAs in five quantile classes printed their ranges over one another: each class had 90 px,
and "31,641 to 111,254" is half as wide again.

From *History, Maps side by side, arranged in Configure; the whole entry as it stood (experiment record 212), of which the History keeps a short entry*:

#### Maps side by side, arranged in Configure

_2026-11-13 to 2026-11-15. Kept here, as the widget's own history, since 2026-11-15; it was an experiment record before._

**Where it stands:** tried — built 2026-11-13; the population example's shares in four panels; Chromium. The practitioner
observation has not been made.

##### The question

The practitioner, 2026-11-13, of the population example ([209](../experiments/209-three-population-rasters-and-the-census.md)): *"For
the population rasters so we have a map comparison of population densities? Like side by side maps?"* Then, showing
JLT's population comparison viewer: *"Interactive it would look like this. Static it would be a 2x2 map panel. We should
have the capability to arrange the maps in the Configure dialog."*

So: **can one Map step draw several layers as panels side by side, on one shared scale, arranged in its Configure
dialog?**

##### What exists

| | Draws | Side by side |
| --- | --- | --- |
| Map | one picture: its layers stacked over each other | no |
| Comparison map | two point layers, original and moved, with their mean centres | yes, for that comparison only |
| Chart | panels, one per value of a column, on one scale (174) | yes, for charts |

Nothing draws two polygon layers or two rasters beside each other.

##### The design it adapts

JLT's viewer (`jltobias/JupyterLite-Population-Data-Comparison`, `viewer/index.html`; to be read at a pinned commit
and credited where adapted): four panels in two rows, one per source; **one set of classes shared by all four**
(modified quantiles, people per km²), so a shade means the same number in every panel; each panel titled with its
source and release, its own key and provenance; and **Synchronize map navigation**, so panning one pans all.

##### The design

An extension of Map, not a new widget: Map already takes several layers.

1. **Panels.** In Configure…, **Arrange** chooses *one map* (as now) or *panels*, and for panels which layer goes in
   which panel, its title, and the grid: one row, two by two, or a column. Each panel draws one layer and the context
   layers (the study area, a basemap).
2. **One scale.** The panels' values are classed together, one set of breaks over all of them, and the figure has one
   key. A panel's own classes would make a dark district in one panel and the same shade in another mean different
   numbers.
3. **Interactive:** one small map per panel, navigation synchronised (on by default, a box to turn it off), clicking a
   part showing its number in every panel.
4. **Static:** one figure, the panels in their grid, each titled, one key and one source line beneath; downloaded as
   one SVG or PNG.
5. **The first case** is 209's: each district's people per km² from WorldPop, GRID3, GHS-POP and the census, two by
   two. District density comes from Sample a raster's zonal statistics; the census's from its count over the district's
   area.

**Not in this design:** raster cells in panels (JLT's viewer draws cells; districts come first), panels of points,
and a difference map.

##### Admission review

D1: no new primitive; Map gains an arrangement. The practitioner asks for it by name ("side by side maps").

| Distinction | Enforced as |
| --- | --- |
| Panels on one scale: one shade, one range, in every panel | **hard stop**: one classification over the pooled values |
| A panel is one layer; its title names it | **validation rule**: a panel with no layer is refused in Configure |
| Side by side is not a difference: no panel says which is right | **limitation**, said in the key |

##### What it commits to, written before the result

- A unit test: four layers' values pooled into one set of breaks, and each panel's parts classed by them.
- A browser test: the population example's density map, four panels in two by two, one key; moving one interactive
  panel moves the others.
- **Practitioner observation, which can come out badly:** shown the four panels, can the practitioner say which source
  puts more people in a given district, and read the same shade as the same number across panels?

##### What it does not establish

That side by side is the best comparison: a difference map or a scatter of one source against another may show
disagreement more plainly.

##### Built, 2026-11-13

**First, Collect polygon layers retired into Map** (the practitioner, the same day: *"Retire collect polygon layers then
212"*; docs/audits/collect-polygon-layers-retired.md). A Map takes each polygon layer on its own input, `polygons` to
`polygons_6`, so four sources' districts reach one Map as four layers, each by its join's name.

**Arrange**, in Map's Configure…: one map, or panels in one row, two by two, or one column; each layer the last run drew
can be put in a panel or left out, and given a title. Stored as `arrangement` on the Map (0.29.0).

| Distinction | Enforced as | Built |
| --- | --- | --- |
| Panels on one scale | hard stop | the classes are taken over every panel's features together (`polygonShading` over the pooled features; `classifyOver` for the interactive panels) |
| A panel is one layer; its title names it | validation rule | an arrangement names 1 to 6 layers; a panel is drawn only where its layer was |
| Side by side is not a difference | limitation | said in the key: *one scale for every panel; side by side, not a difference* |

- **Static:** one figure, the panels in their grid on one frame, each titled, one key beneath (`polygonPanelsSvg`).
- **Interactive:** one small map per panel, **Move the panels together** on by default (adapted from JLT's viewer,
  `jltobias/JupyterLite-Population-Data-Comparison`, *Synchronize map navigation*).

**The first case changed, and why.** The design named each district's people per km². The population example computes
each district's **share** of its source's total, which is what experiment 209 compares; the census's density would need
each district's area and a division the workflow does not make. So the panels show the four sources' shares, two by
two: Select rows per source, Join a table to the study area, four layers on one Map.

**Not established:** whether a practitioner reads the same shade as the same number across panels, and can say which
source puts more people in a given district; that side by side shows disagreement better than a difference map would.

##### Validation record, 2026-11-13, Chromium

| Check | Result |
| --- | --- |
| `tests/population-example-opens.browser.mjs`: Rwanda's pinned workflow, its windows read again, run; the static map | four panels in order Census, WorldPop, GRID3, GHS-POP; Gasabo the same shade in the first three; one key, saying *one scale for every panel; side by side, not a difference* |
| The same, interactive | four maps; dragging the first moves the fourth; no page error |
| `tests/map-panels.browser.mjs`: two small layers in a row, one titled | two panels, the title shown; interactive, two maps |
| `tests/polygon-layers.test.mjs` | collecting, the ports, the migration and its refusal |

**Found on the way, 2026-11-13:** the first interactive panel was empty in the population example. Moving the panels
together moved maps that were still being laid out (Leaflet: *reading '_leaflet_pos'*). Following now starts once every
panel is drawn. Each panel had also carried the whole map's toolbar, basemap choice and key; a panel is now its map, the
key said once above.

##### Grid cells in the panels, 2026-11-13 (design, written before the code)

The practitioner, the same day, after the district panels: *"The example I showed you earlier the maps with the reddish
orange hues actually show the grid cells. And the interactive maps move together as linked maps so if you zoom on one
and move left to right or up and down all the maps move the same."* The panels of JLT's viewer are the rasters
themselves; districts were the part this record had put first and cells the part it had set aside.

1. **Map takes up to four rasters**, `raster` to `raster_4`, as it takes polygon layers. A raster layer is named by the
   step it comes from.
2. **What a panel shows is people per km² in each cell:** the cell's value over the cell's size on the sphere. The
   three grids are 100 m and 3 arc-seconds; per km² is what makes them comparable.
3. **Drawn at no more than 1,000 screen cells on a side.** A drawn cell's density is the people in the source cells it
   covers over their area, of the cells with a value; Botswana's WorldPop window is 123 million cells, which no screen
   shows. Said under the figure, with the size of a drawn cell.
4. **One scale:** quantile classes over every panel's drawn cells together, of those above zero, six classes on
   ColorBrewer's YlOrRd; a cell with no people modelled is left clear. The key gives each class edge.
5. **Linked as they move:** every panel follows the one being panned or zoomed, while it moves.

| Distinction | Enforced as |
| --- | --- |
| One shade, one density, in every panel | **hard stop**: one classification over the pooled drawn cells |
| A drawn cell is an aggregate, not a source cell | **limitation**, said under the figure with its size |
| A cell's density is per km² of its own area, not per cell | **run-time check**: each cell's area from its latitude |

**Not in this:** the census, which has no grid, beside the cells; a difference map.

##### Grid cells, built and checked, 2026-11-13, Chromium

Built as designed above (Map 0.29.0, `src/raster-panels.ts`); the population example at 7242e4f adds *Each source's cells,
side by side*, WorldPop, GRID3 and GHS-POP in a row.

| Check | Result |
| --- | --- |
| `tests/raster-panels.test.mjs` | a cell's density per km² of its area on the sphere; drawn cells aggregate people over area, no data adding nothing; one set of classes over every panel |
| `tests/population-example-opens.browser.mjs`, Rwanda, static | three panels in order, three images, one key in people per km²; drawn cells about 278 m |
| The same, interactive | three linked maps; a wheel zoom on the first moves the third; the key once, above; no page error |

**Found on the way:** the line above the figure described the first raster alone (*0 valid*); the single-raster key
(*Relative cell value*) was printed over the panels; a district map's note was left on the next tab; the interactive
panels opened zoomed into the middle, fitted before they had a size. Each fixed and checked in the test above.

**Found by the practitioner, 2026-11-13:** *"How come the static maps did not have a study area?"* The cell panels drew the
cells and nothing else, and GHS-POP's window, cut as a rectangle from a global grid, carried the neighbouring countries'
cells into its panel and into the shared classes, so the scale was not Rwanda's. Now only cells whose centre is inside
or on the study area are drawn or classed, Sample a raster's rule, and each panel draws the study area's outline, thinned
to at most 6,000 points. Rwanda's class edges moved from 122 to 1,521 to 176 to 1,586 people per km². Checked in
`tests/raster-panels.test.mjs` and the population example's test (three outlines, static and interactive); Chromium.

##### Days of a replay in panels: built and withdrawn, 2026-11-15

The practitioner, 2026-11-14, of Hagelloch's replay map in Notes: *"hard to interpret we can leave it out of the notes
unless we want to show representative days as static maps in 6-map panel."* Built the same day as panels by day (a
panel naming a day of a timeline, drawing that day's cluster and the cases dated by then), with six days the
practitioner chose, anchored on what the scan said. Drawn from the example's own run, it was then withdrawn before
release, on the practitioner's questions *"What's the point of showing it by day as sequential static maps? Is the by
day static maps actually useful"*.

**What the drawing showed.** What a reader needs is in the captions (the day, the cases known, the p-value); the maps
mostly show a circle moving about a village a few hundred metres across, which invites reading the moves as the
outbreak travelling. And the two days a scan would have flagged are what chance alone gives: 78 evening scans at
p < 0.05 expect about 4 false alarms from repeated looking, and it raised 2 (p = 0.039 and 0.047); the replay does not
adjust for looking every day, as a prospective scan's recurrence interval would. Six panels would have presented two
chance-level flags as turning points.

**Instead**, the practitioner chose a chart: each evening's p-value with the 0.05 line, beside the cases known. A
question about when is answered on a time axis. The panels-by-day code was removed, not kept unused.

From *History, An inset in a map; the whole entry as it stood (experiment record 213), of which the History keeps a short entry*:

#### An inset in a map

_2026-11-13 to 2026-11-14. Kept here, as the widget's own history, since 2026-11-15; it was an experiment record before._

**Where it stands:** tried — built 2026-11-14 (Fieldwork 0.119.0, Map 0.31.0); MERS's inset and Oswego's locator in their examples, with browser tests.

##### The question

MERS-CoV, South Korea, 2015: *Where were the cases in hospital?* Twelve hospitals, most in Seoul and Gyeonggi, a few
kilometres apart on a map of the whole country. Colour by keeps a busy hospital from hiding its neighbours under a large
mark (0.110.0, and in the static map from 0.113.1), but at the scale of the country their marks still overlap. The
practitioner, 2026-11-13: *"For MERS hospitals, how do you configure an inset in a map I think that also deserves an
experiment."*

So: **can a Map show a part of itself enlarged, in a frame of its own, on the same figure?**

##### Decided 2026-11-14

Built now, on the practitioner's go-ahead (*"Build 213 now"*, when this was experiment 213), with a second case. Of the Oswego example: *"We can use
Map inset here."* So the two arrangements have one case each: **the inset**, a zoomed view of Seoul and Gyeonggi beside
the map of South Korea, for the MERS hospitals; and **the Locator**, the map of Lycoming with a small map of New York
State marking where it is, for Oswego.

##### What exists

| | Shows | An enlarged part |
| --- | --- | --- |
| Map, one map | every layer over one frame | no; the interactive map can be zoomed, a figure cannot |
| Map, panels (above) | one layer per panel, one frame for all | no; every panel shows the same extent |
| Comparison map | two point layers, original and moved | no |

##### The design

The inset is a part of the **static figure**. The interactive map needs none, because it can be zoomed, and it is where
the part is chosen. The practitioner, 2026-11-13: *"For map inset I think only the static map needs one. But how to pick
the part that goes into the inset is the question. I am thinking inset picker on the interactive map. The picked view
becomes the inset with the zoomed in portion with a pointer to the zoomed out map section."* (An earlier draft of this
record, the same day, drew an inset on both presentations and picked the part with a box drawn in Configure…'s preview;
both are replaced.)

1. **Picked on the interactive map.** On the interactive map of the Map step, pan and zoom to the part to enlarge and
   press **Use this view as the inset**. The view on screen becomes the inset's box, stored in longitude and latitude.
   Shown again, the interactive map draws the box, and **Clear the inset** removes it.
2. **Drawn on the static figure.** The main map as before, with the box drawn on it; the inset in a corner, the box's
   contents enlarged to fill it; and **two lines from the box to the inset's frame**, the pointer from the zoomed-out
   place to the zoomed-in one.
3. **Where it sits.** The corner where it covers least of what is drawn, unless one is chosen in Configure…; a third of
   the figure's width, or a half.
4. **What it draws.** Every layer the main map draws, in the same marks, the same colours and **the same classes**,
   only larger: a hospital in the inset is the shade it is on the main map. The inset carries its own scale bar.
5. **Or the other way round: a locator** (the practitioner, the same day: *"How about reverse inset where the bigger
   map becomes the inset highlighting the zoomed in map on the context view?"*). The picked view is the figure, and the
   whole map sits small in the corner with the picked part's box highlighted on it, the same two lines joining them.
   In Configure…, **Arrange** offers both: *Inset*, the part enlarged in a corner of the whole; *Locator*, the whole
   small in a corner of the part. The picking, the box, the lines and the classes are the same for both; only which
   frame is large changes.
6. **The first case** is MERS's hospitals: picked on Seoul and Gyeonggi, where nine of the twelve are, drawn both ways.

**Not in this design:** several insets; an inset at another projection.

##### Admission review

D1: no new widget. Map gains an arrangement, the one Arrange already offers for panels. The practitioner asks for it by
name ("an inset").

| Distinction | Enforced as |
| --- | --- |
| The inset is the same data on the same scale of values: one shade, one number | **hard stop**: the inset is drawn from the main map's own classes, never classed again |
| The inset's scale of distance is its own | **validation rule**: an inset is drawn with its own scale bar, and its box on the main map |
| The inset's box lies inside the main map's frame | **validation rule**: a view outside it is refused when it is picked |
| An inset enlarges; it does not add detail the data lacks | **limitation**, said nowhere on the figure: a drawn mark is no more precise for being larger |

##### Built, 2026-11-14

As designed, with two departures, each a result:

1. **The locator draws no lines.** Its box sits in the small frame and the part fills the figure, so lines from the box
   to the large frame would cross the whole figure. The box alone says where.
2. **The basemap is drawn under the large frame only.** The small frame shows the layers on the map's plain ground.
   Drawing tiles into a nested frame is a second fetch at another zoom; not done yet.

3. **Marks keep their size on the page.** The first build drew the enlarged part at the figure's 850 units and shrank it
   into its frame, so its marks shrank to a third: they stood apart because they were small. Found on MERS's own map,
   2026-11-15. Now the small frame's marks and lines are drawn larger by as much as the frame is shrunk.
4. **Also picked on Configure…'s preview.** MERS's hospital map is a static figure in Results, which cannot be zoomed;
   the preview in Configure… can, and offers the same choice.

**MERS** (pinned 2026-11-15): Seoul to Pyeongtaek in a third-wide frame enlarged about 3.5 times, not enough for the
Pyeongtaek hospitals, about 2 km apart, to separate at their marks' size. The box was tightened to Pyeongtaek, about
18 km across, half the figure wide: in the browser test the four hospitals stand at least 2.2 marks' widths apart.
**Oswego** (pinned 2026-11-15): its map's study area became New York State, the US Census Bureau's 2018 outline via
geoBoundaries (public domain; the practitioner approved the download, 5.47 MB), and the box Lycoming had been drawn as,
about 2 km across, became the locator's part. That box was under a pixel in the state's frame: **a locator's box is now
drawn at least 18 px on the page** (Map 0.31.3), centred where it is. Both cases are built.

An inset is offered for a map over its study area (the plain static map). A map in panels has none; a polygon map
without a study area has none yet. In the unit test, two marks about 1.4 km apart in Seoul, on a map of 126 to 130 E: 1.7 px apart on the whole map
(their 5 px marks overlapping) and 21.1 px apart in an inset of 126.8 to 127.2 E, each mark the same 5 px radius in
both. Synthetic coordinates, not MERS's hospitals.

##### What it commits to, written before the result

- A unit test: a box, its frame in a corner, every layer projected into it, the two lines from the box's corners to
  the frame's; the inset's marks take the main map's classes; and the same frames swapped for a locator.
- A browser test: on MERS's interactive map, zoomed to Seoul and Gyeonggi, *Use this view as the inset*; the static
  figure then draws the box, the inset with its own scale bar, and the two lines from one to the other; every hospital
  in the inset at least a mark's width from the next, and both marks of one hospital the same colour. As a locator,
  the picked part fills the figure and the whole sits in the corner with the box.
- **Practitioner observation, which can come out badly:** shown the figure, can the practitioner find a given hospital
  in the inset and say which hospital on the main map it is?

##### What it does not establish

That an inset is better than framing the map on the hospitals alone, or than an interactive map, for a reader of this
figure. That a reader reads the inset's scale bar rather than assuming the main map's.

From *History, 2026-11-19 · The source line ends at its source (0.36.1)*:

Found by the target outputs audit
([audit](../audits/target-outputs-audit.md)).

From *History, 2026-11-19 · The interactive map's key is the figure's (0.36.2)*:

Its move out of `app.ts` follows in its own release.

From *History, 2026-11-19 · A country's outline is drawn (0.36.3)*:

DR Congo at the first level, its 26 provinces and 194,009 vertices from geoBoundaries, drew a blank map with nothing said:
the figure's frame was measured by passing every vertex at once to a function that takes at most about 100,000, and the
error was swallowed.

From *History, 2026-11-19 · Maps of many points (0.37.0); the whole entry as it stood, of which the History keeps the what-changed list*:

#### 2026-11-19 · Maps of many points (0.37.0)

Asked by the practitioner: *"How can we make the map draw faster and bigger"*. A map took at most 2,000 point records
across its layers, a number chosen and never measured. It was lifted, and a map of points read from a table was timed
from Run to the figure on screen (Chromium, development Mac, `tests/measure-point-count.browser.mjs`):

| Points | Static figure, before | after | Interactive map, before | after |
| --- | --- | --- | --- | --- |
| 10,000 | 7.6 s | 0.7 s | 21 s | 1.5 s |
| 50,000 | 74 s | 2.7 s | 155 s | 5.8 s |
| 100,000 | not finished when stopped, after several minutes | 5.8 s | not tried | 11 s |
| 150,000 | not tried | not measured | not tried | 13 s |
| 250,000 | not tried | 19 s, read from a file | not tried | 24 s |

What changed:

- **The static figure counted each layer again for every mark** to decide whether to name its marks: 2.5 billion steps
  at 50,000 points. It counts once.
- **A layer of more than 2,000 marks is one shape per style** on the static figure, labelled with how many marks it
  holds, instead of one focusable element per mark.
- **The interactive map draws such a layer on the graphics card** (MapLibre GL), one image per shape, colour and size.
  A click opens the mark's details, the layer list hides it, a timeline filters it.
- **The limits are measured**: 250,000 records (the table limit, which the static figure and the table reached), and
  100,000 marks drawn as shapes other than circles on the interactive map. Both are in `widgets/caps.json`.

Found on the way: the first interactive timings were void. MapLibre 6 no longer asks for a mark's image through the
event used, so the layer drew nothing and still reported itself drawn; the browser test that clicks a mark caught it.
At 250,000 rows the Tabular data dialog took over an hour to tick four key columns, so 100,000 and above were read from
a workflow file instead (fixed the same day: Tabular data 0.11.1).

**The interactive map at 150,000.** First it crashed the tab, at 150,000 and at 200,000: MapLibre's source prepared the
points for every zoom to 18; cut at 12, the tab no longer crashed but drew nothing, and reported no error. Drawn with
MapLibre's circle layer instead of an icon per mark, 150,000 took 14 s and 250,000 24 s, so the icons' layout was what
never finished. Circles, the default mark, are now a circle layer over a halo layer; only the other shapes are icons.

##### What it does not establish

That a map of 100,000 marks is read for anything but where they are dense: at that number marks cover one another,
and a density surface may say more. WebKit and Windows were not measured.

**Practitioner observation, which can come out badly:** on a map of 50,000 cases, can the practitioner say where the
cases are densest, and does the static figure, whose marks have no names, still serve?

Its Inspector and Configure dialog also moved out of `app.ts`, into `src/map-ui.ts`, with nothing a practitioner sees
changed.

## map_terms_to_vocabulary

From *What it does*:

**You choose each link, one term at a time.** The step does not search and take the best answer, and the reason is
measured rather than cautious: on four terms taken from work in hand, Wikidata's own first result was the **wrong
one once in four**. Searching "Kano" returns the *city* first; a table of Nigerian local government areas means the
*state*, which comes fourth. Three of the four terms had a competing entity of a different kind in the top four — a
ward against the local government area containing it, a pathogen against the disease it causes.

A step that took the first hit would be quietly wrong about a quarter of your rows, in a column that then travels
into every receipt after it.

From *What it does* (the page keeps this sentence without "needs no network"):

So a
run is the same every time, needs no network, waits on nobody's server, and a workflow saved today gives the same
answer in five years.

From *What it will not do*:

That is the whole design, for the reason measured above.

From *What this does not establish*:

That Wikidata is right. It is edited by anyone, its coverage of African administrative units is uneven, and an
entity can disappear after you cite it. Nothing here measures what share of a country's units can be resolved at
all — that is a question about Wikidata, not about this step.

From *How it was checked*:

Unit tested offline: the distinct terms you are asked about; a deliberate "none of these" held apart from a term
nobody looked up; the link column added, and refused where it would overwrite an existing one; Wikidata's answer
parsed with properties and id-less rows rejected; and the filter reordering candidates without removing any.

No parity check is owed. A parity check asks whether another implementation gets the same number from the same
input, and here the input *is* the answer: the judgement is yours and the arithmetic is a lookup.

## measure_area

From *History, 2026-12-01 · A published outline whose parts overlap is not measured (0.4.0)*:

Found by
Copilot's reviews of the release.

## measure_distance

From *History, 2026-12-04 · Along the streets, with the route (0.9.0)*:

The manual had said Haversine on a
sphere; the step had measured geodesics on the ellipsoid since 2026-12-02.

From *History, 2026-11-25 · The Preview counts the candidates a condition keeps (0.7.0)*:

The conditions are the setting on the screen, and the one number they exist to change — how many candidates survive
them — could be seen only by running the workflow and reading the receipt. The Preview named the conditions back.

## network_input

From *Five ways in*:

A continent's file takes a few minutes to read.

From *What it does*:

A town can hold three points for every real
intersection and a road following a coastline can hold seventeen, so the same limit allows very
different amounts of street in different places.

From *What it will not do*:

— the Soho graph is about 28 KB.

## point_input

From *History, 2026-11-22 · Pins in the field (0.13.0)*:

**What it does not establish:** not tried on a phone, with a real GPS fix, a real phone photo or a real handheld's
GPX; the tests give the browser a position, a photo and a file.

From *History, 2026-11-19 · Up to 250,000 records (0.11.0)*:

Point data took at most 2,000 records from a file, pins, generated points or reprojection, and files of at most 5 MB:
numbers chosen when the widget was new. It now takes 250,000 records and files of up to 40 MB, the limits measured
for tables, and every place it reads points follows the one number. The maps and tables it feeds were measured at the
same sizes; Map's manual has the times.

**What it does not establish:** a 250,000-row CSV imported through this dialog was not timed; the measurement read the
points from a workflow file and from a table.

## polygon_input

From *What it does*:

water over a London-sized box
returns about a thousand features, most of them ponds, basins and ornamental lakes.

From *What it will not do*:

A read of Greater London's water areas returns six hundred
features and comes through.

From *Choosing which features to keep*:

Greater London's water areas are 606 features; the Thames is two of them. The rest are ponds,
basins and a boating lake.

From *Choosing which features to keep*:

rather than by reading 124 MB a second time.

From *Choosing which features to keep*:

because a layer of two drawn from a read of 606 is a choice, and a
reader of your evidence should be able to see that you made it.

From *Choosing which features to keep*:

and refusing it would need a tolerance nobody has measured.

From *Choosing which features to keep*:

*Why looking rather than typing:* the first design for this filtered at read time by a property
name and a list of values. You cannot name values you have not seen, and nobody knows in advance
what OpenStreetMap calls the boating lake.

## raster_input

From *What it does*:

What it keeps travels with the
project, so a run needs neither the file nor the connection again.

From *How to use it*:

(Botswana's is 11.6 MB, against WorldPop's 293 MB)

From *How to use it*, the table row **Download the whole file**:

Offered with a URL, with the file's name, source and size: keep it on this laptop and choose it above to work without the connection

From *How to use it*:

It works
offline once Fieldwork has been opened online, since its reader is saved with the application.

From *How to use it*:

It is checked against WorldPop's folders every week; a change comes as a pull request to the repository, and a newer
release is reported for a person to read before it is offered.

From *How to use it*:

Two outlines of one country rarely agree at the
border: Botswana's provinces from geoBoundaries reach a little past WorldPop's file for Botswana.

From *History, 2026-12-04 · A NetCDF window is handed over, not copied twice (0.17.1)*:

It
now comes back as the grid itself: at 20 million cells, about 160 MB in 0.03 s against about 1,090 MB in 1.07 s,
measured outside the browser.

From *History, 2026-11-19 · A window too large to keep is streamed (0.13.0)*:

GHS-POP over DR Congo was refused: about 519 million cells of 8 bytes, 4.2 GB, past the 2.1 GB a tab decodes at once
(found running the population rasters example). WorldPop's 4-byte cells fit; GHS-POP's did not. Chosen
over holding GHS-POP's cells in 4 bytes, which would have changed its values in the eighth figure. A window past either limit is now kept as a copy in blocks and read from its source in strips by Sample
a raster. Checked on a small GeoTIFF read by terrio (`tests/raster-stream.test.mjs`): the blocks equal their cells'
sums and means. On DR Congo in Node.js, the copy in blocks of 10 took 6.3 s (Sample a raster's manual, History). **Not yet
measured in a browser tab.**

From *History, 2026-11-20 · Streamed by file or by address; chosen again from the stop message (0.14.0)*:

GHS-POP's 12.3 GB global file over DR Congo's provinces is applied in about a minute and a half.

From *History, 2026-11-24 · A coverage placed by a matrix is read (0.16.0)*:

The cost was larger than it looks. **GeoServer's WCS writes the matrix form**, so a raster window pulled from any WCS
was refused, and the message sent you hunting for a rotation that was not there. Found pulling the Malaria Atlas
Project's walking friction surface for a Nigeria microplanning example: its matrix is a pure scale and shift, every
rotation and shear term exactly zero, and Fieldwork was already reading the correct origin and resolution from it
before refusing the file.

## rate

From *History, 2026-11-24 · The two vintages are compared on the year (0.6.0)*:

— so you were shown a disagreement and had to work out that it wasn't
one. Census tables states its reference dates at four precisions, so this was the ordinary case, not an odd one.

From *History, 2026-11-24 · The two vintages are compared on the year (0.6.0)*:

One year and forty-one are not the same finding, and DR Congo's census is of 1984.

From *History, 2026-11-24 · The two vintages are compared on the year (0.6.0)*:

Filling them from what the source already states is the rest of
[experiment 230](../experiments/230-years-carried-and-compared.md).

From *History, 2026-11-22 · A denominator of zero gives no rate (0.5.0)*:

Found by the stress tests of the table operations.

## reachable_nodes

From *History, 2026-11-25 · The Preview says what it is waiting for, exactly (0.7.0)*:

Asking for a street network over a connected one sends you to fix something that is not broken.

From *What this does not establish*:

That the speed holds where you use it, or that the network is complete. A site set back from the road spends its walk
to the junction first, so it reaches less than one on the road.

## regression

From *What it will not do*:

The NYC study, a time series of daily counts, is none of these five and is run without one. Experiment 176.

From *Checked against published results*:

#### Checked against published results

| Example | Published | Fieldwork |
| --- | --- | --- |
| NYC, ozone per 10 ppb, Poisson with 840 strata, a temperature spline and HAC errors (14 lags) | 1.061 (1.035–1.088) | 1.0609 (1.0348–1.0877); coefficient and HAC standard error equal to the authors' archived R result to 12 significant figures |
| Brazil, two municipalities 2010–2025, cases on weekly air temperature and rainfall, strata of municipality × year × month, overdispersed | statsmodels, one indicator per stratum (Validation Lab check 37) | The same 1,613 rows and 364 strata; coefficients and Pearson-scaled standard errors equal to the digits printed, in CPython and Pyodide |
| Salmonella, Galia melon in April against classical controls, adjusted for age group and sex, likelihood-ratio interval | 96 (15–2100) | 96.4 (15.4–2067) |
| The same, against panel controls | 18 (4.6–100) | 18.4 (4.6–101) |

Experiment 167.

From *History, 2026-11-25 · The Preview counts the rows the model would be fitted on (0.7.0)*:

a fit is iterative and belongs in the run,
while completeness is a single pass over the rows and is the part to act on while the settings are still in view.

From *What this does not establish*:

That a model is well specified. A ratio adjusted for the wrong variables is precise and wrong, and nothing in the fit
can tell.

## relate_table

From *What it does*:

Neither
table alone can answer *how many people died in the sub-districts supplied by one company*, and
until this widget existed the application could not put them together — so the example repository
carried that answer as a table somebody had computed by hand.

From *Compare keys*:

Snow's own tables agree with each other, because both
transcribe the same book — but his sub-district names against the published boundaries match **23
of 32** exactly and **32 of 32** once punctuation is folded, and every one of the nine differences
is a single comma. So folding is the default, and the choice is recorded in the evidence.

From *A date within a period, and a lag*:

There is no limit on how many: each shift takes about half a second on 77,740 rows.

From *A date within a period, and a lag*:

Sixteen years of weekly cases left 58,401 rows unmatched in one join; the decision used to be stored with all of
them written out, and seven such joins filled the browser's storage. A decision saved that way before 0.41.0 still
holds.

From *How it was checked*:

Validation Lab check **28**, `28-relate-table-vs-pandas.ipynb`, against a pandas left merge of
Snow's Table XII onto his Table VIII. There is no arithmetic to check, so what was recomputed is
the matching: the same category on the same row, the row count unchanged at 64, and the same rows
dropped and named when a sub-district is withheld.

The case worth an outside eye is the ambiguous key. A merge resolves it by **multiplying rows** —
66 rows out of a 64-row table — so the sub-district's population would appear under both companies
with no total revealing it. This refuses instead, and the check records the merge's row count as
the measure of what the refusal prevents.

What it does not reach: Snow's two tables spell every sub-district identically, so a name
differing by punctuation or case — the case you will actually meet — is never exercised.

From *History, 2026-12-04 · Each shift planned once (0.16.1)*:

With several shifts, every change in the dialog planned every shift again, so on sixteen years of weeks each **+ Add
a shift** and each value typed took two to four seconds. A shift already planned for the same two tables and settings
is now read back, and only a new one is planned: about a second each, the same table. Found by timing Brazil's
from-scratch test.

From *History, 2026-11-24 · Show me how keeps the rows it has matched (0.15.0)*:

Both could not be true, and the earlier steps, which
had added Alpha and St. Ann one at a time, were made to look as though they had been lying.

From *History, 2026-11-24 · Show me how keeps the rows it has matched (0.15.0)*:

That is the thing worth learning here — the matching is fine and the outcome is
still nothing.

From *History, 2026-11-22 · Keys proposed from their values, and an empty cell is one of a key's values (0.14.0)*:

Also found by the stress tests of the table operations:

From *History, 2026-11-19 · The example's own names (0.13.1)*:

Found in use on Hagelloch's *Each case's infector* step.

## sample_raster

From *From satellite files: Over areas*:

Over Rio de Janeiro in February 2024 each 8-day value rested on about two clear days, and one
week's value for Rio de Janeiro city came from 26 of its 1,400 cells.

From *From satellite files: How to use it*:

Three months of MODIS over Rio de Janeiro's
92 municipalities took 70 s one file at a time in Chromium and 23 s this way. A browser opens at most six connections
to the MODIS server, so more would not help.

From *From satellite files: How to use it*:

180 MODIS files over 92 municipalities come to about a megabyte.

From *From satellite files: The quality rule*:

`qa_value` is stored as an integer from 0 to 100 and a scale factor of 0.01, so the rule compares the integers. The scale
factor is stored as 0.0099999998, so a value stored as 75 multiplies out to 0.74999998, which would wrongly fail "at
or above 0.75".

From *From satellite files: What it costs*:

An offline NO₂ orbit file is about 600 MB and stores each variable in compressed
chunks of 2,086 × 225 pixels, so the first pixel of a chunk costs the whole chunk: about 2 MB each for latitude,
longitude and quality, and 3 MB for the value, measured on 7 June 2023.

From *From satellite files: How it was checked*:

#### How it was checked

The lab's [check 35](https://github.com/digital-twin-ph/validation-lab) reads a Sentinel-5P-shaped file with h5py,
a different HDF5 reader, and recomputes every point's pixel by comparing every centre in the swath, then rebuilds the
table row by row for both quality rules. It agrees. Against 0.2.0 it found a point near the edge of one of the file's
chunks read from the pixel across the edge from the nearest one: fixed in 0.2.1. The file is synthetic, so this says
nothing about a real orbit's content.

**Vegetation, against the dataset, 2026-11-18.** NDVI over Rio de Janeiro's 92 municipalities from the six Terra and Aqua
periods touching February 2024 (12 files, 13 s in Node), compared with the Brazil example's own `NDVI_mean` for
February. Default rule: all 552 rows had a value; correlation across municipalities 0.949; Fieldwork higher by 0.04 on
average, from −0.02 to +0.14 (Nilópolis 0.57 against 0.43). Good data only: 10 rows with none passing, correlation
0.924. **Not established:** which is nearer the truth. The dataset does not say which satellite, which periods or
which cells make its month, or whether it applied a quality rule; its `NDVI_mean` is never missing, which a satellite
index rarely is.

From *From satellite files: Where it comes from*:

Admitted, built and measured in [experiment 179](../experiments/179-eo-and-stac-for-the-nyc-monitors.md).

From *History, 2026-12-04 · The quality file is opened only when a rule reads it (0.11.1)*:

Over 48 files that is
96 files opened rather than 144, and the table is the same.

From *History, 2026-12-01 · Copernicus DEM, and cells placed where a point grid says (0.11.0)*:

Over Rio de Janeiro's 92 municipalities it read 19 files in 23 seconds (Node), and
each mean agreed with rasterio's to 0.013 m; 91 of the 92 cell counts were equal.

From *History, 2026-11-18 · Vegetation (0.7.0)*:

One file's own tags were read first. Two
findings: the files' `scale_factor` is 10000, a divisor, where temperature's 0.02 is a multiplier, so each product
states which it is rather than the reader guessing; and pixel reliability is stored unsigned with fill 255, where LP
DAAC's table says int8 with fill −1.

From *History, 2026-11-19 · A streamed raster read at full resolution (0.8.0)*:

Checked against totals held in memory, on an offset
window with no data, zeros, a hole and an area reaching past the window: every total, count, mean, median and
deviation equal (`tests/raster-stream.test.mjs`).

From *History, 2026-11-19 · A streamed raster read at full resolution (0.8.0)*:

**On DR Congo, in Node.js on the development Mac, not in a browser tab:** GHS-POP 2025 (R2023A,
3 arcseconds, the 12.3 GB global file read from disk) over GADM's 240 districts, 73,509 vertices. The window,
22,926 by 22,607 = 518 million cells of 8 bytes, would be 4.2 GB whole. The kept copy, in blocks of 10 (2,293 by
2,261), took 6.3 s; every district's total, cells, statistics and exact median took 20.7 s over 5 passes, the process
at most 1.2 GB. 109,087,372 people over 273.6 million cells; Kinshasa 13.5 million, its median cell 0. Found on the way:
Node's `openAsBlob` reports a file over 4 GB with its size wrapped at 2^32, and reads past 4 GB come back empty; the
first run failed for that, and was read with positioned reads. A browser's File has no such limit.

**Not yet measured:** the same in a browser tab, through Raster input's dialog; and read by range from an address.

## search_satellite_catalog

From *What a search can and cannot tell you*:

On 7 June 2023, the one Sentinel-5P NO₂ overpass of New York City came as two items, and
the near-real-time one measured had no pixel passing the usual quality threshold.

From *What it will not do*:

Sixteen years of MODIS over Rio de Janeiro state is 2,891 items, read in
  29 pages in about 19 s. Up to 0.40.0 it stopped at 500, the bound of the STAC Browser it was adapted from.

From *What it will not do*:

A MODIS item lists 15 files and the reader uses 6, so the other 9 are
  not stored

From *History, 2026-12-01 · A satellite kept or dropped whole (0.7.0)*:

The sixteen-year Rio workflow read
2,891 MODIS files and kept Terra's rows only; it now reads Terra's 1,448.

From *History, 2026-11-19 · A month at a time, and the standard Inspector (0.5.0)*:

Planetary Computer answered the first page of a year of MODIS over Rio de Janeiro state in a second, and the second page
with a timeout after 15 seconds and no cross-origin header, so a browser could say only that it could not reach the
catalog.

From *History, 2026-11-19 · A month at a time, and the standard Inspector (0.5.0)*:

the year's 180 items
in 12 requests and about five seconds.

## select_rows

From *How to use it*:

The Brazil
sixteen-year workflow leaves out the twelve weeks the file holds twice, with twelve ticks instead of 821.

From *How to use it*:

For 1 to 14 June
2023 out of ten years of days, that is two fields instead of fourteen ticks.

From *What it refuses, and why*:

Asking for a row that is not there is
usually a typo, or a table upstream that changed. Quietly returning fewer rows than you asked for
is how a figure loses a category nobody noticed.

From *What this does not establish*:

That a selection is an honest one. Keeping a subset of categories is exactly how a figure
misleads, and this widget cannot tell a partition from a cherry-pick: it will drop the rows that
disagree with you as readily as the ones that double-count. The evidence records which values were
kept and how many rows went, so the choice is at least visible to a reader.

## snap_to_network

From *Checking it yourself*:

— one of the eight example pumps was decided by 0.43 m.

## space_time_scan

From *How to read the cluster map*:

Hagelloch's most
  likely cluster is one house: 8 children of three families, the outbreak's first case among them, ill from 30 October to
  18 November 1861, where 0.55 were expected, p = 0.001.

From *What it will not do*:

On Hagelloch the second cluster has p = 0.07 by day and 0.01 by week.

From *History, 2026-12-04 · A replay stops whole (0.8.1)*:

, seven of them in the test

From *History, 2026-11-25 · The Preview says what the shares come to (0.7.0)*:

Every setting here but two is a share, and a share says nothing on its own: circles up to 20% of the cases means two
over ten cases and two thousand over ten thousand. The dialog held the numbers and left the arithmetic to be done.

## study_area

From *The boundary repair*:

OCHA's districts of Sierra Leone are the case it was found on:
84 repeated vertices across 14 districts, and one spike about a metre long in Bonthe.

From *The world's countries, two ways*:

(about 100,000 vertices against 1.75 million)

From *Measuring in metres: the UTM zone*:

A zone off by one costs about 0.17% at London's latitude and 0.47% at 15°N; a
coordinate more than 6 degrees from the zone's central meridian is refused.

From *What it will not do*:

Both are valid shapes, and Brazil's municipalities have them.

From *History, 2026-12-04 · A study area of many parts opens in its map (0.15.1)*:

**Configure…** on the world's countries, 31,309 parts, held the page and then closed it. The map now draws all the parts
on one canvas, and opens in a few seconds.

From *History, 2026-11-23 · The country outline, for context (0.13.0)*:

— DR Congo's outline is 339 KB against 2.4 MB, and a line drawn for context needs no
more —

From *History, 2026-11-22 · A second study area's picker starts empty (0.12.1)*:

Adding a fourth study area, Rwanda, after South Sudan, DR Congo and Uganda, the boundary could not be applied:

From *History, 2026-11-20 · Large boundaries quick to choose; the shape named by its digest (0.10.0)*:

DR Congo's 26 provinces are chosen, applied and reopened in about a second each, where each took 5 to 7 seconds and
Chrome called the page unresponsive. Every receipt names the shape by the SHA-256 of its GeoJSON instead of writing out
its coordinates, 4.3 MB for those provinces.

From *History, 2026-11-19 · Holes that touch are accepted (0.9.4)*:

Rwanda, chosen by a colleague as a study area, was refused with "Interior rings must not contain one another".

## study_design

From *What it does*:

Five, not the twenty-two of the reference survey. Each is one this application can actually serve
with the widgets it has; a sixth that licensed no computation would be a declaration doing no
work.

From *Why case-control is the one that matters*:

Nothing looks amiss, which is why
it is the worse of the two.

From *The study period*:

`rate` carries a
`numeratorPeriod` and a `denominatorVintage`, and `case_series` carries a period, all of which are
properties of one calculation — which is backwards for a title, whose time element is the period
of the study.

From *What is asked after you select a design*:

The wording of these questions is untested.

From *What it does not do yet*:

A practitioner with their own data may not be sure which design they
have, and an application that refused to compute until told would be worse than one that stays
quiet.

From *What it does not do yet*:

— and the
period check `rate` performs today is string equality where the condition is coverage.

See [experiment 154](../experiments/154-a-workflow-declares-how-as-well-as-where.md) for the
admission review, and [the study-design audit](../audits/study-designs-and-our-computations.md)
for how the designs were chosen.

## summarize_combined_area

From *What it assumes*:

A published outline is an authority's
record of where a boundary lies; two authorities describe a shared border differently, and welding
them would assert a third line that neither drew while still citing both as the source. Every
question this application asks of a study area — is this point inside, what does an extract clip
to, what are the bounds — is answered identically by two parts. What they do not do is pretend the
border is gone.

From *What it assumes*:

Combining areas held in different
projections is a question nobody has asked here yet, and guessing an answer would bury it.

From *Checked against*:

#### Checked against

The polygons path is checked against shapely/GEOS in the validation lab (`12-combined-area`,
agrees: combined area 701,662.61 m² against 701,662.61 m², zero symmetric difference). **That check
covers the polygons path only.** The area path, added 2026-10-22, has no external check yet, and
no Dive Deeper lesson — those are two different repositories and two different questions: the lab
recomputes what this widget computed, and a lesson teaches what the method IS.

## summarize_points_to_polygon

From *How it was checked*:

#### How it was checked

The Validation Lab's check 14 recomputes every polygon's count and total with Shapely: exact over 250 locations in 8
polygons, release 0.2.0.

From *History, 2026-11-27 · The Preview draws, with the numbers it adds up (0.8.0)*:

Drawing it found a fault the count had hidden: the Preview read each point's name and location and not its other
values, so a number to add up was missing from every point and every total came to nothing.

## table_input

From *Data quality*:

Usually it is. But a wide file can repeat a subject because the source has a fault,
and the Brazil dengue file has one week twice for every municipality.

From *Editing a value by hand*:

Experiment 214.

From *History, 2026-11-25 · A display choice stays a display choice (0.25.0)*:

Keeping the preference quietly changed what was computed.

From *History, 2026-11-23 · A coordinate is a key, and the count says what it counts (0.19.0)*:

and on the African Bat Database carrying the coordinates took the repeated-key findings from 207 to 69.

From *History, 2026-11-23 · A coordinate is a key, and the count says what it counts (0.19.0)*:

A file of 18,409 records read wide was reported as **92,045 rows**, five per
record, and that number reached the write-up's prose and the receipt. It reads *18,409 records*;

From *History, 2026-11-19 · A large table no longer stalls the dialog (0.11.1)*:

Importing 250,000 rows of points to measure maps, ticking four key columns took over an hour (Chromium, development
Mac). Two causes, both found by profiling one tick:

From *History, 2026-11-19 · A large table no longer stalls the dialog (0.11.1)*:

With a key of five values over 250,000
  rows, each group was copied tens of thousands of times.

From *History, 2026-11-19 · A large table no longer stalls the dialog (0.11.1)*:

At 25,000 rows that was 325,971 elements on the page, and every
  click searched them.

From *History, 2026-11-19 · A large table no longer stalls the dialog (0.11.1)*:

After: a tick that rebuilds the table takes 0.4 to 0.6 s at 250,000 rows, measured by unticking and ticking a key
column.

## table_output

From *How it was checked*:

#### How it was checked

Unit tests over the port list, the renderer the connections imply, and the fallback to a stored
mode for a workflow saved before the mode was removed. One pins the defect directly: a freshly
added table offers a `table` port with no mode set.

What no test establishes is whether the four renderers should be one widget at all. The split is
inherited and is recorded as open in
[experiment 21](../experiments/21-shared-result-outputs.md).

From *History, 2026-11-28 · Each column, small counts, and the write-up to the same standard (0.16.0)*:

thresholds differ by agency (CDC WONDER under 10, United States Cancer
Statistics under 16), so it is declared, never assumed.

From *History, 2026-11-19 · No 2,000-record ceiling (0.13.0)*:

A table of 250,000 points ran in 10 s and was shown in 5.5 s (Chromium,
development Mac, `tests/measure-point-count.browser.mjs`).

From *History, 2026-11-19 · Long tables shown 200 rows at a time (0.13.1)*:

25,000 rows were 325,971 elements on the
page.

## travel_over_ground

From *What it will not do*:

A settlement nobody can reach is
  usually the finding you are looking for.

From *What it will not do*:

A computed
  raster would have no file behind it, and the evidence would end up citing a digest for values those bytes do not
  produce.

From *What this does not establish*:

That the surface is right about the ground. A road built since it was made, a river in flood, a season — any of these
makes every minute wrong, and nothing in this step can tell. Where a ceiling is set, a place past it is unreached
*here*, which is not the same as unreachable.

From *How it was checked*:

Unit tests on made-up grids: zero minutes standing on a starting point, a known time one cell away, the nearest of
several starting points found in one pass, cheap ground against dear, a wall of no-data leaving a place unreached with
its reason, a starting point on no-data named rather than quietly dropped, the ceiling leaving a place unreached
rather than given a large number, and the cell limit refused with its figure.

It has never been run against a published friction surface. Whether its minutes resemble a real walk is open.

From *History, 2026-12-02 · Computed by the kernel (0.2.0)*:

The walk runs in Fieldwork's Rust kernel, where a second copy of it had sat unused. A diagonal step now takes the mean
width of its two rows, so a walk costs the same in either direction; minutes move by up to 0.09% on a surface spanning
20 degrees of latitude, and are held to an independent search in the tests. Twice as fast as before (16 million cells
in 2.7 s against 5.7, measured in Node), and it keeps 20 bytes a cell, 320 MB at the limit, until the tab is closed.

From *History, 2026-11-24 · First release (0.1.0)*:

**The cell limit was measured, not chosen.** The first version found the next cell to continue from by scanning a
list, which on a 250,000-cell grid was 94% of the whole time — so the first limit measured the list and not the
ground. With an ordinary heap in its place, the cost is linear at about a quarter of a microsecond a cell in
Chromium, and what binds is memory rather than patience: the walk keeps eight bytes a cell beside the raster's own
values, so 16,000,000 cells is 128 MB in one browser tab. For scale, a Nigerian LGA at this resolution is a few
thousand cells and all of Nigeria about 924,000.

## two_by_two

From *What it does*:

A two-by-two is the central table of field epidemiology, and this application could draw one for
months before it could analyse one: it showed the four counts and their margins and stopped there.

From *Why this exists, and the number to be careful about*:

The same project carries a **rate ratio of 8.40** on Snow's houses. The risk ratio here, on his
people, is **5.35**. Both are correct and they are 57% apart.

It is tempting to say that is because one is a rate ratio and the other a risk ratio. **It is
not.** A risk ratio over the same houses is **8.401853429780243** — the rate ratio's value exactly,
bit for bit. Deaths per house *is* a risk when a house can hold at most one death, so the two are
the same division. Only the intervals differ, and only in the second decimal: **6.84 to 10.32**
from the rate ratio against **6.85 to 10.31** here.

So what moves the number from 8.40 to 5.35 is the **subject being counted**: a house, or a person.
And that is the one thing the familiar layout does not show. A reader who takes 8.40 for the risk
ratio beside the houses table is right — and is thereby taught that the substitution is always
safe, which it is not. Make the outcome common instead of rare and the two part company.

This widget supplies the estimate. **Reading the denominator is still yours.**

From *Events and units at risk: the rate ratio (What you connect)*:

This replaced the **Rate ratio with an interval** widget on 2026-11-05. That widget read only a Rate
step's result; this reads the table. The numbers are the same to the last digit.

From *Why you name the two groups*:

Snow's people-denominated table has **three** supply
categories: 16 of his 32 sub-districts were supplied by *both* companies. That stratum is not an
exposure group, and it is the reason Snow's sub-district comparison could not settle the question
and he went to the house level.

From *Why you name the two groups*:

A stratum silently excluded is the commonest way a two-by-two misleads.

From *Reading what you get*:

**Read from an earlier engine's results panel, not from a classic analysis package.** That is a sibling project whose epi
kernel was synthesized from the original, so these are a good deduction and not a verification —
and every estimate records which, in `conventionalLabelSource`. The receipt says `deduced`. If somebody
reads the labels off a classic analysis package itself the source becomes `verified`, and the words may or may not
change; that is a different claim and the field keeps the two apart.

From *Reading what you get*:

`Odds Ratio (cross product)` keeps its qualifier on purpose: the same panel prints an
`Odds Ratio (conditional MLE)` beside it, which is a different estimator. Since 0.9.0 it is computed too, as **odds
ratio, conditional MLE**: the odds ratio at which the exposed cases expected from the margins equal those observed,
reported twice, with Fisher's exact interval and with the mid-P one. On Snow's people it is close to the cross product;
on a small table it is not: [[3,1],[1,3]] gives a cross product of 9 and a conditional MLE of 6.41 (0.21 to 626.24,
Fisher exact).

From *Reading what you get*:

**One scale difference, stated rather than reconciled.** That panel prints the risk difference as a
*percentage*. Snow's figure is `0.004093` here and `0.4093%` there — the same quantity on a
different scale, and the estimate says so where the number is, so nobody reads the two screens
side by side and concludes the implementations disagree.

From *The tests*:

Snow's smallest is 88.3.

From *The tests*:

Each test's label as the results panel prints it
(`Chi-square - uncorrected`, `Mid-p exact`, `Fisher exact`, …) travels in the receipt as `deduced`, as the estimates'
do.

From *The equation, as a note for your Methods section*:

**Why both forms.** A formula on its own restates a textbook. The same formula with your numbers
in it lets a reader check the arithmetic without rerunning anything, which is the thing a Methods
section is for.

From *The equation, as a note for your Methods section*:

A citation here is
read off a source or it is absent; none is written from memory, because a plausible-looking
reference is the kind of error a reader stops checking at.

From *What it will not do*:

- **It will not claim agreement with another package.** These are standard methods, named honestly, with
  labels deduced from a project built from a classic analysis package. A parity claim needs a parity suite nobody has
  written.

From *What it will not do*:

- **It will not check that the equation it prints is the one the source paper states.** The
  formulas in the note were read off this widget's own code, so they state what it computes. That
  the code matches Katz and Woolf is a different question, and the computations audit that would
  answer it is not written.

From *History, 2026-12-02 · The tests folded under the estimates (0.9.1)*:

Fisher's p is not promoted beside the estimates, as another engine does; the reasons are in
experiment 237.

From *History, 2026-11-19 · What to do is the application's, not the draft's (0.8.2)*:

Found by the target outputs
audit ([audit](../audits/target-outputs-audit.md)).
