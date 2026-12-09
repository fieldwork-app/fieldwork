# 243 · Routes over water, from local knowledge

_Created 2026-12-05 · Updated 2026-12-08_

**Status:** tried. Every trial run, as workflows in the street networks worked example (2026-12-06): the letter's two journeys, Bunia to Ntoroko across the lake, the landings no dataset holds, the Wanseko ferry and the Albert Nile. Each pin checked on imagery on 2026-12-06: four are not where their names say, and none was moved. The reports' citations and the facts the example takes from each are in its DATA-NOTES (2026-12-06); the authored notes themselves are for a person to write. The questions at the end are found by trying.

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
- *"So if we can find the closest OSM node IDs to the ports that becomes our route. And since the origin or
  destination are already node IDs, it makes route merging easy, correct?"*
- *"So this should be part of the worked example too as a workflow"*
- *"Let's make the ferry route realistic by thinking of a use case, and from that what follows as starting and end
  points. So the question to ask is what are the ferry routes used for?"*
- *"We have to find some more corroborating news to make the use case realistic and "the use case"."*
- *"For 243, use case should be non-health as many times, health crises arise from non-health causes: conflict zones,
  commerce/trade, migration flows, disasters (natural and man-made)."* (2026-12-05)
- *"The rest of the open items for 243 we will find out because it is an experiment."* (2026-12-05)
- *"This is the other use case for 243"*, giving the Lancet letter's address (2026-12-05).

## The use case

**What the crossings are used for**, as the reports below give it:

| Use | What is reported | Start, crossing, end |
| --- | --- | --- |
| Trade and cargo | wooden boats, about 3 hours Kasenyi to Ntoroko; a new port at Ntoroko, an upgrade at Kasenyi | a market town; Kasenyi to Ntoroko; a market across the lake |
| Fishing | fisherfolk at Kasenyi, Kanara and Ntoroko; boats laid up when fuel is dear | landing to landing; fish markets |
| People crossing outside screening | Kasenyi, Mahagi Port and Tchomia unscreened (ACAPS, May 2026); more than 24 informal landings counted in Kikuube; 5 to 8 boats and about 300 people a day in an earlier outbreak | where the cases are; any landing; wherever the traveller goes next |
| Refugees | Tchomia to Nsonga, 2018 | villages in Ituri; Tchomia to Nsonga; a settlement in Uganda |

**The use case, from the 2026 outbreak of Ebola disease caused by Bundibugyo virus.** Uganda counted 20 confirmed
cases, 15 imported from the DR Congo and 5 infected in Uganda; the imports were "principally among persons in search
of specialized medical care" (Kayiwa et al., *Emerging Infectious Diseases*, 2026). WHO: about 70% of Uganda's cases
were Congolese nationals who came for medical care, all in Kampala and Wakiso (DON606, 8 June 2026). In Ituri the
cases were in Bunia (142), Rwampara (98), Mongbwalu (92) and Nyankunde (24) health zones (DON606), and the sick in
Mongbwalu moved to Rwampara and Bunia for care (DON602). Uganda's first known crossing was on 8 May; the index case was
admitted to a private hospital in Kampala on 11 May and died on 14 May. Detection "benefited from informal advanced
notice" from Ituri, and cross-border data-sharing was a bottleneck (Kayiwa et al.).

On the lake: landing sites in Hoima (Kaiso, Runga, Hoima) were screened again in May for their "high traffic" to and
from the DR Congo, and Bugoma landing in Kikuube; Fort Portal's referral hospital has an isolation unit (The
Independent, 20 May). In Kagadi, after movement "continued unabated", boats at Ndaiga were held to two crew and 33
licences, with screening at Ndaiga and Kitebere and marine patrols day and night (Daily Monitor, 28 October).

**The use case is not a health one** (the practitioner, 2026-12-05): health crises often arise from what is not health,
conflict, trade, migration and disasters, natural and made by people. The outbreak above is why the crossings matter
to a surveillance officer; the journeys themselves are the lake's ordinary and forced ones, from the table: cargo and
traders between market towns, fisherfolk between landings, and people fleeing conflict in Ituri to a settlement in
Uganda. So the question the workflows answer:

> *By which way do goods and people cross Lake Albert between Ituri and Uganda, for trade or fleeing conflict, how long
> does the journey take, and where do they land?*

Its points come from the table: market towns, landings and settlements, Kasenyi or Tchomia to Ntoroko, the Kikuube
landings or Nsonga, and Kyangwali settlement. Which journeys are tried, and in what order, is found in the trying.

**The other use case: the two journeys in the Lancet letter** (the practitioner, 2026-12-05, giving its address), the
care-seeking that carried the outbreak into Uganda, described below. Its question:

> *By which way did the two people who started Uganda's outbreak reach care in Kampala, one by road and air, one by
> boat and bus, and how long did each journey take?*

Its points are the letter's and its appendix's: by road through Nebbi to Arua, a chartered flight from Arua to Entebbe,
and by road to Kibuli Hospital for case one; by boat to Ntoroko, then by bus to Kampala and Nakasero Hospital for case
two. Where in Ituri each started, and case two's Congolese landing, are not given.

**The two journeys that started Uganda's outbreak** (Kyobe Bosa et al., correspondence, *The Lancet Infectious
Diseases*, published online 1 June 2026, read from the practitioner's copy; the journal is closed). Both were
self-referrals from the epicentre in Ituri, seeking advanced care in Uganda:

- **Case one**, a man of 59: by road across the northwestern border at Nebbi and Arua, then a chartered flight to
  Entebbe, to Kibuli Hospital, a private hospital in Kampala's central business district.
- **Case two**, a woman of 54: by boat across Lake Albert, landing at Ntoroko, then by bus to Kampala's central
  business district, admitted to Nakasero Hospital, another private hospital.

The authors name the movements behind such journeys as trade, minerals and mining, timber logging, humanitarian
crises, and medical care, with Kampala as the place people from the eastern DR Congo and South Sudan go for
specialised care. So case two's journey is the workflow: the lake crossing is documented, not supposed.

**How many cross, from IOM's flow monitoring** (22 December 2018 to 5 January 2019; IOM's terms allow no
redistribution, so the file is not carried, see the worked example's data notes). At the two Lake Albert points, all
by boat, people a day from the DR Congo into Uganda and back: Nsonga (Kikuube) 75 and 72, Canara (Kanara, Ntoroko) 35
and 20. Those landing at Canara came from Irumu, Bunia and Djugu, and went to Ntoroko (384 of 525), Kampala (97) and
Kabarole (27): case two's crossing, counted. At Nsonga, 1,009 of 1,125 were going to Kyangwali refugee settlement.
Few of the lake's travellers gave health care as the reason (5 at Canara); most of the 387 who did crossed by land at
Busunga, Butogo and Mpondwe, for specialised care in Bundibugyo, Kasese and Kampala.

**IOM's file is downloaded by each learner** (the practitioner, 2026-12-05: *"It's OK to let user download the file,
makes the workflow more realistic"*). Table input reads a file from a link and keeps only the link in the project,
which suits IOM's terms; but IOM's download sends no header letting a browser read it from another site, so in
Fieldwork the learner downloads it and chooses the file.

**Not established.** The letter does not say where in Ituri either case started, or from which Congolese landing case
two left (its online appendix may; not read). Kasenyi, the documented crossing to Ntoroko, is the likeliest, and is
recorded as a supposition until a source says so. No open source names the crossing of the other imported cases.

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
separate workflows"*). The crossings are those the reports found on 2026-12-05 (below).

**The letter's map, drawn again** (the practitioner, 2026-12-05: *"We can reproduce the map though using fieldwork
widgets"*). A trial of its own: the appendix's two journeys on real geography, each leg as the figure's legend names
it. Pins for the places the figure names, each checked on imagery: Nebbi, Arua, Arua's airstrip, Entebbe International
Airport, Kibuli and Nakasero hospitals, and Ntoroko's landing. Case one by road to Arua and from Entebbe to Kibuli, along
the streets in Measure distance; the chartered flight a straight line in Lines. Case two's boat a line from the
Congolese landing taken as supposed, Kasenyi, to Ntoroko; the bus along the streets to Nakasero. Map draws both routes,
each leg its own style, over the border and the districts. Where the figure's drawing and the measured legs differ is
a finding of the trial, as is any leg a widget cannot draw. The figure itself is not copied: the journal is closed.

The crossings:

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

**How the legs join.** Each leg is its own Measure distance. A point off the streets is snapped to its nearest junction
inside the step, and the gaps are charged as legs of their own: D1 from the start to the streets, D2 along them, D3 from
the streets to the end. So the road leg to Port de Kasenyi ends at the port itself, the 348 m to its road included, and
the legs join on the port and the landing pins, not on junction ids (`src/street-routes.ts`; OSMnx's `nearest_nodes`
is the same step). Port de Kasenyi comes from the African Transport Systems Database, its country corrected
(`data/lake-albert-ports.geojson`); Ntoroko and the other Ugandan landings are pins, each checked on imagery.

**Two limits, found in the code on 2026-12-05.** Only Street network makes a network, and no widget adds a link to one,
so the crossing cannot join the road network: the legs are added after, and the route cannot weigh the crossing against
going round by road. And the nearest junction was taken wherever it was: on a road cut off from the rest, the step said
the end could not be reached rather than trying the next junction. Resolved 2026-12-05 (the practitioner: *"Follow
OSMNx"*): every step that attaches a point to the streets now takes the nearest junction on the network's largest
connected part, the one with the most junctions, as OSMnx keeps it, and names a point that passed a nearer junction on
a cut-off part (Network isochrone 0.10.0, Reachable junctions 0.8.0, Snap to street network 0.3.0, Measure distance
0.10.0).

Relate and Derive value add each journey's legs, and Map draws them. A crossing time nobody has reported stays empty,
and so does the journey's total; no speed is assumed to fill it.

**The reports as authored notes** (the practitioner, 2026-12-05: *"we can write up the news and clipped reports as
'authored notes'"*). Each report a figure rests on is cited with a structured citation and written up in a human's
own words, answering *whose words* and *whose argument*; at most a short quotation where the wording matters, never
the article. A figure that came from a report cites its note, so a journey's time traces to a named source. The
example's README data notes list each report's citation and the facts it states, for whoever writes the notes.

*Prepared 2026-12-06,* in the example's [DATA-NOTES](https://github.com/digital-twin-ph/example-2026-drc-street-networks/blob/main/DATA-NOTES.md):
six reports, each with what the example takes from it. Two things were found doing it. Which source gives Bunia to
Kasenyi as 55 to 60 km is not recorded. And the Kikuube report spells *Sebigoro* where OpenStreetMap has *Sebagoro*.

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

*The 2026 outbreak, and why people crossed:*
- [Kayiwa et al., Emerging Infectious Diseases 32(10), 2026: early action review, cross-border Bundibugyo virus disease outbreak, Uganda](https://wwwnc.cdc.gov/eid/article/32/10/26-1411_article) (15 of 20 imported; care-seeking; 7-1-7 met; data-sharing a bottleneck)
- [MMWR, Notes from the Field, 11 June 2026](https://www.cdc.gov/mmwr/volumes/75/wr/mm7522e3.htm) (travellers from the DR Congo, then health workers)
- [WHO Disease Outbreak News 602, 16 May 2026](https://www.who.int/emergencies/disease-outbreak-news/item/2026-DON602) (Mongbwalu, Rwampara, Bunia; the index case in Kampala)
- [WHO Disease Outbreak News 606, 8 June 2026](https://www.who.int/emergencies/disease-outbreak-news/item/2026-DON606) (about 70% Congolese seeking care; cases by health zone)
- [allAfrica, from The Independent: officials intensify screening along DRC border districts, 20 May 2026](https://allafrica.com/stories/202605220602.html) (Kaiso, Runga, Hoima, Bugoma landings; Fort Portal's isolation unit)
- [Al Jazeera: Uganda orders a 21-day quarantine for citizens returning from DR Congo, 25 October 2026](https://www.aljazeera.com/news/2026/10/25/uganda-orders-21-day-ebola-quarantine-for-citizens-returning-from-dr-congo) (Uganda's outbreak over, 20 infections and 2 deaths; the date given as 28 July here, WHO's declaration 27 August)
- [Kyobe Bosa et al., The Lancet Infectious Diseases 26: e275–e276, 2026, correspondence: cross-border transmission of Ebola virus disease caused by Bundibugyo virus into Uganda](https://doi.org/10.1016/S1473-3099(26)00288-4) (closed; read from the practitioner's copy; case one by road and air to Kibuli Hospital, case two by boat to Ntoroko and bus to Nakasero Hospital)
- [IOM, January 2019, Displacement Tracking Matrix: DTM Uganda- Flow monitoring (22 Dec 2018 - 05 Jan 2019)](https://dtm.iom.int/datasets/uganda-flow-monitoring-22-dec-2018-05-jan-2019) (read from the practitioner's download; [terms](https://dtm.iom.int/terms-and-conditions): non-commercial, no redistribution without IOM's written permission)
- [King et al., PLOS Global Public Health 4: e0002983, 2024](https://doi.org/10.1371/journal.pgph.0002983) (open, CC BY; read: participatory mapping of official and unofficial crossings with border communities, the CDC's Population Connectivity Across Borders method, on the Kenya and Rwanda borders in 2022; unofficial crossings preferred to avoid screening; health care among the reasons to cross)
- [Fanelli, Parino et al., Nature Health 1: 1556–1566, 2026: risk of Ebola Bundibugyo importation and readiness gaps across African countries](https://doi.org/10.1038/s44360-026-00217-8) (closed; read from the practitioner's copy; [code and estimates open](https://github.com/EPIcx-lab/2026-Bundibugyo-Ebola-importation-risk-and-readiness). Land carries 89% of the DR Congo's cross-border movement with its neighbours; travel times from each affected health district over the Malaria Atlas Project's friction surface, adjusted for conflict, 8 hours' driving a day; Uganda left out as a destination once its outbreak was over; no movement over water modelled, "comparable data on maritime mobility are not available")
- [Mooring, Koval, Routledge et al., MMWR 75(22): 285–289, 2026: modeled scenario projections for the Bundibugyo outbreak](https://doi.org/10.15585/mmwr.mm7522e1) (open, public domain; a branching process, not spatial; recorded in [220](220-a-disease-model-configured-from-its-evidence.md), 2026-12-08)
- [Walekhwa et al., medRxiv preprint, not peer reviewed, 2026: network-based modelling of Bundibugyo importation and spread in Uganda using Displacement Tracking Matrix flow data](https://doi.org/10.64898/2026.06.22.26356210) (cited by Fanelli et al.; not yet read)
- [IOM: flow monitoring dashboards, Uganda–DRC border](https://dtm.iom.int/report-product-series/flow-monitoring-dashboard-ugandadrc-border) (cited by the letter; the published summaries of the counts)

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

## What the trials found, 2026-12-06

Each trial is a workflow: a study area, a driving network read from a Geofabrik extract with a 250 m margin, the pins,
one Measure distance along the streets for the road legs and one in a straight line for the flight and the boat, each
point paired to its own end by a `pair` column, and a Map drawing both. Run in Fieldwork 0.217 (built from this branch)
in Chromium.

**The letter's two journeys** (study area Uganda, geoBoundaries ADM0; `uganda-261205.osm.pbf`, 372.4 MB, read in 44 s):

| Leg | How measured | km |
| --- | --- | --- |
| Case one: Nebbi to Arua Airfield | along the roads | 76.1 |
| Case one: Arua to Entebbe, the chartered flight | straight | 374.1 |
| Case one: Entebbe International Airport to Kibuli Muslim Hospital | along the roads | 39.9 |
| Case two: Port de Kasenyi (supposed) to Ntoroko Landing Site | straight | 38.3 |
| Case two: Ntoroko to Nakasero Hospital, the bus | along the roads | 366.6 |

**Bunia to Ntoroko across the lake** (study area Ituri, ADM1; the DR Congo's extract): Bunia's general hospital to
Port de Kasenyi is **85.6 km** along the roads (D1 0.10 km, D2 85.44 km, D3 0.05 km), and on to Ntoroko 38.3 km
straight. The reports give Bunia to Kasenyi as 55 to 60 km via Bogoro. The route has not yet been read on the map to
see which way it went or where the roads it would need are missing; until then the gap is a finding, not an error of
either.

*Read on the map, later on 2026-12-06.* The route does not go via Bogoro: it runs north-east from Bunia to the lake
shore near 1.68 N and south along it to the port. Bogoro, placed by hand at about 1.397 N, 30.284 E, is 27.2 km from
Bunia by road and 109 km from Kasenyi, and 105 km even on foot over the walking network, which keeps tracks and paths.
So the DR Congo's extract of 2026-12-04 holds no way down the escarpment from Bogoro to Kasenyi. Microsoft's road
detections, read over the same box, do not reach the port either: their nearest point to it is 16.2 km away. The
55 to 60 km is not in either source. Not established: whether the road exists and is unmapped, and Bogoro's place,
which is not from a source.

No times: no crossing time or bus time is in a workflow yet, and no speed is assumed to fill one.

**Each journey added up** (Append rows stacks the road legs and the straight legs, Total within groups adds them by a
`journey` column on each pin): case one 490.1 km, case two 404.9 km, Bunia to Ntoroko 123.9 km. No widget was
missing for it.

**The landings no dataset holds** (crossing 2, pins only, each from OpenStreetMap, a boatyard where one is mapped):
from each Congolese landing to the nearest of four the reports name in Kikuube, in a straight line. Tchomia to Nsonga
35.7 km, Kasenyi to Nsonga 36.8 km, Mahagi Port to Kyehoro 75.8 km. Nearest is the shortest crossing, not where boats
go.

**The Wanseko ferry** (crossing 3): OpenStreetMap's way 489540065 as a line layer, made a network by Street network,
13.4 km along it between its two terminals and 13.1 km straight. The Independent's 12 nautical miles is 22 km. Which
is the route as sailed stays open.

**The Albert Nile, Pakwach to Nimule** (crossing 4), three sources over the same water:

| Lines | Along the river | Straight |
| --- | --- | --- |
| OpenStreetMap, the 15 ways named for the Nile (Overpass, data as of 2026-12-06T04:18:54Z) | 200.6 km | 140.3 km |
| OpenStreetMap, all 377 `waterway=river` ways in the box | 202.6 km | 140.3 km |
| HydroRIVERS v1.0, the 94 reaches of Strahler order 6 and above | 206.6 km | 140.3 km |

The three agree within 6 km. A route drawn by hand in Lines was not tried. **HydroRIVERS cannot be carried in the
worked example.** The HydroSHEDS licence agreement (Appendix A of its technical documentation v1.4, read 2026-12-06)
lets a licensee distribute the data only built into a derived product, to end users bound by a licence at least as
protective, never as data on its own, and its end users may not redistribute. A public repository lets anyone pass on
what it holds. So the example uses OpenStreetMap's waterways (ODbL, as the rest), and HydroRIVERS was compared on this
machine only. Its file, `HydroRIVERS_v10_af_shp.zip`, 107.9 MB, sha256 `63cc615134d8812b73f27ee9dfd9d790c520af96bc609dfc97bcd47811fec125`.

**Gaps the trials met, each fixed in its widget** (release in brackets):

- **Map drew one line layer** (Map 0.54.0). Road legs and straight legs are two Measure distance results; a map took
  one. It took up to six, copied from the polygon layers' limit without a decision; on 2026-12-06 the practitioner said
  *"Make it have no limit"*, and it takes as many as are connected
  ([limits outside the ledger](../audits/limits-outside-the-ledger.md)).
- **Table read the distances as a wide table** (Measure distance 0.11.0). Its header named a column after a pin's
  `on_imagery` value, *not yet checked*. The distances table is now keyed by `point_id`, and a table with a unique
  single key is never spread.
- **No network along water** (Street network 0.18.0). A river or a ferry is a line, not a street, and only Street
  network makes a network. It now builds one from a connected Line layer, each vertex a junction, lines joined only
  where they share a point.
- **An extract was clipped to the outline, not the margin** (Street network 0.18.0). The first letter run gave Nebbi
  to Arua as 237 km, with 45 km from Nebbi to its first junction and 57 km from the last to Arua. Uganda's outline
  leaves the Albert Nile out up to Pakwach, and the middle node of the Pakwach bridge (OpenStreetMap node 60192771, on
  ways 168119256 and 168119257) lies on it, so the bridge was dropped and West Nile became a part of its own: 30,426
  junctions against 388,648. The margin had widened only the box the engine reads. The engine now reads the outline
  grown by the margin, which took 1.5 s for Uganda's 43,107 vertices: 433,802 junctions, Nebbi to Arua 76.1 km with
  7.5 m to its first junction. A download kept the margin all along.

**The fix changed the worked example's other networks.** Its four extract networks were read again (Overture and
Microsoft untouched, as they were read another way):

| Network | Streets before | after | km before | after |
| --- | --- | --- | --- | --- |
| Bunia, walking | 16,506 | 17,634 | 1,216 | 1,315 |
| Goma, walking | 9,430 | 10,355 | 780 | 858 |
| Ituri and North Kivu, driving | 240,228 | 241,316 | 52,826 | 53,176 |
| Central Equatoria and Ituri, driving | 175,306 | 176,138 | 41,424 | 41,738 |

Before, Overture had more street than OpenStreetMap's extract in both towns (Bunia 1,240 km against 1,216); after, the
extract has more (1,315). Part of the difference between the sources had been the defect.
Juba to Bunia along the roads went from 520.8 km to 516.5 km, still through Yei and near Morobo; Bunia to Goma stayed
at 520.2 km.

**Not established.** Arua
Airfield stands for "Arua", and Port de Kasenyi for case two's landing, which no source names. Case two's bus is
measured as the shortest road, not a bus route.

## Each pin on imagery, 2026-12-06

**What was done.** Each of the 21 places the example's pins hold was drawn on Esri World Imagery's public tiles at two
scales, about 900 m and 7 km across, with a crosshair on the pin's coordinates. The script is `.roads-v.mjs` in the
scratch area. Each place was then looked at, and what is there was written into its pin's `on_imagery` column in the
example (commit `d090301`). Distances were read by eye from the imagery, so they are good to tens of metres. The date of
the imagery under each pin was not read. No pin was moved.

| Pin | On imagery |
| --- | --- |
| Hôpital Général de Référence de Bunia | on a compound of long single-storey blocks |
| Hôpital Général de Référence du Nord Kivu (Goma); Juba Teaching Hospital | each on a compound of buildings; these pins have no `on_imagery` column |
| Kibuli Muslim Hospital | on a building in a compound among trees |
| Nakasero Hospital | on a multi-storey building |
| Arua Airfield | on the runway, beside the apron |
| Entebbe International Airport | on open grass inside the airport, not at a building |
| Nebbi | at the crossroads in the town centre |
| Pakwach | on the main street, about 230 m from the river bank |
| Nimule | in the town, beside the main road |
| Port de Kasenyi | in the lake, about 40 m off the town's shore; no jetty seen |
| Kasenyi, the town | in the town, about 470 m west of the port's pin |
| Tchomia | in the town, about 260 m from the shore |
| Mahagi Port | in the village, about 110 m from the shore |
| Wanseko ferry terminal | in the lake, about 60 m from where the road meets a pier about 470 m long |
| Sebagoro landing | in the lake, about 40 m off a beach where canoes are drawn up |
| Buhuka | on a cleared plot in the settlement |
| **Ntoroko Landing Site** | in the lake, about 50 m off the peninsula's tip; the canoes are on its west beach, about 290 m away |
| **Nsonga landing** | in the lake, about 180 m off the shore; no boats or landing seen |
| **Panyimur ferry terminal** | in the lake, about 55 m off a marshy shore; no jetty, boat or road to the shore seen, under haze |
| **Kyehoro** | on open grassland; the nearest buildings are about 2.5 km to the northeast. Its coordinates are rounded (1.51667, 30.95) |

**What it shows.**

- Seventeen pins are where their names say, or within a few hundred metres of it.
- **Four are not.** Kyehoro is the furthest off. Mahagi Port's nearest Kikuube landing is Kyehoro, at 75.8 km, so that
  distance could change by up to about 2.5 km. Ntoroko is the landing for both journeys across the lake, but its pin is
  in the water, not at the beach where the canoes are.
- Imagery shows what is on the ground. It does not name it: a compound of blocks is not, by itself, a hospital.

**Not decided:** whether the four pins are moved. Each comes from OpenStreetMap. If any is moved, the pin would keep both
places and say which source gives each, as a scan's placements are kept.

## Open, found by trying

The practitioner, 2026-12-05: *"The rest of the open items for 243 we will find out because it is an experiment."* So
these are what the trials will answer, not questions to settle first.

- **Where in Ituri, and which landing.** The letter's appendix does not say (read 2026-12-05 from the practitioner's
  copy): it is one schematic map, made with Canva and marked "Routes are approximate and for illustration purposes
  only", with case two's boat starting on the Congolese shore at a point not named. Its legs for case one are clearer
  than the letter's: by road from the DR Congo through Nebbi to Arua, a chartered flight from Arua to Entebbe, and by
  road from Entebbe to Kibuli Hospital. Its places are drawn by hand, so it gives the order of the legs, not where they
  are.

- **Where lines meet.** Turning waterways into routes ("We can convert waterways to routes") needs lines that end near
  each other to count as meeting. At what distance, chosen by whom? *Tried 2026-12-06:* only where they share a point,
  so no distance is chosen. OpenStreetMap's ways and HydroRIVERS' reaches share their ends, and both routed. A line
  drawn by hand that stops short would not join; not yet met.
- **A river's time.** One reported time per drawn route, or a speed per river?
- **Road meets water.** Legs chained at the landings, which works with what exists, or road and water joined into one
  network? *Tried 2026-12-06:* chained, and added up by journey with Append rows and Total within groups. One network
  of road and water is not built: Measure distance takes one network.
- **Upstream and downstream.** The same time both ways, or not?
