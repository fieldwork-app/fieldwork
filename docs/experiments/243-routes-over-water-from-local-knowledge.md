# 243 · Routes over water, from local knowledge

_Created 2026-12-05 · Updated 2026-12-05_

**Status:** asked. Nothing is built. In 0.217, with the Lake Albert workflow in the street networks worked example as
its trial. The design questions at the end are the practitioner's.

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

One journey, Bunia to Hoima across Lake Albert, built in the street networks worked example:

1. Road, DR Congo side: Measure distance along the streets, from Bunia to the DR Congo landing pin.
2. The water: the crossing's distance from Measure distance, straight; its time as reported by people who make it.
3. Road, Uganda side: Measure distance along the streets, from the Uganda landing pin to Hoima.
4. Relate and Derive value add the legs; Map draws them.

The landings are local knowledge confirmed on imagery, as the Kibali mine was, and the example names who said so. A
crossing time nobody has reported stays empty, and so does the journey's total; no speed is assumed to fill it.

For a river reach, three sources compared over the same water (the Semliki, the Albert Nile):

- a route drawn in **Lines** from a description;
- OpenStreetMap's mapped waterways;
- HydroRIVERS (HydroSHEDS), checked first for its licence, files and size, nothing downloaded without asking.

For each: does it reach both landings, how far it strays from the channel seen on imagery, how much of the water is
there at all.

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
