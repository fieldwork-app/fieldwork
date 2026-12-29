# Geometry buffer

_Created 2026-11-20 · Updated 2026-12-27_

**A study area drawn around one place.** Everything within a stated distance of a well, a clinic or a city centre.

## What it does

It takes one named point and draws a circle of the radius you set around it, as a polygon of 128 sides, 32 to each
quarter. That polygon becomes a study area, which any step that takes a study area can use.

## What you connect

| Input | What it takes |
| --- | --- |
| **Points** | a point layer that holds the point, named by its name or its id |

## How to use it

**Configure…** sets two things, and nothing is written until **Apply**:

| Setting | What it decides |
| --- | --- |
| **Point in ‹layer‰ that defines the area** | chosen from the points the connected layer carries. One point arriving is the choice; several, and the list opens on *Every one of them*, or name one to draw around it alone. A layer that holds no records of its own and has not run offers none, and the name is typed in until it has |
| **Radius in metres** | above 0. The radius is a claim about reach, so give the figure your evidence supports and say where it came from in Methods |
| **Where several areas are drawn** | combine them into one study area, or keep each one separate as a polygon layer |

**Show me how it works**, in the dialog, draws a made-up well and the area around it, step by step, with the radius
you have set.

**Result** gives the size of the area drawn at the last run.

## What it will not do

- **It will not keep the buffers apart and call them a study area.** Combined, they are one scope; kept apart, they are a polygon layer, and only a scope can be connected to the clip, the street network or a facility search.
- **It will not follow roads or terrain.** The distance is straight, on the ground; for travel time, use a travel-time
  step.
- **It will not combine areas wider than one degree into a study area that windows a raster.** A radius reaches one degree at about 55.6 km. Keep the buffers as a polygon layer, or take the raster out of the workflow.
- **It will not draw past 80° latitude.**

## Where it is used

**Ebola in DR Congo**, in *Which health facilities are within 50 km of the border between DR Congo and South Sudan?*
It draws the 50 km band around the border the two countries share, and **Points inside the area** keeps the facilities
inside it.

It is also used in projects that are not worked examples: a band around a border, around a mine, or around anything
else whose reach is the question.

## History

### 2026-12-29 · Lines widened faster, their arcs finer (0.9.2)

**Changed:** a line, or a shape reaching more than 100 km, is widened in the kernel, faster. Its rounded ends and corners are cut twice as finely, so the outline sits a little nearer the round shape it stands for.

### 2026-12-28 · Pieces recorded in the receipt (0.9.1)

**Fixed:** where several features are buffered into one area, the receipt records how many separate pieces it made,
as the sentence states.

### 2026-12-25 · Area follows the outline’s straight edges (0.9.0)

**Changed:** The summed, combined and overlapping areas in the sentence and the receipt are measured on the WGS84 ellipsoid with each edge straight in longitude and latitude, as GeoJSON defines an outline and as the map draws it. Until now each edge was taken as the shortest path over the Earth. On administrative boundaries the two differ by 0.2% or less; on a drawn box several degrees wide, by up to about 1%.

### 2026-12-20 · Combined areas recorded in the receipt (0.8.4)

When several features are buffered into one area, the sentence gives the parts' summed area, the combined area and the area covered more than once, and the span where the features are scattered. Those figures are now also in the step's receipt, so each can be checked.

### 2026-12-13 · Past a pole, and round the Earth

**Fixed:** a buffer that holds a pole comes back as one area, cut at 180° from the shape's middle and closed along the
pole. 5,000 km of a line at 60° N came back in 146 pieces. A buffer reaching round to the far side of the Earth leaves
the cap round the antipode out, and one of half a meridian (20,004 km) or more is the whole Earth. Every point is
within that distance of every other.

### 2026-12-12 · Any radius, and true along a long line (0.8.3)

**Changed:** the radius has no ceiling. It was 50,000 metres.

**Fixed:** a line or an area more than 100 km from its middle is widened in pieces of 200 km, each about its own centre.
A 50 km buffer of a line from Cape Town to Cairo was 47.4 km wide in places; it is now 50 km all along, within 0.01%.
Lisbon to Moscow was 1.8% narrow. Nothing smaller changes.

### 2026-12-11 · Many overlapping areas combine (0.8.2)

**Fixed:** overlapping areas are combined in the kernel. polyclip-ts failed with "Unable to complete output ring" on
100 overlapping circles of 150 m in central London. The kernel combines them to within 0.2% of the area a 5 m grid of
points counts. 50 circles take 35 ms, from 90.

**Fixed:** a buffer that leaves nothing gives no shape, where it gave a polygon with an empty ring. A line or area across
180° is widened about its own middle, where it had been widened about the far side of the Earth.

**Fixed:** a polygon with a coordinate that is not a number is refused by name, where it stopped the kernel; a hole
whose outer ring is too small to be one is dropped with it.

### 2026-12-11 · A line's or an area's buffer is on the ellipsoid (0.8.1)

A line or an area is now widened on the WGS84 ellipsoid, as a point's circle already was. At 60° north the boundary was up to 0.36% off the distance asked; it is now within 0.05%.

### 2026-11-27 · Several points said as several (0.8.0)

The manual and **Show me how** say what the step has done since 2026-11-23: with several points the list opens on
*Every one of them*, and each is drawn around the same way. Both still said one point only.

### 2026-11-24 · The preview shows the ground and the point (0.6.0)

The picture now draws **the points the area is drawn around**, and puts OpenStreetMap ground behind them where it
can be fetched. With no network the preview keeps
its plain background and says the ground is not shown.

Its caption also no longer contradicts the setting above it.

