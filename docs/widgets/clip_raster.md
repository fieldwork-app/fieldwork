# Clip raster

_Created 2026-11-18 · Updated 2026-12-24_

**A raster cut to a boundary, cell by cell.** The population living inside a district rather than in its bounding box.

## What it does

It keeps the cells of a raster that fall inside a boundary, at the raster's own resolution, and sets every other cell
to no data. Nothing is resampled, reprojected or filled. Cells outside are still in the grid, marked as no data, so
the grid keeps its shape and its place on the ground.

## What you connect

| Input | What it takes |
| --- | --- |
| **Raster to clip** | a Raster input, or another Clip raster |
| **Study area** | the area whose boundary is copied as the cutline |
| **Levels** (optional) | a table of one row, whose column gives the level to keep the cells below |

## How to use it

**Configure…** sets four things, and none of them is written until **Apply**:

| Setting | Choices |
| --- | --- |
| **Keep a cell when** | *the boundary covers any part of it* (all touched), or *its centre is inside the boundary* |
| **Margin beyond the boundary** | 0 to 1 cell. A margin needs the raster to reach that far past the boundary; Raster input's one-cell margin gives it that. |
| **Boundary** | the study area's, or this step's own once one has been drawn |
| **Keep only the cells below a level** | a level, in the raster's own unit; or, with a table on **Levels**, the column that holds it. A cell at the level is not below it. |

**Draw the boundary on the map…** opens the study area's shape over the raster, to adjust it for this step alone. The
study area is not changed. The map previews how many cells would be kept as the boundary moves. It edits a single
polygon; a boundary with holes or several parts is kept but cannot be edited there.

**Result** says how many cells the last run kept inside the boundary, and how many of them hold a value. With a
level, it says how many cells are below it.
**Download GeoTIFF** gives the clipped grid without a run; **Add raster map** puts a Map after it.

## What it will not do

- **It will not fill no data**, inside the boundary or in the margin.
- **It will not weight a cell by how much of it is inside.** A cell is kept whole or not at all.
- **It will not resample or reproject.** A raster in latitude and longitude is clipped in latitude and longitude, and one
  in UTM in its own zone: the boundary is taken into the zone, and the clipped raster stays in it.
- **It will not change the study area** when its own boundary is drawn.
- **It will not take several levels.** A table on **Levels** must hold one row: choose it with **Select rows** first.

## Where it is used

No worked example uses it today. The Old Naledi example did, until it was retired on 2026-11-11
([audit](../audits/old-naledi-audit.md)).

## History

### 2026-12-25 · A raster in UTM, and a cell at the level (1.6.0)

**Added:** a raster in WGS84 UTM is clipped in its own zone. The boundary is taken into the zone, the cells kept are the
raster's own, and the clipped raster, and its download, stay in the zone. Checked against shapely in the lab (check 94).

**Fixed:** *Keep only the cells below a level* compared a cell held in 32 bits with the level in 64. A cell exactly at
the level, such as −0.05 in a raster of reflectance, was held as −0.0500000007 and kept as below it. The level is now
compared as the raster holds it. On Sentinel-2's band 11 around Manila, 51 cells of the window were kept that are at the
level, not below it.

### 2026-12-24 · The map editor in the standard dialog (1.5.0)

**Changed:** the map editor for the clip boundary is the standard step dialog: its heading, a 44 px ×, and **Cancel** and
**Apply** at its foot. **Apply** stays disabled until the shape is valid, and Cancel, × and Escape now ask before
discarding a changed clip boundary; before, Cancel discarded a drawn shape without asking.

### 2026-12-21 · The clip dialog no longer asks for a name (1.4.2)

**Changed:** the dialog that draws the cutline is the study area's dialog, and its name field was relabelled
*Clipped raster label* -- a second control for a name the panel already takes through **Apply label**. The field is
gone from both widgets; name the step in its panel.

### 2026-12-10 · The boundary of the study area connected (1.4.1)

**Fixed:** connecting a different study area copies that area's boundary. The first one connected was kept: in the
sea-level example, Surigao's ground was clipped with Manila's box, and the run stopped because they did not overlap. A
level worked out by rules is now offered as the column holding the level.

**Fixed (PR #42 review, 2026-12-11):** A table connected to levels is read whether or not Configure… was applied, as its
sentence says. One record holding two columns of numbers counts as one row, not two. A clip of a clip below a level no
longer carries the first clip's level. The Inspector reads the level without the sentence's full stop ("below 15 kept",
not "below 15. kept").

### 2026-11-18 · The standard Inspector (1.2.0)

Moved to the Inspector every touched widget takes (experiment 186): Name, Inputs, Settings with Configure…, Result.
The inclusion rule and the margin had been edited directly in the panel and saved on each change; they are now in
Configure… with the choice of boundary, and saved together on Apply. The panel's description of its processing
parameters was removed, and Result now reports the cells kept.

### 2026-11-19 · A streamed raster is not clipped (1.2.1)

A raster too large to keep is streamed (Raster input, History), and a clip of it would be as large. Clip raster says
so and points to Sample a raster, which reads a streamed raster over areas or at points.

### 2026-11-20 · The boundary named by its digest (1.3.0)

The receipt names the boundary by the SHA-256 of its GeoJSON, which anyone holding the project can recompute, instead of
writing out its coordinates.

### 2026-12-10 · Only the cells below a level (1.4.0)

Keeps only the cells below a level, typed in Configure… or read from a column of a table connected to the new
**Levels** input. The receipt states the level, the column and how many cells were kept.
