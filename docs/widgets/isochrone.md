# Network isochrone

_Created 2026-10-14 · Updated 2026-12-28_

**A process widget.** It draws the area you can reach on foot within a stated time, walking
along real streets, from one or more sites.

## What it does

From each site it walks outward along the street network until the time runs out, then draws a
band around every street it reached. The result is one region per site — not a circle, because
streets are not straight and do not go everywhere.

A walk has three parts and this charges for all three: **to** the nearest junction, **along**
the streets, and **off** the street at the end to reach a door.

## What you connect

| Connect | What it needs |
| --- | --- |
| your sites | the points to walk from — pumps, clinics, depots |
| a street network | from the **Street network** widget |

Out come polygons, one per site. Draw them on a Map, or count your records into them with
**Summarize points in polygons**.

## How to use it

1. **Add it** from the palette, under Catchments.
2. **Connect your sites and a street network.**
3. **Open Configure… and set the budget.** *Minutes* × *metres per minute* is how far someone can walk — 5 minutes
   at 75 m/min is 375 m of street.
4. **Set the final walk off the street** — how far from a street someone can get to a door.
   The band is this wide where there is time left and narrower where there is not.
5. **Set the snap limit** — how far a site may be from the nearest street before the result
   says so.
6. **Check the zone.** Measuring happens in metres, so the UTM zone is part of the answer, and
   every measuring step in one workflow must agree on it. The dialog suggests the zone that fits
   your data, and the run is refused by name if the steps disagree.
7. **Run the workflow**, then read the regions on a map and the alert in the Inspector.

## How the travel time is spent

Shortest paths are Dijkstra over the network's directed edges and the metre lengths it supplies,
including the partial length of a curved edge where the budget runs out part-way along it.

All three legs of the journey are charged against the same budget:

| Leg | What it costs |
| --- | --- |
| the straight walk from the site onto the network | distance to the snapped street, at walking speed |
| the streets | the shortest path, by directed edge and supplied length |
| the final walk off the street to a door | the band width where time allows it, narrower where it does not |

Charging the last leg rather than adding it is what stops a region overshooting the time it is
drawn for. The off-street band is an approximation of coverage beside the streets, and holes
inside it remain unless infill is enabled.

Two cases are marked rather than dropped, and the widget names both:

- **A site further from a street than the snap limit** is routed anyway and marked off-network.
- **A site whose walk onto the network alone spends the budget** gets no catchment at all.

A site snapped to the network before this step keeps the junction and the distance it arrived
with. Nothing is projected for it, and the settings for attaching origins are not used.

Coverage can also be cut short by the graph itself: a region stops where the downloaded network
stops, which is a property of the extent that was downloaded and not of the travel time.

## Worked examples that use it

| Example | What it does there |
| --- | --- |
| **John Snow · walking catchments** | five-minute walking regions around the eight Soho pumps, drawn as a plot and as an interactive map, with the 1854 deaths counted into them |
| **Street networks: three sources, and routes across a border** | 10, 20 and 30 minutes on foot from Bunia's and Goma's general hospitals, over each of three street networks |

## What it will not do

- **It will not certify a traveller.** The travel mode is checked against the speed, and an obvious mismatch is
  refused; nothing more. Public transport is not a mode, because it follows routes and a timetable rather than the
  street network.
- **It will not treat inbound and outbound as the same.** Inbound reverses every street, so it answers who can reach
  the site rather than where the site can reach. On one-way streets the two differ.
- **It is not a service area or a routed travel time.** It is an approximation of shape, drawn
  to be read. Nobody agreed to it and no router produced it.
- **It assumes the ground beside a street can be walked**, at walking speed, in any direction.
  Near the edge of the budget that is where the region is most generous.
- **It does not drop a site that is far from the streets.** Such a site is routed anyway, with
  the straight line to the nearest junction charged against its budget. Its region is marked,
  the widget glows red, and the Inspector names the leg. That straight line assumes you can
  cross whatever lies between, so the region reaches further than the ground allows.
- **A site whose walk to the street would spend the whole budget gets no region at all.** It
  reaches nothing in the stated time, which is the answer. It is named in the alert, and the
  note on the result says the counts are over the sites that reached something.

### The direction it misleads

All of the above push the same way: **a poorly connected place looks better served than it
is.** Streets and footpaths are mapped unevenly, and informal settlements least of all. Read a
region over sparsely mapped ground as optimistic, check the alert for sites routed off the
network, and check how far each site had to go to reach a street.

## History

### 2026-12-29 · Any number of sites, watched and stoppable (0.11.0)

**Changed:** any number of sites, where it took at most 10, and no time limit on the whole run, where it stopped at 45
seconds.

**Added:** in a run, the progress panel says how many sites are done, and **Stop** ends the isochrone. Nothing it
computed is kept.

### 2026-12-29 · Lines widened faster, their arcs finer (0.10.3)

**Changed:** the corridor is widened in the kernel. On 30 sites over 40,000 junctions it took 3.3 s where it took 23.5 s. Its rounded ends and corners are cut twice as finely, so the outline sits a little nearer the round shape it stands for: within 0.03% of what it was, with the same gaps enclosed.

### 2026-12-11 · The corridor unioned in the kernel (0.10.2)

**Changed:** the buffered streets are unioned in the kernel, all at once, where polyclip-ts joined them two at a time.
The Snow example's four bands take 454 ms, from 3,400, and give the same four areas to 0.1 m². Fill interior gaps
unions the same way.

**Fixed:** a buffer that leaves nothing gives no shape, where it gave a polygon with an empty ring. A line or area across
180° is widened about its own middle, where it had been widened about the far side of the Earth.

**Fixed:** a polygon with a coordinate that is not a number is refused by name, where it stopped the kernel; a hole
whose outer ring is too small to be one is dropped with it.

### 2026-12-11 · A network buffer is widened on the ellipsoid (0.10.1)

With a network buffer, the streets reached are widened on the WGS84 ellipsoid rather than a sphere. A site that reaches no street is drawn as a circle on the ellipsoid.

### 2026-12-05 · A site starts on the largest part of the street network (0.10.0)

Each site starts at the nearest junction on the street network's largest connected part, the one with the most junctions, as OSMnx does. A site whose nearest junction is on a part cut off from the rest is no longer started there and marked On a detached part: it joins the largest part, and the notes say how far each junction was.

### 2026-12-04 · A site on a detached part of the network is named (0.9.0)

A site starts from its nearest junction. When that junction is in a part of the street network that does not join the
largest part, the site's catchment can reach only that part. Such a site is now named in the alert, as On a detached
part, with the junctions in its part and in the largest.

### 2026-12-04 · The Preview runs one worker at a time (0.8.1)

Each change of a setting started a new Preview worker, with its own copy of the network, and left the ones for
settings since changed running: four at once on four quick changes of the speed. The one no longer wanted is now
stopped before the next starts.

### 2026-11-27 · The Preview draws what the sites reach (0.8.0)

**Configure…**'s Preview draws where each site reaches along the streets: each time a band, longest underneath, in its
own see-through colour as Map draws it, with the site on top and the area the longest time covers. It had given only the time multiplied by the
speed, which is the same whatever the streets are. It is computed the way the run computes it, off the page, so the
dialog opens at once and says it is drawing. Where the network is kept outside the page, the Preview still says so.

### 2026-11-25 · Show me how draws the streets the walk covers (0.7.0)

The walk said it went "along the streets in every direction" and then showed only the finished region — so the thing
that makes this different from drawing a circle was stated and never shown.

You now see the streets the walk actually covers, darker than the rest, growing out from the junction the clinic
snaps to. Every metre is counted along a street, never across the ground, and the region is what those streets grow
into.

### 2026-11-23 · Show me how (0.6.0)

**Configure…** offers **Show me how it works**: a made-up street grid spaced to the time set: the walk onto the nearest junction, the streets walked until the time is spent with the ground either side, and the region the step makes.

### 2026-11-22 · On the standard (0.5.0)

Moved to the standard Inspector: one sentence of direction, times, speed and last walk, and every setting in
**Configure…**, which says how far the time goes at the stated speed and holds Apply on a setting the run would refuse.
The Result names the regions drawn and the sites that reached nothing or were routed off the network.
