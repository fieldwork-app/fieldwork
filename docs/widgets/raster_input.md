# Raster input

_Created 2026-11-09 · Updated 2026-12-25_

**A window of a GeoTIFF or NetCDF grid around the study area, kept in the project.** A population surface, a terrain model, a geoid.

## What it does

It reads a single-band GeoTIFF in latitude and longitude (WGS84, EPSG:4326), in WGS84 UTM (EPSG:32601 to 32660 north and
32701 to 32760 south) or in Web Mercator (EPSG:3857), or one grid from a NetCDF-4 file, and keeps only the cells around the
connected study area, at the file's own resolution. A Web Mercator file is read onto latitude and longitude. A UTM file is
read in its own zone, its cells as they are: the study area is taken into the zone to choose the window. Nothing else is
resampled or reprojected. What it keeps travels with the project, so a run does not read the file or its address again.

## What you connect

**Study area**: the window kept is the area's bounding box, with an optional margin of one cell.

**Satellite files**, optional: the files **Search a satellite catalog** found. Connected, the step reads them instead
of a GeoTIFF.

## How to use it

**From satellite files, such as an elevation model.**

1. Add **Find satellite products** and choose **Elevation**: Copernicus DEM (90 m) or NASADEM (30 m).
2. Add **Search a satellite catalog**, connect the product and the study area, and search.
3. Connect the search to this step's **files**, and the study area to **area**.
4. Run. The step reads each file's part of the area's bounding box and lays the parts side by side into one raster,
   at the files' own cells. It is read again at each run, not kept in the project.
5. Select the step: **Result** says what the run read. **Configure…** says which files and product, offers the layer
   where the product has more than one, and shows what the last run read: the files, the cells, their size and the
   grid. Change the files in **Search a satellite catalog**.

**From tiles on this computer, such as DeltaDTM.** A terrain model often comes as many files, one for each square of
the globe.

1. In **Configure…**, choose several GeoTIFF files at once, or a whole folder under **Or a folder of GeoTIFF tiles**.
2. Each file is placed by its header, which takes a few seconds for a few thousand files. The files reaching the study
   area are chosen and listed first; the files around them are listed unchosen; the rest are counted.
3. The **Preview**, beside the settings, draws the files around the study area, each from the small copy
   kept inside the file, in one colour scale, with the chosen files outlined in orange and the study area dashed. Each
   file carries its name. Where the whole name does not fit, the map shows only the part that differs between files,
   such as N14E120, and says under the map what it left out. Where even that does not fit, the map shows the file's
   number in the list. Tick or untick a file in the list, or click it on the map.
4. **Apply** reads each chosen file's part of the area's bounding box and lays the parts side by side, at the files'
   own cells, into one window kept in the project. The step keeps each file's name, size and digest.


**Population from WorldPop, for the study area's country.** Configure… offers WorldPop's population raster for the
country the study area states, in either release, under *Population source*:

| Release | Years | What it is |
| --- | --- | --- |
| **Global2 R2025A** | every year, 2015 to 2030 | Constrained to settlements, 100 m, national totals scaled to the UN World Population Prospects 2024. An alpha release (September 2025) that WorldPop says may change. 242 countries. Cite doi:10.5258/SOTON/WP00839 |
| **Global1** | every year, 2000 to 2020 | Unconstrained, 100 m |

**Global2 also by age and sex, and at 1 km.** Under *What to download*, choose everyone of all ages, or one sex and age
group: both sexes, females or males; under 1, 1 to 4, then five-year groups to 90 and over. At 100 m you can also take
each sex of all ages. Choose 100 m or 1 km under *Resolution*. Each kind of file is its own WorldPop dataset, and the
dialog gives its citation: 1 km totals doi:10.5258/SOTON/WP00840, age and sex at 100 m WP00841, at 1 km WP00842.
WorldPop does not list their sizes, so the dialog gives none.

Choose the year your project needs; a year chosen in one release stays chosen in the other where both publish it. The
download link gives the file's size, where it is known, and the time it takes. The country is
set once, on the study area; where the area states none, Configure… asks for it and keeps it there. **Across a
border**, where the study area states several countries, Configure… offers those, one file at a time: this step reads
one file, so the part of the area in another country has no population from it.

**Or from GRID3**, under *Population source*: GRID3's 2025 estimates for the 52 countries of sub-Saharan Africa, one file
per country. They are modelled top-down, from national projections
spread over settled areas; they are not official government statistics and carry no uncertainty layer. Where GRID3
publishes nothing for the country, the dialog says so. The download is your browser's, as WorldPop's is.

**A window travels as its source, not its cells.** A country's window is hundreds of megabytes, so a workflow file or
project carries where the window came from, which part was kept, and its digest, not the cells. A GeoTIFF chosen on
this computer keeps the file's digest too. Opened on another computer, the step's Result says the window is not on this
device yet. **Configure…** then opens on **The kept window**: **Read the window again** for one read at a web address, or
a file chooser naming the same file, which is not the chooser for a new file below it.
The file is checked against the digest first, and the window read again against the window that was kept; either
differing is refused, and nothing is kept.

**The kept window is in the dialog.** Once it is on this device, **Configure…** shows its record (where it came from,
the part kept, its digest) and **Download GeoTIFF**, the kept window at native resolution with its georeferencing and
source metadata.

**The WorldPop or GRID3 file you were pointed to is recognised.** Chosen from disk under the name WorldPop gave it, its source
record fills in: the country and year, the release, WorldPop as provider, its licence, and its units, *people per
pixel*, which WorldPop's files do not carry themselves. Change any of it that says otherwise. A file under any other
name is not guessed at.

**Or GHS-POP**, the JRC's global population grid, for any country and every five years from 1975 to 2030 (2025 and
2030 are projections). Choose the year and press **Read the window from JRC's copy**: only the part of the global grid
over your study area is read, from JRC's copy on Amazon Web Services, so nothing is downloaded first, and the area read
is sent to that server. It counts residential population, spread over the volume of residential buildings, so it is
weaker where buildings are hard to see, and should not be set against GHS-BUILT in the same analysis.

The step's panel holds its **Label**, its study area, one sentence saying what it keeps, and **Configure…**, the standard
dialog, which takes the whole window: **Settings** and **Decisions** on the left, **Preview** on the right. The
preview gives the file's size in cells and the window kept, and draws the file with the study area dashed over it: a
file on this computer from the small copy kept inside it, a file at a URL, a NetCDF grid or the kept window as its
outline. On a narrow screen the preview comes after the settings. **Apply**
reads the window and keeps it, with a bar showing how much of the window has been read, then how much of a chosen file
has been checked; **Cancel** or × leaves the step as it was. A NetCDF file shows the words without the bar.

| In Configure… | What it does |
| --- | --- |
| **GeoTIFF or NetCDF file** | Choose a file on this device, or several GeoTIFF files to read them as tiles. A large file is read in parts: only the window is read. Several GeoTIFF files are read as tiles |
| **Or a folder of GeoTIFF tiles** | Choose a folder: every GeoTIFF in it is placed, and those reaching the study area are chosen |
| **Files to read** | Shown for tiles: the files reaching the study area, chosen, then the files around them. Files that could not be read are named with the reason |
| **Variable** | Shown for a NetCDF file holding more than one grid: choose which. DTU25MSS, for one, holds the mean sea surface and its uncertainty |
| **Or a GeoTIFF at a URL** | Give its address and press **Read**. Only the header and the window are fetched |
| **Download the whole file** | Offered with a URL, with the file's name, source and size: download it while connected, keep it on this laptop and choose it above |
| **Extra source coverage** | One cell more around the area, for clipping or for reading a value between cells near the edge |
| **Source metadata and citation** | Who made it, its terms, and how to cite it: entered by you, kept with the window |

**A grid whose values sit at nodes**, as a geoid grid's do, is read as the cells around those nodes, half a cell out,
and the panel says so. A NetCDF grid always is: its latitudes and longitudes are where its values sit.

**A NetCDF file** must be NetCDF-4 (HDF5 inside), with one-dimensional coordinates named `latitude` or `lat` and
`longitude` or `lon`, evenly spaced, west to east. Its fill value, scale factor and offset are applied. Its reader
is saved with the application when Fieldwork is opened while connected.

**WorldPop's list of countries and years** is kept with Fieldwork, since WorldPop's site does not let a browser read
it.

**A file at a URL is read in about twenty parts**, and the dialog says how far it has got. A part whose connection
drops is tried again, up to four times, with a longer pause each time. If the connection stays down, the dialog says
where it stopped; what was read is kept while the page is open, and **Apply** again carries on from there.

**A study area reaching past the raster** keeps the part the raster covers. The dialog says how far past which edge,
and the run records it as a data issue, *Area beyond the raster*. Only an area that
does not overlap the raster at all is refused.

**A window past what a tab holds is read at the file's own level**, where the file carries levels and the raster is a
value. Most published GeoTIFFs carry reduced copies of themselves, made by whoever published the file: a CHMv2 tile
carries six, from half its cell size down to a sixty-fourth, about 76 m. Fieldwork reads the finest of them whose window
a tab can hold, exactly as the file holds it. Before **Apply**, the dialog says which level it will read, how many the
file carries, and what that level's cells measure on the ground; the step and the receipt say the same afterwards, so a
reader who sees 76 m cells can tell they are the file's own and not Fieldwork's arithmetic.

**A count keeps the blocks instead.** A file's level is its publisher's *average* of the cells under it, and an average
is not a count: read GHS-POP's first level as though its cells were counts and a patch of Manila holding 2,969,623
people comes to 742,406, a quarter of them; at its fifth level, one part in 4,096. So a raster whose unit is a count of
people is reduced in blocks, each summed, which reads the real cells. A file carrying no levels is reduced in blocks
whatever its unit.

**A file in Web Mercator**, such as Meta's canopy heights (CHMv2), is read onto square cells of latitude and
longitude, as wide as the file's columns. Each cell takes the value of the file's cell under its centre, so values are
copied, never averaged. Some of the file's rows fall between cell centres and are not read: about 3 in 100 near Manila,
half at 60° north. The dialog says the file's own size beside the grid it is read onto.

## What it will not do

- **It will not reproject any other coordinate system.** A GeoTIFF in neither WGS84, WGS84 UTM nor Web Mercator is
  refused, named.
- **It will not read a picture.** A GeoTIFF of colour bands, such as a scanned map, is named as one and sent to
  Georeferenced map image, which draws it as ground; its colours are ink, not values to measure.
- **It will not read a file at a URL whose host forbids it.** A browser can read another site's file in parts only if
  that site allows it. Where it does not, **Download the whole file** still works, and the file is then chosen from
  this device.
- **It will not read classic NetCDF-3**, a satellite swath, or a grid on another projection. A NetCDF-3 file can be
  converted with `nccopy -k nc4`. **A NetCDF file at a URL** is not read yet: keep it on this laptop and choose it.
- **It will not keep more than 166.4 million cells**, nor a window of more than 1.1 GB. Past either, what is kept, and
  drawn on a map, is coarser than the source, in one of two ways. Where the file carries **levels of its own** and the
  raster is a value such as elevation or canopy height, the window is read at one of those levels, as the file holds it
  (see *How to use it*). Otherwise the raster is **streamed**: the copy is in blocks (10 by 10 cells for a country at
  100 m), each block summed for a count such as people and averaged for a value such as elevation. Sample a raster reads the full cells
  from the source at each run, a strip at a time. Read from an address, that works on any device; read from a file on
  this computer, the file is chosen again in each new session, from the run's stop message or here, and checked against
  the file first chosen; Chrome and Edge remember it, and ask only to allow reading it again. A NetCDF file is not
  streamed yet.

- **It will not read satellite files on MODIS's sinusoidal grid.** Sample a raster reads those over areas or at
  points. It reads satellite files in longitude and latitude, such as the elevation models, and in UTM, such as
  Sentinel-2's band 11.
- **It will not mix zones.** Satellite files in different UTM zones, or some in UTM and some in longitude and latitude,
  stop the run, naming each. Choose a study area within one zone.
- **It will not mix cell sizes.** Files whose cells differ in size stop the run, naming both sizes. Copernicus DEM's
  cells widen above 50° of latitude, so an area there that crosses 50° stops. Tiles whose cells differ in size, or are
  offset by part of a cell, are refused in **Configure…** the same way.
- **It will not stream tiles.** A window over tiles past 166.4 million cells is refused; choose a smaller study area.
- **It will not read tiles again on another computer.** The window travels with the project; if it arrives without
  its cells, import the project with its files. Each file's digest is kept, so the files used can be named and checked.
- **It will not draw a file that holds no small copy.** Such a file is outlined on the map, without a picture; its
  cells are read in full only when it is chosen and **Apply** is pressed.

## Where it is used

The sea-level example (EGM2008, the mean sea surface and DeltaDTM around Manila).

## History

### 2026-12-28 · A gathered row wider than its grid (0.22.2)

**Fixed:** Reading a UTM raster, a row of cells wider than the gathered grid wrote past it in the kernel. Only the columns the grid holds are gathered.

### 2026-12-26 · Satellite files in the Inspector and Configure… (0.22.1)

**Fixed:** a step reading satellite files said *Nothing kept yet: choose a GeoTIFF* in the Inspector, and Configure…
opened the file dialog, with WorldPop and *No file chosen*, though the run had read the files. The Inspector now says
what the last run read, and Configure… shows the files' source, the layer, and the last run's reading.

### 2026-12-25 · A raster in UTM, read in its own zone (0.22.0)

**Added:** a GeoTIFF in WGS84 UTM, north or south, is read in its own zone, its cells as they are, instead of being
refused. The study area is taken into the zone to choose the window, and the window is written back in its zone. Most
satellite, drone and flood rasters are published this way. Satellite files in a UTM zone are read too, such as
Sentinel-2's band 11, each with the scale and offset its catalog record states. Files in different zones stop the run,
naming each. The projection is checked against GDAL in the lab (check 94).

**Fixed:** connected to satellite files, the step's card said *Choose a GeoTIFF in Configure…*; it now says it reads the
satellite files connected. A cell size read at a file's own level was written as *1.1e+2 m*; it is now *110 m*, and a
UTM cell is said in metres, as the grid states it.

### 2026-12-16 · A window too large to keep is read at the file's own level (0.21.0)

**Added:** where a window is past what a tab holds and the file carries levels of its own, the finest level whose window
fits is read as the file holds it, instead of a copy reduced in blocks. The dialog says which level, how many the file
carries, and what its cells measure on the ground, before Apply; the step and the receipt say the same. A count keeps
the blocks, each summed, because a level is an average and an average is not a count. The level is chosen in the file's
own grid, which for a Web Mercator file is not the grid of latitude and longitude it is read onto. Measured first:
[experiment 260](../experiments/260-a-raster-reads-at-the-scale-its-extent-asks-for.md).

### 2026-12-15 · Web Mercator files read

**Added:** a GeoTIFF in Web Mercator (EPSG:3857) is read onto square cells of latitude and longitude, each cell the
file's cell under its centre, instead of being refused. Tiles of one Mercator tiling still lie side by side. For Meta's
canopy height map, CHMv2, published this way at 1.19 m. Checked against rasterio in the lab (check 74).

### 2026-12-13 · The whole window, the file drawn beside the settings

**Changed:** **Configure…** takes the whole window for one file as for several, with the preview beside the settings
instead of below them. One file chosen on this computer is drawn from the small copy kept inside it, with the study
area over it, as tiles are. **Fixed:** the dialog for tiles was held at 820 pixels wide by an older rule, so it did not
take the whole window, as 0.19.0 said it did.

### 2026-12-13 · Gaps between tiles, and the window's edges

**Fixed:** files placed round the study area, with none of them on it, stop the step as files that do not reach it do.
They gave a window with no values. Where part of the window lies in none of the chosen files, the step says how many
cells that is. **Fixed:** an edge of the window that falls on a cell's edge is read as that edge, so one-arcsecond tiles
no longer take a column outside the area. One file read on its own is windowed the same way.

### 2026-12-12 · Tiles from this computer, chosen on a map (0.19.0)

**Added:** several GeoTIFF files, or a folder of them, read as tiles. Each file is placed by its header; those reaching
the study area are chosen; the files around them are drawn on a map from the small copy each file holds, in one colour
scale, each labelled with its name, in a dialog that takes the whole window; and the chosen files' cells over the area are laid side by side into one window, at their own cells. The step
keeps each file's name, size and digest, and the run's record names each one. For a terrain model published as
many files, such as DeltaDTM's 2,594 for Asia; Manila's study area crosses two of them.

### 2026-12-09 · Satellite files read into one raster (0.18.0)

Connected to the files a catalog search found, the step reads them over the study area's bounding box into one
raster, at their own cells. For elevation models: Copernicus DEM, and NASADEM, added as a second one. Contour lines
draws their heights as lines (experiment 250).

### 2026-12-04 · A NetCDF window is handed over, not copied twice (0.17.1)

A window read from a NetCDF file came back as a plain list of numbers, copied to the page and then copied again. It
now comes back as the grid itself.

### 2026-12-02 · Population by age and sex, and at 1 km (0.17.0)

WorldPop Global2's age-and-sex files and its 1 km files are offered beside the 100 m totals, each cited by its own
dataset, and a downloaded one is recognised by its name. Before, only the 100 m totals were offered.

### 2026-11-24 · A coverage placed by a matrix is read (0.16.0)

A GeoTIFF says where its cells sit in one of two ways: a pixel scale with a tie point, or one 4×4 matrix. Only the
first was read. The second was refused with *"Use a north-up GeoTIFF without a rotated transform"* — which named a
rotation that, in the ordinary case, is not in the file.

A matrix that **turns or shears** the grid is still refused, because a cell is then not a rectangle in longitude and
latitude and every window, clip and sample here places cells by arithmetic on an origin and a resolution. It is now
refused for being unfit, and says so: *"This GeoTIFF is turned or sheared on the ground."*

### 2026-11-23 · A copy on this device, where the window came from an address (0.15.0)

A window read from a web address could only be read again from that address, so a practitioner holding the file still
sent the study area to the host at every re-read. **Configure…** now offers *Or the same file on this device* beside
**Read the window again**. The file is read where it sits and never copied, and the window read from it is checked
against the window that was kept: another file is refused by name, and nothing is kept. A raster too large to keep then
reads its full cells from that copy at each run.

### 2026-11-23 · The picker starts at what the step holds (0.14.1)

**Configure…** offers where to get a population file. On a step that already held a window, it started at WorldPop's
newest year, whatever the step held: a GRID3 2025 step's dialog read *Population (WorldPop)*, with 2026 offered. It now
starts at the step's own source and year. Nothing the step held was changed by it.

### 2026-11-20 · Streamed by file or by address; chosen again from the stop message (0.14.0)

A window past what a tab holds, 166.4 million cells or 1.1 GB, is streamed rather than refused, by file or by address. A window saved before
under the old limit is still read and drawn. When a run needs a streamed file again, its stop message offers to choose
it; Chrome and Edge remember the file across sessions. **Configure…** always opens, even where the kept bytes cannot be
read on this device.

### 2026-11-19 · A window too large to keep is streamed (0.13.0)

GHS-POP over DR Congo was refused, past what a tab decodes at once. A window that large is now kept as a copy in blocks
and read from its source in strips by Sample a raster.

---

*How this widget is built, what it assumes, and what has been measured about it:
[docs/widget-specs/raster_input.md](../widget-specs/raster_input.md).*
