# Audit — what Overture Maps could add to Fieldwork's widgets

_Created 2026-12-04 · Updated 2026-12-04_

_Created 2026-12-04_

Asked by the practitioner on 2026-11-30: *"let's conduct an exhaustive audit for how Overture Maps can enhance various FW
widgets"*. On 2026-12-04 they approved reading over one study area ("Yes, one study area") and downloading Microsoft's
Middle Africa road detections ("Yes, Middle Africa"). Everything below was measured on 2026-12-04, from release
2026-11-18.0, on this laptop, unless a row says otherwise. Nothing from Overture was downloaded whole: every read was
a range request.

**The study area.** A box over Bunia, Ituri, DRC: 30.20 to 30.30 E, 1.52 to 1.62 N, about 11 by 11 km. For street
networks, the geoBoundaries outlines of Bunia, Goma and Djugu (COD ADM2, gbOpen).

## How a browser reads Overture

Overture publishes each type as GeoParquet files on Amazon S3 (`overturemaps-us-west-2`). The bucket answers a ranged
`GET` from any origin (`Access-Control-Allow-Origin: *`, `Access-Control-Allow-Headers: range`). Beside the files is a
STAC catalogue at `stac.overturemaps.org`, also open to any origin:

- the root names the latest release;
- each type's collection lists every file's extent, in the order of its item links. Checked for segment (128 files),
  connector (32) and place (16): every extent matched its item's;
- each item names its file and size.

So a study area is read in four steps:

1. The collection, 5 to 29 kB.
2. The items whose extent meets the area, about 1 kB each.
3. Those files' footers, 0.5 to 2 MB each.
4. The row groups whose `bbox` statistics meet the area.

`src/overture-stac.ts` does the first three. Without the catalogue every footer had to be read. For road segments that
is 128 footers at about 2 MB each. Read all at once, segments failed at 27.9 MB, places at 32.9 MB, and connectors
went past the 60 MB this audit allowed itself.

## Each type over Bunia

Footer, rows and time are for the files and row groups that meet the box. Rows read are the whole row groups; inside is
the records whose own bbox meets the box. Licences are as each record's `sources` names them, tallied over the records
inside.

| Theme / type | Files in release | Files meeting | Footer MB | Row groups meeting / in those files | Rows read | Inside | Rows MB | Read s | Sources and licences inside |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| places / place | 16 | 1 | 1.61 | 1 / 256 | 21,993 | 73 | 0.83 | 0.2 | Overture's own, Meta and Uberall; CDLA-Permissive-2.0 |
| buildings / building | 512 | 1 | 0.63 | 6 / 128 | 231,603 | 187,339 | 8.13 | 4.6 | OpenStreetMap 171,238, Google Open Buildings 13,579, Microsoft ML Buildings 2,522; ODbL-1.0 |
| buildings / building_part | 1 | 1 | 1.56 | 1 / 256 | 13,423 | 0 | 0.50 | 0.3 | none |
| transportation / segment | 128 | 1 | 1.97 | 2 / 128 | 44,836 | 16,926 | 1.67 | 0.6 | OpenStreetMap; ODbL-1.0 |
| transportation / connector | 32 | 1 | 0.52 | 1 / 256 | 46,974 | 16,189 | 1.84 | 0.5 | OpenStreetMap; ODbL-1.0 |
| divisions / division | 1 | 1 | 1.47 | 1 / 256 | 19,689 | 87 | 0.80 | 0.2 | OpenStreetMap 86; Esri Community Maps 1 and geoBoundaries 1, CC-BY-4.0 |
| divisions / division_area | 8 | 3 | 1.57 | 8 / 192 | 17,073 | 69 | 0.67 | 1.5 | OpenStreetMap 66; Esri Community Maps 8 and geoBoundaries 3, CC-BY-4.0 |
| divisions / division_boundary | 1 | 1 | 0.52 | 2 / 64 | 2,668 | 5 | 0.11 | 0.5 | OpenStreetMap 2; geoBoundaries 3, CC-BY-4.0 |
| addresses / address | 64 | 0 | 0 | — | — | — | — | — | no file covers the DRC |
| base / land | 64 | 2 | 1.13 | 5 / 192 | 58,948 | 86 | 2.31 | 1.7 | OpenStreetMap; ODbL-1.0 |
| base / land_cover | 128 | 3 | 1.57 | 3 / 384 | 22,850 | 166 | 0.89 | 0.9 | ESA WorldCover; CC-BY-4.0 |
| base / land_use | 32 | 3 | 1.83 | 3 / 384 | 46,710 | 225 | 1.90 | 1.2 | OpenStreetMap; ODbL-1.0 |
| base / water | 32 | 1 | 0.56 | 2 / 128 | 30,426 | 520 | 1.24 | 0.6 | OpenStreetMap; ODbL-1.0 |
| base / infrastructure | 16 | 1 | 1.25 | 1 / 256 | 38,186 | 422 | 1.50 | 0.7 | OpenStreetMap; ODbL-1.0 |
| base / bathymetry | 1 | 1 | 0.52 | 1 / 16 | 23,353 | 0 | 0.54 | 0.9 | none |

Read with two columns, `id` and `bbox`. A reader taking geometry and attributes reads more:

- Street network's segments: 12.3 MB for the same box, the same file and row groups.
- Buildings: 8 MB for `id` and `bbox` alone.

## What each type could serve

| Type | Widget it could serve | What it would add | Licence it brings | Standing |
| --- | --- | --- | --- | --- |
| place | Find health facilities | Already its third source | CDLA-Permissive-2.0, not share-alike | **Changed in 0.215:** files chosen from the catalogue (below) |
| segment, connector | Street network | A way in that needs no Overpass pause and no file by hand; junctions as published | ODbL-1.0 | **Built in 0.215** (below) |
| building | Polygon layer; Sample a raster's areas | Footprints that combine OpenStreetMap with Google's and Microsoft's detections, each record naming its source | ODbL-1.0 | Not built. Over Bunia, 91% of footprints are OpenStreetMap's |
| division_area | Study area | Outlines with names in many languages | ODbL-1.0 and CC-BY-4.0 mixed, per record | Not built. Study area reads geoBoundaries already, and Overture carries geoBoundaries records too |
| land_use, water, land | Polygon layer (OSM areas) | The same OpenStreetMap areas, read by range without an extract | ODbL-1.0 | Not built. Polygon layer reads them from an extract already |
| land_cover | Sample a raster's areas | ESA WorldCover as polygons | CC-BY-4.0 | Not built. A raster serves the same question |
| infrastructure | Polygon layer, Point layer | Towers, bridges, power and the like from OpenStreetMap | ODbL-1.0 | Not built |
| address | a geocoder | None for the DRC | varies by source | Not built; no coverage over the study area |
| bathymetry | none at present | — | — | — |

## Places: the catalogue, not every footer

Find health facilities read every places footer at once to learn which files held the study area. It now reads the
files the catalogue names, one footer at a time. Over the Bunia box:

| | Files read | Bytes | Requests | Time | Runs |
| --- | --- | --- | --- | --- | --- |
| Before | 16 | 44.08 MB | 52 | 8.0 to 12.2 s | four runs; a fifth failed, "fetch failed" |
| After | 1 | 2.85 MB | 7 | 2.7 to 2.9 s | three runs |

The same 21,993 rows were read and the same place kept. Recorded in the
[gains audit](efficiency-and-effectiveness-gains.md).

## Transportation as a street network

`src/overture-network.ts` reads the segments that meet the study area's extent, with its margin. It builds the graph the
way the extract does:

- a junction at each of Overture's connectors;
- one edge between consecutive connectors, its length along the line on WGS84;
- an edge kept where any point of it lies in the study area.

The connector type is not read. Each segment lists its connectors and where they lie along it, and a connector is put
at the vertex nearest its place.

**How the travel modes are read.** Overture's road classes are OpenStreetMap's `highway` values, so the walking and
driving filters' class lists apply as they are. A link (`primary_link`) is the subclass `link` of its road's class.
`unknown` is OpenStreetMap's `road`, which driving keeps, as OSMnx does.

Access rules are read as the filters read OSM tags:

- Overture's modes for the walker are `foot`; for the driver, `vehicle`, `motor_vehicle` and `car`. A rule naming no
  mode binds every mode.
- A denial for the mode closes a stretch. A permission naming the mode reopens a stretch that a general denial closed.
- "Allowed when recognized as private" closes a stretch, as `access=private` does.
- A rule with a time (`during`) closes the stretch, as the filters drop `:conditional` ways.
- Rules for lorries, vehicle sizes, or customers and destinations (`using`) are not applied.
- A stretch flagged under construction is left out.
- A one-way rule naming no mode binds a driver and not a walker. Overture writes OpenStreetMap's vehicle `oneway` that
  way (45 segments over Bunia), and the walking filter does not take a vehicle one-way as a walker's.
- A rule scoped to part of a segment (`between`) applies to the stretches it overlaps.

**Cost.** Over the Bunia box, walking:

- 1 file of 128, 12.3 MB in all, 5.6 s in Node;
- in Chromium from a local server, 5.8 s and 342 MB of JavaScript heap at the end;
- the same graph both ways: 16,091 junctions, 42,760 directed streets.

Over Djugu's 9,206 km², driving: 60.2 MB and 30.6 s.

## Microsoft's roads

Microsoft's road detections are published by region as one zipped TSV under ODbL 1.0
([microsoft/RoadDetections](https://github.com/microsoft/RoadDetections), drop of 2025-04-28). Each line is a country's
alpha-3 code and a GeoJSON LineString with an estimated `WidthMeters`. Microsoft describes them as detected in Bing Maps
imagery by a neural network, then joined into a network.

Middle Africa, downloaded (approved) to `data-downloads/microsoft-roads/`, outside the repository:

- 114,804,145 bytes, sha256 `9078f807…5378380`;
- one file inside, `Middle_Africa.tsv`, 494,290,066 bytes;
- 1,703,062 roads: COD 489,997, AGO 413,340, TCD 308,758, CMR 295,537, COG 110,413, GAB 38,102, CAF 30,657,
  GNQ 14,495, STP 1,763;
- the longest road spans 0.61°, and 1,178 span more than 0.1°.

**They meet at shared vertices.** Over the Bunia box, 8,798 roads:

- 16,172 of their 17,596 ends lie exactly on a vertex of another road;
- 23 more lie within 5 m of another road, and 9 more within 15 m;
- the other 1,392 are ends with no road within 15 m.

So `src/road-detections.ts` makes a junction where two roads share a vertex or one ends, and collapses each chain
between junctions into one edge, as the extract does. The whole region file streams through in 3.6 s in Node; 1.7
million rows are parsed, each road kept by its own extent. A road names no class, access, name or direction, so walking
and driving read the same graph, both ways.

## The three side by side

Each area is the geoBoundaries outline, with no margin:

- the Geofabrik extract is `drc.osm.pbf`, 416 MB, downloaded 2026-10-22;
- Overture is release 2026-11-18.0, whose OpenStreetMap is of 2026-11-07;
- Microsoft is the 2025-04-28 drop.

Kilometres count each street once. Junctions are where three or more streets meet, because the extract drops junctions
joining only two and Overture keeps them, so all junctions are not comparable. "Largest part" is the share of the
length in the largest connected part.

| Area | Source | Mode | km of road | Junctions of 3+ | Parts | Largest part | Read |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Bunia, 77 km² | Geofabrik | walking | 1,216.5 | 9,196 | 34 | 99.5% | 26.5 s, the 416 MB extract |
| | Overture | walking | 1,239.5 | 9,244 | 30 | 99.1% | 12.3 MB, 5.3 s |
| | Geofabrik | driving | 919.6 | 5,642 | 37 | 99.1% | 24.2 s |
| | Overture | driving | 938.4 | 5,728 | 32 | 98.6% | 12.3 MB, 4.9 s |
| | Microsoft | either | 763.8 | 4,116 | 76 | 98.0% | 3.6 s, the 115 MB zip |
| Goma, 45 km² | Geofabrik | walking | 779.8 | 5,519 | 17 | 98.5% | 26.7 s |
| | Overture | walking | 805.9 | 5,751 | 15 | 99.6% | 28.9 MB, 8.2 s |
| | Geofabrik | driving | 701.1 | 4,574 | 10 | 98.7% | 24.2 s |
| | Overture | driving | 734.8 | 4,818 | 8 | 99.9% | 28.9 MB, 8.9 s |
| | Microsoft | either | 746.7 | 4,776 | 46 | 99.0% | 3.7 s |
| Djugu, 9,206 km² | Geofabrik | driving | 5,329.8 | 6,479 | 163 | 94.3% | 26.2 s |
| | Overture | driving | 5,399.1 | 6,318 | 156 | 93.7% | 60.2 MB, 30.6 s |
| | Microsoft | either | 2,426.9 | 1,694 | 1,179 | 17.9% | 4.0 s |

**What it shows:**

- **Overture echoes the extract.** Over all three areas Overture's roads are OpenStreetMap's, except 7 TomTom segments
  in Goma. Its OpenStreetMap is newer by about two weeks, and it has 1% to 5% more road.
- **In the two towns, Microsoft found less road than OpenStreetMap holds, or about as much.** In Bunia, 764 km against
  920 km of driving road; in Goma, 747 km against 701 km.
- **In rural Djugu Microsoft found less than half the road, in pieces.** 2,427 km against 5,330 km, in 1,179 parts, the
  largest holding 18% of its length. As read here, it cannot carry a journey across Djugu.
- **The premise is not borne out.** The premise was that OpenStreetMap is thin in Ituri and imagery could fill it. In
  these three areas OpenStreetMap is the fuller source.

Side by side shows where the sources differ; it does not say which is right. Neither total is checked against the
ground.

**A 30-minute walk from each town's hospital, by source** (Network isochrone at 75 m a minute, bands of 10, 20 and 30
minutes; hospitals from OpenStreetMap, since Overture Places has none in Bunia):

- **Bunia:** all three reach across the town. Microsoft's catchment is shaped by its fewer streets.
- **Goma, Hôpital Général de Référence du Nord Kivu:** the extract's catchment reaches across the town. Overture's and
  Microsoft's were specks. Each source's junction nearest the hospital was in a part of two junctions not joined to the
  rest: Overture's at 49 m, Microsoft's at 8 m.
- **Overture's was a filter, not the data.** Its junction is the extract's, a service road 24 m long that meets the
  trunk road. The extract walks the trunk road; Overture walking left it out. The extract is read by Graphways, whose
  walking filter is OSMnx's; Overpass and Overture walked a list of fifteen highway values without trunk roads, their
  links, cycleways, bridleways or `road`. Since Street network 0.16.0 every way in walks OSMnx's filter, and Goma's
  Overture walking network went from 37 parts to 15, its largest part from 97.3% of the length to 99.6%. The row above
  is after the change; Bunia's did not change.
- **Microsoft's is the data.** Its roads have no class, so no filter dropped anything; the stub detected at the
  hospital does not meet a detected road.

Network isochrone 0.9.0 now names a site snapped to a part not joined to the largest, so a speck says why.

## Not established

- **Where OpenStreetMap is thin.** Other places may be, and Microsoft's roads may add there what is missing. Nothing
  here shows where; buffer completeness, both ways, would.
- **How much of Microsoft's network overlaps OpenStreetMap's.** Matching streets was not done.
- **Microsoft's roads ending within a few metres of each other.** These are left unjoined. 32 ends over Bunia lie
  within 15 m of another road and not on it.
- **Overture over another country.** Where TomTom or authoritative data is merged in, a stretch's rules may read
  differently. Only the DRC was read.
- **Memory over a province.** For Djugu the Node process peaked at 2.6 GB, holding the 416 MB extract and all three
  networks. A browser tab was measured over the Bunia box only.
- **Addresses, building parts and bathymetry** had nothing over Bunia to measure.
