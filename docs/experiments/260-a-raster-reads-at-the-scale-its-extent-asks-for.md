# 260 · A raster reads at the scale its extent asks for

_Created 2026-12-16 · Updated 2026-12-16_

**Status:** tried — measured and designed on 2026-12-16, built the same day in Raster input 0.21.0, and three defects found in review of it (below). Follows [Experiment 221](221-large-rasters-with-terrio.md) (terrio, Fieldwork's raster engine) and [Experiment 198](198-a-published-grid-read-at-points.md) (where a file's cells lie). Answers the practitioner's ask of 2026-12-15: *"We should be able to adjust the CHMv2 scale according to boundary level"*.

## The question

A study area at ADM1 cannot be read at a 1.19 m cell. Fieldwork already knows this and already does something about it — it keeps a copy reduced in blocks of its own. The question is whether the file's **own overview levels** should be read instead, and if so, when.

## What was measured

All of it on 2026-12-16, in Node against this tree's `build/`, on one CHMv2 tile over Manila (23.4 MB, `chmv2-manila-120.93-121.05E-14.52-14.68N.tif`) and on GHS-POP 2020 at 3 arc-seconds (12.0 GB, 432,002 × 213,822 = 92,371,531,644 cells), with GDAL 3.12.2 through rasterio as the second reader.

### One tile is already past what a tab keeps

The Manila tile is 11,186 × 14,913 = **166,816,818 cells** read onto latitude and longitude, against the 166,400,000 a window may keep (`MAX_RASTER_CELLS`, `src/raster-limits.ts`). One tile of the two provinces' many, and it is over the line by 416,818 cells. The practitioner's measurement of 2026-12-15 stands: the pair at full resolution is about 223 billion cells and 15 GB.

### The file carries its own levels, and they are stored, not computed

Six of them, which GDAL reports as `[2, 4, 8, 16, 32, 64]`:

| level | cells | of full | cell size |
| --- | --- | --- | --- |
| full | 11,186 × 15,411 | 1 | 1.19 m |
| 0 | 5,593 × 7,706 | 1/2 | 2.39 m |
| 1 | 2,797 × 3,853 | 1/4 | 4.78 m |
| 2 | 1,398 × 1,926 | 1/8 | 9.55 m |
| 3 | 699 × 963 | 1/16 | 19.1 m |
| 4 | 350 × 482 | 1/32 | 38.2 m |
| 5 | 175 × 241 | 1/64 | 76.4 m |

At 1/64 the two provinces come to about 54 million cells, which a tab holds. That is the level the practitioner's figure of 76 m names.

### A window can be read at a level, and the window is in that level's own cells

`readBand(band, window, overview)` takes both. Measured on level 2: a window of 40 × 30 at offset (100, 80) returns exactly the slice of the whole level at that offset. The same window given in full-resolution cells — (800, 640), 320 × 240 — returns 76,800 cells **without complaint**, from the wrong ground. Nothing refuses a window expressed in the wrong grid; it answers with real numbers about somewhere else.

### The levels are in the file's grid, not in Fieldwork's

This tile is in Web Mercator. Fieldwork's own header reader says 11,186 × 14,913; terrio and GDAL both say 11,186 × 15,411. Both are right about different grids: `sourceProjection` records the file's 15,411 Mercator rows, and Fieldwork reads them onto 14,913 rows of latitude. The overviews halve 15,411, not 14,913.

**So a level cannot be chosen by dividing Fieldwork's window by two to the something.** It has to be read in the file's grid and placed onto latitude and longitude, which is what the full-resolution Mercator read already does (check 74).

### For a value, the producer's overview is what Fieldwork's own reduction computes

Over a 60 × 60 patch of level 0, **3,599 of 3,600** cells equal the mean of their 2 × 2 block within half a unit; the one that does not is rounding. CHMv2's overviews are averaged, and Fieldwork's block reduction with `how: 'mean'` computes the same number.

**So for a value raster the gain is cost, not correctness.** Median of three runs on the whole tile, Fieldwork's reduction against reading the level:

| | reduce in blocks | read the level | |
| --- | --- | --- | --- |
| 1/4 | 955 ms | 14 ms | 68× |
| 1/8 | 890 ms | 4 ms | 222× |
| 1/64 | 877 ms | under 1 ms | over 870× |

The reduction costs the same at every factor because it decodes every full-resolution cell whatever it then does with them. The level costs what the level costs.

### For a count, the producer's overview is not a count

GHS-POP carries overviews too, `[2, 4, 8, 16, 32]`, and they are averaged as well. Over a populated patch of Manila, 64 × 64 cells of level 1 against the 128 × 128 full-resolution cells under them:

- the overview cell equals the **mean** of its block in 4,096 of 4,096 cases, and the **sum** in 154;
- 15,529 of the 16,384 full-resolution cells carry people, 2,969,622.8 of them;
- those same people, read off the overview as though its cells were counts, come to **742,405.7** — a quarter of them, which is the factor squared.

At level 5 it would be one 4,096th. **A count raster must not take the producer's overview as counts.** Multiplying by the factor squared recovered the total here exactly, because the mean over a complete block is the sum over the factor squared — but that holds only where the block is complete and nothing is no-data, which is the file's edge and the coastline, and is not measured.

## The design

1. **A level is chosen from the extent**, in the file's own grid: the coarsest level whose window still covers the asked-for ground at or finer than what a tab keeps. Full resolution when the window already fits.
2. **A value takes the level. A count keeps the block sum.** The measure decides, as it already decides `sum` against `mean` today (`rasterMeasure(...).kind`). A file with no overviews keeps the block reduction whatever its measure.
3. **The level and its cell size are stated** in the dialog before Apply, kept in the step, and written into the receipt beside the window — a reader who sees 76 m cells should be able to see that the file's own level 5 is where they came from, and not Fieldwork's arithmetic.
4. **Not a cap.** This reads what the area asks for at the coarsest level that still covers it. No number is being chosen (`limits-are-discovered`, `no-limits-without-decision`); `MAX_RASTER_CELLS` is the measurement already made, and this is how a file answers it.

### What was kept could not be read again, found in review 2026-12-16

A kept window travels as its source, its window and its digest, and is read again on another device or after a
reload. The level read broke all three ways of doing that, and no test covered the re-read at all. Found by Gemini's
review of pull request #61, confirmed by a test that fails while each defect is there.

| What it did | Why |
| --- | --- |
| A window over **part of a level** was refused the moment it was saved | The asset's check read `level.cells` as the cells kept. The dialog writes the level's own grid there, so the two agreed only when the window was the whole level — which a study area inside a tile never is. A sub-window asset therefore could not be saved at all. |
| Read again, a level window was refused as **"kept whole, more than a tab reads back"** | The guard asked `!asset.streamed`, and a level asset has no `streamed`. It asks `keptIsReduced` now, which is the question: whether the kept copy is the source's full cells. |
| The window to read again **could not be derived** | Only the full-resolution window was kept. A level's window is computed from the boundary *at that level*, not by dividing the full-resolution window, so re-deriving it lands a cell away — real numbers about the wrong ground, which the digest check then reports as "the source has changed". The level's own window is recorded on the asset now and read back, so nothing is derived. |

A fourth, in the same code: bands held for a dropped remote connection were keyed by url and window alone, so the
same window at two levels shared one key and the first read's bands were served as the second's. The key carries the
level.

What this says about the design is that the level is a second grid the asset lives in, and every place that reads an
asset's window had been written for one. Three of the four defects are the same mistake: a question asked about
`streamed` where it is really about *the kept copy being coarser than the source*.

## What this does not establish

- Nothing here was measured over Upper Uele and Ituri. The 223-billion-cell figure is the practitioner's of 2026-12-15, and the 54 million at 1/64 follows from it arithmetically, not from a read.
- Whether CHMv2's other tiles carry the same six levels. One tile was read.
- Whether the factor-squared recovery of a count holds at a file's edge or around no-data, which is exactly where it would not.
- Whether any producer ships overviews built with nearest rather than averaging, which would make a value's level wrong in a way this design would not notice. Both files measured here average; the Manila tile's `sourceProjection.resampling` records `nearest`, but that is Fieldwork's own reading of the Mercator rows, not the file's overview rule.
- Anything about NetCDF, which is not streamed and is refused as before.
- That a level window read again gives back the bytes that were kept. The tests above hold the grid, the window and the
  level the re-read asks for, and `writeGeoTiff` writes no overviews, so nothing in the suite reads a level from a file
  twice and compares. Until a file with levels is read, kept and read again — by hand or by a browser test over a fixture
  that carries them — the round trip is argued and not measured.

## What to build

- The level chosen from the window's cells in the file's grid, with the measure deciding whether the level or the block sum is read.
- The level and its cell size in the dialog, the step and the receipt.
- A Validation Lab check that the cells kept are the file's level and not a resampling of Fieldwork's own: GDAL reads the same level, and the two are compared cell for cell.
