# Move points in a donut

_Created 2026-11-22 · Updated 2026-12-22_

**A geoprivacy teaching step.** It takes points and gives back the same number of points, each moved a random distance
in a random direction, between a least and a most distance from where it was.

## What it does

Each point is moved somewhere in a ring, a "donut", around its true position: never less than the least distance, so
no point stays where it was, and never more than the most, so the pattern stays readable. Each moved point gets a new
name and id, and nothing else of the record is carried.

The **seed** makes the moves repeatable: the same seed moves the same points the same way.

**How the distance is drawn** has two choices:

- **Even over the distance.** Every distance between the least and the most is equally likely. The ring is smaller
  near its inner edge, so more points end up there, closer to where they were. Steps made before 2026-12-20 draw this
  way, and so does a step where nothing was chosen.
- **Even over the ring's area.** Points spread evenly across the ring.

The same seed gives the same directions under both; only the distances differ. The receipt says which was used.

It says how far the points moved: the least, the median and the most, in metres, in its receipt. Only this step knows
which moved point came from which original, so only it can say. It never says how far any one point moved.

It also says what someone matching each moved point to the nearest original would find:

- **Nearest original is its own**: how many moved points lead straight back to where they came from.
- **Originals at least as near, median**: for a typical moved point, how many originals are as near as its own, or
  nearer. This is its spatial k. One means it is found again; ten means it could be any of ten.

These count points, not the people living around them. The second is not k-anonymity, which counts the households or
residents around a moved point, not the other cases. The **Preview** in **Configure…** gives both for each way of
drawing the distance, so you can see what the choice does.

### Seeing the moves

The **Preview** in **Configure…**, and **Draw the moves** in the Result, draw each move as an arrow from where the point was
to where it was moved. Three points, far apart, are drawn in full: the band between the least and the most distance, and
the arrow labelled with its bearing, in degrees clockwise from north, and its distance. Every other point is drawn
faint, where it was and where it was moved, with a faint arrow between: it shows the spread, not values to read one by
one. Only this step draws the arrows:
the moved points it passes on do not say which original each came from.

To put the drawing in the notes and the gallery, tick **Put the drawing of the moves in the notes and the gallery** in
**Configure…**. It is off to start, because the drawing shows where every point was. Leave it off for points that must
stay private. John Snow's geoprivacy example has it on: its deaths are historical and public.

### Keeping points inside, and out of water

Connect a study area or a polygon layer to **Keep within**, and each point stays inside the polygon it started in. Connect
a polygon layer of lakes and rivers to **Keep out of water**, and no point lands in water. A move that lands outside is
drawn again, with the same seed, so the run can still be repeated. Ground narrower than half a metre is not ground the
ring is said to reach: the draws are spread over the whole ring, so landing on a strip that thin takes millions of them.

**Lakes held for a picked study area.** When the study area was picked from a country Fieldwork holds water for
(Brazil, DR Congo, Korea, Rwanda and Sierra Leone today), the points are kept out of that area's lakes without anything
else connected. The lakes come from HydroLAKES 1.0, which maps lakes and reservoirs of 10 ha and more; smaller water and
rivers are not in it. The Settings sentence says when this applies, and the Result names the source and how many lakes.
Connecting your own layer to **Keep out of water** uses that layer instead. To move the points without the lakes, untick
**Keep the points out of the lakes held for the study area** in **Configure…**.

Sometimes a point cannot be kept inside:

- its original lies in no polygon of the boundary, or
- no part of its ring is inside its polygon and out of water with room to land in: as for a point on a small island, or
  where the only ground left is a strip narrower than half a metre.

That point is moved as it would be with nothing connected, and listed. The widget is flagged, and the list shows each
point, named **Not kept inside**, with the reason. The Result says how many were kept inside and how many moves were
drawn again.

## What you connect

| Port | What goes there |
| --- | --- |
| **points** | the points to move |
| **Keep within** (optional) | a study area or a polygon layer, not both |
| **Keep out of water** (optional) | a polygon layer of water |

Out come the moved points. To see what the move cost, give the originals and the moved points each a **Mean center**,
and measure between them, and from each to the places that matter, with **Measure distance**.

## How to use it

1. Connect the points.
2. In **Configure…**, set the least and most distance in metres (up to 5,000), how the distance is drawn, and the seed.
   Tick the drawing of the moves only if the points may be shown.
3. Run, and compare the moved points with the originals.

## What it will not do

- **It does not make data safe to share.** Whether a mask protects anyone depends on the population around each point,
  and that is not calculated here. The seed is predictable, so anyone with it can repeat the moves.
- **It does not vary the ring from point to point.** Every point uses the same least and most distance, so anyone who
  knows them knows the ring each true position is in.
- **It does not keep attributes.** A moved point has a new name and id only, so it cannot be weighted afterwards.
- **It does not remove the original.** The source stays in the project and in the run's evidence.
- **It does not handle a ring that crosses the 180° meridian** when a boundary or water is connected.

## History

### 2026-12-26 · Kept out of the lakes held for a picked study area (0.13.0)

A study area picked from a level the boundaries repository holds water for now keeps the points out of its lakes, from
HydroLAKES, without a water layer connected. The receipt names the source, how many lakes, and the commit they were
read at. Configure can turn it off. A workflow saved before moves its points differently where they land in a lake.

### 2026-12-22 · The other points drawn faint (0.12.0)

The drawing of the moves now draws every point outside the three moves in full see-through, where it was and where it
was moved, as the geoprivacy notebook NB01 draws the points outside its few donuts. Before, only their arrows were
faint, and in John Snow's 250 addresses their dots stacked along the streets as strongly as the three in full.

### 2026-12-22 · The grid across the antimeridian, and at the equator (0.11.5)

Matching each moved point to its nearest original now counts the originals across 180 degrees. The grid added in
0.11.4 compared longitudes as numbers on a line, so a cluster either side of the meridian was two clusters 360 degrees
apart to it: a point moved from +179.999 to -179.999 had its window at the far end of the line and was reported with no
nearer original at all, and where the originals themselves straddled the meridian the grid spread over the globe and
dropped the same neighbours. Longitudes are read relative to one of the originals now, and each candidate's difference
in longitude is measured as an angle. The window is also no longer narrower than the distance it stands for: it divided
the reach by 111,320 metres a degree where WGS84 spans at least 111,319.4908 at the equator, which skipped originals
strictly nearer than a point's own -- one 2 mm nearer, in the case that found it.

### 2026-12-21 · Every point counted, a measured number drawn (0.11.4)

The Preview reads a layer an earlier step worked out whatever its size. Before this the run remembered such a layer only
while it held fewer than 500 features, so below a larger one the Preview said it was waiting for a run that had already
happened.

Above 20,000 points the drawing shows the three in full and an evenly spaced sample of the other moves, and the key
says how many of how many it drew. Every point is still moved, counted and measured: the count, the distances and the
tables beside the drawing are the whole layer's.

### 2026-12-21 · Drawn to scale, and drawn once (0.11.3)

The drawing of the moves is drawn as a map draws: a degree of longitude is shortened by the cosine of the latitude, so
a round band is round. At London's latitude it was 1.6 times as wide as it is tall, and an arrow pointed further east
than the move went. Every step's preview and every **Show me how** drawing is drawn the same way. In the notes the
drawing is one figure with one caption, where it was a figure inside a figure. The Result asks whether there is a
drawing to open without building it: it used to build the whole drawing and throw it away each time the panel was
drawn. The Preview reads every point arriving on the port.

### 2026-12-21 · Many points kept out of water no longer exhaust the kernel (0.11.2)

Keeping points inside a boundary and out of water meets each ring against the water near it, and that work needs
memory. The kernel was taking memory from the browser for every point and never using it twice: **500 points against
a detailed water polygon grew it by 768 MiB**, and 8,000 points stopped the kernel altogether. The same 500 points now
cost 1.7 MiB. Where each point lands is unchanged — the same seed gives the same moves as before.

### 2026-12-21 · Ground too narrow to land in is not ground the ring reaches (0.11.1)

A move that lands outside the boundary, or in water, is drawn again. The draws are spread over the whole ring, so the
number it takes to land on a strip of allowed ground is the ring’s area over the strip’s. Measured in Chromium at 2.1
million draws a second: a strip a centimetre wide costs 96,216 draws, a tenth of a millimetre 3.2 million and 1.6
seconds, ten micrometres 47 million and 22 seconds, and a millionth of a metre never ended at all — the tab was frozen
with it, in Configure’s preview as much as in a run.

Ground narrower than half a metre, which costs about 1,500 draws, is now ground the ring is not said to reach. The
point is moved as it would be with nothing connected, and flagged, which is what a point whose ring reaches nothing has
done since the ring was first bounded. A million draws for one point stands behind that floor as a backstop.

### 2026-12-20 · Its drawing of the moves can go in the notes (0.11.0)

A new setting in **Configure…**, off to start, puts the drawing of the moves in the notes and the gallery. John Snow's
geoprivacy example turns it on.

### 2026-12-20 · Draws each move as an arrow, with its band and bearing (0.10.0)

The Preview and **Draw the moves** show where each point went, with three drawn in full. **Show me how** moves six homes.

### 2026-12-20 · Keeps points inside a boundary and out of water (0.9.0)

Two optional inputs: **Keep within**, a study area or a polygon layer, and **Keep out of water**, a polygon layer. A
point that cannot be kept inside is moved anyway, flagged and named. With neither connected, points move as before.

### 2026-12-20 · Says how often a moved point leads back to its own (0.8.0)

The Result and the receipt say how many moved points have their own original nearest, and the median spatial k. The
Preview compares both ways of drawing the distance. **Show me how** moves four homes and ends on a table of each moved
point's distance from every home.

### 2026-12-20 · Draws evenly over the ring's area, if chosen (0.7.0)

**Configure…** offers **How the distance is drawn**. The new choice spreads points evenly across the ring. The other
choice is the draw the step has always made, and it puts more points near the inner edge. A step keeps the draw it had.

### 2026-12-11 · Points are moved in the kernel (0.6.1)

The points are moved by the kernel, a little faster. Each lands where it did before for the same seed.

### 2026-11-30 · Says how far its points moved (0.6.0)

The receipt states the least, median and most distance a point moved. This was measured by **Compare point sets**,
retired the same day. Measured on a sphere, so it lies inside the distances set.

### 2026-11-28 · The Preview draws where the points move (0.5.0)

**Configure…**'s Preview draws where each point was, faint, and where this seed moves it. It had given only how far
the points moved. It reads the whole layer where the source holds one, where it had read the first 500.

### 2026-11-23 · Show me how (0.3.0)

**Configure…** offers **Show me how it works**: a made-up home: the distance it will not stay within, the distance it will not pass, and where the seed set moves it.

### 2026-11-22 · On the standard (0.2.0)

Moved to the standard Inspector: the distances and the seed are in **Configure…**, and the sentence says it is a
teaching step, not a privacy guarantee.
