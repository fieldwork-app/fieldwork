# Street network

_Created 2026-10-19 · Updated 2026-12-05_

**An input widget.** It supplies the streets that walking-distance work is measured along: a graph
of points joined by segments, each with a length.

## Five ways in

Choose one in **Configure…**. Under **Get the network**, the dialog then shows only what that way
needs: a download button, a read button, a file to choose, or an extract to read.

**Upload a network file.** A GraphML or JSON graph prepared elsewhere. It keeps its own extent.

**Download from OpenStreetMap.** The study area's bounds go to overpass-api.de, which is asked to
count what it would send before anything is sent, so an area past the limit is refused rather than
transferred and discarded. One request at a time, 60 seconds minimum between them plus 30 seconds
per megabyte received: the service is donated and the pause is the courtesy.

**Read an extract on this device.** A published `.osm.pbf` — Geofabrik's country files, or any
other OSM extract — chosen with the file picker. The file is read where it sits and is never copied
into this browser's storage; the study area's bounding box is applied while the extract is decoded,
so a country file yields one province's streets. Most countries have no province-level extract
published, which is the point: the same file serves every province and every workflow after the
first, and nothing is downloaded twice.

**An area across a border** needs one extract per country: choose both files at once. Each is read with every node
kept, the two are joined where they share OpenStreetMap nodes at the border, and the chains between junctions are then
collapsed. Central Equatoria and Ituri, from South Sudan's and the DRC's files, read in 32 seconds in Chromium and
gave 132,728 junctions.

**A continent's extract** is read a block at a time, so its size is not what stops it: Africa's 7.98 GB, over the box
of Haut-Uélé, Ituri, Western and Central Equatoria, gave 254,499 junctions for driving in 229 seconds in Chromium.
Walking over that box is too large for the street engine to build at once. It is then built with every node kept and
its chains collapsed by Fieldwork, or, where that is too large too, in parts joined where they share OpenStreetMap
nodes: 623,275 junctions in 327 seconds. Built that way, nearby junctions are not merged as the engine merges them, and
the network's source says so. A network this size takes a few hundred megabytes of the browser's storage.

**Read Overture Maps transportation.** Overture's roads for the study area and its margin, read from
Overture's files on Amazon S3. Its catalogue at stac.overturemaps.org says which files cover the
area, and only their parts that do are read: over Bunia, one file of 128, 12 MB, about six seconds.
A junction is wherever Overture places one, and walking and driving keep the same road classes and
obey the same access and one-way rules as an OpenStreetMap download. Overture's roads are
OpenStreetMap's and, in some countries, other sources' as well; the Result says which, segment by
segment. ODbL.

**Read Microsoft's road detections on this device.** Roads Microsoft detected in satellite imagery,
published as one file per region of the world. Download the region's .zip once and choose it, or
the .tsv inside; it is read where it sits. Roads are joined where they meet. A detected road has
no class, access, name or direction, so walking and driving read the same roads, both ways. ODbL.

The travel mode belongs to every way but a file. Walking keeps footways, paths and steps; driving keeps roads
and honours vehicle one-ways. At the scale of a province the choice decides how much there is to
read; at the scale of a district it decides what the question means. An acquired ADM1 or ADM0 study
area defaults to driving, because nobody walks across a province.

## What it does

It gives the workflow a walkable street network, either downloaded from OpenStreetMap for your
study area or uploaded from a file you prepared elsewhere.

A downloaded network keeps the ways people can walk on — residential streets, footways, paths,
steps, tracks, service roads and the ordinary road classes — and leaves out anything tagged as
closed to pedestrians. Each way becomes a run of segments between the points it was drawn with.
Each street's length is measured on the WGS84 ellipsoid, as every distance in Fieldwork is. A file's lengths are kept as
the file gives them.

**Graph limit.** The limit counts every point in the graph, including each bend a street was drawn
with, not only the places two streets meet. A town can hold three points for every real
intersection and a road following a coastline can hold seventeen, so the same limit allows very
different amounts of street in different places. The download size allowed follows this number, so
raising it raises what can be fetched.

## What you connect

It takes an `area` — the study area that says where to download — and emits a `network`, which the
isochrone, the junction reachability step, the corridor and the snapping step all accept. A map can
draw one directly.

## How to use it

1. Connect a **Study area**, then select the Street network step.
2. In **Configure…**, choose where the network comes from, the travel mode, the margin around the
   study area and, for a download, the pause between requests and the graph limit. Apply.
3. Under **Get the network**, press **Check endpoint status** if you want to know what the servers
   can do right now: it reports free slots and, when there are none, when the next one frees.
4. Press **Download OSM network**, or choose the file or extract. This is a separate action —
   running the workflow does not start a download.
5. Apply. What was downloaded or read is kept on the step only then; Cancel leaves the step as it was.
6. If the area is large or the streets dense, raise the graph limit in **Configure…** and download
   again.

Downloads are paced: one at a time, with a pause afterwards that grows with the size of what you
received. A busy server is waited for rather than treated as a failure. A network you have already
downloaded is kept, so asking the same question again costs no request at all.

## What it will not do

It does not download while you run the workflow. Acquisition is always something you ask for.

An area too large for one request is asked for in several, automatically. The single request is
tried first; if the service's own count says it will not fit, the panel says so — *"Too much for
one request — working out how many parts it takes"* — and then works through the tiles, reporting
each. The grid comes from that count, so a dense city is divided more finely than an empty
district of the same size, and a sparse area is still one request. Tiles overlap by the download
margin so a street crossing a seam keeps both ends, and parts of the grid that miss your study
area are never requested at all. **Stop** ends the whole sequence, and the pause earned is charged
once for the total rather than once per part.

Whatever route it took, the result is clipped to your **study area polygon**, not to the box
around it. A junction outside the outline is not in the network unless it falls within your
download margin, which is fetched on purpose so journeys near the border still work; a road is
cut at the border rather than trailing beyond it. The widget records how many junctions and segments that removed.

It does not stop a download that is arriving. A request that never begins to answer is given three
minutes, which is a limit on waiting, not on downloading. Once the first bytes arrive there is a
download in progress and no clock ends it, however long it takes: press **Stop** when you want to
give up, and the panel says how much had arrived and that none of it was kept. While it runs the panel shows how much has
arrived and how fast, averaged over the last few seconds, so a transfer in trouble reads as a
falling number rather than a frozen one. If it goes quiet for ninety seconds the panel says that
too, with how much had arrived, and keeps waiting for you to decide.

It does not offer to hand-edit a large graph. The **Edit bounded network JSON** box is for the
kind of network a person writes or fixes by hand — the Soho graph is about 28 KB. Above 20,000
nodes-plus-edges it is not offered, and the panel says so. Serialising a province into that box
cost 41.8 MB of pretty-printed JSON and 59.7 MB again after escaping, rebuilt every time the panel
redrew, which was enough to kill the browser tab while nothing was being done. The file input
beside it stays, so a large graph can still be replaced by a small one, and nothing about the
graph itself changes: it is held, drawn, run and exported at any size. The limit is declared as
the cap `json-editor-elements`, queryable in the ontology like the rest.

It does not guess your area. Without a connected study area there is nothing to bound the request.

It downloads one travel mode at a time. Choose walking or driving before you download, because the
two are different graphs and not two labels on one:

| | Walking keeps | Driving keeps |
| --- | --- | --- |
| Footways, paths, steps, pedestrian ways, cycleways, bridleways, tracks | yes | no |
| Motorways and their slip roads | no | yes |
| Trunk roads and ordinary streets — residential, unclassified, tertiary to primary | yes | yes |
| One-way restrictions it obeys | the ones that apply on foot | vehicle one-ways, and roundabouts |

These are OSMnx's walk and drive filters, and they are the same whichever way the network comes in.

A saved graph keeps the mode it was downloaded for, and the widget says which. To change mode,
change it here and download again: the new graph replaces the old one. A widget further down the
workflow that asks for a mode this graph cannot carry refuses the run and says so, rather than
reporting minutes for a journey the streets do not support.

Distances along it are distances on those streets, and a network downloaded today describes the
streets today, not the streets of whatever period your data comes from.

Before anything large is downloaded, the widget asks the service **how much is there**. Overpass
answers that question directly, and an area holding more street data than this widget can take is
refused with the number — after one cheap request rather than after several large ones that fail.
An area so large that the service will not even count it is refused the same way, because that is
what a public instance says when an area is beyond what it will process.

A saved network is kept beside the workflow rather than inside it, in the larger store your
browser offers, so the size of a graph is no longer limited by what a workflow may hold. If that
store is unavailable — private browsing, for instance — the application says "small store only"
when it saves, and a large network may then be refused.

A driving graph carries no speed limits, no junction delay and no congestion. Travel time over it
is one speed applied to every street, which is the same model walking uses and a weaker one for a
car.

## Worked examples that use it

**John Snow: who lived within a walk of the pump?**, in the 1854 Cholera Outbreak in London project, uses a prepared
Soho network to draw what each pump could be reached from on foot.

**Street networks: three sources, and routes across a border** reads walking networks over Bunia and Goma from Geofabrik, Overture Maps and Microsoft's road detections, and
driving networks over Ituri and North Kivu, and over Central Equatoria and Ituri from two countries' extracts joined at
the border.

## History

### 2026-12-05 · An extract read in pieces (0.16.1)

A published extract was loaded whole and had to fit the street engine's 4 GB, so Africa's 7.98 GB extract could not be
read over any study area. It is now read a block at a time where it sits, and only the roads with a node in the study
area's box, with those nodes, go to the engine, which builds the same network from them. A network too large for the
engine at once is built with every node kept, in parts where needed, and joined. A failure names the file and its
size.

### 2026-12-04 · Overture Maps and Microsoft's road detections (0.16.0)

Two more ways in: Overture Maps transportation, read by range for the study area, and Microsoft's road detections,
a file on this device. Measured against a Geofabrik extract over Bunia, Goma and Djugu in
[the Overture audit](../audits/overture-maps-themes.md).

Walking is now OSMnx's walk filter for every way in, as it already was for an extract: trunk roads, cycleways and
bridleways are walked over Overpass and Overture too. The Result gives the network's junctions where three or more
streets meet, its dead ends, and how much of it is in its largest connected part.

More than one extract can be read for an area across a border, one per country, joined at the border. A study area of
several parts is clipped to all of them together: parts that overlapped had cut out the streets where they met.

### 2026-12-04 · An extract is read without a second copy (0.15.1)

Reading an extract on this device copied it before handing it to the worker, so it was held twice while it was read.
It is handed over as it is.

### 2026-12-03 · Getting the network in Configure… (0.15.0)

The download, the endpoint check, the extract and the file, with its editor, moved from the panel into
**Configure…**, under **Get the network**. The panel holds the sentence, **Configure…** and the Result.
What is downloaded or read is kept on **Apply**. The extract links open the region's page at
download.geofabrik.de, since its file addresses now redirect over plain http, which the browser blocks.

### 2026-11-23 · On the standard (0.14.0)

Moved off the old panel to the standard Inspector: one sentence of what it holds and where it comes
from, the download, file or extract that way needs, and **Configure…** for every setting. The Result
gives the junctions and streets held, the picture of them and where they came from.

---

*How this widget is built, and the decisions behind it: [docs/widget-specs/network_input.md](../widget-specs/network_input.md).*
