# 243 · Routes over water, from local knowledge

_Created 2026-12-05 · Updated 2026-12-05_

**Status:** asked. Nothing is built. In 0.217, its trials as workflows in the street networks worked example. The design questions at the end are the practitioner's.

## The question

Can someone who knows a place plot a journey that crosses water (a ferry across a lake, a boat along a river) from one
point to another, and get a distance and a time Fieldwork can compute with, using Fieldwork's own widgets? And where
the water is crossed by routes no dataset holds, can what people know stand in for the dataset?

The practitioner, 2026-12-05, in order:

- *"I am also thinking that pushpins can be used to create routes. Pairs of pushpins are start and end or origin and
  destination route pairs."*
- *"The use of pushpins is for quick prototyping and exploration, and will be useful when local knowledge is available
  but no dataset exists."*
- *"For the Kibali gold mine, someone said there were cases in a gold mine in a certain location, so we looked up that
  location on satellite imagery and found it as described from local knowledge."*
- *"For example on Lake Albert, there may be ferries with routes on a transport database (e.g., the African Transport
  Database I shared earlier) but maybe not. But local knowledge may reveal there are ferry routes from DRC to Uganda
  across the lake. That is what the push pin is good for also, marking two points across a body of water."*
- *"I think it also needs creativity. How to combine waterway routes with street networks using just fieldwork
  widgets"*
- *"We can in fact add this as a workflow in our street network worked example."*
- *"Ferry time can be local knowledge, and likely the case."*
- *"It could also be that waterways have informal transport routes, known only to local folk as local knowledge, not
  found in a data set. Someone with fieldwork should be able to use a river pathway to plot a route from one point of
  a river to another. I am not sure if we can do this in fieldwork but it would be valuable."*
- *"What about Hydrosheds?"*
- *"We can convert waterways to routes."*
- *"It's also an experiment of sorts"*

## What exists (inventory, by input and output)

| What | Holds | For this |
| --- | --- | --- |
| Points, **Place pushpins on map** | one row per pin; **Add a form field** puts the same question on every pin | the landings, confirmed on imagery; a pin's fields can hold `pair`, `role` and a reported crossing time |
| **Lines** | lines from GPX, KML, GeoJSON or drawn on the map, in order, with their lengths | a river route drawn from a description, or a phone's GPX track of the trip |
| **Street network** | a network of junctions and links, from OpenStreetMap, an extract, Overture, road detections or a file | the road legs; it keeps roads only |
| **Measure distance** | each point's nearest candidate, straight or along a network, with the route, D1, D2, D3 and minutes | each leg; straight over the water, along the streets on land |
| **Relate**, **Derive value** | a join on a key; a value worked out per row | the legs joined at the landings and added up |
| **Map** | routes and lines over the network | the journey, every leg on one map |

## How it will be tried

Each trial is its own workflow in the street networks worked example (the practitioner, 2026-12-05: *"trials as
separate workflows"*). The crossings are those the reports found on 2026-12-05 (below):

1. **Kasenyi to Ntoroko, the documented crossing.** Bunia by road to Kasenyi, 55 to 60 km via Bogoro; Congolese wooden
   boats to Ntoroko, about 3 hours as reported; on by road in Uganda. The road legs along the streets, the crossing's
   distance straight over the water, its time as reported.
2. **Tchomia and the Kikuube landings, the crossings no dataset holds.** Informal crossings between Tchomia, Mahagi Port
   or Kasenyi and Nsonga, Sebagoro, Kyehoro or Buhuka; more than 24 landing sites used without screening, as Kikuube's
   district commissioner counted them. Pins only, each landing confirmed on imagery as the Kibali mine was.
3. **Wanseko to Panyimur, the scheduled ferry.** Within Uganda, not across the border: a timetabled crossing with a
   published time, to set against the reported ones.
4. **A river reach.** On the Semliki or the Albert Nile, three sources compared over the same water:
   - a route drawn in **Lines** from a description;
   - OpenStreetMap's mapped waterways;
   - HydroRIVERS (HydroSHEDS), checked first for its licence, files and size, nothing downloaded without asking.

   For each: does it reach both landings, how far it strays from the channel seen on imagery, how much of the water is
   there at all.

Relate and Derive value add each journey's legs, and Map draws them. A crossing time nobody has reported stays empty,
and so does the journey's total; no speed is assumed to fill it.

**The reports as authored notes** (the practitioner, 2026-12-05: *"we can write up the news and clipped reports as
'authored notes'"*). Each report a figure rests on is cited with a structured citation and written up in a human's
own words, answering *whose words* and *whose argument*; at most a short quotation where the wording matters, never
the article. A figure that came from a report cites its note, so a journey's time traces to a named source. The
example's README data notes list each report's citation and the facts it states, for whoever writes the notes.

**The reports found, 2026-12-05.** Search results read, nothing downloaded. Mostly news, some of it years old; times
and fares move with fuel prices and outbreaks.

*Kasenyi to Ntoroko, and the road from Bunia:*
- [The Cooperator: a $3.2m Ntoroko lakeport to boost trade between Uganda and DRC](https://thecooperator.news/a-3-2m-ntoroko-lakeport-constructed-to-boost-trade-between-uganda-and-drc/) (wooden boats, about 3 hours across)
- [NTV: Ntoroko fisherfolk acquire the first Uganda-owned cargo boat on Lake Albert](https://ntv.co.ug/news/national-news/ntoroko-fisherfolk-acquire-first-uganda-owned-cargo-boat-on-lake-albert)
- [Wikipedia: Bunia](https://en.wikipedia.org/wiki/Bunia) (Kasenyi's jetty and the road via Bogoro)
- [The EastAfrican: with roads and trade, Uganda seeks to build a bridge over DR Congo](https://www.theeastafrican.co.ke/tea/news/east-africa/with-roads-and-trade-uganda-build-a-bridge-over-the-congo-3587674)
- [TradeMark Africa: Kasenyi port infrastructure upgrade](https://trademarkafrica.com/projects/kasenyi-port-infrastructure-upgrade/)
- [Daily Monitor: soaring fuel prices force Ugandan fishermen to abandon lakes](https://www.monitor.co.ug/uganda/news/national/soaring-fuel-prices-force-ugandan-fishermen-to-abandon-lakes--5439188) (boats parked at Kasenyi and Kanara; the Kagadi–Ntoroko fare doubled)

*The informal crossings, and the landing sites as surveillance points:*
- [ACAPS: DRC Ebola outbreak](https://www.acaps.org/fileadmin/Data_Product/Main_media/20260522_ACAPS_DRC_-_Ebola_outbreak.pdf) (crossings through Kasenyi, Mahagi Port and Tchomia outside screening)
- [Daily Monitor: movement within Lake Albert under strict surveillance over Ebola](https://www.monitor.co.ug/uganda/news/national/movement-within-lake-albert-under-strict-surveillance-over-ebola-5464810)
- [Daily Monitor: how Uganda–DR Congo border districts are guarding against Ebola re-entry](https://www.monitor.co.ug/uganda/news/national/how-uganda-dr-congo-border-districts-are-guarding-against-ebola-re-entry-5546106)
- [Daily Monitor: Kagadi tightens Lake Albert border controls amid Congo surge](https://www.monitor.co.ug/uganda/news/national/ebola-threat-kagadi-tightens-lake-albert-border-controls-amid-congo-surge-5649690)
- [Daily Monitor: how border districts are fighting Ebola](https://www.monitor.co.ug/uganda/news/national/how-border-districts-are-fighting-ebola-5486116)
- [allAfrica: Kikuube intensifies surveillance, shuts border points with DRC](https://allafrica.com/stories/202605260464.html) (Nsonga, Sebigoro, Buhuka, Kyehoro; more than 24 illegal landing sites)
- [ReliefWeb: Ebola screening points to be established on Lake Albert shores](https://reliefweb.int/report/uganda/ebola-screening-points-be-established-lake-albert-shores) (5 to 8 boats a day, about 300 people, an earlier outbreak)
- [The Observer: Ebola case confirmed near Uganda border](https://observer.ug/news/headlines/58747-ebola-case-confirmed-near-uganda-border)
- [Research Square, preprint, not peer reviewed: cross-border transmission corridors of Ebola virus in the Great Lakes basin, 1976–2025](https://www.researchsquare.com/article/rs-6822625/v1)
- [Pacific Standard: Congolese refugees cross Lake Albert seeking safety in Uganda](https://psmag.com/news/viewfinder-congolese-refugees-cross-lake-albert/) (from Tchomia to Nsonga, 2018)
- [The Independent: Bunyoro leaders push for urgent demarcation of the Lake Albert boundary](https://www.independent.co.ug/bunyoro-leaders-push-for-urgent-demarcation-of-lake-albert-boundary/)

*Wanseko to Panyimur, the scheduled ferry:*
- [The Independent: resumption of the Wanseko–Panyimur ferry boosts business](https://www.independent.co.ug/resumption-of-wanseko-panyimur-ferry-boosts-business/) (12 nautical miles)
- [Wikipedia: Wanseko](https://en.wikipedia.org/wiki/Wanseko)
- [Wikipedia: Panyimur](https://en.wikipedia.org/wiki/Panyimur)
- [allAfrica: Nasasira launches Lake Albert ferry](https://allafrica.com/stories/200001180074.html) (2000; a round trip of 1.5 to 2 hours)
- [Daily Monitor: water transport growing as ferries double in 10 years](https://www.monitor.co.ug/uganda/special-reports/water-transport-growing-as-ferries-double-in-10-years-1773738)
- [Daily Monitor: works on Lake Albert ferry docking site near completion](https://www.monitor.co.ug/uganda/news/national/works-on-lake-albert-ferry-docking-site-near-completion-3975314)
- [Uganda Ministry of Works and Transport: ferries](https://infrastructure.go.ug/ferries/)

*The lake, and how OpenStreetMap maps a ferry:*
- [Wikipedia: Lake Albert](https://en.wikipedia.org/wiki/Lake_Albert_(Africa))
- [FAO: travel report to Lakes Edward, George and Albert](https://www.fao.org/4/ad157e/AD157E10.htm) (1990; Ntoroko's landings)
- [OpenStreetMap wiki: route=ferry](https://wiki.openstreetmap.org/wiki/Tag:route=ferry)

**What OpenStreetMap holds, 2026-12-05.** One Overpass query over the lake's box (30.0 to 31.6 E, 1.0 to 2.5 N; data
as of 2026-12-05 16:32 UTC) for ferry and boat routes, ferry terminals, harbours and slipways; the two lake ferries then
read whole from the OpenStreetMap API. Eleven features, none across the border:

- **Wanseko Ferry**, way 489540065: Wanseko to Panyimur, 13.5 km along the mapped line, each end a terminal with no
  name; no duration, operator or timetable; last edited 2019-06-06. The Independent gives the crossing as 12 nautical
  miles, 22 km: the two disagree, and which is the route as sailed is a question for the trial.
- **An unnamed ferry**, way 1273373324, about 200 m across a river near 1.030 N, 30.228 E, tagged only
  `note=ferry visible Bing 2024`: mapped in 2024 from imagery, as the Kibali mine was found. Which river, and who
  uses it, is to be checked on imagery.
- **Paraa Ferry** and two **Nile Boat Cruise** routes, on the Victoria Nile in Murchison Falls, outside the lake;
  four terminals there.

No Kasenyi to Ntoroko crossing, no Tchomia crossing and none of the Kikuube landings are mapped as ferries or
terminals, and no harbour or slipway is tagged anywhere on the lake. A route built on OpenStreetMap alone would find no
way across the border by water.

**What the African Transport Systems Database holds, 2026-12-05.** Colombo, Pant, Young et al., *Scientific Data*
13:166 (2026), [doi:10.1038/s41597-025-06483-7](https://www.nature.com/articles/s41597-025-06483-7); data on
[Zenodo, record 17861120](https://zenodo.org/records/17861120), the latest version, CC BY 4.0; code at
[nismod/Africa-transport-database](https://github.com/nismod/Africa-transport-database). Its inland waterways
(`africa_iww_network.gpkg`, 1.6 MB: 1,445 nodes, 1,463 links) and its links between modes (`africa_multimodal.gpkg`,
2.4 MB) were downloaded with the practitioner's leave and read over the lake's box (29.9 to 31.7 E, 0.9 to 2.6 N):

- **Two ports on the lake, both on the DR Congo shore:** Port de Kasenyi (1.391 N, 30.442 E) and Mahagi port
  (2.142 N, 31.240 E). Both are recorded as *Republic of Congo*, COG, not the DR Congo, COD, where they are; the
  database's own road links from them say COD. **No Ugandan port on Lake Albert**: no Ntoroko, Wanseko, Panyimur,
  Butiaba or Kikuube landing.
- **The water is a line, not crossings.** 64 links, 424 km, 62 of them from OpenStreetMap waterways (Africa
  Geoportal), 2 modelled: a line through the lake that joins the Semliki at its south end and the Albert Nile at its
  north. Each port is joined to it by one modelled link (Kasenyi 13.1 km, Mahagi 9.9 km). The three links that change
  country do so along that line, not between landings.
- **No Kasenyi to Ntoroko crossing.** Along the network, Kasenyi to Mahagi is 195.8 km, where the two are 121.7 km
  apart in a straight line. From Kasenyi the network reaches Masindi port (417.8 km), Jinja (651.7 km) and Juba (598.8 km): it follows the
  water past Murchison Falls and the Nile's rapids, which no boat passes. A link says water joins, not that it can be
  travelled.
- **Road meets water:** each port has a modelled link to the nearest road, Kasenyi 348 m and Mahagi 918 m, marked
  freight and passenger.

So the database gives the lake's two DR Congo ports and their roads, which Fieldwork could use as the Congolese
landings; it holds none of the crossings the reports describe, and its connectivity is not navigability. The country
of the two ports is a defect in the source. Corrected in the worked example, the published values kept beside
the corrected ones ([DATA-NOTES.md](https://github.com/digital-twin-ph/example-2026-drc-street-networks/blob/main/DATA-NOTES.md),
`data/lake-albert-ports.geojson`, 2026-12-05); reported to the authors once the practitioner has checked it. Fieldwork's **Lines** does not read a
GeoPackage (Points does), so its links would come in only through a conversion or a widget change.

Kasenyi on Lake Albert (DR Congo) is not Kasenyi on Lake George (Uganda); Sebagoro is also spelled Sebigoro.

## What would answer it

A journey whose legs add up to a distance and a time, every figure saying whether it was measured, read from a source
or reported by someone; or a record of where it breaks and why. A gap a widget meets on the way goes in that widget's
manual History and is fixed there, not here.

## Open, for the practitioner

- **Where lines meet.** Turning waterways into routes ("We can convert waterways to routes") needs lines that end near
  each other to count as meeting. At what distance, chosen by whom?
- **A river's time.** One reported time per drawn route, or a speed per river?
- **Road meets water.** Legs chained at the landings, which works with what exists, or road and water joined into one
  network?
- **Upstream and downstream.** The same time both ways, or not?
