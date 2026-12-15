# Join a table to the study area

_Created 2026-10-25 · Updated 2026-12-14_

**A join.** It takes a table of values and a study area whose parts are named, matches each row to
the part it names, and hands on polygons that carry the value. A map downstream can then shade
them.

## What it does

A rate per sub-district and a boundary of sub-districts are two separate things until something
puts one onto the other. Without that, the only map you can draw from a table of measures is a map
of where the rows are, which for most data is a map of where people live.

What is being joined is **a table and another table with geometry**. A GeoJSON feature, a shapefile
row and a GeoDataFrame row are each a row with a geometry column, so a boundary file carries
attributes exactly as a CSV does. This widget matches the two on one named column.

## What you connect

- **records** — a table. Any widget that emits one will do: an imported table, a rate, a case
  series. The column you match on must be one of its key columns.
- **area** — a study area whose parts carry names. An area drawn by hand has no named parts, so
  there is nothing to key on and this says so rather than drawing an empty choropleth that looks
  like a finding.

**Or a polygon layer.** Connect a *Polygon layer* in place of a study area when there are many parts. The layer's
name property is what rows are matched on. Connect one or the other.

**Joining twice** adds a column: what a polygon holds is kept. Join coverage and then zero-dose counts and
each LGA carries both, which is what a rule needs to read both. A layer joined this way can be matched on
a code, which matters where names repeat.

## How to use it

Select the step. Its panel says what it will do, or, before a run, that the column naming each part is still to be
chosen. Press **Configure…**:

| Setting | What it decides |
| --- | --- |
| **Column naming each part** | Which of the table's columns holds the part's name. Where none is chosen, the column naming the most parts is proposed, saying how many it names: a census from Census tables carries `geoboundaries_name`, which names a study area from geoBoundaries. A run with none chosen joins on the proposed column where it names each part once. A column of the parts' IDs, such as `geoboundaries_id`, is matched on the IDs, so two parts with one name each take their own row. |
| **Match names** | *Ignoring capitals, punctuation and spacing*, or *Exactly as written, capitals aside*. |
| **Frames from** | Optional: a column whose values are frames (below). |
| **Shade by a class** | Optional: a column whose values are classes, not quantities. |

**Before** shows the table as it reaches the step and the study area's parts by name. **After** shows each part with
the value it takes, how many take one, the rows that name no part, and anything else found, such as a name given by
two rows. Both change as the settings do; nothing reaches the workflow until **Apply**. The parts of a polygon layer
are known once the workflow has run. The study area's own panel lists its parts too, under **View the parts**.

**Show me how it works**, in **Configure…**, walks three made-up parts and a table of three rows through the matching
chosen: a row that matches as it is, one that matches only once punctuation is set aside, one that names no part, and a
part no row names. The two tables joined, the study area's parts and the table, stand beside the drawing, each row
marked in words with what happened to it.

### Choosing how names are matched

Names are compared for **equality**, never for resemblance. There is no similarity score and no
threshold to set, because a name either is the name of that part or it is not.

Ignoring punctuation and spacing is what matches `St. George, Camberwell` to
`St. George  Camberwell`. It will **not** match an
abbreviation to a full name, or a historical spelling to a modern one, and it says so rather than
guessing.

If your files differ by more than punctuation, this widget is the wrong tool and will tell you
which rows it could not place. Fix the names at the source, where the correction is a fact about
the data rather than a setting on a step.

## Reading what you get

Polygons, one feature per part, each carrying the matched row's value and the rest of its columns.
The parts are kept separate rather than dissolved.

- **A part no row names** is drawn and left empty, in a neutral shade — never in the lowest class.
  An unmatched boundary drawn pale reads as a finding of low incidence, which is the opposite of
  what it means.
- **Two parts sharing a name** both take the value. That is true of a rate and is **not** true of a
  count: Streatham is two polygons, and both carry its rate, which is why Snow's 32 sub-districts
  draw as 33 parts.
- **The parts of one unit are not two places.** A municipality of several islands is one unit of several parts:
  each part takes the value, and none of this is reported as a repeated name. Rio de Janeiro state's 92
  municipalities draw as 155 parts.

The receipt records the column matched on, the normalisation used, how many rows matched, how many
did not, and every part left without a value, so a figure made from this can say what produced it.

## What it will not do

- **It will not guess at a name.** No similarity, no threshold, no review band. A row it cannot
  place is reported, not approximated.
- **It will not aggregate.** Two rows naming the same part are a duplicate-key problem in the
  table, and are reported as one rather than quietly summed or averaged.
- **It will not join a finer table on its first rows.** With no column chosen, a table naming each part in several
  rows (Nigeria's 774 LGAs, each with its state, joined to the 37 states) stops the run, saying the table is finer than
  the study area: use a table with one row per part, or a study area at the table's level.
- **It will not decide whether the number is worth mapping.** Whether the rate was computed over
  the right denominator, whether the classes are honest, and whether a reader will take area for
  magnitude are questions this widget does not answer.

## Frames

**Frames from** names a key column whose values are frames, such as `measure` holding `dtp1_2005` to `dtp1_2024`.
Each part then carries one value per frame, and an interactive map can play through them. The part's single value is
the last frame's. A key repeated across frames is expected; a key repeated within a frame is reported.

## History

### 2026-12-14 · A count joined stays a count (0.9.3)

**Changed:** a count joined to the areas stays a count, so a Map shading it says **A count shaded on areas**.

### 2026-12-09 · Before counts records (0.9.2)

**Fixed:** Before counted a wide file's values, one per record per column, so a file of 400 records read as 1,200 rows.
It now counts records.

### 2026-12-01 · Columns from the last run (0.9.0)

**Fixed:** where the table's columns cannot be read up the workflow, as with a table from satellite files, Configure… lists
the columns of the table the last run made. It showed the table's rows in its preview while its lists said *Connect a
table first*.

### 2026-11-30 · Countries by their codes (0.9.0)

A column of ISO country codes, two-letter or three-letter, now joins to the world's countries. Each part is matched on
its code where the column gives more codes than names or IDs, and the result says so.

### 2026-11-30 · The column to map, on a wide file (0.8.0)

On a wide file, Configure… asks which of its columns to map, offering the file's own columns; with none chosen, the first is mapped and the receipt says so. Each part takes that column's value once, where the first stored row won and every part was reported as more than one row. The melt's key is no longer offered as the column naming each part or as a class; as frames it is offered as the file's columns, "each of its columns: ...", one frame per column, and the Before pane counts records.

### 2026-11-21 · The levels said before a run, and IDs joined on (0.6.0)

A census table from Census tables connected to a study area at another level is said to be, in the panel and in
**Configure…**, before anything runs: *The table is Nigeria's census at ADM2, 774 rows; the study area is at ADM1*,
naming the census table at the area's level. The table's level is the one Census tables matched it on, its area's from
its boundary's ID. A table from a file or another address states no level, and is checked by its rows when it runs.

A column giving the parts' IDs, as `geoboundaries_id` does, is joined on the IDs. Matched by name, Nigeria's five LGA
names held by two LGAs each (Obi, Bassa, Ifelodun, Irepodun, Surulere) gave both one row's count.

### 2026-11-21 · A run proposes the column (0.6.0)

A run with no column chosen joins on the column the dialog would propose, where it names each part once. Joining
Nigeria's LGA table to its 37 states, with no column chosen, stopped on *The table has no column ""*. Now it stops on
what is wrong: the table names each state in about 21 rows, because it is finer than the study area. The dialog
says the same beside its proposal.

### 2026-11-21 · Show me how shows both tables (0.5.0)

**Show me how it works** shows the study area's parts and the table beside the drawing, each row marked with what
happened to it; it drew only the parts, all black. The parts are drawn as districts with uneven borders, and each
part keeps its value as the next row is joined. It is in **Configure…** only, where it was also in the panel.

### 2026-11-20 · On the standard (0.4.0)

Every setting moves to **Configure…**, with the table and the parts **Before** and each part's value **After**. The
column naming the most parts is proposed where none is chosen, and the panel says before a run when none is: a run
used to stop on an empty column name. **Show me how it works** is new.
