# Street network

_Created 2026-10-19 · Updated 2026-12-28_

**An input widget.** It supplies the streets that walking-distance work is measured along: a graph
of points joined by segments, each with a length.

## Six ways in

Choose one in **Configure…**. Under **Get the network**, the dialog then shows only what that way
needs: a download button, a read button, a file to choose, or an extract to read.

**Upload a network file.** A GraphML or JSON graph prepared elsewhere. It keeps its own extent.

**Download from OpenStreetMap.** The study area's bounds go to overpass-api.de. The service is asked
how much there is before anything is sent, and an area past the limit is refused. Requests go one at
a time, at least 60 seconds apart, plus 30 seconds for each megabyte received.

**Read an extract on this device.** A published `.osm.pbf` — a Geofabrik country, region or
continent file, or any other OpenStreetMap extract — chosen with the file picker. It is read where it
sits and is not copied into the browser's storage; only the streets in the study area are kept. One
country file serves every province in it.

**An area across a border:** choose one extract per country, all at once. They are joined where
their roads meet.

**A large file or a large area.** A network too large
to build at once is built in parts and joined, and its source says so. A large network can take
hundreds of megabytes of the browser's storage, more than a private window allows.

**Read Overture Maps transportation.** Overture's roads for the study area and its margin, read from
Overture's files on Amazon S3. Its catalogue at stac.overturemaps.org says which files cover the
area, and only their parts that do are read.
A junction is wherever Overture places one, and walking and driving keep the same road classes and
obey the same access and one-way rules as an OpenStreetMap download. Overture's roads are
OpenStreetMap's and, in some countries, other sources' as well; the Result says which, segment by
segment. ODbL.

**Read Microsoft's road detections on this device.** Roads Microsoft detected in satellite imagery,
published as one file per region of the world. Download the region's .zip once and choose it, or
the .tsv inside; it is read where it sits. Roads are joined where they meet. A detected road has
no class, access, name or direction, so walking and driving read the same roads, both ways. ODbL.

**Build it from a line layer.** Connect a **Line layer** to the step's **lines** input: a river, a ferry crossing or
a track drawn from what someone knows. Each bend of a line is a junction, and lines join only where they share a
point, as published river reaches do at their ends. Two lines that only come close stay apart. The network is built
each time the workflow runs, so a line redrawn upstream changes it. It has no travel mode. After a run, **Result**
shows the network it built.

**Save the network to this device.** Once a network is on the step, **Save the network to this device**, under
Result, writes it to a file on your computer. Choose that file under **A GraphML or JSON file**, in this workflow or
another, and the network comes back with the sources it was read from, without reading Overture, an extract or
OpenStreetMap again.

The travel mode belongs to every way but a file and a line layer. Walking keeps footways, paths and steps; driving keeps roads
and honours vehicle one-ways. A study area that is a province or a country (ADM1 or ADM0) starts on driving.

## What it does

It gives the workflow a walkable street network, either downloaded from OpenStreetMap for your
study area or uploaded from a file you prepared elsewhere.

A downloaded network keeps the ways people can walk on — residential streets, footways, paths,
steps, tracks, service roads and the ordinary road classes — and leaves out anything tagged as
closed to pedestrians. Each way becomes a run of segments between the points it was drawn with.
Each street's length is measured on the WGS84 ellipsoid, as every distance in Fieldwork is. A file's lengths are kept as
the file gives them.

**Graph limit.** The limit counts every point in the graph, including each bend a street was drawn
with, not only the places two streets meet. It sets how much one request to OpenStreetMap may carry, and a larger
area is downloaded in more requests. It has no upper bound, and it does not limit a file you choose.

**A very large file.** A file is read whole, and a browser can hold only so much text at once: in Chromium, a file of
up to 536,870,888 bytes. A larger file is not read, and the panel says so with its size. Save the network in smaller
areas, or read the area from a published `.osm.pbf` extract, which is read in pieces.

## What you connect

It takes an `area` — the study area that says where to download — or, built from a line layer, `lines`, and emits
a `network`, which the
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
kind of network a person writes or fixes by hand. Above 20,000
nodes-plus-edges it is not offered, and the panel says so. The file input beside it stays, so a
large graph can still be replaced by a small one; the graph itself is held, drawn, run and exported
at any size.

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

### 2026-12-29 · Lines widened faster, their arcs finer (0.20.1)

**Changed:** the margin around a study area reaching more than 100 km, which an extract is clipped to, is widened in the kernel, faster, with its rounded ends cut twice as finely.

### 2026-12-29 · No upper bound on the graph limit or a file (0.20.0)

**Changed:**

- The graph limit has no upper bound. It stopped at 1,000,000 junctions.
- A GraphML or JSON file is read whatever its size. It was refused when it was larger than the graph limit allowed.
- OpenStreetMap is asked to spend up to 180 seconds on a query, where it was asked for 25.

**Fixed:** a file too long for the browser to read says so, with its size. It failed as "Unexpected end of JSON input".

### 2026-12-27 · An edited network of any size is used (0.19.2)

**Changed:** **Use these edits** reads the network JSON whatever its length, where it stopped at 2 MB. The edit box is
still offered only for a network of up to 20,000 junctions and streets.

### 2026-12-21 · Only a network that is fetched needs a connection (0.19.1)

A step waiting for a street network is reported as needing a connection only where the network comes from a service:
**Download from OpenStreetMap** or **Overture Maps**. A GraphML or JSON file, a published `.osm.pbf` extract and
Microsoft's road detections are files you choose on this device, and each was reported as not downloaded yet.

### 2026-12-14 · Signals reach the engine from every extract (0.19.0)

**Fixed:** reading an extract in pieces kept each node and dropped its tags, so a traffic signal delayed nobody in any
file read. Signals now keep their tags. Where junctions within 5 m are merged, a road's metres at a posted speed are
rescaled with its length.

### 2026-12-13 · Driving times on each road (0.19.0)

**Added:** a network read from an extract for driving keeps each road's driving time, at the speed for its class or
the speed posted on it, and its class. **Measure distance** adds the times along a route. A network saved before
2026-12-13 has no times: read it again from its extract.

**Fixed:** a traffic signal adds 2 seconds to each road entering it, in the direction OpenStreetMap says. Before, no
signal added any time.

**Changed:** read for driving from an extract, a junction is kept wherever a road's class or its speed changes, so each
road between junctions has one speed. A driving network keeps private roads, rest areas and service areas, and
Configure… says so.

### 2026-12-11 · An area's parts unioned in the kernel (0.18.3)

**Changed:** an area's overlapping parts are unioned in the kernel, where polyclip-ts did it, before the streets inside
it are kept.

**Fixed:** a buffer that leaves nothing gives no shape, where it gave a polygon with an empty ring. A line or area across
180° is widened about its own middle, where it had been widened about the far side of the Earth.

**Fixed:** a polygon with a coordinate that is not a number is refused by name, where it stopped the kernel; a hole
whose outer ring is too small to be one is dropped with it.

### 2026-12-11 · The extract's margin is measured on the ellipsoid (0.18.2)

The margin a study area is widened by before streets are read from an extract is measured on the WGS84 ellipsoid rather than a sphere.

### 2026-12-11 · The largest part has the most junctions (0.18.1)

The share of the street length in the largest connected part is now the share of the part with the most junctions.
It was the share of the part with the longest streets, which could be another part.

### 2026-12-06 · An extract keeps the margin; a network from a line layer (0.18.0)

A network read from an extract keeps the roads within the margin around the study area on every side, as a download
does. It had kept only those inside the outline, so a bridge over a river the outline leaves out was cut.

A network can be built from a connected line layer, so a distance can follow a river or a ferry crossing. After a run,
**Result** shows the network it built.

### 2026-12-05 · Large extracts (0.17.0)

An extract of any size can be read, a continent's included. A network too large to build at once is built in parts and
joined. A failure names the file and its size.

**Save the network to this device** writes the step's network to a file, which a file read brings back with its sources.

### 2026-12-04 · Overture Maps and Microsoft's road detections (0.16.0)

Two more ways in: Overture Maps transportation and Microsoft's road detections. Walking keeps the same roads whichever
way the network comes in. The Result gives the network's junctions where three or more streets meet, its dead ends,
and how much of it is in its largest connected part.

Several extracts, one per country, can be read for an area across a border. A study area of several parts is clipped
to all of them together.

### 2026-12-04 · An extract is read without a second copy (0.15.1)

Reading an extract on this device takes less memory.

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
