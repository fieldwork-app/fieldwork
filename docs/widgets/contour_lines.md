# Contour lines

_Created 2026-12-09 · Updated 2026-12-25_

## What it does

It draws lines joining places of equal value on a raster: on an elevation model, lines of equal height, as a printed
map shows the hills. Every 100 m from 0, for example: a line at 100 m, at 200 m, and so on, over the range the raster
holds.

Each line carries its height. Every fifth level is a **major line**: Map draws it thicker and writes its height on it.

A line is placed between cell centres, where the level falls between their values. It is read from the raster, not
measured there. Where a cell has no value, the line stops: nothing is filled in.

It is a step that **takes a raster** (`raster`) and **gives lines**, or **the area below each level** as polygons. It
sits under **Spatial operations**.

**The area below each level.** Chosen in **Configure…**, it gives polygons in place of lines: for each level, where
the raster is below it, such as the ground below a sea level. A cell at the level is not below it. A cell with no value
is left out, as a hole. The area stops at the centres of the raster's outer cells.

**Bands below each level.** With a step set, such as 0.5 m, each level's area is given again for every step deeper:
the ground at least 0.5 m below, at least 1 m below, and so on, each drawn inside the one above it. Map shades them in
blues, darker for deeper, and its key says how far below the level each shade is. The step's area counts the ground
below the level once, not once per band.

**Several rasters.** Drop a second raster on the step and it is added as **Raster 2**, then **Raster 3**, and so on;
nothing is replaced. Every raster is traced at the same levels, taken over the range all of them hold together, so a
line at 2 m means 2 m on each. The result says how many rasters were traced.

**Levels from a table.** Connect a table to **Levels** and each distinct number in one of its columns is a level, such
as a height worked out by an earlier step. With no column chosen, it reads the table's value column, or its only
column of numbers; where there are several, choose one in **Configure…**. The table's levels are used in place of the
interval.

## How to use it

1. Connect a raster to **Contour lines**: **Raster input**, reading a GeoTIFF or the files of an elevation model, or
   **Clip raster**.
2. Press **Configure…**. Choose:
   - what **It gives**: a line at each level, or the area below each level, as polygons;
   - the **Interval**, in the raster's unit, such as 100 for every 100 m;
   - **Starting from**, the level the interval counts from, usually 0;
   - or type **these levels only**, such as 100, 250, 500;
   - or, where a table is connected to **Levels**, the column its levels are in;
   - for the area below each level, **Bands below each level, every**: a step in the raster's unit, or empty for one
     area per level;
   - which levels are **Major lines**: every fifth, by default;
   - **How each line is drawn**: as traced, simplified, or smoothed and then simplified, the one a new step starts
     with, and the tolerance in metres: 45 m to start, about half a cell of a 90 m elevation model.
3. Press **Apply**, then connect the lines or polygons to **Map**, with the study area or a polygon layer. Changing
   what it gives removes a connection the new output does not fit; **Configure…** says which before you apply.
4. Run. The step says how many lines it drew, at how many levels, and how long they are in all.

## What it will not do

- It will not trace a streamed raster, one too large to keep whole. Its kept copy is coarser than the raster, so its
  lines would be too. Choose a smaller study area.
- It does not label every line. Only the major lines carry their height, and a label that would cover another is left
  out. Hover over any line on the interactive map to read its height.
- It does not draw contours over a raster on Map yet. They are drawn over a study area or a polygon layer.

## History

### 2026-12-25 · A raster in UTM, and a cell at the level (0.7.0)

**Added:** a raster in WGS84 UTM is traced in its own zone, in metres: the tolerance of a simplified or smoothed line is
in the zone's metres, and its length too. The lines, and the area below a level, are taken back to longitude and
latitude, as every layer is held.

**Fixed:** a level was compared in 64 bits with cells held in 32. A cell exactly at the level counted as below it, so a
line could be drawn round a cell at the level. The level is now compared as the raster holds it, as Clip raster's is.

### 2026-12-25 · Area follows the outline’s straight edges (0.6.0)

**Changed:** The area below each level is measured on the WGS84 ellipsoid with each edge straight in longitude and latitude, as GeoJSON defines an outline and as the map draws it. Until now each edge was taken as the shortest path over the Earth. On administrative boundaries the two differ by 0.2% or less; on a drawn box several degrees wide, by up to about 1%.

### 2026-12-14 · A drawing in Configure… (0.5.0)

**Added:** Configure… draws the lines its settings give over the raster the last run traced, beside the settings, and
draws them again as they change. It says how many levels and lines that gives. Run the workflow once to see it.

**Fixed:** with **Bands below each level, every** set, the drawing shows the bands, as a run gives them.

**Fixed:** with no raster connected, the drawing asks for a run instead of showing the raster that was connected.

**Fixed:** an interval finer than ten decimals, such as 0.00000000001, gives each level once. Each was given ten times.

**Changed:** where tracing would take more than three seconds, Configure… says how many more levels, over how many cells,
and about how long, and draws them when you choose **Draw anyway**. **Run workflow** asks the same; answer Cancel and the
step stops, saying why. The time is estimated on your device from the first level traced.

### 2026-12-10 · Bands below each level (0.4.0)

**Added:** **Bands below each level, every**, in **Configure…**, gives the area below each level again for every step
deeper, each band carrying its depth below the level. Map shades them in blues, darker for deeper.

**Fixed (PR #42 review, 2026-12-11):** A band step of 0, below 0 or not a number gives one area per level, as with no
step, where it looped without end; Configure… refuses an infinite step. A step finer than a millionth keeps its bands'
depths apart. Rings of the area below are wound as RFC 7946 asks: the outer ring anticlockwise, a hole clockwise.

### 2026-12-10 · A computed level offered; another raster from the Inspector (0.3.1)

**Fixed:** a level worked out by rules, such as the sea level at a tide gauge, is offered as the column of levels. Rules
write it as a key column declared a number, and every key was left out. An identifier, such as a gauge's number, is
still not offered.

**Added:** **Add another raster** in the Inspector reads a raster beside those held, as a drop on the canvas does.

### 2026-12-10 · The area below each level (0.3.0)

Gives the area below each level as polygons, in place of lines, chosen in Configure…. A declared key, such as a tide
gauge's number, is no longer offered as the column of levels.

### 2026-12-09 · Several rasters, and levels from a table (0.2.0)

Reads several rasters, each traced at the same levels, and takes its levels from a column of a connected table.

### 2026-12-09 · Added (0.1.0)

Traces a raster's levels as lines, each with its height, the major ones labelled on the map (experiment 250).
