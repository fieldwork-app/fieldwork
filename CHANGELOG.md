# Fieldwork release notes

The application version follows the policy in [AGENTS.md](AGENTS.md). A version
shown in a local build is not a claim that it has been published.

## 0.238.0 — In development

- **Network isochrone takes any number of sites, and a long run can be watched and stopped (Network isochrone
  0.11.0).** Its 10 sites and its 45 seconds for the whole run were chosen. With the corridor widened in the kernel, a
  site takes about 0.09 s in Chromium over 40,000 junctions, and the time grows in step with the sites. In a run, the
  progress panel now says how many sites are done, and Stop ends the isochrone without keeping anything. Voronoi
  0.9.1's Inspector no longer says its sites are up to 100, a limit removed in 0.9.0.

- **Lines widened in the kernel (Network isochrone 0.10.3, Buffer point 0.9.2, Study area 0.20.2, Street network
  0.20.1).** Widening a line, which JSTS did, was 80% of the isochrone's time. The kernel's i_overlay does it now:
  30 sites over 40,000 junctions took 3.3 s where they took 23.5 s, and 10 sites in Chromium 0.9 s where they took
  5.6 s. The rounded ends and corners are cut twice as finely, because at JSTS's fineness one real gap in the Snow
  isochrone closed. The outlines are within 0.03% of what they were.

- **Street network's limits settled (Street network 0.20.0).** Pushed in Chromium, 1,960,000 junctions were read, kept
  and reloaded, past the 1,000,000 the graph limit stopped at. What stopped a file was its length: a browser holds only
  so much text at once, 536,870,888 bytes in Chromium. So the graph limit has no upper bound, and a file is read
  whatever its size; one too long for the browser says so, where it failed as "Unexpected end of JSON input".
  OpenStreetMap is given 180 seconds for a query, where it was given 25, as OSMnx gives it. The limits ledger now
  counts a number the practitioner decided as settled, lists what refuses nothing as refusing nothing, and holds no
  limit on discovery that rests on a number nobody measured or decided.

## 0.237.0 — 2026-12-29

- **Survey figures with no degrees of freedom, or no stratum (Two-by-two 0.15.1, Regression 0.19.1, Rate 0.13.1, Descriptive statistics 0.4.1).** Where a design's clusters and strata leave no degrees of freedom, each measure says so, where Two-by-two blamed a risk of 0 or 1 and Regression wrote *t on -1 degrees of freedom*. A design with a cluster and no stratum is said as *The design has one cluster*, never as *undefined has one cluster*.
- **Totalled rows are not each their own group (Total within groups 0.15.1).** Methods said *Each row was its own group* wherever no column was left out, even where 100 rows were totalled into 10 groups.
- **Excel serials past 9999-12-31 are listed, not read (Tabular data 0.38.2, Point data 0.27.2).** A mistyped 20260318 in an Excel-serial column was read as the year 57369, and a larger number stopped the read. A CSV opening on blank lines takes its separator from its first line that holds anything, and a Parquet date before the year 1000 has four digits of year.
- **A broken Shapefile record is refused by its number (Study area 0.20.1, Polygon layer 0.13.2, Line layer 0.7.1, Point data 0.27.2).** A record shorter than its shape, counting more than it holds, or naming its parts out of order was read past its end. Polygon layer's `land_km2` is empty rather than negative where lakes and rivers measure more than the unit.
- **A grid over islands is quick (Point grid 0.5.1).** Only the cells the boundary's parts reach are tested: about 800 points over two islands 4° apart took 4.3 s. The points are unchanged.
- **Smaller fixes (Time to event 0.1.2, Raster input 0.22.2, Sample a raster 0.15.1).** A day to read the risk at is a whole number of days; a UTM row wider than its gathered grid is read only as far as the grid; the kernel keeps a crossed-cell size only once it has the memory.
- **River areas for DR Congo, South Korea and Brazil's Sudeste (Polygon layer 0.13.1).** Land leaves out OpenStreetMap's river areas in these countries too. Brazil's cover only Espírito Santo, Minas Gerais, Rio de Janeiro and São Paulo, so units in other states have no land figure, and the receipt says why.
- **Apply ruleset 0.29.1: Methods says a value of several words with its spaces**, and the Inspector's Result line again counts the records that took the value given when no rule gives one.
- **A story map draws the scanned map its workflow places.** South London's chapter on Snow's Map 2 showed the map's extent but not the plate. Its maps now carry the workflow's plates, as the Results map does.
- **South London's supply zones (workflow 10) are rebuilt from an empty canvas** in a test, through the palette and each step's own panel.
- **Methods says what each rule gave and what was totalled (Apply ruleset 0.29.0, Total within groups 0.15.0).** The lines both steps write into Methods are sentences for a reader of the product: the step by name, what each rule gives and to how many records, what was totalled within which columns into how many groups, and each caveat a sentence of its own. They led before with how the rules were evaluated, or ran as one sentence joined by semicolons.
- **Long case series (Cases by period 0.19.0).** A series of up to 150,000 periods is counted, where it stopped at 5,000: 14 years by the day and a year by the hour now run. The limit was measured in a browser; past it, the step names the earliest and latest dates to check. The step's line in Methods states the span, from the first period to the last.
- **An edited street network of any size is used (Street network 0.19.2).** *Use these edits* no longer stops at 2 MB.
- **Every number a sentence states is in the receipt (Point data 0.27.1, Geometry buffer 0.9.1).** Point data's count of rows sharing a position and Geometry buffer's count of pieces were stated in the sentence and recorded nowhere; the DR Congo Ebola example was the first to reach them.
- **Any number of strata and trend levels (Two-by-two 0.15.0).** The Mantel-Haenszel figures and Breslow-Day are given over any number of strata, and the chi-square for trend over any number of levels, where both stopped past 1,024. A trend over many levels reads the table once rather than once a level: 50,000 levels took 53 s in Chromium and take about 4 s. Measured in Chromium only; agreement with an external Mantel-Haenszel at these sizes is not established.
- **The exact tests for any table (Two-by-two 0.14.0).** Fisher's exact test, the mid-P exact test and the conditional odds ratio's exact intervals are given however many tables share the margins, where they stopped past 100,000; the matched pairs' exact results are given past 100,000 discordant pairs. The limit was chosen, and costed nothing near it. A very large table now takes seconds: a million people, half of them ill, about 9 s.
- **The cells of named values, counted over areas (Sample a raster 0.15.0).** Over areas, from a raster, type the values to count in Configure…, such as a land-cover raster's classes, and each area gets how many of its cells hold each one, and their share of the cells with a value. A cell counts by the rule the total uses: whole by its centre, or by the share the area covers. Before, the cells of one class could be counted only by clipping the raster to them first.
- **The checklist reads the sampling design answer as the run does (Study design 0.15.1).** Answered yes, it no longer asks for a method the run writes from the declared design, and where no step estimates under the design it says so as a thing to compare.
- **Limits set from a measurement (Point grid 0.5.0, Voronoi catchments 0.9.0).** Point grid makes up to 250,000 points, the measured limit for a map or table of points, where it stopped at 2,000; a province can be gridded. Voronoi catchments divides an area of any width one UTM zone holds, among any number of sites, where it stopped at 50 km and 100 sites. Both old numbers were chosen, and pushing each in the browser showed neither governed anything. The caps check now also reads every refusing number written where it is used, and fails on one it does not know.
- **Select rows says what it kept, in Methods (Select rows by value 0.11.0).** Its line in a product's Methods names the step, counts the rows kept or left out of the rows given, quotes every value named and glosses a described column: *In "The ill", 40 of the 75 rows were kept: those whose Ill is "Y".* It read *kept Y of Ill* before.
- **Time to event (new, 0.1.0).** Follows each subject from a start date, such as onset, to the event, such as death, or to the end of follow-up: an end date in the file, or the date follow-up ends for those without one. It gives each group's subjects, events and person-days, the Kaplan–Meier curve with its 95% interval, the median, the risk by chosen days, and the log-rank test between groups. A subject who cannot be timed is left out and counted by reason. Computed in the kernel, and checked against lifelines in the lab (check 98). **0.1.1:** a curve at exactly one half is read as one half; the computer's rounding had put the median one event day late.
- **Measures under a survey's design (Two-by-two 0.13.0).** Where a line list says which column is the sampling weight, the stratum or the cluster, the risk difference, risk ratio and odds ratio are also estimated under that design, each with its 95% interval, right after the unweighted measure. Each group's weighted risk is in the sentence. Counts, strata, matched sets and several exposures are not estimated under a design, and the sentence says so. The figures agree with svy, a Python survey package, in the Validation Lab's check 100.
- **Points from CSVs separated by semicolons or tabs (Point data 0.27.0, Tabular data 0.38.1).** Point data reads a CSV with the separator its header line uses, as Tabular data does: commas, semicolons or tabs, outside quotes. Such a file was read as one column, so no longitude or latitude could be chosen. A data dictionary given as a CSV in Describe columns… is read the same way.
- **The sampling design answer is read against the data (Study design 0.15.0).** *Does the analysis account for the sampling design?* is read against the Two-by-two tables and Regressions the design is connected to. Where one reads a table that declares a weight, stratum or cluster, Methods says its estimates account for the design by Taylor linearization and names the columns. Where the answer is yes and a step's intervals are not adjusted, Discussion names the step and why. Where a step estimates under the design, an answer of no or not sure is not printed, since it would be false.
- **Models under a survey's design (Regression 0.19.0).** Where a line list says which column is the sampling weight, the stratum or the cluster, logistic, Poisson and linear models are fitted under that design: weighted estimates, intervals from the design's clusters and strata, and t on the design's degrees of freedom. The sentence says so and names the degrees of freedom; records with no usable weight, stratum or cluster are left out and counted. Matched sets, absorbed strata and negative binomial models say they are not fitted under a design. The figures agree with svy, a Python survey package, in the kernel's tests and the Validation Lab's check 101.
- **The satellite dialogs are standard step dialogs (Find satellite products 0.7.0, Search a satellite catalog 0.9.0).** Configure… on either opens the dialog every step uses, with its ×, Cancel and Apply: a product chosen, the dates, the search and the files kept reach the step on Apply, and Cancel, × or Escape ask before they discard them. Each had a dialog of its own, closed by a Done at the top, that wrote each change at once. The brazil-dengue, NYC ozone and Manila sea-level manuals now say Apply.
- **Rates under a survey's design (Rate 0.13.0).** Where the table says which column is the sampling weight, the stratum or the cluster, each group's rate is its weighted events over its weighted units, with its standard error, its 95% interval and its design effect. The table carries the survey figures; the unweighted rate stays beside them. The figures agree with svy, a Python survey package, in the Validation Lab's check 99.
- **The MERS example's twelfth workflow.** *How soon after onset did cases die, and did it differ by sex?*: Time to event from onset to death, one Kaplan–Meier curve per sex drawn as steps with its 95% range, the log-rank test between them and the risk by day 14. Pinned at a2acf21.
- **A curve as steps (Chart 0.41.0).** Middle line and its range gains **As steps**, so Time to event's survival and its interval draw as a Kaplan–Meier curve. The form can now be set up on a table that arrives with one row per subject and day, its low, middle and high chosen from the table's columns; it could not be before.
- **Study design names Time to event (0.14.1).** For a cohort whose follow-up varies, survival curves are Time to event; it said they had to be run elsewhere.
- **Parquet files, and CSVs separated by semicolons or tabs (Tabular data 0.38.0).** A `.parquet` file is read as a table, from a file or an address, with the reader Fieldwork already uses for Overture's data: dates, times (with `Z` where the file says UTC), decimals at their declared places, large whole numbers exactly, lists as JSON and geometry as GeoJSON. A CSV separated by semicolons or tabs was read as one column without a word; its header line now decides, and the import says so.
- **Land leaves out river areas too (Polygon layer 0.13.0).** Where the boundaries repository holds a level with OpenStreetMap's river areas (Rwanda's ADM1 and ADM2, Sierra Leone's ADM0), each part gains `rivers`, `river_km2` and `river_km2_not_lake`, and `land_km2` leaves out the river areas not already lake. The record names the list, the extract's date and its licence, ODbL 1.0. A river mapped only as a line has no area and is not left out.
- **Rates per km² of land (Polygon layer 0.12.0, Rate with a denominator 0.12.0).** A Polygon layer made of study areas' parts, from a level the boundaries repository holds with its lakes, gives each part its area, its lakes and its land in km², the land as `land_km2`. Rate with a denominator can now read a polygon layer, one row per area, and divide by km², such as cases per 1,000 km² of land. A rate per km² is a ratio; a proportion per km² is refused. In 0.12.0 rivers were not left out of the land; from 0.13.0 they are, where the boundaries repository holds them.
- **Points kept out of the lakes held for a picked study area (Move points in a donut 0.13.0).** A study area picked from a level the boundaries repository holds water for (Brazil, DR Congo, Korea, Rwanda, Sierra Leone) keeps the moved points out of its lakes, from HydroLAKES 1.0 (lakes of 10 ha and more), without a water layer connected. The receipt names the source and the commit it was read at; Configure… can turn it off. **Migration:** a saved workflow of this kind moves its points differently where a draw lands in a lake.
- **Typing a number while placing a scan (Georeferenced map image 0.9.1).** Each number typed in the point table redrew the dialog with the whole scan, about 3 s a number on Snow's Map 2 in Chromium. The scan is now decoded once each time Configure… opens: 26 to 38 ms a number.
- **Polygons combined by a column (Combined area 0.4.0).** Configure… gains Combine by: one polygon per value of a column, such as each district from its health areas, with how many parts it holds and the sums of the number columns chosen, such as population. Polygons with no value become one polygon with the value empty, and the step says how many.
- **Each case tagged with its polygon (Keep points inside the area 0.5.0).** With a polygon layer connected, Configure… lists the layer's columns to copy onto each point, such as a health zone's code, and offers to keep the points outside every polygon with those columns empty, so no case leaves the line list. A column the points already have is refused by name.
- **Zipped Shapefiles at every door (Study area 0.20.0, Polygon layer 0.11.0, Line layer 0.7.0, Point data 0.26.0).** A zip holding a Shapefile's `.shp`, `.dbf` and `.prj` is read by each input that takes a vector file. The `.prj` is required: a layer without one is refused, never read as WGS 84. WGS 84 is read as it is, and a WGS 84 UTM zone is converted to longitude and latitude; any other projection is refused by the name its `.prj` gives. A zip of several layers asks which to read. Checked against GDAL in the lab (check 95).
- **Satellite files in Raster input's Inspector and Configure… (Raster input 0.22.1).** A Raster input reading the files of a catalog search said *Nothing kept yet: choose a GeoTIFF*, and Configure… opened on WorldPop with *No file chosen*. It now says what the last run read, and Configure… shows the files' product, the layer and that reading.
- **The same boundary file at every door (Study area 0.19.0, Polygon layer 0.10.0, Line layer 0.6.0).** Study area reads a GeoPackage, KML or KMZ of boundaries as well as GeoJSON. Polygon layer reads KML and KMZ, such as an outbreak perimeter drawn in Google Earth. Line layer reads a GeoPackage's road and river layers. A GeoPackage with more than one layer of the kind asks which to read, and one in a WGS84 UTM zone is converted to longitude and latitude. A KML placemark's name, description and extended data become its properties, so a district code kept there can name each boundary.
- **Rasters in UTM, read in their own zone.** Raster input (0.22.0) reads a GeoTIFF in WGS84 UTM, north or south, as it is published, its cells never resampled; most satellite, drone and flood rasters come this way. What meets the raster is taken into its zone instead: the study area, a point, an area's outline. Sample a raster (0.14.0), Clip raster (1.6.0), Contour lines (0.7.0), Travel over ground (0.3.0) and Map (0.68.0) all work with it; a Map draws it from a copy on longitude and latitude, for drawing only, and says so. The Validation Lab holds the projection and the cells read to GDAL and shapely (check 94).
- **Sentinel-2's band 11 (Find satellite products 0.6.0, Search a satellite catalog 0.8.0).** Sentinel-2 L2A surface reflectance, under *Flooding and surface water*, can be read: Raster input reads its band 11 in its zone, each file with the scale and offset its catalog record states. The Manila sea-level example's ninth workflow uses it: the open water within 500 m of each hospital on 6 January 2025.
- **A cell at the level is at it (Clip raster 1.6.0, Contour lines 0.7.0).** A cell held in 32 bits exactly at the level, such as −0.05 in a raster of reflectance, was taken as below it. The level is now compared as the raster holds it: 51 cells of band 11's window around Manila were kept that are at the level.
- **Rules after computed areas (Apply ruleset 0.28.0).** After a step that computes polygons, such as Sample a raster over areas, the rule editor offered no columns. It now offers them, and *cells* and *km²* are units a rule can state.
- **Run and the view tabs wait for the page to finish opening.** A press of **Run workflow**, or of a tab such as **Project**, in the first moment after the page opened could be lost without a word. They are now dimmed until the page is ready, then work as before.
- **Cell sizes written out.** A cell of 110 m was written *1.1e+2 m*; it is now *110 m*.

- **Tabular data's Before shows the file a page at a time (Tabular data 0.37.0).** In the dialog, the file as published is shown 40 rows and 40 columns at a time, with the key columns on every page and Previous and Next for rows and for columns. It showed the first 1,000 rows of every column, so on a file of 230 columns every choice in the dialog took seconds; Keep these and Done now take under one.
- **A cell counted by the share an area covers (Sample a raster 0.13.0).** Over areas, **Each cell counts** in Configure… can be set to *by the share of it the area covers*. A cell the outline crosses then counts by how much of it lies inside, so a small area on a coarse grid gets the cells it covers instead of no total. At 0.25°, 2,333 of Brazil's 5,570 municipalities held no cell centre. Saved workflows keep counting each cell whole.
- **Area follows the outline's straight edges.** An area is measured on the WGS84 ellipsoid with each edge straight in longitude and latitude, as GeoJSON defines an outline and as the map draws it, instead of each edge as the shortest path over the Earth. On administrative boundaries the two differ by 0.2% or less; on a drawn box several degrees wide, by up to about 1%. Calculate area 0.5.0, Geometry buffer 0.9.0, Contour lines 0.6.0, Study area 0.18.1 and Sample a raster 0.13.0 carry it. Convex hull, Combined area and Fill interior gaps measure on a projected grid and are unchanged.
- **Matched case-control studies with more than one control per case.** A **Two-by-two table** named with its matched sets now reads sets of one case and two, three or four controls. Each set is compared within itself, and the result is the Mantel-Haenszel odds ratio over the sets, with its interval and the Mantel-Haenszel chi-square. Before, such a set was left out, and with it most of a small investigation's data. Pairs still give the pairs' figures and McNemar's test.
- **Conditional logistic regression.** A logistic **Regression** now offers **Matched sets**. Name the column of matched sets, and each case is compared only with the controls of its own set, so the odds ratio can be adjusted for other variables in a matched study. A set with more than one case is left out, and the result says how many.
- **Study design says where each analysis runs.** Where an answer calls for an analysis, the caveat says where to do it. Matched controls: Two-by-two or Regression with the matched sets. Follow-up that varies: a rate by person-time is Rate with a denominator; survival curves are Time to event (Study design 0.14.1).
- **A likelihood-ratio interval for a stratified model's only variable.** Both limits were shown at the estimate itself; they are now found as for any other variable.
- **Point data reads its dates in their declared form.** Describe columns… on Point data now asks how a column's dates are written, as Tabular data's does. The steps after read each date that fits as year-month-day; a value that does not is listed in Data quality, beside Edit records…. The records you imported are not changed.
- **Month names in French, Spanish and Portuguese.** A column whose dates are written day, month name, year now reads 18 mars 2026, 2-ene-2026 and 12 out 2025, as well as English names, with or without accents. The order of day, month and year is still the one you choose.
- **Every step dialog behaves the same way.** **Evidence references** is now the standard step dialog: **Add the reference** puts a reference in its list, **Remove reference** takes one out, and nothing reaches the step until **Apply**, as one change that one Undo takes back. Cancel, × and Escape ask before discarding. Before, each reference was saved the moment it was added, in a dialog with its own buttons. **Edit records…** (Tabular data 0.34.0, Point data 0.24.0) works the same way: edits, added records and removed records are a draft until **Apply** keeps them as one change. So does **Manage layers…** (Map 0.67.0). Fixed with it: a layer switched off in Manage layers, opened from inside Map's Configure, came back on when Configure's Apply was pressed. The map editor of **Study area** (0.18.0) and **Clip raster** (1.5.0) is the standard dialog too: Cancel now asks before discarding a drawn area, where it discarded it without asking. Last, **Tabular data**'s Configure… (0.35.0): Cancel asks before discarding a file read, and an Apply during a run waits for it. Every step dialog now has the same heading, close, Cancel and Apply, and asks before discarding.
- **One colour per kind in every theme.** The Light theme used 217 slightly different shades where Dark and High contrast use one per kind: 45 faint greys, 16 reds, 15 greens. Each kind now has one colour in every theme, dark enough to read as text on every Light background (4.5:1 or more). Light looks a little different, mostly greys and greens; panels inside a few dialogs are now plain white. The colours that tell input, processing and output steps apart, and the port and selection colours, are unchanged.
- **A detached manual stays after the dialog it was over closes.** While a dialog is open, a detached manual is shown inside it so it can still be read. Closing a step's Configure dialog, or another dialog that is removed as it closes, took the manual off the page with it. The manual now goes back to the page.
- **Previews beside their settings.** Every step dialog with a preview now shows it to the right of the settings, so a setting and what it does are seen together; before, in all but five, the preview came after every setting, often below the bottom of the window. A window narrower than 900 px still shows one column, the preview below. Map's dialog now uses the same layout as the rest.
- **A passphrase can be seen as you type it.** Every passphrase and API key box (Credentials, Identity, the encrypted export, the encrypted backup) has a **Show** button beside it. Shown, the text is not checked for spelling, so it is not sent to a spelling service. Closing the dialog hides it again.
- **The lock warning shows over an open dialog.** A minute before your credentials or identity lock, the warning and its **Keep them open** button now appear above whatever dialog is open, and can be pressed from there. Before, an open dialog covered them, so the lock came with no warning you could use.
- **The canvas for low vision.** Connections between steps now stand out against the canvas in every theme, and a selected one is easier to see, never harder: they had been 2.1:1 in Light and High contrast, and a selected connection 1.6:1 in Dark. A step's description now shows when you move to it with Tab, stays while you point at it, and Escape hides it; the Inspector's **Result** section says what each step gives, and a table's every column. Ports take a press within 12 px of their centre, a panel divider takes one within 8 px of its edge (so a click that close to a panel's edge now resizes it), and the zoom buttons, the dialogs' close buttons and the output tabs are at least 32 px.

- **Dates written as the file writes them (Tabular data 0.33.0).** Describe columns… now asks how a column's dates are written: day/month/year, month/day/year, day month-name year, an Excel serial number or a DHIS2 week. Once said, the steps after the table read those dates. A cell that does not fit, such as 31/02/2026, is listed in Data quality, where Edit records… can correct it. Nothing is guessed and the file is not changed. A step's preview now also reads the table with its edits and confirmed units, as the run does.

- **Weeks starting Saturday, and week numbers (Cases by period 0.18.0).** Cases can now be counted by weeks running Saturday to Friday, beside weeks starting Monday and Sunday. A series by week has a new **week** column numbering each week as DHIS2 does: *2024W12*, *2024SunW12*, *2024SatW12*, week 1 being the first with four or more days in the year. A series by quarter now writes a receipt that passes the receipt checks; before, it did not.

- **Descriptive statistics under a survey's design (Descriptive statistics 0.4.0).** Where the table says which column is the sampling weight, the stratum or the cluster, each column is also estimated under that design: a survey mean or percent, its standard error, its 95% limits, its degrees of freedom and its design effect, beside the plain figures. Each group is estimated within the whole survey. A record with no usable weight, stratum or cluster is left out of the survey figures only, and counted. The figures agree with svy, a Python survey package, in the Validation Lab's check 89.

- **The 0 kept clear of the first date (Chart 0.40.3).** Series drawn together over many periods put the vertical axis's 0 into the first period's upright label, where the two axes meet, as four line charts did in the charts example's Draft gallery on Safari's engine. The 0 now sits just above the corner.

- **A survey's design, declared (Tabular data 0.32.0).** Describe columns… now says which column is a sample survey's sampling weight, which its stratum and which its cluster (primary sampling unit), one column each. Quick look and Data quality show it beside the column's scale, and the table carries it to the steps after it. Descriptive statistics, Rate, Two-by-two and Regression estimate under it, from 0.237.

- **A long network title wraps (Network figure 0.3.1).** A title wider than its figure made the whole figure wider than its place, so it was shown smaller and its names read at 12.5 px, as the HIV-1 cluster network did in the gallery on Safari's engine. The title now wraps, every word kept.

- **A very small rate written as a decimal (Rate with a denominator 0.11.1).** A rate below one in a million, such as 1 death among 20 million per person, was written in the receipt as 5e-8, which its number type does not accept. Every number in the receipt is now written out in full; the figures are unchanged.

- **Notes keeps its place while its figures are drawn.** Each map, chart and network drawn for Notes drew the whole view again as it arrived, its tab bar too, so a click on Gallery could be lost while the figures came in, and the page jumped. Each figure now goes into its own place, and nothing else moves. On the charts example, opening Gallery after its run took 7.7 s in Chromium; now under a second.

## 0.236.0 — 2026-12-24

- **A start Chromium cut off, fixed at its cause.** After the Snow example was run and its datasets forgotten, the page's
  imports could fail together with `ERR_ABORTED`, and nothing of the application ran. The cause is in Chromium: a script
  answered from the browser's cache carries compiled data that a garbage collection could fail after the file had
  arrived. Each file the application's worker takes from its cache is now handed to the page fresh, without that data.
  On the test that found it, 27 of 38 starts failed in Chromium 156 and 9 of 10 in Chrome 159; now none of 10 in each.
  A warm start takes the same time (median 182 ms, against 184).

- **What a contrast means for the cases (Two-by-two table 0.11.0).** The share of cases exposed, always. Under a
  declared design, the attributable fraction among the exposed and the population attributable fraction where the ratio
  is above 1, or the prevented fraction, named as vaccine effectiveness where the exposure is vaccination, where it is
  below 1. The population fraction has an interval, by the delta method. With the population's vaccine coverage typed,
  vaccine effectiveness by the screening method, with its interval. Undeclared, the share alone, and why no fraction is
  given. The Methods note writes each formula with its values.

- **Dose-response, and a stratified screen (Two-by-two table 0.11.0).** Ordered levels of one exposure, each with a
  score: each level's cases, non-cases and odds against the lowest, and the chi-square for linear trend with its p. A
  screen of several exposures can now be stratified: each exposure's Mantel-Haenszel ratio sits beside its crude one.

- **Rates standardized by age (Rate with a denominator 0.11.0).** Connect a reference table, one row per age band with
  its people, and choose the band column. Direct standardization gives each group's rate as the reference population
  would have it, with Fay and Feuer's interval; indirect gives the events observed over those expected, with the exact
  Poisson interval. The crude rate is kept beside it. A group missing a band keeps its crude rate, and the sentence says
  why. Two worked examples use it: MERS in Korea, each hospital's deaths against those its cases' ages would give, and
  Western Cape drug-resistant TB, rifampicin resistance by sex.

- **Cases whose outcome is not yet known (Rate with a denominator 0.10.0).** An optional Unresolved count: each group's
  proportion among the outcomes known is given beside the proportion over every case.

- **Did every unit report? (Cases by period 0.17.0).** An optional reporting unit column, and a register of the units
  that should report. Each period shows the share of units that reported, against a target of 80% unless set, and names
  the silent ones. A count of 0 is a report. The syndromic surveillance example uses it: East Urgent Care sent nothing
  from 9 to 15 March 2026, and that week was 66.7% complete.

- **Percentiles beyond the quartiles (Descriptive statistics 0.3.0).** Ask for the 90th or 95th percentile, or any
  between 0 and 100. Useful for a delay such as onset to report, where the tail matters more than the middle.

- **A large phylogenetic tree is readable (Phylogenetic tree 0.2.0).** A tree too big for its space is summarised:
  clades are collapsed into wedges, labelled with their tip counts. The 1,610-tip Makona tree is 34 rows, where it was
  1,610 rows less than half a pixel apart. **Open the whole tree** shows every tip on a page of its own, with an axis
  in years where the tips are dated, and **Download tree** saves it whole. The tree is now a figure in the notes and a
  draft, and says where it came from: the West Africa Ebola example names its source, Dudas et al. (2017).

- **A georeferenced map image is a figure (Georeferenced map image 0.9.0).** Its placed image is a tab in Results, and
  a numbered figure in the notes and a draft, where only its source's sentence was printed.

- **A study area across 180° (Map 0.66.0).** Fiji, Tuvalu or Chukotka on the static map, in the notes, the gallery and
  a draft, are drawn in one piece, where the two sides sat at the two edges of the world. Importing tiles for such an
  area asks for the tiles either side of 180°, not a band round the planet. The interactive map does not do this yet.

- **The donut's other moves drawn faint (Move points in a donut 0.12.0).** The points outside the three moves drawn in
  full are now see-through, as the geoprivacy notebooks draw them, so the three stand out.

- **Numbers made by a step stay numbers (Apply ruleset 0.27.2, One row per value 0.1.2, Appraisal summaries 0.5.1).**
  A points column made by a ruleset reached the next step as a category, so Rate could not choose it. One row per
  value's share and the authors' position were read as text in As SQL and Query tables, so `share > 0.5` found nothing
  and the tenth author sorted before the second. Each is a number now.

- **Cochran's Q with very many studies (Pool estimates across studies 0.2.2).** Its p was off at tens of thousands of
  studies: 0.7327 where it is 0.7320 at 20,001. It is right to rounding now at any number. Below about 2,000 studies no
  digit shown changes.

- **The release notes say when a version has none yet.** A version just opened showed a blank space; it now says no
  release notes are written for it yet.

## 0.235.0 — 2026-12-22

- **The donut's comparison counts across the antimeridian, and at the equator (Move points in a donut 0.11.5).** The
  grid added in 0.11.4 compared longitudes as numbers on a line, so a cluster either side of 180 degrees — Taveuni,
  Samoa, Tuvalu, Kiribati, Chukotka — was two clusters 360 degrees apart to it, and a point moved from +179.999 to
  −179.999 was reported with no nearer original at all. Longitudes are read relative to one of the originals now, and
  each candidate's difference in longitude is measured as an angle. The window in longitude was also 4.6 parts per
  million too narrow at the equator, because it divided the reach by 111,320 metres a degree where WGS84 spans at
  least 111,319.4908: enough to skip an original 2 mm nearer than a point's own.

- **A name a layer already numbered keeps it (Measure distance 0.15.3).** Repeats were numbered by how often the raw
  name had been seen, which says nothing about what was written out, so a layer holding "Clinic", "Clinic" and
  "Clinic (2)" gave "Clinic (2)" to two of them — the same refusal the numbering was added to prevent. The names the
  layer gives are claimed first, and only the repeats are numbered into what is left.

- **Both worked examples name their author, by login.** Asked which name should appear on their own work, the
  practitioner chose their GitHub login. Measles in Hagelloch has carried it since its notes arrived, through the notes
  file; the 1854 cholera project carried no author at all, because authorship had only ever reached a project through a
  notes file and it has none — so six workflows were published with nobody named. Both are named from one place now. No
  display name is recorded, which is how the login reaches the author line: every surface prints the name if there is
  one and the login otherwise. The basis stays **declared** — nothing here has presented a credential to GitHub, so the
  strongest claim the application makes is that a name was entered.

- **A start the browser cut off is tried again, and a second failure is said in words.** `build/app.js` imports its
  chunks, and a module script fails as a whole: one chunk failing to arrive meant none of the application ran, and the
  page then sat there showing the static markup with nothing bound, no error and nothing to press. The page now asks
  again, once; a second failure puts a notice on the page saying what happened and what to do. Met in the gate, where
  the page `?forget-datasets` returns to had every one of its imports failed at once with `ERR_ABORTED` — about two
  starts in five, and none of those requests reached the network.

- **A likelihood-ratio interval for the outcome alone (Regression 0.17.5).** With **No exposure** ticked, Intervals
  offers **Likelihood-ratio (profile)** again. The interval holds one coefficient at a limit and refits the rest; with
  the outcome alone there is no other column, and the kernel refused a fit of no columns, so 0.17.4 withdrew the option.
  The kernel now fits the offset by itself and gives that fit's log-likelihood, which is the number each limit is found
  by. A negative binomial is the exception: its refit would leave alpha to fit with no column, so there the interval
  stays **Wald**, and the option returns when the family does.

- **The donut's comparison of its two draws, over a grid (Move points in a donut 0.11.4).** Matching each moved point to
  its nearest original measured every original against every moved point, pruned only by a window of latitude, which
  prunes nothing where points sit closer together than the ring is wide. The kernel now sorts the originals into cells a
  ring's reach across and measures only the cells a point's own move can reach. The counts are the same counts, held to
  a brute-force count in the kernel's own tests on packed, polar and single-place layers. At 10,000 points it takes
  25 ms over 10 km of ground where it took 1,293 ms, 454 ms over 2 km where it took 5,359, and 7.9 s where they are
  packed into a 400 m square and it took 21 s. What is left there is the answer's own size: the median point has 924
  originals nearer than its own, and each has to be measured.

- **A preview below a step that works out a layer (Move points in a donut 0.11.4).** A run remembered the layer a step
  computed only while it held fewer than 500 features, so every preview below a larger one said it was waiting for a run
  that had already happened. The layer is remembered whatever its size now: measured at 10,000 points, holding it costs
  about 3 MB in a kept run and 2 MiB of memory, and the numbers a preview reads from it cost 39 ms. Where a drawing
  would otherwise lay out five elements for each of tens of thousands of points, it draws the three in full and an
  evenly spaced sample of the rest and says how many of how many it drew -- every number beside it is still the whole
  layer's. A picker's list of names is still capped at 500, because a list of 10,000 names is not a choice.

- **Drawings are drawn to scale (Move points in a donut 0.11.3).** Every step's preview and every **Show me how**
  drawing laid longitude and latitude on one scale, so a round band came out 1.6 times as wide as it is tall at
  London's latitude, and an arrow pointing north-east was drawn pointing further east than the move goes. A degree of
  longitude is now shortened by the cosine of the latitude, as a map does; at the equator nothing changes. The donut's
  drawing in the notes is also one figure with one caption, where it was a figure inside a figure, and the Inspector no
  longer builds the whole drawing and throws it away on every render -- 20.7 ms and 2.5 MiB of markup for 8,000 points,
  each time the panel was drawn.

- **Only a network that is fetched needs a connection (Street network 0.19.1).** The connection indicator reported
  every street network waiting for its data as "not downloaded yet", naming a download that never happens: a GraphML or
  JSON file, a published `.osm.pbf` extract and Microsoft's road detections are all files chosen on this device. It
  reports **Download from OpenStreetMap** and **Overture Maps**, and names which of the two.

- **What you type about a contradicting answer is printed (Study design 0.13.2, Two-by-two 0.10.1).** An answer that
  says the investigators assigned exposure but not by randomisation asks on what basis; the report says the declared
  design does not fit and suppressed the sentence that carried the answer, so the basis reached no page at all. It is
  printed now, once. Under the rate layout, a contradicted design also carried two reasons for what may be estimated,
  one of them the four-cell `a/(a+b)` reason that is false of events over units at risk; the rate-ratio reason replaces
  it wherever it sits.

- **A model of the outcome alone, and the width a negative binomial holds (Regression 0.17.4).** Ticking **No
  exposure** left **Likelihood-ratio (profile)** on offer under Intervals, and choosing it stopped the run: that
  interval refits the model with one column held, and the outcome alone has no other column to hold. The option is
  gone in that case now, and a model already set to it moves to Wald. The usable-rows line beneath the settings also
  named the exposure column and its adjustments, which the model had been told to leave out; it names only what the
  model reads. A negative binomial is refused above 63 columns rather than 64, in words that say why: alpha is fitted
  beside the coefficients, so the sixty-fourth column had no room.

- **A displacement matrix with two points of the same name (Measure distance 0.15.2).** Every point to every candidate
  keyed each row on the point's name, so two points called `Health Post`, or two carrying no name at all, keyed the
  same row twice and Chart refused the table the matrix exists to draw. A repeated name is numbered after the first --
  `Health Post`, `Health Post (2)` -- and a point with no name is its position, `Point 3`, so the axis reads rather
  than showing a blank.

- **Many points kept out of water no longer exhaust the kernel (Move points in a donut 0.11.2).** Meeting each ring
  against the water near it needs memory, and the kernel took it from the browser for every point and never used it
  twice: 500 points against a 2,000-vertex water polygon grew it by 768 MiB in one call, and 8,000 points reached 4 GiB
  and stopped the kernel outright. The same 500 points now cost 1.7 MiB, and the 8,000 complete in 26 seconds. Where
  each point lands is unchanged.

- **Every step is named the same way (Study area 0.17.4, Map 0.65.3, Point table 0.16.2).** Naming a step was three
  gestures: the standard **Apply label** form on most widgets, a form of its own on Study area, and on Map and Point
  table a plain field with no button that took the name when you left it. The practitioner asked for one gesture on
  2026-10-20; this finishes it. Typing and leaving the field still names the step, so nothing typed is lost, and an
  empty name is refused rather than quietly replaced by the widget's title. A study area can still be named in
  Configure… as well, which is a second control for the same name and a question of its own.

- **Now on every widget, with no exceptions (Measure distance 0.15.1, Sample a raster 0.12.2, Study area 0.17.5, Clip
  raster 1.4.2).** Two more widgets were found naming a step their own way -- Measure distance, and Sample a raster
  when it reads a raster rather than satellite files -- and the study area's dialog asked for the name a second time,
  under a caption of its own, which the clip dialog reused for the clipped raster. All of them use the one form now,
  and the dialog reads the name instead of asking for it: the map inside it still draws what the step is called.
  Checked by walking **every widget the palette offers** and naming each one, so a widget that arrives later is covered
  without anybody remembering to add it to a list.

- **Ground too narrow to land in is ground a donut's ring cannot reach (Move points in a donut 0.11.1).** A move that
  lands outside the boundary, or in water, is drawn again. The draws are spread over the whole ring, so landing on a
  strip of allowed land a millionth of a metre wide took more draws than the generator can make, and the tab froze
  waiting. Measured in Chromium at 2.1 million draws a second: a strip of a centimetre costs 96,216 draws, a tenth of a
  millimetre 1.6 seconds, ten micrometres 22 seconds, a micrometre never ended. Land narrower than half a metre, which
  costs about 1,500 draws, is now land the ring is not said to reach: the point is moved anyway and flagged, as a point
  whose ring reaches nothing always has been.

- **A separated level is separated within the modifier too (Regression 0.17.2).** An exposure level with no cases of
  its own has no estimate, and the table has said so for some time; the exposure within each level of a categorical
  modifier was built from the fit regardless, so a refused level reached the table with a ratio near zero and an upper
  limit of Infinity. Those estimates now give the same reason as the term they are built from.

- **A contradicted design writes a receipt that parses (Study design 0.13.1), and a banded chart conforms to its own
  shape (Chart 0.40.2).** Two receipts could not pass the checks they are held to: a design contradicted by an answer
  wrote two separators in a row, and a chart that differences its bands wrote a unit status its shape did not admit, as
  did the line mark. What the receipts say is unchanged.

- **A drawing's label keeps its quotation marks.** Every *Show me how* step and dialog preview names its drawing for a
  screen reader. A step whose words open with a quotation mark closed that name where it began, so the reader was given
  nothing; a column name typed by a practitioner could carry markup of its own into the page. The name is now escaped
  where it is written, once, for every drawing.

- **Move points in a donut draws each move, keeps points inside, and shows the displacement as a matrix (0.7.0 to
  0.11.0).** Configure… offers how the distance is drawn, over the ring's length or its area; **Keep within** a study
  area or polygon layer and **Keep out of water** hold each point to the land it started on, naming any point whose ring
  cannot reach such land; each move can be drawn with its band and its bearing, in the notes and the gallery; and the
  displacements read as a matrix with the spatial k each ring gives. John Snow's geoprivacy example shows all of it.

- **Measure distance holds every point to every candidate within the table limit (0.15.0).** Every pair of a large
  layer is a large table, and the limit it is held to was measured on this release rather than assumed.

- **The Ebola example answers a second question: which health facilities are within 50 km of the border with South
  Sudan.** The two countries' areas, the border they share as a line, a 50 km band around it from **Geometry buffer**,
  each country's hospitals and clinics from the HOT export on HDX, and **Points inside the area** keeping those within
  the band: 5 facilities of 84 in DR Congo, 1 of 241 in South Sudan. Built through the interface from an empty canvas.

- **A workflow says what needs a connection before it is run.** Each step that fetches from a service is marked, and a
  step whose data is already held is not: a run that needs the network says so first.

- **Every figure in the gallery reads at the width it is shown.** Each is now checked for text no smaller than 14 px
  and for labels that do not overlap their axis, at the size a reader sees.

- **The Validation Lab is Python alone.** Nine R helpers, the figures held for them and every Rscript call are gone;
  the nine checks that used them recompute in Python, and what each R package established is kept as a dated record,
  including what was given up. The lab's own gate now refuses a notebook that reaches for R.

- **A project of more than 50 workflows opens as a project again.** The charts example has 51, and a limit of 50 that
  nobody had decided made the app refuse its project every time it was read, without a word: the import said it had
  worked, and the 51 workflows appeared under No project with no Gallery tab. The limit is gone. A stored project the
  app cannot read is now named in the Projects view with the reason, and creating or changing another project no
  longer erases it. Checked in Chromium; a record that cannot be read still cannot be deleted from the interface.

- **Brazil's lag models are set beside two others.** In *Did warmer ground weeks earlier go with more cases?*, the
  seven Poisson models with scaled intervals now sit beside the same models with unscaled intervals, and as negative
  binomial, each in its own table. They agree with statsmodels 0.15.0 on the same weeks. Built by the example's manual,
  played back in Chromium.

- **Negative binomial's alpha and k are in the table (Regression 0.17.1).** They were in the sentence only, and a
  model fitted once per exposure column gave neither. Each model's alpha, k and their limits are now rows of the table
  of estimates. Checked in Chromium.

- **Hagelloch's *Who infected whom* shows how unevenly the children infected others.** Two new steps read each
  child's secondary cases: Poisson gives the mean, 0.979, with a Pearson dispersion of 7.0; negative binomial gives the
  same mean with k = 0.255. A seventh tab shows the negative binomial result. Checked in Chromium.

- **Regression can describe a count alone (0.17.0).** With **No exposure** ticked, a Poisson or negative binomial
  model gives the outcome's mean and, for negative binomial, alpha and k: how unevenly the counts fall, as for
  Hagelloch's secondary cases per child. Two repairs come with it: a spline exposure gave no result, and the receipts
  of linear models and of groups of equal size did not pass the checks they are held to. Checked against statsmodels
  0.15.0 in Chromium.

- **Regression fits negative binomial models (0.16.0).** For counts that vary more than a Poisson model allows, such
  as Hagelloch's secondary cases per child or Brazil's weekly dengue counts. It gives rate ratios with strata and an
  offset, and states **alpha** and **k = 1 / alpha**, the measure of how unevenly the counts fall. The fit runs in the
  Fieldwork kernel and agrees with statsmodels 0.15.0. Where the counts vary no more than Poisson allows, it says
  alpha is 0 and gives the Poisson estimates. Checked in Chromium, and in lab check 79, which recomputes the fit
  against statsmodels.

- **Regression can let an effect differ by another variable (0.15.0).** Once a model is adjusted for a variable, the
  exposure's effect can be allowed to differ by it: an interaction, declared in **Configure…**, never proposed. The
  result gives the exposure's estimate within each level of that variable and the interaction's p-value, and says that
  the exposure's own estimate is now its effect at the variable's reference. Checked against statsmodels 0.15.0 for
  Poisson, logistic and linear models in Chromium, and in lab check 79. The adjustment for many tests
  now runs in the Fieldwork kernel, with the same results.

- **Many tests at once can be adjusted for (Spatial autocorrelation 0.6.0, Regression 0.14.0).** Labelling each of 92
  municipalities at p < 0.05 labels about five by chance alone, and so does testing seven lags of one exposure. Both
  widgets can now adjust each p-value for the number tested, by Benjamini and Hochberg or by Holm, chosen in
  **Configure…**. The adjusted value, q, is in the layer or the table, and the sentence says which method and what it
  holds. Unadjusted stays the default. Checked against statsmodels 0.15.0 in Chromium, and in lab checks 79 and 80.

- **Spatial autocorrelation can leave islands out (0.5.0).** An area that shares no border with another was always
  given its nearest area as a neighbour. In **Configure…** it can now be left out of the test instead: it is named in
  the result with the reason, drawn white as **Left out: no shared border**, and the receipt says which rule was used.
  Giving it the nearest stays the default, so a saved workflow runs as before. Checked against esda 2.10.0; the lab's
  check of the new rule is now in: lab check 63, eight cases, all agreeing.

- **Regression states a Poisson model's Pearson dispersion (0.12.0).** Wald and likelihood-ratio intervals take the
  variance to equal the mean. The dispersion says how far the counts are from that, and was computed but never shown.
  It now follows the sentence, *Pearson dispersion 3.186; these intervals take it as 1.*, and the receipt records it.
  Nothing is refused and no threshold is applied. Scaled and HAC intervals are unchanged.

- **Regression says what the dispersion does to the interval (0.13.0).** Beside a Poisson model's Pearson dispersion
  the sentence now reads, for example, *the counts vary about 3.2 times as much as these intervals assume. Allowing for
  it, 95% 1.066 to 1.160.* The second interval is the one the scaled option gives. Each Poisson model's dispersion is
  also listed in the data quality tab with both intervals. No threshold and no flag.

- **Study design states a contradicted design instead of stopping (0.13.0).** Answering that the investigators
  allocated exposure, or that a case series has an internal comparator, used to stop the declaration for the first two
  and print nothing about it. All three now behave alike: the design is declared and governs, the report says first
  that it does not fit, and the step is flagged on the canvas. A saved workflow with one of these answers now reads its
  tables under the declared design rather than under neutral names.

## 0.234.0 — 2026-12-18

- **A refresh no longer shows new styling over old behaviour.** The stylesheet was fetched fresh while the
  application's modules were served from the copy already on the device, so a reload could take a new look and keep the
  old code — most visibly on the SQL clause colours, where the new colours arrived and the old code went on asking for
  the old ones, and the query looked less coloured than before rather than more. The stylesheet now comes from the same
  build as the modules it styles — on the first refresh after a rebuild as well, which is where it still mixed: the
  refresh fetched a new page and a new `app.js`, and took the stylesheet, and the modules `app.js` loads by name, from
  the copy already on the device. A page the network answered now gets those from the network too, falling back to the
  device's copy if the connection goes. A page answered from the device — offline, or on a slow connection — is
  unchanged.
- **A new build takes over as soon as it is installed, instead of waiting to be asked.** Until now a build that had
  finished downloading sat and waited for **Reload to use it** to be pressed, so a refresh showed the previous one
  until somebody acted on a prompt. It now takes over at once, which is what a refresh is for. The tab that was
  already open goes on running the build it loaded, as it always did — it keeps its own files until it is reloaded,
  rather than losing them underneath itself — and the version in the header says **cached build** while that is true,
  so the page that is behind is the page that says so. Earlier builds' files are also cleared out properly now: the
  sweep first checked that no page was open, which is never true of the start that installs a build, so it never ran
  and one more build's files were kept on the device for every rebuild. It now clears every earlier build, keeping the
  one an open page could still be reading from.
- **The header says when an earlier build is being served, not only an earlier version.** It compared version numbers,
  so a newer build of the version you already have said nothing, and the only notice was a message the next message
  could replace. The version in the header now reads *cached build* until you reload, and says what is on disk.
- **Workflows in no project say what they occupy, and can be deleted together.** Each row in **Project → In no project**
  now reads the space that workflow takes on this device — its own saved entry plus the data it references — and the
  list says what it holds in all, counted so that data shared by two workflows is counted once. Tick the rows you want
  gone, or **Select all**, and **Delete selected** asks once: how many, which ones by name, and how much deleting them
  would actually free, which is less than the rows add up to whenever two of them share the same data.
- **The data store no longer offers to remove data a workflow is still using.** *"Referred to by no workflow"* counted
  only one kind of reference, so a table's data dictionary, a published source table, a saved study area, a literature
  search and an appraisal were all listed as unreferenced while the workflow holding them still pointed at them.
- **A story map's chapters are written in a dialog, not on every step's panel.** While a project writes towards a story
  map, each step's Inspector carried the whole chapter form — a title, a five-row note box, two date pickers and a
  checkbox for each leg — and each box wrote to the project as you left it, with nothing to cancel. The panel now says
  in one sentence which chapters the story takes from this step, and **Story chapters…** opens the form as an ordinary
  configuration dialog: write the chapter, press **Apply**, or **Cancel** and the story is as it was. A chapter added
  there says it will be placed in the story's build order when applied, rather than showing a number that would move.
- **An epidemic curve says when its last bar is a count so far.** A series almost always ends in a period reporting has
  not caught up with, and that last bar falls whether or not cases did. **Cases by period** now reads the study design
  upstream of it: where surveillance is the source and *Is the latest period complete, given reporting delay?* is
  answered **Incomplete**, the last period is drawn fainter — labelled *(so far)* in the HTML figure, dimmed in the
  Vega-Lite one, including stratified curves drawn as stacked bars or as series — the figure carries a sentence under
  its title naming that period, and Methods records that its count is a count so far and not a total. Where the series
  did fall into that period, Methods says the fall reads as reporting delay rather than as a fall in cases; where it
  rose, it says the count will only rise further, because asserting a fall that the numbers do not show would be its
  own error. A series folded into a cycle — by weekday, or by month of the year — has no latest period and is left
  alone. **Not sure** withholds any decline claim without
  marking a bar; **Complete** marks nothing, so a mark always means something. Leave the question unanswered, or the
  design out, and nothing is marked and nothing is claimed.
- **The last three widgets on the old panel take the standard Inspector, and one of them gains a name.** **Combined
  area**, **Fill interior gaps** and **Point grid** were the only live steps still drawing the pre-186 panel. Each now
  opens with Name, Inputs, Settings, Result and Learn and record, and its settings are changed in a full-window dialog
  that draws what the step would leave beside them, applied or cancelled as a draft. **Point grid** had no name of its
  own at all, which is a plain reason it was never moved: it now carries a label like every other step, and a saved
  workflow without one is filled in on open. Two of the three also had no manual page, and now do. The computations are
  unchanged; what was examined and why all three were kept is in
  [the audit](docs/audits/three-widgets-outside-the-standard-2026-12-18.md), which also records that no worked example
  instantiates any of them — a gap in the teaching material, not in the widgets. Each of the three Results reads what
  the run recorded of the step, so none of them says *not run* of a step that ran, and **Fill interior gaps** now
  reports how many interior gaps it dropped as well as how many polygons it made solid.
- **The map library and the point-in-polygon test are current again.** `maplibre-gl` moves from 6.14.0 to 6.22.0 and
  `@turf/boolean-point-in-polygon` from 7.3.5 to 7.5.1, which also ends a drift: the two `@turf` packages come from
  one monorepo and had gone onto different versions because only `@turf/area` was bumped. Bringing them level let
  `npm` collapse eight copies of `@turf/helpers` in `node_modules` into one. It costs a little on the wire — the
  precache grows 26 KB (0.10%) and the MapLibre worker 16 KB (3.2%) — so this is currency, not a saving, and it is
  recorded that way in [the gains audit](docs/audits/efficiency-and-effectiveness-gains.md). Nothing a practitioner
  does changes.
- **An imported workflow no longer says its settings have changed since a run it does not have.** Importing a file
  cleared the previous run's results but left the toolbar reading *"Changed · rerun to update"* until the next thing
  you did, because only the Results panel was redrawn. It now reads *Ready to run*, which is what it is.
- **Run it no longer offers to run a query the step would refuse.** Where **Apply ruleset** cannot apply its rules —
  a column the rules name is not in the table, or a setting has no number — the dialog says so and **Run it** is not
  drawn. It said what was missing and offered the comparison anyway, against a table the step would never make. The
  query itself stays: reading it is how you see what the rules would do, and seeing it name a column your table has
  not got is part of understanding the refusal.
- **A counted column with nothing in it is empty, not zero.** A rule that counts words wrote an empty piece of text
  where no rule matched, or where the text it counts is empty. In a column of numbers an average or a total reads
  that as zero. It is now left empty, as the step itself leaves it — the same fix as the computed columns in this
  release, in the rule beside them.
- **Run it does not forgive a space.** It compared cells with the spaces at either end removed, so a query that
  trimmed text your step kept, or left spaces where the step left a cell empty, was reported as the same table.
- **The query in Show me how it works can be scrolled by keyboard, and no longer leaves an empty box.** A walk whose
  step makes no query said why and then drew an empty query box under it.
- **The note cue no longer calls ordinary sentences subjectless.** *"Mean age was 34 years."*, *"Sample size was
  240."*, *"Did the case definition change?"* and *"St. Ann had 12 cases."* were all reported as naming no subject.
  A sentence opening with a word that is also a noun is read as a command only when a command's object follows it; a
  question names its subject whatever the order of its words; and an abbreviation's full stop no longer ends a
  sentence.

- **A number in a key column is read as a number, in a run and not only in a panel.** When you tell Fieldwork that a
  key column holds numbers, **Query tables with SQL** now loads it as one. Before, it arrived as text: 1000 sorted
  below 9, and an empty cell counted in an average instead of being left out — an average of 1000, 9 and one empty
  cell gave 336.33 where the answer is 504.5. A column still loads as text if any of its cells is not a plain number,
  so nothing you wrote is changed into something else.
- **Four steps' As SQL now does what the step does.** The first or last rows no longer rank a cell holding only
  spaces. Groups that tie keep the order they first came in. A total by every key column is refused in the panel, as
  it is on a run. A wide file stacked under a long one keeps its values, where the query used to leave them blank.
- **A number brought by Relate with no match is left empty** rather than written as an empty piece of text.
- **The name you give the unmatched rows is written only on rows that found no match.** The query decided by whether
  the brought cell was empty, which is not the same question: a row that matched and brought a number nobody had
  filled in was labelled as unmatched. It now asks whether the row matched at all, so a matched row's empty cell stays
  empty, as the step leaves it.
- **A wide table's numeric key column is no longer read as one of its measures in As SQL.** Telling Fieldwork that a
  key column holds numbers used to make four steps' queries treat it as something to carry across or to total — a
  year, or an age band written as a number, summed as though it were a count. The queries now read the same split
  between what identifies a record and what is measured about it that the table itself declares. A column of numbers
  that comes out empty on every row also stays a column of numbers, instead of turning into text.
- **Relate's As SQL tab stays while you are still choosing.** The tab the Inspector sends you to disappeared whenever
  the settings were incomplete — exactly while you were choosing what to bring across. It is now always there, and
  says it will show the query once the table arrives.
- **Run it is held back where two steps feeding one step have the same name in different case.** *Cases* and *cases*
  are one table to the query and were two to the dialog, so the button was offered and the query refused it. The
  dialog now reads the names as the query does and says which to rename.
- **Relate's query is in Configure, in an As SQL tab, and you can run it there.** The query a join amounts to used to
  print in the Inspector, in a column too narrow to read a line of SQL in. It now has a tab of its own in
  **Configure…**, at full width, and it is rewritten as you change the settings — choose to keep the unmatched rows and
  the join becomes a `LEFT JOIN`, with the name you chose for them written in front of you. **Run it** runs that query here, on this step's own
  tables, and says whether it made the same table the step made. Nothing is added to your workflow and nothing is
  changed by running it. Two implementations agreeing on your data is what it reports; it does not establish that
  either is right.
- **Every step that shows a query now shows it in Configure, and runs it there.** The practitioner asked for Relate's
  pattern to be followed, so **Select rows by value**, **Total within groups**, **Append rows** and **Apply ruleset**
  have moved their **As SQL** out of the Inspector's narrow rail into an **As SQL** tab of **Configure…**, written from
  the settings in front of you: tick a column and the `GROUP BY` changes before anything is applied. Each carries
  **Run it**, which runs that query here on the step's own tables and says whether it made the same table the step
  made; and the first three's **Show me how it works** now shows the same query over its made-up example, with the clause
  doing each step marked.
- **A query you can read, you can now also scroll with the keyboard.** The query shown in a panel or in the **As SQL**
  tab is wider than the space it sits in, so it scrolls sideways; until now it could only be scrolled with a mouse or a
  trackpad. It can now be reached by tabbing to it and scrolled with the arrow keys, and a screen reader announces
  which query it is.
- **A study's limitations are written for whoever reads the report.** Each answer in **Study design** shows a note
  beside it while you choose, and since the last release that note was also printed in the write-up's Discussion. The
  two have different readers: beside the option you can see the question and the other choices, and in a report you
  cannot. So a report could tell its reader *"Brings the surveillance questions below"*, *"As above"* or *"State it"*,
  and could list as a limitation an answer that in fact cleared the concern. Every answer now has its own sentence for
  the report — written out for 194 of them, nothing at all for the 41 that clear a concern — and the notes beside the
  options are unchanged. Two answers that cited *"the same source"* now name it, and one that said nothing where every
  other *not sure* answer says something now says what is not stated.
- **Apply ruleset's query can be run too, and running it found a mistake.** **Run it** runs the query over the table
  coming into the step and says whether its rows are the table your rules make. Rules the reasoner has to work out
  cannot be run in a dialog, and the tab says so rather than offering a button. The first comparison it made reported
  a difference, on rules that had been checked for weeks: a computed column with nothing in it was written as an empty
  piece of text, where the step leaves it empty. An average or total over that column read the empty cells as zero.
  That is fixed, and a check now fails if it comes back.
- **The query is coloured by what each piece is, and its shape is coloured first.** The words that open a clause —
  **SELECT**, **FROM**, **WHERE**, **GROUP BY**, **UNION ALL** — carry the strongest ink and the heaviest weight,
  because a query is read by its shape before it is read word by word. The other words SQL reserves, such as **AND**,
  **CASE** and **NULL**, sit inside a clause and are quieter; functions, your own column and table names, the text SQL
  compares against, numbers and the comment lines the query carries each have an ink too. Never colour alone: a clause
  word is heavier than a word inside one, a name keeps its quotes, a comment is italic. Every ink is readable on the
  light, dark and high-contrast themes alike.
- **Relate's Show me how it works shows the same join as SQL, line by line.** The made-up example already stepped
  through a join five rows at a time; the query that does the same thing now sits under it, and the line doing the step
  on screen is marked as the rows move. The query is written from your own settings, so changing a decision rewrites it
  while the walk replays. Where your choices make the step stop, there is no query, and it says so — a query exists only
  where a table does.
- **A note says what it reads like, while you write it.** Under the box you write a note in, a line appears once there
  is something to report: how many of the note's sentences no subject was found in, each quoted back, and any term
  used only inside Fieldwork, such as *partial edges* or *minimum occupancy*, which a reader cannot look up anywhere.
  It measures no length, because a short note is not a clearer one; it says nothing at all when there is nothing to
  report; and it cannot change a word or stop a note being saved.

## 0.233.0 — 2026-12-17

- **A citation count saved before its index was recorded no longer says whose it is.** A count and the index that
  gave it travel as a pair from this release on, but a search you kept before it has the count and not the index, and
  nothing can recover whose it was. The note under such a search read *"Citation counts are undefined's"*, and where
  only some counts named an index it credited that index with all of them. It now says the counts were saved before
  each count's index was recorded, that a search reading more than one index may have mixed them, and that mixed
  counts may not be added or compared. Re-run the search if you want the indexes recorded.
- **The Fieldwork mark opens what Fieldwork is.** Clicking the mark in the top left used to restart the application.
  Your canvas came back, because it is kept in this browser, but the undo history and the run you were looking at did
  not. It now opens the welcome dialog, with its animated header, which says what Fieldwork is and closes again. The
  mark is a button rather than a link, so a keyboard and a screen reader are told what it does.
- **The welcome dialog offers a way in only on a first visit.** **Open worked example** and **New project** belong to
  the dialog that opens by itself the first time you arrive, when there is nothing of yours to come back to. When you
  open the dialog yourself — from the mark, or from Help's **Replay the opening** — it tells you what Fieldwork is and
  closes, and its one button says **Close**, because you are already in the studio.
- **The canvas's zoom and layout control stays in view.** On a canvas taller than the window it used to scroll out of
  sight, so zooming out to see the whole workflow meant first scrolling down to find the control. It now sits a margin
  above whichever edge comes first, at every window size.
- **A bibliometric review has a report format of its own.** The draft can be laid out as a bibliometric review: the
  corpus and the date each index was searched, then an abstract, key messages, an introduction, methods, the literature
  mapped, a discussion, where the gaps are, what should be studied next, a conclusion, and what data and code are
  available. It is filled from the same notes as every other format, so the search, the selection flow, the answers to
  the design's questions and the metadata audit all print under Methods, and what you write in one format follows you
  to the others.

- **A citation count says whose count it is.** OpenAlex and Europe PMC each count only the citing works their own
  index holds, so their numbers are different quantities. The works table now carries **cited_by_source**, and the
  count travels with its index when records from several sources are merged, so a number can never appear under the
  wrong index's name; where a search mixes indexes, the run says the counts may not be added (Find literature for each
  term 0.9.0). A work with no count is not a work cited zero times.
- **Retraction has three answers.** **retracted**, **retraction_checked_by**, and a blank meaning *nobody here
  checked* — which is not the same as not retracted. The run says how many works nobody checked, and that a retracted
  work keeps its DOI and keeps being cited.
- **What an answer costs is written down where it is read.** Each study design question has always shown what
  choosing an answer costs — *"Any concurrent change is confounded with the exposure change"*, *"Measured variables
  only"* — while you chose it, and then nowhere else. The run now writes those into the write-up as a limitation,
  beside the Methods sentence saying what was done (Study design 0.11.0). An unanswered question adds nothing: an open
  question is not a caveat.
- **A network counted the way the study design says.** Shape as a network 0.2.0 takes an optional **study design**.
  A bibliometric design says whether a work is credited to each author whole or shared among them, and this step has
  the same choice; connected, the two must agree or the run stops, naming both ways out — the setting here, or the
  answer there. Full and fractional counting give different networks from the same works, so the two disagreeing is a
  real difference and not a wording. With no design connected nothing changes.
- **A work counted whole, or shared out.** The author and country tables from Appraise works carry **the share of
  the work** (Table of appraised works 0.5.0), so one table gives both counts: count the rows and every author and
  country is credited with a whole work, or add the share column and the totals add back to the number of works. A
  country shown with `142.3` works is a share, not an error, and the table says so. A country's share is of the work
  and not of its authors: a work naming three countries gives each a third even where two of its three authors are in
  one of them.
- **A study of published works is a study design.** Study design 0.10.0 declares a seventh design, **bibliometric**,
  and it is the first that licenses no comparison measure at all. A published work is not a person at risk and a
  publication share is not a disease burden, so a risk, odds or rate ratio under it is refused by name instead of
  being computed and labelled wrongly — both regressions and the two-by-two's rate layout stop, and say what to count
  instead. Six questions come with it: which indexes were searched and when, whether a work is credited whole or
  shared among its authors, what counts as impact, how records were matched, whether a country means an affiliation
  or the place the research was about, and whether retractions were checked.
- **A design is asked only what it can answer.** A question that used to be put to every design now says what it
  needs of the design it is asked under — an exposure compared, a measure reported, or subjects drawn from a
  population (the practitioner, 2026-12-16: *"Each type of study should probably get their own set of questions. I am
  not sure if in bibliometric studies sampling is a thing."*). It is not: a corpus retrieved by a query has no
  sampling frame. The six designs that were there before are asked exactly what they were asked before.
- **Fieldwork says what it is, and what changed.** A first visit opens with what Fieldwork does and where to start;
  after an update, the release's own notes, once. Either is reopened from **Show welcome banner** in Help, and a
  recovery or a playback link never shows it.
- **Raster input reads Web Mercator.** A GeoTIFF in EPSG:3857, such as Meta's canopy heights (CHMv2), is read onto
  square cells of latitude and longitude instead of being refused; each cell takes the file's cell under its centre.
  The dialog says so, with the file's own size (Raster input 0.20.0).
- **A ruleset counts words and adds up points.** Apply ruleset 0.26.0 reads whole items from a column —
  `containsToken` and `countTokens`, splitting between commas, semicolons, slashes, ampersands and spaces — and a rule
  can add to a running score with `addPoints` rather than writing one value over another. Each is shown **As SQL**.
- **Four genomic epidemiology steps, as a spike.** Sequence data, Call mutations, Genetic distance and
  Phylogenetic tree are on the canvas, with the gallery harvesting a phylogram as it does charts and maps. They are
  first versions for a paper's worked examples: their receipts and lab checks are not finished.
- **Descriptive statistics gives the mode.** A column of numbers is described by its mode as well as its mean and
  median, with **values tied as mode** beside it: the mode is the smallest of the values that occur most often, and
  the count says how many did, so a column with two modes does not read as a column with one. Where no value repeats,
  there is no mode and both cells are empty.
- **A note's words are as wide as the pane.** On the Notes tab, a section holding a wide figure stretched every
  note in it: the prose ran under the Inspector and lines were cut (the practitioner, 2026-12-16: *"the right side of
  the middle pane - content is cut off"*). A wide table now scrolls inside its own figure, as it was meant to.
- **Hagelloch's chains are said to be a reconstruction.** The worked example gains a Methods note: the `infector`
  column is each child's putative source from Oesterle's 1992 reanalysis, not an observed transmission, so every chain
  drawn from it and every count of secondary cases is that reconstruction. The three parameter sets that read the
  latent period from it now set Groendyke, Welch and Hunter's independent 9 to 12 days beside their 6 to 11.
- **A Wilson interval names its quantile.** Wilson score intervals are computed at z = 1.96. The method now says so and
  gives the interval at the exact quantile, z = 1.959964, beside it; the receipt records both. The interval shown is
  unchanged (Rate 0.9.0, 2×2 table 0.10.0, Cases by period 0.14.0).
- **Snow's deaths at each address, overall and by the nearest pump on foot.** *Where were the deaths?* describes the
  deaths at each of the 250 addresses, and, with the Soho street network, the deaths and the walk by each address's
  nearest pump along the streets: Broadwick Street 175 addresses and 370 deaths. Every address has at least one death,
  so these describe stricken houses, not each house's risk.
- **The charts example's gallery gains three.** A middle line and its range, the sea-level projections every decade
  to 2150; Nigeria's coverage at seven classes in ColorBrewer's colours; its change diverging at 0. Its numbers now
  match the Notes tab's.
- **Fieldwork opens with 0.74 MB less.** The manual's pages load when a Manual is first opened: 6.60 MB at startup, not
  7.34. A first Manual takes about 60 ms longer to open, once.
- **A workflow's name is kept whole.** The name field and the heading's rename cut a name at 80 characters without
  saying so. A longer name is now kept, and shown to 80 characters with "…" in the workflow list, the title and the template picker, the whole of
  it on hover.
- **A count over a context layer is still a count.** A count map drawn with a second polygon layer that only outlines
  areas keeps its name, its colours and its note that a count is shaded on areas (Map 0.64.1).
- **A count beside each row is named for what a row is.** *visits within ward*, not *rows within ward*, and the steps
  after it are offered it by that name before any run (Group table 0.13.1).
- **Said as many as there are.** *1 visit counted*, *1 quantile class*; a wide table's records in what one record is,
  *3 districts* (Group table 0.13.1, Map 0.64.1, Tabular data 0.31.1). Placeholders and a preview note say what the
  step does now (Chart 0.33.1, Map 0.64.1, Detect unusual counts 0.5.1).
- **ColorBrewer's colours for the number of classes.** A map shaded in three to nine classes takes Brewer's colours
  for that many; five, the default, is unchanged (Map 0.65.0).
- **Notes in tabs.** **Notes**, **Plan**, then a tab for each target the project writes towards, holding that target's
  outline and its notes audit. Each written part's length against what is asked is on its outline row, so the audit
  below no longer repeats the parts. Notes opens on the notes; the drafts open from any tab.
- **How to make a story map.** A page of steps, from the parts to sharing, opened from the **Story map** tab in Notes.
- **A middle line and its range.** Chart draws a column of three values, such as a projection's 17th, 50th and 83rd
  percentiles, as a line through the middle shaded from the low to the high, one for each scenario (Chart 0.34.0).
- **A 3-day epidemic curve.** Cases by period counts in periods of several days, how many you choose, the first
  beginning on the earliest date (Cases by period 0.14.0).
- **A test against its reference standard.** Study design's sixth design, diagnostic accuracy, has the two-by-two
  report sensitivity, specificity and, where people were enrolled as they came, the positive and negative predictive
  values (Study design 0.9.0, Two-by-two 0.10.0).
- **How many to study.** Study design works out a sample size, for a survey's proportion, two groups or cases and
  controls, from what you type; the sentence in Methods says every input (Study design 0.9.0).
- **How the sample was drawn.** Study design names simple random, systematic, stratified, cluster, multistage and
  convenience samples, asks whenever the data came from a survey, and sets a survey's design effect and clusters in
  How many to study from the answer (Study design 0.9.0).
- **Sea level's story has its own title and a photo of a tide gauge**, both drafts for review, in the worked example.
- **Hagelloch's children, described.** *Who fell ill?* describes age and complications by gender and by school
  class with Descriptive statistics, the 11 children with no gender recorded a group of their own.
- **Sea level's rise every decade to 2150.** An eighth workflow in the worked example draws Manila's projected rise
  under each of AR6's five scenarios as Chart's middle line and its range, from the lab's extract by decade.
  Its chart is the story map's sixth chapter, *How the rise grows to 2150*, and the story's introduction and its first
  Explore note count eight questions.
- **A test's own device is seeded as the fixture's is.** The opening dialog shows on a first visit, and the six
  browser tests that make a context of their own with `browser.newContext` never ran the fixture's init script, so the
  dialog intercepted the clean-device, fresh-browser and offline runs. They now make it with `freshContext`, which
  seeds the seen version; the opening dialog's own tests still make theirs directly. Four failing tests pass again.
- **A raster's units are written after its file is read.** Reading a chosen file redraws the dialog's fields, so a
  value written before Apply turns on could land in a field about to be replaced — under the gate's load, clearing
  WorldPop's prefilled units removed one character instead of all of them, and the window was read as holding
  "eople per pixel". Six passages in five suites now wait for Apply before writing a source field.
- **The check that verifies notebook links is named for what it checks.** `validate:dive-deeper` is now
  `validate:lab-notebooks`: most of it confirms that the lab notebook each parity entry names exists at the pinned
  commit, which is live work, and only a small part keeps the two deferred Dive Deeper lessons from rotting. Its
  output now says which of the two it is reporting.

## 0.231.0

- **Classes on a map's polygons.** Quantiles, equal steps, at values you give, such as WHO's 10% line, or diverging at a
  value in blue and red, chosen in Configure… and said on the figure, its key and the interactive map (Map 0.64.0).
- **As SQL for rules that build on each other.** A rule computing from what another rule computes, such as the
  sea-level example's 2100 level at the gauge, is shown as a query, each column in a query around the one it reads
  (Apply ruleset 0.25.0).
- **A figure with no source says so.** A chart's or map's source line is the source note where one is written, and
  otherwise *No source*. It named the step before it, such as *Source: Tabular data.* (Chart 0.33.0, Map 0.64.0).
- **Relate's preview counts records.** A table read wide was previewed by its rows as stored, *6 rows* for two
  counties; it now says *2 records*. A published table held melted states its records in the evidence too (Relate a
  column 0.20.2).
- **Descriptive statistics.** A new step describes each column of a table: numbers by n, not recorded, mean, standard
  deviation, median, quartiles and range; categories by each value's n and percent. Choose **By** to compare groups,
  and **Within** to repeat that for each stratum of a third column. A column's scale, given in Describe columns…,
  decides numbers or categories; one with none is read from its values, and the step says so. Nothing is tested
  (Descriptive statistics 0.1.0).
- **A story map's map shows its focus inset.** Where a map has a focus inset, the story map draws it too: a ring round
  the part, the part enlarged in a round frame, two lines joining them, its name and a scale. The sea-level example's
  first chapter enlarges Manila beside its eight gauges (Map 0.64.0).
- **A count named for what it counts.** Say what one row is in Describe columns…, *visit* and *visits*, and Group
  table, Cases by period and Chart name the count for it; not said, it reads *rows* and the step says so (Tabular data
  0.31.0, Point data 0.23.0, Group table 0.13.0, Cases by period 0.13.0, Chart 0.33.0).
- **Detection's columns are named.** Detect unusual counts' table reads one row per period: observed, expected,
  threshold, the method's statistic and limit by name, such as *CUSUM statistic*, and *signals*. Saved charts read the
  new names on open; the syndromic surveillance and charts examples are re-pinned (Detect unusual counts 0.5.0).
- **A count shaded on areas is said.** A map shading areas by a count, such as Salmonella's cases by Land, raises
  *A count shaded on areas* on the step, and is still drawn: a larger or fuller area has more by its size alone. A count
  brought beside a table, or joined to the areas, stays a count (Map 0.64.0, Relate a column 0.20.2, Join a table to the
  study area 0.9.3).
- **A ruleset's new columns keep their order.** They come as the rules are written, the measured column last, whichever
  row first has a value: Surigao's 2100 level at the gauge gave two of them the other way round from Manila's. As SQL
  selects them in that order (Apply ruleset 0.25.0).
- **Opening a draft is quicker.** Notes behind it is not drawn again, and figures that arrive together draw it once:
  South London's draft was drawn 7 times on opening, holding the page 7.2 s on Chromium.
- **A message waiting on you stays.** "Fetch the table" and its Fetch and run are not replaced by the notice that an
  example was updated, and moving a step no longer says "Ready to run" while a table is still to be fetched.
- **Repairs from the review of this release.** Descriptive statistics names its number column **number**, keeps a real
  *All* or *not recorded* apart from its own, and blocks Apply with no column ticked. A count named for what a row is
  never takes a key column's name, and saving what a row is renames it in the steps after it, such as a Rate after
  Select rows. Detection's renamed measures reach a chart after Select rows. **At values I give** reads *1,000* as one
  value, and a story map's inset removed as it opens raises no error (Descriptive statistics 0.1.0, Cases by period
  0.13.0, Group table 0.13.0, Tabular data 0.31.0, Point data 0.23.0, Detect unusual counts 0.5.0, Map 0.64.0).
- **A map's classes and colours, as chosen.** Applied in Configure…, they show in Results and Notes at once, and the
  default colours come back. A diverging key reads low to high, as far below its centre as above, and a value as far
  either side is as many classes from neutral; a key of whole numbers names what each class holds, or *none*. The
  evidence says the classes drawn and a count shaded on areas; *Points inside* is flagged as a count, and a layer drawn
  by category is not. Nothing inside a story map inset is reached by Tab (Map 0.64.0, Summarize points to polygons
  0.8.1).
- **More from the review.** Descriptive statistics' receipt holds every number its sentence states, and its preview
  turns pages. Point data's records read as a table keep what one record is. As SQL is not shown for a rule computing
  a column from itself (Descriptive statistics 0.1.0, Point data 0.23.0, Apply ruleset 0.25.0).

## 0.230.0

- **Lines over a raster.** Contours, routes and other lines connected to a Map beside a raster are drawn over its
  cells. The key named them and the map drew none (Map 0.63.3).
- **Labels that are the figure's, not Fieldwork's.** A y-axis title typed for panels is on every panel; a panel named
  by a number says by what; the line above a chart no longer ends *grouping: value*; a long category name is shown
  whole (Chart 0.32.3). A regression term reads *age_group7: 10-14*, not *age_group710-14* (Regression 0.11.3). A
  focus inset's name and scale bar sit outside its circle, clear of the marks (Map 0.63.3). Found by reading every
  label of the charts example's 46 workflows.
- **Contour lines draws its lines in Configure….** Beside the settings, over the raster the last run traced, and again
  as the interval, the major lines or the shape change (Contour lines 0.5.0).
- **From Gemini's review of PR #51:**
  - a focus inset's name and scale bar are checked against the marks as its circle is;
  - a layer switched off in Manage layers is not drawn on the Results tab's map;
  - Contour lines' preview draws depth bands and asks for a run once its raster is disconnected, and holds one raster,
    not each, without keeping it on the device;
  - a forest plot's names are shown whole, and the regression sentence names a level as its table does;
  - Contour lines gives each level once at an interval finer than ten decimals, and a list of levels that stops
    moving ends instead of looping;
  - Contour lines asks before tracing anything that would take more than three seconds, in Configure… and in a run.
- **A preview beside the settings can be scrolled from the keyboard.** Tab reaches it and the arrow keys scroll it,
  where a drawing is larger than its column (found by the accessibility scan, on Contour lines' preview).
- **Sea-level rise at Manila's health facilities**: Manila in a zoom-in inset, the hospitals the 2100 rise reaches
  counted beside the map (6 of 75), the ground's contours, and a story map of five chapters. Surigao is unchanged.

## 0.229.0

- **Travel time along the streets.** Measure distance along a street network read from an extract for driving gives
  `d2_minutes`, the time along the streets: each road at the speed for its class, or the speed posted on it where
  OpenStreetMap has one, on the same roads `d2` is measured along. `d2_at_posted_speed` says how much of `d2` used a
  posted speed, and the step's panel names the speeds (Measure distance 0.13.0). A driving network keeps each road's
  time and class; a network saved before has none and is read again from its extract (Street network 0.19.0).
- **Traffic signals add their 2 seconds.** The street engine dropped every signal's tags while reading an extract, so
  no signal delayed anybody while Measure distance said each adds 2 seconds. Over central London that is 3.6% more
  driving time. The 2 seconds are also no longer stretched as a road's length is (Street network 0.19.0, Measure
  distance 0.13.0). Found by writing the Validation Lab's check of road times against OSMnx, which agrees on every road
  whose rule is the same on both sides, and records eight it reads differently.
- **Fixes from the review of this batch.** Signals reach the street engine from every extract, not only a small test
  file: reading an extract in pieces had dropped their tags. A step pinned to other rules than this build's opens in
  Configure… and is pinned again on Apply (Apply ruleset 0.24.0). Contract findings are in every receipt and named
  after a run. A stated time out of order and a speed set that is not a speed are said before Measure distance runs.
- **The outline names a part as the draft does.** Where one format uses a part, the Notes outline names it with that
  format's heading: a story map's **Works cited**, no longer *Sources and references* beside *Sources and credits*. An
  empty one says it is filled from the works the notes cite and the sources and methods the workflows declare.
- **Choosing a workflow with a large street network no longer holds the page.** The DRC example's Uganda workflow held
  it 2.4 s on choosing it and on Run; now 0.2 s. The network is shared rather than copied when a workflow is checked.
- **A street network past 127 MB is kept in a private window.** A browser that holds its storage in memory refuses
  one value past 133,169,152 bytes, so the DRC example's 166 MB network for Uganda could not be imported there. Such a
  payload is now kept in parts and read back whole.
- **A ruleset pin carries its digest.** A step that applies a published ruleset records a digest of the ruleset's text
  beside its id and version, and the receipt cites it. A ruleset changed at the same version is refused, not applied
  (Apply ruleset 0.24.0).
- **Set the speeds D2's time is at.** Measure distance's Configure… offers the street engine's speeds first, or a speed
  for each road class you set; a road with a speed posted on it keeps it. The Result and the method name the speeds,
  each set one marked. For this a driving network now keeps a junction wherever a road's class or speed changes (2.0%
  more junctions over central London, 0.4% over Rwanda), and says it drives private roads, rest areas and service
  areas (Measure distance 0.13.0, Street network 0.19.0).
- **A stated time for a leg with no streets.** Measure distance in a straight line takes a stated speed or time, with
  a low and a high and where the figure comes from, for a flight or a crossing by boat. Its table gives `minutes`,
  with `minutes_low` and `minutes_high` for a range, and its method names the figures and the source (Measure
  distance 0.13.0).
- **A table outside its ruleset's contract is run, and what it fails is named.** A missing key column, a unit the
  ruleset does not read, or a value outside a set it declares, such as a third `family` in the sea-level
  projections, no longer stops Apply ruleset. Each is a finding on the step, and As SQL shows the contract's checks
  as a query that Query tables runs as it is (Apply ruleset 0.24.0).
- **Say where a table came from, and a ruleset checks it.** Describe source… on Tabular data states who published the
  table, its DOI or address and its licence, and Where it came from says it under Result (Tabular data 0.30.0). It is the
  record a map's credits read. Published projection extract 1.1.0 says the table's source must name the
  AR6 dataset's DOI and its licence; what is not said is flagged on Apply ruleset as Not declared, and the run goes on.
  Its citation note names the three works to cite, beside its references, and its text no longer says a row is refused
  or that the run stops. A workflow pinned to 1.0.0 keeps running on it unchanged (Apply ruleset 0.24.0).

## 0.228.0

- **Worked examples open faster.** The DR Congo street-networks example opened in 9.7 s and opens in 7.7 s: the
  published document is kept as the file whose digest was checked, not written a second time, and a save writes a
  step's data out once, not twice (890 ms to 531 ms on its 110 MB network). A table not yet fetched no longer makes
  Run say "Run failed".
- **Limits nobody decided are gone, each measured first.** A workflow's 50 steps and 100 connections, a point
  record's 50 attributes, the 20,000 records a facility source could return, and the 50 km buffer have no ceiling. A
  layer drawn by hand holds up to 10,000 lines, where the drawing map was measured to slow (Line layer 0.5.1, Find
  health facilities 0.6.1). The reasoner's 45-second timeout is gone: **Stop the reasoner** on the run's panel stops a
  long one.
- **A long line's buffer is true all along.** A line or area more than 100 km from its middle is widened in pieces of
  200 km. Cape Town to Cairo at 50 km was 47.4 km wide in places; it is now within 0.01% (Geometry buffer 0.8.3).
  A buffer that holds a pole is one area, cut at the seam and closed along the pole: 5,000 km of a line at 60° N came
  back in 146 pieces. One of half a meridian (20,004 km) or more is the whole Earth.
- **A Map with many polygon layers runs in a tenth of the time** (192 layers, 5.4 s to 0.6 s), lists every
  georeferenced ground sheet in Manage layers, and says when a small layer is smaller than the marks over it (Map
  0.63.2).
- **No widget grows down the canvas.** A widget shows at most four rows of inputs: one row per kind past four layers,
  and the first kinds and a row for the rest past four kinds. A wide table with many key columns names those that fit
  and says how many more (Tabular data 0.29.3).
- **The canvas reads left to right.** Tidy, and the layout of a piled workflow on opening, put each output in the last
  column of its group of steps, and reduce crossing connections: over the worked examples, crossings went from 473 to
  249 and outputs left of a processing step from 54 to 0. Layouts drawn by hand are not moved.
- **A story map's Explore is stops in the story.** Each note chosen for Explore, with its picture, is a stop after the
  chapters, and the map flies to the place kept for it with **Use this view**. An imported story keeps the notes and
  their places. Explore no longer plays back how a workflow was built.
- **The DRC example's story map is complete.** It has a title, an introduction, a conclusion, how the distances were
  made, sources and credits, and five Explore stops with pictures: the workflow, Arua's airstrip, Entebbe's terminal,
  a Lake Albert landing (photos from Wikimedia Commons) and Uganda's roads. Two of its workflows no longer have steps
  on top of one another.
- **Polygon layer reads an OpenStreetMap extract in slices**, so a country's extract of several gigabytes is not read
  into memory whole: Greater London's 130 MB at about half the memory (Polygon layer 0.9.2).
- **Relate a column's And also bring takes a wide table's columns**, each as a number in the table's unit (Relate a
  column from another table 0.20.1).
- **Snap to network leaves each site where it is**, with the junction it joins and the distance to it. It moved the
  site onto the junction (Snap to network 0.4.0); Reachable junctions takes the site from the point (0.8.1), and Chart
  calls these input locations (0.32.2).
- **Accessibility.** Every view reflows at 320 px and at 200% zoom, and each dialog takes focus, keeps it while
  tabbing and gives it back, by test. The footer wraps on a narrow screen instead of hiding Lab evaluation and the
  links after it. A draft's maps and charts are drawn at the width of its column, so their text reads at 14 px; it
  read at 10.2 px on a map and 7.9 px on a chart (Map 0.63.2, Chart 0.32.2). Printed, a tall chart is still held to
  one page and is smaller there. The scan now reaches the widgets added since 0.214, each run in the example that uses
  it: a wide table in a dialog is reached by keyboard, a network's picture is one named image (Network 0.2.2), and the
  data-quality dialog's problems read at about 6:1 where they read at 3.8:1.
- **A shared project's repository says what Fieldwork reads back:** project.json, workflows/ and notes/, from 0.132.0.
  It said Fieldwork could not read it.
- **Raster input reads tiles, chosen on a map.** Choose several GeoTIFF files, or a folder: each is placed by its
  header, the files reaching the study area are chosen, and the files around it are drawn from the small copy each
  holds and labelled with its name, beside the settings in a dialog that takes the whole window, so a folder of 2,594
  terrain tiles can be chosen from by eye. One file is drawn there the same way. The chosen files' cells over the area are laid
  side by side into one window, and each file's digest is kept (Raster input 0.19.0). Lab check 68 compares the join
  with rasterio's merge and agrees on all 254 cells of five cases ([validation-lab PR #19](https://github.com/digital-twin-ph/validation-lab/pull/19)
  and [#21](https://github.com/digital-twin-ph/validation-lab/pull/21)): Raster input's first parity entry.
- **Apply ruleset says what its rules do, and shows them as SQL** (0.23.0). A description in the author's own words is
  written in the rules dialog and shown in the Inspector. Where the records are a table, the Inspector shows the query
  that gives the step's table in SQLite: a second statement of the rules beside the run's N3 record. A test runs each
  query and requires the step's own rows; where SQL cannot say what the step does, it says so.
- **The sea-level example's steps are named for what they hold and do.** The three rasters, the readings at each gauge
  and hospital, the projections, each row selection ("Only the median", not "Rows where quantile is 0.5"), each join
  and each ruleset say what they are, so a changed input can be traced to what it feeds.
- **The sea-level example uses the national registry's hospitals.** The Department of Health's National Health
  Facility Registry, read through PhilFacilities for each study area: 75 hospitals in Manila's, 4 in Surigao's, in
  place of OpenStreetMap's 194 hospitals and clinics. 6 of the 75 stand on ground below the 2100 level. Manila and
  Surigao, one workflow of 42 steps, are now a workflow each of 22.
- **The sea-level example runs on a new device.** Opened in a fresh browser, five of its six workflows stopped. PSMSL's
  annual records for the eight gauges are now kept in the example, cited as PSMSL asks, and fetched like the
  projections; the six raster windows come from the example the first time a run needs them. A table waiting to be
  fetched is one click: the message offers *Fetch and run*. All six workflows run to the end
  (`tests/sea-level-runs-on-a-new-device.browser.mjs`, failed first).
- **A stopped step is walked through.** Where a worked example's run stops at a step the learner completes, such as
  the tide-gauge records each learner downloads from PSMSL, the message offers *Walk me through it*: the example
  manual's own steps for that step, beside the canvas, each file linked where it is published, ending with Run
  workflow. A fetch that fails offers it too.
- **The step a run stops at is brought into view.** When a run stops, waits or cannot fetch a table, the canvas centres
  that step at 100% or more, so the step and its message are read together on a large workflow.
- **A manual says where each input comes from, to get it yourself.** Beside the steps, and in a walkthrough: where the
  original is published, which files, and what to choose in Fieldwork. The sea-level example says it for every raster,
  its projections and PSMSL's records. A manual's downloads now link each file, not only the publisher's list.
- **A draft keeps the focus when its figures arrive**, so Escape still closes it.
- **Every worked example runs in a fresh browser.** Each was opened in a clean browser and every workflow run: 137 of 138
  ran. South London's Map 2 workflow waits for the learner to georeference the map, as intended.
- **Fixed after Gemini's review of PR #45.** Raster input stops on tiles round the study area with none on it, says how
  many cells of the window no chosen file holds, and reads a window's edge on a cell's edge as that edge. Relate a
  column brings each record of a wide table's own columns, never a mix of two. Apply ruleset writes a rule's named
  column when the reasoner runs it, and As SQL shows no query where SQLite would differ (a letter past A to Z, the
  measured column). A walkthrough takes every note and source before its step.
- **Validation limits.** The local gate ran on Chromium on 0d4f8fed: 952 passed, 17 skipped, none failed. WebKit runs in CI. The accessibility
  scan of the widgets added since 0.214 runs on Chromium only. The lab is pinned at 47e8bae: check 42 finds each
  facility's nearest site along the WGS84 geodesic, as Fieldwork does, on the registry's 75 hospitals (6 Reach on
  both sides, the nearest 9 mm from the line); check 19 holds Snap to network 0.4.0, the site kept where it is; and
  check 68 holds Raster input 0.19.0's tiles against rasterio's merge, rebuilt on the review's fixes.

## 0.227.0

- **An independent check stands until the code it measured changes.** A widget's check in the Validation Lab was
  marked as covering an earlier release whenever any later release came out, even one that only reworded the
  Inspector; 44 checks read as behind. A check now records a digest of the files that compute what it compared, and
  it stays current while those files are unchanged, at any version; when they change, the Inspector says "earlier
  release" as before. Checks run before this keep reading by version until each is run again.
- **A release says what kind of change it made,** from a defined list: initial, added, changed, fixed, removed,
  retired. The release files had used fifteen words with no definition; semantic version levels (patch, minor,
  major) are no longer used as kinds. Releases already published keep their words, read through a list of what each
  meant.
- **Evidence that was missing or misnamed, from the audit of audits.**
  - Apply ruleset: rules evaluated directly are written into the evidence, as written, with their settings
    (Apply ruleset 0.22.3).
  - Total within groups: the note that empty cells were left out of a total reaches the evidence, not only the
    write-up (0.12.2). That evidence, and One row per value's (0.1.1), no longer begins with the word "undefined".
  - Snap to network: points moved to junctions are marked as moved, not as the input points (0.3.1); Measure distance
    (0.12.1) and Chart (0.32.1) name them *locations moved to the network*.
- **Regression gives no number for a separated term.** A category with no cases, no controls or no events is said to
  be separated. It had been given the ratio wherever the fit stopped: Salmonella's 80+ age group against the panel
  controls read 1.27e8. The exposure's estimate is unchanged (Regression 0.11.1).
- **Measure area checks an outline twice as fast.** Whether an outline can be measured by adding its parts is checked
  in the kernel: the world's 233 countries in 2.52 s, from 5.13 s; Canada in 754 ms, from 1,261 ms. The answers are
  the same (Measure area 0.4.2).
- **Farrington's model and Regression share one fit.** Detect unusual counts fitted Farrington's model with a copy of
  its own; it now uses Regression's. Its figures move by at most 1e-12 relative and its alarms are the same. Over twenty
  years, Noufaily's settings run in 158 ms, from 197; the defaults in 16.6 ms, from 13.5 (Detect unusual counts 0.4.4).
- **Buffers of lines and areas are drawn on the ellipsoid.** Geometry buffer, Network isochrone's network
  buffer, the margin a street extract is read with and the margin for candidate countries widened
  a line or area on a sphere; they now use the WGS84 ellipsoid, as a point's circle already did. At 60° north a line's
  buffer was up to 0.36% off the distance asked; it is now within 0.05%. It is not faster: a river buffered by 1 km
  takes 176 ms as before, a street network by 50 m 169 ms against 147 (Geometry buffer 0.8.1, Network isochrone 0.10.1,
  Street network 0.18.2, Study area 0.17.2).
- **Convex hull and Move points in a donut run in the kernel.** A hull of a million points takes 80 ms, from 602; a
  hundred thousand points are moved in 58.5 ms, from 65.0. Both give the same answers to the bit (Convex hull 0.5.1,
  Move points in a donut 0.6.1). Bilinear sampling was ported too and left out: copying the grid into the kernel made
  it slower for the few thousand points Sample raster reads. Move points in a donut's receipt no longer says the
  points were moved on a sphere: they have been moved on the WGS84 ellipsoid since 2026-12-02.
- **Reachable corridor and Travel time band retired.** Network isochrone draws the same strip along the streets, with
  the same code, and several time bands at once; the two steps were parts of it, run only through micro-workflows,
  which retired in November. No workflow used either. A saved workflow holding one refuses to open, naming it
  (Reachable corridor 1.0.0, Travel time band 1.0.0; docs/audits/reachable-corridor-retired.md).
- **The nearest candidate and nearby pairs are found in the kernel.** Measure distance finds the nearest of 2,000
  candidates for 5,000 points in 660 ms, from 8,542; Deduplicate records finds the pairs within its blocking distance
  among 4,000 records in 469 ms, from 3,445. A pair is given a lower bound first and its geodesic solved only where the
  bound cannot rule it out. The answers are the same (Measure distance 0.12.2, Deduplicate records 0.8.1).
- **Polygons are combined and clipped in the kernel.** Union and intersection had been polyclip-ts, joining parts two
  at a time; they are now one call to the kernel, which takes every part at once (i_overlay 9.3.0).
  - The Snow example's isochrone, four bands, takes 454 ms, from 3,400 (Isochrone 0.10.2), with the same areas.
  - Buffer point combines 100 overlapping circles, where polyclip-ts failed with "Unable to complete output ring"
    (0.8.2).
  - Combined area, Clip polygons, Polygon layer's merges and cuts, Study area's countries and Street network's area
    use the same two operations (0.2.1, 0.7.1, 0.9.1, 0.17.3, 0.18.3).
  - The kernel grows from 231 KB to 407 KB.
  - From the review of this batch: a polygon with a coordinate that is not a number is refused by name, where it stopped
    the kernel; a buffer that leaves nothing gives no shape; a line or area across 180° is buffered about its own
    middle, where it had been buffered about the far side of the Earth; a candidate whose position is not a number is
    never the nearest (Measure distance 0.12.2).
- **Street networks no longer stop WebKit drawing.** An interactive map drew a network as one canvas path; zoomed out,
  most segments are a single pixel, which WebKit turns into a move that costs time in proportion to the path so far,
  and a story map's 174,907 took 7 seconds before the next frame. They are drawn 500 to a stroke, in 34 ms, and look the same (Map 0.63.1).
- **Fixes from the review of 0.226.**
  - Tabular data: choosing several PSMSL files that cannot be read together leaves the table already read as it was;
    a table whose rows are not kept names the file to choose again in the Inspector, not only when run; an empty
    station file is not a station (0.29.2).
  - Spatial autocorrelation: no z or p by formula from a variance that is zero, and the reason said is the variance,
    not the number of areas (0.4.1). Its p by formula, and Regression's Wald p, are never above one (Regression 0.11.2).
  - The interface says "step" in the six places it still said "node" for a placed widget, among them the canvas's two
    hints; the check that finds them now reads strings as JavaScript does, where a backtick inside a regular expression
    had hidden thousands of lines from it.

## 0.226.0

- **A street network's largest part is the one with the most junctions.** The share of the street length in the
  largest connected part, in Street network's Inspector, is now the share of the part with the most junctions, as
  OSMnx keeps it; it was the part with the longest streets, which could be another part (Street network 0.18.1).
- **Query tables with SQL in a worked example.** The sea-level example's sixth workflow asks how much faster the sea
  rises at Manila than at Surigao: one query joins the tide-gauge records with themselves, year by year; another reads
  the records and the AR6 projections together, 10.86 mm a year from the gauges against 5.79 from AR6's land motion.
- **A table whose rows are not kept says which files to choose.** The sea-level example no longer keeps PSMSL's
  records, which PSMSL gives no licence to copy; opened from its project, a workflow that reads them names the eight
  files to download and choose. Several PSMSL files chosen together are now recorded by their own names, with a digest
  of what they hold, not a zip's name and the digest of nothing (Tabular data 0.29.1).
- **Step, not node, for a widget placed in a workflow.** The interface and the manual now say "step" where 32 places
  said "node": **Remove step**, "Choose a step to inspect its settings", "Incompatible step connection" and the like.
  "Node" stays where a network's nodes are meant, and in the code. The glossary defines widget, step, node and run of a
  step, and withdraws "workflow step" for an execution; a check fails if "node" comes back for a placed widget.
- **Moran's I's z and p follow ArcGIS.** The layer's z is now worked out by formula under randomization, and its p from
  both tails of the normal curve, so a z on the curve under the map has the p its band names; before, the p beside the
  curve was the shuffles' one-sided count and could disagree with the band. The shuffles' p is still stated beside it,
  and each area's p is unchanged. Agrees with esda's `z_rand` and `p_rand` (Spatial autocorrelation 0.4.0).
- **Lab checks recorded.** Query tables with SQL is checked against DuckDB (lab check 67): eight queries agree, 32 of 32
  figures, and four where the two engines are known to differ are recorded as findings. Spatial autocorrelation's check
  against PySAL is run again for 0.4.0. The name Query tables with SQL is accepted.
- **Sixteen early release files no longer name another product.** Two-by-two 0.1.0 to 0.7.0, Deduplicate records
  0.1.0 to 0.3.0, Rate ratio 0.2.0 and 0.3.0, and the first releases of Relate, Total within groups and Derive value
  are reworded and their digests re-stamped; nothing about the widgets changed. A release on main is still never edited
  otherwise: these are listed in `widgets/release-amendments.json`, each passing only with its recorded digest, and a
  check fails if any tracked file names the product again.

## 0.225.0

- **Fixed before release, from the release's review.**
  - Story map: buttons and the part editor read clearly in the dark theme; on a small or zoomed screen the map no
    longer covers the narrative; moving a chapter, **Use this view**, **Cancel** and Escape keep your place and focus;
    works cited in a note are listed under **Works cited**; unticking every leg plays none; a story crossing a year
    gives both years; printing leaves out **Write**, **Save** and "Not written yet". A StoryMapJS or TimelineJS file
    read in leaves out places and dates it cannot use, and each saved file lists what it cannot carry.
  - Map: a way of travelling chosen before the order column is kept, and a new order column plays every leg again;
    a polygon map's inset frames the part shown, and **Centre the inset on the study area** finds the right centre
    whichever way the boundary's rings are wound.
  - Relate a column: more columns from a key whose only rows have an empty value no longer stop the run, and the
    receipt no longer says "undefined". **As SQL** for Relate and Append rows matches the step when a name is shared,
    a category looks like a number, or a column is stacked under another name.
  - Query tables with SQL: a query that would write is refused even when it touches no row; a table of keys gains no
    column named ""; in **Build the query**, ordering by a column two joined tables share works, empty cells come last,
    a condition that blocks **Apply** is never hidden, and a ninth table is named.
  - Bands below each level: a step of 0 or less no longer freezes the tab, and fine steps keep their bands apart.
    Clip raster reads a connected table of levels without **Configure…** being applied.
  - The PRISMA 2020 flow counts the decisions on works from any table, draws its source note, and draws whole with no
    route or with four sources, its note wrapped to the diagram's width. Moran's I says when z or p was not computed, and
    its curve no longer stays under the next map shown.
  - Tabular data (PSMSL): a blank days-missing field is empty, not 0, and a file not named by its station is refused
    by name. Apply ruleset fills in units declared on a table's columns. A street network is worked once per run
    across several networks. A check that fails no longer leaves Run busy.
- **Pause the journey.** A story map's moving legs can be paused where they are and played on, from a button above
  the map. Found by the story map's WCAG audit, with two more fixed: Escape in the Save dialog closed the whole story
  map, and in a narrow window the story map ran past the edge of the screen. See
  [the audit](docs/audits/story-map-wcag-audit.md).
- **A story map has parts and chapters.** Each marked step is a **chapter**, and the story map has an introduction,
  a conclusion, **Explore** (every leg on the map, for the reader to look round), about the data and methods, and
  sources and credits, each written in place. Where the story map is all a project writes towards, its notes are listed
  by chapter, with no IMRaD part. The journey is set in the Map's **Configure…**: each leg by its name, with its icon
  and **Reverse** to play it from its end (Map 0.63.0). **Save as StoryMapJS…** and **Save as TimelineJS…** write the
  story for Knight Lab's tools, saying first what each cannot hold.
- **The ground below a sea level, in bands of depth.** Contour lines' area below each level can now be given again
  for every step deeper, set in **Configure…** as **Bands below each level, every**: at 0.5 m, the ground at least
  0.5 m below, at least 1 m below, and so on. Map shades the bands in blues, darker for deeper, and keys them by depth
  below the level; blues can also be chosen for any polygon layer's value (Contour lines 0.4.0, Map 0.62.0).
- **Street networks run faster, and faster again the second time.** Finding a network's connected parts and counting
  its junctions and dead ends now happen in Fieldwork's compiled kernel, and a network is checked and prepared once
  for what it holds, not again on every run. On the DRC street-networks example's Uganda journeys a first run takes
  3.0 s, not 4.1 s, and a second 1.8 s, not 3.7 s.
- **The inset is where you picked it, over the basemap.** A view taken as the inset was cut to the map's extent, which
  moved it off the part you had zoomed to; it is now kept as it was. A focus inset's circle on the map and its enlarged
  circle now show the same ground, and the inset carries the map's basemap, which it never had. **Centre the inset on
  the study area**, in **Configure…**, centres it on the study area's centroid (Map 0.61.0).
- **Run answers at once on a large workflow.** Run copied and checked the whole workflow three times before its first
  step, and opening a saved workflow did it twice; each is now done once, and the page shows **Running…** before the
  first step. A run kept on the device no longer stores the workflow's data again. On the DRC street-networks example
  (a 119 MB street network) Run is answered in 1.2 s, not 3.0 s, and in 4.2 s after a reload, not about 9 s.
- **Query tables with SQL.** A new step under Summaries runs one SQL query you write over the tables connected to it,
  each named by its step, and gives the rows as a table. The query runs in the SQLite Fieldwork already uses; one
  that would change anything is refused before it runs. **Build the query** in **Configure…** writes the query part by
  part: a join, conditions, groups, counts, sums and rates, and an order. A new column of numbers asks for its unit
  (Query tables with SQL 0.1.0).
- **Relate a column and Append rows show their SQL.** After a run, **As SQL** in each Inspector shows the query that
  makes the step's table in SQLite: a `JOIN` for Relate, `UNION ALL` for Append rows, each input named by its step.
  Relate shows it only where SQLite compares every key as the step does (Relate a column from another table 0.20.0,
  Append rows 0.9.0). A median in Total within groups is shown as `MEDIAN`, which the SQLite Fieldwork uses has
  (Total within groups 0.12.1).
- **Hillshade on a map.** A Map of one raster draws its heights as hillshade, under its colours or alone in grey,
  chosen under **Relief** in **Configure…**. The light is from the north-west; the shading is GDAL's. The static
  figure of a raster now shows its key in full (Map 0.60.0).
- **Moran's I against chance, under its map.** A map of a layer Spatial autocorrelation tested shows a bell curve of
  z with the bands at ±1.65, ±1.96 and ±2.58 and the run's z marked, in Results, Notes and drafts. The curve is a
  normal approximation; p is still counted from the shuffles and said beside it (Spatial autocorrelation 0.3.0, Map
  0.59.0).
- **A story map.** **Draft as → Story map** shows the project's story full screen: its sections on the left, a map on
  the right that moves to each section and plays its journey, an icon travelling along each leg. A step becomes a
  section with **In the story map** in its Inspector, where its title, story note, date and legs are written.
  **Configure…** chooses which column orders the legs and which says how each was travelled, and the icon for each.
  Under reduced motion each leg is drawn whole. The DRC street-networks example tells the two journeys that carried
  Ebola into Uganda this way.
- **A line carries its point's attributes.** Measure distance's lines carry the attributes of the point each starts
  from, named as its table names them, `point_pair` and the like (Measure distance 0.12.0).
- **The PRISMA 2020 flow diagram.** Appraisal summaries makes **The PRISMA 2020 flow**, one row per box, from the
  records each source sent to the reports included; works added by their DOI are counted under other methods. Chart
  draws it as the diagram, offered in Draw for a table with route, stage, box and reason (Appraisal summaries 0.4.0,
  Chart 0.32.0, Find literature for each term 0.8.0). Studies are not counted: the last box counts reports.
- **The flow so far in Appraise works.** The dialog shows each stage and how many left it, in PRISMA 2020's words,
  where one sentence stood (Appraise works 0.7.0).
- **Only the cells below a level.** Clip raster keeps the cells below a level typed in Configure…, or the one level
  of a table connected to its new **Levels** input, such as the 2100 sea level in the ground's heights (Clip raster
  1.4.0). A declared key is no longer offered as a column of levels, here or in Contour lines.
- **The area below each level, as polygons.** Contour lines gives, in place of lines, the polygons where a raster is
  below each level: the ground below a sea level, with its area (Contour lines 0.3.0).
- **A tide gauge's record from PSMSL.** Tabular data reads PSMSL's annual and monthly means, one station's file or
  the whole set, as a table; a year with no value is kept as an empty row (Tabular data 0.29.0).
- **Unmatched rows kept with the value left empty.** Relate offers a third decision for rows with no match: keep
  them with the brought cell empty, so a column of numbers stays numeric. A row whose value is empty now counts as
  a match, not as a missing row (Relate 0.19.0).
- **A column's unit carried to the rules.** Apply ruleset fills in the unit a table states for a number column, in
  place of asking for it again (Apply ruleset 0.22.2).
- **Another raster from the Inspector.** Sample a raster and Contour lines have **Add another raster**, so a second
  raster is read beside the first without a drop on the canvas (Sample a raster 0.12.1, Contour lines 0.3.1).
- **Fixes found building the sea-level example's fifth workflow.** Clip raster takes the boundary of the study area
  connected, not the first one (1.4.1). A level worked out by rules is offered as a column of levels (Contour lines
  0.3.1, Clip raster 1.4.1). Relate brings a column the second table declares a number as a number (0.19.0).
- **An imported workflow stays fitted when a step is added at once.** A step added while the canvas was still fitting
  an import stopped the fit part-way, zoomed in, with some steps out of view. The new step now waits for the fit.
- **Every worked example checked out on the nightly WebKit check**, each at its pinned commit. Eight had no checkout
  there, and London was checked out at an old commit.

## 0.224.0

- **Several rasters in one step.** Sample a raster and Contour lines each read more than one raster: drop another on
  the step and it is added beside the first, not in its place. At points, each takes its value from the first raster
  that holds one there; Contour lines traces each at the same levels (Sample a raster 0.12.0, Contour lines 0.2.0).
- **Contour levels from a table.** Contour lines can take its levels from a column of a connected table, such as a
  height an earlier step works out, in place of an interval. With no column chosen, it reads the table's value column,
  or its only column of numbers (Contour lines 0.2.0).
- **Every row in Quick look.** Quick look showed the first 2,000 rows of a table and no more, so a file of 2,670 tasks
  running to December read as one ending in July. Its rows now come in pages of 2,000, with Previous and Next.
- **Empty key cells counted as rows.** Tabular data's data quality line counted each empty cell in a key column as a
  row: a list of 2,670 tasks, its 25 columns all keys, read "21930 rows with no key value". It now counts the rows, with
  the empty cells beside them. Where a primary key is marked, such as a Planner export's Task number, only it and any
  secondary keys must hold a value. Quick look describes a list as a list, without an empty value column.

## 0.223.0

- **Population pyramids side by side.** Chart can draw one population pyramid per value of a further column, such as
  one per census, side by side on the same age bands and scale. A pyramid's scale can be a percent of its own people,
  both sides together, so a small population's pyramid compares with a large one's. The two sides can be two columns of
  a wide file, such as `male` and `female` (Chart 0.31.0).
- **The SQL a step amounts to.** After a run, Select rows by value and Total within groups show in their Inspector, read
  only, the SQL query that makes the same table in SQLite from their input. Where plain SQL would give another answer,
  such as an empty cell, the query is written to match the step and says why (Select rows 0.9.0, Total within groups
  0.12.0).
- **Colours for a value on a map.** A polygon layer shaded by a value, such as ground temperature by municipality, can be
  drawn in yellow to blue, yellow to red or viridis, chosen in the Map's dialog, on the figure, its key and the
  interactive map (Map 0.57.0).
- **A cluster map that reads at a glance.** Spatial autocorrelation's labels each have their own colour: high among
  high red, low among low blue, the two outliers paler, and "not distinguishable from chance" pale grey, so most of a
  map is no longer a strong colour that means no finding. A key of five classes no longer prints its last class over
  the line under it (Spatial autocorrelation 0.2.0, Map 0.57.1).
- **A wide file's columns, before a run.** Relate offers the columns of a wide file that reach it, such as `pop`, before
  the workflow has run, read from the file's settings, and not the names given to its columns once read (`variable`,
  `value`). Brazil's file, whose rows are fetched on a run, is read the same way (Relate a column 0.18.2).
- **Contour lines.** A new step, **Contour lines**, draws lines of equal height from an elevation model, or of equal
  value from any raster, at a stated interval. Every fifth line is thicker and labelled with its height on the figure
  and the interactive map, and the key says the interval (Contour lines 0.1.0, Map 0.58.0).
- **An elevation model read from satellite files.** Raster input can read the files a satellite catalog search found
  into one raster over the study area, at their own cells: Copernicus DEM at 90 m, and NASADEM at 30 m, added as a
  second elevation model (Raster input 0.18.0).

## 0.222.0 — 2026-12-09

- **Areas tested against their neighbours.** A new step, **Spatial autocorrelation**, asks whether neighbouring areas are
  more alike than chance would make them (Moran's I), and labels each area that sits among neighbours like itself
  (local Moran). Neighbours share an outline; an island takes its nearest. A rate is adjusted for each area's size
  first. p-values come from 999 shuffles, with the seed shown. A shuffle that matches the observed value exactly always counts
  as at least as extreme, on either tail, so neither rounding nor a tie can make a p-value too small.
- **Linear regression, and each row's residual.** Regression fits a measured outcome by linear regression, reporting
  differences with intervals on Student's t. It can give back each row with its fitted value and residual, to test what
  the model leaves unexplained, for example with Spatial autocorrelation.
- **MeSH headings beside the free text.** Map a column's terms to a vocabulary can add each chosen entity's MeSH
  heading, as Wikidata records it. Find literature for each term can search those headings beside the terms in PubMed,
  PubMed Central and Europe PMC, and says the other sources get the free text only.
- **Pooling by the binomial-normal model.** Pool estimates across studies can pool by the binomial-normal model,
  fitted by maximum likelihood, which needs no 0.5 at zero. It is checked against metafor and scipy. A study left out
  of a pool, or named twice in one, is listed in the result's Data quality (Pool estimates across studies 0.2.0).
- **The first rows by a number, and each row beside its group.** Select rows can keep the first rows by a number,
  largest or smallest, in the whole table or in each group, ties kept (Select rows 0.8.0). Total within groups can keep
  every row with its group's value beside it (Total within groups 0.11.0). Both were gaps found reproducing the chart
  gallery.
- **Fixes.** A table result's Data quality profiles its columns; it had said every table had no attributes. A
  satellite sample's column, such as `LST_Day_1km`, is offered by the steps after it before the first run (Sample a
  raster 0.11.2). A join after a regression's rows with their residuals opens its Configure… again (Regression 0.11.0).
  Spatial autocorrelation below a join, or any step that makes a polygon layer, offers the layer's columns after a run
  (Spatial autocorrelation 0.1.1).
- **Fixes from Gemini's review of this batch.** Spatial autocorrelation joins two islands near each other each to its
  nearest, leaves out an area with no outline, leaves z blank where every shuffle gives the same value, and reuses its
  room in the kernel run after run (0.1.1). Total within groups keeps a wide file's records whole when it puts each
  group's value beside them, also for a count, a key column, all rows, or two
  records with the same keys (0.11.0). Find literature no longer says an empty concept has a MeSH heading (0.7.0).
  Regression rounds a negative difference by its size in one model per exposure (0.11.0).
- **Fixes from a second review of this batch.** Append rows keeps two wide files' records apart when they share keys
  and differ in columns (0.8.0). Regression gives a logistic model's rows their residuals, the case 1 or control 0 less
  the fitted probability, and stops where the file already has a `fitted` or `residual` column (0.11.0).
  The Brazil dengue example brings each municipality's population beside its cases with Relate a column from
  another table, where it stacked them with Append rows; its rates are unchanged.
- **Wide files read as wide in the table steps.** From the table widgets audit: Total within groups, Relate a column and
  Append rows no longer offer the column Fieldwork makes to hold a wide file's column names, and Total within groups and
  Append rows offer the file's own columns of numbers. Two wide files stacked stay wide. Rate's sentence, and the counts
  above Detect unusual counts' and Join's tables, say records, not values (Total within groups 0.11.0, Relate a column
  0.18.1, Append rows 0.8.0, Rate 0.8.1, Detect unusual counts 0.4.3, Join a table to the study area 0.9.2).
- **Regression's exposures, as a time-series study reads them.** An exposure can be a number per so many units (per
  10 µg/m³), a spline of a date, or groups of equal size with the first as reference; a model can hold 64 columns.
  A new worked example, ozone and deaths in London 2002–2006, uses them (Regression 0.11.0).
- **Hagelloch's chains of transmission.** The Hagelloch example gains a Transmission chains step on each child's
  infector: four chains, the largest of 173, five generations deep.

## 0.221.0 — 2026-12-08

- **Fixes from the review of 0.221.** An Excel time of day or duration is read as a time, not a date in 1899, and a
  formatted empty cell far below a table no longer stops the read, nor one far to its right adds empty columns. A range ending on a day keeps that day's dates and
  times. A long span in Cases by period stops at its record, and by the hour a blank end needs a time. `5 ms` is not read
  as metres. Rate's new column name reaches settings in a list and leaves labels alone.
- **Proportions pooled across studies.** A new step, **Pool estimates across studies**, pools each study's events out
  of its total into one proportion, with random effects on the logit scale. It gives each study's weight, the pooled
  interval, a prediction interval from three studies, I² and Cochran's Q, and pools each group on its own when a column
  is chosen (Pool estimates across studies 0.1.0).
- **A Planner export is read, and Excel dates keep their time of day.** A workbook exported from Microsoft Planner read
  as nothing; its tasks are read now, with the header found on row 9 and the plan's details above it named. A date in
  any workbook is read as `2025-08-20`, or `2025-08-20T15:00` where the cell holds a time, rather than as Excel's
  number for it (Tabular data 0.28.0, Point data 0.22.0).
- **Staff in post each month.** Cases by period counts a record in every period it spans, from its date to an end
  column, a blank end running to a date you state. A staff list then gives the staff in post each month, the
  denominator for a team's work as people leave (Cases by period 0.12.0).
- **One person's rows, where a cell lists several people.** Select rows reads a cell such as `Ana, Ben` as two values
  when told the separator, so ticking one person keeps every task assigned to them, alone or with others (Select rows
  by value 0.7.0).
- **Country names and codes.** Tabular data's new **Countries** tab reads the world's countries as a table: each
  name a source gives a country, with its ISO 3166-1 alpha-3 and alpha-2 codes. Relate a column of country names to it,
  allowing for spelling, to bring each name's codes (Tabular data 0.28.0).
- **A name not found, matched by hand.** Relate, allowing for spelling, lets you match a name no spelling comes
  close to, such as Burma, to a value of the second table, such as Myanmar (Relate 0.17.0).
- **An area with no value is not green.** Under areas shaded by value, the study area is drawn as an outline, so a
  country with no value reads as no data (Map 0.55.3).
- **A number written with its unit.** A column of `4 hours` and `1 hour` has its unit proposed in Describe columns.
  Accepted, the column is totalled and read by rules as hours; a value in another unit, such as `3 hours` in a column of
  days, is named in Data quality and never converted (Tabular data 0.28.0, Total within groups 0.10.0, Apply ruleset
  0.19.2).
- **Several columns from one match.** Relate's **And also bring** brings more of the second table's columns from the
  same matched row, so a country's iso3 and iso2 come in one step (Relate 0.18.0).
- **An imported workflow is fitted at its own sizes.** Where it shares a step's id with the workflow it replaces, the
  canvas waits for its steps to be measured rather than fitting on the old ones.
- **Rate's column is named after the grouping.** Grouped by month, the rate table's column is `month`, not `group`;
  `age band` for bands and `all` with no grouping. Saved workflows read the new name (Rate 0.8.0).
- **Numbers written as text, read from the warning.** Where Apply ruleset could not read "3" as a number, its warning
  offers **Read N values as numbers**, as Data quality does on the step the records come from (Apply ruleset 0.22.1).
- **Include these columns.** In Tabular data, the button that opens a long list of key columns no longer says
  "key", which read as a primary or secondary key (Tabular data 0.28.1).
- **Apply ruleset's audit, fixed.** The eleven findings of the audit of 2026-12-08, each with a test that failed first:
  word rules apply without an otherwise, a computed column is compared as a number, a setting can be a value in a sum,
  a published ruleset shows and keeps its otherwise, and the engine's date, polygon and JSON checks (Apply ruleset 0.22.0).
- **Apply ruleset's records follow what is connected.** A new step has its records port; points, a table or polygons
  connected to it set what the records are, and the rules dialog says so rather than asking (Apply ruleset 0.21.0).
- **Epi weeks, months and weekdays as columns.** A rule writes a part of a date as a new column: its epi week and epi
  year by the MMWR calendar, so 2 January 2021 is in week 53 of 2020, or its month or weekday as a number or a name
  (Apply ruleset 0.20.0).
- **One row for each person a cell lists.** A new step, **One row per value**, copies each row once for each value a
  column lists, such as the people a task is assigned to or the authors of a paper, separated as you say. Each copy has
  a **share** of the row, so a total of shares counts each row once (One row per value 0.1.0, experiment 246).
- **Boundaries from a GeoPackage.** Polygon layer reads a GeoPackage's polygon and multipolygon layers, as it reads a
  GeoJSON file. Where the file holds several, **Which layer** chooses; a layer in a WGS84 UTM zone is converted to
  longitude and latitude (Polygon layer 0.9.0).
- **The thickness of boundaries.** A Map sets the thickness of the study area's outline and the borders between
  polygons, from very thin, so small countries on a world map show their colour, to thick (Map 0.56.0).
- **The review is in the dialog.** Deduplicate records says its result in one line; the run's tables and **Review
  pairs** are in **Configure…**, as every step's decisions are (Deduplicate records 0.8.0).
- **One label per mark.** A point given a label column is named once, not twice a few pixels apart (Map 0.56.1).
- **One row per group.** A total by one column declares that column the key of its rows, so a total related to
  another table is shown one row per group, not spread by how each name matched (Total within groups 0.10.0).
- **Per 1 person.** A rate per 1 of a unit says the unit in the singular (Rate 0.7.1).
- **Axes say what is there.** A count by a column is titled as the table names it, such as *rows*, not *Value*
  (Chart 0.30.1); a date of unstated kind is named by its column, such as *Start, by month* (Cases by period 0.12.0).

## 0.220.0 — 2026-12-08

- **Found in review of 0.220, before release.** A proportion without a reportable rate was drawn at zero on an interval
  chart and pulled its mean line down; it is now left off and counted (Rate 0.7.0). PubMed is asked for no more than
  the 9,999 works it lists, and a DOI from PubMed keeps no trailing full stop (Find literature 0.6.0). An interval chart
  no longer says bars past its line are coloured (Chart 0.30.0). The network's recorded specification names only the
  data sets that held tables (Network 0.2.1).
- **An imported workflow is fitted whole.** A workflow imported while the opening one was still being fitted could be
  framed on its first step alone, at the largest zoom, with the rest under the Inspector. Found by Verify on WebKit.
- **One key for a map in panels.** A map in panels printed a second key under the panels' own, with paler colours and
  naming observations the panels do not draw. The figure has one key now (Map 0.55.2).
- **Arrows and room for names in an arc diagram, and a smaller network picture.** A directed network's arcs now end in an arrow on their target. Names
  read downward under their dots, so two no longer touch. A large network's picture is a quarter of its size: one
  with 26,007 links is 1.4 MB, where it was 5.2 (Network 0.2.1).
- **A line across an estimate with its interval.** Chart draws a line at a value, or at the mean or median of the
  estimates, across points with their whiskers, such as a prevalence above which a treatment is changed (Chart 0.30.0).
- **A 95% interval for a proportion.** Rate with a denominator gives each proportion its interval when asked:
  exact below a denominator of 300, the Wilson score from 300. Chart draws each proportion with its whiskers. Asked
  for by a review that pools the prevalence of HIV drug resistance (Rate 0.7.0).
- **Study design and Polygon layer on the standard Inspector.** Both drew its sections, but a description line opened
  their panels and the older evidence and version blocks closed them (Study design 0.8.2, Polygon layer 0.8.4).
- **Small things found in the Inspector and palette audits.** The palette keeps its search box below 530 px wide. A
  node's panel says Delete or Backspace removes it, in readable text. The palette marks the selected node's widget as
  *Selected widget*, where it said *Selected primitive*.
- **Every example node that ships data names its source.** Snow's dates table and its eight context pumps did not.
- **One word for a step's label.** Every panel's first section is **Label**, its field **Label** and its button
  **Apply label**. Chart, Map and Table called it *Results tab name*, Study area *Study area label*, and the rest
  *Name*.
- **The palette is alphabetical within each group.** It was in the order the widgets were written, so Study area was
  ninth of ten in Sources. The Widgets view follows the same order.
- **PubMed, and an NCBI key.** Find literature for each term searches PubMed as well as PubMed Central: most of PubMed
  has no copy in PubMed Central, so a review searching PubMed Central alone missed every study without a free full
  text. An NCBI key in Credentials is used for both, and **Check** says whether NCBI accepts it. With the key a large
  search is read about three times faster. The Credentials manual says how to make one (Find literature 0.6.0).
- **Dependabot's first eleven updates, folded in.** Vega-Lite 6.5.0 and vega-embed 7.4.0 draw every chart (Chart
  0.29.1); terrio-js 0.11.0 reads every raster, and the 16 MB engine of the version before is deleted from the device
  once the new one is kept; @turf/buffer 7.5.1, React 19.3.1; libm 0.2.16 in the kernel, whose answers are the same to
  the bit on 340,000 inputs; five GitHub Actions to the versions that run on Node 24. A renderer update is checked
  against the current release only: checked against every release, none could ever be made.

## 0.219.0 — 2026-12-07

- **Apply waits for the country outline being read.** Pressed while a study area's outline was read again after a unit
  was removed, it saved the old outline, the removed country's included.
- **Draw names a series drawn as a heat map, dots or a range.** It showed *Epidemic curve* over the charts example's
  Lasagna Plot, and applying the dialog unchanged turned the chart back into a curve.
- **One column left of a wide file is drawn as bars, named by that column.** It was captioned *one panel for each of
  its columns* over a single set of bars.
- **A line across a chart.** Chart draws a dashed line at a value you give, such as an alert threshold, or at the mean
  or median of the bars, with your label. The bars above it can be coloured, and a legend names both colours (Chart 0.29.0).
- **Found in review of 0.219, before release.** Stacked bars and series together past about 1,000 periods stopped; a
  marked date followed the bars' old order when ordered by size; a line below zero over bars that are not was outside the
  plot; a shaded period whose day is not a date stopped panels being drawn, and is now refused when a workflow is read;
  labels of periods down horizontal bars were set a row lower when they did not meet (Chart 0.29.0). An adjacency matrix
  and an arc diagram said their nodes were placed and sized by degree, and now say how they are ordered; a gallery names
  the form drawn (Network 0.2.0).
- **Shaded periods, each with its label, on any chart over dates.** Bars, a curve, series together, stacked bars and
  panels can each shade as many periods as wanted, such as a school holiday or weeks whose reports are still coming
  in. Before, only panels could shade a period, one, with no label (Chart 0.29.0).
- **A moving average or each month's mean over a chart.** Bars or a curve over dates can carry a moving average over
  as many bars as you say, trailing or centred, or the mean of each week, month or year (Chart 0.29.0).
- **A chart draws as many bars as it is given.** It stopped at 100, so six months of daily counts could not be one
  chart (Chart 0.29.0).
- **A weekly curve shows each week's date.** Under each bar the label was cut to *Week beginning …*; the date is now
  there, and *week beginning* is in the axis title (Chart 0.29.0).
- **A network is in the Notes, a draft and a gallery.** Network wrote no note and its canvas could not be printed, so a
  network reached none of them. It now writes its note, and is drawn there from a Vega specification that its receipt
  records. Its new **Configure…** chooses where the note goes, and draws the network as nodes and links, an adjacency
  matrix or an arc diagram, previewed before Apply (Network 0.2.0).
- **Run workflows runs a network built from a line layer.** It skipped such a workflow, saying its street network was
  to be downloaded first, as with the street networks example's Albert Nile; run alone, the workflow ran.

## 0.218.0 — 2026-12-07

- **A step keeps only the settings it reads.** Deduplicate records comparing a table keeps no point distances or
  thresholds; Find health facilities from a list keeps no source, kinds, country or confidence; Point data keeps no
  sequential pin IDs, which is what no choice means. A workflow saved with them opens without them. A step converted
  from the retired healthsites widget is no longer given the country PHL (Deduplicate records 0.7.0, Find health
  facilities 0.6.0, Point data 0.21.0).
- **Edit records…, out of Data quality.** Values are edited by hand in a dialog of their own, opened from the Inspector
  or from Data quality. In Tabular data a record can be added and removed, each a version that can be taken back, and
  **Download as CSV** writes the edited table to a new file; the file the step read is not changed (Tabular data 0.27.0,
  Point data 0.21.0).
- **Draft opens in under half a second.** On South London it took 2 to 3 seconds each time, because the high-resolution
  scan of Snow's Map 2 was written into the page as text in two figures. The scan is still shown at full resolution.
- **A group of layers switches as one on an interactive map.** A group made in **Manage layers** is one entry in the
  map's layer list, so one click shows or hides everything in it, as a group of rasters already did. Line layers take
  their place, name and group from **Manage layers** (Map 0.55.0).
- **Draft as Gallery.** The project's charts and maps alone, two to a row, each numbered, with its note as its caption
  and the workflow it came from named under it. A picture put in a note is in it, and so is each placed map image,
  shown once however many workflows hold it, with its source, its size and how it was placed. A figure's width in the
  gallery is the gallery's own.
- **A project writing towards a gallery shows it on the Notes tab.** When Gallery is the only thing a project writes
  towards, Notes opens on the gallery, with **Gallery** and **Notes** to switch between it and the notes.
- **Each figure in a gallery is named, with its type.** Over each chart, its name and the form it is drawn as, as
  **Draw** names it; over each map, its name and *Map* (Chart 0.28.4).
- **An imported project keeps what it writes towards**, its publication's parts, its plan and which steps its gallery
  takes. They had been dropped, so a fetched gallery project opened as a publication.
- **The Notes tab opens quickly once South London has run.** It held Snow's Map 2 as text, 124 MB of it; now each
  picture is held once, as in Draft, and closing Draft no longer takes pictures from the Notes tab.
- **The charts worked example reproduces Vega-Lite's gallery.** One workflow for each of 27 gallery examples, named after
  it and built from a worked example's own steps; it opens as a gallery.
- **A bar below zero is drawn inside the plot.** It had been drawn below the plot, or over the labels when horizontal.
  **Series together** breaks a line where a value is missing, as its caption said it did, and a stacked chart's tooltip
  names the count as its axis does (Chart 0.28.2).
- **Every value through time, the range of each, a heat map and two numbers are drawn in Notes and every draft** as the
  chart, not the table behind it, and their note counts the marks drawn (Chart 0.28.2).
- **The note for series together and for panels counts lines as lines.** It had counted every point as a bar (Chart
  0.28.2).
- **Gallery under Writing towards.** With it chosen, each step whose figure a gallery takes is marked on the canvas and
  in the Inspector. The marks are kept with the project after each run. In a gallery draft, **Include** picks the
  figures, all of them to start.
- **A heat map names a row with no value** *column* blank, and orders it with the rest (Chart 0.28.2).
- **A draft shows a map as soon as it is drawn.** A draft opened before its maps were ready said *Drawing the map…* until
  its kind was changed.
- **An interactive map opens as Manage layers says.** A layer hidden there was drawn when it was in a group, and a hidden
  line layer was always drawn. A layer's name is listed as written (Map 0.55.1).
- **A heat map says when two blank rows fall in one cell**, whether a value is empty or only spaces (Chart 0.28.3).
- **An edit is one kind**: a value changed, a record added or a record removed, never two at once (Tabular data 0.27.1).
- **A picture in a draft that does not decode is left as it was**, and the rest of the draft is drawn. The pictures a draft
  shows are let go when it closes.
- **The Notes audit is not offered for a gallery**, which has no parts to write. It had said *0 of 0 parts written*.

## 0.217.0 — 2026-12-06

- **Measure distance measures each point to the candidate it names**, if chosen under **Which candidate**: a column of
  the points matched to a column of the candidates, so pins carrying a `pair` go to their own destination rather than
  the nearest. In a straight line and along the streets; a point naming none, or a name no candidate carries, has no
  distance and says why (0.11.0).
- **Works are typed as their sources type them.** Find literature's table gains **venue_type**, **work_type** and
  **typed_by**: OpenAlex's venue type (journal, repository…) and work type (article, preprint, dataset…), Europe PMC's
  publication types, never guessed. A Europe PMC preprint names its server as its venue, and a journal article OpenAlex
  placed in a repository takes its journal from another location (0.5.0). **Works by venue and year** is one table
  with the two types as its first keys, so journals and the rest add up to the works (Table of appraised works 0.3.0).
- **A paper's tables and figures are read with its text.** In Appraise works, each table and figure is a part of its
  own after the section that holds it, its caption and notes paragraphs a passage can be kept from, a table's cells
  drawn as rows. A figure's image is not fetched; a link opens the article at Europe PMC (0.6.0).
- **A map draws several line layers.** As many as are connected, such as the routes along the streets and the straight lines for the
  same pairs, each keyed and listed on its own in **Manage layers** and the run's record, whichever line input it
  arrives on; a map of line layers alone needs no study area on any of them (Map 0.54.0). Measure distance's table is one row for each point, keyed
  by `point_id`, and Table shows its columns as they are (0.11.0).
- **A street network read from an extract keeps the margin** around the study area on every side and at any latitude,
  as a download does. A bridge over a
  river the outline leaves out had been cut, as the Albert Nile's at Pakwach was in Uganda (Street network 0.18.0).
- **A map no longer throws when it closes mid-drawing.** A map's canvas could redraw after the map was removed, as the
  study area dialog did when applied twice quickly; it now draws nothing.
- **A network from a line layer.** Street network builds its network from a connected Line layer, so a distance can
  follow a river or a ferry crossing; lines join where they share a point. Its **Result** shows the network the last
  run built (Street network 0.18.0).
- **Map's basemap choices make no offline promise.** *None* and *Natural Earth 1:110m* no longer say "works
  offline" (Map 0.53.1).
- **A dialog dragged by its words moves, and selects nothing.** In Safari, pressing on a dialog's text to drag it began
  a text selection instead, and the dialog stopped following the pointer. Credentials is moved by any part that is not a
  control again.
- **A detached manual and Credentials side by side in a smaller window.** Where neither side of the manual had room,
  Credentials was put under it at the window's edge; the manual now moves left as far as the two need. Dragged, the
  manual and Credentials each stay wholly in the window where they fit, where they ran past its left and right edges.

## 0.216.0 — 2026-12-05

- **Street network reads a continent's extract** a block at a time where it sits. Only the roads with a node in the
  study area's box, and those nodes, go to the street engine, which builds the same network from them as from the
  whole file. Africa's 7.98 GB extract, over Haut-Uélé, Ituri, Western and Central Equatoria: 254,499 junctions for
  driving in 229 s, and 623,275 for walking in 327 s. A network too large for the street engine at once is built with
  every node kept, in parts where needed, and joined; its source says so. A failure names the file and its size (0.17.0).
- **Street network saves its network to this device**, as a file that a file read brings back with its sources, in
  any workflow, without reading Overture, an extract or OpenStreetMap again (0.17.0).
- **A widget you add lands at the centre of the canvas you are looking at**, or the free place nearest it, rather than
  in the view's top left corner.
- **Study area's country outline covers every country of an area across a border**, each with its own licence, not
  only the country last added (0.17.1).
- **Map draws the country outline as you choose:** dashed, solid or dotted; thin, medium or thick; any colour; shaded or
  not; on the static and the interactive map (0.53.0).
- **Map's preview draws a study area and a street network together**, where it had said it could not be drawn
  (0.53.0).
- **Shape as a network's facts hold the number of groups** its sentence gives for a membership network (0.1.1).
- **A site joins the street network's largest part, as OSMnx does.** Network isochrone (0.10.0), Reachable junctions
  (0.8.0), Snap to street network (0.3.0) and Measure distance along the streets (0.10.0) attach each point to the
  nearest junction on the part with the most junctions, so none starts on a stub it cannot leave. A site that passes a
  nearer junction on a cut-off part is named in the notes, with both distances. Snap to street network moves to the
  standard Inspector.
- **Deduplicate records matches a table's rows setting aside case and punctuation**, if chosen, and no longer pairs
  rows with nothing in their identifying columns (0.6.0).
- **Deduplicate records is saved as `deduplicate_records`**, since it compares rows of one table as well as points; a
  workflow saved with `deduplicate_points` opens with the new name, its settings and decisions kept (0.6.0).
- **Find literature leaves a missing title empty**, where it wrote "(no title)" (0.4.3); Appraise works lists such a
  work as No title given (0.5.1).
- **Appraise works offers one class a work as a list**, the chosen class's description under it, where every class
  and its description was listed; any number of classes keeps a box for each (0.5.1).

## 0.215.0 — 2026-12-04

- **Routes across a border:** from Juba Teaching Hospital to Bunia's general hospital, 520.8 km by road, in the
  street networks worked example.
  - Study area's **Add to the area** takes units from another country or level, each part keeping its own source and
    licence, and **Remove the ticked units** takes them out again. The area a step receives states its countries and
    each unit's, and a figure's {country} names them all (0.17.0).
  - Street network reads one Geofabrik extract per country and joins them at the border: Central Equatoria and Ituri,
    132,728 junctions in 32 s. A study area of several parts is clipped to all of them together (0.16.0).
  - Measure distance takes a street network: the distance is D1 + D2 + D3, the minutes at a speed you set, and each
    route is kept. No UTM zone is chosen, so a route can cross zones (0.9.0).
  - Map draws the routes thick over a faint street network, and keys and counts what a network map draws (0.52.0).
- **The Inspector says what each step carries**, first in its Result after a run: 1,000 points, 20 polygons, 200 rows
  in 6 columns, 3 units in 4 parts, 12,736 junctions. Once the workflow changes, the count goes until the next run.
- **Street network, three more ways in:** Overture Maps transportation, read by range for the study area, and
  Microsoft's road detections from a file on this device (0.16.0). Walking is OSMnx's walk filter whichever way the
  network comes in. The Result gives the network's junctions, dead ends and largest connected part, as OSMnx defines
  them. Street lengths are measured on WGS84.
- **Network isochrone** names a site whose nearest junction is on a part of the network not joined to the rest (0.9.0).
  Map draws isochrones in their panels (0.51.3).
- **Find health facilities** reads only the Overture Places files the catalogue says meet the study area: 2.85 MB in 7
  requests over Bunia, against 44.08 MB in 52 (0.5.2).
- **Networks from tables:** Shape as a network makes one from any table, and Network draws it (0.1.0 each). Checked
  against networkx in lab checks 60 and 61.
- **Appraise works** classifies works from a class table of your own (0.5.0); Appraisal summaries gives a row per class
  (0.2.0). OpenAlex's author and institution IDs are kept.
- **Study areas across 180°:** the extent as RFC 7946 writes it, and the steps that compute from it.
- **A workflow file** naming a project but no key joins that project as a workflow of its own.
- **Fixed:** the independent review's remaining findings (service worker, parsers, workers, encryption); six findings
  of the earth-measure standards audit; two WebKit failures on main.

## 0.214.0 — 2026-12-04

- **Fewer calls, less memory, each measured before and after** in
  [the gains audit](docs/audits/efficiency-and-effectiveness-gains.md):
  - CARTO's three styles on the interactive Map come from CARTO's vector tiles: 32 requests against 84 for one pan
    and two zooms (Map 0.51.2).
  - A project backup carries data that more than one step reads once: the open-access example's workflow three times
    in one project, 151.8 MB before and 50.6 MB after.
  - Sample a raster opens the quality file only when a rule reads it: 96 files of 144 over 48 (0.11.1).
  - A NetCDF window is handed over, not copied twice (Raster input 0.17.1).
  - An extract is read without a second copy, and each block no further than it declares (Street network 0.15.1,
    Polygon layer 0.8.3).
  - One Preview worker at a time (Network isochrone 0.8.1); a replay stops whole (Space-time scan 0.8.1).
  - Relate plans each shift once: 1.1 s against 2.6 s on Brazil's sixteen years (0.16.1).
  - No spread over a practitioner's values, at 200,000 values and past.
- **A world map's countries:** Study area offers Natural Earth's 1:50m countries for a world map, with France's
  overseas departments, Gibraltar and Kosovo, 248 units (0.16.0). They are refused to steps that measure. The
  open-access example moved to it, and every author country joins.
- **Appraise works:** each decision is kept as it is made, and Apply gives the decisions so far to the steps after
  (0.3.0). Kept passages and their notes reach the Notes board and References (0.4.0). A decision keeps its reasons
  ticked, and each decided work has a tag (0.2.1).
- **The Inspector, by the audit of 2026-12-04:**
  - **Run and view this table** is first in Result on 14 widgets.
  - Map and Table hold only their own input lists, with Map's **Manage layers…** in Inputs.
  - Chart and Table choose the write-up section in **Configure…**.
  - No empty Inputs heading.
  - Study area has one **Configure…** (0.15.0), and its map dialog draws on one canvas (0.15.1).
- **Tabular data 0.26.3:** a card names the columns that fit in two lines, then how many more.
- **Manual pages:** numbered steps, tables, code and quotations are drawn as such, and a check fails on markdown left as
  text.
- **The gate:** its checks run at once, 71 s against 139 s, and six browser test files at once.
- **Limits:** drawn lines and facility records pushed to the brink; both caps unchanged, for the practitioner to
  decide.
- **Fixed, from Copilot's reviews of #20:** a kept passage is numbered to its work on the Notes board and in the
  publication; a kept passage and its note are read-only on the Notes board and name Appraise works, where they are
  changed; a mean centre can be added to a Map from its Inspector again; returning the isochrone to settings already
  previewed stops the Preview still running.
- Validation: the gate on Chromium (797 passed, 17 skipped, browser tests 12.3 minutes at 6 workers; one identity
  test failed as the run's first test and passed 3 of 3 alone); WebKit runs in CI.

## 0.213.0 — 2026-12-04

- **Foundations first:** speed, fewer calls, less memory and right results, each measured before and after in
  [the gains audit](docs/audits/efficiency-and-effectiveness-gains.md); limits found by pushing to the brink.

- **Nothing runs when a workflow opens** (the practitioner: *"We should probably not make workflows run automatically
  on project loading."*). The open-access example opens to Ready to run in 8.5 s. A workflow's last run is kept on the
  device and shown again when the same workflow is opened on the same build, online or offline; Run workflows on the
  Notes tab runs what it opens.
- **The kernel's right results** (an independent review's kernel findings, each with a test that failed first): the
  stratified exact odds ratio held in logarithms; the scan's memory its own; exact tests refusing counts past 2^53; a
  declared action's start in 64 bits; every prepare refusing a size past 4 GiB, counted in whole pages; a bandwidth with no finite surface
  refused; the Poisson log-likelihood holding outcomes that are not whole.
- **Repeated work removed:** the nearest junction by grid cell (10,000 sites, 31.8 s to 0.07 s); a network loaded once
  for all its origins (1,000 origins, 67 s to 3.8 s); the edit log replayed by version (200,000 edits, 38 s to 26 ms);
  reopening a large example without copying and fingerprinting the world boundary over and over.
- **Limits found, not chosen:** three caps removed (sites snapped, 250,000 of them in one layer, reachability origins, Data quality's versions); a
  polygon layer holds 6 million vertices, set below the brink found; the map takes 250,000 points; RULE_CEILING kept
  after its trial. Four silent cuts removed: notes past 200, long publication and plan parts, and a pin's long captions are read back whole.
- **Map 0.51.1:** a basemap in a world figure sits under the countries, drawn in bands of a degree of latitude or less.
- **Street network 0.15.0:** getting the network (the download, endpoint check, extract and file) is in Configure…,
  kept on Apply. **Polygon layer 0.8.2** and Street network: extract links open the region's page at
  download.geofabrik.de, whose file addresses redirect over plain http and are blocked by the browser.
- **Study area 0.14.1:** the country outline is drawn on the preview when ticked.
- **Population models beside a census** carries its raster windows, fetched when a run first needs them, and an
  example opened without its files no longer says it opens offline.
- Dialog warning text meets AA contrast.
- Validation: the gate on Chromium (766 passed, browser tests 15.5 minutes at 4 workers); WebKit runs in CI.

## 0.212.1 — 2026-12-03

- **Fixed, from an outside review of 0.212.0** (two defects, each reproduced and given a test that failed first):
  Rate (0.6.2) no longer reports an overall when a group has events and no population: 8 of 10 and 5 of 0 had been
  written up as "130 per 100", a proportion above one. The overall is withheld and the group named. Detect unusual
  counts (0.4.1) keeps a table's own column named `measure` (its own becomes `measure_2`), where it had written over
  it and put North and South under one key.

## 0.212.0 — 2026-12-03

- **Fixed, from an outside review of the 0.203 to 0.210 modules** (pasted by the practitioner, 2026-12-02; each finding
  checked against the code first, each fixed with a test that failed before):
  - A kept literature search is validated when a workflow opens; a saved file's counts had reached Configure's markup
    and the receipt's N3 unescaped (Find literature for terms 0.4.1).
  - Lock forgets the passphrase held for adding a backup key; afterwards adding the key had opened the identity again.
  - A Supabase secret key with spaces around it is refused, and every secret is saved trimmed.
  - A workflow holding a Not retrieved decision opens, and Configure reads a decision with the retired reason
    (Appraise works 0.1.1).
  - IDs a migration makes stay within 80 characters: Compare point sets' parts, named by joining two IDs, had made a
    workflow validation refused.
  - Join table to area finds a wide file's key column on one of its columns (0.9.1).
  - A project imported without some of its data keeps the references to it; clearing a step's data still drops its
    reference; a large search's or appraisal's key is made once rather than on every save.
  - Credentials' Check sends a GitHub, OpenAlex, Esri or CARTO key only to the address Fieldwork uses it at.
  - Not taken: the review's earlier (v0.202) findings it says are still live; their list is not in the repository.
- **Fixed, from an independent review of five areas** (`docs/audits/independent-review-2026-12-02.md`; each with a test
  that failed before):
  - A member's key that came in a shared project's file is no longer sealed for on the next save just because it is
    there: anyone who can write to the repository could put one in, signed by a key in the same entry or given by
    nobody in particular. A key is sealed for when the member's GitHub account publishes their identity's signing key,
    or when the person saving confirms its print under People (pasting a key confirms it). The save names any key left
    out; keys this device sealed for before stay confirmed.
  - A release no longer discards the street network's kept OpenStreetMap downloads and their retrieval dates: the
    service worker clears earlier builds of Fieldwork only.
  - A Stata file whose observation count does not fit in it is refused, saying what it claims; one had come in as
    3,000,000 empty rows.
  - A GeoTIFF whose GeoKey directory claims more keys than it holds is read for the keys it holds; a tiny crafted file
    had frozen the tab.
  - A compressed project or encrypted package stops expanding as soon as it passes the 500 MB that may be read back
    in; it had been expanded whole first, so 1 MB of gzip could take gigabytes of memory before it was refused.
  - An Excel workbook, a KMZ or a downloaded table's archive that says it expands past 500 MB is refused before it is
    expanded; a 196 KB workbook had held 2 GB. A workbook with a cell past column XFD, the last Excel has, is refused as
    damaged: one cell address had made a table 12 million columns wide.
  - Sample satellite files at points stops starting files once one has failed; the other lanes had gone on reading every
    remaining file for a run that had already stopped.
  - An identity file or sealed file asking for more key-derivation rounds than the 600,000 Fieldwork writes is refused
    at once; it had taken minutes to open with no way to cancel. Every change to an identity file seals it again at
    600,000 rounds, so a file with fewer no longer keeps them.
  - A new version of Fieldwork waits until Reload is pressed: it had taken over open pages at once and removed the files
    their running code still asked for. And a page fetched while online is no longer kept in the old version's offline
    copy, where it could start offline asking for files that copy did not hold.
  - A satellite file that does not answer within 120 s is stopped and tried again, then named; a stalled server had left
    the run busy with no end.
  - A failure inside Fieldwork's own computing core now stops with an error instead of spinning the tab for ever. Nothing
    Fieldwork sends it reaches one today.
  - **This computer is shared**, a new box in the Identity and Credentials dialogs, off by default: checked, nothing is
    kept through a reload and what was kept is removed. Unchecked, the dialogs now say plainly that anyone who copies
    the browser's files while unlocked could read the copy kept there; the code had said such a copy was unreadable. A
    kept copy past its 15 minutes is removed when Fieldwork starts and each minute after (the practitioner,
    2026-12-02).
- **Two-by-two's tests fold under the estimates** (0.9.1): a closed **Statistical tests** section, in the results
  panel and the write-up figure, with no p value above an estimate. Where the smallest expected count is under 5 its
  label says Fisher's exact test applies. Wording from STROBE and ICMJE, quoted in experiment 237; the departure from an
  earlier engine of the practitioner's own, which promotes Fisher's p, is recorded there.
- **Read a paper and keep passages from it** (Appraise works 0.2.0, experiment 240): an open-access article Europe PMC
  holds is read by section inside the dialog, on asking; words selected in it are kept as a quote with their section,
  licence, your name and the time, and your own note is written from it.
- **Appraisal summaries** (0.1.1), named by the practitioner: the step after Appraise works that makes one of its
  tables (authors, countries, journal by year, decisions), until now *Table of appraised works*. The step on the canvas
  shows which summary it makes.
- **Appraise works without a run**: Configure… reads the works from the connected search, so a workflow ending at
  Appraise works, which cannot run because it displays nothing, is appraised all the same.
- **The Earth is the WGS84 ellipsoid**, stated once in the kernel: metres in a degree at each latitude, and a raster
  cell's area, wherever Fieldwork converts between degrees and metres. Travel time over ground and raster densities move
  by up to about 0.7%; MODIS files keep MODIS's own sphere. Distances between places, areas, a point's buffer and the
  study area's circle are geodesics on the ellipsoid (Karney's method, GeographicLib's), where a sphere was used:
  distances and areas move by up to about 0.6%. Turf still buffers lines and areas on its sphere.
- **Street network searches in the kernel**: Reachable junctions, the isochrone and the nearest-target search share one
  search with a heap, the same answers; 40,000 junctions in 26 ms where the old search took 17 seconds.
- **One test of where a point stands to an area**, in the kernel: inside, on the boundary or outside, the same answers as
  before, for clipping points, coverage, facility records and the raster cell test; a grid's points on the line now count.
- **One rule for which cells an area holds**, in the kernel: Sample a raster over areas, held or streamed, the study area's
  cells in raster panels, and the walkthrough, all by it. Same totals; the median of a held raster found by the kernel.
- **Travel time over ground computed by the kernel** (0.2.0): the walk runs in the Rust kernel, twice as fast; a
  diagonal step takes the mean width of its two rows, so minutes move by up to 0.09% over 20 degrees of latitude.
- **Detect unusual counts: the same season in earlier years** (0.4.0): Farrington flexible, with its defaults or
  Noufaily's settings, and the CDC's historical limits, checked against R's `surveillance` to 1e-7 with the same
  signals. One `surveillance` behaviour is kept and said: its dispersion after reweighting (experiment 228). Every
  method, EARS, CUSUM and EWMA included, is now computed by the Rust kernel.
- **Two-by-two's figure laid out as tables** (the practitioner, 2026-12-02, a screenshot): inset from the panel's edge,
  each table as wide as its content, and each count of the pairs, strata and estimates in its own cell of its row.
- **WorldPop by age and sex, and at 1 km** (Raster input 0.17.0): Configure… offers, beside everyone of all ages, one sex
  and age group (under 1, 1 to 4, then five-year groups to 90 and over), and each at 100 m or 1 km, the file WorldPop
  lists, cited by its own dataset. A downloaded one is recognised by its name.
- **A matched cancer worked example:** endometrial cancer in Los Angeles, 63 cases each with one control (Breslow and
  Day, 1980, as the R package `Epi` carries it): oestrogen use in the pairs, the matched odds ratio 9.67 with its exact
  interval 3.00 to 49.59, which Breslow and Day print by hand (experiment 239).
- **Fixed, Safari (the practitioner, 2026-12-02, on 0.211.0, a screenshot):** a detached manual over a dialog, such as
  Credentials, was cut off at the dialog's edge. Inside a dialog the manual is now shown in the browser's top layer,
  where nothing clips it, and is set beside the dialog (left, right, below or above, whichever has room) so it does not
  cover the dialog's buttons. Checked in Chromium and in Playwright's WebKit, which never showed the clipping, and
  confirmed fixed in Safari by the practitioner on 2026-12-02.
- **Fixed, from Copilot's last review of PR #16, folded into 0.212:** the Methods note describes each exact test as it
  is computed: Fisher's one-tailed p as the smaller tail and its two-tailed p as every table as probable as the one
  observed or less; the mid-P p as one-tailed, the smaller tail with the observed table counted at half (it had been
  described by the two-tailed ranking, which at 3, 1, 1, 3 gives 0.3714 where 0.1286 is reported); the matched tests
  as binomial over the discordant pairs. Two-by-two 0.9.1; nothing computed changes.
- **Fixed, from Copilot's review of #17:** a zip's stored entries (not compressed) are charged the bytes actually copied,
  so entries claiming one byte each, or several entries pointing at one stored payload, can no longer hold more than
  the 500 MB a file may expand to. A compressed entry is cut off at the size it claims, so it could not.
- **Fixed, the nightly WebKit check on main** (failing since 0.211): it never reached a browser test, because five
  validation fixtures read the MERS, Brazil dengue and Los Angeles examples at their pinned commits and CI did not check
  those out. It now does, and a builder whose example is absent says so and is skipped by name, as the others are.
  Two WebKit tests that failed in some runs and not others now wait for what they read: a chart drawn after Results
  opens, and a dialog opened before the window is narrowed. Three browser tests that held the sphere now take
  GeographicLib's WGS84 values.

## 0.211.0 — 2026-12-01

- **Strata and matched pairs inside Two-by-two** (experiment 237, steps 2 and 3). **Stratify by** gives a table per
  value of a third column, the Mantel-Haenszel odds and risk ratios across them, the Mantel-Haenszel chi-square and
  Breslow-Day's test. In a line list, **Matched sets** counts each set of one case and one control as a pair, and gives
  the matched odds ratio with its exact interval and McNemar's test. **Odds ratio, conditional MLE**, with Fisher and
  mid-P intervals, is reported beside the cross-product one.
- **Fixed, found 2026-11-15:** Two-by-two says a group with nobody in it without naming a risk, and says when the
  exposure column is empty in every row; Total within groups lists age groups, years and other numbered groups in order.
- **Fixed, from Copilot's ninth review of PR #16:** the conditional MLE keeps its precision at large counts, solving for
  the expected count less the observed one as one sum ((1e15, 1, 1, 1): 1.24% low before).
- **Fixed, from Copilot's eighth review of PR #16:** Fisher's and mid-P tests and the conditional MLE keep their
  precision at large counts, the kernel stepping from table to table rather than subtracting log-gamma values
  ((1e15, 1, 1, 1): 4.0e-15, where it gave 5.07e-14); a ring running back along itself is refused rather than measured
  twice.
- **Fixed, from Copilot's seventh review of PR #16:** `fw:stratumAttribute` and `fw:linksDrawn` each have one union
  domain, where two domains made a reasoner type a stratified two-by-two as a regression and a map's links as a
  transmission tree; a check now refuses any runtime property declared with two domains. Two-by-two with several
  exposures no longer enumerates exact tests it does not show.
- **Fixed, from Copilot's sixth review of PR #16:** a stratum with no exposed case shows odds and risk ratios of 0, not
  dashes; a count past the safe-integer range no longer freezes the page in the exact computations, which say why they
  were not run.
- **Fixed, from Copilot's fifth review of PR #16:** a Mantel-Haenszel ratio of zero is reported as zero, its log
  interval said to be undefined; an infinite matched odds ratio keeps its finite lower bound in Results and the receipt;
  Credentials is not dragged from the backdrop; chart_output 0.27.0 restored as released, its ramp and edge left in 0.28.0
  only, and the widget check now refuses any release file changed since main holds it.
- **Fixed, from Copilot's fourth review of PR #16:** the Methods note writes the across-strata Mantel-Haenszel
  chi-square over the strata, not the crude cells; the Yates correction is written stopping at zero; a matched odds ratio
  at 90% or 99% says why it has no interval; a drag of Credentials the browser cancels no longer leaves the dialog
  following the pointer.
- **Fixed, from Copilot's third review of PR #16:** a point written twice in a row no longer hides a ring crossing
  itself, nor do a shell's own vertices hide a hole crossing it; strata are read in one pass; the Methods note writes no
  zero for a bound not computed; with nobody of one outcome the conditional MLE is said to be not estimable.
- **Fixed, from Copilot's second review of PR #16:** a ring crossing itself through one of its own vertices is not
  measured; more than 1,024 strata are said as such; grouped by a word and a number, the words keep their order; a box
  pressed by keyboard in Search a satellite catalog keeps the focus; Two-by-two's dialog preview counts cells only, where
  it took 3.8 s a redraw. And Credentials opened after a reload with its manual still detached sits beside the manual (the
  practitioner, 2026-12-02: "It looks like a layering problem", in Safari).
- **Fixed, from Copilot's review of PR #16:** a stratum where everyone is a case counts in the Mantel-Haenszel risk
  ratio (2 had been reported for 62/51); each stratum's ratios follow the study design; an estimate with an incomplete
  interval says why, and its receipt no longer writes "null"; the conditional MLE and the matched tests say when they
  are past the kernel's reach; a satellite's box follows its files unticked one at a time.
- **Validation Lab check 58 agrees:** strata and matched pairs on Oswego, MERS and Salmonella; the Mantel-Haenszel risk
  ratio's interval three ways, epiR among them. Its first run found Breslow-Day with no value where a stratum held no
  comparison; such strata are now set aside.
- **Validation Lab checks 55 to 57 agree:** Two-by-two's tests and conditional MLE against scipy and statsmodels;
  Transmission chains on the MERS line list against networkx; Rate on Rio de Janeiro's 2024 dengue against pandas.
- **A colour ramp and a dark edge for shaded marks** (Chart 0.28.0; the practitioner, 2026-12-01: *"we should be able
  to change the hue of the points like in Python seaborn or matplotlib to make the points more visible or be able to
  give it a dark border"*). Viridis, magma, plasma, cividis or ColorBrewer's yellow to red by name, and an edge round
  each mark, on where marks are shaded.
- **Tests inside Two-by-two** (experiment 237, step 1; the practitioner, 2026-12-01: the tests sit within the
  two-by-two). Under the estimates: chi-square uncorrected, Mantel-Haenszel and corrected (Yates), each with its p; the
  mid-P exact test; Fisher's exact test, one- and two-tailed. Each is named by method and cited in the note, the smallest
  expected count is stated, and nothing is called significant. Strata and matched pairs are the next steps.
- **A satellite kept or dropped whole** (the practitioner, 2026-12-01: *"This workflow is still slow"*). Search a
  satellite catalog has **Satellites**, a box for each platform found. Rio's sixteen-year workflow read 2,891 MODIS
  files and kept Terra's rows only; it now reads Terra's 1,448, and the two 2024 lag workflows 92 files each, not 180.
- **Credentials beside its detached manual** (the practitioner, 2026-12-01: *"Still could not move Credentials dialog
  around"*, then *"once the manual is detached, the dialog should become movable"*). The detached manual opened over the
  dialog's title and, placed inside the open dialog, caught the drag there. Detaching it now sets the dialog beside it;
  the title stays above it; and while it is detached the dialog moves by any empty part.
- **Fixed, from Copilot's sixth review of PR #15:** Measure area does not measure a published outline where a ring
  crosses itself, or where a hole crosses its part's edge between the points checked, as across a notch in a concave
  part. Papua New Guinea's outline crosses itself: 16 of geoBoundaries' 233 countries are now not measured.

## 0.210.0 — 2026-12-01

- **Every number a sentence says is a fact again.** The check of experiment 208 found four numbers said and not stated
  on the open-access example: works found by more than one source (8,288) and with no DOI (1,689), works naming no
  country (7,412), and the world's 233 units. Each is now a fact in its receipt. The check reads each pinned example
  twice and needed 8.4 GB for this one, measured: it is given 8 GB of heap, where Node's default ran out and stopped the
  gate.
- **Chart draws every row, four ways, and picks one out** (experiment 235, the practitioner, 2026-12-01): every value
  through time, the range of each subject, a heat map, and two numbers against each other. A subject is picked from a
  list under the chart or by clicking a mark. Nothing is added up; rows with no value are counted in the caption. A form chosen is drawn
  even where the step before made its own chart, such as Rate, keeping that chart's caption. **Shade by a number**
  shades the dots of Every value through time and Two numbers against each other by a column of numbers (the
  practitioner, 2026-12-01): Rio's height against ground temperature is shaded by dengue cases per 100,000.
- **Fixed, from a review of PR #15:** in Appraise works a full text not had is **Not retrieved**, its own outcome and
  count, as PRISMA 2020 counts it; it was an exclusion criterion, so a report never read counted as assessed and excluded.
- **Fixed, from Copilot's reviews of PR #15:** Measure area does not measure a published outline where two parts share
  ground (one inside another, crossing, overlapping along shared lines, identical), a hole lies outside its part, or two
  holes of one part overlap; a part exactly filling another's hole is measured. 15 of geoBoundaries' 233 countries are
  not measured. The works' JSON-LD gives authors in order under `bibo:authorList`, each
  also a `dcterms:creator`; a row form is drawn from a selected case series; Chart's preview returns to bars after a row
  form has run; and two numbers against each other build their figure past 100,000 rows.
- **Elevation: Copernicus DEM, read over areas** (experiment 235, the practitioner, 2026-12-01). Find satellite products
  has an elevation topic: Copernicus DEM GLO-90 on Planetary Computer, the surface's height above EGM2008 at 90 m, roofs
  and treetops included, no account. It has no dates, so Search a satellite catalog searches it without them, and Sample
  a raster reads it over areas: over Rio de Janeiro's 92 municipalities, 19 files in 23 s (Node), each mean within
  0.013 m of rasterio's. **Fixed:** a satellite file whose values sit at cell centres was placed half a cell out; none
  read before today was. Its licence, read from its producer, is full, free and open, with a notice Fieldwork carries.
- **Declared terms are counted against what code says** (the ontology audit of 2026-11-29). A new check,
  `validate:ontology-usage`, counts four things as ceilings that can only fall. It counts 148 terms said by no code, 72 referenced by
  nothing, none marked *implemented* and said by no code, and 6 marked *proposed* and said by code. Retired: the
  micro-workflow's 11 properties; the classes of four retired widgets (Check spatial coverage, Select nearby facilities,
  Travel time from distance, Collect polygon layers) with four of their properties; and a remote asset request no code
  ever made. The 7-1-7 ruleset's 10 terms are *implemented*; the other 33 timeliness terms are *proposed*.
  `fw:portType` and `fw:Jurisdiction` are *implemented*.
- **New worked example: open-access field epidemiology, 2020 to 2025**
  ([example-2026-open-access-epi-journals](https://github.com/digital-twin-ph/example-2026-open-access-epi-journals)).
  25,634 works from OpenAlex, Europe PMC and PubMed Central, counted by journal and by year, and by the countries of
  their authors' institutions on the world's countries. It opens from the catalogue in about 9 seconds and runs in about
  17 (Chromium, this computer).
- **A large project can be imported.** Importing a project wrote it whole into local storage, which holds about 5 MB,
  so the open-access example (115.7 MB) was refused. Its search and outlines now go to the payload store, as they do
  when saved, and a study area's units go with its outline: opened, the example used 4.1 MB of local storage, now
  under 1 MB.
- **A journal is one journal when PubMed Central gives no ISSN.** On the open-access search, the Pan African Medical
  Journal counted twice: 2,438 works with no ISSN, 881 with it. A work with no ISSN now takes the ISSN of the one
  journal in the search with its name, and a new column, **issn_from**, says it came by name. Works with no ISSN fell
  from 5,156 to 2,593, the rest preprint servers, repositories and books.
- **A published outline is kept as published** (the practitioner, 2026-12-01). Study area held a boundary taken from
  geoBoundaries to the checks written for an outline a person draws, and refused 23 of the world's 233 countries: the
  United States, Russia, New Zealand, Kiribati and Fiji across the antimeridian, Antarctica past −85°, and seventeen for
  rings and edges, Australia, Japan and Indonesia among them. An outline still as it was taken now has its structure and
  coordinates checked, and nothing else; one changed since is a drawn outline again. **Join a table to the study
  area** counts countries, not their islands: 190 of 233 units (28,236 of 31,309 polygons). **Total within groups** says
  what it counted: 25,634 works, not rows.
- **Appraise works** (new, experiment 232). Read each work a search found and decide in PRISMA 2020's two stages, on
  its title and abstract, then its full text: the criteria it meets or fails, your own words, kept with your name and
  the time. A changed decision keeps the earlier one. Configure… fills the window. A full-text exclusion needs a
  reason; no decision without an identity open. The Result gives the counts a PRISMA flow needs, and how many are not
  yet decided, never counted as excluded. **Table of appraised works** (new), after it, makes its other tables: one row
  per author of a work, one row per country of a work, works by journal and year, and every decision (the
  practitioner, 2026-11-30: *"Appraise works for marts"*, and a step after it chosen over several outputs). Notes about
  a work are not built yet.
- **A large literature search is kept.** A search of every page is tens of megabytes, and was kept in local storage,
  which holds about 5 MB: it could not be saved, and the step was lost on reload. It is kept in the payload store now,
  as a satellite catalogue search is.
- **The world's countries, for a map of countries.** Study area offers *The world's countries*: geoBoundaries' 233
  simplified ADM0 files (74.8 MB; the practitioner chose them over the 401 MB full-detail composite, 2026-11-30), held
  in the boundaries repository as two levels by licence, 144 not share-alike and 89 ODbL or CC BY-SA, apart. **Join a
  table to the study area matches ISO codes**: a column of two- or three-letter country codes, as OpenAlex states an
  institution's country, joins to each country. Found on the way: geoBoundaries' India ADM0 feature covers India and
  carries Puducherry's name and code (IN-PY), and Italy's Nord-Ovest's; seven more carry no code. Each country's code is
  taken from its file. Experiment 234's fifth gap; the map waits on Appraise works' table of one row per country of a
  work.
- **The palette's hover text says what a step does now.** Tabular data said it imports *"a long-format table"*; it
  reads wide or long (the practitioner, 2026-11-30: *"Note that tabular data still says it will import long format
  table"*). Comparison map, retired, sent people to Compare point sets, retired too; it now names Mean center and
  Measure distance. A test now fails when a hover text names a retired step.
- **Find literature reads every page** (literature as data; the first gap of experiment 234's spike: a first page is
  ranked by relevance, so a curve or a ranking drawn from it is of the ranking, not of the literature). OpenAlex by
  cursor with a key, and by page number to 10,000 without one (measured: a cursor without a key answers 401); Europe
  PMC by its cursor; PubMed Central 10,000 IDs, then their summaries 200 at a time. Progress is shown as it comes, and
  **Stop** keeps what came and says so; the receipt states each source's requests and why reading stopped early.
  Measured with a key: three terms, open access, 2020 to 2025, 25,634 works in 282 s, where the spike kept 186; the
  search is 48 MB saved. **Journals by ISSN** (the second gap): each work keeps its source's ISSNs, and the works table
  adds `issn`, the journal's linking ISSN where OpenAlex names it, and `journal`, OpenAlex's name for it, so one journal
  spelled two ways counts once; `venue` keeps each source's spelling. **Every author** (the third gap, in part), as their
  source described them: from OpenAlex with ORCID, institutions with ROR IDs and countries; nothing inferred from
  text. **Save the works as JSON lines** (the practitioner, 2026-11-30: *"Perhaps save this as JSON or JSONL to capture
  the details of the results"*). Measured on the same search: 191,818 authors, 59% with ORCID, 69% with a country; 71%
  of works with at least one country, 195 countries; the saved search grows from 50 MB to 85 MB.
  `find_literature_for_terms` 0.4.0.
- **The receipt names the works by their store** (the practitioner's choice, 2026-11-30: naming every work would put
  some 400,000 statements in one search's receipt). The JSON lines are named as a `dcat:Distribution`, by SHA-256
  (`spdx:checksum`) and count; each line names its work in standard terms through a published JSON-LD context
  (`ontology/literature-works.context.jsonld`): the DOI's IRI, a `dcterms:BibliographicResource`, in a `bibo:Journal` by
  ISSN, its authors `dcterms:creator` by ORCID iD. Read against DCAT 3, SPDX 2.2 and BIBO 1.3 the same day; no media
  type is registered for JSON Lines, so none is stated.
- **A count says what it counts** (the fourth gap: the spike's charts read *rows by venue*, the axis *value*). A table
  can say what one row is; Find literature's says *work*, so Count rows in Total within groups gives **works**, in
  works, and Chart reads *works by year*. Other tables count rows, as before. `group_table` 0.8.0, which also records
  the PR #14 review's changes to it.

## 0.209.0 — 2026-11-30

- **PR #14's Copilot review, five findings, each with a test that failed first:** a wide file's records are rebuilt by
  one function (`wideRecords`) whatever the order of its rows, and two records sharing every key stay two. Deduplicate
  no longer falls back to comparing single cells when rows are sorted by column, which removed records that were not
  repeats, and keeps the input's other findings; Point data and Regression no longer merge records that share their
  keys; Total within groups' shares are taken within each column of a wide file (North's total, 85.7% where it said 42.9%).
- **PR #14's Copilot review, rounds two to seven, twenty-one findings, each with a test that failed first.** On a wide file:
  Select rows, Total within groups, Regression's preview, Chart and every record count read records, not melted rows, a
  record missing a column among them; two records sharing their keys keep their own values and can be totalled; a chart
  keeps a column's declared codes and a date axis; Relate refuses a name the first file already has as a column;
  Deduplicate reads the table that arrives and refuses a column it lacks; Rate offers a numeric key column, and Rate and
  Apply ruleset count two records sharing their keys as two (30 of 200, where the second had overwritten the first). Records are
  rebuilt in time that grows with the rows (40,000 under one key took 4.4 s). PubMed Central's summary is checked, an
  error recorded as a failure. A moved Credentials dialog comes back on screen when the window narrows.
- **Compare point sets retired into its parts** ([the audit](docs/audits/compare-point-sets-retirement.md); the
  practitioner, 2026-11-28: *"Can't compare point sets be addressed by two mean center widgets plus measure distance
  widget?"*). Snow's geoprivacy example measures the centre shift and each centre's nearest pump with three Measure
  distance steps, stacked by Append rows: 4.5, 19.4 and 14.9 m, as before. **Move points in a donut** states how far its
  points moved, least, median and most, in its Result and receipt, `donut_geomask` 0.6.0. A saved workflow holding
  Compare point sets opens as its parts. **Not kept:** the centre shift and nearest pumps as N3 facts; Append rows and
  Measure distance state none yet, a gap the ontology audit of 2026-11-29 records. `compare_point_sets` 1.0.0, retired.
- **Credentials: Edit** (the practitioner, 2026-11-30). Each key has an **Edit** button that loads its reference,
  provider, label, address and repository into the form, which then reads **Update and activate**; the key itself is
  typed again, never shown. A new reference in an edit replaces the entry. **Cancel** leaves it as it was.
- **Opening an identity file saves nothing** (the practitioner, 2026-11-30: *"It should not be automatic, unless I added
  a new identity item"*). A file made before 2026-11-21, with no key for encrypted backups, used to be given one and
  downloaded on every Open. It now opens as it is, says it has no such key, and offers **Add the key and save the new
  file**.
- **CI's WebKit verify: 120 minutes, one test file at a time** (from the `webkit-time-and-workers` branch). A run was
  cancelled at 75 minutes with 690 of 707 tests run; two files at a time brought back the service worker's refusal.
- **Find literature's sources, revised** (the practitioner, 2026-11-30): Semantic Scholar removed for its unreliability
  (4 of 12 keyed requests answered); PubMed Central added; medRxiv's preprints reached through Europe PMC, with a choice
  to leave preprints out; Cochrane systematic reviews only, by ISSN, in every source; SciELO, LILACS and the Cochrane
  Library as searches run by hand, none of them searchable from a page (measured). Semantic Scholar's Check in
  Credentials, and its manual sections, are gone. A work found by hand is added by its DOI, looked up in Crossref and
  shown first, recorded with who added it and where it was found. `find_literature_for_terms` 0.3.0.
- **A wide file is shown wide in every view of its step** (the practitioner, 2026-11-29: *"make sure there are no left
  overs"*): Data quality's Records and Quick look list the file's own columns, not *measure* and *value*; Results' search
  keeps a wide table wide, with "N of M rows"; Tabular data's import status and its node on the canvas count records and
  name the file's subject and columns; Total within groups' and Append rows' Before panes show each table wide, with its
  records counted. `table_input` 0.26.1, `group_table` 0.7.1, `append_rows` 0.7.1. The column pickers are next.
- **The column pickers, group A** (decided 2026-11-29): on a wide file, Map terms to a vocabulary, Transmission
  chains, Two-by-two, Deduplicate, Detect unusual counts, Find health facilities and Chart's transmission tree no longer
  offer the melted table's measure key, nor its value where a column must be text. No result changes. Detect's period
  picker offered it too, found by the test. Patch releases of all seven.
- **Chart draws a wide file a panel per column** (group C, the last): with no panels chosen it drew each county once
  per column on one scale ("Alpha", "Alpha#2"). 70 chart and walkthrough tests ran with no figure broken; six needing
  outside packages were not run. `chart_output` 0.26.0.
- **Deduplicate compares a wide file's records whole** (group C): blocking on a record's key put its own columns
  together as candidate pairs; records are now compared as the file's rows, its columns chosen by name. `deduplicate_points` 0.5.0.
- **Regression on a wide file is fitted on its records** (group C): one row per record, each of the file's columns a
  variable named by its own name, where it was fitted on melted rows. `regression` 0.10.0.
- **Point data from a wide file: one point per record, coordinates from its own columns** (group C): a point was
  made per column, and Latitude or Longitude read among the values could not be chosen. `point_input` 0.20.0.
- **Select rows by a column of a wide file** (group C): ticking values of one of the file's columns, or a range on it,
  keeps or leaves out whole records, counted in records; "counties whose total is at least 150" can now be asked.
  `select_rows` 0.6.0.
- **Relate brings a wide second table's column by its name** (group C): its own columns are offered and the one chosen
  is brought once per row, where only the value, a mix of every column, could be. `relate_table` 0.16.0.
- **Join table to area maps one chosen column of a wide file** (group C): its columns are offered as the column to
  map, the first taken and said to be where none is chosen; each part takes it once, where the first stored row won and
  every part was "more than one row". `join_table_to_area` 0.8.0.
- **Total within groups on a wide file totals each column on its own** (group C, decided by the practitioner
  2026-11-29): grouped by region, a melted table of total, male and female added all three into one number (600 where
  the total is 300); a count counted records times columns. The receipt counts records and groups. No worked example's
  numbers moved among the 59 tests run; six that need outside packages were not run. Grouped by its whole subject,
  a wide table is now refused as having nothing to total, where it summed each row's columns. `group_table` 0.7.1.
- **The column pickers, group B:** Rate reads a wide file as it was declared, its columns as numerator and denominator,
  and stops asking whether the table holds one row per measure; Chart offers a wide file's columns as panels or series
  in the file's words (*each of its columns*), not as a column called measure. `rate` 0.6.1, `chart_output` 0.25.4.
- **Credentials: Check for Esri and CARTO keys, and the dialog moves** (the practitioner, 2026-11-30). Esri refuses a
  wrong key in its own words; CARTO's tiles answer any key or none (measured), so its Check says it cannot confirm the
  key. The dialog is dragged by its title, so it sits beside the detached manual, and reopens where it was left.
- **Tests that passed on text nobody could see** (`docs/audits/test-reliance-audit.md`, asked by the practitioner): six
  of 192 tests reading a whole container passed on the hidden N3 tab or a closed fold. Each now asserts what a person
  sees; all six still pass, so no defect was hidden behind them. Whole-container assertions are counted in the gate,
  139, and may only fall (`validate:test-assertions`). Of 17 past gate failures, 7 were real defects.
- **PR #14's review, five findings, each with a test that failed first:** Results' search filters the grid or frame
  already drawn, so it never re-pivots a table out from under its suppression (a masked count was shown); a row
  matches only on what is visible, so a hidden count or a withheld share never decides whether it appears; a declared
  wide table keeps its shape at any width (13 columns fell back to measure and value); Undo and Redo clear a stopped
  step's reason; and a stopped step is no longer described as one the run went on without.
- **The step that stops a run says why, in its own Inspector**: it said *Not run yet*, and only a passing toast named
  the reason. Found because a browser test that claimed this passed on a release note holding the same words; it now
  reads the step's Result.

## 0.208.0 — 2026-11-29

- **PR #13's review, four findings, each with a test that failed first:** a year read back from a shared workflow is
  drawn in Find literature's works list only when it is a number, never as markup; when Configure… cannot be loaded,
  the Inspector says so and asks for a reload; DHIS2's Check reports success only for a user, not for a sign-in page or
  an empty body, and a check that stops is said and its button freed; Semantic Scholar's Check no longer guesses a
  refused key from an answer given without one.
- **Every key in Credentials with a Check** (the practitioner, 2026-11-29: *"Perhaps all credentials in the
  credentials file should have a check button like supabase"*): GitHub, DHIS2, OpenAlex and Semantic Scholar beside
  Supabase, each one request made as Fieldwork makes it, and the answer in words (`src/credential-checks.ts`).
  A page can read only Semantic Scholar's successful answers: a refused key (403) and too many requests (429) both
  arrive as a failed request. The search now waits such a failure out as it waits out a 429, and names it if every
  try fails; Check waits too, and says when it cannot tell which (PR #13's review). With the practitioner's own key, measured
  the same day: 429, 429, then 200.
- **Find literature loads its dialog when Configure… is first pressed** (the practitioner, 2026-11-29: *"can we make
  the 2 widgets lazy load?"*). The query translators, the search and the dialog are a chunk of their own, about 15 kB
  less at startup, still stored for offline use. `find_literature_for_terms` 0.2.0, which also carries the works list.
- **An ontology audit for gaps and drift** (`docs/audits/ontology-gaps-and-drift-2026-11-29.md`): no live widget's
  mapping is complete, 168 declared terms are said by no code and 88 are referenced by nothing, alignment last
  recorded when the vocabulary was half its size. Its fixes are proposed, not made.
- **Appraise works, designed** (experiment 232): two screening stages as PRISMA counts them, criteria met or failed
  for inclusion and exclusion, works and authored notes as two tables, notes editable in the step and in Notes, DOIs
  checked against their titles, full-screen Configure…, and each part mapped to a standard for its receipt. Not built.
- **Literature as data, a direction** (experiments 232 and 219, the practitioner, 2026-11-29): works read by time,
  place and person with the epidemiology tools already here, author and institution networks, and what that shows of
  open-science inequality in who produces evidence and who can read it. Journal requirements, curated in a repository so a lookup is a fetch: experiment 234, asked.
- **The works a search found can be read in Configure…** (the practitioner, 2026-11-29): each title linked to its DOI,
  its authors, year, journal, which sources found it and whether it is open. And **Data quality shows a list with its
  own columns**, where an empty value column drew a column of "not recorded".
- **Appraisal becomes a widget of its own** (experiment 232, revised 2026-11-29): recorded, not built. It is where a
  work is judged with its DOI open, and where its authored note for the write-up is written.
- **Radio buttons and checkboxes in a dialog's fields keep their own size** (the practitioner, 2026-11-29, on Find
  literature's "What is searched"). A rule meant for text boxes stretched them across the box, which pushed their
  labels outside it. Every dialog shares the fix; the literature browser test measures the radios and their labels.

## 0.207.0 — 2026-11-29

- **From the review of PR #12**, six findings, each reproduced and each with a test that failed first:
  - A saved wide import keeps names somebody chose, such as "indicator" and "population"; only derived names are
    derived again on reopening.
  - A saved literature search cites the connected terms table only when it holds the terms that were searched;
    otherwise the receipt leaves it out and says so.
  - A source answering 200 with something that is not a list of works is a failed search, not "nothing found".
  - A year that is not four digits stays as typed and blocks Search and Apply, where it was dropped and the search
    sent with one bound.
  - Search is ready as soon as the identity dialog closes.
  - A list has no value field, so Results shows its own columns, not an empty "value" or a grid of concepts by terms.
- **A CSV with no number column is read as a list** (Tabular data 0.26.0, 2026-11-29). Tabular data refused a file
  whose columns are all keys, such as a table of search terms, with "Choose at least one column holding a value." Not
  every CSV has numbers. Each row is now one record, and the step says "a list: one row per concept and term". A test
  failed before the fix and passes, with a browser test on Chromium.
- **A wide file keeps its own names** (Tabular data 0.26.0, Append rows 0.7.0; the practitioner, 2026-11-29). The
  import no longer asks for "Name for the column holding the variable names" and "... values": the long frame they
  name is Fieldwork's, and the 2026-11-23 decision keeps it off every surface. One value column keeps its file name,
  so a census's "total" stays "total"; several are held under "value". The preview after the settings shows a wide
  read wide. Where tables meet with differently named values, Append rows' new **Value column** stacks them under one
  name, the units still compared. Saved workflows keep the names they were saved with.
  Two worked examples named the measure column "variable" in a step that no longer exists, Dengue in Rio de Janeiro
  and Ozone in New York City: their manuals name "measure" now, re-pinned, both walkthroughs passing on Chromium.
- **The manual's contents links meet AA contrast**: they were 3.44 to 1, found by the gate's accessibility scan.
- **Keep points inside the area's 0.4.1 release is recorded**: the fix below was in the manual's History without a
  release in the registry.
- **Keep points inside the area runs with a polygon layer alone** (reported 2026-11-28). From 0.4.0 it accepted a polygon
  layer, such as a 10-mile buffer, as the mask and then read a study area for its receipt, so every run without one
  failed. Its receipt and its "no points inside" message now name the layer. A test of that path failed before the fix
  and passes; the widget's other tests pass (14 unit, 1 browser on Chromium).
- **A node is the same size selected as not** (the practitioner, 2026-11-28). From 0.204.0 the selected node showed its
  widget's description and grew by it over the node beneath: Hagelloch's Point data node went from 145 to 236 px on
  Chromium, and on Linux WebKit, whose text runs wider, it covered the study area and took clicks meant for it. The
  widget's description is no longer drawn on the canvas. A test selects a node and checks its size does not change.
- **A widget's description on hover** (the practitioner, 2026-11-28: *"Description can also be on hover"*), on a node and
  on a widget in the library, and on a library widget reached by Tab: Fieldwork's own box at 15 px, since the browser's
  title box draws smaller system text, over the canvas and not in the node's height.
- **A library widget's description is on top, and inside the library** (the practitioner, 2026-11-28: it *"displays
  behind the widget itself"*, and in Safari *"does not appear at all"*). The tiles below a hovered one were drawn over its
  description, and the description, wider than the library, was cut off at its edge. The hovered tile now rises over
  its neighbours and its description is the tile's width. A test reads what is on top across the description; it failed
  before the change on Chromium and WebKit and passes on both.
- **Hagelloch's "Who fell ill?" no longer opens with one node over another on Linux WebKit**: the school-class rows
  moved down 30 px.
- Validation: the node size test failed before the change (Chromium, 145 against 236 px) and passes after; the size,
  overlap, country and shared-input tests pass on Linux WebKit in Docker (21) and the Hagelloch, example and canvas
  tests on Chromium (23). The hover tests failed before the change and pass after. The whole browser suite on
  Chromium: 708 passed, 17 skipped, 1 failed, a test finding library widgets by any text in the tile, which the
  descriptions now match; it finds them by title and passes. The note-image test now waits for start-up after its reload; that failure was read from a
  CI trace and has not been reproduced here.
- **Linux WebKit in Docker sees the sibling repositories** (`npm run test:browser:linux`). The folder this checkout sits
  in is mounted read-only and each repository in it linked beside the copy, as CI places them, so the tests that open
  an example repository run instead of skipping. First run: note-image and outline pass on Linux WebKit; draft-products
  fails there, a click on Draft taking more than 15 seconds while the Notes board rebuilt about every 3 seconds. CI's
  nightly passed it at one worker.
- **The reasoner refusal on WebKit at two workers was the test, not the app.** "…reasoning-worker.js due to access
  control checks." and "Load failed" came from a test leaving its first page while that page's opening run was still
  loading the reasoner, 8 to 106 ms after the next `goto`. A load that fails outright raises neither, and the app
  reports it (new test). The page-error filter, which already passed the same message for `sw.js`, now passes these
  two. Linux WebKit in Docker, two workers on two CPUs: 14 of 56 failed before, 60 of 60 passed after.
- **When the reasoner fails, the notice says so, not that a file was too large** (the practitioner, 2026-11-28). A
  reasoner that did not load was reported as "A file could not be read. It may be too large for this browser tab." It
  now reads "The reasoner did not load. Reload the page and run the workflow again."; one that stops mid-run says "The
  reasoner stopped with an error:" and the browser's own message, which was dropped before. The test failed on the old
  notice on Chromium and WebKit and passes on both.
- **No coordinate reference system, N3 link or zone advice in the Inspector** (the practitioner, 2026-11-28). WGS84 is
  what every step stores, and a step using another names it, so the reference system moved from the Inspector of Study
  area, Point data, Calculate area, Map and Table into Configure, as a section of its own, and into the study area
  editor. The study area's "Inspect N3 facts and rule" link is gone: *"There should be no links to N3 in Inspector
  panels."* So is its "Measuring in metres will use UTM zone …" (from 2026-10-15), which *"can be in the Manual"*: it is
  in the study area's manual page, and each measuring step's Configure still offers the zone. A test of all five failed
  on main and passes on Chromium and WebKit; the zone advice's own test is retired with it.
- **Snow's Map 2 credited to UCLA; Project Gutenberg's scans removed from the example** (pinned at 0d6fc25). The plate's
  credit names UCLA's John Snow website; Gutenberg is named as the scans the georeference was fitted on, at their URLs
  and digests. 125 pinned digests verified; the catalog and Map 2 browser tests pass on Chromium (12, 1 skipped).
- **The literature search's query, translated for OpenAlex and Semantic Scholar** (experiment 232). Concepts, each a term
  and its synonyms, are searched in the full text each source holds (titles and abstracts when narrowed; Semantic
  Scholar searches only those), with years, open access and language as filters; each
  translation says what its source did not apply. Read against both sources' documentation first. Not yet a widget.
  Validation: 9 unit tests; one live call to each source with experiment 232's Ebola, bats and mining query.
- **Find literature for each term**, a new widget under Semantic reasoning (experiment 232). A table of search terms,
  one column naming the concept and one the term, searched in OpenAlex, Europe PMC and Semantic Scholar, with each
  source's query shown before anything is sent and links to search Google Scholar and Global Index Medicus by hand. A
  search needs an open identity and is kept with who searched and when; a run reads what was kept as a table of works
  and never searches. Keys for OpenAlex and Semantic Scholar come from Credentials and travel in headers. Not yet:
  judging each work with a reason, and following references. Validation: 21 unit tests answered from recorded
  responses; a browser test on Chromium and WebKit, the same recordings, the service worker blocked.
- **Compare point sets, audited for retirement** (`docs/audits/compare-point-sets-retirement.md`). Two Mean centers and
  Measure distance reproduce its centre shift and nearest pumps to the tenth of a metre on Snow's geoprivacy example;
  how far each point moved does not come from parts (nearest-point distance reads 12.3 m where the points moved 88.3).
  Retirement recommended, not done. Mean center needed no change.
- **Europe PMC, Global Index Medicus and Google Scholar join the query's translations** (experiment 232). Europe PMC is
  searched by Fieldwork, titles and abstracts or the full text it holds; Global Index Medicus and Google Scholar have no
  API Fieldwork may use, so each is a link the person opens, saying which filters to set there. 13 unit tests; the
  Europe PMC request run live (3 and 369 works).
- **The Credentials manual says how to make an OpenAlex key** and what to type in the form for it, read against
  OpenAlex's help page and its sign-up page (the key settings page needs an account, and was not seen).

## 0.206.0 — 2026-11-28

- **Snow's Map 2 at full resolution** (the practitioner, 2026-11-28: the plate was blurry when zoomed in and nothing
  on it could be read). The South London example's three workflows that draw Map 2 used a 1,002-pixel copy; they now use
  UCLA's 600 dpi scan, 12,828 × 10,097 pixels, about 1.2 m a pixel, credited to the UCLA Department of Epidemiology's
  John Snow website (R. R. Frerichs). Street names read in Configure…'s image pane when zoomed. The scan registers to
  the plate's existing georeference by scale alone, checked at its four control points. A worked example's placed image
  can now come from the example's own repository: fetched when the workflow first runs, checked against its pinned
  digest, and kept on the device. Example pinned at ec1772a.
- **Previews that draw what a step would make.** Convex hull 0.5.0, Mean center 0.6.0, Move points in a donut 0.5.0,
  Aggregate points to H3 cells 0.8.0 and Measure distance 0.8.0 draw in Configure…'s Preview, the way Show me how
  draws them; before, they gave only numbers. Compare point sets 0.4.0 has a Preview where it had none: the two mean
  centres, the line between them and the pumps, with how far the centre and the points moved. Cases by period 0.11.0
  draws the curve, one bar per period with empty periods kept, above its counts.
- **Apply ruleset 0.19.0: a published ruleset's Preview shows what it concludes.** For one that computes its values,
  such as 7-1-7, the Preview shows the records and what the ruleset concludes for each, read from the columns chosen
  for its inputs, as the rule editor's After shows them; it had listed the rules only. A ruleset that goes to the
  reasoner says its conclusions come after a run. The run and the Preview bind inputs to columns through one function.
- **Found while drawing them.** Mean center's Preview showed the saved weight, not the one being chosen, and read the
  points without their values. The donut and H3 Previews read only the first 500 points. The hint under Mean center's
  weight described Snow's data inside a general widget; it now says what the weight does.
- **The preview audit:** every transform that neither draws nor shows rows now has a recorded reason (Space-time scan,
  Sample a raster's satellite files, five display steps, and a ruleset that goes to the reasoner). Raster input, a
  display step, still shows numbers with no reason ([audit](docs/audits/preview-audit.md)).
- **A count and its percentage in one cell, in tables of points and of polygon summaries too**, in Results and in
  Configure…'s preview. Table 0.16.0 had them only in a table of rows.
- **Rounded parts that do not add to their total are said so.** A cross-tab with totals whose cells, each rounded on
  its own, do not add up to the total shown says "Figures may not add up to the totals shown, because each is rounded
  on its own." Nothing is forced to add.
- **A worked example's map image not yet placed is "Not ready to run", not "Run failed".** Run on Snow's Map 2
  placed by hand, before the plate was chosen and placed, said the run had failed (the practitioner, 2026-11-28). It
  now says the plate is not placed yet and offers to show the step.
- **Experiment 233, second spike: the cooperative training mission's data model**, drafted for review and created
  nowhere. The SQL for Postgres as Supabase hosts it (`docs/experiments/233/game-model.sql`) covers missions, roles,
  memberships, turns, append-only moves timestamped and attributed by the server, each role's read rules as row-level
  security, and a facilitator-only turn-ending function that changes nothing when sent twice. A TypeScript copy
  (`src/game-model.ts`, not used by the app) mirrors it, and 27 unit tests check what each role can and cannot read.
  The mission's record uses the PROV-O terms runs already use. The SQL has not been run on any database; ten questions
  for the practitioner are in the experiment.
- **Checked, not reproduced:** a notice covering a newly added widget's port (`docs/todo-history.md`).
- Validation, Chromium only: `tests/transform-previews-draw.browser.mjs`, `tests/measure-distance-preview.browser.mjs`,
  `tests/ruleset-published-preview.browser.mjs`, `tests/snow-map2-by-hand.browser.mjs` (the not-ready case),
  `tests/table-sort.test.mjs` and `tests/table-presentation.test.mjs` (pairs and rounding) each failed on the code
  before. Not run on WebKit.
- **From the review of #9, three.** A point table with a count 12th and its percentage 13th showed the pair as [c] on
  the first page of attributes and the percentage raw on the second; pairs are now folded before the attributes are
  paged, so partners never split. The rounding note checked 0.15 rounded by `toFixed`, to 0.1, while the cell showed
  0.2, and stayed silent under "0.1 | 0.2 | Total 0.2"; the cells and the check now round with one function. And in the
  game's draft, a move's snapshot was the turn's release as the exporter could read it, so a field officer's move was
  said to have used a laboratory-only release; a move now keeps the turn the mission was at, which with its team and
  role fixes what its maker could see, earlier turns included, and every export names the same snapshot. Each case
  failed on the old code: `tests/table-sort.test.mjs`, `tests/table-presentation.test.mjs`, `tests/game-model.test.mjs`.
- **The training mission, recorded:** the practitioner's notes of 2026-11-28 in experiment 233 (a GIS scenario, what a
  turn is, players joining by a token, simple and complex moves, a team chat, three levels in an afternoon, hosting by
  training programs, and the name F.I.S.H. with its logo), and a draft classification of the palette by level and by
  input, process and output, for the practitioner to judge (`docs/audits/widget-levels.md`).

## 0.205.0 — 2026-11-28

- **Table 0.16.0: each column, small counts, and a count with its percentage** (the table standard's open items, from
  [the research note](docs/research/table-presentation-standards-2026-11-27.md)). In **Configure…**, under
  **Presentation**, each column takes its own decimal places; a unit or denominator written once in its heading,
  "Rate (per 100,000)", the column's unit from **Columns…** when none is set; and a note, marked "[note 1]" in the
  heading and written below, the UK Analysis Function's way, because a screen reader passes over a superscript.
  **Small counts not shown** writes a count from 1 up to a declared threshold as [c] (confidentiality) or [u] (too
  few to be reliable), and a note below says which and where; zero is shown, and the data are not changed. A count
  and its percentage can share a cell, "120 (34.5)", in a table of rows; a CSV keeps them apart.
- **The write-up's and the draft's tables to the same standard.** They drew their own cells and read none of a
  Table's Presentation; they now take its title, header cells, decimal places, units, notes, small counts and source,
  and are ruled as Results is (above, under the headings, below). An empty cell's dash was drawn at 45% opacity; it is
  now the muted text colour. A draft's attached CSV hides the same small counts, so what the page withholds is not
  handed on beside it.
- **Results' point table now applies decimal places.** It wrote every number as text before presenting it, so the
  Presentation's decimal places, since Table 0.15.0, never reached it. Found by this release's browser test.
- **Widgets added from the library land clear of one another.** Each was placed 80 px from the last by a count of the
  nodes, while a node is about 340 by 230 px on screen, so three added in a row overlapped (found 2026-11-27). A new
  widget now takes the first free place in the part of the canvas on screen, clear of every node as drawn; where there
  is none, it goes beside the others and the canvas scrolls to it. Adding no longer zooms the whole canvas to fit,
  which on a large workflow left the new widget too small to read. The first version looked down the column and put a
  widget below a full canvas, out of sight; the gate caught it (`tests/write-your-own-rules.browser.mjs`).
- **From the review of #8, six repairs, each with a test that failed before it.** A count hidden after a run, by Apply
  alone, still reached Notes and the draft's attached CSV, which read the presentation from the run's copy of the
  workflow; they now read it as last applied (`tests/table-suppression-reaches-draft.browser.mjs`, which downloads the
  ZIP). Searching Results showed a hidden count raw; a searched row is now presented by its measure. A cross-tab hiding
  a count showed totals that gave it away; it now shows none, and says why. A threshold that cannot be used, typed
  over a saved one, turned hiding off; Apply is now refused and the rule kept, and only an empty box turns it off. The
  note numbers in the headings and below the table counted different columns once a percentage was folded into its
  count; both now count the columns as shown, the folded percentage's note on its count's heading. A widget placed
  beside its source near the edge was scrolled to only when its corner was out of view; now when any of it is, and
  the canvas moves only as far as brings it in, rather than centring it: centring moved the steps beside it out of view
  (`tests/area-measurement.browser.mjs`, caught by the gate).
- **From the follow-up review of #8, two more.** A lone "-" typed over a saved threshold turned hiding off, because a
  number box reports a malformed entry as empty; the box is now text with a numeric keyboard, and only a truly empty
  box is Off. A two-key table keyed the other way round, Measure then District, with a reading of District by Measure,
  was drawn with the districts across, so a count hidden under Cases was shown; the cross-tab now puts the measures
  across wherever the table says which key holds them, and Configure offers the columns Results draws. And a hidden
  count's percentage was still shown beside its mark, "[c] (1.2)", which gives the count away to anyone who knows the
  total; a hidden count now hides its percentage too.
- **From the third review of #8, two more.** The percentage paired with a hidden count was still handed on where the
  two are kept apart: a search of Results listed District 1's share beside its hidden count, and the draft's attached
  CSV held "District 1,[c],4". Both now write the share with the count's mark. And a table keyed Measure, District with
  no reading declared was turned one way in Results, with the districts across, and the other way in the Notes figure,
  which printed a count Results hid; the figure and its CSV now take the shape Results draws. Validation, Chromium only:
  new cases in `tests/write-up-figures.test.mjs`, `tests/table-presentation.test.mjs` and
  `tests/table-suppression-reaches-draft.browser.mjs`, each failing on the old code; 2,094 unit tests pass.
- Validation, Chromium only: `tests/table-presentation.test.mjs`, `tests/write-up-figures.test.mjs` (the write-up's
  table and its CSV failed on the old figure), `tests/table-output-standard.browser.mjs` (the preview and Results
  alike on Snow's geoprivacy example), `tests/layout.test.mjs` and `tests/added-widgets-clear.browser.mjs` (failed
  on the old placement). Not run on WebKit.

## 0.204.7 — 2026-11-27

- **Apply waits for the run, then applies** (the practitioner's choice for an edit applied during a run: *keep the
  dialog open, say to wait*). It said to wait, but kept saying so after the run was done, and nothing was applied
  until Apply was pressed again; an edit left there was lost when the dialog was closed. Found on Table's
  Presentation, set while Snow's geoprivacy example ran its first pass, lost in 2 of 3 tries. Apply now reads
  *Waiting for the run…* and applies the draft, as it then stands, when the run is done, and the dialog closes.
  Cancel while it waits applies nothing. Every configuration dialog shares this. From the review of #7: on resume
  the field being typed in commits first, so text typed while waiting is what is applied, and a setting refused
  while waiting (an isochrone time of 0) keeps the dialog open with its refusal rather than closing on an edit the
  workflow refuses. Validation: `tests/config-apply-during-run.browser.mjs`, Chromium only. The tests hold the run
  with a stand-in catchment worker, so the waiting is certain. The Table case, the typed caption and the refused
  setting each failed before. Not run on WebKit.

## 0.204.6 — 2026-11-27

- **Review of #3 to #6, five repairs, each with a test that failed before it.** The Credentials manual's DHIS2 entry
  checks the address and the server's reach before the CORS allowlist, since Fieldwork says *could not be reached* for
  any failed request (#3). The address check holds site links to `homepage` and repository links to `repository`, so a
  homepage moved to another path or a custom domain finds the old site links (#4). Clip polygons' Preview draws an
  80,000-vertex ring, which threw RangeError, and keeps its count and area if a drawing cannot be made (#5). Network
  isochrone's Preview keeps its answers by what the network is, not its counts, so a network edited to the same 738
  junctions and 1,619 edges is drawn again (#6). A carried layer's largest value is found once, in one pass, rather than
  for every mark, which was quadratic and threw RangeError at 250,000 points (#6). Chromium only.
- **Voronoi catchments 0.8.0 and Summarize points to polygons 0.8.0: their Previews draw** (the practitioner, in Snow's
  Voronoi example after the re-audit: *"Voronoi still with no preview"*, *"Summarize points to polygon for Voronoi
  catchment still with no preview"*). Voronoi draws the cells it would make, the area dashed and the sites; Summarize
  draws the polygons shaded on Map's scale with its key, and faint any point that falls in none. Drawing Summarize found
  a fault its count had hidden: the Preview read each point's name and location but not its other values, so every
  total came to nothing; it now reads the points whole, as the run does. Both use the drawing Clip polygons' Preview
  uses. 17 transforms still neither draw nor show rows, 10 with no reason (TODO). Validation:
  `tests/snow-previews.browser.mjs` on the Snow Voronoi example, Chromium only; the values check failed against the old
  code and passed after. Not run on WebKit.
- **Walking-time bands, one colour each, see-through, everywhere** (the practitioner, on Snow's isochrone: *"the layers
  are almost indistinguishable"*, the longest band *"covers the other smaller isochrone band polygons"*, and: *"the
  John Snow Cholera notebooks Advanced 1 ... isochrone bands have different transparent colors ... hues from
  matplotlib"*). NB04 draws each band with no colour named, `alpha=0.2`, so each takes the next of matplotlib's tab10:
  1 minute blue, 5 orange, 10 green, 15 red. Map's plot, its interactive map, and the Network isochrone and Clip
  polygons Previews now all use that, at one opacity, 0.3, so a band shows on a dark Preview too; before, every band
  was the first blue (the plot) or a lightness ramp (the Previews). Every Preview draws its largest filled shape
  first. The run had kept each computed layer as names and shapes only, so Clip's Preview got the bands without their
  minutes; it now keeps each feature's minutes, value, total, count and category. Network isochrone's Preview draws
  what it would reach, by the run's own function off the page; it had said only minutes times speed. The isochrone
  plot sizes the deaths by its map's setting, as the other maps do.
  The key under the plot had kept one "travel-time region" entry in a hue no band was drawn in, and the deaths in
  a red outside the colour-blind-safe palette; it now has one entry per time in that band's colour and opacity, and
  names the deaths by their layer, in the palette's observation colour unless **Configure…** chooses another
  (`tests/figure-key-agreement.browser.mjs`, which failed on both).
- **Map 0.51.0: the points a polygon layer carries are drawn alike in the preview and the result.** The practitioner, on
  Snow's Voronoi map: the preview sized the deaths and drew them over the catchments, the result drew them small and
  under the shading, *"These inconsistencies make the worked example not credible."* The interactive map sized them by
  a column named DEATHS written into its code; the static figure, at one small size. They are now a layer of the map,
  named for the step they came from, sized, coloured and shaped as **Configure…** sets them, and drawn over the
  polygons in both. Snow's maps choose *size by DEATHS* themselves. A test holds one size rule for both, the points
  after the polygons, and no renderer naming a column of an example's data.
- **Network isochrone 0.8.0: its Preview draws what the sites reach.** The practitioner: *"This one is isochrone, still
  no preview. We are supposed to have addressed this gap already and it remains a gap even after supposed repair."* It
  was `minutes × speed`, the fault fixed for Reachable junctions on 2026-11-25 and not here; the audit's reason, a
  network kept outside the page, does not hold for Snow's, which the workflow holds. It now draws each time as a band,
  computed in the run's own worker: in place it held the page 3.4 s on opening and on every change; now the dialog
  opens in 63 ms and the drawing follows in about 4 s. Chromium only.

## 0.204.5 — 2026-11-27

- **Two repairs said done and not done, done.** Voronoi catchments 0.7.0: **Show me how** no longer follows a house
  to its nearest pump (the practitioner: *"the house has got nothing to do with setting up the catchment areas"*);
  its manual had said so since 0.5.0, and the step had not gone. Clip polygons 0.6.0: the Preview draws the cut, the
  area, each polygon as it arrives and what is kept, as Show me how draws (*"the preview does not show the resulting
  Voronoi polygons, clipped by the study area"*). Each is held by a test.
- **Geometry buffer 0.8.0:** its manual and Show me how say it draws around several points, as it has since
  2026-11-23; both still said one only. Its manual gains the History heading its entries sat without.
- **Every Preview re-audited** (`docs/audits/preview-audit.md`, 2026-11-27): 47 dialogs read for whether each draws or
  shows rows and, where not, whether a reason is recorded. Drawing 7, table 11, numbers 14, sentence 8, none 7. Of 20
  widgets that change data or shapes and do not draw or show rows, 11 have no recorded reason; six display steps
  show no Preview or only numbers, with none either. Five claims in the
  record the code did not bear out are listed; three are repaired here.

## 0.204.4 — 2026-11-27

- **Fieldwork's address is written once**, in `package.json`'s `homepage` and `repository` (the practitioner: *"Why
  don't we make the URLs templated so we can easily change URLs without having to hand edit many files?"*). The
  application reads it through `src/site.ts`, the tests through `tests/site.mjs`, and the ontology's 50 manual links
  are written from it. `npm run validate:addresses`, in the gate, fails on a live file naming Fieldwork at another
  address and on code that types the address rather than reading it; with `--siblings` it lists the other
  repositories' links. Moving again means two fields, a build, and the few literal copies the check names.

## 0.204.3 — 2026-11-27

- **The Credentials manual names the new address where it matters.** DHIS2's CORS allowlist needs
  `https://fieldwork-app.github.io`; and when CARTO or Esri maps, or a DHIS2 server, stop working after the move, the
  manual says to add the new address beside the old one (`digital-twin-ph.github.io`). The local DHIS2 test server
  allows only Fieldwork's local test addresses and is not affected.

## 0.204.2 — 2026-11-27

- **The worked examples re-pinned** to their commits naming Fieldwork's new address: ten examples' READMEs and the
  population models' provenance link. Nothing else in them changed; 124 pinned files verified. The old
  `digital-twin-ph/fieldwork` is archived, its README saying where Fieldwork moved.

## 0.204.1 — 2026-11-27

- **Fieldwork moved to `fieldwork-app/fieldwork`**, with the site at `fieldwork-app.github.io/fieldwork`. The repository
  was started from main's history alone, which names no co-author: the old repository kept a pull request whose
  commits did, and only GitHub could remove them. The address the application shares, its links to the manual, the
  changelog and issue reports, the ruleset schema's identifier and each widget's manual link in the ontology all name
  the new one; the CARTO and Esri key instructions name the new host. The old repository is archived with a notice.
  Saved work stays at the old address until backed up there and imported here.



- **One blank port, bound by what arrives** (settled 2026-10-15 for the Map, by experiment 116 for every widget; the
  practitioner, 2026-11-27: *"Nodes should automatically detect the shape of the incoming input on an unconnected input
  port and once connected should display in words what came in."*). Every widget with inputs draws what is connected
  and one blank port, **+ Add an input**, while it can take more. Drop a result on it and it goes to the input its kind
  fits; where two inputs of one kind do different jobs, the canvas asks which (Measure distance: **From** or **To**).
  A step whose inputs are all connected draws no blank port. Saved workflows open unchanged: the inputs underneath
  are the same.
- **Kinds as symbols.** A connected input shows its kind's symbol and the name of the step it came from, cut short with
  "…" where it does not fit and named in full on hover; "Points from Health facilities" was too long for a node. Nine
  symbols, chosen by the practitioner from a sheet of mock nodes and kept in the buttons-and-ports audit. Source widgets
  take the symbol of what they send as their icon: Point data and Raster input both drew ▦.
- **One output connector per node**, on its right edge with no row of its own; hovering it shows the kind's symbol and
  name (the practitioner: *"I am also able to hover each one and see what shape is coming out. I do that a lot."*).
- **Shorter nodes, and no example opens with one node over another.** A widget's own description, the same on every
  node of its kind, shows on the selected node only; a subtitle about the node itself stays. Overlapping node pairs in
  the eleven built-in examples: 13 at 0.203.0, 27 with the port rows, 0 now, with seven nodes moved in the Snow and
  geoprivacy examples. A test holds every built-in example at none.
- **Table 0.15.0 previews itself in Configure…** (the practitioner: *"Table output config dialog should have a preview of
  the table"*): ten rows, twenty, or all to review, as Results will show them, with the coordinates as the dialog sets
  them; a polygon table shows its areas from the last run, wide.
- **Tables presented to a standard** (the practitioner: *"We want tables to really look pretty but also vision impaired
  friendly"*). Every table follows the rules the standards agree on: numbers right-aligned in equal-width digits under
  right-aligned headings, one rule above, one under the headings and one below, none vertical, coordinates to one
  precision a column. Configure… gains a **Presentation** section: title, decimal places, thousands separators (never
  on a year), how an absent value is written (a dash read as "no value" by default), shaded rows, notes and source.
  The standards were read from open guidance (APA, ICMJE, STROBE, MMWR, CDC, the UK Analysis Function, ONS, W3C) and
  are in a research note.
- **PR 10's review, answered.** "As recorded" keeps a value as it is: text as written (00123 stays 00123), a number to
  its full precision (7e-8 is not 0), separators only in a number's whole part. The blank port never replaces a
  connection: where the only input that fits is taken, the drop is refused. The preview draws data tables with Results'
  own renderer, so ticking Show totals shows the totals before Apply, and offers "All" by the rows that renderer draws.
  Every Supabase check result is let go when the credentials change, waiting or finished, so a different key under the
  same name is never shown as accepted.
- **Worked examples audited as teaching material.** Five of twelve catalogue examples have a manual walkthrough, none
  of the eleven built-in ones; the READMEs share no outline. The standard is the practitioner's to set; TODO carries it.
- **Table 0.15.0: the coverage port is gone.** Nothing makes a coverage check since Check spatial coverage retired on
  2026-10-21, and a workflow saved with one already opens with Keep points inside the area feeding the points port.
- **Buttons by role.** Primary only where a button commits (Apply, Save, Run, Configure…); Close, Next, Done and Step
  are Secondary; Remove is Danger everywhere; Manual and other ways somewhere are links. At the audit 20 labels were
  drawn in more than one style and 6 Primary labels did not commit; `npm run measure:buttons` now counts 0 and 0, and a
  unit test holds both there. The walkthroughs' **Start again** reads **Back to step 1**, and the note card's
  **open** reads **Open the note**.
- **A Supabase key, made from the manual and checked on the spot** (experiment 233's first spike). The Credentials page
  says how to make a Supabase project and copy its publishable key; **Check** beside the key asks the project once and
  says what came back. A secret key is refused as it is added and never sent. Not yet tried against a real project.
- **Experiment 233 gains its precedents**: staged case studies, real-time outbreak simulations, matrix games and
  simulation exercises, the patterns cooperative games use, and the evidence against. Nothing found combines turns, a
  hidden model and analysis in real tools, and the evidence of learning across the field is weak.
- **One word for each: a widget is the kind, a node one placed on the canvas** (the practitioner: *"we call them
  widgets as classes and nodes as instances"*). The library lists widgets, so it is the **Widget library**, searched by
  **Find a widget…**; the canvas still says node.
- **Credentials carries a padlock**, closed while locked, as Import and Back up carry their arrows.
- **WebKit's offline reload answered.** The reasoning worker loads from the offline cache in WebKit (5 of 5 local
  runs); the failures were map tiles cut off by going offline, which the test now sets aside only while offline.

## 0.203.0 — 2026-11-27

- **Commentary off the screen, second pass.** An empty canvas now says the other widgets appear once a source is on it.
  Four widgets alone had read as a palette that failed to load (found 2026-10-26, and again in Claude Design's canvas
  findings). Every table's filter said "Name, evidence, or service…" whatever the table held; it now reads "Search the
  rows…". The map legend's default said "Cooling center", from the retired heat example; it now says "Location". The
  new-project dialog's notice pointed to experiment 122, and the Ontology link's tooltip named SHACL shapes and
  OntoInk; both now say only what a reader needs.
- **The sweep measured.** `npm run measure:prose` scans the source for the strings each surface shows, and counts the
  words in sentences using design or project vocabulary. It reports and never fails the gate. A string the code
  assembles from pieces is set aside as a code fragment, never counted as words, so the Notes tab's note kinds, built
  that way, are not counted (pull request 9's review). Before the sweep (0.201.0): 3 strings, 42 words. After the first
  pass (0.202.0): 2 strings, 21 words. Now: 1 string, 10 words, the Ontology link's own name.
- **The code review's re-read at 0.199.0**, written 2026-11-25 and left unsaved in a worktree, is in its audit, before
  the acted-on section that corrects four of its readings.

## 0.202.0 — 2026-11-26

- **A high-contrast theme.** The practitioner: *"We should also have a high contrast theme … I actually switch themes
  depending on the job to be done."* **High contrast** joins Match device, Light and Dark in the theme menu: black on
  white, no tinted surface behind text, strong outlines and a thick focus ring. Match device takes it when a light
  device asks for more contrast; a dark device keeps Dark. Measured: words under WCAG AAA's 7:1 on the Workflow tab, the
  Notes tab and the note dialog were 138, 412 and 342 in Light, and none in High contrast. axe's 7:1 rule passes on
  every view, the main dialogs, and the Snow isochrone example's Inspectors and the dialogs they open. Maps and charts
  draw as in Light.
- **Show me how ends on the scale Map shades with** (Summarize points to polygons 0.6.0, Aggregate points to H3 cells
  0.6.0). The practitioner: *"At the end shouldn't the goal be in summarization to render a shading corresponding to
  the resulting scale?"* The last step shaded each result by opacity alone, with no key: North's 8 deaths and South's 6
  were 95% and 76% of one green. Each shape now takes its colour from Map's own classes, keyed below the drawing by
  range.
- **A label stays inside the drawing.** "House 6: outside" was cut to "House 6: o". A label that would run past the
  right edge is drawn to the left of its point; in Summarize the houses a step sets aside lose their labels, and House
  6 sits above North so its label is not read as inside South. The test checks every label at every step of every
  spatial walkthrough.
- **Voronoi catchments' cells are one fill** (0.6.0). They were shaded light to dark, keyed "darker for a larger
  total", but a catchment carries no total.
- **The Claude Design findings are in TODO**: the palette's eight, the Inspector's six, the canvas's six, and the
  outputs on screen audit's eleven (`docs/audits/outputs-on-screen-audit.md`). Written on 2026-11-26 on a branch based on
  0.168.0 and never merged, they are copied as written, with a line saying which still hold in 0.202.0.
- **The last inline Inspectors out of `app.ts`** (Chart 0.25.3, Measure distance 0.7.1, Point data 0.19.1), each into
  its own module, with nothing a practitioner sees changed. Chart's handlers for controls drawn only in Configure…
  were removed from `app.ts`; Configure… wires its own draft.
- **Commentary off the screen, first pass.** The practitioner: *"Commentary text about design belongs in design
  documents not the UI."* Removed: the project bar's tagline, shown before a workflow opened; the N3 & evidence tab's
  "Generated facts → explicit rules → local inference"; the Notes tab's paragraph on where each kind of note comes from;
  "GeoJSON → N3" on a drawn Study area's card. Stale, rewritten: the empty Results panel named the retired visual
  output nodes and a Bar chart choice; Play back the build's tooltip named the reveal rule. The Inspector's subtitle
  showed the step's internal id (Claude Design's Inspector finding 1) and now shows its group only.
- **Map shades what Summarize and H3 counted** (Summarize points to polygons 0.7.0, Aggregate points to H3 cells 0.7.0,
  Map 0.50.0). From pull request 6's review: Show me how ended on a scale it called Map's, while Map drew Summarize's
  polygons one colour per unit and every H3 cell one blue. Each polygon now carries its total or count, and Map shades
  and keys by it; the walkthrough takes its scale from the same functions, and a test compares the two.
- **Show me how's labels measured, not estimated.** An estimate moved a long label, such as one naming "Confirmed case
  count", off the drawing when it fitted on the right. Each is now measured once drawn: right of its point, else left,
  else as near as the drawing allows.
- **Match device's high contrast** now takes the palette's colours as High contrast does: Street network's icon stayed
  blue on a tint at 3.64:1.
- **"Research workspace" out of the header**, on the practitioner's word. The PROTOTYPE tag stays.

## 0.201.0 — 2026-11-26

- **The syndromic example on NSSP's definitions** ([228](docs/experiments/228-detect-unusual-counts.md)). Four
  definitions of the US National Syndromic Surveillance Program, ILI CCDD v1, CDC Broad Acute Respiratory DD v1,
  Norovirus v1 and CDC Measles CCDD v1, copied from the queries NSSP publishes into Apply ruleset's rules, and applied to
  the example's made-up visits, which now carry a discharge diagnosis in ICD-10, ICD-11 and SNOMED CT. ICD-11 is
  Fieldwork's translation of NSSP's ICD-10-CM codes, checked against WHO's 2026-01 release. The example is pinned at
  3e99e67, with two new workflows: which definitions each visit matches, and whether Norovirus v1 finds the outbreak
  (CUSUM, 9 days from 13 April).
- **Apply ruleset 0.18.0 reads a code in a list.** "Has an item starting with any of", and its opposite, read each item
  of a text separated by semicolons, slashes, ampersands or spaces, as a list of diagnosis codes is written: "J10"
  starts "J10.1;R50.9". A word in double quotes keeps its spaces, so `" flu "` is not found in "influenza".
- **Opening a published ruleset of words in the rule editor** showed its text columns as numbers: any comparison but
  "is" was taken for a number. Contains and starts-with now mean text, and a test fails without the fix.
- **Apply ruleset's code is out of `app.ts`**, in `src/ruleset-ui.ts`, as the other moved widgets' are: 8,834 lines to
  8,406.
- **Lab check 54** runs NSSP's own queries directly, as ESSENCE would, and finds the same visits as Fieldwork for every
  definition, with ICD-10 and with ICD-11. Pinned at validation-lab 64fcee7.
- **From the pull request's review.** A starting word holding a space, `;`, `/` or `&` is now refused with its own
  message: it could start no item, so it matched nothing, and its opposite everything. The manual's `" flu "` example is
  "stomach flu today": the end of the text is not a space. The hosted verify now checks out the syndromic example at its
  pin, so fixtures nssp-syndromes-001 and detect-unusual-counts-001 are built there and not skipped.

## 0.200.0 — 2026-11-26

- **The remaining items of the code review** ([audit](docs/audits/code-review-2026-11-23.md)), and three findings made
  while doing them. No widget computes anything differently; no widget release changes.
- **Steps run from a table, not a switch.** `executeWorkflow` held one `switch` of 1,400 lines, a case for each step
  type. Each case is now a function in a module for its family (`src/run-inputs.ts`, `run-spatial.ts`,
  `run-raster.ts`, `run-tables.ts`, `run-ruleset.ts`, `run-epidemiology.ts`, `run-outputs.ts`), given a
  `StepContext` that names what a step can reach, and `src/step-runners.ts` maps each type to its function. The text
  of each step was moved by a script reading the parse tree, unchanged except that leaving the switch is now
  returning the value. `core.ts` is 1,826 lines, from 3,280. `tests/step-runners.test.mjs` fails if a step that
  can be added has no function, or a retired one keeps its own.
- **Retired steps had kept their code.** Places, centres, the heat alert, the generic output and the three sea-level
  steps kept their arms in the executor; places, centres, the heat alert, the distance policy and the sea-level steps
  kept their Inspectors, subtitles and palette defaults in `app.ts`. `validateWorkflow` refuses or migrates every
  retired node before a run, so none of it could run. It is removed.
- **The kernel's own tests run in the gate.** Its 60 Rust tests ran nowhere: not in `check`, `check:fast` or CI. Run
  in parallel, two failed every time, because each module keeps its arrays in statics and two tests wrote over each
  other's; on one thread all pass. `npm run test:kernel` runs them on one thread, in `check` and `check:fast`, and
  finds cargo in `~/.cargo/bin` where the shell's PATH lacks it. Six new tests cover the space-time scan in Rust: the
  random stream against the script's, the observed score against a search of every window, the shuffle and the early
  stop. Loosening the window bound by one turns the window test red.
- **One HTML escape**, `src/html-escape.ts`, for every module: eight more copies of the five-character rule, three
  that escaped only `&`, `<` and `>`, and seven that left out the apostrophe. None was a defect where it stood,
  because no template puts a value in a single-quoted attribute. `tests/escape-html.test.mjs` fails if a module
  defines its own. The JSON editor's coloured layer now carries `&quot;` where it carried `"`; drawn, it is the
  same glyph.
- **The wide reader looks a column up by its name, not its escaped name.** It searched for `district &amp; ward`
  where the browser holds `district & ward`, found nothing, and preselected a key as a value. It was never seen,
  because the pass after it compares the decoded names and clears the box. A browser test written for it passed on
  the old code as well, so it is not kept.
- **A database on this device opens within five seconds or says why** (`src/local-database.ts`). Only the payload
  store bounded the wait for an open that neither succeeds nor fails, which some engines do in private mode; saving
  a PDF, a remembered file, a satellite reading and unlocked credentials could each wait for ever. Each store keeps
  its own way of failing.
- **The Validation Lab, audited and brought up to this release** ([audit](docs/audits/validation-lab-audit.md)).
  Every fixture the exporter can make was made again from this build, and 46 of the lab's 51 results rest on one:
  all agree, except clip raster and deduplicate, which partly agree as recorded. Three more were rerun on older
  fixtures that nothing can make again (18, 25 and 27's rate ratio, each a retired widget or rule), and two were not
  rerun (23, retired rulesets; 50, rasters not in the exporter's layout). `widgets/parity.json` is pinned to the lab
  commit that holds those results, and every entry rerun on a new fixture covers its widget's current release.
- **Three lab checks had fallen behind rules this project declares**, and disagreed until they were brought up to
  them. Reachable junctions has charged the walk onto the network since 0.4.0: the reachability fixture now declares
  it, and check 07 measures the walk itself. Join a table to the study area has counted units, not parts, since
  0.3.1: the fixture declares it, and check 31 counts Streatham's two polygons as one unit. And a QR control code the
  classic decoder could not read was counted against Fieldwork; check 47 now reads with both OpenCV detectors.
- **The exporter wrote two fixtures the lab could not use.** Clip raster's typed array became an object keyed by
  index, every cell marked inside: the exporter now reads NaN as outside and writes lists, and the canonical digest
  refuses a typed array or an integer-like key, which JavaScript orders as Python does not. The ruleset exporter
  imported Old Naledi's removed module; the three rulesets it exported are retired, and it is removed. Check 30's
  fixture, made at 0.12.0 by a chain that is gone, is made again from the South London people workflow
  (`two-by-two-snow-002`).
- **`validate:parity` runs in the gate**, against the lab checked out beside this repository, and lists every entry
  checked at an older release than the widget's current one. It reports that age and never fails on it.
- **The ledger of lab checks corrected** (`widgets/check-coverage.json`). Study area is covered, by check 41's
  boundary repair. Tabular data owes a check: it converts wide files, applies hand edits and profiles columns. Apply
  ruleset rests on check 49, since checks 23 and 25 cover rulesets that are retired. 32 of 44 computing widgets are
  checked, 12 await one, 1 is blocked.
- **Dive Deeper offers lessons only, and the UTM zone has a manual page.** Dive Deeper is pedagogy, in its own
  repository, deferred until the widgets are mature enough to teach from. So the twenty teaching sections still at
  the end of lab notebooks were taken out of the lab, the `diveDeeper` links in `widgets/parity.json` with them, and
  `validate:dive-deeper` now fails if a lab notebook or a parity entry teaches. The eight widgets that take a UTM zone
  had linked to one of those sections, for the rule that a CRS choice comes with a reachable explanation of it. They
  now open **The UTM zone** (`docs/surfaces/utm-zone.md`) from their learn block: what a zone is, the 0.6% two
  reasonable zones can differ by, and why every step in a workflow uses one.

## 0.199.0 — 2026-11-25

- **Three more from the review of 0.198.0**, all three mine, and the third would have broken the nightly run.
- **Cases by period previews the input type being chosen** (0.10.0), not the one connected. Switching it from points
  to a table left the Preview counting the points still wired up — *"2 cases in 2 days"* of records that Apply would
  then discard along with the connection. The draft is what the reader is looking at, so the draft decides; where the
  type it asks for has nothing on it, the Preview names what to connect.
- **Regression previews each model's own sample** (0.9.0). With several exposure columns the run fits one model each,
  every model leaving out only the rows its own variables are missing on; the Preview reported the first exposure's
  as though it were all of them — 4 of 4 usable where the second exposure had 2. `exposureColumnsOf` and
  `modelParams` moved beside the row rule in `regression-sample.ts`, so the Preview enumerates the models the run
  will fit rather than guessing at them.
- **And it reads a cell as the fit reads it** (0.9.0). The exclusion rule trims, the case summary did not, so a
  whitespace-padded `yes` was admitted as a case and then counted as a non-case: two normalizations inside one
  Preview, disagreeing about the same cell.
- **Two dialog test files are isolated from WebKit's service-worker startup** (`test.use({serviceWorkers:'block'})`).
  On WebKit the reasoning worker is refused *"due to access control checks"* before a test's own assertions run, so
  all four focused tests failed there while passing on Chromium — and the local gate is Chromium only, so this would
  have reached the nightly WebKit run. Checked both ways: without the block the file fails on WebKit with that
  message, with it the four pass.

## 0.198.0 — 2026-11-25

- **Five defects, all found in review of the two releases below**, four of them introduced by those releases. The
  review is on the pull request, comment by comment, against the lines it is about.
- **A display choice was changing what was computed** (Tabular data 0.25.0). *Always show this table wide* wrote
  `DataTable.wide` — the field the melt writes to say a file ARRIVED wide, and the field `isWide` gates, which lets
  Apply ruleset evaluate rules over rebuilt subjects rather than over rows. Keeping the preference therefore turned
  six rule inputs into three and replaced the measure and value fields with measure-named ones. The preference is
  `DataTable.shownWide` now; views read either, and nothing that computes reads the second.
  ([audit](docs/audits/wide-format-audit.md))
- **A key that distinguishes two records is drawn, not only grouped by** (Tabular data 0.25.0). Yesterday's fix for
  merged duplicates put a key that varies within a subject into the row's identity and left it out of the columns
  shown: two years of counts for one district drew two rows, neither saying its year — right in number, unreadable,
  and indistinguishable from the duplicate the fix existed to expose.
- **The offer to keep a wide reading survives filtering** (Tabular data 0.25.0). Its click handler was attached once
  after the first render, while filtering rebuilds the dialog on every keystroke, so the button stayed on the screen
  and did nothing. Filtering a long table before deciding how to read it is the path a reader actually takes.
- **Regression's preview counts the rows the fit will use** (0.8.0), not the rows with something in every column.
  The fit also drops an outcome that is neither case nor control, a categorical written `NA`, a numeric that is not
  a number, and a missing stratum or offset — so the preview promised a larger sample than the run would use. The
  rule now lives in `src/regression-sample.ts` and is called by both the fit and the preview: one rule, rather than
  two that agree today. The preview names why rows are left out, in the run's own words.
- **The scan preview never reports a limit shorter than the scan runs** (0.8.0). It floored the share where the scan
  takes `Math.max(1, …)`, so five days at a tenth read *"up to 0 days"* of a scan that runs one-day windows.

## 0.197.0 — 2026-11-25

- **A Preview that restates its settings looks like a preview**, which is how eleven of them went unnoticed while
  they were met one dialog at a time. They were found by reading all forty-three rather than searching for empty ones
  ([preview audit](docs/audits/preview-audit.md)). Four now count from the records connected, and a fifth stops asking
  for what is already there.
- **Cases by period counts what it would count** (0.9.0). It ran the settings sentence, showing nothing of the records.
  It now runs the step's own counting on them, before any run: the total, the periods, the span and the busiest one.
  Records whose date it cannot read are counted and named — a count by date drops them in silence, and the curve is
  then drawn as though they had never been there.
- **Measure distance counts the candidates a condition keeps** (0.7.0). The conditions are the setting on the screen,
  and how many candidates survive them could be seen only by running the workflow and reading the receipt. The count
  now moves as a condition is typed, beside the nearest, median and furthest distance. A condition that keeps nothing
  leaves every point without a distance, which is said rather than left as a column of gaps.
- **Regression counts the rows a model would be fitted on** (0.7.0): how many carry every column the plan names, how
  the outcome divides, and the exposure's smallest level. Counted without the model's kernel, which that dialog is
  deliberately kept clear of — a fit is iterative and belongs in the run, while completeness is one pass over the rows.
- **The space-time scan says what its shares come to** (0.7.0). Every setting there but two is a share, and a share
  says nothing alone: *circles up to 20% of the cases* means two over ten cases and two thousand over ten thousand.
  Now the cases with a readable date, the period they span, and each share in the units of the thing it limits.
- **Reachable junctions says what it is waiting for, exactly** (0.7.0). Its Preview multiplied the minutes by the
  speed — the two numbers just typed. Worse, the first draft of the replacement asked to *connect a street network*
  over a connected one: a downloaded network is held outside the page by reference and read when the workflow runs, so
  a dialog cannot walk it while it is drawing. That is now said in place of sending anyone to fix what is not broken.
  **The branch that counts junctions is unexercised**: every example here holds its network by reference, so driving
  it needs a fixture whose network is inline, and there is none yet.
- **One reader for records, properties and all.** `pointChoices` trims every feature to a name and a geometry, which is
  what a picker needs and less than a step reads — Cases by period counts by a date in the properties, Measure distance
  decides eligibility by the candidates' own attributes. A preview built on the trimmed features would have described a
  different run, in numbers, silently.

## 0.196.0 — 2026-11-25

- **Quick Look says when the shape is not the table's own** (Tabular data 0.24.0). It has widened long tables on
  sight since 2026-10-27 — *"pandas does not show you a long table"* — while every other surface showed them as
  stored: one table, two shapes a click apart, with nothing saying which was which. It now says the table is stored
  long, how it is being shown, and that elsewhere it is shown as stored.
- **A wide reading can be kept, and it travels.** *Always show this table wide* writes it as `DataTable.shownWide`,
  which rides the value so the steps below inherit it rather than each guessing. The practitioner: *"this user
  decision should cascade downstream for user facing views of that table."* The hint and the offer are separate, so
  a table a step **computed** gets the explanation even though there is nothing yet to keep the choice on. (It wrote
  `DataTable.wide` until 0.198.0, which is provenance rather than a preference, and that changed what Apply ruleset
  computed; see below.)
- **A melted table is read back on the key the melt recorded** (Tabular data 0.24.0), not on whichever key varies
  most. `wideFrame` required `asDeclared` as well, and the melt does not set it — so every melted table fell through
  to a heuristic that takes the key with the most distinct values as the subject. Two districts by eligible,
  vaccinated and missed has three measures against two districts: the measures won, the table came back transposed,
  and correcting a district's name reached one of its three counts. **Reported by a reviewer outside this project**
  against 0.195.0, in those terms, and reproduced here before it was touched — a case the 0.195.0 fix walked past.
- **A long → wide → long round trip** guards it, over three shapes. Checked against the defect: reverted, it fails
  on two-by-three and passes on the other two, because there the heuristic happens to pick the right subject. A
  single example would not have caught it.
- **A table a step computes can keep a wide reading too.** The decision is kept against the step that makes the
  table and applied to what it produces, so it travels as a file-table's declaration does. From the next run.
- **A key the melt never heard of stays a column of the table.** Reading a melted table on its recorded key, new
  above, dropped every other key: Relate brings `water_supply` onto Snow's South London table, whose record names
  `sub_district` and `measure` only, and the joined preview lost the one variable a reader checks before grouping by
  it. Each leftover key is now placed rather than dropped — one value per subject makes it an attribute column, and
  one that varies within a subject is part of what identifies a record. **Caught by the gate**, in the worked
  example, before any of this was published.
- **A record that arrives twice is drawn twice.** The pivot grouped on the keys alone, so two rows with the same keys
  became one. Rio de Janeiro's 2024 dengue file repeats the week of 2024-12-29 for all 92 municipalities, byte for
  byte — the doubled week the worked example exists to teach — and it was absorbed: 4,784 rows where the file has
  4,876, the duplication gone into the shape. A row whose cell is already filled now opens a new record, so nothing
  is overwritten and a duplicate reads as the two rows it is. The *Before* note counts the file's own rows again:
  **184 of 4,876**. Found by following the gate's figure instead of adopting it.
- **One rule for widening, everywhere** ([wide-format audit](docs/audits/wide-format-audit.md)). A user-facing view
  now widens a table only where the table says it is wide — a melt's record, or a reading the reader kept. The data
  quality dialog was gated on that in 0.195.0, after the gate caught it pivoting a data dictionary's class names
  into headings; the Join and Detect previews were left guessing, by the same heuristic, on the same kind of file.
  **Found by GitHub Copilot reviewing the incoming commit**, which also noted no focused test covered it. There is
  one now, in the shape of the defect: a dictionary of `column` and `class` keeps its own columns, and declaring a
  reading cascades into those previews without being told again.
- **A preview cannot describe an input from a run that no longer applies.** The computed-layer lookup added for the
  polygon previews read the last run's output without asking whether that run still matches the workflow, which the
  two lookups beside it do ask. Edit a step above and the preview below described the old input. **Found by GitHub
  Copilot in the same review**; verified against the code before it was changed.
- **Voronoi's Show me how builds the division up** (0.5.0), instead of following one house and then revealing every
  line at once: two pumps and the line between them, then the third and where the lines meet. Both drawn by
  `voronoi` itself.
- **Network isochrone's Show me how draws the streets the walk covers** (0.7.0). It said "along the streets in every
  direction" and drew only the region, so the one thing that tells it from a circle — that every metre is counted
  along a street — was asserted and never shown. The walked streets come from `costsWithin`, the same reachability
  the step runs.
- **Two CI comments corrected.** `pages.yml` said the gate still ran on every push "in `verify` below" and
  `verify.yml` said both engines run; verification moved to its own file, nightly, WebKit only. Both were carried
  over unchanged when that happened. **Found by GitHub Copilot**, reading the comments against the workflows.

## 0.195.0 — 2026-11-25

- **Every user-facing table shows the file's shape** ([wide-format audit](docs/audits/wide-format-audit.md)). The
  practitioner, on the data quality dialog: *"all user-facing tables should be presented wide (line list format)"*,
  and then *"We can be efficient using long formats but will result in cognitive dissonance in the user."* The data
  quality dialog, Join to the study area and Detect unusual counts showed Fieldwork's melted form — `measure` and
  `value`, names it gave the table — while the table view a click away showed the file's own columns. All three now
  go through `wideFrame`, the reconstruction Quick look already used, so none of them can disagree about one table.
  Append rows is left as it was, deliberately: its headers carry "stacked as …" and the stored columns are its
  subject.
- **An edit in the quality dialog no longer splits a subject in two.** Editing a subject's name there renamed one
  melted row and left its siblings behind. In the file's shape a subject is one record, so a correction reaches
  every row it has — and edits are translated back to the stored rows, which is what keeps them applying at all.
- **The five empty Preview sections are gone** ([preview audit](docs/audits/preview-audit.md)). Convex hull,
  Voronoi catchments, Mean center, Move points in a donut and Aggregate points to H3 cells offered "Show me how it
  works" and nothing else. Each now runs the step's **own** function on the points actually connected, so a preview
  cannot show something the step would not do: the area inside a hull and how few points its corners are; how many
  catchments and how uneven; where the centre falls; how far the points really moved; and how many points the H3
  minimum leaves out — the disclosure control's cost, before applying it rather than after.
- **A preview can see a layer an upstream step computed.** Clip polygons and Summarize points to polygons said *"the
  polygon layer arrives when the workflow runs"* after the workflow had run, because a layer a step MAKES is stored
  on no node and, unless it is an output, is in no `outputs` entry. `result.computed` has held them all along and
  only `pointChoices` read it.
- **The quality dialog widens only what Fieldwork melted.** The first version called `wideFrame` on every table, and
  the gate refused it: a table long *in the file* had a real column, `class`, pivoted into headings and lost from
  the very tab where a column is checked against its dictionary. It now gates on a reading the table carries — the
  melt's `wide`, or a reader's kept `shownWide`. This leaves Quick Look widening a natively long table while the quality dialog does not — recorded in the
  audit, and the reason the next release declares the reading instead of letting each surface guess.
- The CI audit is corrected: the WebKit failure reported as reproducing locally did not, and could not have —
  **WebKit was not installed on this machine**, so every local run ended at `browserType.launch` and a launch failure
  was read as a test failure. With WebKit 27.2 installed, the full suite is **25 failed / 620 passed in 57 minutes**
  on macOS against **3 failed / 617 passed** on CI's Linux, with no overlap between the two sets. A two-engine local
  gate is therefore not viable, and the suggestion that Safari users would find the write-up unstamped is retracted.

## 0.194.0 — 2026-11-24

- **Show me how keeps the rows it has matched** (Relate 0.15.0). The practitioner: *"There is something wrong with
  this walkthrough. The result is empty after the last match."* At the step where a key is found twice, the sentence
  said the step *"will stop once every row is checked"* while the pane beside it had already emptied — so the four
  steps that had built Alpha and St. Ann up row by row were made to look as though they had been lying. The renderer
  treated two flags alike: `willStop` is set mid-walk, where the step is still matching, and `stopped` only on the
  last step. The rows now stay while the walk goes on, under the words "None of this will be passed on". The test
  that pinned the old behaviour — *"the rows before the stop are not shown as a result"* — is replaced; that was a
  decision, not an oversight.
- **A drawn line layer reopens fitted to its lines** (Line layer 0.5.0), not zoomed out to the world. `fitBounds` ran
  at mount against a panel with no size, so it fitted the lines into a viewport of 0 × 0; the `invalidateSize` added
  earlier the same day corrected the size and never re-fitted. That earlier fix settled the tiles and not the view,
  which is why the basemap came back and the lines stayed a world away. It fits once, and the view is then the
  practitioner's.
- **A census brings its date with it** (Tabular data 0.22.0, experiment 230): the catalogue's reference date, read
  rather than typed, marked *enumerated* because people were counted and not modelled. Dropped if another file is
  chosen, so one source's date cannot land on another's rows.
- **Append rows says the years it is stacking** (Append rows 0.6.0): a 2025 model under a 2022 census is *three years
  apart*, with one period per source carried on the result. Said, not refused — unlike a unit difference, because
  stacking people under houses is wrong and stacking 2022 under 2025 is ordinary field epidemiology. The widest gap
  is reported, since three tables of 1984, 2022 and 2025 are forty-one years apart and "three" would be true of a
  pair and false of the stack. Silent where nothing states a period; where some do, the silent ones are named.

## 0.193.1 — 2026-11-24

- **Corrected in the CI audit**: removing the Chromium leg of `verify` halves the runner *minutes*, not the
  wall-clock. The matrix ran the two engines as parallel jobs, so a verdict already took one engine's time, not two.
  The first run under the new arrangement — dispatched by hand rather than waited for, since a broken `verify.yml`
  would have meant no verification at all — took **59 minutes for WebKit alone**. So dropping Chromium could never
  have made verification fit a 24-to-48-minute release cadence; the nightly schedule is what does that. The claim
  was offered as a reason for the choice, which is why it is corrected rather than quietly dropped.
- That run reached a verdict: **3 failed, 617 passed**, one `verify` job rather than two, inside the 75-minute bound.
  All three are WebKit UI timing — `buffer-point-inspector`, `relate-proposed-keys`,
  `sample-satellite-areas-offline` — and are recorded in the audit for manual testing rather than fixed here.
- Also recorded: `large-study-area-map`'s WebKit fetch error failed on `a3458e79` and passed on `568ab175`, which
  changed no `src` file. **Corrected the same day**: it was reported as also reproducing on this machine, and it did
  not — WebKit was not installed here, so every local `--project=webkit` run ended at `browserType.launch:
  Executable doesn't exist` and a launch failure was read as a test failure. With WebKit 27.2 installed, that test
  and the three CI failures all **pass on macOS WebKit**, ten tests in 48 seconds. The CI failures are therefore
  specific to the Linux build or the runner, not to WebKit as such, and the suggestion that Safari users would find
  the write-up unstamped is retracted: it rested on the false reproduction.

## 0.193.0 — 2026-11-24

- **A rate's two vintages are compared on the year, not as text** (Rate 0.6.0, experiment 230). It was
  `numeratorPeriod === denominatorVintage`, so a denominator stated at one precision and a numerator stated at
  another were reported as two vintages for one year — Rwanda's census of `2022-08` against cases of `2022`. Census
  tables states its reference dates at four precisions (`2022`, `2022-08`, `2022-07-31`, `1984-07-01`), and
  `boundary-source.ts` already records geoBoundaries returning `2010.0` for one level, so a year arriving in a form
  other than four bare digits is the ordinary case rather than the odd one.
- **A disagreement is reported with its size**: "vintages 3 years apart" rather than "different vintages", and
  `fw:vintageGapYears` in the receipt. One year and forty-one are different findings, and DR Congo's census is of
  1984, so a 2025 denominator beside it is forty-one years out and nothing said so.
- A period no year can be read from **keeps the comparison it had**. Somebody who typed "the 1854 outbreak" in both
  fields meant them to agree, and did agree before this; failing to read a year out of either is no reason to start
  contradicting them. The Snow workflow's prose vintages pass untouched.
- `src/reference-period.ts` is new and holds this apart from any widget: the period, its kind
  (enumerated, estimated, projected, not stated), and the comparison. The practitioner answered the three questions
  experiment 230 was waiting on — carry what is stated and compare on the year; carry a boundary's year but keep it
  separate; start at Append rows and Rate.
- **Nothing carries a period yet**, which is the half of experiment 230 still open: the census catalogue holds
  `referenceDate` for all eight countries and nothing reads it, so Rate's two fields are still typed. Recorded in the
  experiment rather than implied.

## 0.192.0 — 2026-11-24

- **Verification moved off every push and onto a nightly schedule, on WebKit alone**
  ([docs/audits/ci-verification-audit.md](docs/audits/ci-verification-audit.md)). Counted over the fifteen runs of
  Publish GitHub Pages to 2026-11-24, `verify` reached a verdict **four times in fourteen**: ten cancelled, three
  failed, one clean. A complete run takes 60 to 75 minutes and that day's releases landed 24 to 48 minutes apart, so
  each release cancelled the verification of the one before it. The `cancel-in-progress: true` rule did exactly what
  it said; the cadence changed under it, and nobody chose to stop verifying. The cost was specific: the release gate
  run before every push is Chromium only, so WebKit — the one engine nothing else exercises — was the one almost
  never verified. When it did run, on 0.188.0, it found a real failure no Chromium run could have.
- The Chromium leg of that matrix is gone. The local gate covers Chromium on every push, so it verified what had
  just been verified; dropping it halves the browser work and leaves the engine that needs it.
- It lives in its own `verify.yml` rather than on a schedule inside `pages.yml`, because a `schedule:` trigger there
  would fire `build` and `deploy` nightly too, republishing an unchanged site, unless every job were gated on the
  event name — editing the publishing path in order to change the verification path. `pages.yml` is `0 added, 213
  deleted`: `build` and `deploy` are byte-for-byte what they were.
- What this gives up, stated in the audit: a WebKit regression can now sit on `main` for up to a day, against a
  theoretical within-the-hour that was in fact achieved once in fourteen releases. `workflow_dispatch` is there for
  the day that is the wrong trade.

## 0.191.1 — 2026-11-24

- **A shared-project test waited on the wrong thing**, and it had been red on CI for one run while passing locally
  every time. `shared-sealed.browser.mjs` polled the fake GitHub's commit count and then read the tree at
  `refs.main` — but the stub pushes to `commits` when `POST /git/commits` creates the object and moves `refs.main`
  in a *later* request, so the poll went true while the tree was still the previous one, with every sealed file
  naturally still in it. The gap is between two HTTP calls, which is why only a loaded runner ever saw it. It now
  waits for the save itself to report `Saved.`, which is written only after `saveToRepository` resolves and that
  awaits the ref PATCH — the same signal `shared-project.browser.mjs` waits on before each of its commit-count
  assertions, and the same reason the poll twenty lines above it already waited on `refs.main`.
- That test now also asserts the project is made open **in one commit**, which its own docstring has always claimed
  and which the old `> opened` comparison never actually checked.

## 0.191.0 — 2026-11-24

- **The drawing map pans until you start a line** (Line layer 0.4.0). The practitioner: *"If I try to pan with my
  mouse, it draws a point instead of panning. Perhaps we should have a 'Start Line' button together with the 'Finish
  Line' button. So unless 'Start button' is pressed the mouse should be able to pan the map."* The editor bound
  `click` unconditionally, and Leaflet treats a press and release that barely moves as a click, so every attempt to
  look around the map left a position behind. **Start a line** arms the drawing; until it is pressed a click does
  nothing. Finishing returns the map to panning, so the next click starts nothing. The study area's dialog has had a
  tool mode since it was built — `setTool('pan')`, and it opens in it — and this is the same thing under the
  practitioner's own name for it.
- One deliberate divergence from that dialog: it disables dragging while drawing and this does not, because a route
  can be longer than one screen. Leaflet does not fire `click` when the map moved under the mouse, so a drag pans
  and a click lays down a position, and the two do not collide.
- The mode is shown three ways — the button's pressed state, a crosshair cursor and an outline round the map —
  because one small cue is easy to miss.
- **The status sentence under the drawing map was blank when the dialog opened**, so the one line telling the reader
  what to do was missing exactly when it was needed. It was written by a function that looked the dialog up by its
  id, which is not resolvable while the dialog is being wired; it now writes into the element the caller already
  holds, and is rewritten after every redraw. Found while fixing the panning, and it compounded it: there was
  neither a mode to see nor a sentence saying what the mouse would do.

## 0.190.0 — 2026-11-24


- **A map carrying polygons draws its line layers** (Map 0.49.0). Hand-drawn routes showed on the interactive
  preview and on no static figure — not in Results, not in Notes, not in a download. A map with polygons is drawn
  by a second renderer, chosen before the lines are ever reached, and that one had never been given them. Both now
  draw the lines from one function, over the areas and under the points, and both frames span them, so a route
  running past the polygons' own extent is no longer clipped. Reported from a South Sudan / DR Congo border
  workflow; it is the eighth time a renderer picked from the wired ports dropped a layer, and the test that catches
  it joins the seven before it in the same file.
- **A line layer is a layer the practitioner can manage.** The `lines` port was absent from the table the layer
  list is built from, so Manage layers listed everything else: a line layer could not be renamed, reordered, put
  in a group or switched off, and no receipt recorded that the map had drawn one. It is now a kind of its own,
  `fw:LinesLayer`, drawn over the street network and under the points, and the switch is honoured by the figure.
- **A line drawn by hand shows which way it runs** (Map 0.49.0, Line layer 0.3.0). A LineString is an ordered
  sequence, so the direction is already in the data and an arrowhead only shows it — which matters because a flow
  drawn from a camp to a clinic is not the same as one drawn the other way. A layer read from a GPX, or taken as the
  border two areas share, is left unmarked: the order of positions in a published track or a computed border is an
  artefact of the file, and an arrowhead would assert a direction nobody chose. Configure… offers the three ways —
  where the lines were drawn by hand, always, never — and the last two win over the source. The static figure, the
  interactive map and the Line layer editor draw one head from one definition of which way a line runs: the last
  segment that has any length, measured where the line is actually drawn, so the head does not lean away from its
  own line far from the equator, and a line of one repeated position gets none rather than one at an arbitrary
  angle. In the editor the arrowhead replaces the filled end dot, so what you draw reads the way the figure will.
- **Polygons under lines are ground, not categories.** Where lines are drawn over polygons built from the study
  areas, the areas lose their hue per feature and are drawn in one wash — the rule points have followed since
  2026-11-23. The practitioner: *"the polygon shading — should follow same rule as points, that when lines are
  present, no polygon shading as default."* A layer read from a file, and a layer carrying a value, are untouched.
- **The Line layer drawing map shows its basemap** (Line layer 0.3.0). It opened as one tile in a corner with grey
  around it: the dialog's panel has no size when the map is mounted, so Leaflet measured a container of nothing and
  asked for a single tile. It now settles after layout and keeps up with every later change of size, full screen
  among them, as the pin editor and the georeference dialog already did.
- The lines are attached to a map's value **before** its layer list is built, not after, so the layer list can see
  them and the measurement of how wide each layer is drawn uses a frame that spans them — the wrong-frame trap that
  measurement's own comment warns of.

- **Find health facilities has the standard Inspector** (0.5.0). The practitioner: *"The Inspector for Find health
  facilities seem to be non-standard, looking at the Configure button and the Retrieve facilities button."* The two
  shared one row and the primary emphasis moved between them with the step's state, so the one thing to do next was
  whichever the markup had decided, beside a button no other standard step shares its row with. **Configure…** is
  now alone and primary in Settings, as it is everywhere else, and **Retrieve facilities** — or **Fetch the
  registers** — is in Result beside what it produces, primary until there is something and primary again when what
  is held is not what the settings now ask for. That is the shape Tabular data took on 2026-11-14 for the same
  complaint, *"the Fetch the table is there, just not conspicuous"*. The two are not one kind of act: Configure…
  opens a dialog, and Retrieve reaches the network and changes what the step holds.
- The Configure… dialog told the reader to retrieve **"under Settings"**, which was not where the button was even
  before this change. It names Result now, and says to apply the settings first. The matching dialog and the
  refusal raised when no register has been fetched said the same wrong place.

## 0.189.0 — 2026-11-24

- **Routes and flows drawn on a map** (Line layer 0.2.0), as pushpins place points. Click to lay down each
  position, finish the line, name it. **The order of clicking is the direction** — a flow drawn from a camp to a
  clinic is not the same as one drawn the other way — so both ends are shown and Reverse turns a line round
  instead of making you draw it again. Nothing new had to be invented for that: a line is an ordered sequence
  already, which is the one thing a hand-drawn line carries that a derived one gets from its data.
- A drawn layer **names no file**, because there is none, and a layer set to be drawn with nothing drawn is
  refused in those words rather than being sent after a GPX.
- A refusal in the drawing editor **stays on screen**. "Finish the line" wrote why it would not and the running
  commentary overwrote it on the same tick, so it looked like the button did nothing.

## 0.188.0 — 2026-11-24

- **Find health facilities reads the country from the study area connected to it.** The dialog already asked the
  study area ("the country the study area says, filled in where the step names none") and the wiring already
  supplied it, but a new step was created carrying `country: 'PHL'`, so the step always named one and the study
  area was never consulted. A DR Congo study area offered Philippines. The default is now empty, so what the area
  states is what the dialog shows.

- **A scope is held to one degree only where a raster would be windowed through it** (Geometry buffer 0.7.0). The
  limit was unconditional, so a workflow holding no raster at all was refused by a rule whose own sentence is about
  rasters — reported with two study areas, a border, a buffer and a Map, told that "a study area windows every
  raster this workflow reads" when it read none. The refusal now names the steps it is protecting, and offers the
  way out that was always true and never said: take the raster out of the workflow.
- **Points can be kept inside a polygon layer, not only a study area** (Keep points inside the area 0.4.0). Every
  clip masked by a study area, so a buffer too wide to BE a study area — ten miles around 656 km of border spans
  more than three degrees — could not be clipped by at all. Two correct rules meeting in a dead end. Both ports are
  offered and neither is required alone; both connected is refused, because a point inside one and outside the
  other has no single answer. A point kept by a layer records **which** polygon held it, since a layer is many
  masks and "inside the buffer" loses which one.
- **A computed layer is offered by name in the dialogs downstream.** A dialog read the features on a port from the
  source node's own data, which a layer read from a file has and a computed one — a border, a buffer, a clip — does
  not; the fallback looked in the run's outputs, which hold the workflow's output nodes alone and could never match
  an intermediate step. So Geometry buffer showed a text field reading MANILA with 32 stretches of a border
  connected, under the words "Run the workflow once and this step will offer the points by name" — a promise the
  code could not keep. Each step's named layer is now kept with the run, capped at 500 features and absent rather
  than truncated past it.

## 0.187.0 — 2026-11-24

- **Map a column’s terms to a vocabulary** (new widget, 0.1.0). Each term in a column gains the Wikidata entity a
  person judged it to name, so rows carry an identifier that means something outside the workflow. **You choose
  each link**, and the reason is measured: on four terms from work in hand, Wikidata's own first result was the
  wrong one once in four — searching "Kano" returns the city, where a table of Nigerian LGAs means the state,
  fourth down. Three of the four carried a competing entity of another kind in the top four, a ward against its
  local government area and a pathogen against its disease. A run asks Wikidata nothing: the choosing happens in
  Configure…, so a run needs no network and a saved workflow reproduces exactly. "None of these name it" is kept as
  a decision and held apart from a term nobody has looked up. No worked example uses it yet.
- **A locator inset no longer moves the areas away from their marks** (Map 0.48.1). On a map carrying a polygon
  layer, the areas were drawn zoomed to the locator's box while the point marks, the link lines and the basemap
  stayed at the whole extent — so an area drawn around a pin appeared about six times too wide and off to one side
  of it. Reported from a 50 km buffer around a mine and seen by two readers; the buffer's own geometry was correct
  to within a millionth of a degree. The boundary renderer had always chosen the frame this way; the polygon one
  had not.
- **Geometry buffer's preview shows the ground and the point** (0.6.0), so a radius can be judged against the
  ground and against the pin before a run. Its caption no longer says "kept apart" under a step set to combine.
- **A raster placed by a matrix is read** (Raster input 0.16.0). A GeoTIFF states where its cells sit either as a
  pixel scale with a tie point or as one 4×4 matrix; only the first was read, and the second was refused with a
  message blaming a rotated transform. GeoServer's WCS writes the matrix form, so **every raster window pulled from a
  WCS was refused**, and the message sent the reader looking for a rotation the file does not have. Found pulling the
  Malaria Atlas Project's walking friction surface, whose matrix is a pure scale and shift. A matrix that turns or
  shears the grid is still refused, now for being unfit rather than for carrying the tag.
- **Travel time over ground** (new widget, 0.1.0). It reads a friction surface — a raster whose cell value is the
  cost of crossing one metre of that cell — and writes onto each place the minutes to the nearest starting point,
  spreading out from every starting point at once so "nearest" costs nothing extra to ask. It is for where the walk
  is mostly not on a mapped road, which is where **Reachable junctions** and its street network describe the wrong
  journey. A place the walk cannot reach keeps its row, with nothing in the time column and the reason beside it: a
  settlement nobody can reach is usually the finding. The answer is at points and never as a new raster, because a
  computed surface has no file and would otherwise carry the source raster's digest while holding values those bytes
  do not produce. No worked example uses it yet, and it has never been run against a published friction surface.
- **Its cell limit was measured rather than chosen.** 16,000,000 cells, where the cost is linear at about a quarter
  of a microsecond a cell in Chromium and memory binds before patience does. The first reading of that limit was
  four times lower and measured the queue instead of the ground; see
  [experiment 231](docs/experiments/231-travel-time-over-ground.md).

## 0.186.0 — 2026-11-23

- **A typed table no longer claims a file it does not have** (Tabular data 0.21.0). It was stored as `typed.csv`,
  which the machined note stated as "Read from `typed.csv`" and the receipt asserted as `fw:sourceFile`. The note
  now says the rows were typed into the step and the receipt records `fw:enteredByHand` with their digest. Where the
  values came from, and under what licence, stays yours to state in Describe columns.

## 0.185.0 — 2026-11-23

- **Three workers are typechecked as workers.** `netcdf-worker`, `sha256-worker` and `space-time-scan-worker` were
  in neither worker tsconfig, so they were checked with the DOM lib and a window-only call would have compiled and
  failed in the browser. Checking them found none; the hole was open and nothing had fallen into it.
- **One HTML escape**, in `inspector-kit.ts`, replacing four identical copies. The duplication turned out to be
  three different rules rather than one copied: ten modules escape five characters, seven places escape four, and
  two escape three. The weaker variants are recorded, not changed — altering what they escape changes their output.
- The code and framework review of 2026-11-23 is committed to `docs/audits/`, with what was acted on recorded in it.

## 0.184.0 — 2026-11-23

- **A map carrying polygons draws its inset** (Map 0.48.0). It was composed for every other kind of map and not this
  one, so a box picked on such a map was kept, offered in Configure… and silently never drawn. The polygon renderer
  now takes an extent to draw over, as the other one always has, and the box is tested against its own frame — the
  two disagree exactly when polygons are present. The enlarged part draws no key: a key belongs to the whole map.
  Polygons also leave the picker's exclusion list. A raster, a street network and panels still cannot draw one.

## 0.183.0 — 2026-11-23

- **A magnifier on the pin editor's map** (Point data 0.19.0). A glass follows the cursor and shows the basemap
  enlarged without moving the map — the ground is the point, so what is magnified is the tiles, not the marks. A
  click under the glass still places a pin. It stops at the depth the provider's tiles reach rather than magnifying
  blur, and with the basemap off it says there is nothing to magnify. Raster basemaps only, which is all the pin
  editor offers.

## 0.182.0 — 2026-11-23

- **Area around a point is now Geometry buffer** (0.5.0). The step took lines and polygon layers as well as points
  from 0.4.0, and the old name said point. *Buffer* is the glossary's own word — Compute reads "Derive geometry for
  each feature — buffer, clip, catchment, reproject, sample a raster onto points". The node type is unchanged, so
  saved workflows are untouched, and a label already typed on a node stays as it was.

## 0.181.0 — 2026-11-23

- **A layer drawn too small to read says so** (Map 0.47.0). A 10 km area beside country-sized polygons was drawn 2.6
  of the figure's 850 units, under an 8-unit mark — drawn, listed, and impossible to find. The figure's note now
  names it and gives its width. The threshold is the mark rather than a chosen number, and the fact is said rather
  than fixed: the frame is deliberately the union of everything drawn.

## 0.180.0 — 2026-11-23

- **Three more Preview sections say what the step makes**, instead of holding only a walkthrough of a made-up case:
  Calculate area measures the connected area in the unit chosen (0.3.0); Clip polygons says how many survive the cut
  and how much ground before and after (0.4.0); Summarize points to polygons says how many points fall in a polygon,
  in none, and in more than one — the last being the number a reader must not add up (0.4.0). Each is computed with
  the step's own function, so what is previewed is what it does, and a preview that cannot be computed says why
  rather than showing nothing.
- **A step's own ports are no longer widened to its neighbours'.** Asking Area around a point which features it may
  buffer rightly spans its points, lines and polygon ports, because it shows them as one; applying that to every step
  made Summarize points to polygons count its own polygon layer as points.

## 0.179.0 — 2026-11-23

- **Tabular data takes a table you type** (0.20.0). A sixth tab, **Type or paste**: a short table written or pasted
  as free text, counted and drawn as a table while you type, a ragged line named with its number, and **Save as CSV**
  to keep it on the device. Every other tab fetches from somewhere, so a list you compose yourself had to be made
  outside Fieldwork and imported.
- **A record's popup says what the record is** (Map 0.46.0), not only where it is: its columns, skipping empty
  values and `NA`. Without them a join could change every row and the map would look identical.
- **The map's layer controls are keyed by the layers it drew** (Map 0.46.0). Keyed by the edge, a slider for a layer
  that arrived through a clip wrote a setting nothing read, the mark sliders were crossed, and the Pin class picker
  offered nothing for it.
- **Points read from a table no longer carry the melt** (Point data 0.18.0): a record read `measure: Year` and
  `value: 1952` as though the file had columns called measure and value.
- **Keep points inside the area counts what it will keep** (0.3.0), before it runs, and the outline setting moves
  records between kept and set aside as it is ticked.

## 0.178.0 — 2026-11-23

- **Area around a point buffers points, lines or polygons** (0.4.0), and offers to combine the areas into one study
  area or keep each one separate as a polygon layer. Combining says what it costs: the parts' summed area, the area
  once combined, and how much is covered more than once. Preview draws the areas to scale with their overlaps, from
  the same construction the run uses.
- **Its radius goes to 50,000 m** (0.4.0). The dialog had capped it at 5,000 while the rule allowed 50,000, so a
  radius the step would have accepted could not be typed.
- **The one-degree span limit is held to study areas** (0.4.0), which window every raster a workflow reads. A polygon
  layer windows nothing, and the limit applied to one refused buffers drawn across two provinces.
- **The pin editor's map takes the room the dialog has**, and **Full screen** gives it the whole window with the pin's
  form beside it (Point data 0.17.0). Siting a pin is reading the ground around it, and a fixed 400 px window made
  that a sequence of zooms.

## 0.177.0 — 2026-11-23

- **Area around a point offers the points it is connected to** (0.3.0). The dialog asked for a point by name against
  a placeholder of `MANILA`, while the port it reads was already wired and the step already matched on the name or
  the id. Reported with a Mines layer carrying a single mine: *"This should not be guess work as the input port is
  connected."* It now lists the points the connected layer carries. One arriving is the choice, so the dialog opens
  on it; several, and the list opens on *Choose a point* and refuses until one is picked. A source that holds no
  records of its own and has not run offers none, and says a run will populate it.

## 0.176.0 — 2026-11-23

- **A point layer that reaches the map through another step can be moved again** (Map 0.45.0). Reported with one mine
  pin and 1,171 bat records clipped to the DRC's provinces: the pin was drawn and buried, and putting Mines at the top
  of Manage layers changed nothing. The layer list keyed each layer by the edge it arrived on while the marks are keyed
  by the identity the data carries — a clip passes the input's identity through, so for a clipped layer the two names
  disagreed, and a layer the list cannot find is lifted above every layer it can. Both now read the same identity.
- **The smaller point layer is drawn on top by default** (Map 0.45.0). Arrival order decided this before, which is how
  one pin ended up under a swarm and why the pumps had to be lifted over the cholera deaths by hand on 2026-11-12. It
  is the reading the stack already applies between kinds; a position set in Manage layers still wins, and the dialog
  now shows how many marks each layer holds.
- **The interactive map's stack is a pane per layer, not arithmetic** (Map 0.45.0). Reading the z-indices above:
  *"Why do we have 10,000 layers when the points really are a layer group?"* They are a group, and the groups were
  already there — for switching on and off, which reserves no depth of its own. So order was a number and visibility
  was structure, and the two knew nothing about each other. Each point layer now draws in its own Leaflet pane at its
  place in the stack, which retires the stride of 10,000 and the 100,000,000 that held the sites above it; a layer with
  no position cannot outrank anything, because the pane is its position. Leaflet's latitude ordering is left to do what
  it is for, within a layer. The static figure and the GPU renderer already ordered by drawing in order.

## 0.175.0 — 2026-11-23

- **Polygons built from the study areas are the ground a point stands on** (Map 0.44.0). Four provinces under one mine
  pin were drawn in four colours, which says they are four different things. Where points are drawn over them such a
  layer is now drawn in one wash and keyed by the layer; each polygon is still named in the layer list and its popup.
  **Configure… → Polygons** chooses *Where no points are drawn over them*, *Always* or *Never*. A layer read from a
  file keeps its colours whatever else the map draws — the Thames' two reaches under an intake are two things a reader
  wants told apart — and a layer carrying a value keeps its classes either way.
- **A study area can carry its country outline, for context** (0.13.0). Picking a level below ADM0 offers it; it is
  read from the same geoBoundaries release as the units, as the simplified geometry (339 KB for DR Congo against
  2.4 MB), with its own licence, and drawn under everything as a line with no fill. Nothing measures against it.
- **Point data reads an Excel workbook** (0.16.0), its sheet read as a CSV is and its coordinate columns proposed by
  name.
- **Two tests made fit for CI's WebKit**, both failures of the tests rather than the application: the Show me how cases
  put fifteen steps on one canvas, where the ones underneath could not be clicked, and each now opens a canvas holding
  the one step it exercises; and the manual-page test opened a manual before the Inspector had switched to the step it
  had just added, so WebKit showed the page of whatever was selected before.
- A checkbox in the study area's right-hand column is drawn as a checkbox. The rule giving that column's inputs their
  full width and border caught checkboxes too, so the new one appeared as a wide bordered box with its words wrapped
  underneath; the rule now excludes them, as the input editor's already did.

## 0.174.0 — 2026-11-23

- **A table's count says what it counts** (Tabular data 0.19.0). A file of 18,409 records read wide was reported as
  **92,045 rows**, five per record, on the Inspector, in the results metrics, in the write-up's prose and in the
  receipt. The practitioner, on reading a line list: *"And could be a dangerous interpretation."* It reads *18,409
  records* now, counted from the subject keys the melt declared; the receipt asserts `fw:tableRecordCount` beside the
  row count, never in place of it.
- **A coordinate column is read as a key, not melted into a variable** (Tabular data 0.19.0). Proposed as variables,
  latitude and longitude were melted into `measure` and `value`, so the table carried no coordinates and Point data had
  none to offer. Carrying them also took the African Bat Database's repeated-key findings from 207 to 69.
- **Point data proposes the table's coordinate columns** (0.15.0) when it reads points from a table, by the same names
  its own CSV import has always used. Shown in the selects, where they can be changed.
- **An audit** of where the internal long table is presented as the practitioner's
  (`docs/audits/melted-counts-audit.md`), and the direction it settled, `tables-are-presented-wide`: nine surfaces
  stating a melted count, three of them away from the screen, and eight dialogs offering the long table's columns.

## 0.173.0 — 2026-11-23

- **A raster window read at a web address can be read again from a copy of that file on this device** (Raster input
  0.15.0). It is read where it sits, never copied, and the window read from it is checked against the window that was
  kept, so another file is refused by name. A raster too large to keep then reads its full cells from that copy at each
  run instead of asking the host. Measured on GHS-POP's 12.3 GB global grid: Rwanda's window in 5 seconds, Botswana's in
  16, both byte for byte what the JRC's copy gave, and the 2020 grid refused for a 2025 window (experiment 209).
- **A CSV is read, not refused, for its headers or its encoding** (Tabular data 0.18.0, Point data 0.14.1). A column the
  file gives no name — R writes its row numbers that way — is read as **column_1** and said on the Data quality tab,
  where the whole file was refused before; a name an earlier column has takes **_2**. A file that is not UTF-8 is read
  as Windows-1252, as Excel on Windows writes it, and said, where accented place names came through as replacement
  characters. Found reading the African Bat Database's 18,409 records.
- The Data quality summary counts in plurals: "4 column whose values were read…" now reads "4 columns".
- **Experiment 230** proposes carrying each source's year with its values and saying where different years meet.

## 0.172.2 — 2026-11-23

- **The population example runs end to end again**, for Rwanda and, for the first time in the browser, Botswana.
  Neither workflow had run past Append rows since 2026-11-20:
  - **Append rows** (0.5.1) lines a table's one column of names up under two of the others' columns where they hold the
    same names, as Botswana's population models do in **id** and **name**; the census had lost its **id**.
  - The example selects the census rows as Append rows names them, "2022 census" (example 04fae26, pinned).
- **Chart** (0.25.2): a panel of zeros no longer labels its axis 0.000000.
- Experiment 209 records the run: Botswana's 0.1, 0.1 and 11.9, and Rwanda's 5.6 from a local copy of GHS-POP.

## 0.172.1 — 2026-11-23

- **Raster input's picker starts at what the step holds** (0.14.1). A GRID3 2025 step's Configure… was titled
  *Population (WorldPop)* and offered WorldPop's newest year, 2026, as was a WorldPop 2025 step's. Found re-running the
  population example. Nothing a step held was changed by it.
- **Dead code removed**, about 500 lines: unused imports, variables and parameters; handlers for Inspector controls
  earlier moves took away; the old Georeferenced map image panel and its wiring; a main-thread extract reader replaced by
  the worker; and the per-browser widget run count, recorded on every run and shown nowhere since the widget catalog
  dropped it on 2026-11-09. A graph limit the Overpass query never read is no longer passed to it. The extract cap of
  122,061 junctions, shown nowhere since 2026-11-11, leaves the caps register; experiment 129 keeps the measurement.

## 0.172.0 — 2026-11-23

- **The Inspector move is done.** Street network (0.14.0) and Reachable junctions (0.6.0) leave the old panel for the
  standard Inspector: one sentence of what the step does, every setting in **Configure…**, and the run's counts in the
  Result. Street network keeps its download, file or extract in Settings. Find health facilities' Inspector (0.4.3) moved
  out of the application's main file. Reachable junctions has a manual page.
- **Retrieve facilities no longer refuses itself.** On a step naming no country, it filled in the study area's country
  and then refused the retrieval, saying the workflow had changed while it ran.
- **Show me how** for Convex hull, Voronoi catchments, Network isochrone, Mean center, Move points in a donut and
  Aggregate points to H3 cells, each ending on what the step makes of its made-up shapes.
- Experiment 225 records Kano at 30 m against 90 m on GRID3's walking surface.

## 0.171.1 — 2026-11-23

- Two tests made fit for CI: the line layer's tests saved pictures to a folder that exists only on the machine they were
  written on, and the georeferencing test's quick drag took longer than the 300 ms hold on a loaded runner.

## 0.171.0 — 2026-11-22

- **Line layer** (0.1.0, experiment 229): routes, tracks and roads read from GPX, KML, KMZ or GeoJSON, or the border two
  study areas share, found where their outlines lie within 500 m of each other. Map draws lines (0.43.0), static and
  interactive.
- **A Map with no study area of its own** places its points against the study areas its polygon layers were read from,
  together (Map 0.42.1), where it stopped asking for one.
- **Hagelloch's peak, made**: a fixed time to the rash joined with the prodrome's last days weighted fits the record best
  of any model, the peak day inside the runs' range (experiment 199).
- **An Apply made while the workflow is running is no longer lost.** A Configure… dialog opened before a run began
  dropped its Apply without a word and closed as if it had applied. It now says the workflow is running and keeps the
  settings until the run is done.
- The Coordinate reference system card points to Table output, where it named the retired Reproject points.

## 0.170.1 — 2026-11-22

- **CI's verify runs two test files at a time**, where it ran one; WebKit's run had come within minutes of its
  75-minute limit (the gating audit, replayed after the Inspector move).
- **A WebKit test made steady:** Hagelloch's who-infected-whom test waits for the reloaded page and blocks the service
  worker, as its neighbours do; it had failed 0.170.0's WebKit verify.

## 0.170.0 — 2026-11-22

- **Rasters on one map** (Map 0.42.0). With nothing arranged, several rasters are now drawn over one frame, as Arrange's
  *One map* always said, static and interactive, on one key per unit; where two overlap, the later is drawn on top and
  the map says how many cells. Panels when Arrange chooses them.
- **Points over rasters.** A point layer wired to a Map with rasters, a single pin included, is drawn over the cells.
- **Manage layers governs a map of rasters:** its order, names, groups and switches; a group is one entry in the
  interactive layer list. The Map's study area is a layer of its own.
- **Configure…'s preview** draws the rasters, where it drew one study area's outline.
- **A series chart's legend** shows each series as a filled square in its colour, as the bar charts' do (Chart 0.25.1).
- **Travel time to care, in the kernel** (experiment 225): least time to the nearest facility over a friction surface,
  checked against the Malaria Atlas Project's own method on Kano to 0.022%; not yet a widget.

## 0.169.0 — 2026-11-22

- **The Inspector move, batch D**: Table output, Polygon layer, Georeferenced map image and Find satellite products now
  each live with their dialogs in a module of their own, as does Sample a raster's dialog for satellite files. Nothing
  they do changed, except:
  - Find satellite products is on the standard Inspector: its name, one sentence of the product chosen, Configure…
    opening the same chooser, and the product's card under Result, where it had its own label field and button.
  - Table output's older Input mode choice is retired; what is connected decides how a table is shown.
  The main file is about 390 lines shorter (8,942).
- **Six process steps on the standard Inspector**: Convex hull, Voronoi catchments, Network isochrone, Mean center, Move
  points in a donut and Aggregate points to H3 cells. Each shows its name, inputs, one sentence of what it does with
  Configure…, and what its last run made: the hull's area and span, the catchments or regions drawn (and the sites that
  reached nothing or were routed off the network), the centre and the points used, the points moved, the cells kept.
  - The UTM zone is set in Configure…, which says which zone the workflow's coordinates suggest, offers it, and says
    how far the chosen one stretches distances. When the two disagree, Settings says so without opening the dialog.
  - Network isochrone takes one travel time or several in one field, so it no longer shows a single time beside the
    several it uses. Its dialog says how far the longest time goes at the stated speed.
  - Apply is held, with the reason, on any setting the run would refuse.
  - Voronoi catchments says that a straight line ignores roads, rivers and travel time. It has a manual page, as do Mean
    center, Move points in a donut and Aggregate points to H3 cells.
- **Summarize points to polygons' Show me how** is redrawn: houses named House 1 to 6, a table of what each holds and
  where it falls, and the two units shaded by their totals at the end, with the house on the shared edge counted in both.
- **A dialog no longer throws when a field it is redrawing still has focus.** A redraw asked for during a redraw now runs
  after it.
- **Reproject points is retired into Table output.** No step computed with its points: every step that measures in
  metres projects for itself and states its zone. A Table now shows point data in metres where asked, as easting and
  northing in a UTM zone, chosen in Configure… with the zone the workflow's coordinates suggest. John Snow's deaths
  example shows the pumps that way, and a saved workflow opens with each Table Reproject fed reading its source in the
  same zone. docs/audits/reproject-retired.md.
- **The Inspector move:** the three sea-level steps are retired, so no batch E; Find health facilities is what is left.

## 0.168.0 — 2026-11-22

- **Stress tests of the table operations, second pass** (TODO 1a): the steps that read a table through other ports, a
  wide read, and 250,000-row tables (Select rows, Total within groups and Relate a column each within 2 seconds here).
  - Cases by period 0.8.0: a blank count is refused, not counted as zero; the dates it cannot read are counted in its
    sentence, with what they held; a range too long to draw names its first and last date.
  - Rate 0.5.0: a denominator of zero gives no rate, with the reason, rather than a refusal about proportions.
  - Deduplicate records 0.4.0: two rows blank in a compared column wait for a person rather than merging. Its
    Inspector and dialog moved out of the application's main file, the first of the Inspector move's batch C.
- **A density surface computed on the graphics card, as a spike** (experiment 225): the same kernel density surface in
  the Rust kernel and in WebGPU, compared cell by cell on four browsers. Not used by any widget yet.

## 0.167.0 — 2026-11-22

- **The order of a pin's form**, Point data 0.14.0: under Add a form field, each field moved up or down; every pin's
  form follows. Experiment 09 is closed.
- **Study design's answers are kept until Apply**, Study design 0.8.0: its paged dialog is the standard one; Cancel, ×
  and Escape ask before discarding answers.
- **206 closed into 228**: its open questions, and the syndromic methods not yet offered, are 228's open items.
- **Stress tests of the table operations** (TODO 1a): six made-up tables, each built around one trap, through eight
  table steps and a chain of them. No step hung, none refused with a programming error, and no missing or unreadable
  value read as zero. Four things changed:
  - A refused run names the step that stopped it: “Group” stopped the workflow.
  - Total within groups 0.7.0 says rows with a blank key, and names differing only in capitals or spaces.
  - Relate a column 0.14.0 counts an empty cell as one of a key's values, rather than relating the other one.
- **Keys proposed from their values**, Relate a column 0.14.0: with nothing chosen to match on, the pair of columns whose
  values link most is proposed, though their names differ ("LGA" and "lga_name"), with how many keys it links; codes
  facing names are said.
- **Columns whose values match**, shown in Relate a column and Append rows 0.5.0: every pair of columns across the
  tables that share values, with the counts, each a button that chooses it (Match on these, Stack under).

## 0.166.0 — 2026-11-22

- **Pins in the field**, Point data 0.13.0 (experiment 09):
  - **Add a pin at my location** and **Move this pin to my location**. Each pin says where its position came from: this
    device with the accuracy it stated, the map, typing, or its photo.
  - A form field can be **required**: a pin lacking it is named, and still saved. A **Date and time** field type.
  - The pins as a **table** in the editor, and markers **coloured by Category** with a legend.
  - **Find a place** by name, through OpenStreetMap's Nominatim, only when Find is pressed. Positions typed in degrees,
    minutes and seconds.
  - A **Basemap** choice in the editor, Esri's satellite imagery on your own key among them. **Undo** before Apply.
  - **Photos** on a pin, up to ten with captions, 2,048 px, the photo's location and camera details not kept. Photos
    go into encrypted backups only.
  - **GPX, KML and KMZ** waypoints import; tracks, routes and shapes are counted and not imported.
  - The editor is now the **standard dialog**: Cancel and Apply where Save Edits was.
- **A study area with no area yet is named** when a run stops for it: "Rwanda" has no area yet.
- **Study areas left out of a map**, Map 0.41.0: a checkbox for each study area a map's polygon layers are made of;
  unchecked, it is not drawn in Results, the preview or the write-up. The pin editor's map has one for each outline.
- **A basemap key that is refused says why**, Map 0.41.0: the provider's status and words, such as CARTO's 403 for a key
  locked to Fieldwork's published address when used on a local server. Before, the map said the provider did not answer.

## 0.165.0 — 2026-11-22

- **Study design on the standard Inspector**: one sentence of the design, what it reports, its period and its unit, then
  Configure…, and the checklist under Result. The period, the unit of analysis and the note moved from the Inspector into
  the dialog's first page, beside the design.
- **The Inspector move, batch B**: Transmission chains, Space-time scan and Study design now live with their dialogs in a
  module of their own; nothing the first two do changed.

## 0.164.0 — 2026-11-22

- **Six Inspectors out of the application's main file**, the first batch of the Inspector move: Cases by period, Rate,
  Select rows by value, Total within groups, Two-by-two and Regression now each live with their dialogs in a module of
  their own. Nothing they do changed; the main file is about 390 lines shorter.

## 0.163.0 — 2026-11-22

- **Show me how for every spatial step.** Sample a raster (at points, or over areas), Keep points inside the area and
  Summarize points to polygons each show what they do on made-up shapes from their Configure…, ending on what the step's
  own function makes of them, as Area around a point, Calculate area, Clip polygons and Join a table to the study area
  already did. A test steps through all seven.
- **Keep points inside the area and Summarize points to polygons on the standard Inspector**: name, inputs, one sentence,
  Configure…, and what the last run said; Summarize offers the arriving points' numeric columns to add up, and has a
  manual page.

## 0.162.1 — 2026-11-21

- **The checks on GitHub run again.** 0.162.0's new validation fixture read the syndromic example from a copy beside the
  repository, which GitHub's runner does not have, so the checks stopped before any browser test ran. It now says the
  example is not there and the rest go on, as every other fixture does.
- **Detect unusual counts' lab check is recorded** as its evidence (check 53), and the lab is pinned at it.
- **A second study area's boundary can be chosen again.** The area dialog, reused for every study area, kept the last one's
  country, units and terms on screen with nothing behind them, so a unit chosen there was refused and the area stayed
  unconfigured (found adding Rwanda after three others). Each opening now starts the picker empty. Study area 0.12.1.
- **Study areas dropped on a Polygon layer each take an input of their own**, a new one added when all are held, up to
  six; no trip to Configure…. Polygon layer 0.8.0.

## 0.162.0 — 2026-11-21

- **Backups are encrypted by default.** Back up offers *This project, encrypted* and *This workflow, encrypted* first:
  a sealed file only the people you choose can open: you, while your identity is open; project members who gave their
  key; anyone whose key you paste (Identity → *Your key for encrypted files*, safe to email); or a passphrase. Import
  opens one with your identity or asks for the passphrase. Plain copies stay, named as readable by anyone with the
  file; *Backed up* says encrypted or not. An identity made before this gains its key the next time it is opened, and
  is given back to keep. Browser storage stays unencrypted. Export as repository is encrypted the same way.
- **Shared projects are encrypted on GitHub by default.** Each file is sealed for the project's members, each with their
  own identity; a member gives their key with This is me, or another member pastes it for them. A member with no key is
  named at the save. Unticking *Encrypted on GitHub* makes a project open, for a worked example. A project shared
  before stays as it is until someone chooses.
- **Figures print the OpenStreetMap copyright address** in their basemap credit, as OpenStreetMap asks of print.
- **Chart draws series together**: several series on one scale in one panel, each with its own mark (bars, a line, a
  dashed line), and a triangle where another series is 1, such as Detect unusual counts' *signal*.
- **Detect unusual counts shows each method's computation**: its statistic against its limit (CUSUM's running sum
  against *h*, EWMA's smoothed count against its widening limit, EARS's count against mean plus *z* standard
  deviations), and the table gains a *limit* measure, so a chart can draw it.
- **Apply ruleset's JSON view lists the arriving columns**: each with its kind and a few values, marked where the
  ruleset declares it; **Add to fields** writes the entry; a declared column that does not arrive is named, with the
  nearest arriving column.
- **The syndromic surveillance example draws its charts**: visits by day per syndrome, gastrointestinal visits against
  the threshold, CUSUM's sum against *h*; and a third workflow, *How do the methods differ?*, runs CUSUM, EWMA and
  EARS C2 on the same days, each drawn as it computes.
- **Checked:** Detect unusual counts in the Validation Lab, in Python (check 53: four series, a seasonal one among them,
  every period the same as numpy's); a JPEG-compressed YCbCr picture GeoTIFF read through terrio, byte for byte as GDAL
  reads it.
- **Select rows reads the values of a step's table after a run**, so it can follow Detect unusual counts and other steps
  whose columns are known only once they run.

## 0.161.0 — 2026-11-21

- **Writing rules as JSON, a guide** in Apply ruleset's manual: the parts of a ruleset, a rule, every comparison, a
  setting in place of a number, keeping two rules apart, rules in stages, and what each problem the editor reports
  means. Its examples are loaded and run by a test.
- **Start from a template** in the JSON view: categories from words, bands from a number, days between two dates against
  a target, one column divided by another; each runs as loaded, on the step's own columns where it can.
- **Colour-keyed JSON**: names bold and blue, text green, numbers brown, true, false and null purple, a problem line
  tinted; every colour meets 4.5:1 in both themes, checked by a test; **Colours** turns them off.
- **A JSON Schema** for rulesets (`schemas/authored-ruleset.schema.json`), named by every downloaded file, so an editor
  such as VS Code offers the parts, kinds and comparisons as they are typed. Written from the editor's own lists.

## 0.160.0 — 2026-11-21

- **A worked example: syndromic surveillance.** 24,328 made-up emergency department visits with a seeded
  gastrointestinal outbreak: chief complaints sorted into syndromes by words, counted by day and syndrome, and each day
  held to a threshold from its own past by CUSUM, which signals from the outbreak's second day. Two sets of syndrome
  definitions to upload and compare, and the truth kept apart to check them against
  ([example-2026-syndromic-surveillance](https://github.com/digital-twin-ph/example-2026-syndromic-surveillance)).
- **Apply ruleset reads words in text**: *contains any of* and *contains none of*, the words separated by commas,
  ignoring capitals, so a chief complaint can be sorted into a syndrome ("N/V/D", "Vomitting x2").
- **The rules as JSON**, beside the Rules view: checked as you type, each problem said in words and placed on its
  line, Apply held until the text is valid; brackets that close themselves; **Upload** and **Download** a ruleset file.

## 0.159.1 — 2026-11-21

- **Tabular data's import dialog no longer stalls on a wide table in Safari.** The crosstab under After is drawn when it
  is opened, not on every change: on the Salmonella study's 82 columns it held WebKit for seconds (0.159.0's checks on
  GitHub, WebKit only).

## 0.159.0 — 2026-11-21

- **Detect unusual counts**, a new step: each period of a table of counts held to a threshold set from the series'
  own past, by EARS C1, C2 or C3, CUSUM or EWMA, one series or one per syndrome or district; the counts and threshold
  drawn in Configure…, and Show me how. Checked against R's surveillance package (experiment 228).
- **A polygon layer of connected study areas' parts.** Polygon layer's third source: each part of up to six study areas,
  with its name, geoBoundaries ID, country and level, one layer across a border (an outbreak in DR Congo, Uganda and
  South Sudan), drawn on Map and joined to a table on the IDs.
- **Point data takes a study area**, optionally: the area to generate points in, offered first, including a Combined
  area of two countries after a run.

## 0.158.0 — 2026-11-21

- **Buffer study area's remaining code is removed.** It was retired in 0.37.0; a saved workflow holding one is still
  refused by name. Its manual page, its run, its default and its tests go; the validation lab's check of it stays as the
  record of what was checked.
- **A long table in a dialog scrolls.** A Before or After table of more than 20 rows shows 20 at a time, its header
  held, in every configuration dialog and in Tabular data's; the previews that showed the first 5 or 12 rows, or
  pages of 6 to 12, show the whole table.
- **Map's key no longer prints its ranges over one another.** Each class is as wide as its range; seven-figure ranges
  go on two lines, the key one line taller.
- **Joining a table to the study area with no column chosen** joins on the column that names each part once. Where
  the table names each part in several rows, as Nigeria's LGAs name their states, the run says the table is finer than
  the study area; it used to stop on *The table has no column ""*.
- **A census table and a study area at different levels are said to be, before any run**, in the join's panel and its
  Configure…, naming the census table at the area's level. Census tables records each table's geoBoundaries level
  (census-tables e688e90).
- **A column of the parts' IDs is joined on the IDs**: Nigeria's five LGA names held by two LGAs each now take their own
  counts.
- **Hagelloch's measles model** (experiment 199): the periods measured from the record; the probabilities fitted to its
  curve, one per class tried; and how infectious each part of the illness is, which the kernel now takes as a weight
  per state (1 unless declared, so every model without weights runs as before). The best fit puts nearly all
  transmission in the prodrome's last days. The record's sharp peak is still not made.
- **Experiment 227:** Sentinel-2 read from ESA's Zarr stores, a point by two byte ranges, checked against Planetary
  Computer at five places. No worked example lies in what the stores hold yet.

## 0.157.0 — 2026-11-21

- **Sierra Leone, Malawi and Kenya by level, with the map's names.** Census tables offers Sierra Leone's 14 districts
  and its 164 chiefdoms and areas, Malawi's 28 districts with the city each holds added in, and Kenya's 47 counties
  summed from its sub-counties, each unit beside the name and ID geoBoundaries gives it. Malawi and Kenya are also
  offered as printed. Brazil is still offered as printed only.
- **A data dictionary chosen after its table** proposes the values again: the columns it gives a unit.
- **Show me how draws its shapes again.** The spatial walkthroughs (Area around a point, Buffer study area, Calculate
  area, Clip polygons, Join a table to the study area) drew every shape black: their styles were never written. Each kind
  now looks as its key says, and the key is 16 px.
- **Show me how for Join shows both tables.** The study area's parts and the table joined to them stand beside the
  drawing, each row marked with what happened to it. Show me how is in the Configure… dialog for Join and Clip
  polygons, as for every other step; Clip polygons' dialog says there is nothing to set.
- **Buffer study area, retired in 0.37.0, is no longer standardized:** 0.154.0 gave it an Inspector and a walkthrough
  that no workflow could reach.

## 0.156.0 — 2026-11-21

- **Nigeria's census by state or by LGA, with the map's names.** Census tables offers Nigeria as two tables, its 37
  states and its 774 LGAs, each unit beside the name and ID geoBoundaries gives it: "JIGAWA STATE" is "Jigawa", and the
  31 LGAs the two sources spell differently are paired. A column the data dictionary gives no unit, such as the page a
  row was printed on, is now proposed as a key rather than a value.

- **Tide gauges chosen on the map.** Click a country's outline, or one of its gauges for an island too small to have one,
  or choose it from a short list; the map closes in on it, and the line beneath offers to read its index. The long list
  of countries beneath the map is gone.
- **DHIS2 says what is missing.** An empty or partial server address is named, where it was "Invalid URL". Connect reads
  the tokens again, each listed with the address it is for, and a token for another address is named. The Credentials
  manual's token steps now say browser context, GET only, allowed referrers left empty.
- **Delete removes a selected connection** every time; on 0.155.0 it could do nothing while the connection was selected.
- **The live services checked weekly.** A workflow on GitHub runs the browser tests against the live services every
  Sunday and on demand, and opens an issue naming any test that fails. Pushes were already checked live by verify,
  which has no recorded copies; this covers the weeks a service changes and nothing is pushed. It also checks the
  sentences of the four workflows that read satellite files from Planetary Computer, which the local gate now leaves
  to it: the gate's sentence check went from 5 min 38 s to 21 s, with no outside request.
- **Join a table to the study area on the standard.** Every setting is in Configure…, with the table and the study
  area's parts Before and each part's value After, drawn as the choices change. The column naming the most parts is
  proposed where none is chosen, and the panel says before a run when none is, where a run used to stop on an empty
  column name. Show me how walks three made-up parts and a table through the matching chosen.
- **Comparison map retired into Map and a Table.** The geoprivacy example's comparison is now a Map of the original and
  moved points, both mean centres and the pumps, and a Table of the distances Compare point sets measures: how far the
  mean centre moved, each centre to its nearest pump, and how far a point moved, least, median and most. The
  representative donuts are given up; the caveat is in Compare point sets' manual. A saved workflow holding one opens
  rewritten. A Mean center now connects to a point layer as one point. Compare point sets moves to the standard.
  docs/audits/comparison-map-retired.md.
- **A study area's parts, by name.** An area acquired as administrative units says how many parts it holds, and View the
  parts lists each one's name and id.

## 0.155.0 — 2026-11-20

- **Tide gauges in Tabular data.** A fourth tab: the 26 coastal countries in coastal-sea-level over a map of their 131
  gauges, filled where PSMSL computes a trend, drawn with no network. Choosing a country reads its index of its gauges,
  one row per station, with the shared data dictionary, checked against what this version names. An index, not the
  records, which are at PSMSL and UHSLC. Its manual section shows what a gauge measures with the datum diagram; a manual
  page can now carry a diagram from the project's images. A column named *id* or ending in *_id* is a key in a wide read.
  Tabular data 0.14.0.
- **Boundaries Fieldwork holds are read from there first.** The study area picker reads a level held in the boundaries
  repository, the worked examples' ten (DR Congo's provinces and territories among them), pinned and checked by digest,
  and keeps it on this device, so choosing it again needs no network; geoBoundaries is asked for any other level, and
  when a held one cannot be read. Study area 0.11.0.
- **DHIS2 in Tabular data.** A fifth tab reads a DHIS2 server's analytics with a personal access token from Credentials:
  find data elements and indicators by name, choose the unit level and periods, and the table arrives long with a
  dictionary of its columns; the step keeps the server, the request and when it was read. The server must list this
  page's address in its CORS allowlist. Tried against DHIS2 2.41.11 with Sierra Leone's demonstration database, run in
  Docker on this computer. Credentials accept plain `http` for a server on this computer's loopback only.
- **A drag that starts on a connection pans the canvas.** Every connection blocked panning, so the canvas stood still
  under the pointer; a click on a connection still selects it.
- **What a boundary level holds.** Study area's Check this level says the level's own name where geoBoundaries states
  one, and its units beside each level of the country's census in Census tables: Malawi's 32 ADM2 units are its 28
  districts and 4 cities; where no census level has as many, it says to check what the level holds first.
- **Five more countries in Census tables**, curated with stated provenance: Brazil 2022 (5,570 municipalities, IBGE's
  first results), Kenya 2019 (349 sub-counties by sex), Malawi 2018 (districts and cities by sex), Nigeria 2006 (774 LGAs
  by sex, the latest census) and Sierra Leone 2015 (14 districts and 164 chiefdoms by sex). Each states the copy read,
  its terms as found and every check; Kenya's and Malawi's copies are from HDX, under HDX's labels.
- **Tabular data's long reads.** A long read can name its value, so DR Congo's census read long is *population* beside
  three models, not *total*; it reopens with the value column and keys it was saved with. **After** shows the rows as
  stored, then the crosstab. The column a wide read makes for the variables' names says so.
- **TODO**: the threads 0.154.0 left, and where the list's items stand after it.

## 0.154.0 — 2026-11-20

- **What a workflow already states is carried, not typed again.** A DR Congo workflow copied from Botswana's met, one
  after another, a census unit typed by hand, names keyed in another spelling, a column stacked under the wrong name, and
  charts still reading "Botswana", "by district" and "Census 2022". Now:
  - **Words from the workflow in figure text.** A Chart's or Map's title, subtitle, axis titles and source note, and
    Append rows' labels, may say {country}, {units}, {unit} or {census}, filled from the study area and the census read;
    what the workflow does not state is written as not stated, never guessed. Chart 0.24.0, Map 0.38.0. The population
    example's titles now use them.
  - **A study area states what its units are called**, beside its countries, and an edit on the map keeps both. Study
    area 0.10.0.
  - **A complete name match is lined up without asking.** Append rows stacks a table whose every name matches the
    others' column under it, and says so; a partial match still asks. "persons" and "people" are one unit.
  - **The unit comes from the data dictionary** where it states one. Tabular data 0.13.0.
  - **A copy of a workflow leaves its figures' subtitles to be written again**, with its study area's countries and unit
    name: a subtitle is the original's finding.
- **The population example meets what a hand-built workflow meets.** It read census files prepared to fit its map, so it
  never met a census in the statistics office's own spelling. Its census steps now read Census tables, as anyone's would:
  each country's districts with the name geoBoundaries gives each (8 of Botswana's 28 spelled differently), read wide
  with the total named *population* and its unit from the dictionary, lined up under the models' `name` by Append rows by
  itself; its titles say {country} and {unit}, and its census label {census}. A new check opens it from its pin and
  checks all this without the raster downloads; running it end to end still needs them.
- **Census tables in today's units.** DR Congo's only census, of 1984, counted regions that match no map today. It is
  offered summed to the 26 provinces of 2015, with each province's name as geoBoundaries spells it; the counts as
  printed are linked. How each 1984 unit was placed, and what that does not establish, are in census-tables. Rwanda's
  and Botswana's districts are offered the same way, each with geoBoundaries' name for it.
- **Append rows lines its tables' columns up in a grid.** One row per column of the stacked table, the column of each
  table filling it or none, each changeable, with every table before and the stack after. A table holding the others'
  names under a column of its own is refused, naming the column to stack it under, and the name most tables use is
  offered whatever the order of the inputs: DR Congo's census `province` beside three models' `name` had been stacked
  into two columns, and every later step found no names for the census. A run stopped there keeps the tables reaching
  it, so the columns can be lined up without a finished run.
  A table whose value column or unit differs is named, with where to change it. Append rows 0.4.0.
- **Sample a raster's unit reaches its table**, so a census stating "people" stacks beside it; the population
  example's census steps now state "people" too. Sample a raster 0.9.0.
- **Tabular data keeps a step's choices for its own table.** Given another table, a reopened step starts from that
  table's defaults; a refused read shows no table beside the refusal; a table from an address reopens read; one value
  column read wide is advice, not a refusal; the data dictionary picker is under Your file only. Tabular data 0.13.0.
- **Relate says what each table holds when nothing matches.** Relate 0.13.2.
- **GHS-POP over a large country is streamed, not refused**, by file or by address: its 12.3 GB global file over DR
  Congo's provinces (517,885,446 cells) is applied in about a minute and a half, most of it taking the file's digest.
  A streamed file is chosen again from the run's stop message, and remembered in Chrome and Edge. Configure… always
  opens. Raster input 0.14.0.
- **DR Congo's 26 provinces no longer freeze the study area.** Choosing them, applying them and reopening the dialog
  each took 5 to 7 seconds, long enough for Chrome to call the page unresponsive; each now takes about a second.
  Study area 0.10.0.
- **A receipt names a shape instead of writing it out.** It gives the GeoJSON's format and SHA-256, which anyone
  holding the project can recompute; DR Congo's provinces were 4.3 MB of text in every receipt that used them. Study
  area, Clip raster 1.3.0, Map 0.38.0 and the four area steps below.
- **Area around a point, Buffer study area, Calculate area and Clip polygons are on the standard Inspector**, each
  with Show me how it works drawn on made-up shapes, and each with a manual page. Area around a point 0.2.0, Buffer
  study area 1.1.0, Calculate area 0.2.0, Clip polygons 0.2.0.
- **A click on a connection selects it**, where it removed it. The not-ready message names the step and follows what
  is still missing. Opening a project or workflow says so while it loads, and two choices made quickly open the last.
- **Dive deeper stays on the standard Inspector**: a step moved to it had lost the link to its validation notebook.
- **Inspectors out of app.ts**: Tabular data, Append rows, Relate, Raster input, Clip raster, Sample a raster, Study
  area and the four area steps, each in its own module.

## 0.153.0 — 2026-11-20

- **Tabular data: where the table comes from, as tabs.** **Your file**, **From an address** (until now *Or fetch from
  a URL*) and **Census tables**, new. Census tables lists the countries in the census-tables repository, each with its
  census, its publisher, its terms and when it is next reviewed; choosing one reads its counts with its data dictionary,
  checked against what this version names. Botswana (2022), DR Congo (1984) and Rwanda (2022) to begin with.

## 0.152.0 — 2026-11-20

- **A save to GitHub reminds you to say who you are, and is never refused for it.** After saving, if the project does
  not name you yet, the answer says so and points to People. GitHub already records who saved; the project's own
  record of you is your name, ORCID iD and affiliation, signed with your identity file.
- **This is me is on your row under People** whenever Fieldwork knows your GitHub login. It was hidden until you had
  chosen a role and opened your identity file; now it asks for the role, then opens the identity file.
- **Shared through GitHub has a manual**, from a button at the top of the section: sharing, saving, getting the
  latest, saying who you are, roles and discussions.
- **Rwanda can be a study area**: it was refused with "Interior rings must not contain one another", because two holes
  in its outline meet and the check read a corner on one's edge as inside it. Study area 0.9.4.
- **An ORCID iD can be added to an identity file later**, under Identity's *Change your avatar, ORCID iD or
  affiliations*, keeping the same key. It could be given only when the file was made, and a new file means a new key.
- **A slide deck on browser-based applications** is in `docs/presentations/`, the source of the published deck.
- **Maps of up to 250,000 points, drawn in seconds.** A map, a table of points and Point data took at most 2,000
  records, a number nobody had measured; files of points, at most 5 MB. Both are lifted to the table's limits,
  250,000 records and 40 MB, which the static figure and the table reached when measured. 50,000 points now draw in
  2.7 s on a static figure (74 s before) and 5.8 s on an interactive map (155 s before), whose large layers are drawn
  by the graphics card: 250,000 in 24 s. Marks of a shape other than a circle are drawn as shapes up to 100,000, and
  as circles past that, which the map says. Offline, or without WebGL, large layers are drawn as circles. Map 0.37.0,
  Table 0.13.0, Point data 0.11.0, Reproject points 0.3.0; times in Map's manual, under History.
- **Map's Inspector and Configure dialog are in their own module**, out of `app.ts`, with nothing on screen changed.
- **A raster too large to keep is streamed.** GHS-POP over DR Congo, 4.2 GB of 8-byte cells, was refused. A window past
  what a tab holds now keeps a copy in blocks for maps (summed for counts, averaged for values), and Sample a raster
  reads the full cells from the source a strip at a time, added up in the Rust kernel, each area's median found
  exactly. On DR Congo (measured in Node.js, not yet in a tab): the kept copy 6.3 s, 240 districts with their medians
  20.7 s, 1.2 GB at most. A file on this computer is chosen again in each new session. Raster input 0.13.0, Sample a raster 0.8.0, Clip raster 1.2.1.
- **Credentials and an open identity stay unlocked for 15 minutes without use**, up from 10. One setting governs both.
- **A large table no longer stalls the Tabular data dialog.** Ticking a key column on 250,000 rows took over an hour;
  it now takes about half a second. Rows repeating a key were grouped by copying the group at every row (the same
  pattern, fixed in nine other places, also slowed Deduplicate table, Apply ruleset's groups and the spelling match),
  and a table drew every row on the page; it now shows 200 at a time. Tabular data 0.11.1, Table 0.13.1.

## 0.151.2 — 2026-11-19

- **Relate's walkthrough checks every row before it stops**, as Relate does, marks each problem where it is, and ends on
  Relate's own words: with nothing decided, it names Epsilon's two rows, not Delta. It had stopped at the first problem.
- **A country's outline is drawn on a map**: DR Congo at the first level, 26 provinces and 194,009 vertices, drew a blank
  map, because the figure's frame passed every vertex at once to a function that takes about 100,000. A map that cannot
  be drawn now says why where it would be. Map 0.36.3.
- **CI's template test** asks for the population example's workflows only where that example is checked out.
- **The release gate runs four browser test files at once**: about 21 minutes instead of 45, measured (gating audit).
- **The Credentials manual says where GitHub's Resource owner is, and what goes wrong without it**: it starts as your
  own name, and left so, the project's repository never appears when choosing it ("No repositories found").
- **The Credentials manual has a section for an organization's owner**: approving a member's token, what to check
  before approving, and how to revoke one later.
- **The Credentials dialog's manual is a button you can't miss**: "Read the manual for Credentials", with a book's
  mark, bold and outlined, where a line of plain text was.

## 0.151.1 — 2026-11-19

- **A template of a workflow holding a raster can be made again**: making one stopped with "Invalid retained raster
  asset or metadata", so the population example's workflows could not be taken as templates for another country. A
  template now leaves the raster out, as a new Raster input starts.
- **The Brazil example reads real satellite files**: since 2026-11-07 its project carried the made-up satellite search
  a test uses, so its temperature workflows stopped on a file that does not exist. It is re-exported from a live run.
  An example can no longer be exported from a stubbed run, and a test fails if any example holds a stub's file.
- **A satellite search of more than a month no longer fails on the catalog's second page**: Planetary Computer timed
  out on it, and the search said only that the catalog could not be reached. It now searches a month at a time, keeps
  each item once and tries a failed request twice more: a year of MODIS over Rio de Janeiro state in 12 requests and
  five seconds. Search a satellite catalog 0.5.0, on the standard Inspector, its code out of `app.ts`, the first widget
  moved so.
- **The interactive map's key names what is drawn**: rings are keyed as rings, as the figure's key already did; it showed
  filled squares over a red ring, blue rings and orange discs on Hagelloch's clusters. Map 0.36.2.
- **Show me how it works keeps your words with your data**: Relate's walkthrough wrote the name you give unmatched rows
  (Hagelloch's "no infector recorded") into its made-up supplier column, and Append rows wrote your source labels onto
  its made-up weeks. Both follow your choice and use names of their own. Relate 0.13.1, Append rows 0.3.1.
- **A walkthrough ends where the step stops**: Relate's went on after a stop and kept "the result so far", though the
  step passes nothing on when it stops. It now ends there, says no table comes out, and says what the other choice would
  do. A stopped row is readable: a light tint, the text dark.
- **The Run button is never unreadable**: for a moment after it was enabled, its text turned white before its
  background had darkened. Primary buttons now change state at once.
- **The Brazil and NYC examples are pinned to their new commits**: Brazil's project re-exported from a live run (37.7
  minutes, real MODIS files), and both manuals wait for the satellite search to answer.
- **The gating audit** (`docs/audits/gating-audit.md`): what the release gate caught over 37 gates, why choosing tests
  by the files changed would save about 5 minutes in 38, and what would remove most red gates instead.

## 0.151.0 — 2026-11-19

- **Show me how it works**: Relate, Append rows, Select rows and Total within groups each step through a made-up example
  from their Configure… dialog, with the choices made there before they are applied. Back, Step and Play; it never
  starts by itself, and nothing moves where reduced motion is asked for. Rows are marked in words and by shape, never
  by colour alone. The last step is the table the step itself makes from the same rows, or the words it stops with
  (experiment 223). Relate 0.13.0, Append rows 0.3.0, Select rows by value 0.5.0, Total within groups 0.6.0.
- **Each example shows what is easy to get wrong**: a district spelled with a full stop in one table and not the
  other; a key the second table lacks, or has twice; a column one table lacks, empty and not zero; an empty cell kept
  by leaving a value out but set aside by keeping values; a group whose total is unknown because one cell is empty.

## 0.150.0 — 2026-11-19

- **A draft attaches what it cannot print**: a table of more than 50 rows, such as a line list, is attached as a CSV
  file, with a line in its place naming it, its rows and its file. **Download the attached files** gives them in one
  zip. MERS as a WHO-style sit rep goes from 29 printed pages to 20.
- **The sit reps, the surveillance summary and the full report have an annex file**: their equations and the tables
  an input reads go to `annex.html` in the zip, and one line in the draft says what it holds. The publication and the
  ECDC-style report keep theirs printed.
- **Rows fetched from elsewhere are never attached**: where a workflow's table was fetched, as NYC's is from Zenodo,
  the draft names where it came from and writes no file.
- **No format is named after MMWR**: "Report, MMWR style" is now *Full report, with a three-question summary*, its
  kicker *Report*; "Surveillance summary, MMWR style" is *Surveillance summary*. The colophon still cites the paper
  each follows.
- **Nothing printed empty or cut off**: a heading over a part not yet written does not print, tables wrap at the
  margin, table text is dark on white, and a number's heading stands over its numbers. The date under the title says
  *Drafted*.
- **Findings about the data are not the study's limitations**: columns with no stated meaning and unresolved data
  quality findings are stated once, under Methods or the data notes. A format with data notes names its sources there
  and not again under references.
- **No instructions in figures**: a map's and a chart's default source line no longer ends "See N3 & evidence for
  method."; a two-by-two's "Connect a study design…" stays in the application. Map 0.36.1, Chart 0.23.1, Two-by-two
  table 0.8.2.
- **The target outputs audit** (`docs/audits/target-outputs-audit.md`) compares South London as a publication, MERS
  as a sit rep and NYC as a full report with the documents they follow. Its basemap finding was withdrawn: the
  drafts were printed with the browser tests' blank tiles.
- **The Credentials manual says an Esri key is used under your own agreement with Esri**, and Map is named as what
  reads CARTO and Esri keys.

## 0.149.0 — 2026-11-19

- **NDVI and EVI from MODIS, over areas and at points**: Sample a raster reads the 16-day, 250 m vegetation indices on
  Planetary Computer, as it reads land surface temperature. The default keeps cells whose pixel reliability is good or
  marginal, as the file's own legend describes them; *good data only* is the alternative. Over Rio de Janeiro's 92
  municipalities in February 2024 its NDVI follows the Brazil example's own (correlation 0.949) and runs 0.04 higher on
  average; which is nearer the truth is not established. Sample a raster 0.7.0.
- **The files' scale factor is read for what it means**: vegetation's files say 10000, a divisor, where temperature's
  say 0.02, a multiplier. Each product states which, and a file that says otherwise stops the run.
- **Clip raster has the standard Inspector**: Name, Inputs, Settings with Configure…, Result. Which cells are kept, the
  margin and whose boundary are set in Configure… and saved on Apply; Result says how many cells the last run kept.
  Clip raster 1.2.0, with a manual page of its own.
- **Corrected wording**: the user guide named a Restore example button that no longer exists, and said resetting can
  be undone; it cannot. Raster input's canvas card and the clip boundary's map named controls that had been renamed.

## 0.148.0 — 2026-11-18

- **CARTO and Esri basemaps on your own key** (experiment 222). With a CARTO or Esri key in your credentials, unlocked,
  an interactive map offers CARTO Positron, Voyager and Dark Matter, or Esri satellite imagery, streets and outdoor.
  The project keeps the style's name, never the key; locked or without a key, the map shows OpenStreetMap and says
  why. Figures keep OpenStreetMap until each provider's terms on exported images are read. Map 0.36.0.
- **The Credentials manual says how to get each key**: a CARTO key by email, an Esri key in seven screens, each locked
  to Fieldwork's address.
- **Marks are named over a basemap too**: up to five, from their records' names. Oswego's point reads *Lycoming United
  Methodist Church* over its tiles.
- **A figure whose basemap was not drawn no longer credits it** in its sources line.
- **The first raster read on a device says the raster engine is being fetched**, about 6 MB, once.
- **From a template… is grouped by project**, the open project's workflows first, so a workflow's project is plain.
- **The library's "Your data stays here" panel is gone**, with its Restore example button, which restored without
  asking. Reset example, in the bar above, asks first.

## 0.147.0 — 2026-11-18

- **terrio is Fieldwork's raster engine** (experiment 221): it decodes every GeoTIFF in Raster input, Georeferenced
  map image and Sample satellite files, where geotiff.js did. Fieldwork still reads the header and makes its own checks
  first. On WorldPop and GHS-POP windows the cells and metadata are the same, value for value, and reading is 2 to 9
  times faster. geotiff.js is now used only in tests, to check terrio against.
- **The engine is fetched the first time a raster is read**: 16 MB, 6.1 MB as sent. It is kept on the device, so
  rasters read offline afterwards; a project without a raster never fetches it.

## 0.146.0 — 2026-11-18

- **An inset never covers what the map represents**: its boundary, its marks or its north arrow. A corner chosen is used
  where it is clear; otherwise the nearest clear place, or a band below the map. A boundary around the whole map is its
  background. MERS's circle moves into the Yellow Sea; Oswego's overview stays in its corner. Map 0.35.0.
- **A map with no basemap says so**, adds a scale bar and names up to five marks: Oswego's dot is the church, 500 m
  across, when the tiles cannot be read.
- **Coordinates written in degrees, minutes and seconds are read**, in a CSV of points and in points from a table:
  `05° 56' 00" S` becomes −5.9333. The column keeps its text. Values with no hemisphere are counted and said; a value
  that cannot be read leaves its record without a position, where a CSV used to be refused.
- **Running the project's workflows from Notes no longer counts a workflow as run when one of its steps could not
  finish**: it says which, and does not say the write-up holds the whole project.
- **The NYC test no longer depends on a live satellite service by default**: the part that reads 19 Sentinel-5P files
  runs when asked (`FIELDWORK_LIVE_SATELLITE=1`), after taking from 52 seconds to over six minutes on the same code.

## 0.145.0 — 2026-11-18

- **A focus inset is a third of the figure by default, and never more than 40% of the map's shorter side**; Configure…
  says so beside *Its size*. MERS's inset is a third, re-pinned.
- **A focus inset is named with another workflow open**: the figure in Notes reads the study area from the map's own
  workflow. Map 0.34.1.

## 0.144.0 — 2026-11-18

- **A notes audit, on request and per target**: how many parts are written, as a number and a bar; each part written,
  planned or empty, with the length it asks for and, where it is in words or sentences, whether the writing is short,
  within or long; planned and unwritten, written and unplanned, and notes the target does not use; objectives, figures
  and references. It never stops a draft.
- **The plan's shells and links**: a part lists the tables, charts and maps it will show, each marked when made;
  **Start a note from this** copies a part into a note that keeps the link; the plan counts parts with notes and no plan.
- **Draft buttons follow the targets**: one per target chosen, opening as that target; a plain Draft when none is.
  *Draft as* lists the targets first.
- **Insets by shape**: the focus inset is a circle, the overview inset a square, each named from the study area's
  boundary record. MERS's focus reads *Gyeonggi*. Map 0.34.0.
- **The identity locks after 10 minutes without its own use**: working in its dialog, or signing.
- **The research on the response to measles in Württemberg, 1861**, is in `docs/research/`.

## 0.143.0 — 2026-11-18

- **Notes shows the project's plan** above the outline: one part per slot of what it is writing towards, each written
  before the analysis, marked complete with a dated version of every part, and never part of any product. The
  objectives note is the plan's objectives part. A dropped target's written parts are kept.
- **Credentials say how many keys are unlocked**, and an empty new collection says *new, empty* instead of *unlocked*.
- **Credentials lock after 10 minutes without their own use**: working in their dialog, or a key read for a request.
  Until now any click anywhere in Fieldwork kept them open. The lock warning's *Keep them open* still keeps them open.

## 0.142.0 — 2026-11-18

- **A disease model can be run under a response scenario**: how cases are detected (a daily chance of notice, in a
  state or on a network while it meets), how soon detection is notified, and each action with its start and its effect
  on a contact network, with a calendar of the days each network meets. Each run dates detection, notification and
  each action, and is scored against 7-1-7. A model with no response runs exactly as before.
- **A network can carry only some infectious states**: Hagelloch's measles now has a prodrome and a rash, and a child
  with the rash is kept home from school, as in 1861.
- **Four response scenarios for Hagelloch**: as in 1861, the school closed from the first day, 7-1-7 met, 7-1-7 missed.
  Experiment 220 records the result: meeting 7-1-7 slows the outbreak more than it shrinks it.
- **The glossary defines model structure, parameter set and response scenario.**
- **Hagelloch's note on what is not established says the 27% school closure traces to no source**: Groendyke and
  colleagues simulated a closure, and Aaby and colleagues mention none.

## 0.141.0 — 2026-11-18

- **Hagelloch's write-up carries seven notes by its author** on how the outbreak was met in 1861: the village and its
  care, how Pfeilsticker found the cases, a school that stayed open, what else was done, whether measles was reportable,
  the outbreak against 7-1-7, and what this does not establish. Each cites its works, and the publication lists them.
- **A work cited by a note and declared by an input is one reference**, cited by both, where it was listed twice.
- **Pfeilsticker's thesis is cited with its own spelling**, umlauts included.

## 0.140.0 — 2026-11-18

- **Map shades a raster by its unit.** A raster whose unit is a count per cell, such as *people per pixel*, is shown per
  km² in yellow to red, as before; any other unit, such as *NDVI* or *metres*, as its value in viridis, below zero
  included. Rasters in panels share a scale only when they share a unit, each scale with its own key. One raster on a
  map follows the same rule, keyed with each class's range, where it was a green stretch keyed "Relative cell value".
- **Raster panels in Map's Configure…**: what each cell shows, the colours, and quantiles or equal steps.
- **GHS-POP's file is recognised**, its unit *people per pixel*, and a file read by its address is recognised as one chosen
  from disk is.
- **Raster input's Inspector is the standard one.** Reading a kept window again, its record and **Download GeoTIFF** are in
  **Configure…**; the Result line says when the window is not on this device.
- **A declared disease course may branch** (experiment 220): recover or die, fast or slow latency, each branch's share a
  parameter. Measles is unchanged run for run; an Ebola-shaped course agrees with Starsim 4.0's Ebola on infections,
  deaths and safe burials.

## 0.139.0 — 2026-11-17

- **A disease model declared as data, in the kernel (experiment 220).** A model structure says the states, how an
  infection happens, the course that follows and the contact networks; a parameter set gives its values, each with the
  evidence it rests on. Measles declared this way gives what measles written by hand gives, run for run, over 500
  seeds. Nothing of it is in the application's interface yet.
- **Measles' periods from CDC's Pink Book**: 10 days infected and not yet infectious, 9 days infectious, each derived
  with its working. With them, the declared model agrees with Starsim 3.7.4 over 500 runs on Hagelloch's 188 children.
- **Experiment 220** records the Gaborone TB and North Kivu–Ituri Ebola models as inventoried, the research on
  declaring models with evidence, the trainee's five steps, and how far each value's evidence travelled.
- **A WebKit test race fixed**: a pin's name is typed once the pin form has settled after a change of mode.

## 0.138.0 — 2026-11-17

- **DR Congo whole at 100 m.** Raster input keeps a window of up to 518.9 million cells and 2.1 GB, raised from 166.4
  million and 1.1 GB, measured on WorldPop over DR Congo: Apply 75 s at 2.6 GB, a run at 2.7 GB, a run again at 3.0 GB,
  in Chromium on a Mac. Not yet tried on Windows.
- **A raster window is held once, not three or four times.** It is read straight into the file it is saved as; its
  stored parts are read back one at a time; its header is read from its bytes; and the last run's raster is let go when
  the next run starts. Nigeria's Apply fell from 2.1 to 2.3 GB to 1.6 GB, and a run pressed again from 3.0 to 3.6 GB to
  at most 2.2 GB.
- **A refusal for too many TIFF blocks names the real limit**, not a 512 MB budget retired in October.
- **The Credentials dialog has a manual**: how to make a GitHub token for one repository and fill in the form. Detached,
  it stays beside the form.

## 0.137.0 — 2026-11-17

- **One less copy of a raster window while saving and showing it.** The digest of a saved window over 64 MB is taken
  over the bytes in place, not a copy; on Nigeria the step's peak fell from 2.33 to 1.71 GB, at about 2.5 s more.
  Map shares a raster's cells with Raster input instead of copying them. The peak of a whole Apply or run is within
  the spread between runs: not shown to be lower.
- **The accessibility scan and the toast contrast test measure a toast after its fade**, not halfway through it.
- **The Map image dialog's image pane scrolls by keyboard**: press Tab to reach it, then the arrow keys. The scan,
  waiting longer, found it scrollable and out of reach.
- **Experiment 199:** Aaby, Thoma and Dietz (2022) is subscription only; its abstract counts 187 cases. The source table
  says what was read and what was not.

## 0.136.0 — 2026-11-17

- **Nigeria whole at 100 m.** Raster input keeps a window of up to 166.4 million cells, raised from 123.3 million and
  measured on WorldPop over Nigeria: the dialog and a run of Study area, Raster input and Map. A window of more than
  1.1 GB is still refused, so GHS-POP over Nigeria, at twice the bytes, is not admitted. DR Congo whole is refused:
  measured, it is read but cannot yet be saved.
- **Boundaries in the side-by-side panels follow their borders.** Outlines were thinned to every so many points, which
  drew Botswana's districts as straight lines across the country. They are now simplified by shape, each border kept
  within about half a drawn pixel, and small areas are no longer dropped.
- **An agent-based model in the kernel, not yet in the application.** The spike for experiment 199: measles in
  Hagelloch's 188 children over their households, school classes and village, a day at a time from a recorded seed.
  The same seed gives the same table natively and in WebAssembly, and 500 runs agree with Starsim 3.7.4 within their
  run-to-run spread.

## 0.135.0 — 2026-11-17

- **A large raster no longer kills the tab after a run.** The line under the map saying how many cells hold a value
  copied every cell to count them, past what one tab may hold: Botswana's WorldPop window, 123 million cells, wired to
  a Map died just after the run, in Chrome and Edge on Windows and on the Mac. They are now counted without a copy, and
  only cells holding a value are counted; no-data cells were counted too.
- **A run no longer waits for ever on a stored file.** A large file kept in this browser is read back in parts; if the
  browser failed a part or ended the read, the run waited without end and without a word. It now stops and says what
  failed, with what to do.
- **The empty canvas knows when a project is open.** Just after Create project it offered Create a project again. In a
  project of your own it now asks for the study area, step 2 of 2; either way it offers a built-in project or a worked
  example to look at first. The line about the 1854 outbreak is gone.

## 0.134.0 — 2026-11-17

- **Less memory for a large raster.** A raster window is drawn on the maps at no more than 2,048 pixels a side, each
  pixel the mean of the cells it covers, and the caption says so; it was drawn one pixel a cell, about 11,000 a side
  for Botswana's WorldPop, for a map 850 pixels wide. Reading a window fills one array instead of three, and saving it
  no longer copies the cells first. The cells and every total computed from them are unchanged. Found when Chrome on
  Windows ran out of memory on the Botswana WorldPop workflow.
- **Load the updated example waits for the run.** A copy that runs itself on opening offered the button while the run
  was going, and a press did nothing. The button is now unavailable until the run finishes, and says so.
- **Tests:** the dark-theme contrast check waits for fades to finish before measuring.

## 0.133.0 — 2026-11-17

- **A remote raster read survives a dropped connection.** Raster input reads a file at a URL in about twenty parts; a
  part whose connection drops is now tried again, up to four times. If it stays down, the dialog says where the read
  stopped, and **Apply** again carries on from there instead of starting over. Found reading GHS-POP over Botswana in
  Edge, which stopped at 37% with "Failed to fetch".
- **Tests:** the accessibility scan waits for fades to finish before measuring contrast; it had measured a button and
  a message halfway through their fade.

## 0.132.0 — 2026-11-17

- **A project shared through GitHub.** New project now offers two paths: **New local project**, or **Open shared
  GitHub project**, the second only while Credentials are unlocked. Each has **Import project from backup**. A shared
  project lists one row per GitHub token, for the repository the token names; **Check it**, then **Load the
  project**, whether the repository already holds one or is new from the project template. In **This project**:
  - **Save to the repository** sends the project as one commit, with a line you write. It is never forced over
    someone else's save.
  - **Get the latest** merges file by file: what is only here is kept, what changed on GitHub comes in, and a
    workflow changed on both is your choice.
  - **Check GitHub** says what changed on each side and lists the latest discussions. **Start a discussion** posts one.
  - **People** shows who has access on GitHub and each person's project role (lead author, co-author, reviewer),
    saved in the project.
  - Shared projects are grouped in the Project list. A workflow's file in the repository no longer carries this
    computer's internal keys (`projectId`, `workflowKey`), so a save does not rewrite every workflow.
- **Who you are, with your organisations.** The identity file holds affiliations, each with its ROR ID, found on ROR
  by name or checked by its checksum. **This is me** signs your name, ORCID iD and affiliations into the project's
  People, so they reach the other authors with the next save. Nobody can enter them for you.
- **Unlocked through a reload.** Identity and credentials stay unlocked across a reload, kept encrypted in this
  browser, and lock after 10 minutes without use (was 15) or at Lock. A minute before, a warning says so, with **Keep
  them open**. While unlocked, a script on this page could use them; that was your choice, recorded in experiment
  218.
- **Credentials.** The Credentials button shows a padlock and a tint while unlocked. A label left empty is the
  reference. A GitHub credential can name the repository it is for.
- **Smaller things.** A pencil beside the workflow's title says it can be renamed.
- **The project ontology.** `fw:Project`, `fw:ProjectRole` (lead author, co-author, reviewer),
  `fw:ProjectMembership` and `fw:minimumRepositoryRole`, built on the W3C Organization Ontology.
- **Open science inventory.** A running list of what Fieldwork has and lacks: `docs/audits/open-science-inventory.md`.
- **Tests and CI.** The six worked examples' accessibility scans run on Chromium only, so CI's WebKit run fits its
  75 minutes.

- **Validation limits.** Everything shared through GitHub is tested against a GitHub kept in memory, on Chromium.
  Against the real GitHub, the practitioner has run the read-only check, posted one discussion and loaded a project.
  No save, no second author and no merge have run there yet. That a fine-grained token lists only its own repository
  was expected and proved wrong: it listed 86, which is why a credential now names its repository.

## 0.131.0 — 2026-11-16

- **Accessibility, Section 508's floor.** An automated scan against WCAG 2.0 A and AA, now part of the gate: every view
  and the main dialogs, light and dark, and in six worked examples every widget's Inspector, the dialogs its buttons
  open, and the Results. What it found is fixed: the view tabs say they are tabs; no text is faded below AA contrast
  (the library is disabled while a run is in flight, and entries nothing feeds yet are marked by an outline instead);
  two light-theme colours darkened; map figures in Notes no longer hold keyboard stops; scrolling tables reachable by
  keyboard; the chart's actions menu named. The audit: `docs/audits/section-508-audit.md`.
- **A workflow built with the keyboard alone.** The first Tab offers *Skip to the canvas* and *Skip to the Inspector*.
  A widget reached by Tab shows a thick ring and becomes the selected one, so the Inspector follows; arrow keys move
  it. Connect in the Inspector, by choosing the source in an input's list. React Flow's corner link is gone (Tab could
  leave Fieldwork through it); React Flow is credited in Help. In Safari, hold Option with Tab.
- **Identity, continued.** Once your key is linked to GitHub, the section is one line. Credentials: the passphrase and
  its confirmation together, checked as you type; the file saved as `FWCRED-<your name>.fwcredentials`.
- **The outline counts what the draft holds on the way back.** A title or abstract written in the draft still showed
  as empty in the outline until Notes was redrawn some other way.
- The footer's old "Exploratory research / v0.2" is gone; the version is the one in the header.

## 0.130.0 — 2026-11-16

- **Identity, apart from Credentials.** The **Identity** button, top right in the header where the placeholder circle
  stood, makes your identity file (name, GitHub login, ORCID iD with its check digit verified, a signing key), opens it
  with its passphrase, and locks it. It is yours to keep; Fieldwork never stores it, and it holds no tokens. A spike of
  experiment 218: Ed25519 signatures, checked in Chromium and WebKit.
- **A note's versions.** Every save that changes a note of your own keeps a version: what it said, when, and, with your
  identity open, who, signed. The note's dialog lists them, each *signed, and the signature checks*, *does not check*,
  or *not signed*.
- **Avatars.** An icon from Fieldwork's own set on a colour you choose, kept in your identity file; your initials until
  you choose. Beside each signature, a pattern drawn from the signer's key, so two keys never look alike.
- **The Project view in three tabs**: This project, New project (the form that was a dialog, with Import project) and
  Worked examples. With a worked example's manual open, it sits beside the New project form instead of over it. The
  *Writing towards* checkboxes sit beside their labels again.
- **The Identity dialog leads with what to do**: *Make my identity file* or *Open my identity file*, as two tabs, Make
  first until an identity has been opened on this device. The file is saved as `FWID-<your name>.fwid`, easy to
  find in a folder.
- **Making and opening an identity says what happened.** The passphrase is checked as it is typed (its length, then
  whether the second matches); a problem is said beside the button that was pressed; opening or making a file says so
  at the top. With an identity open, the dialog is about it only: linking it to GitHub, changing its avatar, locking it.
- **A GitHub login and an ORCID iD, checked.** As typed: GitHub's rule for a login, the iD's check digit. On request
  only, **Look up** shows the name each service has on record, so you can see whether it is yours; found is not
  verified.
- **Link your key to GitHub.** Your public key in the form GitHub takes, with Copy, GitHub's page for a new signing key,
  and **Check the link**, which reads GitHub's public list of your signing keys. A QR code opens a page on this site
  showing the key on your phone, with Copy; the key travels after `#` in the link and is sent to no server.
- A test that clicked before startup had finished now waits for it (WebKit on CI, 0.128.0 and 0.129.0).

## 0.129.0 — 2026-11-16

- **Objectives first, then what answers them.** A new project can write its objectives before it has any workflow.
  The outline shows each objective: whether a note answers it, how many tables, charts and maps support it, and which
  workflow answers it. On the Project tab, a workflow says which objective it answers. **Write its answer** adds a
  Results note for that objective.
- **A table, chart or map goes with the note it supports.** In a note of your own, tick the ones it rests on; the draft
  draws them after that note, in any section, numbered in reading order.
- **The publication's Results follows the objectives**: a numbered subsection per objective, with its answer and its
  workflow's results.
- A test that reloaded and opened Notes before startup finished now waits for it (WebKit on CI, 0.128.0).

## 0.128.0 — 2026-11-16

- **What a project is writing towards, and its outline.** A project names its targets with its question (New project,
  the Project tab): a publication, situation reports, surveillance reports. Notes then opens on one outline for all of
  them: each part, how much fills it, which products use it and how long it runs in each, and each product's coverage.
  A note fills a part by its section and function; **Write it** on an empty part adds a note of that kind. A new
  function, *objective*, and a note's numbered **items**, so objectives can be answered one by one.
  A note's dialog shows what it becomes in each target, and edits an objectives note's items.
- **An evaluation finding opens as a GitHub issue**, in a standard form the repository now carries (one for lab
  evaluation, one for field testing): its fields filled in, for the person to read and submit. The **Lab evaluation**
  switch moves to the footer, beside Ontology and Validation Lab.
- **Help says how Fieldwork works now**: projects and what they write towards, workflows as questions, Results, Notes
  and the outline, the worked examples and their manuals, and keeping your work. The stale guide is gone.

## 0.127.0 — 2026-11-15

- **The draft as a document, in six formats.** In Notes, Publication now offers **Draft as**: the publication, a WHO-
  or OCHA-style situation report, an ECDC- or MMWR-style surveillance report, or an MMWR-style full report, each checked against published
  reports of its kind and declared as a mapping onto shared roles, so what is written follows from one format to the next. **Each figure and table
  has a width and a place**: full, half or a third; on its own line, side by side with the next figure, text running
  round it left or right as in Word, or left out of that kind of document. Kept with the project per kind, the same on
  screen and in print. Found on the way: reading a project dropped every publication key but the original eight, so a
  second figure's setting appeared to erase the first's.
- **A map in Notes is the map in Results.** The figure Notes and the SVG download share kept a shaded map's ramp but
  dropped the line saying what the shade is and how it was classed, and listed the classes again in two loose columns.
  Map 0.33.2.
- **A workflow file chosen while the page is still starting is imported**, not dropped. WebKit on CI failed four more
  tests for it after 0.126.0, each importing a file the moment the page opened.

## 0.126.0 — 2026-11-15

- **Sierra Leone's facility map places seven more facilities**: names GRID3 holds under another type (MCHP or CHP
  where it writes CHP or CHC), each decided in the manual as the facility of that name in the case's district. A
  space-time scan was built as a fifth workflow and removed before release (the practitioner: *"Remove scan for SL"*):
  over five years of routine surveillance every cluster reached p = 0.001, waves and reporting changes alike, so it
  said nothing the district curves do not, and invited reading a wave as a detected outbreak.
- **Every worked example's workflows are named as questions.** Seventeen were not, among them Oswego's two left at
  "· question 2"; the examples validator now refuses a pinned example whose workflow name is not a question.
- **A locator names its whole map**, such as *New York State*, in its frame. **A study area wired beside polygons is
  drawn under them** on the static figure. Map 0.33.1.
- **Map's panels and inset, and the two-by-two's readings, are widget work, not experiments** (the practitioner):
  212 and 213 are now a dated History on Map's manual page; 218's plan is TODO item 34.
- WebKit's intermittent `polygon-input` failures were a startup race: a workflow file given before the import
  handler was bound was dropped. The page now marks itself ready, and the test waits for it.

## 0.125.1 — 2026-11-15

- **NYC's Introduction has a diagram**, as an authored note with its image: what a monitor and the satellite each
  measure (the air at an inlet as a daily mean in ppb; the NO₂ column over a pixel of about 3.5 × 5.5 km, once a day, in
  mol/m²) and how the sixth workflow puts them side by side. Its manual ends by adding it, and the from-scratch run
  builds it.
- Experiment 201 records the lesson of the Oswego East sheet: a GeoTIFF's placement tags are a claim, checked against
  its printed graticule and today's map.

## 0.125.0 — 2026-11-15

- **A scanned map sheet as a GeoTIFF.** Georeferenced map image reads one: it tells a picture from values by its tags,
  reads its projection (polyconic, transverse Mercator, Lambert, Albers, UTM) and redraws the part over the study area
  north up. It opens where the file says it lies, with the sheet's graticule dashed over today's map, so a sheet in the
  wrong place shows at once; one pair moves it, and both placements are kept. USGS's 1943 Oswego East sheet is 652 m off
  by its own tags, and one pair corrects it. The image can be cut to its printed sheet. Map image 0.8.0.
- **Two sheets under one map.** A map takes up to four map images as ground. Map 0.33.0.
- **Rings round single houses.** A space-time cluster at one house is a ring, red for the most likely, blue otherwise,
  and Hagelloch's cluster map says how to read it. Map 0.33.0, Space-time scan 0.6.1.
- **Raster input names a picture** and sends it to Georeferenced map image. Raster input 0.12.3.

## 0.124.0 — 2026-11-15

- **Hagelloch's daily scan as a chart, in Notes.** Each evening's p-value, with a dashed line at 0.05, over the cases
  known by then. It touches the line twice, on 21 November and 5 December 1861, about what 78 unadjusted daily looks
  give by chance, and the chart says so. Six static maps of chosen days were tried and withdrawn: the maps repeated
  their captions. Chart 0.23.0 draws several columns as panels and a line at a value you state.
- **The 1824 cadastral sheet under Hagelloch's clusters.** Placed from the four junctions the sheet workflow teaches,
  its image fetched from beside the application and checked. Map image 0.7.1.

## 0.123.0 — 2026-11-15

- **A two-by-two's cells say what they hold.** Beside a, b, c and d: exposed cases, exposed controls, unexposed cases,
  unexposed controls (non-cases outside a case-control study), in Results, Notes and the publication. Salmonella's 34
  fruit items, four of them empty, now show one row each. Two-by-two 0.8.1, Table output 0.12.1.
- **Two experiments recorded for later**: each worked example retold in Python notebooks, for validation and teaching
  (217); and what a two-by-two can say of its own arithmetic, interpretation left to authored notes (TODO 34).

- **A map's key no longer sits on the map.** In a static map the class key has its own band under the map, so a
  basemap's tiles and place names never run under the labels. Salmonella's Länder over OpenStreetMap had the key on
  Switzerland. Map 0.32.1.
- **A polygon layer in Table output is a plain table.** One row per polygon with its attributes and what the step that
  made it says of each, such as a catchment's locations and deaths, and no empty Longitude and Latitude columns. A
  table with no value column is listed as it is, not spread into columns of "unknown". Table output 0.12.0.

## 0.122.0 — 2026-11-15

- **A table under the map.** A map of districts, states or other areas now has a table under it in Results with every
  attribute each place carries, a zonal statistic included, one row per place. Sort it by any column. Choose a row and
  the place is outlined on the map; choose a place on the map and its row is marked. Map 0.32.0.

## 0.121.0 — 2026-11-15

- **Salmonella has four more workflows**: who the cases were, by age group and sex beside the classical controls; all
  34 fruit items in one two-by-two, where Galia melon has the largest odds ratio, 21.4; how often the cases shop at an
  organic shop and at a market, counted for the cases alone because the controls were not asked; and where the cases
  lived, mapped over Germany's 16 Länder, with 0 where no case in the study lived. The Länder are the Federal Agency for
  Cartography and Geodesy's, dl-de/by-2-0.
- **A map's key no longer prints an empty class.** Where many places share a value, as nine Länder share 0, two class
  edges fell on it and the key printed "0.00 to 0.00". The edges are merged, and the key says so. A count is keyed in
  whole numbers under each shade: 0, 1, 2 to 5, 6 to 11. Map 0.31.4.
- **Total within groups can hand on a column as the value** even when every row is its own group, as a Land with its
  count of cases is. Without a column chosen, keeping every column is still refused. Total within groups 0.5.0.

## 0.120.0 — 2026-11-15

- **Who infected whom is in Notes.** The transmission tree was in Results and reached Notes as its sentence only; it is
  now drawn there too, and numbered as a figure in the publication. MERS and Hagelloch. Chart 0.22.1.
- **The tab bar no longer overlaps.** When the window is narrow the buttons move to a second row, so every tab stays
  whole and "Run complete" stays on one line. **Hide widgets** is now **Hide node library**, at the left end of the bar,
  next to the panel it hides; it had sat beside the Widgets tab, which is something else.
- **Oswego's map shows where Lycoming is.** The hamlet fills the figure and New York State sits small in a corner with
  Lycoming marked: a locator. The state's outline is the US Census Bureau's, public domain. A locator's box is always at
  least 18 px on the page, so a place a few kilometres across can be found in a map of a state. Map 0.31.3.
- **Dates and times of day.** Apply ruleset puts a date and a time together where a line list writes them apart, as
  `4/19` and `12:30 AM`: the date's form, the year it lacks and the clock are declared, and a value that does not fit is
  listed, never guessed. One date and time minus another is in days, hours or minutes. Cases by period counts by the
  hour. Apply ruleset 0.14.0, Cases by period 0.7.0.
- **Oswego has four more workflows**: when they fell ill, by the hour, peaking at 1 AM; hours from the meal to onset, a
  median of 4; who fell ill, by age and sex; and the vanilla ice cream on its own, a risk ratio of 5.57, with the three
  ill who did not eat it listed.

## 0.119.0 — 2026-11-14

- **Transmission chains, a new step.** It follows each case's recorded source back to the case its chain starts with
  and hands on every row with its `chain`, `generation`, `offspring` and `chain_size`, so a curve can be split by
  generation, a table can list the chains by size, and a map can be coloured by chain. Nothing is dropped: a case with
  no source, a source the table does not hold, or a loop starts a chain of its own and is counted. On MERS: 162 cases
  in 67 chains, SK_1's of 94 over 4 generations. Transmission chains 0.1.0; experiment 216.
- **An inset in a map.** On the interactive map, zoom to a crowded part and choose **Use this view as the inset**. The
  static figure, in Notes, the publication and the downloads, then shows that part enlarged in a corner, with its own
  scale bar and lines to the box it came from; or, as a **Locator**, the part fills the figure and the whole map sits
  small in a corner. Marks keep their size on the page, so marks crowded together on the whole map stand apart. A map
  shown as a static figure is picked on the preview in **Configure…**. MERS's hospitals map has one, over Pyeongtaek.
  Map 0.31.2; Map's manual, History.
- **A curve from a table of cases.** Cases by period takes a table whose rows are each one case, counted once, and can
  split it by a column, as it does points. A case in several rows, one per recorded source, counts once when the
  column naming each case is chosen. MERS's tenth workflow, *Did it come in waves?*, uses it: 135 dated cases by
  generation, 40, 28, 65 and 2, the second generation the large wave. Cases by period 0.6.0.

## 0.118.0 — 2026-11-14

- **The publication keeps what you write.** Title, affiliations and keywords, the four parts of the abstract,
  conclusions and data availability each have **Write**: a box in place, with what the part is for, its length and a
  word count. What you write is kept with the project and printed in place of the prompt. Fieldwork drafts none of it.
  A worked example that ships with Fieldwork is read-only, as its notes are.
- **Hagelloch cites its source.** Its cases name Pfeilsticker's 1863 thesis, in Methods and in References. Point input
  can carry a provenance record, as Tabular data does. Point input 0.9.0.
- **A map's title is in its caption only.** In the publication, a map no longer prints its own title above the figure
  as well.

## 0.117.0 — 2026-11-14

- **Notes lays out a publication.** Publication, at the top of Notes, shows the write-up as a paper, ready to print or
  save as PDF: title, authors and date; a structured abstract; Introduction, Methods, Results and Discussion as clean
  text, without the tab's labels and controls; figures and tables numbered, each captioned by its own note;
  limitations gathered under Discussion; Data availability naming each source; numbered references; formulas in a
  numbered Appendix, a pointer left where each stood. A sentence two workflows both wrote is printed once, and a source
  table stays out of the body. The parts you write show what they are for and how long they run; Fieldwork drafts none
  of them. Introduction and Discussion take your own notes from those sections.
- **A figure can be left out of the write-up.** Map, Table and Chart offer "Not in the write-up" beside the four
  sections: the figure stays in Results and no note is written for it. Hagelloch's day-by-day map is left out this way.
  Map 0.30.0, Table 0.11.0, Chart 0.22.0.
- **Rasters side by side are in Notes.** Rwanda's and Botswana's maps of each source's cells showed only the district
  outlines in Notes: the cells are drawn now, on one scale, as in Results. And a map's note names every raster
  wired to it, not only the first. Map 0.30.2.

## 0.116.0 — 2026-11-14

- **Notes hold every step's account.** A step that writes no Methods note of its own now says what it did, from its own
  run record; outputs write Results, sources a source note. MERS's notes: 30 to 48. A transmission tree writes its
  Results note too.
- **References list every source, whatever its licence.** A source with no licence stated, or whose publisher waived
  terms, was in no References: the licence's attribution had been taken for the reference. Now the work is cited, by its
  citation where complete, else by its source and where it was read. A raster's citation, held with its window, reaches
  Notes and References as a table's does.
- **The MERS and population examples say where every table and layer came from**: ECDC's line list, KDCA's file,
  OpenStreetMap, the milestones; both censuses, and WorldPop's, GRID3's and GHS-POP's citations with their DOIs.
- **MERS: how many each case infected**, the offspring distribution, a ninth workflow: 151 of 162 cases infected no
  recorded case, and three infected 21, 26 and 38.
- **Maps in Notes are the maps in Results.** The write-up drew maps with an older copy of the renderer: no panels, no
  raster cells, no basemap. It now draws each with the same renderer, off the page, ground included, and a categorical
  map has one key. Map 0.29.2.
- **Total within groups shows before and after** in Configure…: the rows coming in, then the table its settings make.
  Total within groups 0.4.2.
- **Relate offers a brought column under the name it is written as**, before a run. Relate a column 0.12.2; Chart 0.21.4.

## 0.115.0 — 2026-11-14

- **A faster space-time scan.** Its shuffles stop once 50 have scored at least as high as the most likely cluster
  (Besag and Clifford 1991), and the result says how many ran; a significant cluster runs them all and keeps its
  p-value. The day-by-day replay runs its days across the device's cores. And the test runs in the Rust kernel,
  shuffle for shuffle the same as before. Hagelloch's replay, in Node: 44 s to 8.3 s; the scan, 5.4 s to 3.4 s. Lab
  check 46 re-run: agrees.
- **Append rows on the standard Inspector and dialog**: the tables, the source column and its labels, numbers and a
  new key are set in Configure…, with the stacked table as the preview. Append rows 0.2.2.

## 0.114.1 — 2026-11-14

- **The population example compares each model with the census.** Each district's share in a model minus its share in
  the census, drawn per model, and the share of the country's people each model places in a different district:
  Rwanda, GHS-POP 5.6%, WorldPop and GRID3 0.0%. Each raster step also gives its districts' zonal statistics, a table
  per source. The project carries the practitioner's notes.
- **A sum keeps the precision of what it adds.** Total within groups no longer shows 5.600000000000001 for shares held
  to one decimal. Total within groups 0.4.1.
- **Append rows names a table's missing columns in one sentence**, not one per column.
- **Experiment 215** records the question of domain packs: general field tools and specialized ones, the domains
  proposed, and the first test of their boundaries against the 13 worked examples.

## 0.114.0 — 2026-11-14

- **Edit a value by hand, in Data quality.** A **Records** tab shows the records as the steps after read them, each
  value a box. A change is kept on the step as an edit, with the value it replaced and when, applied to a copy when the
  records are handed on; the file is never changed. An empty value can be filled the same way, counted apart. **Edits**
  lists them, each removable, and the run states each. Tabular data 0.11.0, Point data 0.8.0. Experiment 214.
- **A worked example's manual plays back one step at a time.** *Play back these steps*, on the Manual tab: the step
  in the manual's words, Previous and Next, the canvas holding what is placed by then. A manual can ask for an edit in
  Data quality. Experiment 173.
- **Total within groups: Mean, Median, and a column to total.** The median of each group's values present, or their
  mean; and the column summarised can be a key column holding numbers, such as days a rule computed, rather than only
  the table's value column. Its blanks are empty cells; a value that is not a number stops the run and names the row.
  Total within groups 0.4.0.
- **The MERS-CoV example has eight workflows.** Deaths by age class and by sex in a two-by-two; days from exposure to
  onset and from onset to death, with the median by outcome; secondary cases per source and the median days between
  onsets by setting. Lab check 51 recomputes them with pandas and agrees.
- **Two-by-two on the standard Inspector and dialog.** The Inspector says what is compared; Configure… holds the
  columns and values for a, b, c and d, a line list's exposures and the interval level, with the four cells counted as
  you map them. The separate mapping dialog is folded into it. Two-by-two 0.8.0.
- **A progress bar while a raster window is read.** Raster input's Apply shows how much of the window has been read,
  from a file or a remote copy such as GHS-POP's, and how much of a chosen file has been checked. Raster input 0.12.2.
- **English labels beside Korean column names.** A column's confirmed label, from a data dictionary or written in
  Describe columns, is shown beside its own name in a chart's axis and caption and beneath it in a table's heading,
  never in its place. The MERS example's KDCA dictionary gains short English labels. A chart's source line in Notes
  names the step, not its id.
- **A widget's manual page can be detached**, as a worked example's manual can: a panel beside the canvas and any
  dialog, kept through a reload, closed with Close. Italics in the manual show as italics, not asterisks.
- **Fieldwork's mark in the middle of a worked example's QR codes**, drawn at the highest error correction so a
  reader still decodes them.
- **Apply ruleset reads a number brought by Relate on a table of named values**, and "%" is understood as percent.
- **The widget catalog counts the examples built into Fieldwork**, Snow's London and Hagelloch, read from their own
  workflows; Street network and others they use no longer read "Not in a worked example yet". Each repository example's
  widgets and workflow count are written from its pinned project (`npm run examples:uses`), no longer typed.
- **A Widgets tab for each project**, beside Notes: every widget the project's workflows use, which workflows use it
  and as which steps, its manual one press away, and each workflow one press away. Read from the workflows each time,
  so nothing is kept by hand.
- **Edited values are marked in tables**, wherever the rows are shown as they were handed on, with what each replaced.
  Edits are versioned: taking one back or restoring an earlier version adds a version, and nothing is deleted.

## 0.113.1 — 2026-11-13

- **A raster file of any size can be chosen.** GHS-POP's 12 GB global grid failed with the browser's "could not be read,
  typically due to permission problems": its digest was taken by reading the file whole. It is now read a slice at a
  time, in a worker, with its progress shown and the page still responding; about a minute for 12 GB. Raster input.
- **The cell panels show the study area, and count only its cells.** GHS-POP's window held the neighbouring countries'
  cells, in its panel and in the shared classes; each panel now draws the area's outline. Map. Experiment 212.
- **Colour by on the static map of an area and points.** It was read only by the interactive map and polygon figures,
  so MERS's hospitals drew in one colour under a key that said "coloured by cases". Map.
- **Close stays at the top of the changelog and the manual** as you scroll.
- **MERS-CoV, South Korea, 2015, finished.** Two workflows in its repository: all 185 cases KDCA confirmed, by week of
  report, province and sex, with KDCA's own field descriptions as the dictionary; and the outbreak as one event against
  7-1-7, with three candidate dates for early response complete. Experiment 200.
- **A chart's bars in the table's order, numbers rising.** Categories that are all numbers rise, so weeks of report draw
  21 to 28, not 27, 26, 24 …; others keep the table's order, such as the days of the week. The menu says so. Chart 0.21.2.
- **The rule editor shows each comparison's symbol**, the two of each pair together: is (=), is not (≠), is more than
  (>), is at least (≥), is less than (<), is at most (≤). Its manual gains a table of the comparisons and one of how
  *and*, *or* and *not* are written, such as (A and B) or (C and D). Apply ruleset 0.13.2.

## 0.113.0 — 2026-11-13

- **Maps side by side.** Map's Configure… has **Arrange**: the polygon layers in panels in one row, two by two or one
  column, each with a title, all on one scale with one key, so a shade is the same number in every panel. Interactive
  panels are linked as they move: pan or zoom one and the others follow. **Grid cells too:** up to four rasters, each a
  panel of people per km² in each cell, on one reddish-orange scale. The population example shows the four sources'
  shares two by two and the three grids' cells in a row. Map 0.29.0. Experiment 212.
- **Collect polygon layers is retired into Map.** A Map takes each polygon layer on its own input, up to six, and the
  canvas and Inspector name them Areas 1, Areas 2. A saved workflow that collected layers for a map opens rewritten; one
  that collected them for another step is refused and named. South London is rewritten. The widget count is 50.
  docs/audits/collect-polygon-layers-retired.md.

## 0.112.0 — 2026-11-13

- **Snow's Map 2, placed by hand.** South London's plate is offered in Configure… and placed north-up by four features
  recorded when it was first placed: Kennington Oval, Battersea Park, Crystal Palace grounds and Nunhead Cemetery. A
  worked example can now offer an image from its own repository, fetched only when asked and checked against its pinned
  digest. Map image 0.7.0; the example at de92a84, nine workflows.
- **A polygon layer is viewed and configured in one dialog.** Choose features is in Configure…, under Preview: the
  map and the rows beside the file. Opened again, Configure… names the file the layer holds and applies without it; it
  had said "No file chosen" over 32 features read from one. A GeoJSON file's features can be chosen before Apply.
  Polygon layer 0.6.0.
- **A workflow opened from an example repository no longer says "Built on Blank canvas and changed since"** when
  nobody changed it.
- **The write-up says which workflows wait for you**, and for what, apart from those that have not run: Run workflows
  had counted Map 2 placed by hand as never run.
- **Describe columns saved during a run waits for the run** instead of saying the descriptions could not be saved.
- **Sample a raster shows two inputs, not five**: Raster, and Read at (points, a polygon layer or a study area). The
  ports underneath are unchanged. Configure… recognises a WorldPop or GRID3 raster by its file's name and says what each
  cell holds, such as *an estimated number of people living in it*. Sample a raster 0.6.1.
- **A shaded map's key is readable on screen as in the figure**: a ramp with each class edge's number beneath it, with
  thousands separators. The key names the shade, such as *population, persons*. The basemap is called unavailable only
  when no tile came; otherwise the map says how many tiles could not be fetched. Map 0.28.2; Join table to areas 0.3.2.
- **A worked example opened again is the example as it ships.** A saved copy nobody changed follows the example when it
  changes. An edited copy says so in the bar and offers the example as it is now. The comparison reads every step's
  settings, not only the steps and wires. Hagelloch's day-by-day replay and Snow's donuts were missing on a device whose
  copies had been saved before.
- **An example opened from its repository says when a newer version is pinned**, and Fetch again opens that version
  beside the copy.
- **Validation Lab check 50**: each district's cells, total and share from the three population models, recomputed
  with rasterio from the same files; agrees. Experiment 209.

## 0.111.0 — 2026-11-13

- **Population models beside a census, a worked example for Botswana and Rwanda.** WorldPop, GRID3 and GHS-POP
  totalled over each census district and set beside the 2022 census as each district's share of the country. WorldPop's
  and GRID3's shares follow the census by construction; GHS-POP's do not. Every share equals rasterio's over the same
  files. Experiment 209.
- **A raster window travels as its source, not its cells.** Exported, a window read from a web address or from a file
  whose digest is kept carries its source, window and digest; another device reads it again, checked, from the same
  address or file. Raster input 0.12.0.
- **Raster input reaches a whole country from three sources.** Cells held compactly, a raster let go once read, a kept
  window read in place: Botswana's three national windows had stalled the run. GHS-POP's global file and GRID3's files
  are read and recognised. Caps measured again.
- **Sample a raster totals each district once, over all its parts**, gives zonal statistics (median, standard
  deviation, populated cells, density per km²), and its areas can go on to table steps. Sample a raster 0.6.0.
- **A district with a 1 m² sliver is accepted.** Rwanda's Ngoma was refused. Study area 0.9.3.
- **A chart of shares says so** in its caption. Chart 0.21.1.

## 0.110.1 — 2026-11-13

- **Sample a raster over areas finishes on a country.** Botswana's 10 districts over WorldPop 2025 (123 million cells)
  did not finish in ten minutes; each area's cells are now found row by row, by the same rule, in 6.3 s. Every
  district's total equals rasterio's over the same files. Found walking the practitioner's workflow by hand. Sample a
  raster 0.5.1. Experiment 205.
- **A shaded map's ramp sits below the areas**, not across them, in a tall frame, and the key names what the shade is,
  such as *population, people per pixel*. Map 0.28.1.

## 0.110.0 — 2026-11-13

- **Colour by, for a point layer.** Map's Configure… can colour each mark by a number, in five classes from light to
  dark, every mark one size, the highest drawn on top; the key gives each class's range and count. MERS's hospitals
  sized by their cases hid the hospitals near Samsung Medical Center under its circle. Colour by and Size by exclude
  each other. Map 0.28.0.
- **Chart follows what the columns were declared to be.** A column described at its source as categories in an
  order draws its bars, and a curve's panels or stack divided by it, in that order, each code with its meaning; one
  declared in no order is never a pyramid's bands. Chart 0.21.0. Experiment 211.
- **A value none of a column's codes is a data quality finding**, *Not among its codes*, in Data quality and the
  receipt (`fw:ValueNotCoded`). The value is kept as written. Tabular data 0.10.1, Point data 0.7.1.
- **Sample a raster says what arrived, and what is missing.** Configure… names the raster, its cells and their width,
  its no-data value and its units where its source or file states them, which fill *What those values measure*. With
  nothing to read it at, it says so and offers **Read it over** the study area, which connects it and switches to areas.
  A study area with no named parts is read as one area. Its ports have one name each, on the node and in the
  Inspector. Sample a raster 0.5.0.
- **A WorldPop file is recognised by its name.** Chosen from disk as WorldPop named it, its source record fills in,
  units *people per pixel* included. Raster input 0.11.2.
- **A country alias table, in the ontology.** `ontology/country-names.json` lists 253 countries by their ISO 3166-1
  two- and three-letter codes, with each source's name: geoBoundaries, Natural Earth, and the UN's M49 names as packaged
  by datasets/country-codes (`examples/country-codes/codes.json`, three of its columns). 31 are named differently by
  different sources. `ontology/country-names.ttl` holds the same as `fw:Jurisdiction`s, both codes as SKOS notations
  and one SKOS-XL label per source. The study area's country search reads it, and takes either code: "KR" finds the
  Republic of Korea. Written by `npm run names:countries`, checked by `validate:country-names`. Kept as the sources
  write them: geoBoundaries' "Antartica", and the package's "Ivory Coast" for the UN's Côte d'Ivoire.

## 0.109.0 — 2026-11-13

- **Point data describes its columns too.** Describe columns… and View the data dictionary, as in Tabular data, for
  points held here. Point data 0.7.0.
- **Hagelloch's cases carry their source's dictionary**, the outbreaks package's, transcribed in
  `examples/hagelloch-1861/dictionary.json`. Every column arrives proposed, not accepted. `class` arrives as categories
  in no order, because the package calls it a factor; saying it has an order makes Data quality count it 0, 1, 2 with
  no median. Experiment 211.

## 0.108.0 — 2026-11-13

- **A table's data dictionary is imported with it, and kept by the project.** Tabular data's Configure… takes the
  dictionary beside the table file. The project keeps it by its digest and lists it; **View the data dictionary** shows
  it as published. What it says each column means is proposed for you to accept. A dictionary from a fetched archive is
  read, not copied. Experiment 211.
- **What kind of values a column holds.** Describe columns… can say a column holds categories in no order, categories
  in an order, numbers with no true zero or amounts counted from zero, and list its codes. An R factor in a dictionary
  proposes its codes and no order. Data quality counts a column of categories in its order, with each code's meaning,
  and gives it no median. Hagelloch's `class` is the case that asked for it. Chart does not read it yet. Tabular data
  0.10.0.
- **"South Korea" finds the Republic of Korea.** The study area's country list also takes the names Natural Earth uses
  where geoBoundaries' differ (Vietnam, Laos, North Korea and 20 more). Study area 0.9.2.
- **Two figure labels still under 14 px**: a downloaded map's place labels (12 px) and a classed map's break values
  (8 px). Map 0.27.3.

## 0.107.1 — 2026-11-13

- **No text under 14 px in any figure.** Chart and map figures, on screen and downloaded as SVG or PNG, had subtitles,
  legends, tick labels and notes at 11 and 12 px; they are 14 px now, axis titles 15. Lines wrap sooner, so a figure
  with a long subtitle is taller. The small labels inside catchment, point comparison, raster and study area drawings
  went to 14 px as well. Chart 0.20.1, Map 0.27.2.

## 0.107.0 — 2026-11-13

- **Chart's Configure… previews the chart.** The last run is drawn with the settings as they are being edited, before
  Apply, as Map's preview is. Nothing is run again.
- **Draw, question first.** The forms that suit the data come first, each named by the question it answers ("Who
  infected whom? Transmission tree"), and the reason for the one chosen is said beneath it. Forms that need other data
  are listed after, with what they need. Experiment 210's proposer, for the forms Chart draws today. Chart 0.20.0.
- **Fixed: a chart in Results was cut off at the bottom.** Its box scrolled inside the Results panel and was shorter than
  the figure, so the stacked curve's dates showed only their last characters.

## 0.106.0 — 2026-11-12

- **MERS: where were the cases in hospital?** A third workflow in the MERS example counts the cases by the hospital the
  line list names, relates each count to the hospitals table, and maps the hospitals over South Korea's 17 provinces,
  each mark's area in proportion to its cases (1 to 80). 365 Seoul Yeollin Clinic has no position and is listed, not
  drawn. Example de79282.
- **Fixed: a study area whose units sit inside one another's holes was refused.** South Korea's 17 provinces were
  refused as "one part of the area lies inside another": Gwangju sits in a hole of South Jeolla, Daegu in one of North
  Gyeongsang. Study area 0.9.1.
- **Size by, for points made from a table.** Map offered Size by only for a layer whose records are kept in its step; it
  now also reads the map's last run. Map 0.27.1.
- **The MERS data, researched:** what the package documents, where its data came from, other open data on the same
  outbreak, and dates of the response, in `docs/research/mers-korea-2015-sources-2026-11-12.md`.

- **Chart's ports, standardized.** Two ports, **Table** and **Polygon summaries**, named the same on the canvas and in
  the Inspector; the node used to read Series, Records and Catchment polygons. A case series connects to Table and is
  drawn as its curve, as before. A workflow saved with the old Series port opens with that connection on Table. Chart
  0.19.0.

- **Tabular data's Inspector, standardized.** Settings ends with **Configure…**, as every standardized Inspector does.
  **Fetch the table** is now under Result, beside "Not fetched yet." Table input 0.9.3.

- **Fixed: Manage layers did not change which marks are drawn on top.** The order was saved and not used. Point layers
  are now drawn in that order, on the static map, in its figure and on the interactive map, and a move shows at once.
  Map 0.27.1.

## 0.105.0 — 2026-11-12

- **An epidemic curve stacked by a column.** Cases by period can count each value of a column, and Chart draws the
  curve as stacked bars, one colour a value. Hagelloch's *Who fell ill?* now stacks its weekly curve by school class: the
  first class rises first, then the second, then the pre-school children. Cases by period and Chart 0.18.0,
  experiment 210.

## 0.104.0 — 2026-11-12

- **A chart marks dates.** On a time axis, such as an epidemic curve's, **Marked dates** in Configure… draws a dashed
  line at each day with a label in your own words, several to a chart. John Snow's *When did people die?* marks 8
  September 1854, *Pump handle removed*, where the curve had already turned. Chart 0.17.0, experiment 210.

## 0.103.0 — 2026-11-12

- **Map sizes marks by a number: proportional symbols.** A point layer's marks can take their area from an attribute,
  such as deaths at an address, with the key saying what the size shows and over what range. John Snow's *Where were the
  deaths?* now draws each address in proportion to its deaths, 1 to 15, as Snow drew them in bars, inside a rectangle
  fitted to the deaths and pumps. Map, experiment 210.
- **A tall study area is drawn large.** A static map's frame was a fixed 850 by 295, so an area taller than wide, such as
  Soho's deaths or Hagelloch, was drawn small in a short strip. The frame now follows the area's shape, up to 850 by 650,
  on screen and in the downloaded figure, and the panel scrolls; a wide area draws as before.
- **Fixed in a test only:** `example-updated` waits for the run the cluster example starts on opening.

## 0.102.0 — 2026-11-12

- **John Snow asks one question in each workflow.** *Where were the deaths?*, *When did people die?*, *Which pump was
  nearest?*, *Who lived within a walk of the pump?* and *How far did it spread?*, each named as its question; the epidemic
  curve, drawn three times before, is drawn once. The workflows that were kept keep their addresses. Geoprivacy stays,
  last, until it becomes a worked example of its own. Experiment 210.
- **Chart draws a population pyramid**: two groups back to back by band, the youngest at the bottom, with the rows the
  group column leaves blank said and not drawn. Hagelloch's *Who fell ill?* now draws its cases by age and gender this
  way, where it drew two panels. The first of the forms experiment 210 sets out for Fieldwork to propose from the data.
  Chart 0.16.0.

## 0.101.1 — 2026-11-12

- **Sample a raster names its ports on the canvas**: Points, Areas, Study area, Raster and Satellite files, and its
  output by what it gives, Points → or Areas →, where it showed five unnamed dots. A single point port now reads
  "Points" on any widget, not "Points 1". Sample a raster 0.4.1.
- **Fixed: 0.101.0's checks stopped before its browser tests on GitHub**, because the MERS lab fixture's builder needs
  the MERS repository, which GitHub's runner does not check out. It is now named and skipped there, as other builders
  needing a local copy are.

## 0.101.0 — 2026-11-12

- **Every number in a step's sentence comes from its result, and the gate checks it.** Each worked example, the built-in
  ones and those in their own repositories, is run and every number its steps' sentences state is looked for among that
  step's results: 420 numbers in 176 steps, none made up. Each is run twice, and every output and table is the same both
  times. Experiment 208.
- **The MERS example is checked end to end against pandas** (Validation Lab check 49): every case's days and verdicts,
  every count, Relate's rows and the transmission tree, recomputed from the source files. It agrees exactly.
- **A key value written with spaces around it is still read without them, and now that is said**, on the Data quality tab
  and in the receipt, as *Spaces trimmed*: MERS's contacts write "Family member " once. Table input 0.9.2.
- **A record is named by its key** in a step's sentence: Hagelloch's serial interval named four records as everything they
  held. Apply ruleset 0.13.1.
- **Counts a sentence states are in the receipt too**: Find health facilities records what it set aside and the total
  (0.4.2); Relate records the keys that matched several rows (0.12.1).
- **Where MERS's hospitals are.** The MERS example's repository now has each hospital its line list names, as written,
  with the facility it is, coordinates from OpenStreetMap or Wikidata, and how sure the identification is: 11 of 13 placed
  at the facility, one only at its street, one not at all. Under the ODbL, as it carries OpenStreetMap data.
- **Fixed: tables in four example repositories were fetched from commits the 2026-11-11 history rewrite replaced.** GitHub
  still served them, but only until it collects what nothing points to. They now point at the rewritten commits: the
  same files, with the same digests.

## 0.100.0 — 2026-11-12

- **Compare with a target…** in the rules dialog writes one interval against one target as ordinary rules: the days from
  one column to another, the target as a setting, Met and Not met, and No verdict where a value is missing. 7-1-7 by
  hand is this three times.
- **7-1-7 2.0.0 reads as words**: `detected_within_target`, `notified_within_target`, `responded_within_target`, valued
  Met, Not met and No verdict. 1.0.0 stays for workflows that pin it.
- **A rule's otherwise writes the column its rules name**, rather than a second column under the term's own name.
- **Fixed: a study area reaching just past a raster stopped Raster input.** Botswana's provinces from geoBoundaries
  against WorldPop's file for Botswana, two outlines of one country that differ at the border, read "Boundary extends
  beyond available raster coverage". The step now keeps the part the raster covers and says how far past which edge the
  area reaches; the run records it as a data issue, *Area beyond the raster*. Raster input and Clip raster patched.
- **A whole country's raster fits.** Botswana at 100 m, 123.2 million cells from WorldPop, was read, kept, stored,
  carried in an encrypted workflow, clipped and drawn in Chromium, and the cell cap is now that measurement (it was 16.8
  million, a province). Getting there removed three limits nobody had measured, a 5 MB file, a 64 MB decoding budget and
  10 MB of rasters and PDFs together, and two obstacles: the GeoTIFF library took 32 s to write the window, now 0.2 s,
  and the browser stores no single value over 133 MB, so a large file is stored in parts. A workflow file carries at most
  about 177 MB of files, measured; past that it says to use *This workflow, encrypted*.
- **Regression is on the standard Inspector and dialog.** The panel says in one sentence the model it will fit, and
  after a run what it estimated and which rows it used and left out; every setting is in **Configure…**, applied with
  **Apply**. The model is unchanged. Regression 0.6.0.
- **A long run shows its progress.** After a second, a panel names the step being computed and how many of the
  workflow's steps are done, and a Regression with several exposure columns counts its models as it fits them. Brazil's
  lag workflow had held the page for 35 s with nothing moving. Each model is still fitted on the page, so the page waits
  for one model at a time.
- **A chart in the notes is the chart on screen.** A chart drawn with the enhanced renderer appears in the notes as the
  same figure its SVG download gives; Brazil's rate ratios with their intervals had shown only a line asking for the
  enhanced renderer. Its description counts what is drawn, estimates with their intervals, points on a line or dots,
  rather than calling them all bars. Chart 0.15.1.
- **Chart draws a line**, along the categories in their order. Chart 0.15.0.
- **Every recorded source in a transmission tree.** A case recorded with several sources sits under the first, and each
  other recorded link is drawn dashed and counted. MERS's second workflow now draws who infected whom: SK_39 records
  three sources and SK_107 two.
- **Relate can keep one row per match**, where a key matches several rows, saying how many. Relate 0.12.0.
- **A saved copy of an example says when the example has been updated**, in the bar under the toolbar, with *Load the
  updated example*; it said only "changed since", whether the example had moved on or you had. Hagelloch's cluster
  workflow saved before the day-by-day replay was added is the case that showed it.
- **The rules dialog reads as words.** A published ruleset's names and values showed their vocabulary prefix
  (`fw:detectionWithinTarget is fw:Met`); they now read as the results table shows them (*detectionWithinTarget* is
  *Met*), and a setting is named by what it means (*Days from emergence to detection · 7 days*).
- **Make bands…** in Apply ruleset writes the rules for age bands, or any bands of a number, from cut points, with no
  gap or overlap. Apply ruleset 0.13.0.

## 0.99.0 — 2026-11-12

- **Cases by month of the year**, January to December, every year's January together, all twelve kept: a season across
  years of data. Cases by period 0.4.0.
- **Fixed: a step's warning counted a record once per column it lacked.** MERS's 162 cases read "189 records the rules
  could not read". Records are now counted once each: "27 of 162" for one column, "162 of 162 … in 2 columns" for two. A column no record
  carries, such as 7-1-7's response date on MERS, is one finding, *Field missing*, not a missing value in every record.
- **Table and Apply ruleset describe themselves as they are**: "Show what is connected as a table", and "Apply declared
  rules to each record, to classify it or compute a value". Table still mentioned catchment summaries and review
  decisions. A workflow started blank says it was built on a *Blank canvas*, not a "study area experiment".
- **No count of records can exceed the records.** Each data issue carries the records it found, and one function counts
  across issues by their union, so a record lacking two columns is counted once.
- **Sierra Leone: who were the cases?**, a fourth workflow: cases by sex, and by age band (0, 1 to 4, 5 to 9, 10 to 14,
  15 and over) with one panel per sex.
- **Chart orders bands that begin with a number by that number**: 0, 1 to 4, 5 to 9, 10 to 14, 15 and over, not as text.
- **Fixed: the georeferencing dialog's basemap filled only part of its pane** after the dialog was reopened, at every
  zoom. The map now re-measures its pane whenever the pane changes size.
- **Chart and Cases by period describe themselves as they are**; Chart still spoke of decisions, access zones and
  evidence tiers.
- **Cases by day of the week.** Cases by period counts by day of the week, Monday to Sunday, all seven kept. Hagelloch's
  first workflow shows it beside the epidemic curve: Thursday has most prodromes, 34, which is within chance. Its
  settings are in Configure… now, on the standard Inspector. Cases by period 0.3.0.
- **Data issues have their own ontology**, `ontology/data-issues.ttl`, built on W3C's Data Quality Vocabulary: one kind
  of thing and fifteen kinds, from *No value* to *Rules disagree*. The Data quality inspector, the warning on a step and
  the run's N3 receipt use the same labels, and the receipts of Table input and of Apply ruleset now state each issue.
  Table input 0.9.1.
- **The warning on a step opens whole, in a dialog**, with headings for what its rows are; *Site* and *Distance* showed
  over every warning, left from a retired example.
- **7-1-7's columns are in the ontology**, tied to the milestones and targets of `ontology/response-timeliness.ttl`, and
  each record's dates, days and verdicts are in the receipt.
- **Fixed:** a step whose rules compute values wrote a receipt holding only its timing, beginning "undefined".

## 0.98.0 — 2026-11-12

- **7-1-7 timeliness, a published ruleset.** Days from emergence to detection, detection to notification and
  notification to the end of early response, each Met or NotMet against 7, 1 and 7 days (step settings), and NoVerdict
  where a date is missing. Cited to Bochner et al. 2023. Apply ruleset 0.12.0.
- **Choose which column a published ruleset reads**, in Apply ruleset's Configure…, under *Which column holds each*.
- **Fixed:** a column of rule conclusions holding one value on every row was shown as a table's variable name, and lost
  its own column. Table 0.10.1.
- **MERS-CoV, South Korea, 2015**, a worked example in its own repository: how quickly each of 162 cases was detected
  and reported, against 7-1-7 (94 of 135 detected within 7 days of onset, 161 of 162 reported within 1 day).
  And who infected whom, and where: the 98 probable links counted by source and by setting of exposure.

## 0.97.0 — 2026-11-12

- **WorldPop's newer release, for any year from 2015 to 2030.** Raster input's Configure… offers WorldPop Global2
  R2025A beside Global1 (2000 to 2020), for any of 242 countries; choose the year your project needs. Its citation and
  DOI, its licence and its alpha status are shown with the download. Raster input 0.11.0.
- **Raster input's Configure… is the standard dialog**, with ×, Cancel and Apply.
- **Hagelloch: who fell ill**, a fifth workflow: the 188 children by age and gender, and by school class, as the file
  records them; the 11 with no gender are counted as their own group.
- **Fixed:** a chart's panels drew numbered categories in row order (ages 7, 6, 4 …) and left a panel for a blank value
  empty and unnamed. Numbers now run in order, and the blank panel is drawn and named. Chart 0.14.1.
- **WorldPop's list is checked weekly** against WorldPop's site, and a change comes as a pull request.

## 0.96.0 — 2026-11-11

- **Old Naledi and the heat example retired** as worked examples, after an audit of what only they used
  (docs/audits/old-naledi-audit.md). **Select nearby facilities**, **Evidence register** and **Travel time from
  distance** retired with them; Keep points inside the area, Table and Apply ruleset do what they did. A saved workflow
  holding one refuses to open, naming it.
- **A first visit opens Measles in Hagelloch, 1861**, rather than the synthetic heat example.
- **No ruleset has code of its own any more.** Outreach criteria, Diagnostic evidence, Access review and Extent review
  retired, with the six code paths Apply ruleset kept for them. Rules you write in a workflow keep working, under their
  own name rather than a published ruleset's. Snow's outbreak extent keeps its outline, map and curve without its rule
  step.
- **Map, Table and Chart take no decisions input:** nothing produces one now.
- **Fixed:** a published ruleset is now cited in the run's record wherever it runs, including the sea-level example's.
- **No caption on a static map.** "STUDY AREA · SPATIAL COVERAGE" and "Select a point to review its relation to the
  study boundary" no longer print across the figure; the Study area map's "Go to Old Naledi" button is gone.

## 0.95.0 — 2026-11-11

- **Mean, smallest and largest cell over each area, if you want them.** Sample a raster's Configure… has a box, *Also
  give each area's mean, smallest and largest cell value*. Ticked, each area also carries `cell_mean`, `cell_min` and
  `cell_max`, of the cells with a value. Off by default. Sample a raster 0.4.0.
- **A point layer's colour, in the Map's Configure….** Beside each layer's mark and size: one of six colour-blind-safe
  colours, by name, or the default. The Hagelloch cases on the 1824 sheet are now vermillion, not near-black. Map 0.25.0.
- **Fixed:** the heat example's captions ("Synthetic neighborhoods and cooling centers", and the Inspector's note about
  them) showed on every workflow without captions of its own, Hagelloch's among them. They show on the heat example only.
- **Fixed:** on a phone in Safari the page scrolled sideways by a few pixels (0.94.0). The header's controls now take a
  second line under the mark at phone width, where the storage figure can be read.
- **Fixed:** on a phone in Safari the header's second line sat under the project bar, which took taps meant for the
  storage figure (0.95.0). The header now grows to hold both lines.

## 0.94.0 — 2026-11-11

- **Sample a raster at points or over areas.** One step for sampling a grid. Connect a Raster input and points, as
  before; or a Raster input and areas (a Polygon layer, or a Study area's units) to get each area's **total**: the
  cells whose centre is inside it, added, with how many cells that was, how many had no data and how many lay beyond
  the raster. For a population grid that total is the grid's estimate of the people in the area. A cell counts whole,
  not split by the edge. Sample a raster 0.3.0.
- **Sample satellite files retired into it.** Connect Search a satellite catalog to its **files** port and it reads as
  before. A saved workflow holding the old step opens migrated, its settings kept, and says so.
- **"Available offline" removed from the header.** It came from one cached file and did not mean everything was ready.
  On a phone the storage figure now shortens instead.

## 0.93.0 — 2026-11-11

- **GHS-POP beside WorldPop and GRID3.** Raster input's Configure… offers the JRC's global population grid for any
  country and any year from 1975 to 2030. Only the window over your study area is read, from JRC's copy online, so there
  is no download first. Said with its licence, citations and limits. Raster input 0.10.0.

## 0.92.0 — 2026-11-11

- **Placing a point on today's map, precisely.** The hand moves the map; **Shift + click** places the point, with a
  crosshair while Shift is held; **press and hold** a numbered point, then drag, to move it, its coordinates shown as it
  moves. A plain click says how. Georeferenced map image 0.6.0.
- **Fixed:** the errors in rows marked *check this pair* were light text on a light background in the dark theme.

## 0.91.0 — 2026-11-11

- **Every Configure… dialog reads the same way.** Each control on its own line with its label above and its help below;
  numbered steps and groups as cards with plain headings; boxes and menus lined up; what is still missing in amber, and
  red kept for what failed. A step still carrying its widget's name no longer shows it twice in the title.

## 0.90.0 — 2026-11-11

- **GRID3 beside WorldPop.** Raster input's Configure… offers a population source: WorldPop for every country, or GRID3's
  2025 estimates for the 52 countries of sub-Saharan Africa, one file each, with its size, licence, citation and limits.
  Botswana's is 11.6 MB against WorldPop's 293 MB. Raster input 0.9.0.

## 0.89.0 — 2026-11-11

- **The Polygon layer on the standard panel.** Name, study area, one sentence of what it holds, and **Configure…**, which
  holds where the features come from, what to read and how to name them. **Apply** is the read: the dialog says each
  stage while it works and closes when the layer is kept; if the read fails it stays open and says why. Polygon layer
  0.4.0.

## 0.88.1 — 2026-11-10

- **More room in the workspace store.** A step's large data is now kept in the data store, by content, whatever brought
  it: a worked example's points and street network were saved inline in every workflow, twice. Opening every worked
  example took 1.6 MB of the 5.2 MB store; it now takes 0.25 MB. Workflows already saved are moved on the next start, and
  only where the data store confirms it holds the copy.

## 0.88.0 — 2026-11-10

- **OpenStreetMap under every map, unless you choose otherwise.** A static plot fetches the tiles once and draws them
  into the figure and its SVG and PNG, with the credit. Choose *None* to keep a map offline. Where tiles cannot be
  fetched, the figure says so and keeps its plot.
- **The Map's Configure… in groups**: Presentation, Basemap, Layers, the marks, Lines between records, and Title, key and
  note. On an interactive map, PMTiles import is under Basemap. The preview shows the basemap the settings chose.
- **The layer list is readable in the dark theme.** It was light text on a white panel. A test now measures every map
  control in both themes.
- **Fixed:** the basemap's credit replaced a map's own note, and its limitation was filed apart from the figure, which
  failed the write-up's own check. Map 0.24.0.

## 0.87.0 — 2026-11-10

- **Zoom where you are looking.** Placing a map image by points, a crosshair marks the centre of the image pane, and Zoom
  in keeps what is under it in place; the pane no longer jumps back to the corner after each click.
- **A worked example's pulse only on its own image.** On a different image the example's positions point at nothing, so
  no pulse is shown and the dialog says why. Georeferenced map image 0.5.0.
- **Hagelloch's day-by-day circles say what they mean.** Each day's circle is coloured by that day's p, at or under 0.05
  or above it, and the map's key names both. Before, every circle was the same blue. Space-time scan 0.4.0; the key no
  longer hides under the day panel on a short map, Map 0.23.2.

## 0.86.0 — 2026-11-10

- **What changed, from the version button.** Click the version beside the Fieldwork mark to read the release notes for
  its series, every 0.86.x release together, newest first. Step back through earlier series, and reach the full changelog. The notes travel with the
  application, so they open offline too. The mark itself still goes home.

## 0.85.1 — 2026-11-10

- **Hagelloch's 1824 sheet is served.** *Use this example's image* answered "could not be fetched (404)" on the published
  site: the sheet was in the repository but not among the files the site publishes. A test now checks every file a
  worked example offers.

## 0.85.0 — 2026-11-10

- **A study area across a border.** A study area now states its countries, one or more. **Configure countries…** names
  them, or finds them from where the area falls, each with its share of the area (*86% Botswana, 14% South Africa*), for
  you to confirm. A study area saved with one country opens with a list of one. Study area 0.8.0.
- **WorldPop across a border.** Where the study area states several countries, Raster input offers those and says it
  reads one file, so the rest of the area has no population from it. Raster input 0.8.0.
- Find health facilities still queries one country's register; across a border it asks which.

## 0.84.1 — 2026-11-10

- **A cleared point field is empty, not zero.** Placing a map image by points, a field emptied or replaced before it was
  read put the point at the image's top edge or on the equator. Georeferenced map image 0.4.1.

## 0.84.0 — 2026-11-10

- **Workflows are numbered within their project**, 1 to N: Hagelloch's are 1 to 4, John Snow's 1 to 4, Old Naledi's 1
  and 2. They had run on across projects, with gaps.

## 0.83.0 — 2026-11-10

- **Feedback while you match pairs.** Placing a map image by points, a box under the table now says how far the pair
  you just made is from where your other pairs put it, the scale and turn the placement implies, and the overall error
  as pairs were added. Over today's map it shows how far your cursor is from where the other pairs expect the feature,
  with a reminder to find the feature by looking first.
- **Preview on today's map**, with a see-through slider: the image as placed over today's map, each pair drawn twice.
  Georeferenced map image 0.4.0.
- **Hagelloch's 1824 sheet, placed by hand.** A fourth Hagelloch workflow offers the village's cadastral sheet of 1824
  and four street junctions to find. Placed north up from them, the village sits within 4 m of where the sheet's own
  frame puts it.

## 0.82.0 — 2026-11-10

- **Where to look, in a worked example.** Placing a map image by matching points, an example can now name each feature
  to find and why. A slow pulse marks the area on the image and on today's map, and the dialog says whether your click
  landed on it. Nothing is filled in for you. **Show where to look** turns the pulse off; reduced motion keeps it still.
  Georeferenced map image 0.3.0.

## 0.81.2 — 2026-11-10

- **Hagelloch's houses sit on the houses of the 1824 map.** The cases were fitted to the buildings drawn on the
  cadastral sheet NW III 3: 47 of 56 houses fall on one, north up and at the source's own scale, against 63–68% for
  random points. Every case moved together, 151 m west and 51 m south; no distance between cases changed.
- **Today's buildings agree.** Fitted to today's OpenStreetMap footprints instead, the houses land within 3 m of the
  1824 placement, north up and at the same scale.
- **Correction to 0.81.1.** The scan's circle count does still depend a little on where the village sits: moved to the
  1824 fit, Hagelloch has 1,305 circles, not 1,307. Every cluster and p-value is unchanged; lab checks 45 and 46 agree.

## 0.81.1 — 2026-11-10

- **Hagelloch is where Hagelloch is.** Its cases were placed 3.7 km east, in Tübingen's Waldhäuser-Ost, from a wrong
  coordinate; the 1824 cadastral sheet, OpenStreetMap and the German Wikipedia agree on the village 3.7 km west. Every
  case moved together, so no distance between cases changed.
- **The space-time scan's circles no longer depend on where a place sits.** Houses within 10 cm of the same distance
  join a circle together. Hagelloch's clusters and first day flagged are unchanged. Space-time scan 0.3.1; lab check 46
  re-run.

- **A study area acquired as administrative units hands its country to every step that needs one.** The country was
  read from the wrong place, so an area picked as Botswana's districts stated none: Raster input asked again, and so
  could Find health facilities. Fixed for every saved project, and the country is now found
  upstream, through any step between the study area and the step that needs it; two countries upstream are named and
  one is chosen.
- **WorldPop is reachable from Raster input's Configure… whatever the study area.** Where the area states no country,
  the dialog asks for it, keeps it on the area, and offers the year and the download at once. Raster input 0.7.2.
- **A map image's port is named on the canvas**: *Map image (ground)*, where it read "Points undefined". Any port the
  canvas does not know is shown by its own name.
- **Checked by somebody else's code**: lab check 48 places South London's Map 2 from its four points with GDAL's own fit
  and gets the same placement as Fieldwork, to the last digit.

## 0.81.0 — 2026-11-10

- **Place a scanned map by matching points.** Georeferenced map image's Configure… offers *By matching points on the
  image and today's map*: click a feature on the image, then the same feature on the map, or type the numbers. Each
  point shows its error in metres, and a doubtful pair is marked. Fitted north up, or turned and stretched. Georeferenced
  map image 0.2.0.
- **A turned map image is drawn turned**, on the static figure and the interactive map; a world file that turns the
  image is placed, no longer refused.

## 0.80.2 — 2026-11-10

- **Raster input no longer asks for the country again.** It is read from the study area, and WorldPop's population
  raster, its year and its download are in Configure…. Raster input 0.7.1.

## 0.80.1 — 2026-11-10

- **Map's preview in Configure… no longer raises errors.** It mounted and removed a map on every change, and a canvas
  layer could redraw after its map was gone; the page reported an error, seen first in Safari. Fixed. Map 0.23.1.

## 0.80.0 — 2026-11-10

- **A worked example's write-up says where it lives online.** At the foot of References, two QR codes with their
  addresses printed beneath: Fieldwork with the example opened, and the example's own files at the version it was made
  from. Codes are drawn on your device.
- **A link opens any worked example.** `?example=oswego-1940` (or any catalog example's name) downloads it, checks it
  against its pinned digests, and opens it, as its button does.
- **Checked by somebody else's code**: lab check 47 reads every code back with OpenCV.

## 0.79.0 — 2026-11-10

- **Watch the space-time replay day by day on the map.** On an interactive Map, **Play** or drag the slider: each day
  shows that day's most likely cluster, the cases known by then, and what the scan said. Hagelloch's *Was there a
  cluster?* has it. Space-time scan 0.3.0.
- **Generations in colour, in the tree and on the map.** Chart's transmission tree and Map's lines between records share
  one colour key, darkest for a chain's first case. In the tree, a case's shape now says what it is. Chart 0.13.0.
- **Map's Configure… draws the map**, beside its settings, before you Apply, so a mark's size or a basemap is seen as you
  choose it. **Import tiles** (PMTiles) moved there from the Inspector. Map 0.23.0.
- **The note under an interactive map** no longer describes travel times on a map that has none.

## 0.78.0 — 2026-11-10

- **The space-time scan replays an outbreak day by day.** Under **How to scan**, choose **Day by day**: each day, the
  cases known by then, and only clusters still going on. It says the first day the p-value was at or under 0.05. On
  Hagelloch: 21 November 1861. Each day's p-value is that day's alone, and the step says so. Space-time scan 0.2.0.
- **The scan writes a Methods note and cites its method**, Kulldorff and others 2005, which reaches References.
- **Checked by somebody else's code**: lab check 46 recomputes the scan and the replay in numpy, and agrees. It found
  the scan missing one circle of houses, now fixed (0.1.1); no cluster changed.

## 0.77.0 — 2026-11-10

- **Space-time scan, the first step under Detect.** For a line list of cases with dates and places: the space-time
  permutation scan SaTScan runs, looking for places where cases came closer together in time than the rest of the list
  would lead you to expect. Circles over places, runs of days or weeks, a p-value from shuffling the dates with a
  recorded seed, secondary clusters that share no place. Runs with a progress bar. Space-time scan 0.1.0.
- **Hagelloch has a third workflow, *Was there a cluster?***: one house, 8 cases where 0.55 were expected, at the start
  of the outbreak.
- **Table shows a polygon layer's own properties**, which it used to leave out.
- **Map's lines between records are checked by somebody else's code**: lab check 45, against pandas.

## 0.76.0 — 2026-11-10

- **Lines between records on Map.** In Configure…, choose a column that names another record, such as `infector`,
  and the column it is found by, such as `case_ID`. A line with an arrowhead runs from the named record to the one
  naming it, on the static figure and the interactive map, and the key names it. Every record is counted: drawn, at
  the same place (90 of Hagelloch's 184 links join two children of one house), naming nothing, or naming a record
  that cannot be found or placed. Map 0.22.0.
- **Hagelloch's *Who infected whom* has a map of the links.**
- **Chart's transmission tree is checked by somebody else's code**: lab check 44 recomputes every case's chain and
  generation with networkx, and they agree.

## 0.75.0 — 2026-11-09

- **Who infected whom, drawn: a transmission tree in Chart.** Set **Draw** to *Transmission tree* in Configure… and
  name the case, infector and date columns. Each case is a point at its date; a line runs from its infector, so its
  length across is the serial interval. Drawn by Vega-Lite and exportable. Cases with no infector, an infector not in
  the table, a loop or no date are counted and coloured apart, never dropped. Chart 0.12.0.
- **Hagelloch has a second workflow, *Who infected whom***: the serial interval, secondary cases per child and the
  tree, ready to run.
- **Chart is on the standard Inspector**: name and write-up section, inputs, one sentence and Configure…, which holds
  every setting it had.
- The Sierra Leone, NYC and Brazil examples' manuals set Chart in Configure…; re-pinned.
- Validation: Chromium locally; WebKit in CI.

## 0.74.0 — 2026-11-09

- **Satellite readings are kept on this device.** Sample satellite files keeps what each file gave at your places, a
  few numbers per place, so a file read before the same way is not read again after a reload or on another day. The
  result says how many files came from the device, and the receipt records it. Configure… can read every file again,
  or forget the saved readings. Sample satellite 0.7.0.
- **Sample satellite is on the standard Inspector**: name, inputs, one sentence, Configure… and the last result.
- **Table's inputs are streamlined like Map's**: the node shows what is connected and one + Add an input; the
  Inspector has one Add an input picker. The table port no longer reads "Points undefined". Table 0.9.0.
- **The line under a workflow's title** no longer describes the example it started from once it has changed.
- Experiment 200: resources and procurement are in reach; remote coordination of a multi-site investigation added as
  an open question; open data and studies listed for each 7-1-7 bottleneck theme.
- The Brazil dengue example's manual sets the place column in Configure…; re-pinned.
- Validation: Chromium locally; WebKit in CI.

## 0.73.1 — 2026-11-09

- **John Snow's outputs no longer overlap on the canvas**: Table, 317 px tall, lay under Chart, so a click on Table
  could select Chart. Each output now starts below the one above it.
- Tests: a run's progress is recorded as it happens rather than caught on screen; a request WebKit reports when a
  test's navigation cancels it is no longer counted as an application error; Hagelloch's offline test visits once.
  These failed WebKit, and once Chromium, on every main run since 0.70.
- Validation: Chromium and WebKit locally on macOS; Linux in CI.

## 0.73.0 — 2026-11-09

- **Who infected whom in Hagelloch, 1861, by hand** (200, steps 1 to 3): the serial interval, 184 values with a median
  of 10 days, and each child's secondary cases, 126 of whom infected no one recorded. Validation Lab check 43 agrees
  with pandas on all 188 cases.
- **A table port reads a point layer** as a table: each point a row of its attributes, without its geometry.
- **Relate, Bring it in as**: the brought column is written under a name you give it, so a table can be related to
  itself. **A category you type as a number is written as that number**, and the column stays a number; the dialog
  says to use one only where no match means none. Relate 0.11.0.
- **Apply ruleset reads dates**: year-month-day, and one date minus another gives days. Any other arithmetic with a
  date is refused while the rule is written. Apply ruleset 0.10.0.
- **Point data is on the standard Inspector**, with its table settings in Configure…. Point data 0.6.0.
- **An ontology of response timeliness** (7-1-7): milestones, targets, and the bottleneck and enabler categories of an
  open-access study of five countries, with its source on every term.
- **The blank canvas no longer says "Developmental evaluation"**, which is how Fieldwork is built, not a step for
  you. It says Step 1 of 2.
- Relate's dialog, before a run, now offers a count's column to bring.
- DTU25MSS's 2.9 GB file read in parts in 0.7 s, identical to h5py at all 221 nodes (198).
- Validation: Chromium locally; WebKit in CI, where earlier main runs failed and fixes are pending.

## 0.72.0 — 2026-11-09

- **Raster input reads a NetCDF-4 grid from this device, in parts** (198, step 2): a regular latitude–longitude grid,
  one variable chosen where the file holds several, its fill value, scale factor and offset applied, kept as the
  window around the study area as a GeoTIFF is. DTU25MSS's 2.9 GB file is the case it is for. Raster input 0.7.0.
- **The NetCDF reader is saved for offline use**, so a large file kept on the laptop can be read without the
  connection. It adds 5.7 MB to what Fieldwork stores on first visit.
- **EGM2008 at Manila's gauge, read by Fieldwork, is pyproj's**: 43.0092 m against 43.009 m, now a unit test.
- **Validation Lab check 42** recomputes the sea-level example's third workflow with rasterio, SciPy and NumPy: the
  same heights within 1e-9 m and the same 16 of 194 facilities.
- Validation: Chromium locally; WebKit in CI.

## 0.71.0 — 2026-11-09

- **Which of Manila's health facilities stand on ground below the sea level projected for 2100, by hand** (198): the
  sea-level example's third workflow reads DeltaDTM, EGM2008 and DTU25MSS, with no national datum, and finds 16 of 194,
  as Python on the source tiles does. Not a flood map: no tide, surge, defences or drainage, and the terrain model is
  least certain at the coast. Its write-up has fourteen notes and cites eight works.
- **Raster input reads a GeoTIFF at a URL**, keeping only the window around the study area, and offers **Download the
  whole file** with its size, to keep on the laptop. Grids published at nodes (`PixelIsPoint`), as EGM2008 is, are
  read half a cell over, and that is recorded. Raster input 0.6.0.
- **Sample raster can read bilinearly** between the four nearest cell centres, chosen and stated in the receipt.
  Sample raster 0.2.0.
- **Raster input and Sample raster are on the standard Inspector and dialog** (186).
- **A published ruleset that computes values runs on a table directly**, and its computed columns are numbers.
- **Correction: the two sea-level widgets retire only now.** 0.70.0 to 0.70.2 announced it, but their releases were
  not registered, so the build kept them in the catalogue. They are registered as retired, with the ledgers updated.
- **The widget catalog lists the widgets you can use, and the worked examples that use each one.** It has one way
  in, Widget catalog › beside the node library; the header button is gone. Retired widgets, versions, digests, checks
  and packs are no longer in it; a step's version, digest and check are in its Inspector.
- Experiment 58 closes: the three sea-level widgets it built have all retired into standard widgets and rulesets.
- Tests seed a workflow before the page loads instead of writing storage and reloading, which raced in WebKit in CI.
- Validation: Chromium locally; WebKit in CI.

## 0.70.2 — 2026-11-09

- **The sea-level example finds its facilities by hand**, with Find health facilities from the Humanitarian
  OpenStreetMap Team's Philippines export, rather than shipping them as a file: the same 194, with a true retrieval
  record. The test answers the export's address with the real file (ODbL), rebuilt 2026-05-05.
- The research note records the open estimate of local mean sea level at the eight gauges (DTU25MSS above EGM2008, no
  national datum needed) and a first count of facilities below projected sea level, in Python, for the canvas to
  reproduce.
- Validation: Chromium locally; WebKit in CI.

## 0.70.1 — 2026-11-09

- **The sea-level example's write-up states the Manila datum figures**: EGM2008 and NAMRIA's gravimetric geoid agree
  within 2 mm at the gauge, NAMRIA's mean-sea-level surface is 0.85 m above both, and which years that mean sea level
  stands for is not stated, a gap of 0.1 to 0.76 m by the gauge's record. Six works cited; the TAO paper by its DOI.
- The rules tests wait for Run to be enabled after a reload, which Linux WebKit in CI did not.
- Validation: Chromium locally; WebKit in CI.

## 0.70.0 — 2026-11-09

- **The two sea-level widgets retire** ([197](docs/experiments/197-the-sea-level-widgets-retire.md)). **Assign
  projection site** is **Measure distance** and **Relate**; **Compare level to elevation** is the published ruleset
  *Compare a projected rise with an elevation* 1.0.0, applied by **Apply ruleset**. Neither held anything about sea
  level. A workflow holding either is refused, by name. Removed outright: nobody outside the project uses them.
- **A step that reads a table reads Measure distance's result**: one row per point, its nearest candidate by the
  candidate's own attributes (`nearest_site_id`), and the distance.
- **Measure distance is on the standard Inspector and dialog** (186): the unit and the conditions a candidate must
  meet are in Configure…. Measure distance 0.6.0.
- **A column a table declares numeric reaches rules as a number.** A value Relate brought across was read as text, and
  rules over it concluded nothing.
- **The sea-level example is built from standard steps only**, and its README says its eight gauges match PSMSL's
  stations. **Its write-up is drafted as if for submission**: twelve notes across the four parts, with functions, whose
  words and argument, and five works cited through the citation builder.
- **The note dialog's section, function and source questions are named for a screen reader**: each label is tied to
  its control.
- Validation: Chromium locally; WebKit in CI.

## 0.69.0 — 2026-11-09

- **A note can carry a picture** ([196](docs/experiments/196-a-picture-in-a-note.md)). Under **Image** in a note you
  write, choose a PNG, JPEG, WebP or SVG file and write its alt text and caption; both are required. It is shown above
  the note's words on the board and in the write-up, as an image: an SVG is never put into the page. It is kept on
  this device by its digest, and an exported project carries it.
- **The sea-level example's write-up opens with the vertical-datum diagram**, as a note of its Introduction.
- Validation: Chromium locally; WebKit in CI.

## 0.68.0 — 2026-11-09

- **The sea-level example moves to its own repository, and reports a sea level**
  ([195](docs/experiments/195-the-sea-level-example-reports-a-sea-level.md)).
  [example-2026-sea-level-rise-philippines](https://github.com/digital-twin-ph/example-2026-sea-level-rise-philippines)
  holds the AR6 projections, the gauges and Manila's facilities, with two workflows: which gauge applies to each
  facility and how far, and the rise there by 2100, 1,124 mm under SSP2-4.5 with vertical land motion. Its README
  says what a flood question would need: the terrain models, their datums, and the offset to local sea level. The
  built-in Manila example is removed.
- **Tabular data can list a column's distinct values**, under **List the distinct values of**. Assign projection
  site reads its sites there; before, only code could set it. Tabular data 0.9.0.
- **Relate offers an assignment's columns before a run**, so a projection can be brought beside each point.
  Relate 0.10.1.
- **Table is on the standard Inspector and dialog** (186): Show totals and Display as are in Configure…. A number
  brought beside each row is drawn as a column, never as the headings. Table 0.8.0.
- Validation: Chromium locally; WebKit in CI.

## 0.67.1 — 2026-11-09

- **A map's value classes count each place once.** A place drawn in many parts was counted once per part: Bonthe,
  83 of the 162 parts of Sierra Leone's 16 districts, filled half the values the classes were cut from, so the key
  printed an empty class, "6.72 to 6.72", and moved every other edge. Every part is still drawn in its place's
  class. Map 0.21.1.
- Validation: Chromium locally; WebKit in CI.

## 0.67.0 — 2026-11-09

- **Relate allows for spelling** ([193](docs/experiments/193-relate-allows-for-spelling.md)). Under **Compare keys**,
  *allowing for spelling, and dropping words* folds the names, takes out words you name, such as *District*, as whole
  words, and matches a name to the one spelled closest, at a similarity of 0.88 to start and adjustable. The preview
  lists every name and how it matched; two names equally close wait under **Decisions**; a name not found is an
  unmatched row, decided as any is. The second table's key column can be named differently from the first's, and a
  new column says how each row matched. Relate 0.10.0.
- **Rate can read both numbers from one row**: a count, and a population brought beside it by Relate, which now
  brings a value column as a number with its unit. On the standard Inspector and dialog, whose preview shows each
  group's rate before Apply. Rate 0.4.0.
- **Study area repairs a published boundary, and says so** ([194](docs/experiments/194-the-boundary-repair.md)). A
  point written twice in a row, and the tip of a zero-width spike, are removed as a boundary is read; neither changes
  any outline's area. The dialog says what was removed, and the evidence lists each vertex, as CC BY requires of a
  change. A refused boundary names the unit at fault. On the standard Inspector. Study area 0.7.0.
- **Measles in Sierra Leone gains its third workflow**: cases per 100,000 people by district, over the 2021 census,
  on OCHA's districts.
- **Deduplicate records is on the standard Inspector and dialog** (186). Deduplicate records 0.3.0.
- The file input of a boundary file has an accessible name.
- Validation: Chromium locally; WebKit in CI.

## 0.66.0 — 2026-11-09

- **Map is on the standard Inspector and dialog** ([186](docs/experiments/186-one-standard-inspector.md)). Its name
  is the Results tab's, its layers are its inputs, and one sentence says what it draws. **Configure…** holds the
  presentation, the write-up section, each layer's class, mark name and symbol, and the standalone figure; Apply
  redraws the map without running again. **Manage layers…** is beside it. Map 0.21.0. The rulesets, NYC and Sierra
  Leone manuals open the dialog.
- Validation: Chromium locally; WebKit in CI.

## 0.65.0 — 2026-11-09

- **Measles in Sierra Leone has its first two workflows**: an epidemic curve by month of onset, and the facilities
  that saw ten cases or more, found by name in GRID3's register and coloured by band on a map. Small counts are left
  off the map, as the file's terms ask. Each record of the teaching file carries a case number.
- **A rules step, a map's pin class and Find health facilities read what the step before them gave out**, for a table
  or points it computed: the columns offered were the stored inputs', so a register's columns stood in for the
  facilities matched from it. Apply ruleset 0.9.1, Map patch.
- **A missing value is reported only for a column the rules read.** A district nobody recorded was counted against
  rules that never read it.
- Two actions in a narrow Inspector wrap instead of clipping.
- Validation: Chromium locally; WebKit in CI.

## 0.64.0 — 2026-11-08

- **A case definition in the rulesets worked example**: sixteen made-up suspected cases classified in four stages, with
  *is not* and *otherwise*, then counted with each class's share. Its seventh workflow.
- **A rule can read a category another rule gave**, by its name, so a classification is written in stages. A category
  reads in the table as it was typed: *Cannot be classified*, not *Cannot_be_classified*. Apply ruleset 0.9.0.
- **Comparisons are colour-keyed by family**: comparisons of numbers, *is* and *is not*, and *is recorded*, each with
  its own edge.
- Validation: Chromium locally; WebKit in CI.

## 0.63.0 — 2026-11-08

- **Apply ruleset has "is not" and "otherwise"** ([192](docs/experiments/192-is-not-and-otherwise.md)). *Rash is not
  No* matches a recorded value that differs. An otherwise gives a column a value where no rule did, once the columns its
  rules read are settled, so an ordered classification is written as columns in stages. The records that took it are
  counted. Rules with an otherwise run directly; rules with only *is not* still run in the reasoner.
- **A table's rows are kept before Save closes.** A reload straight after saving a table could lose it: the rows were
  still being written ([175](docs/experiments/175-how-large-a-table.md)).
- **Rules are drawn as coloured blocks**: if, or, then and otherwise, each with its word and its own edge.
- **Apply ruleset is on the standard Inspector and dialog**: one sentence and **Configure…**. The records, columns,
  units, settings and rules are set in the rules dialog; a published ruleset is chosen in its own dialog. Apply
  ruleset 0.8.0. The rulesets example's manual opens the dialogs.
- Validation: Chromium locally; WebKit in CI.

## 0.62.0 — 2026-11-08

- **Total within groups gives each group's share, %** ([191](docs/experiments/191-shares-within-groups.md)), beside its
  count or sum: within the columns you tick, or of the whole table. Shown as two columns. A share of an unknown total
  is unknown. Total within groups 0.3.0, on the standard Inspector and dialog: its settings are in **Configure…**,
  with the table they make as the preview. The Brazil and NYC manuals open the dialog.
- Validation: Chromium locally; WebKit in CI.

## 0.61.0 — 2026-11-08

- **OpenStreetMap is a register for lists** ([190](docs/experiments/190-find-health-facilities-from-a-list.md)):
  the country export Find health facilities already downloads, for any country, under ODbL. It has no facility types,
  so a name it matches allowing for spelling is held for your review and has no point until you choose. On Sierra
  Leone's names it adds one hospital after GRID3 and nothing wrong. Find health facilities 0.4.0.
- **An exact name in any register is taken before a spelling in an earlier one.**
- Validation: Chromium locally; WebKit in CI.

## 0.60.0 — 2026-11-08

- **Find health facilities finds facilities from a list** ([190](docs/experiments/190-find-health-facilities-from-a-list.md)).
  Each row's facility name is matched to national registers (GRID3 for Sierra Leone, Nigeria and DR Congo, declared in
  the ontology), and every row is marked: matched exactly, allowing for spelling, type differs, ambiguous, an area not a
  facility, or not found. None is dropped; you decide the ambiguous ones. Find health facilities 0.3.0, on the standard
  Inspector and dialog.
- **Facility registers and match outcomes are in the ontology**, and the register catalogue is generated from it.
- **Measles in Sierra Leone** ([189](docs/experiments/189-a-measles-line-list-made-safe-to-teach-with.md)): a
  semi-synthetic, de-identified teaching file in its own public repository, compared with the original.
- Checkbox lists in configuration dialogs sit beside their words.

## 0.59.0 — 2026-11-08

- **The built-in rulesets and spatial coverage examples are removed.** What the rulesets example taught is in the
  *Rules on synthetic data* worked example, which gains two workflows: rules the N3 reasoner runs, and rules over
  points coloured on a map, with counts stored as text read as numbers in Data quality. Its six workflows build from an
  empty canvas by its manual. Keep points inside the area now has no worked example, and says so.
- **A column's kind is declared** in Apply ruleset's Inspector: number, category, or true or false. Apply ruleset 0.7.0.
- **A map can be coloured by what rules concluded.** Map patch release.
- **A manual can ask for a file of its repository** to be downloaded and chosen, where a widget takes a file, not a URL.

## 0.58.0 — 2026-11-08

- **Tabular data reads Excel workbooks** (`.xlsx`): choose the sheet, and it is set up as a CSV is. The step says which
  sheet it read. Tabular data 0.8.0.
- **Fixed: Next rows did nothing** in the import dialog's After table, Relate's preview and Select rows' preview. Only
  the Results view listened for it. Relate 0.9.1, Select rows 0.4.1.
- Two browser tests that need the NYC package, and so were skipped in every gate, had gone stale: one expected four
  workflows where the example has six. Both now pass, and the gate is run with the package.

## 0.57.0 — 2026-11-08

- **Tabular data is on the standard Inspector and dialog** ([186](docs/experiments/186-one-standard-inspector.md)).
  The Inspector says in one sentence what the step reads, and **Configure…** opens the import, now headed with the
  step's name and closed by **Cancel** or **Apply**. *Convert the source table on each run* is in the dialog and can be
  changed without reading the file again. Tabular data 0.7.0.
- **Fetch the table is a button of its own**, under Settings, no longer a word inside a notice.
- **The datum diagram** in the terrain models note shows how the heights a terrain model gives relate to the geoid,
  the ellipsoid and local sea level.
- The NYC, Brazil and rules manuals say **Configure…** and **Apply**.

## 0.56.0 — 2026-11-08

- **A computed column states its unit and what it measures**, beside the rule that makes it
  ([188](docs/experiments/188-rules-that-compute-and-show-their-table.md)). The output table carries both. A new column
  without a unit is said, not refused. Apply ruleset 0.6.0. The rules worked example now states every one.
- **The run's notice counts unreadable values apart from empty ones.** "66 records could not be read" is now "63
  records could not be read as declared, and 3 records have no value".
- **Fixed: the offline worker left a failed background fetch unhandled.** In WebKit it surfaced as a page error naming
  `sw.js`, and failed ten to fifteen tests in each CI run. Whether this clears them is known when CI has run.
- **Lab parity records corrected:** every claim now matches the result it names (`validate:parity` passes). The
  corridor's claim is to release 0.2.0, which is the one the lab checked.

## 0.55.0 — 2026-11-08

- **Derive a value is retired into Apply ruleset**
  ([188](docs/experiments/188-rules-that-compute-and-show-their-table.md)). Its four uses in the South London and
  Nigeria examples are Apply ruleset steps now, with one rule for every record; every output of the four workflows
  gives the same rows as before, checked by digest. A saved workflow with a Derive a value step opens with it changed
  into an Apply ruleset step, stamped, and asks for the units of what it combines. Apply ruleset 0.5.0; Derive a value
  1.0.0, retired.
- **A worked example of every rule feature**, on made-up data: *Rules on synthetic data*, four workflows with a manual
  that builds them from an empty canvas.
- **Settings are declared in the rules dialog**: a name, a value and a unit, for a threshold changed without rewriting
  a rule.
- **Only the columns the rules read need a unit.** A sum or difference of two different units is refused while the
  rule is written.
- **Fixed: a condition on a category never held.** A value typed for a category column, such as *clinic is Hillside*,
  was stored as text no record could equal. It is now the category, as the record's value is.
- **An Apply ruleset step lists its input in the Inspector**, as every step does, and the step after it is offered
  the columns and values its rules add.

## 0.54.0 — 2026-11-08

- **A rule can read the previous row** ([188](docs/experiments/188-rules-that-compute-and-show-their-table.md)).
  In Apply ruleset's dialog, either side of a computed value can be a column *in the previous row*: new cases are a
  cumulative count minus the count in the previous row. Apply ruleset 0.4.0.
- **The rows are sorted inside the step**, above the rules: by a column, dates first, within each place or group, and
  the previous row is the row recorded before, or the day, week or month before. The file's own order is never used.
  The preview shows Before, Sorted and After.
- **What has no single previous row is said:** the first row of a place, a missing week, and a week recorded twice
  give no value and are named. A count that falls is kept and named.
- **Not yet:** rebuilding the Nigeria and South London workflows with Apply ruleset, the synthetic repository's
  workflows, and retiring Derive a value.

## 0.53.0 — 2026-11-08

- **Select rows by value is on the standard Inspector and configuration dialog**
  ([186](docs/experiments/186-one-standard-inspector.md)). The Inspector says in one sentence what the step keeps, and
  after a run how many rows it kept and left out. The column, the values or the range are set in **Configure…**,
  which shows how many rows they keep, and the table, before **Apply**. Select rows 0.4.0. Saved workflows open as
  they were.
- **186 has its counts:** of the 24 widgets the published examples use, Relate and now Select rows meet the standard.
  Moving the rest, in order of use, is what closes it.
- The NYC and Brazil manuals are rewritten for the dialog.

## 0.52.0 — 2026-11-08

- **A rule can compute a new column** ([188](docs/experiments/188-rules-that-compute-and-show-their-table.md)). In
  Apply ruleset's dialog, a conclusion can be *a computed value*: *houses without a death* is *houses* minus *deaths*.
  Plus, minus, times or divided by; each side a column, a value another rule computed, or a number. A rule can apply to
  every record. Apply ruleset 0.3.0.
- **The rules dialog shows Before and After**, updated as you edit: the records as they arrive, and with the new
  columns and the rule each matched. Each rule says how many records it matched.
- **Divisions by zero, missing values and disagreeing rules are said in words**, in the dialog and in the run, and
  the record is named. Nothing is filled in.
- **A wide table is read as the file had it:** one record per subject, its columns by their own names. All four
  Derive a value steps in the South London and Nigeria examples give the same table through Apply ruleset.
- **Apply ruleset has a manual page.**
- **Not yet:** rules that read the previous row (new cases from a cumulative count), the sort they need, and
  retiring Derive a value. The worked examples still use Derive a value.

## 0.51.0 — 2026-11-07

- **Cases by period counts weeks starting Sunday** ([187](docs/experiments/187-two-ways-to-an-epidemic-curve.md)).
  Choose *week, starting Sunday (epidemiological week)* for data like Brazil's, whose weeks start on a Sunday. The
  Monday week (ISO 8601) is unchanged. Cases by period 0.2.0.
- **Cases by period can take a table.** *Records arrive as: points, or a table, each row a count.* The run could
  already read a table, but nothing in the Inspector could choose one. A series read from a table keeps its unit.
- **The Brazil epidemic curve uses Cases by period.** The same 51 weekly totals, with the kind of date stated: the
  source does not say whether a week is of onset or notification, so it is *a date of unstated kind*.
- **A weighted curve says what it counted.** Snow's curve said *616 records*; it is 616 deaths from 43 records, and now
  says *616 cases from 43 records*. Chart 0.11.1.
- **Cases by period has a manual page.**

## 0.50.0 — 2026-11-07

- **Experiment 185 is validated** ([185](docs/experiments/185-one-step-for-every-lag.md)). Validation Lab check 38
  compares one Regression fitting a model per lag with pandas lags and statsmodels, in CPython and in Pyodide, and
  agrees. The live MODIS run of the rebuilt 2010–2025 workflow reproduces experiment 182's figures.
- **Each model states its own counts.** With several models, each model's line gives its rows, its strata used and
  dropped, and its own dispersion. The heading gave the first model's dispersion as if it were every model's.
  Regression 0.5.1.
- **No limit on how many shifts Relate brings.** The limit of 24 was chosen, not measured. Measured on 77,740 rows:
  about half a second per shift, linear to 384 with nothing failing. Relate 0.9.0.
- **Not changed:** a shift at which no row matches still stops the step, instead of giving an empty column. Recorded
  in 185 for a decision.

## 0.49.0 — 2026-11-07

- **The Brazil lag workflows use one Relate and one Regression** ([185](docs/experiments/185-one-step-for-every-lag.md),
  stage 3). The 2024 workflow has 14 steps instead of 31, and 2010–2025 has 18 instead of 43. Every model gives the
  same estimates as the separate models it replaced. The lag chart's horizontal axis is now the shift in days.
- **An adjusted variable can follow the shift.** With several models, tick *follows the shift* under an adjusted
  variable, and each model is adjusted for its own column: the rain at its own lag beside the temperature at that lag.
  One column per model, filled in Relate's order and each changeable. Regression 0.5.0.
- **A chart after a several-model Regression is offered its columns**, shift_days among them, before a run.
- **A second Relate with several shifts keeps the first one's shifts.** It replaced them, so the models lost their
  shift_days and the run failed. Relate 0.8.2.
- **Not yet checked:** the live MODIS run, so the 2010–2025 figures recorded in experiment 182 are not yet reproduced
  by the rebuilt workflow; and no Validation Lab check covers the several-model table.

## 0.48.0 — 2026-11-07

- **Regression fits one model per exposure column** ([185](docs/experiments/185-one-step-for-every-lag.md), stage 2).
  Under Exposure, **Also fit, one model each, with** offers the table's other columns, such as Relate's shift columns.
  Each ticked column gets the same model with only the exposure swapped, fitted on its own rows: a week with no value
  at one shift is left out of that model only. The models come out as one table with the columns exposure,
  shift_days (where Relate recorded the shift), role, term and statistic. A column that cannot be fitted is a row
  saying why. Regression 0.4.0.
- **Relate with several shifts offers the right columns to the next step.** A following step was offered the single
  shift's column and period helpers, which a several-shift run does not make, and not the shift columns it does.
  Relate 0.8.1.
- **Not yet done:** the Brazil lag workflows still use one Relate and one Regression per lag. Rebuilding them, and
  comparing every model with Validation Lab checks 36 and 37 and the 2010–2025 figures, is stage 3.
- **Checked:** the unit suite, and the new browser check and the Relate panel checks in Chromium and WebKit; the full
  gate in Chromium.

## 0.47.0 — 2026-11-07

- **Relate is the first step with the standard panel and dialog** ([186](docs/experiments/186-one-standard-inspector.md)).
  Its panel shows the name, the two inputs, one sentence saying what it will do, **Configure…**, one line of what the
  last run gave, the Manual, Evidence and Version links, and Duplicate and Remove. Everything else is in its dialog:
  - **Settings:** what to match on, what to bring across, how keys are compared, a date within a period, and the list
    of shifts, which can now be set: one column per shift.
  - **Preview:** the join these settings would make, with its effect on each numeric variable, the Methods note and
    the table, before anything is applied.
  - **Decisions:** what happens to rows that did not match. Neither choice is ticked to begin with.
  - Nothing changes until **Apply**. Cancel, × and Escape leave the step as it was, and ask first if something was
    changed.
- The NYC and Brazil manuals are rewritten for the new dialog. Saved workflows open as they were.

## 0.46.0 — 2026-11-07

- **Micro-workflows are retired.** No worked example used one. A workflow saved with one refuses to open and names
  it; rebuild the steps it held from the palette, where every one of them still is. Nobody outside the project builds
  on it.
- **Tidy works the same at any zoom.** Pressing it twice now says "Already laid out in order" instead of moving the
  steps again, because it measures each step's own height, which zoom does not change.
- **Relate can bring one column per shift** when a saved workflow lists several shifts: the first step of
  [185](docs/experiments/185-one-step-for-every-lag.md). Every row is kept, and the empty rows are counted for each
  shift. The Inspector does not offer the list yet; it comes with Relate's standard dialog.

## 0.45.0 — 2026-11-07

- **Every word is readable.** Nothing on screen is smaller than 14 px, body text is 16 px, and the faint grey text
  passes WCAG's 4.5:1 contrast in both light and dark themes. Measured on the Workflow tab, the Notes tab and the note
  dialog: words below 14 px went from 96–99% to none, and words below the contrast bar from a third or more to none.
- **A step's inputs can be connected from the Inspector.** Under **Inputs**, each input, named in plain words, lists
  "Not connected" and every step that can feed it; choosing one connects it, as dragging to the port does. Dragging to
  a small port is hard to see and, on a large workflow zoomed out, nearly impossible. Mean center, Point comparison,
  Privacy and Catchments now use this list instead of their own; nine widgets still have their own and move when the
  Inspector is standardised.
- **Tidy stacks steps by their height**, so taller steps no longer land on top of each other.
- The tab bar scrolls sideways on a narrow screen instead of widening the page.

## 0.44.0 — 2026-11-07

- **A lab evaluation form, against Nielsen's ten usability heuristics.** Switch on **Lab evaluation** in Help; an
  **Evaluate** button then appears in the header and in the note dialog. Record what happens and what it costs under
  each heuristic, and **Save to laptop** as Markdown to read and JSON to merge. Hidden unless switched on, so nobody
  using Fieldwork for analysis meets it. Experiment 184.

## 0.43.0 — 2026-11-07

- **A note answers two questions about its sources instead of naming one form: whose words, and whose argument.**
  *Whose words*: the source's exact words, close to the source's wording, my words: one passage, my words: the main
  points, or not sure. *Whose argument*: what the works say, or what I make of them. Both optional. A note saved with
  0.42.0's form keeps it, read into *whose words*. Studies of source use keep these two apart, and none separates a
  précis from a summary (experiment 183).
- **The Add note dialog shows questions to ask of the part being written** — four each for Introduction, Methods,
  Results and Discussion — and follows the note if it moves. Hide them once they are habit; this device remembers.
- **The Notes page of the manual has an entry for each part of the write-up**: what it is for, how to build it, and
  its questions, from the CDC/TEPHINET scientific writing course built for FETP residents, in our own words. The
  examples now show each answer, including a sentence close to its source's wording beside a true paraphrase.
- **The Brazil notes answer both questions**, and the four that reported and argued at once are now two linked notes
  each: fifteen notes.
- Experiment 183 closes: the questions are in each part's manual entry, and a test holds them to the dialog's wording.

## 0.42.0 — 2026-11-07

- **A note that cites literature can say its form: précis, paraphrase or summary.** Chosen in the Add note dialog,
  which says what each means, with an **Examples** button opening a new Notes page of the manual: a few examples of
  each, drawn from the works the Brazil notes cite and from Snow, what each form commits the writer to (how much of the
  source to have read, what to watch for), and what to do with a note that is none of the three. The form shows as a
  label on the note. The form is optional: it opens on unstated, and **not sure** says the writer looked and could not
  tell. A form outside these is kept as written.
- **Experiment 183** asks whether the forms help people write better, and closes on an evidence search about improving
  academic writing.
- **The manual has its first page for part of the application rather than a widget**: the Notes tab.
- **The Brazil example's write-up carries what the mosquito meets.** Twelve notes on the Notes tab, seven of them
  citing thirteen open works, set the lag models' exposure — MODIS daytime land-surface temperature — against what
  *Aedes aegypti* meets: air at indoor resting sites, water in containers, and stored water in droughts. A review
  of the literature behind them is in the example repository. Nothing in the models changed. Experiment 182.
- **The Brazil example's provenance names where `tempmed` comes from**: InfoDengue's alertcity API, from airport
  stations in its Rio pilot and ERA5 reanalysis now. When that changed is not stated.

## 0.41.0 — 2026-11-07

- **The Brazil example widens to sixteen years.** A fifth workflow sets weekly cases 2010–2025 beside Terra's land
  surface temperature at five lags and two leads. Each week is compared only with weeks of the same municipality,
  month and year, and the model adjusts for that week's rainfall. Played back live: 1.020 per 1 °C at 8 weeks before
  and 1.021 at 6, and 1.005 for both leads, a quarter of 2024's 1.061. Still not a finding: the intervals allow nothing
  for correlation between weeks. Experiment 182.
- **Regression takes several strata columns together**, one stratum per combination: choose a column, then
  **Together with**. Validation Lab check 37 agrees with statsmodels.
- **Select rows by value can leave values out**: **Every value except those I tick**.
- **Relate a column can relate a table to itself, shifted**, for rainfall *k* weeks before each week. A second shifted
  date on one table is kept as `_shifted_2`.
- **A satellite search reads every page**, with no 500-item limit, and keeps only the files its reader reads. Sixteen
  years of MODIS over Rio de Janeiro is 2,891 items in 19 s, 5.9 MB stored instead of about 14 MB.
- **A run computes steps that do not lead to an output yet**, when their inputs are connected, so the next step can be
  set up against their table. One that fails is named in its Inspector, and the run goes on.
- Fixed, each found building the sixteen-year workflow:
  - **A large search could not be saved.** Every later edit was lost; searches are now kept in the browser's larger
    store.
  - **Join decisions over many rows were lost on save.** Each was stored with every unmatched key written out; now a
    short digest, and a decision saved the old way still holds.
  - **Relate offered the second table's value column only after a run**; now from the table's declaration.
- Validation: Chromium locally; WebKit in CI.

## 0.40.0 — 2026-11-06

- **Satellite files are read several at once**, and a run of them is about three times faster in a browser: three
  months of MODIS over Rio de Janeiro's 92 municipalities in 23 s instead of 70, ten NYC Sentinel-5P overpasses in 22 s
  instead of 47. The table is the same either way. Experiment 182.
- **A file that fails is tried again**, three times; one that still fails stops the run and is named. On 2026-11-06
  one *Failed to fetch* among 180 files stopped a live run without saying which.
- **A MODIS file is read once per session**, as Sentinel-5P files already were, so the Brazil lag workflow no longer
  reads every file twice.
- Measured and not built: decoding in a worker pool. It blocked the page for a tenth of a second over a whole run
  either way.
- Validation: Chromium locally; WebKit in CI.

## 0.39.1 — 2026-11-06

- **The Brazil lag models get a falsification test, and it fails.** Two lead models, the temperature 2 and 4 weeks
  *after* each case week, sit on the lag-response plot at −2 and −4. Played back live: 1.061 per 1 °C two weeks after,
  against 1.063 eight weeks before. Later weather cannot cause earlier cases, so these models trace one year's season,
  not an effect of temperature. Experiment 180.
- Validation: Chromium locally; WebKit in CI.

## 0.39.0 — 2026-11-06

- **Chart draws an estimate with its interval**: a point with a whisker at each category, from any table that
  declares an interval, as every Regression table now does. For a ratio, a log scale and a dashed line at 1 are on
  by default, and the figure says why. Both can be turned off in the Inspector. A category declared a number is placed
  as one. Experiment 181.
- **Append rows stacks any number of tables in one step**: **＋ Add a table** adds a port, each table gets its own
  label, and the labels can be declared numbers in a unit. A label declared a number that is not one is a data
  quality finding; the rows are kept. Workflows saved with two tables load unchanged.
- **The Brazil dengue example's fourth workflow ends in a lag-response plot**: the five lag models' rate ratios per
  °C with their 95% intervals, from one Append rows, one Select rows and one Chart. Validation Lab check 36 rebuilds
  it with pandas and agrees on every number, in CPython and Pyodide.
- Fixed in Chart's Inspector: *Chart enhancement* read *Classic bars* while Vega-Lite drew the chart, unless Vega-Lite
  had been chosen explicitly.
- Validation: Chromium locally; WebKit in CI.

## 0.38.1 — 2026-11-06

- **A run that reads satellite files shows it is working.** While Sample satellite files at points or over areas
  reads its files, a panel at the foot of the page names the step, turns, and counts the files read, *Reading
  satellite files: 40 of 92*, with a bar; the Run button turns and the run's state says the same. A year of MODIS
  files over Rio de Janeiro takes about five minutes, and the NO₂ month over New York City a few; until now the page
  showed only *Running…*. Motion stops where the device asks for reduced motion; the count stays.
- Validation: Chromium locally; WebKit in CI.

## 0.38.0 — 2026-11-06

- **Relate a column matches a date to the period that contains it, and can shift it first.** Weekly cases against a
  satellite's 8-day periods, and a lag of *k* weeks as a shift of 7*k* days fewer. The shifted date and the matched
  period stay on every row, and a date inside two periods is refused by name.
- **The Brazil dengue example has a fourth workflow**, *Did warmer ground weeks earlier go with more cases?*: Terra's
  land surface temperature 0, 2, 4, 6 and 8 weeks before each week, beside the week's cases, in five Poisson models
  with municipality and month. Played back live. The rate ratios run from 0.963 per °C at 4 weeks to 1.063 at 8; the
  example says plainly why they are a demonstration, not an effect.
- Fixed in Relate's Inspector: choosing the first of the period columns lost the choice and closed the section.
- Validation: Chromium locally; WebKit in CI.

## 0.37.0 — 2026-11-06

- **Buffer study area is retired.** Its two uses are met elsewhere. To fetch data beyond an area, Street network and
  Polygon layer each have their own margin; the Snow isochrone example now sets the network's to 750 m, the same
  extent as before. For a cross-border study, the study area itself straddles the border, drawn or picked on both
  sides. A workflow saved with the widget is refused on loading, as for every retired widget; nobody outside the
  project builds on it.
- **A flaky test made steady:** "Reset example only where there is a published example" pressed New project before
  the page had finished checking itself, and failed twice in CI on slow runners. It now waits.
- Validation: Chromium locally; WebKit in CI.

## 0.36.0 — 2026-11-06

- **Land surface temperature in °C by default, or °F or K.** MODIS states kelvin; Sample satellite files at points or
  over areas now reports degrees Celsius unless told otherwise, with Fahrenheit and the file's kelvin offered. The
  conversion is exact and stated on the result and in the receipt.
- **Every file is read for its own unit and scale factor.** A MODIS file states both in its tags; each one opened is
  checked, a file stating another unit or scale stops the run with its name, and the result says whether every file
  stated them.
- Validation: Chromium locally; WebKit in CI.

## 0.35.0 — 2026-11-06

- **The Brazil dengue example has a satellite workflow**, *How hot was the ground in each municipality?*: MODIS
  land surface temperature over the 92 municipalities for every 8-day period of 2024, from Terra and Aqua. Played back
  live: 180 files read in about 4 minutes in a browser, 8,188 rows, 8,064 with a mean.
- **Sample satellite files at points or over areas takes a study area.** A study area's units, such as municipalities
  picked from geoBoundaries, are read as they are, with no polygon layer in between.
- **Fixed: half the state read as no cell.** Planetary Computer leaves the satellite off some 2024 MODIS items, and
  they were read as a third satellite; the satellite now comes from the product's name where the item does not say.
- **Fixed: the study area dialog's sections remembered being open**, so the click that opens one closed it.
- Validation: Chromium locally; WebKit in CI.

## 0.34.1 — 2026-11-06

- **A step's table is one button away even before a run.** After opening a project or reloading, a table step's
  Inspector said only that the workflow had not run, which read as "no table view". It now offers **Run and view
  this table**. A table read from a URL still has to be fetched first, in Tabular data.
- **Select rows by value greys the rows it dropped**, in its Before view, and says how many and by what rule.
- **Checkboxes sit beside their labels** everywhere in the Inspector. In Total within groups each box had a line of
  its own above its column name.
- Validation: Chromium locally; WebKit in CI.

## 0.34.0 — 2026-11-06

- **Sample satellite files at points or over areas.** The sampler takes a polygon layer as well as points, and reads
  MODIS land surface temperature (8-day, 1 km, on Planetary Computer) over each area: the cells whose centre is in
  it, one row per area per period per satellite, Terra and Aqua kept apart. Every row says how many cells the mean
  rests on and how many days were clear. The quality rule is the practitioner's choice, since MODIS recommends none:
  produced, with an average error of 2 K or less. Sentinel-5P is still read at points. Experiment 180.
- **Find satellite products offers MODIS land surface temperature** under Surface heat, with its licence (NASA
  Earthdata: open, CC0 unless marked) and citation read at source.
- Validation: Chromium locally; WebKit in CI. Read in Node over the 92 Rio de Janeiro municipalities from real files;
  no lab check of the area reading yet.

## 0.33.0 — 2026-11-06

- **New worked example: dengue in Rio de Janeiro state, Brazil, 2024.** Two workflows from an empty canvas: the
  state's weekly epidemic curve, and notified cases per 100,000 residents for each of the 92 municipalities on a map,
  from 54.6 in Nilópolis to 15,081 in Resende. The data are an extract of DATASET_MULTIMODAL_V8 (Zenodo, CC BY 4.0),
  committed to the example with its findings: epidemiological week 1 missing, the last week doubled, and satellite
  columns that are monthly values repeated weekly. It has a Manual tab. Experiment 180.
- **Rate with a denominator and Cases by period can be added from the library.** A new node starts with its fields
  empty, and saving refused that, so neither node was ever created. Known since October and recorded in TODO; fixed
  now because the Brazil example needed Rate. An empty field is now refused when the workflow runs, with the same
  message. One widget remains unaddable: Compare level to elevation.
- **A study area takes units whose rings meet at a single point**, such as an island touching another at a corner,
  as the OGC rule allows. Quatis and Rio de Janeiro city were refused.
- **Reading a file as wide no longer blocks on repeated subjects.** The dialog still suggests reading it as long;
  read as wide, every row is kept and each repeat is reported in Data quality.
- **Join a table to the study area counts units, not parts.** A municipality's islands were each reported as a
  repeated name.
- Validation: Chromium locally; WebKit in CI.

## 0.32.0 — 2026-11-06

- **Sample satellite files at points reads the nearest pixel across the file's chunks** (widget 0.2.1). A point near
  the edge of one of a file's compressed chunks was read from the nearest centre in that chunk, though a centre across
  the edge could be nearer; and a point between two chunks of wide pixels could be missed. Found by the validation
  lab's new check 35, which re-reads a Sentinel-5P-shaped file with h5py and recomputes every pixel and row: it now
  agrees, in CPython and in the browser kernel. Only points within about half a pixel of a chunk edge were affected; a
  real orbit file has chunk edges every 225 ground pixels and every 2,086 scanlines.
- **Products carry their citations.** Find satellite products and Search a satellite catalog show the dataset
  citation the producer asks for, with its DOI as a link. The three Sentinel-5P products on Planetary Computer carry
  ESA's Version 02 citations, for the processor 2.x files served for June 2023, read on 6 November. The receipt states
  the citation read, or that nobody has read one.
- **The Relate dialog's preview marks the join's columns**, Matched on and Brought across, as View this table does.
  The preview was also squeezed to a single line in a short dialog; it now shows its rows.
- Validation: Chromium locally; WebKit in CI. Lab check 35 in CPython 3.13 and in Pyodide.

## 0.31.0 — 2026-11-05

- **Relate a column from another table matches on several columns together.** Choose **And also matched on** for a
  second key, such as `date` beside `site`: a row relates only where every key agrees. It can also bring the second
  table's **value column** across, such as a monitor's reading in ppb.
- **Joins show their keys.** In **View this table**, each key column is tinted and labelled **Matched on** in every
  *Before* and in *After*, and the column added is labelled **Brought across**.
- **Sample satellite files at points names its id column after the points' source**, `site` for the NYC monitors, so
  the result relates straight back to the ground readings.
- **NYC example, sixth workflow: _Did the satellite see the city's NO₂?_** Sentinel-5P NO₂ at the four NO₂ monitors,
  1 to 14 June 2023, beside the monitors' own readings, matched on monitor and day. Days where Queens College 2 has
  no ground reading are kept and named. Played back live in Chromium on 5 November: 19 files read, 76 rows, 22 values
  passing the quality rule, 47 below it, 7 days without an overpass (experiment 179).
- Validation: Chromium locally; WebKit in CI.

## 0.30.0 — 2026-11-05

- **A whole country can be a study area.** Uganda at ADM0 drew nothing: its outline, 1.4 MB, was refused against a
  1 MB limit sized for the browser's smallest store, in a line easy to miss, with advice to choose a coarser level
  that ADM0 does not have. An outline taken from geoBoundaries or a file is now kept in the larger store (IndexedDB),
  as tables and point layers are, and the limit is gone. Shapes drawn by hand are kept as before.
- **Every part of a unit is kept.** A country or district with islands used to keep only its largest part: Uganda
  lost 47, the islands of Lake Victoria among them.
- **A refused outline says so where you are looking**, in the dialog's status line.
- Validation: Chromium locally; WebKit in CI. The real Uganda ADM0 applies with all 48 parts.

## 0.29.1 — 2026-11-05

- **Sample satellite files at points works on Pages.** In 0.29.0 the file reader it loads, h5wasm, was not published:
  files left out of the offline download were also left out of the site. The MapLibre worker behind the vector
  basemaps was missing the same way, which may have stopped those basemaps drawing on Pages. Both are now published
  and still not downloaded for offline use.
- Validation: Chromium locally; WebKit in CI.

## 0.29.0 — 2026-11-05

- **Sample satellite files at points** (new, under Spatial operations): connect your points and the files **Search a
  satellite catalog** found, and run. At each point, for every overpass, it reads the value of the pixel whose centre
  is nearest, fetching only the parts of each file it needs, in the browser. The result is a long table: the value
  where it passed the product's quality rule, the value as read, `qa_value`, and where there is no usable value, which
  gap it is: **no overpass**, **no retrieval**, or **below quality threshold**. Nothing is filled. Sentinel-5P NO₂ on
  Planetary Computer is the first product it reads, with no account. Read live at two NYC ozone monitors on 7 June
  2023: both pixels had `qa_value` 0.74, just below the 0.75 threshold.
- **Quality rule:** the NO₂ product's readme says above 0.75 and its manual's table at or above; the Inspector lets you
  choose, and the result says which. The comparison is made on the stored integer, so a stored 75 is not wrongly
  failed as 0.74999998.
- **One overpass, two items:** Search a satellite catalog now shows each item's processing stream (near real time or
  offline) and orbit, and keeps only the offline item of an orbit by default, so no reading is counted twice. 0.28.0
  called the two NO₂ items over NYC on 7 June 2023 two overpasses; they are one.
- **Cost:** an offline orbit file is about 600 MB, stored in large compressed chunks; expect about 10–15 MB per
  overpass, much the same for 2 points as for 50. From the machine this was built on, the browser read that storage at
  35–55 seconds per MB: the live read took 8.3 minutes.
- New dependency: h5wasm 0.10.3 (NIST), loaded only when a file is read and not stored for offline use.
- Validation: Chromium locally; WebKit in CI. The live read runs only on request (`SATELLITE_LIVE=1`); the gate reads a
  Sentinel-5P-shaped file made on the spot, by range, through the same worker.

## 0.28.1 — 2026-11-05

- **Search a satellite catalog** no longer needs a Study area. With none connected, type the area's west, south, east
  and north edges in the dialog, as in JLT's STAC Browser; the dialog says what is wrong with an edge until the four
  make an extent, and draws the area before you search. A connected Study area still fills it. In 0.28.0 the Search
  button stayed grey without one and the dialog gave no way forward. The run records where the area came from.
- Validation: Chromium locally; WebKit in CI.

## 0.28.0 — 2026-11-05

- **Find satellite products** (new, under Sources): type a research topic or a measurement, such as NO₂, aerosols or
  ozone, and see which satellites and products measure it. Each product says what it measures and its unit, whether it
  needs sign-in, its licence as read from the licence itself, whether a browser can read it, and its quality rule.
  Products needing no sign-in come first. Adapted from JLT's EO Satellite Guide, in Fieldwork's dialog style.
  Experiment 179.
- **Search a satellite catalog** (new, under Sources): connect the chosen product and the study area, choose the dates,
  and search the product's catalog. Three columns, after JLT's STAC Browser: the search, the study area with each
  overpass's footprint, and each file with its sign-in, licence as read, whether a browser can read it and the
  attribution to use. Reads catalog records only; it says that completeness is not known until a file is read.
  Checked against Planetary Computer from a browser: 2 Sentinel-5P NO₂ items over New York City on 7 June 2023.
  _Corrected in 0.29.0: they are one overpass, orbit 29273, in two processing streams, not two overpasses._
- Custom studs and known naming violations are no longer capped by count: each states its own reason.
- Validation: Chromium locally; WebKit in CI.

## 0.27.1 — 2026-11-05

- **In the write-up, under** now sits just below **Results tab name** in a Map, Table or Chart's Inspector. In 0.26.0
  it was the last field, below Definition and Connections, and was easy to miss.

## 0.27.0 — 2026-11-05

- **Point data reads points from a table in the workflow**, as geopandas' `points_from_xy` does. Connect a table and
  name its **x (longitude)** and **y (latitude)** columns. A row whose coordinates are empty, not numbers or out of
  range is kept with no position and counted, never a refusal of the table, and the result says how many rows share a
  position. Read as CRS84. Point data 0.4.0; lab check 34 agrees with geopandas. Experiment 178.
- **The NYC example has a study-area map for the Introduction**: the five boroughs from geoBoundaries and the six
  ozone monitors, read from the authors' site-day file. Its manual builds it from an empty canvas.
- **A boundary unit whose name repeats is listed with where it lies.** US counties carry no state, and five are
  called Richmond; they now read *Richmond · 40.58° N, 74.17° W* and so on. Study area 0.5.1.
- Fixed: ticking several columns at once in Total within groups kept only the first (0.2.1). The Country field's
  label no longer reads as the whole country list.
- A widget under Sources may now read data already in the workflow when it can run without it; only one that
  requires it is treated as a transform. The naming ledger no longer caps how many known exceptions may stand: each
  is held to its own reason and what would clear it.
- Validation: Chromium locally; WebKit in CI.

## 0.26.0 — 2026-11-05

- **Choose where a figure goes in the write-up.** Every Map, Table and Chart output has **In the write-up, under**:
  Introduction, Methods, Results or Discussion. Results is the default. A study-area map can now open the
  Introduction. The receipt states the section and whether it was chosen, and a validation rule checks that the note
  describing the figure is filed in the same section. Map 0.20.0, Table 0.7.0, Chart 0.10.0. Experiment 177.
- Validation: Chromium locally; WebKit in CI.

## 0.25.0 — 2026-11-05

- **The Two-by-two table reports a rate ratio.** Under **The outcome column holds**, choose **events and units at
  risk**, then name the value holding the events and the one holding the units at risk (houses, people, person-time).
  The figure shows each group's events, units at risk and rate in the letters $a_1$, $n_1$, $a_0$, $n_0$; the
  Methods note writes the ratio and its log-normal interval in those letters. Units at risk need not be whole numbers.
  A group with no events keeps its counts and says why there is no ratio. Two-by-two widget 0.7.0.
- **A declared design decides whether a rate ratio may be reported**: under a cohort or an ecological design, as for a
  Poisson regression, and the step stops under any other, naming the reason. With no design connected it keeps its
  name.
- South London's *Deaths per house, by water company* reads Table IX through the two-by-two: **8.40 (6.84 to 10.32)**,
  the same to the last digit. A table of deaths per 10,000 houses sits beside it. Lab check 27 compared the new path
  with statsmodels on all four of its comparisons and it agrees.

### Retired

- **Rate ratio with an interval**, into the Two-by-two table. It could read only a Rate step's result, South London
  was its one user, and its arithmetic was already shared with the two-by-two. Retired outright, with no deprecation
  period, because nobody outside this project uses it. **A workflow saved with one refuses to open**, naming it:
  rebuild the step as a two-by-two on the table the Rate read. Experiment 161, step 6.

### Validation limits

- Chromium locally; WebKit runs in CI.

## 0.24.1 — 2026-11-05

- **A slow download is no longer stopped after two minutes.** Fetching a table from where it is published now shows how
  much has arrived ("1.5 of 8.8 MB") and offers Stop; there is no time limit. Found when Zenodo answered at once and
  then sent the NYC package at about 5 KB/s, and the old limit called a working download a failure.
- Regression is checked by the validation lab (check 33) against statsmodels on the Salmonella and NYC models: it
  agrees to 1e-10 or better. The check found one defect, recorded in TODO: a separated term (no finite estimate) is
  shown as an ordinary odds ratio, without a warning.

## 0.24.0 — 2026-11-04

- **Regression follows the declared study design**, read from the same declaration the Two-by-two table reads. A rate
  ratio is reported under a cohort or ecological design; an odds ratio wherever the two-by-two allows one, named the
  prevalence odds ratio under a cross-sectional design. A Poisson model under a case-control or cross-sectional design,
  or any model under a case series, stops and says why. With no design connected, nothing changes. Experiment 176.
- **A regression appears in the N3 & evidence view**: the fit as `fw:RegressionModel`, each coefficient as an
  `fw:EpiEstimate` naming its term, interval method and level. Two SHACL shapes check it, and the two-by-two's
  estimates are now checked by the same shape. Regression widget 0.2.0.
- Fixed in the ontology: the interval properties were declared for rate ratios only, so under inference every
  two-by-two estimate would have been read as a rate ratio.
- Not yet: the Rate ratio widget does not follow the same licences, and no worked example declares a design for a
  regression.

## 0.23.0 — 2026-11-04

- **A table holds up to 250,000 rows, from a file of up to 40 MB** (was 20,000 rows and 5 MB). The number was measured,
  not chosen: at 250,000 rows importing, saving, reopening, selecting a date range, panel charts, regression and export
  all completed in Chromium; at 500,000 the page stopped answering, and at 1,000,000 the tab crashed. A panel chart of
  250,000 points takes about 30 seconds to draw. Experiment 175.
- Regression fits up to 250,000 rows; panel charts draw up to 250,000 points.
- The regression kernel downloads at 37 KB, down from 117 KB.
- Limits: measured on one Mac in Chromium, with tables of seven columns. Not measured in WebKit or on a smaller machine.

## 0.22.0 — 2026-11-04

- **A table's rows are kept in the dataset store, not in the saved workflow.** Every other input already kept its data
  once in IndexedDB with the workflow holding a reference; Table input kept its rows inline, so a large table (NYC's
  92-column wide read) could not be saved within the browser's local storage. Rows are now stored under a content key
  (`table-<rows>-<hash>`) set on every save. Exports are unchanged and still carry the rows. This removes what held the
  20,000-row cap; the cap itself is not changed yet — experiment 175 measures where the application stops coping.

## 0.21.0 — 2026-11-04

- **Connect a dictionary to the data, explicitly.** After choosing which dictionary column holds what, a Connect step
  lists every column of the table with the dictionary variable that describes it: the same name connected, a near one
  (`sex*` for `sex`, `galiamelo*` for `galiamelo_apr2`) suggested and marked for you to check, the rest "not in the
  dictionary". Proposals and the check follow your connections.
- **Make a dictionary when the source has none.** Accepted descriptions become your dictionary for that source, kept on
  this device and offered to any other table reading the same file; **Download as a data dictionary (CSV)** to share it.
- Validation: Chromium locally; WebKit in CI.

## 0.20.0 — 2026-11-04

- **What the columns mean.** **Describe columns…** on a table opens a dialog for each column's label, unit and
  description. A data dictionary (CSV, Excel or Stata, from disk or from the same fetched zip) proposes them; you
  accept. The dictionary is matched mechanically against the table, missing counts included. A Stata file's variable
  labels are proposed at import. Table input 0.6.0, experiment 172.
- **Undescribed columns are a data quality finding**, in Data quality, on the node and in the write-up's Methods; never
  a refusal. A dictionary that disagrees with the table is one too.
- A regression's terms and a chart's panels show each column's meaning beside its name.
- Validation: Chromium locally; WebKit in CI.

## 0.19.1 — 2026-11-04

- **A fetched table already on this device fills itself.** Opening or running a workflow reads its table from the copy
  the device keeps, with no download and nothing to press; only a file not yet on the device needs **Fetch the
  table**. On the published 0.19.0, each NYC workflow stopped with "Select the node and choose Fetch the table".
- The table says where its rows came from, read from this device or downloaded, and the message stays.
- Notes' **Run workflows** counts only workflows that ran, and names any that still need their table fetched.
- Validation: Chromium locally; WebKit in CI.

## 0.19.0 — 2026-11-04

- **Regression**, a new widget: logistic regression (odds ratios) and Poisson regression (rate ratios) of an outcome
  on an exposure, adjusted for numeric, categorical and spline terms, fitted in Fieldwork's own kernel. Poisson takes
  strata as fixed effects and an offset. Intervals are likelihood-ratio (the default), Wald, scaled for
  overdispersion, or HAC for counts correlated from day to day. A declared case-control design allows logistic only.
  Experiment 167.
- **Published results reproduced on the authors' data.** NYC: ozone 1.061 (1.035–1.088) per 10 ppb, the coefficient
  and HAC standard error equal to the authors' archived R result to 12 significant figures. Salmonella: Galia melon
  adjusted for age group and sex, 96.4 (15.4–2067), published 96 (15–2100); against panel controls 18.4 (4.6–101),
  published 18 (4.6–100).
- NYC and Salmonella each gain a fourth workflow that fits these models; NYC's manual covers its.
- The detached manual opens over the canvas beside the library, lower than before, instead of over the Inspector whose
  fields it tells you to fill.
- Select rows offers its date range even before a fetched table's rows are on the device. Opened from the catalogue,
  NYC's 1 to 14 June showed as an empty text box until Fetch the table was pressed.
- Validation: Chromium locally; WebKit in CI. No independent laboratory check yet.

## 0.18.0 — 2026-11-04

- **A fetched file is downloaded once per device**, not once per workflow. It is kept by its digest and read from the
  device, checked again, whenever a table in any project names the same file. The table dialog reads the device's copy
  of a URL fetched before and offers **Fetch again from the source**. Experiment 170.
- A manual can say to reuse a node from another workflow of the project (**From this project**); NYC's second
  workflow now shares the first's table, so nothing is fetched or set up twice. Experiment 173.
- A fetched wide table's source file is kept by digest too, so several workflows on one file do not fill the save.
- **Every value the manual says to type has a Copy button**: names, subjects, titles, labels, units, dates, and URLs
  such as the Zenodo package's. A step inside a dialog names the dialog where its steps begin, so **New project** and
  **Create project** read as one action.
- A fetch that has not finished after two minutes is stopped and says so, instead of showing "Fetching…" forever.
- **Many columns are chosen in a dialog of their own.** A file with more than 12 columns shows a one-line summary and
  **Choose key columns…**, where names can be pasted (the manual's Copy gives them), found, or all unticked. Read long,
  such a file starts with nothing ticked instead of every column but one. Table input 0.5.0.
- **The detached manual stays usable above a dialog.** Opening Import tabular data (or any modal) no longer blurs it:
  it stays where it is, readable, scrollable and copyable, so the file to choose in a zip can be read off it.
- Validation: Chromium locally; WebKit in CI.

## 0.17.0 — 2026-11-04

- **The manual detaches** into a panel that stays beside you while you build in a project of your own: New project,
  the library and the canvas all stay in reach. Click a step when it is done; progress is kept on this device, the
  panel survives a reload, and **Close** ends it. Detach again from the Manual tab to resume at the first step not
  done. Experiment 173.
- Validation: Chromium locally; WebKit in CI.

## 0.16.0 — 2026-11-04

- **A chart can draw one panel per variable** on a shared axis, each with its own scale: visits, ozone, PM2.5 and
  temperature moving together through time. Bars or a line per panel, a period shaded across them all, a missing value
  as a gap. No second y axis. Experiment 174.
- NYC gains a third workflow, *Did visits move with the air?*, May to July 2023 with the smoke days shaded, and its
  manual covers it.
- A wide table's source file is kept on the device by digest, like other node data, instead of inside the saved
  workflow, which a 92-column file did not fit. An export still carries no rows of a fetched table.
- Validation: Chromium locally; WebKit in CI.

## 0.15.0 — 2026-11-04

- **A worked example can carry a manual**, shown in a new **Manual** tab: how to build each of its workflows by hand,
  step by step, the open one first. NYC is the first. The example's from-scratch test performs the same file, so a
  step that stops matching the screen fails a test. Experiment 173.
- Each step that adds a widget says to find it by name in the library's search.
- CI checks out the London example and keeps failed tests' screenshots and traces.
- Validation: Chromium locally; WebKit in CI.

## 0.14.0 — 2026-11-03

- **Select rows by value keeps a range**: From and To, for a column of dates or numbers. A long list of values can be searched. Experiment 171.
- A fifth worked example: ozone and child asthma emergency visits, New York City, 2016 to 2025. Its counts are fetched from the authors' Zenodo package when it is opened, and never held in the example.
- A table read from CSV can have up to 20,000 rows, as tables allow; points stay at 2,000.
- **A table can be fetched from a URL**, a zip included. The project keeps where it came from instead of the rows, so an export does not republish it, and another device fetches the same file by digest. Experiment 170.
- **Tables can be imported from Stata files**, Stata 8 onward, as well as CSV. Dates read as dates and missing values are empty; value labels are not applied. Experiment 169.
- **An interactive map plays through frames.** A join given **Frames from** keeps one value per frame on every part, such as a year; the interactive map then plays through them with one key for every frame, only while every part is in view. Nigeria's third workflow plays 20 birth cohorts. Experiment 168.
- An interactive map can import an OpenStreetMap extract as PMTiles, once, for the area it draws. The workflow keeps the spec and the device keeps the tiles.
- A polygon layer's key, figure and interactive map now agree on what shades it. A ruleset's classes are keyed by name, and the interactive map draws them.
- Two-by-two: Exposures to compare offers only columns holding the two chosen groups, and reads down one left edge.
- Nigeria carries an illustrative 20-year report and a fifth workflow. All three worked examples are laid out with Tidy.
- **Append rows**, a new widget: stack a second table's rows under the first, as pandas concat does, with the source of each row and a new primary key as options. Experiment 166.
- A fourth worked example: *Salmonella* Braenderup and melons, Germany 2021, a case-control study with two control groups.
- The two-by-two machines its formulas with several exposures too, once and in symbols.
- An interactive map can label polygon parts by any attribute they carry.
- A note cites works from a Citations tab. The note is marked with numbers and References is assembled from what is cited; References no longer holds notes of its own.
- Deduplicate records takes rows of one table: rows repeating the primary key are compared, exact copies merge, and a person decides the rest and which row stays.
- Import tiles works for a map of a study area or points, not only polygons.
- A table is no longer refused for a quality problem. Primary and secondary keys can be declared, and findings flag the node, fill a Findings tab in Data quality and reach the write-up.
- CI: `verify` is pinned to `ubuntu-24.04`, checks out all three examples, and a missing sibling now skips its test instead of failing it.
- **A map says its basemap is context.** Over an online basemap, Methods gains a machined limitation: the
  tiles can change or go, and no value depends on them.
- Validation is as gated per commit: Chromium and WebKit browser tests and the unit suite. The adjusted estimates the new examples publish are not reproduced; the app computes crude measures.

## 0.13.0 — 2026-11-02

Covers the work of 2026-10-30.

- **Fast editing no longer fails in Safari.** Every edit rewrote the page address, and Safari refuses more
  than 100 of those in ten seconds, which stopped the edit. It now writes only when the address changes.


- **Polygons are records.** *Join a table* takes a polygon layer and keeps what each polygon holds, and
  *Apply ruleset* reads polygons and returns classes a map can shade. Nigeria's 774 LGAs now reach a map,
  and a rule over two values, from an empty canvas. A table can hold 20,000 rows and a layer 1,000,000
  vertices, up from 2,000 and 200,000.

- **Study design asks how the exposures were chosen,** and the checklist reports how many were compared
  rather than flagging each as different from the declared groups.

- **A two-by-two compares several exposures on one node.** With a line list, tick the exposures and get
  one table with a row each, unranked, with rows left out counted and the number of comparisons
  stated. Under a declared case-control design it shows odds and no attack rates. Oswego's menu goes from 43 nodes to 3.

- **A two-by-two reads a line list directly.** Tick *Each row is one subject* and connect the list, with
  no count first. Measures now compute in FW's own Rust kernel. Reported values are unchanged.

- **A line list can be counted.** *Total within groups* gains **Count rows**, which says how many
  rows agree without reading their value, so a person-level line list reaches a two-by-two. It counts
  rows, not people: import one value column.

- **Every table widget shows its table, before and after.** **View this table** now sits at the top
  of the Inspector rather than below *Remove node*. It opens on the step's output, with a toggle to
  the table that came in, so a chain can be read one change at a time. A step with two inputs names
  each. If settings have changed since the run, the viewer says it shows the last run.

- **Study design asks what the selected design needs, and reads the workflow against it.** Selecting
  a design now shows its questions, and each answer writes a sentence into Methods. A checklist
  separates what Fieldwork read from the canvas from what you declared. Surveillance is no longer a
  design: it is a source, and a saved surveillance declaration is removed by migration.

- **A two-by-two with no design no longer claims one.** With no *Study design* connected it still
  computes every measure, now named by its arithmetic: ratio of row proportions, cross-product
  ratio, difference of row proportions. A line says so, and the receipt records it. Saved workflows
  run unchanged and give the same numbers, under the new names until a design is connected.

- **The epidemiology widgets write their own equations.** Rate, Rate ratio and Two-by-two now
  machine a note into **Methods** on the Notes tab every time they run, carrying each computation
  twice: once as the formula, once with this run's numbers substituted into it. Snow's two-by-two
  reads `OR = (844 × 19,115) / (166,810 × 18) = 5.37` as typeset mathematics, which is a line a
  reader can check with a calculator — the symbolic form alone would only restate a textbook. The
  claim that this is possible was written down on 2026-10-26 and the renderer that draws it was
  built on 2026-10-30; until now nothing had ever constructed one.
- **The two-by-two is written in a, b, c and d.** The four letters every textbook formula uses, and
  the ones an FETP trainee is taught, with what each one counts. The code has used them internally
  since it was written and showed them nowhere.
- **Each interval method is cited, or the note says no source has been read for it.** Katz 1978 for
  the risk ratio's interval and Woolf 1955 for the odds ratio's, both with DOIs and both looked up
  rather than written from memory. The unpooled Wald risk difference and the rate ratio's
  log-normal interval have **no** primary source and the note says so, because the construction is
  standard and the implementations consulted attribute it to nobody. A plausible-looking reference
  is worse than none: it is the point a reader stops checking.
- **A rate cites nothing, and says why.** There is no interval, so there is no estimator — the
  division is arithmetic and the multiplier is a scale. A reference list that was empty for an
  unstated reason would read as an oversight.

**What this does not do, stated because a typeset formula invites the assumption.** The equations
were read off each widget's own implementation, so they say what this application computes. That
the code matches what Katz and Woolf published is a different question, and the computations audit
that would answer it is recorded in `TODO.md` and does not exist. Nor does anything here check
whether a measure is estimable under the study design it was computed for: a case-control table is
still offered a risk ratio, and this change renders that formula beautifully.

- **Tables, maps and charts state their own shape in the write-up.** The three things a Results
  section is mostly made of could draw a figure, record a receipt for it, and put no words at all
  into the write-up. Each now machines a note into Results: a table names its columns as it spells
  them and reports empty cells as unknown rather than zero; a map lists its layers bottom to top
  with their feature counts, including any layer connected and not drawn; a chart carries the line
  it already stated — which had existed for weeks and reached no reader — and warns where a bar at
  zero may be a withheld value rather than a measured one.
- **The caption stays yours.** A caption states the subject, the population, the place and the
  period in your words, and none of that can be read off a table. What is machined is the material
  you write it from. An earlier build of this version called its output a caption, which claimed
  the writing rather than doing it.
- **Nothing machined writes its own number.** A figure's number depends on where it sits and on
  the venue being prepared, so it is worked out when a document is rendered rather than written
  into the text — right when machined and wrong the first time somebody moved a card.

See [experiment 151](docs/experiments/151-typesetting-an-equation-a-practitioner-wrote.md),
amendment of 2026-10-30, and [experiment 141](docs/experiments/141-organising-snows-notes.md)'s
amendment of the same date for captions, numbering and cross-references.

## 0.12.0 — In development

_A note on the number: `package.json` read 0.11.0 while the newest section below was 0.10.0, so
0.11.0 shipped without a section and some of the work recorded under 0.10.0 belongs to it. The
earlier sections are left as written rather than reshuffled — the dated record is the point — and
this section covers the work of 2026-10-25 and 26._

- **A map draws every layer you connect.** Wire a study area, a point layer and a polygon layer
  to one map and you got the polygons alone — while the Sources line under the figure, built from
  the connections rather than from what was drawn, named all three. A map's *ports* stopped
  depending on a mode in October; its *value* did not, so whichever port ranked highest built the
  figure and the rest were discarded before anything could draw them. That is the fourth layer lost
  this way — the study area, the facilities and the raster each went the same way and were each
  patched one at a time. The map now composes: the study area it sits on, every point layer beside
  it, and the polygons as a layer among them.
- **Polygon layers that carry names are told apart by colour.** Two reaches of a river were drawn
  in one hard-coded blue on the interactive map, and in two steps of a sequential ramp on the
  static plot — a ramp whose whole design is that a reader can rank the shades, over categories
  that have no rank. Named regions now take the categorical palette, and only while the colours
  stay distinct: past eight regions the colours would repeat, and a repeated colour reads as a
  grouping nobody claimed, so the layer keeps a single neutral fill and the names stay in the layer
  list and the popups. Travel-time bands are a sequence and keep the ordered ramp.
- **The map legend names what is on the map.** A figure drawing two reaches of a river carried a
  key reading *Modeled catchment, Observations, Sites* — none of which it drew. The fallback behind
  that had been left in place twice while the case in front of it was fixed. A layer whose features
  are named is now its own key.
- **Collect polygon layers works with the layers you have.** It offers six slots and required all
  six, so a widget for gathering *several* layers refused two with *"needs its polygons_3 input
  connected"*. One layer is required now; the rest are spare slots.
- **A study area reports its own size correctly.** A boundary of several parts — South London's
  32 sub-districts are one shape with 33 — reported *"0 vertices"* on its node, because the count
  read the first part's rings instead of its points. It reads 2,182 now.
- **A chart draws a table.** A rate, a total within groups, a derived value, a two-by-two — every
  one of them produces a table, and no chart in the application could receive one. Chart declared a
  single port, *Reasoning result*, and its Input mode offered a choice between two things that were
  not what you had; a table of deaths per 1,000 people across 32 sub-districts had nowhere to go.
  As the practitioner put it: *"If the table's role is to represent decisions, it's still a table
  and if it has categories with numeric values, it can be presented as a chart."* A reasoning
  result was always rows with a category column — Table already accepted all four shapes on one
  widget — so the distinction was about where the rows came from, not what they were. Chart now
  declares every port it can draw, requires none of them, and lets whatever you connect decide; the
  mode question is gone. A table says itself which column labels the bars and which number they
  carry, so nothing is asked of you. **And the bars are now the numbers.** A rate was being rounded
  to a whole number before it was drawn, which on those 32 sub-districts turned 16 distinct rates
  into 6 distinct bars — Battersea 5.11, Leather Market 5.30 and Camberwell 5.41 drew one identical
  bar, while Clapham 1.47 and Christchurch 1.56, nine hundredths apart, drew different ones. The
  variation between sub-districts is the whole point of the figure. A chart now states what its
  bars measure and carries the unit the table declared, so the axis reads "per 1,000 people"
  instead of "Recorded count", and the rate table carries that unit at all — it used to show a
  column headed *per 1,000 people* above the line *value in an unstated unit*. Snow's South London
  example draws its 32 sub-districts as bars, from the rate's own chart, so the figure keeps the
  caveat that the 1854 deaths and the 1851 census are three years apart.
- **Polygon layer acquires its own features, and has a panel to do it from.** The widget could
  read a GeoJSON file, and nothing in the application could tell it to: its naming property, its
  layer name and its optional study-area port could be set only by editing a workflow file, so the
  only polygon layers anyone ever saw were the ones a worked example shipped. It now has an
  Inspector with both ways in. The new one reads areas of a kind you choose — water, buildings —
  out of a published OpenStreetMap extract on your own computer, within the connected study area's
  bounds plus a margin you set, and offers a download link for the smallest catalogued extract that
  covers that box. The extract is read where it sits and never copied in; the panel records its
  name and digest, says how many features came back and how many were below your vertex threshold
  or outside the box, and states the ODbL terms and that they are share-alike. The read runs in a
  worker and reports each pass by name — a London-sized extract takes about sixteen seconds, which
  on the main thread is sixteen seconds of a page that answers nothing. Acquired features are kept
  on the device by digest rather than inside the workflow: one water layer measured 788 kB of
  workflow against a 5.2 MB budget written twice per save, which is a sixth of everything you have
  saved for one layer. The margin has no ceiling, because the lock this was built to reach sits
  4,460 m outside the study area's bounds. A layer read for one study area is refused for another
  rather than drawing a map with a hole in it. There is a manual page for it now too.
- **A run whose canvas moved on reports honestly instead of looking like a failure.** Opening a
  worked example from the catalog while another run was still computing threw an error, so a run
  that had finished said *"Workflow stopped"*. The results of that run belong to the workflow that
  produced them and are still discarded, which is the existing rule; what changed is that the run
  now names the workflow it belonged to, says its results were not kept, and says to open it again
  to see them — and the canvas you moved to is no longer marked as already run. Found on the
  deployed instance, 2026-10-27.

- **An Epidemiology group, and a rate ratio with an interval.** Rate with a denominator and Cases
  by period already existed, in a generic Summaries group beside twenty-one spatial operations,
  and an epidemiologist looking at the framework reported seeing no epi widget at all. **Rate
  ratio** divides one group's rate by another's: Snow's water companies give 8.40 with a 95%
  interval of 6.84 to 10.32 per house, and 5.35 (3.35 to 8.53) per person from the declared
  supply groups. Which group goes on top is yours to choose and is shown as a sentence before the
  run, because a ratio and its reciprocal are the same finding and not the same sentence. A group
  with no events is refused rather than given an undefined interval; a count below five is
  reported with a warning naming it. The interval assumes the events are independent, which a
  transmitted disease is not — so it is narrower than the data warrants, and the result says so.

- **A table of values can be put onto the parts of a study area.** **Join a table to the study
  area** matches each row to the boundary part it names, so a table of rates becomes a map of
  rates rather than a map of where people live. Names are compared for equality and never for
  resemblance: ignoring punctuation joins "St. George, Camberwell" to "St. George  Camberwell"
  and still refuses an abbreviation. A part no row names is drawn empty in a neutral shade,
  never in the lowest class.

- **Two-key tables are drawn as a grid.** A table keyed by two columns — supply by outcome,
  district by measure — is shown with categories across the top and down the left rather than as
  a list of triples, with totals as a fourth column and row where the cells are commensurable.
  A table that states its unit is saying its values count the same thing; one that does not gets
  no totals rather than a wrong one. Having two key columns is not enough to earn a grid: an
  assignment table naming each of sixty points and the site it was assigned to has two, and
  pivoting it drew a 480-cell grid holding sixty numbers. A grid is drawn where the cells are
  at least half filled — every row of a tabulation exists for every column by construction,
  and an assignment's rows do not — and a sparser table stays a list. A grid that is full
  enough but has a hole shows the hole, because nothing was said there.

- **Rules written on a step read the port that step has.** Writing your own rules on a step keeps
  the wiring of whatever ruleset it was holding — the step still takes what it took — but the
  run looked for a port named `subjects` whichever port the step actually had. A step forked
  from the projection extract carries `projections` and never had a `subjects` one, so it
  refused with *"Connect records to classify"* about an input that was connected. Found on the
  Manila extract step.

- **A step fed by a table is offered that table's columns** when writing rules on it. The columns
  were read from a point layer's properties alone, so a table-fed step was told to connect the
  records it already had, and no rule could be written on it at all. A row's attributes are its
  key columns plus the declared value field, which is how the run has read them since 2026-10-16.

- **A published ruleset shows its rules, and a copy can be edited.** A pinned step gave its
  title, version, description, settings and obligations and never what it decides, so the step a
  worked example is built around could not be read — and forking it opened a blank editor. The
  rules are now on the panel, drawn from the form every bundled ruleset already carries. Where a
  ruleset reads the columns you connect — it declares the bindings and names the same fact
  generator rules written here use — **a copy carries its rules and bindings over**, because
  that copy is fed identically. The eight with their own fact generators still refuse to be
  copied, and still say why. Resetting the example puts the step back.

- **A 2×2 can show its margins, when somebody vouches for them.** A grid totalled only where the
  table stated a unit, which is a weak proxy for the claim that matters: South London's mortality
  table states *"people or deaths, as the measure says"* — prose denying that its values are
  commensurable, read as granting it — while Snow's Table IX states nothing and, once two
  house-counting measures are selected, has the property and cannot say so. A tabular output can
  now assert it, and the figure says underneath that it was asserted rather than checked. The
  per-measure unit this really wants is recorded, not built.

- **A grid is drawn only where both axes are categories.** Density was not enough: Manila's 194
  facilities all take one gauge, so the assignment is 194 rows against a single column and
  perfectly dense, and drawing it as a grid hid the distance column a reader came for.

- **A value can be derived from two others, and rows can be kept by value.** a classic analysis package separates
  `DEFINE` and `ASSIGN` from `IF`, and only the `IF` was here: rules conclude a *term* about a
  record and never a number computed from other numbers. **Derive a value** computes one, once per
  group of rows sharing the other key columns — a table here is long, so the two numbers combined
  are two rows and not two columns. **Select rows by value** then selects what a figure should show.
  Together they build South London's 2×2 **in** the application: `houses` minus `deaths` gives
  `houses without a death`, and keeping those two drops the total they partition. Each row sums to
  Snow's published house count. The assumption rides on the node's own label — his 1,263 are
  deaths, not houses in which a death occurred — because it changes what the figure means.

- **A wide file can be read as published.** One row per subject and a column per variable is how
  epidemiological data arrives, and the importer refused it outright, calling a repeated key "the
  signature of a wide table". Every long table here had therefore been melted by hand elsewhere,
  including the ones the worked examples ship. The reader is in, and the Inspector for it is not
  yet, so this is not reachable from the application in this release.

- **A result can state its finding in words**, beside the rows it was computed from.

- **The catalog counts the widgets you actually run**, in this browser. A use is a widget
  connected and run in a workflow — a shipped example nobody runs is not one, and neither is a
  node left on a canvas. Nothing is sent anywhere, and the count is this browser's alone: a
  second browser keeps its own.

### Retired

- **Heat alert**, into the rule application. It was a declaration wearing a node type — two
  parameters, no inputs, and a port type whose only consumer had itself been retired. The
  condition is now declared on the step that applies the ruleset, beside that ruleset's
  threshold. **A saved workflow holding one still runs.**

- **Sea-level projection extract**, into Apply ruleset with a new `extract-contract` ruleset.
  None of its five operations was about sea level: four were assertions about a table and one
  derived a column's distinct values. The key columns, units, vocabulary, baseline and the three
  obligatory AR6 citations are declared data now, the citations as DOIs a reader can resolve.
  **A workflow saved before this refuses to open rather than running differently** — a retired
  widget never runs — and the Manila example produces identical numbers through the new path.

### Validation limits

- `rate_ratio` carries an independent check against statsmodels (lab check 27), which found on
  its first run that the 95% quantile had been the textbook 1.9600 rather than 1.959963984540054.
  `join_table_to_area` has no independent check yet.
- The contingency table in South London is prepared outside the application: nothing here joins
  one table to another on a shared column, nor computes a column from other columns.
- A table output can state only its label. A map states a title, a subtitle and a source note; a
  table cannot, so a table that leaves the application carries no source.

## 0.10.0 — In development

- **Epidemiology is a group in the palette.** Rate with a denominator and Cases by period were
  already here, sitting in a generic Summaries group beside twenty-one spatial operations, and an
  epidemiologist looking at the framework reported seeing no epi widget at all. The capability was
  there and the identity was not, which for someone opening this is the same thing. They stay
  standard widgets: a rate with a declared denominator is not an epidemiological quantity, it is
  an ordinary one epidemiology leans on, and where you look for a thing is a different question
  from whose vocabulary it belongs to.

- **A rate ratio, with an interval and the counts behind it.** Two rates side by side are not a
  comparison until something divides them, and a reader comparing them by eye is doing arithmetic
  without an interval. Snow's own figures: houses supplied by Southwark and Vauxhall against
  houses supplied by Lambeth is a rate ratio of 8.40, 95% interval 6.84 to 10.32; the same
  argument with people as the denominator, from the declared water supply of each sub-district, is
  5.35 (3.35 to 8.53), with the intermingled sub-districts sitting between the two at 2.31. They
  differ because the second assigns a whole sub-district to one supply and averages away the
  intermingling within streets. Neither is the right one, which is why the denominator is named on
  every result.

  **A group with no events is refused**, rather than given an undefined interval: Dulwich recorded
  no cholera deaths in those seven weeks, and the usual repair of adding half an event to every
  cell is a choice somebody made and not a fact about Dulwich. **A count below five is reported
  with a warning naming it** — Putney's single death buys an interval spanning more than
  twentyfold, which is not wrong, just carrying almost no information.

  **The ratio is dimensionless.** The rate's multiplier cancels, so changing it to per 100,000
  moves neither the ratio nor its bounds, and there is nowhere on the result to write a unit.

  Which group goes on top is yours to choose and is shown as a sentence before the run, with a
  swap, because a ratio and its reciprocal are the same finding and not the same sentence. The
  groups are offered from the connected table rather than typed. The interval method is stated
  rather than offered: a dropdown holding one option is not a choice.

- **A table of values can be put onto the parts of a study area, and the map shades them.** Join a
  table to the study area matches each row to the boundary part it names and hands on polygons that
  carry the value, so Snow's Table VIII of deaths and population becomes a map of mortality rather
  than a map of where people lived. Names are compared for equality and never for resemblance: the
  match can ignore punctuation and spacing, which is what joins "St. George, Camberwell" to
  "St. George Camberwell", but it will not match an abbreviation to a full name and says so instead
  of guessing. A part no row names is drawn and left empty in a neutral shade, never in the lowest
  class, because an unmatched boundary drawn pale reads as a finding of low incidence. Two parts
  sharing a name both take the value — true of a rate, and not true of a count. Streatham is two
  polygons, so south London draws 33 parts for 32 sub-districts.

- **A shaded figure carries its class breaks and says how it was classed.** The breaks are values
  that occur in the data, so a reader can find the sub-district sitting on one, and the key states
  that quantile classes show rank rather than magnitude. A shade without its breaks says only
  "more" and "less".

- **A figure's key names the marks the figure actually carries.** Every figure this renderer drew
  carried a fixed line — "Squares: sites · dots: observations · polygons: modeled catchments" —
  including figures with no site, no observation and no modeled catchment on them. A key is the
  part of a figure a reader trusts without checking, so one that describes absent marks is worse
  than none. Polygons shaded by a joined value are now called measured rather than modeled.

- **Two study areas can be combined into one study area.** Combined area takes areas as well as
  polygons and yields whichever kind it was given, so two adjacent provinces become one area that
  the street network, the facility sources, the clip and the buffer all accept. Before, its only
  output was a polygons result, which nothing that wants an area will take — the widget that does
  exactly this was one port type away from being usable for it. No new widget: the existing one
  recognises areas. Combining areas keeps each published outline as a part rather than dissolving
  the shared border, because two authorities describe that border differently and welding them
  would assert a line neither drew.

- **Street network says which published extracts cover your study area, and links to them.**
  Finding the right `.osm.pbf` was an errand outside the application; it is now a line in the panel,
  matched geographically and smallest first — Soho is offered Greater London before England, and an
  area straddling a border is told that no single country covers it rather than offered the
  neighbour. The catalogue is Geofabrik's own index taken at build time and dated, because that
  host serves neither its index nor its files with a CORS header. That is also why the download is
  your browser's own: nothing passes through fieldwork, and the file lands on your computer, where
  every province after the first can use it.

- **A street network read from an extract is clipped to the study area, not to its bounding box.**
  A box is a convenience owed to services that only accept one; it is not what anybody drew, and on
  a province-shaped area the difference is a network of two countries — Ituri's box reaches into
  Uganda. The engine indexes the outline by latitude band, so a province's nodes are each tested
  against the handful of edges crossing their own band rather than against 7,759 of them: the box
  still rejects most of a country in two comparisons and the outline decides the rest. The same
  extract gives 122,061 junctions for Ituri's box and 41,425 for a wedge inside it, at comparable
  time.

- **Reading an extract no longer freezes the page.** A province is twenty to thirty seconds of
  synchronous WebAssembly; on the main thread that is twenty to thirty seconds in which the page
  answers nothing, and Chrome offers to kill it. It runs in a worker now, with the extract
  transferred rather than copied in and the graph transferred back out, so neither crossing
  duplicates the bytes and the status line keeps reporting throughout.
- **"signal is aborted without reason" is gone.** A download whose attempt ran past its three-minute
  budget rejected with the browser's own words, which reached a practitioner as a toast while a
  province was downloading. The budget belongs to this client, so the sentence does now: it names
  the 180 seconds, says nothing was changed, and points at the extract path, which asks no service
  at all. The three time budgets are declared caps like the rest.
- **Every cap is declared, queryable, and sorted by whether it is reasonable.** Six magnitude
  limits refused a practitioner's work in sequence over two days, each discovered only after the
  cost of the previous had been paid, because nothing could list them: blockers and directions have
  had a ledger and a validator since October, and caps had a prose inventory. `widgets/caps.json`
  now declares all twenty — value, unit, what it refuses, where the number came from, and the test
  that would replace it with a measurement — `npm run check` fails on any magnitude constant that
  is not in it, and each one is an `fw:Cap` individual in the ontology, so a street-network receipt
  now asserts `fw:governedBy` for the caps that bound the run with `fw:capValueInForce` for what a
  knob was actually set to.
  **And they are sorted by kind.** An *artefact* cap bounds something this application makes — a
  292-pixel drawing, a batch size — and is reasonable by construction. A *platform* cap reports a
  limit the environment imposes. A *discovery* cap bounds what a practitioner can find out, and
  decides in advance the answer to a question this project exists to ask. Only the last kind is
  ratcheted, and only where the number was chosen rather than measured: that count stands at **2**
  — the graph-limit ceiling and the edge-length check — and may fall and never rise.

- **A street network can be read from an extract you already have.** Street network gains a third
  input method: choose a published `.osm.pbf` — a Geofabrik country file, say — and it is read where
  it sits, clipped to the study area as it is decoded, with only the resulting network kept. The
  file is never copied into either browser store, and because most countries publish no
  province-level extract, the same file serves every province and every workflow after the first.
  Nothing is downloaded twice and no service is asked. The work is done by Graphways' Rust core
  compiled to WebAssembly and shipped in this build (`vendor/street-engine.wasm`, MIT, see
  `vendor/street-engine-NOTICE.txt`); OpenStreetMap data stays © OpenStreetMap contributors under
  ODbL 1.0, and the attribution travels in the network's own source line. Measured 2026-10-22: a
  province's driving network, 122,061 junctions, from a 416 MB extract; and the engine is precached,
  so a network can be built with no connection at all.

- **A province-sized network no longer overflows the call stack.** `Math.min(...coordinates)`
  passes every junction as an argument, so at 1,837,939 of them a 300 MB download ended in
  "Maximum call stack size exceeded" while computing how much of the study area it covered. The
  bounds are folded in a loop, and the same spread is gone from the catchment figure, the column
  histogram and the hull's widest pair.

- **A project exports as one document.** Export and Encrypted ZIP are workflow-scoped, so four
  workflows about one province travelled as four unrelated files with nothing recording that they
  belonged together. **Export project**, in the projects list, writes the investigation and every
  workflow in it as one file — each workflow exactly as its own Export would produce it, bundles
  included, nothing re-encoded. Opening it through **Import** recreates the project with a key of
  its own for every workflow, so importing twice makes two projects rather than overwriting the
  first, and every workflow is written before any is opened. The export says how many datasets are
  kept on this device by reference and therefore not in the file.

- **A refused edit says so in the failure tone.** The rollback toast used the same green as
  "saved on this device", so *"Invalid or oversized network provenance"* arrived looking like
  success.
- **Network provenance is checked for being a record, not for its length.** The 100,000-character
  cap was the last of the size refusals that fire after a response has been downloaded and parsed;
  the record carries the study area's outline, so a province failed it.
- **A download the workflow refuses takes its payload back out of the store.** The bytes are
  written before the workflow is asked to accept them, so every late refusal left a payload nothing
  referred to — a device was measured holding **416.2 MB** beside a Street network widget reading
  "0 nodes · 0 directed edges". New ones are rolled back, and the projects list reports the ones
  already there with a control that removes them.

- **The Inspector has one shape, and the way in is the first thing on it.** Every panel now opens
  with the widget's name, one line of what it does, and a block holding **Manual** and **Dive
  deeper** at the size of a control — they were a 10-pixel text link and a collapsed summary,
  placed after whatever alerts a run had raised, so their position moved with the state of the
  workflow and their size said they were an afterthought.
- **Commentary is leaving the Inspector, and a ratchet keeps it out.** It is a control surface, not
  a record: measured at 11,838 characters on 2026-10-20, it had reached 22,855 by 2026-10-21. The
  Street network panel is cut by two thirds and the longest paragraphs elsewhere with it;
  `npm run check` now measures what the panels emit against a ceiling in
  `widgets/inspector-prose.json` that may fall and may never rise, and refuses a measurement left
  sitting far below its ceiling so a trim is recorded rather than banked. What a paragraph was
  explaining belongs in `docs/widgets/<node_type>.md`, which the panel now links to properly.

- **The header says how full this browser's store is.** Everything a workflow holds sits in a
  store this device accepts 5.2 MB of, and nothing said how much was left — so the first news of
  the ceiling was work that would not save. The figure is in the header, turns amber at three
  quarters and red at nine tenths, and says what to do about it.
- **Both stores are reported, not just the one that refuses a save.** A node's records are kept by
  digest in IndexedDB, which this browser offers by the gigabyte, so a figure covering only the
  5.2 MB workspace store can read comfortably beside hundreds of megabytes of street network. The
  header carries the data store beside the workspace one when it holds anything, and the list shows
  them as two sections — what the payloads come to, which store they are actually in, and the
  browser's own estimate of the site, labelled as the browser's and not as this application's count
  (measured on 2026-10-21, Chromium's estimate does not include the workspace store at all).
- **One list of what is on this device.** Clicking the storage figure opens every project and
  workflow held in this browser, each with what it costs, and **Open**, **Export** and **Delete**
  on every row — so a workflow can be exported or removed without being opened first, and a project
  can be deleted from the same place. A worked example appears only once it has been opened, since
  the list is what is here rather than what is published.
- **The download is refused from the service's own count, with the setting it would need.** The
  widget asked Overpass how many *ways* an area holds, and a street download returns the ways plus
  every node they reference — most of the bytes. So a ways count sat inside every limit for an area
  whose response was over 60 MB, and the only way to find the right graph limit was to download the
  cap's worth and throw it away, twice. The count now asks for what would actually be sent, and the
  refusal reads: this area holds N ways and M elements, about X MB at the measured 150 bytes each,
  set the graph limit to Y junctions or draw a smaller area — with no download made and none of the
  service's work spent. It also says that a rate measured on two small extents is not a measurement
  of a large one.
- **A street network is no longer refused for its size.** The ceiling came from the graph knob,
  and the number behind it was measured on *isochrone construction* in central London — applied to
  every network in every workflow, whether or not an isochrone exists in it, and applied after the
  response had been downloaded, parsed and normalized, where a refusal protects nothing and
  discards everything. A province downloaded on 2026-10-21 was thrown away at 1,837,939 junctions
  and 3,755,832 directed segments for that reason. What bounds a download is the byte cap, set
  before the bytes are spent; what bounds an isochrone is the isochrone's own worker, boot check
  and timeout, whose message now says the limit is that step's and that the graph is intact; what
  bounds a saved graph is the store, which reports its own refusal. The 30,000-vertex cap on edge
  geometry went with it. The Inspector picture samples at 20,000 segments and the caption says so,
  because a 292-pixel figure is a limit on a drawing, not on a dataset.
- **An acquired province defaults to driving.** The travel mode defaulted to walking everywhere,
  which is right for a neighbourhood and wrong for an ADM1 unit: nobody walks across a province,
  and footways, paths and steps are most of what makes its download too large. The level is read
  from the acquired boundary's own identifier, so a drawn box has no level and stays on walking —
  a box can be any size, and its extent is not evidence of intent. An explicit choice is never
  overridden, and the panel says why the default is what it is.
- **A refusal says what the other travel mode would cost.** At the scale of a province the mode
  decides whether there is a download at all — footways, paths and steps are most of what a walking
  network holds — and the choice was being made blind. When an area is refused, one more count
  answers whether the other mode fits at the current setting, and the message says which to switch
  to, or that neither fits.
- **The graph limit can be raised, so a province can be attempted.** Its ceiling was the default
  itself — 50,000 junctions — so the download byte cap derived from it, 30.0 MB, could never be
  raised by anyone, and a province download stopped there. 600 bytes per junction is roughly double
  the 270 measured on two real extents, so the cap was a projection enforced as a boundary. The
  ceiling is now one million junctions and the default is unchanged; above the largest graph this
  project has downloaded and drawn (27,181 junctions, 7.4 MB) the widget says what is not known —
  the tab may stop responding, and a failed download saves nothing — rather than refusing. See
  experiment 125.
- **A street-network download that is cut at the limit no longer states a size nobody read.** A
  response that declares its length is refused with that length and the junction setting that would
  accept it; a response that streams past the cap is stopped, and the refusal says the size was
  never read rather than reporting the cap as the measurement. The bytes received are charged
  against the pause before the next request, because the service sent them whether or not they were
  kept.

- **A template fills the canvas you are on, when that canvas is empty.** The ask was *"can I
  import the North Kivu workflow into this blank one?"* and the answer minted a third workflow
  named after the source, leaving the blank one untouched beside it. It now fills the open canvas
  in place and keeps the name you gave it for its own question, and mints a new workflow only when
  the canvas already holds work. Undo puts the empty canvas back.
- **A template is a workflow.** Clearing material by removing the parameter left a street network
  without its `data.nodes` and a drawn study area without the `geometry` key the validator
  requires, and the result was never validated — so a template saved and then could not be opened,
  which also meant it could not be deleted. Material now clears to the empty value of the same
  shape (`null` for an outline, `{nodes:[],edges:[]}` for a graph, empty rows for a table), a
  retrieved collection is removed together with the record of where it came from, and the template
  is validated before it is saved: a template that cannot be made says so instead of becoming a
  row that does nothing. A setting that happens to share a name with material is also kept —
  `boundary` is a provenance record on a study area and the `include` / `exclude` setting on
  Summarize points to polygon, and clearing it by name emptied the setting.
- **A workflow that will not open can still be deleted.** Choosing such a row did nothing at all;
  it now says what is wrong with it and offers **Delete it** on the spot, and deleting works on any
  row rather than only on the canvas that is loaded.
- **Reset example is in the bar only where there is a published example to reset to.** On a
  workflow a practitioner made there is nothing to reload it to, so the button was a control for a
  thing that does not exist, beside the ones that do apply.
- **A workflow can be deleted.** A project could be deleted and a workflow could not, so the only
  way to lose one was to delete the investigation around it — which keeps every workflow and
  removes only the grouping. **Delete workflow** removes it and its project registration, opens the
  next workflow of the same project, and is refused for a worked example, which ships with the
  application and has *Reset example* instead.
- **Rows that were never workflows are gone.** Registering a key in a project and saving the
  workflow are two writes, and the second can be refused by a full store; the first stood anyway,
  so the switcher listed rows labelled with their raw key — `test-project/w7` — that could not be
  opened and could not be removed. Those rows are cleared on arrival with a notice saying what they
  were, choosing one now says there is nothing to open rather than silently leaving the canvas
  where it was, and a refused save no longer leaves the registration behind. A new key is also
  minted from what is taken rather than from a count, which had reused the key of a deleted
  workflow and overwritten its neighbour.

- **A refused save says why it was refused.** Applying a study area into a device whose store is
  full reported only *"Study area could not be saved. Retry Apply."* — advice that cannot work,
  because the next Apply fails identically. Reported 2026-10-21 on an Ituri outline applied beside
  North Kivu's. The refusal now names the cause: the store's own wording when the store is full
  (what to export, and that every worked example opened is kept beside this one), or the name the
  device reported for anything else. The outline stays in the editor either way, so the work is not
  lost with the refusal.

- **A result table no longer supplies a value for a missing one.** Cells with nothing in them read
  *"Not supplied"* — a phrase a reader cannot tell from a source that contains those words, which
  sorted and matched the row filter as if it were data, and which said the same thing about a field
  a record **does not have** as about a field it has and left **empty**. The cell is now empty and
  marked as absent, the two kinds are kept apart, and how many are absent is a property of the
  column, reported where a column is reported. The receipt was silent about an absent field while
  the table showed a confident phrase for it; it now asserts `fw:fieldAbsent` for a field the
  record does not have and `fw:missingValue` for one it has and left empty, **for every column of
  every record**.
- **An output table gets the data-quality check an input gets.** The same dialog — the column
  profiles, the mismatches, and the *Shapes and gaps* view with its missingness and its co-absence
  between columns — opens over a result table, which is the last point before a figure or a count
  leaves the application, and is where OSM's many absent fields are actually read. It opens as a
  **report**: a result is not repaired, you repair the input it came from, so there is nothing to
  press.
- **A workflow can be taken as a template.** *"Can the workflow be imported as a template to be
  filled up?"* — with North Kivu built and Ituri to build. Exporting and re-importing carries the
  material **and the identity**: a 16,547-vertex boundary, 961 retrieved records, 48 decisions, and
  the storage key of the workflow it came from, which the import would then overwrite. **From a
  template…** beside *Add workflow* copies the shape of the investigation instead — which widgets,
  how they are wired, and every decision about *how* to work — into a workflow of its own. The
  **sources are kept**: ask OpenStreetMap, Overture and HDX again, at the same radius, with the
  same clip and the same deduplication thresholds. What a run happened to acquire is cleared: the
  geometry, the records, the street graph, the raster, and the judgements made about those
  records. It says how much it cleared and in how many widgets, because a template that silently
  emptied something is worse than one that says so. **One thing it does not do:** an acquired study
  area keeps no half of its provenance record. The level is a source and the unit is material, but
  the record is one thing, and writing it with the unit fields emptied would be a record of a
  retrieval that did not happen — so the study area is chosen again.
- **A new primitive: Deduplicate point records.** Two sources over one study area draw the same
  hospital twice, and a count of facilities is then wrong by however many of those there are.
  This compares records **across** sources and merges the pairs that agree. It asks two questions
  of each pair — do the names agree, and are they in the same place — and each agreement is worth
  one point. **Two merges on its own; one asks you.** A pair in the review band stays two records
  until somebody answers with a reason, and that reason is pinned to the records as they were, so
  editing either one lapses the judgement rather than letting a stale answer ride on changed data.
  The method is the one in the practitioner's own a record-linkage command the practitioner wrote earlier: blocking first, so pairs
  beyond a declared distance are never compared; binary contributions, so a similarity of 0.87
  against a threshold of 0.88 contributes nothing rather than 0.87; and a missing value that never
  agrees with another missing value. Every threshold is a knob, and the receipt carries all of
  them plus each candidate's score, distance and name similarity — so a figure reporting a
  deduplicated count can say what produced it. **The thresholds that ship are proposals, not
  measurements:** what they should be is a property of your sources, and the first run on real
  data is what answers it.
- **Results is a tab, beside Workflow and N3.** *"It would be easier to see the whole workflow or
  the whole Result panel than to see half of each."* One view is on screen at a time, so the canvas
  gets the work area it had been sharing — 767 pixels where the split gave it 432, at a
  1,100-pixel viewport — and the results panel gets the same when you select it. Three controls
  went with the split, because they existed to manage a compromise a tab removes: the **Expand**
  button that decided which half won, the **divider** between the panels, and the remembered
  results **height**. The two *Full screen* buttons became one, which applies to whichever tab is
  showing and follows you if you switch while in it. A finished run does not move you; the count on
  the Results tab says there is something to look at.
- **The map takes the panel.** It had a fixed 320-pixel band inside a 335-pixel panel — numbers
  chosen when the results were the lower half of a split. It is 438 pixels now, and 771 in full
  screen.
- **A run no longer stops on one unreadable coordinate.** A source whose coordinate column would
  not parse produced `[NaN, NaN]`; the point-in-polygon test answers *false* for anything it cannot
  place, so the record was called **Outside**, carried to the map, and handed to Leaflet, which
  refused it and took the whole run with it — *"Workflow stopped: Invalid LatLng object: (NaN,
  NaN)"*. *Outside* is a finding about a place; a coordinate that is not a number is a finding
  about the data. Such a record is now counted apart, listed as unplaceable, and the run finishes.
- **Three stale map controls removed.** The checkboxes under the map set `display:none` on the
  static plot's marks, so over an interactive map — which has Leaflet's own layer control — they
  did nothing; they are shown only for the plot now. The amber notice named a colour the map
  stopped using when hue was given to the source layer, and repeated counts that sit above the map;
  what remains is the part they do not carry, that a record with no usable location is listed
  rather than plotted.
- **Check spatial coverage is retired.** It asked where each point stood in relation to the study
  area and passed every one of them on, labelled. *Keep points inside the area* asks the same
  question and acts on the answer, and a map draws inside and outside without being asked — so two
  widgets had grown into the question this one existed to answer. A saved workflow migrates on
  open: the node becomes a clip, an edge into a map's or table's *coverage* port becomes an
  ordinary points edge, and the rewrite is stamped so the change is visible rather than silent. A
  check that held **more than one point layer** cannot become one clip, so the loader refuses and
  names the node instead of quietly dropping a layer. **What goes with it:** the ability to exclude
  a single record by judgement with a written reason, pinned to a signature of the record's content
  so that editing the record lapsed the exclusion. Nothing replaces that; exclusions in saved files
  are carried in the migration stamp, inert, and the gap is recorded in the TODO.
- **Point symbols carry a dark outline.** Over a terrain basemap, whose colours run through the
  same values as the categorical palette, a hollow mark was nearly invisible. The outline is a
  neutral rather than a seventh hue, and a checkbox on the Map turns it off for a pale ground or a
  printed figure.
- **The example ledger read a copy of the example list.** `scripts/widget-evidence.mjs` held a
  hand-written map of nine examples while the application offers twelve, and counted one John Snow
  example four times under four keys. So the ledger reported that `coverage_check` had no worked
  example while the Spatial coverage exercise was built around it, and inflated `voronoi`,
  `clip_polygons`, `reproject` and `summarize_points_to_polygon`. There is now one list,
  `src/example-templates.ts`, which the application and the ledger both read.
- **A new primitive: Keep points inside the area.** A health-facility search over North Kivu
  returned 961 places, of which **526 stood in Uganda and Rwanda** — every source is bounded by a
  rectangle, and a rectangle is not a jurisdiction. The membership test existed in five modules
  and was *reported* by two widgets, but no widget answered "keep the ones inside this area", so
  the decision could only be made privately inside whichever widget needed it. `clip_points_to_area`
  takes an area and a point layer and passes on the points inside, with a receipt naming the OGC
  predicate, whether boundary points were kept, and the counts inside, on the boundary and
  outside. A point exactly on the outline is kept by default, and the opposite choice — strict
  `sfWithin` — is a tick box, because the two give different counts on the data where it matters.
  The facility sources clip to the outline too, and say how many they set aside.
- **Every widget that can be labelled is labelled the same way.** Find health facilities had no
  label control at all; three different shapes existed elsewhere. One form, one **Apply label**
  button, one handler.
- **A street network download asks what it would cost before asking for it.** A study area across
  the DRC–Uganda border — some 600 km — spent three instances, two attempts each, and ended on
  `HTTP 504`: the service saying it gave up computing the answer. Overpass will answer `out count;`
  instead, with the number of ways a query would return, so the widget now asks that first and
  refuses an area beyond what it normalizes **with the number**, after one cheap request instead of
  six expensive failures. A count the service itself declines to compute is read the same way —
  that is what a public instance says when an area is beyond it. This is not the span cap that was
  removed on purpose: that refused an area for its width before anything was measured, and this is
  a measurement the service makes.
- **A layer is named for where its points came from.** With a *Keep points inside the area* step
  between a search and the map, two searches of two different registries both announced themselves
  as **"Points inside the area"** — the clip's label — and the map's receipt attributed every record
  to the clip rather than to the registry. A layer's identity was being re-derived from what was
  plugged in, while the identity the data carries travelled correctly and was ignored. The data's
  wins now; what is connected is the fallback for points that carry none. The mark also changes
  from the *first* layer instead of once the six hues are exhausted, so two sources differ in both
  channels and not just in colour.
- **What the fill channel means is carried by the map, not compiled into it.** The renderer read
  `relation`, `status` and `excluded` and decided filled, hollow or grey itself, which fixed that
  channel to one variable for ever. The map now resolves its own rows and hands the renderer an
  encoding that says which variable the channel carries and what each class means; the renderer
  draws classes. The legend reads the same encoding and lists **only the values the map drew**, so
  a map where nothing was clipped no longer offers a key for points a clip set aside.
- **A point layer is drawn as itself.** Two Find health facilities widgets wired to one map — one
  reading OSM, the other Overture Places — drew in the same colour, and the layer control had
  nothing to list, so there was no way to see which points came from which source. Hue now carries
  **which layer** and the fill carries **where the point stands**: filled inside the study area,
  hollow outside, grey where there is no usable location. Each layer also gets a **mark** — circle,
  square, triangle, star, cross or X, named as OGC Symbology Encoding names them — which can be
  chosen per layer in the Map widget's settings, because colour alone is not an encoding everybody
  can read. The marks are drawn on the map and repeated in the legend, which now lists one entry
  per layer instead of three spatial relations in three hues. The ordered bands of a catchment use
  a **ColorBrewer** sequential ramp rather than the categorical palette, since minutes are ordered
  and categories are not. The map receipt records the encoding itself: which channel carries which
  variable, the palette and the authority it comes from, and each layer's mark and colour with
  whether it was chosen or derived.
- **Full screen fills the screen.** Both full-screen controls — the one on the results panel and
  the one in the map's own toolbar — sized the container and left the map at its authored height,
  so the map sat in a band at the top of an otherwise empty screen in both Safari and Chrome. The
  map now takes the room: measured at a 1,100-pixel viewport, 520 pixels of map before and 691
  after, with the rest being the panel's own heading, tabs, figure title, toolbar and source note.
  The map toolbar's button also says *Exit full screen* while full screen is on, uses the WebKit
  names where those are the only ones, and says so rather than appearing to work where neither
  exists.
- **A map's layer control lists only layers that hold something.** *Observations* and *Sites /
  context* were offered on maps that had neither, which claims the workflow holds data it does not.
- **A result no longer outlives the node that made it.** Deleting the widgets that produced a run
  clears their outputs; deleting all of them clears the panel. Changing a *parameter* still keeps
  the previous run, which is how you compare before and after.
- **A large published boundary applies in under a second, instead of freezing or crashing.** The
  study-area dialog built one draggable marker per vertex, so acquiring North Kivu — 16,548
  vertices, admitted whole — meant 16,547 divs with listeners: **8.2 s** of frozen interface in
  Chromium and a **crashed page** in WebKit. Found by profiling, after four plausible guesses that
  measured as nothing. Handles are capped at 400, which is far more than anybody draws by hand,
  and a larger outline is drawn without them and says so: **0.7 s** in Chromium, **0.6 s** in
  WebKit. A **published jurisdiction carries no handles at any size** — dragging a vertex of one
  would change the shape, the provenance and the authoritativeness of an outline that is somebody
  else's — and the dialog says so rather than omitting them silently. Each phase of Apply also names itself, and validation and the N3 preview are recomputed
  only when the shape, its name or the clip settings change rather than on every map movement.
- **An encrypted project can carry what the browser can now hold.** The package refused a
  workflow over 5 MB — a number set when a workflow could not be much larger, because its payloads
  lived in a 5,226,496-byte store. Payloads moved to IndexedDB the same day, so the export cap
  refused the street network the storage work had just made downloadable. One cap was doing two
  jobs: export protects nothing (the data is already yours, already in memory), while import
  defends against a crafted ZIP that decompresses into gigabytes. They are two numbers now, and
  the refusal says what the workflow weighs. Measured in Chromium on a 40,000-junction graph: an
  **8.17 MB package written in 2.4 s**, opened, verified and saved on a clean device in **1.5 s**.
  Carrying a real project between two browsers found two defects in the morning's storage work
  that no unit test reached — an imported payload was dropped on the first save, and then, once
  written, was kept inline because the store was asked what it held before the write rather than
  after.
- **Projects are chosen, read and edited where they are named.** A project could be created and
  then never renamed or described, its subject existed only as a tooltip, and its workflows were
  reachable only as optgroup labels inside the worked-example picker — one control doing two
  unrelated jobs. There are now two: **Project**, then **Workflow** within it, with the eleven
  worked examples listed as the seven built-in projects they already were. The project bar carries
  a details disclosure — name, subject, the workflows it holds, the project id — editable for your
  own projects and read-only for the built-in ones, which say so. **Both titles are renamed by
  clicking them** — the project name in the eyebrow, the workflow name in the heading, with Enter
  to apply and Escape to abandon. `+ Add workflow` creates a canvas
  inside the project instead of an unrelated one you then assign. Deleting a project removes the
  grouping and leaves the work. The picker was the fourth copy of the example vocabulary; it is
  built from the project registry now, so `index.html` names no example at all.
- **The wordmark gives way before the version badge does.** On a narrow window the header's
  mark could not shrink, so its contents overflowed and the version badge sat on top of the
  controls — 94px² of overlap at 330px here, 403px² at 300px, and far enough forward on Linux
  WebKit's wider fonts to hit at 375px, where it had been failing CI and blocking publication for
  half a day. The name now truncates and the badge and icon hold their size. The check that was
  meant to catch it compared left edges, which is only an overlap test while two things share a
  row; it measures the intersection now, prints both rectangles when it fails, and runs at the
  widths where the layout is actually under pressure.
- **A downloaded street network no longer has to fit in a 5 MB store.** Workflows are kept in
  `localStorage`, which accepts 5,226,496 bytes measured in both engines and is written twice on
  every save — and the graph was inside the workflow. A town-sized download therefore succeeded
  and was then discarded, because a network is kept only if it persists. Payloads now live in
  IndexedDB and the workflow keeps a digest that points at one; measured, an 8,096,643-byte graph
  beside a 64,924-byte workflow, surviving a reload. Proving it turned up a second copy: the
  project manifest inventoried every junction id and every edge pair, 2.25 MB for a 40,000-junction
  graph, and now carries counts and the payload's own SHA-256 instead. Where the large store is
  blocked or refuses a write, the Street network widget says so **above the Download button**, and
  a toast says it the moment it happens: a fallback nobody is told about turns the larger ceiling
  back into the smaller one while the application goes on reporting that everything was saved.
- **A street network is downloaded for walking or for driving.** There was one filter and it was a
  walking one, while the reachability widget already offered walking, cycling, driving or other —
  so a driving question was asked of a graph that excluded motorways and trunk roads and included
  steps, and nothing objected. On the Soho graph this repository ships, 56.7% of edges and 48.1% of
  edge length are types a driving filter excludes, and 28.1% carry a vehicle one-way restriction
  the walking parser ignores. Driving now keeps motorways and trunk roads, drops footways, paths
  and steps, honours vehicle one-ways and roundabouts, and reads `motor_vehicle` and `motorcar`
  restrictions; the highway exclusions follow OSMnx's drive filter so the two are comparable. The
  mode is part of the request, so a cached walking graph cannot be served to a driving download; it
  is saved with the graph, shown on the widget and asserted in the receipt; and a downstream widget
  asking for a mode the graph cannot carry is refused rather than answered. Walking remains the
  default. A driving graph still carries no speed limits, no junction delay and no congestion —
  travel time is one speed applied to every street.
- **A project is an investigation, and holds several workflows.** "Project" had been a word in the
  title bar bound to the current workflow's name. It is now an entity: a subject, and a workflow
  for each question asked about it. The four cholera workflows are one project; Old Naledi's two
  are another. Membership is optional in both directions and a workflow in no project is still
  reachable. Starting an empty canvas now asks what you are investigating before it asks where.
  A payload used by several workflows is held once, and the reference exists only on disk — a
  workflow in memory always carries its data, so nothing downstream changed.
- **The palette offers every widget once the canvas holds an input.** Four hand-curated lists
  decided what was addable, and nine widgets were reachable only from the examples whose templates
  named them — `measure_distance` among them, on one example that is slated for retirement. Eight
  of the nine carried an open evaluation obligation, so the gate was asking for judgement on
  widgets a practitioner could not open.
- **Street networks are judged on what they cost.** A fixed 6 km envelope refused a study area for
  its width before anything was measured; Buvuma Island's bounding box is mostly Lake Victoria.
  The byte and feature limits are now their own numbers rather than following the isochrone's
  memory limit, and the default graph size admits a real town — 50,000 network nodes, where 2,000
  refused Buvuma's 11,359 and Bunia's 42,796.
- **The OSM client follows the service.** Each instance's `/api/status` is read — free slots, rate
  limit, when the next slot frees — and a busy service is waited for rather than treated as
  failed. A six-second health check had been declaring a live service dead for answering slowly,
  which is how Overpass expresses load. Responses are kept on the device and reused for the same
  query; pressing Download again when a network is already saved fetches a fresh one. The widget
  shows endpoint status before a download, progress on the button during it, which instance served
  the saved graph, and why a download failed.
- **Mean center can be weighted by a record attribute.** 250 addresses carrying 489 deaths have two
  different centres; the receipt asserts the field and the weight total beside the unchanged point
  count. A weight that is missing, non-numeric or negative is refused with the count of records it
  applies to; a weight of zero is kept.
- **Two widgets renamed to say what they act on.** `summarize_polygons` became
  `summarize_points_to_polygon` and `hex_aggregate` became `aggregate_points_to_h3_cell`. Saved
  workflows naming the old identifiers are rewritten on open.
- **Refusals name the action.** A workflow holding a study area was told to add a study area; an
  empty street network did not say the download is a separate button; a six-megabyte boundary
  download reported nothing while it ran. Each said what the state was and not what to do.
- **Manual pages for Study area, Street network and Point data**, and a default label now names its
  widget: every Map was born called "Study area and points", which was one example's label.

**Migration.** None required. The two renamed node types migrate on open and keep their
connections; `projectId`, `workflowKey` and `dataRef` are optional and absent from every saved
workflow written before this version.

**Validation limits.** The caps that are measurements are separated from the caps that are guesses
in `docs/experiments/125-caps-below-the-limit-we-are-testing.md`; four remain unmeasured and are
listed in TODO.md with the artifact that would stress each. Parity for the renamed widgets and for
`mean_center` still covers their previous release, and the catalogue says so.

## 0.9.0 — In development

- **Reachable junctions attaches its own origins.** It refused any point without a
  `networkNodeId` and told the practitioner to add a `snap_to_network` step first, which made a
  whole widget a prerequisite for one nearest-neighbour search. It now finds the junction itself,
  by the same `nearestNetworkNode` over the same projection, so the two paths agree junction for
  junction and metre for metre — asserted, not assumed. A point that arrives already snapped is
  used exactly as it arrives. This is steps 1 and 2 of the `snap_to_network` retirement, which
  turned out to be one step: a zone with nothing to project is not worth adding on its own.
  **The step does not move the point** — it reads the nearest junction, charges the distance
  against the budget, and leaves the origin where it stands.
- **The new `zone`, `hemisphere` and `maxSnapM` are optional, so nothing had to be migrated.**
  The widget's reason for having no zone stays true whenever origins arrive snapped: nothing in
  the Dijkstra re-measures geometry. Requiring a zone for a run that never projects would demand
  a figure the widget does not use, so completeness is refused at **run** time, naming the
  origins that needed it, and every saved workflow keeps working untouched.
- **Reachable junctions had no Inspector panel at all** — not merely none for the new parameters.
  Its travel time, speed, mode and direction have been declared, implemented and tested since
  experiment 83, and the only way to set any of them was to edit the workflow file. The node fell
  through every branch of the Inspector's type chain. `palette.ts` could not have caught it: it
  asserts a widget is **addable**, and addable is not configurable.
- **A successful edit could throw while rewriting the Inspector.** The same focus-versus-innerHTML
  hazard fixed in the rollback path earlier the same day, on the path where the edit succeeds.
  Found by a test that types a UTM zone. Both paths drop focus first now.

- **The Run workflow button was invisible whenever it was disabled.** Not removed — rendered at
  **1.22:1** against its own background, in both colour schemes, measured with this project's own
  `contrastRatio`. `.button.primary:disabled{opacity:.45}` dims the whole element, which moves the
  white label and the green fill *towards each other* until they meet in the same pale mint. Every
  worked example auto-runs on load and the button is disabled while it runs, so the slower ones —
  06, eighteen nodes — spent that whole time with no button a practitioner could see. Replaced with
  declared `--button-disabled` / `--button-disabled-ink` tokens: **5.94:1 light, 4.77:1 dark**. The
  generic disabled opacity went from `.4` to `.55`, which takes secondary buttons from 2.15:1 to
  3.12:1 in light mode — better, and still short of the 4.5:1 text threshold, which is recorded
  here rather than claimed as fixed. WCAG 1.4.3 exempts disabled controls; exempt from the
  requirement is not an argument for unreadable.

- **Result tables rank by a column.** Every column header is a button; clicking it orders the
  table, clicking again reverses it, and the active column declares `aria-sort`. Which matters
  less than what an order over a result table has to decide: **records with no value for that
  column are held at the end in both directions**, and counted in the controls, because "which
  clinic is furthest from a road" must not be answered by a clinic nobody measured. And the
  comparison is chosen per column from the values present — every known value a number makes it
  numeric, anything else is compared as text with numeric-aware collation, so a column holding
  both `3` and `'3'` is not quietly coerced into looking sound at the moment somebody is reading
  it. Found missing while decomposing that question: `snap_to_network` had claimed since
  2026-10-14 that its displacement was *"a point attribute a practitioner can map, sort and argue
  with"*, and nothing in the application sorted anything.
- **A rule says what its setting is set to.** A condition read *"DEATHS is at most the cluster
  setting"* — the practitioner, 2026-10-17: *"does this not look like fixed on context"*. It did.
  The name was real and declared; `the … setting` was a sentence composed around it, carrying
  nothing the name did not, while the figure the rule turns on sat two panels away. Both the
  editor and the Inspector now show `cluster · 4 deaths`. Third time this shape has come back,
  after `{{threshold}}` (the stored form) and *"Deaths at this address"* (a label over a column);
  each time the fix is to show what is there.
- **Clearing a setting is refused by name, not by range.** `Number('')` is 0, so an emptied
  setting box was stored as zero and bounced off the declared minimum — *"busy must be between 1
  and 20"*, about a figure nobody typed — and a setting declaring no minimum would have run on
  that zero in silence. The run now says it needs a value for that setting.
- **A refused edit no longer throws while rewriting the panel.** Rolling an edit back re-rendered
  the Inspector while the control that made it still held focus, which Chromium refuses with *"the
  node to be removed is no longer a child of this node"*. Focus is dropped first. Any refused
  edit typed into a field could raise it; it took a test that clears a required setting to find.

- **A map says which design rules it was held to.** Four rules are applied while a visualisation
  is assembled, and its receipt states every one — including the ones that did not apply, so a
  reader can tell a rule that passed from a rule that was never run. Text and mark contrast are
  **measured** against WCAG SC 1.4.3 and 1.4.11 with the number in the receipt; the palette and
  the no-data colour are **categorical** checks, and each rule declares which it is. Expressed in
  **EARL** (the assertion), **DQV** (the measurement) and WCAG's own IRIs (the criteria) — only
  the threshold is new vocabulary, because EARL states it does not carry one.
- **A shapes-and-gaps tab in the data quality dialog**, with a **nullity matrix** adapted from
  [missingno](https://github.com/ResidentMario/missingno): every column against the same records,
  one mark per record in file order, plus a completeness sparkline that makes the worst *records*
  findable. Opening the damaged worked-example input shows its gaps are every fourth record,
  which "63 of 250" cannot say. Sharing one row axis is what lets two columns that go missing
  together be told from two that do not. Also: how much of each column arrived, a distribution
  per numeric column with the 1.5×IQR fence drawn where it falls, and frequencies per category —
  except where every value is unique, which is named as an identifier rather than charted. File
  order may carry meaning or none, and the tab says so.
- **A data quality dialog, per input widget.** One card per column: what is declared, what does
  not match it, what is absent, and the shape of what is there. It is where a repair is declared
  **and where it is taken back** — removing the declaration restores the originals, which were
  never overwritten. An unbound column says *"nothing has declared what they should be, so there
  is nothing here to be wrong against"* rather than implying a clean bill it cannot give.
- **Every toast tone was unreadable, in both themes.** White text on mid-tone fills: light
  warning 3.81, light failure 3.72, dark warning **2.08**, dark failure 2.41, against a 4.5 floor.
  Each tone now has a foreground token paired with its background per theme, and a test holds all
  six tone/scheme combinations above 4.5.
- **Column profiles, and one repair you can act on.**
  [Experiment 117](docs/experiments/117-data-quality.md). Every column in the quick look now
  carries what the file says about it: values that do not match a declared kind (**marked in the
  cells**, not just counted), how many are absent, and for numbers min/median/max with a count
  **beyond a 1.5×IQR fence** — a prompt to look, never called an outlier, because whether a value
  is one is a judgement about what was measured. Categories show their most frequent values and
  how many are distinct.
  A column declared numeric that holds numeric text offers **Read N values as numbers**, stating
  its count before you press it. The repair is never automatic — this application refuses to
  convert silently, and `"3"` → `3` is the same class of act as a unit conversion. It reports
  both sides, leaves what it cannot read exactly as it was, is reversed by Undo, never writes to
  the source file, and is **stated in the run evidence** as `fw:ColumnRepair`.
  **The repair never overwrites what the input holds.** It is a declaration — which column, read
  as what — applied to a copy on the way out, so the records a node carries stay byte for byte
  what was imported and removing the declaration restores them without an Undo.
  **No repair is offered for a missing value.** Filling one is imputation, which is a modelling
  decision belonging to the practitioner and their method, not to a widget's convenience.
- **A rule names the column, not a label written over it.** The rule editor and the Inspector
  showed a binding's human-readable `label` — so a rule read `Deaths at this building` for a
  column the file calls `DEATHS`, and a practitioner checking the rule against their data had to
  translate. They name the column now. A label is a gloss beside a binding, never a substitute
  for it in a rule.
- **"Is it recorded" is a comparator, not a pseudo-field.** Every bound field has a generated
  companion saying whether a record had a readable value. It was offered as a second entry in the
  field list, so a rule read `IF whether Deaths at this building is recorded is false` — a double
  negative wrapped around a question, and worse for an unlabelled column: `IF whether n_deaths is
  recorded is false`. `is recorded` / `is not recorded` now sit beside `is more than` in the
  comparator list, which reads whatever the column is called and halves the field list. The
  stored rule and its N3 are unchanged.
- **The ruleset example bands buildings, not "addresses".** The provenance for that file says
  "250 buildings with death counts" and the upstream table is `deaths_by_bldg`; "address" was a
  word this example coined. In 1854 Soho one building routinely held several addresses, so the
  old wording stated a unit of aggregation the source does not have.
- **Quick look: a table at a width you can read it.** A tabular input offered a filename, a row
  count and a block of JSON describing the table's *shape* — everything about the table except the
  table — inside a 292px panel. **Quick look at the table** opens its rows in a wide dialog with
  every column, a filter, and absent values shown as *not recorded* rather than as blank cells.
  Point inputs get the same button, for the same reason. It reads; it changes nothing.
- **A republished worked example says so.** A saved workspace wins over the published template —
  it must, or your edits would vanish on every visit — so rebuilding an example reached nobody who
  had already opened it, and nothing mentioned it. The workspace now records which published
  version it came from, and a newer one offers itself in one click. Nothing is replaced without
  asking: your copy keeps your edits until you choose.
- **The alert and failure colours were split in the keyframes too.** Splitting the static rules
  was not enough: the pulse hard-coded the danger token and runs for over four seconds, so a node
  that had merely *found* something rendered red for the whole animation and turned amber only
  once it stopped.
- **A widget that fails glows red, and keeps its own colour.** A step whose run was refused used
  to keep the **running** state for ever — `onProgress(id,'done')` is the last line of the loop
  body and a throw skips it — so the canvas showed the one widget that had stopped as the one
  still working. It now reports which node failed, and that node is drawn in the danger colour.
  **Alerts on a completed run moved to amber** so the two can be told apart: amber means there is
  a result and part of it needs reading differently; red means this step produced nothing. They
  were the same red, which made "your answer has a caveat" look like "you have no answer".
- **The fail conditions are in the ontology.** A run that read a value as "not recorded" records
  why, in the evidence: `fw:ReadingProblem` on the rule application, naming the attribute, the
  count, the records considered, and which of `fw:ValueAbsent` or `fw:ValueUnreadable` applies.
  Both produce the same fact for the reasoner, so the receipt is the only place they can be told
  apart afterwards. A step that read everything says so rather than staying silent.
- **A step says what it could not read.** A ruleset applied to records whose values it cannot
  use tells the rules those values are not recorded — which is correct, and was silent. It now
  reports them: as an amber notice after the run that names the steps and **stays until it is
  closed**, as a badge on the widget, and in the Inspector with the column, the count and what it
  saw. It separates a value nobody collected from a value somebody collected that this step could
  not read: both produce the same word in the output and they are not the same problem.
- **The ruleset example carries two more workflows, over deliberately damaged data.** C is Snow's
  Table 1 with three dates' counts removed; D is his mapped locations with a quarter of the counts
  written as text. Both run the *identical* rules as A and B — from one factory, so they cannot
  drift — and both inputs say in their label that the damage is simulated. The missing-value
  branch, which Snow's own data never reaches, fires in C.
- **Advice now fits the finding.** Every node alert ended with "Raise the snap limit or the travel
  time… extend the street network", including alerts about undeclared fields, which have nothing
  to do with streets.
- **A ruleset can read a table.** The authored path took a point layer and nothing else, so rules
  could be written about places and not about rows — half of the data anybody has, and all of
  Snow's Table 1. Both ends now normalise to a record: a table row's attributes are its key
  columns plus its declared value field, the conclusions come back as further key columns beside
  the number they were made about, and the rule layer between them is unchanged. A point layer
  behaves exactly as before.
- **The ruleset worked example is now two workflows on one canvas, over John Snow's own data** —
  Table 1 banded by the deaths on each date, the mapped locations banded by the deaths at each
  address. The halves share nothing, because Table 1 carries no place and a location carries no
  date, and a rule reads neither differently. It replaces twelve invented clinics. **It invents
  no records**, so a branch fires only where Snow's data put something in it: the missing-value
  branch is now unexercised, and boundary records are the next thing to add.
- **An input shows its records** as a table of columns and rows, and as the JSON they actually
  are, with a control for how many to show. It previously listed twelve record names and no
  column at all, while the ruleset beside it asked which column meant which field.
- **A published ruleset's rules can be read in the rule editor**, laid out as rules rather than
  as N3, with every control disabled — it is pinned and versioned, and a reader of a workflow has
  to be able to tell which rules ran. Each published document now carries the authored source its
  N3 was compiled from, and the build fails unless the two still agree.
- **A failed run says so.** Every toast used success green and faded after five seconds, so
  "Workflow stopped" looked exactly like "Complete in 280 ms". A failure is red, stays until it
  is closed, and no longer has its canvas status overwritten by the render that follows it.
- **A rule refers to a setting by name**, not by typing `{{threshold}}`. The placeholder belongs
  to the compiled rules, which are text that `bindParameters` fills; it had been carried into the
  form a practitioner edits.

## 0.8.1 — In development

- **A map has layers, not modes.** `map_output` no longer asks which kind of thing it is before
  it will accept one. It declares every layer port it can draw, the renderer is read from what is
  connected, and the canvas shows the layers a map draws plus **one configurable port**: drop any
  drawable result on it and it binds to the port its type belongs to, with a second point source
  opening the next slot rather than replacing the first. The Inspector is the same — one picker
  per layer, one *Add a layer* picker. **Migration:** saved workflows keep their stored
  `inputMode`; it is read only as a fallback for a map with nothing connected, and nothing writes
  it, so what a saved workflow drew is what it draws. A map node now carries more handles than
  before and a canvas laid out tightly around the old shape may need a Tidy. Widget release
  `map_output` **0.10.0**.
- **Presentation and basemap are available on every map**, not only on one input mode of one
  presentation. Choosing a basemap switches the map to the presentation that can draw it. Nine of
  the ten maps in the worked examples previously had no basemap control at all. Tiles are still
  excluded from the SVG export, and the receipt now records a basemap in use as layer 0 with the
  provider it came from.
- **Connecting a raster no longer deletes a map's other connections.** A raster is a layer; the
  others stay wired and recorded. The renderer still draws one picture at a time.
- **A superseded ruleset says so.** A step pinned to an older ruleset version names the newer one
  in the Inspector and at the run, with what changed, what it deprecates and whether moving is a
  drop-in. The Inspector also says what the offered version of a widget changed, folded for an
  ordinary release and open for a breaking one.
- **Undeclared provenance on a projection extract is an alert, not a refusal.** A missing dataset
  IRI, version or third citation used to stop the run; no provenance field changes a computed
  number. **Migration:** a workflow that previously refused to run will now run and report the
  gaps, so a result can be published from an extract whose source is undeclared — the alert is
  what makes that visible. Fields that decide how numbers are *interpreted* — baseline period,
  basis kind, value unit, key columns, declared families — still refuse.
- **The progressive-reveal playback is reachable** from the workspace bar as *Play back the
  build*, rather than only by typing `?playback=1`. It changes nothing that is saved and leaves
  the ordinary palette untouched: the reveal rule is measured and prototyped, not adopted.
- **Rules can be written, not only chosen.** A ruleset step can carry rules authored in the
  workflow instead of a published ruleset picked from a list. **Edit these rules** opens a dialog:
  conditions grouped by *and*, alternatives by *or*, a list of conclusions, add and remove
  throughout. The rules are compiled as you write them, so the limit on how many a ruleset may
  have — and any refusal — appears while you are writing rather than afterwards, and *Keep* stays
  disabled while they cannot compile. Nothing is written to the step until you keep it. The
  Inspector reads authored rules back in plain words, with the columns they read and the settings
  they use.
- **A measurement must state its unit.** A numeric field and a numeric setting each declare one,
  and a comparison between two that disagree is **refused by name** rather than converted —
  checked while you write the rule and again when the workflow runs. Where no rule can help, the
  editor shows the field's unit beside the box its value is typed into: a bare number takes the
  field's unit and nothing can tell what you meant by it.
- **A new worked example: *09 · Rulesets · how a rule is put together*.** Four steps, one way of
  writing a condition each — banding a number, alternatives reaching one conclusion, two
  conclusions at once, matching a category, and bounds from below — over twelve synthetic service
  points chosen so every branch of every rule has a record in it, including a missing value and a
  category no rule names.
- **A canvas offers the input stage first.** With nothing on the canvas the palette offers the
  widgets that need no input, and opens fully as soon as one is placed. There is no sensible
  process step before there is something to process.
- **The street network download asks four Overpass instances, not one.** Every instance is asked
  a one-line question first, so a download is not spent discovering the first three are down, and
  the instance that answered is recorded in the run evidence. A regional mirror that answers for
  an area it does not hold is reported as a coverage limit rather than as a study area with no
  streets. **Migration:** none; the saved network format is unchanged.
- **The study area suggests the metric zone**, before any step that measures exists to carry it,
  and when the area spans more than one zone it names each candidate with the worst stretch it
  would cost. It sets nothing.
- **A canvas alert can be closed.** The badge on a node has an ×. Closing it keeps the finding —
  the node still glows and the Inspector still carries every detail — and the next run raises it
  again.
- **Fixes.** A toast's buttons could not be clicked, so *Reload*, *Later* and *Update now* never
  did anything; they work now. A stale cached build is named in the header — **v0.7.0 · cached** —
  with an offer to update, and `?reset-cache=1` clears a cached build from a browser with no
  developer tools, leaving saved workspaces untouched. The widget manual is legible in dark mode.
- **The manual is for the person using the widget.** Each page says what kind of widget it is,
  what it does, what to connect, how to use it, which worked examples exercise it and what it will
  not do. The design records moved to `docs/widget-specs/`.
- **Validation limits.** 511 unit tests and 133 browser tests pass, with the browser suite run on
  Chromium, Firefox and WebKit in CI. No practitioner other than the author has used any of this,
  and the rule editor in particular has been used only by the person who wrote it.

## 0.8.0 — In development

- **A rule about a shape now hands the shape back.** The extent ruleset used to return a table of
  judgements and drop the geometry, so a decision about a polygon could be listed and never drawn,
  clipped or summarised. `extent-review` **1.1.0** returns the polygons it judged, each carrying its
  status and the comparison behind it, and the polygon table shows both along with the area the
  polygon derived. The John Snow outbreak-extent example draws the judged outline. A workflow
  pinning 1.0.0 keeps working and keeps its old table.
- **A saved composition can hold a ruleset.** `classify_extent` is one step that expands into a
  convex hull and the extent ruleset, with the threshold exposed for a practitioner to set. It is
  private and unreviewed, as the other composition is. Building it fixed two limits that any future
  composition would have hit: a parameter can now address a nested field, and a member whose output
  port comes from its own pin is no longer refused as emitting nothing. One limit is left open and
  recorded — a composition pins its widgets, not the ruleset they apply, so nothing reports a
  ruleset moving underneath it.
- Widgets that measure a shape and widgets that judge one now link to the Validation Lab notebook
  explaining what those steps assume, reachable from the Inspector.

- **A travel-time catchment now charges all three parts of the walk, and draws the whole
  route.** The walk off the street at the end — from the last junction to a door — used to be a
  fixed 25 m strip drawn around every reached street, including the streets at the very edge of
  the budget, so the region claimed 25 m of ground beyond its own time all the way round. It is
  now a leg with a budget: the full width where that much time is left, narrowing to nothing
  where it runs out. The setting is renamed **Final walk off the street** and means the furthest
  anyone is assumed to walk off a street at the end of a route. **Results change again**: on the
  John Snow example the bands shrink by 39.3%, 13.8%, 4.2% and 0% — the longest band does not
  move, because there the network runs out before the time does — and the one-minute band falls
  from 35 locations and 89 deaths to 21 and 65. Of the 110 deaths that band claimed before any of
  this work, 45 were inside only because two of the walk's three segments were free.
- **Travel-time catchments now charge the walk onto the street network.** A route has three
  parts — from the site to the nearest junction, along the streets, and from the last junction
  to the door. The first was measured, published in the evidence and then thrown away, so every
  isochrone reached further than its minutes allowed. It is now deducted from the budget, in
  both **Network isochrone** and **Reachable junctions**. **Results change**: on the shipped John
  Snow example the one-minute band falls from 48 to 35 locations and from 110 to 89 deaths, and
  the band areas shrink by 18.5%, 7.8%, 1.7% and 0% as the budget grows. A workflow rerun after
  updating will show smaller catchments; that is the correction, not a regression.
- **A site far from the streets is no longer thrown out of the run.** Past the snap limit it used
  to raise an error that discarded every other site's result. It is now routed anyway, with the
  straight line to the nearest junction charged against the budget, and marked: the catchment
  carries `fw:offNetworkMetres` and the site is listed in `fw:offNetworkSites`. **Snap sites to
  the network** drops nothing either; the points it emits say which of them crossed ground no
  street covers. A straight line assumes a walk that may not exist, so those results are
  optimistic in a stated direction rather than missing.
- **The widget tells you, in red.** A widget that could not connect a site glows on the canvas
  with a count, and the Inspector names each site, what happened to it and the distance that
  decided it. The finding travels downstream, so a summary over seven of nine catchments glows
  too. Sites whose walk alone spends the whole budget get no catchment at all — nothing is
  reachable, and the only drawable shape would be a disc around a junction they cannot get to —
  and are named in `fw:unconnectedSites`. That disc was being drawn silently before, whenever the
  snap limit was set wider than the travel budget.
- **Snap sites to the network** keeps each site's own coordinates on the point it moves, which
  is what lets anything downstream draw the first leg of the route. The four-widget chain
  (snap → reachable junctions → band → corridor) reproduces the one-widget catchment to 2×10⁻⁵ of
  area at every band.
- Validation limits: both straight legs — onto the network and off it at the end — are charged at
  the street walking speed and assume ground that can be walked, so a catchment over sparsely
  mapped ground is still optimistic. The 25 m default for the final walk is plausible for Soho
  and calibrated nowhere. Measured only on the well-mapped Soho network. See
  [experiment 114](docs/experiments/114-the-three-segments-of-a-walk.md).
- Removed two internal corridor builders (`bufferedCorridor`, `reachedStreets`) that nothing
  could reach once the corridor stopped having a single width.

- Add the **Manila coastal exposure** worked example, the first increment of the sea-level work:
  published IPCC AR6 projections for eight Philippine tide gauges against 60 real OpenStreetMap
  health facilities, each assigned its nearest gauge with the distance recorded. It runs offline
  and reaches no source. It stops deliberately short of comparing a projected level to an
  elevation, because none has been supplied and a comparison against an invented one would look
  exactly like a real result; tests assert that neither the threshold widget nor a raster output
  appears.
- Building it found two defects. Facility identifiers were minted as `node/3090641351`, which the
  application's own point rule rejects — the widget stores points in its own parameters and never
  met that validator, so the slash passed everywhere until the same points were put into an Input
  data node. They are now `node-…`. And `exampleKey` fell through to Old Naledi for any workflow
  holding a study area, so the new example was silently given Old Naledi's title, description and
  licence note.

- Add **Find health facilities**, one widget with three sources a browser can actually reach, none
  needing an account: a live OpenStreetMap query through Overpass, the Humanitarian OpenStreetMap
  Team country export published on HDX, and Overture Maps Places read directly from GeoParquet in
  cloud storage. The study area bounds the query rather than filtering it afterwards. Retrieval
  happens in the interface and never during a run, so a workflow runs from stored facilities with
  the network off; `core.ts` imports the value and validation functions and deliberately not the
  download function, and two checks hold that in place. Verified live: 47 facilities from
  OpenStreetMap and 30 from the HDX export for the same Manila area, 488 from Overture.
- **Overture Maps Places counts differently, and the widget says so.** It catalogues commercial
  places, which is broader than a health facility: unfiltered it offered 1,120 health places in a
  Manila study area where OpenStreetMap found 47, the extras including individually named doctors,
  a wellness spa and a training course, and it reported 207 places under "hospital" where
  OpenStreetMap returned 47 hospitals and clinics together. So it filters on the confidence it
  states for each place, defaulting to 0.70, and its categories map onto facility kinds
  conservatively with the vaguest three not mapped at all. Each facility keeps Overture's own
  category and confidence, and the receipt states that counts are not comparable between sources.
  Overture is CDLA Permissive 2.0 rather than share-alike, so the licence is read from what the
  retrieval recorded instead of assumed.
- Remove `healthsites_discovery`. It needed an API key and healthsites.io sends no cross-origin
  header, so the application could never read its response and acquisition meant asking the
  practitioner to download a file and hand it back. A saved workflow holding one migrates to the
  OpenStreetMap source, carrying its facility kinds but not its data: relabelling a hand-back of a
  file this application never saw as an OpenStreetMap retrieval would be a false provenance record.
- **Attached PDFs and retained raster windows could not be stored in Safari at all.** Local storage
  wrapped every value in a `Blob`, and WebKit aborts any IndexedDB transaction that puts a `Blob`
  or `File` into an object store. Bytes are stored instead; a database written by the previous
  version is still read. The failure was hidden because the abort handler asserted a full disk and
  discarded the error that said otherwise — it now reports what it observed and claims no cause it
  has not seen.
- WebKit now passes the whole browser suite, 88 scenarios, the same as Chromium. It stood at 42
  passed and 37 failed, unchanged since 0.5.x. Of the failures, 23 were one Playwright fault in
  navigating while offline, fixed by the dependency bump; 11 were the Safari storage defect above;
  and 2 were tests whose simulated network conditions silently did not apply, because a controlling
  service worker hides requests from the harness in WebKit. Those two now assert the behaviour with
  `setOffline`, which works in both engines, and the one test that substitutes a fixture blocks the
  service worker rather than being skipped and counted as covered.
- Add **Sample raster at points**, which reads raster values at point locations, and **Area around a
  point**, which derives a study area from one named point and a radius. The study-area editor
  gains a point-and-buffer mode with a draggable circle and an adjustable radius, replacing a
  circle made of 128 draggable vertices.
- Sea-level projection values are keyed on a declared `basis` with its `basisKind` rather than on a
  workflow identifier. Measured 2026-10-09: the AR6 confidence output files carry no workflow
  dimension and are p-boxes over several workflows, so a key component assuming one workflow could
  not describe them. A p-box bound is not a quantile of one distribution.

- Fix the results pane taking over the screen when a comparison result was opened. Expanding to full
  width was triggered on every render of a comparison, so selecting the comparison node — which now
  shows that node's result — expanded the window behind a click aimed at a node. It happens on the
  render following a run and is otherwise the reader's choice, guarded by
  `tests/results-expand.browser.mjs`.
- Rework both John Snow workspaces to carry place and time together: Snow's own 1855 daily table is
  imported, turned into a series declared as deaths by date of death, and drawn as an epidemic curve
  beside the catchment map. The two are deliberately **not connected**, because his death locations
  carry no date and his daily table carries no place; the 45 attacks of unknown date are excluded by
  the import and the node says so.
- Bundle the 1,852-house General Board of Health digitisation at `examples/snow-gboh/`, verbatim and
  unmodified, with a NOTICE recording its stated GPL licence, the absence of a licence file and
  version in the download, its 1855 HMSO origin, and the limits that apply: the denominator counts
  houses rather than people, the numerator and denominator come from different years, and the
  coordinates are OSGB 1936, so no modified or reprojected copy is distributed.

- Make the running build identifiable, and announce updates. The service worker answers from its cache
  first and never revalidates, so a tab keeps running old code until it is reloaded — which meant a
  feature could be deployed, verified and still absent for the person looking at it, with no way to
  distinguish that from a defect. The controlling worker now reports its own build identity, shown in
  the catalog as **Serving this page**, and an installed update raises a notice with a **Reload**
  action that stays until it is used or dismissed. The identity comes from the worker rather than from
  the page, so it names the build actually answering. This also protects against a subtler failure: an
  old page can request content-hashed chunks that the new cache no longer holds.

- Link the canvas to the Results panel: selecting an output node opens that node's result tab and
  marks it, so the two panels agree about what is being looked at. A node that produced two tabs, as a
  coverage check does, keeps whichever of its own is already open rather than jumping between them,
  and selecting a node with no result leaves the open tab alone while clearing the mark.

- Add **Rate with a denominator**, the first widget on the person axis: divides counted events by a
  declared population at risk, grouped by an attribute or by bands of a numeric one. The declarations
  are the point — what the denominator counts (people, houses, households, person-time), whether the
  result is a proportion or a ratio, the multiplier, the smallest denominator that gets a rate, and the
  numerator period beside the denominator vintage, which are compared rather than assumed to match. A
  proportion exceeding one is refused, a zero or small denominator reports its counts and no rate, and
  a non-numeric or negative value is refused rather than read as zero. `fw:RateResultShape` requires
  the unit and the kind, so a rate that does not say what it is a rate of cannot conform.
- Record what the surviving John Snow data sets can and cannot support in
  [a research note](docs/research/john-snow-data-sets.md): the 578-point digitisation is a stacked
  cartographic device rather than case locations and was withdrawn from the Chicago compilation; the
  bundled 250-building file has an unknown licence; a denominator exists only as **houses** in the
  1,852-house General Board of Health digitisation, so a rate per house is defensible and a mortality
  rate per person is not; the numerator and denominator come from different years; and the GPL on that
  digitisation permits redistribution, so the file can be bundled verbatim with its licence and
  attribution, while a reprojected or filtered copy would itself have to carry the GPL. Measured there:
  186.7 deaths per 100 houses within 50 m of the Broad Street pump against 2.0 beyond 300 m, and 55.6 %
  of houses within 50 m having at least one death against 5.0 % at 250–300 m.

- Add **Cases by period**, the first widget on the time axis: counts cases per day, week or month
  from a declared date attribute and a declared **kind** of date, reading either a point layer or a
  keyed table, and optionally weighting by an attribute where one row stands for several cases. A
  Chart output gains a case-series mode that draws the result as an epidemic curve, so the curve is a
  presentation of the series with no smoothing or interpolation. Periods with no cases are retained,
  because a gap is a fact about the outbreak; records whose date is not ISO 8601 are excluded and
  counted rather than guessed at, since a widget that chose between day-first and month-first ordering
  would be silently wrong for a third of the year; and a non-numeric or negative weight is refused,
  naming the record. `fw:CaseSeriesShape` requires the kind and the period, so a series that does not
  say what it is a series of cannot conform.
- Bundle **John Snow's own daily table** (1855, Table 1) at `examples/john-snow/snow_dates.csv` with
  its citation chain, digest and retrieval route. It supplies the time axis his map cannot: 616 deaths
  and 571 dated attacks between 19 August and 30 September 1854, with **attacks peaking on 1 September
  and deaths on 2 September** — the historical demonstration of why the kind of date must be declared.
  Recorded limits: the file's final row carries 45 attacks with no date, which a keyed table cannot
  represent, and the two Snow files cannot be joined case by case because one has places without dates
  and the other dates without places.
- Record a measured contrast finding: an amber palette icon is 2.83:1 on its own wash, a pre-existing
  defect the new widget surfaced in the node library for the first time. The widget uses the Summaries
  group's teal instead, and the amber token is left for a deliberate decision rather than changed as a
  side effect. See [experiment 46](docs/experiments/46-colour-theme.md).

- Implement the sea-level pack's three contracts in the application, since the pack ships no code and
  the application loads none: **Sea-level projection extract** declares an imported long-format table
  as a bounded AR6 extract, requiring the full key of site, scenario, workflow, family, year and
  quantile, metre units, the dataset and version, the baseline period, three obligatory citations and
  which family value includes vertical land motion; **Assign projection site** gives each point its
  nearest published site and keeps the distance, reporting unlocated points rather than dropping them;
  and **Compare level to elevation** compares one fully keyed projected change against a
  practitioner-supplied elevation on a stated datum, refusing to run without the datum, without a
  named elevation attribute, or with a partial key, and treating equality as reaching the elevation.
  The output uses the existing decisions port, so Map, Table and Chart present it unchanged and it
  cannot reach a raster output that would resemble a flood map.
  The pack's vocabulary stays authoritative: the host mints no sea-level term and vendors the pack's
  two TTL files at the digests `widgets/packs.json` pins, which `validate:widgets` now verifies and a
  negative test covers. The pack retires its widget declarations and records each deviation. Three
  deviations were argued before the code, in
  [experiment 58](docs/experiments/58-sea-level-widgets.md): a table input rather than a second CSV
  reader, three inputs for site assignment because a table has no geometry, and the decisions output.
  Validation: 11 new unit checks within 145, 2 Chromium scenarios within 74 with 1 skipped, receipts
  conformant to the pack's own SHACL shapes with a negative case, registry valid at 37 widgets and 69
  releases, catalog 0.2.0 verified at 5 pinned digests. Projections are **imported, never produced**,
  and the worked example here uses synthetic values with the published key structure rather than AR6
  numbers.

- Show widget packs in the catalog, with the admission state, the pinned commit, each required
  review's state and the recorded reason — labelled as decisions read from this build's catalog
  rather than checks performed by the page. The view also states why no pack can be added here:
  nothing is fetched or executed at runtime, and the sea-level pack is declaration-only, carrying
  no widget code. Experiment 49 had excluded admission state on the grounds that a bare badge is an
  unverifiable trust claim; showing it with its basis keeps that objection satisfied while
  answering the question the omission left hanging.

- Show the widget catalog in the application, reachable three ways: **▤ Catalog** in the header,
  **Widget catalog ›** beside the node library, and `?catalog=1` for a direct link. The first
  version had only the library link, at 10px, which was too easy to miss. The header control is
  hidden below 850px because the header measures 395px wide with it at a 390px viewport and 390px
  without, even reduced to its icon, so phone width keeps the labelled library entry instead. The
  dialog, beside the node library, lists every
  compiled definition with its version, release digest, declared ports and independent-check
  outcome, together with the application version, the pack-catalog version and digest, and how
  many widgets have parity evidence. The inspector shows the same identity for the selected node,
  with the measured result of its check. Nothing is fetched and nothing is installable, which the
  dialog states. Adding it tripped the light-theme contrast ratchet at 47 pairs against a baseline
  of 46 — a "not checked" badge at 3.26:1 — which was fixed by differentiating outcomes through
  the foreground only, since an invented light background had left dark mode light-on-light. See
  [experiment 49](docs/experiments/49-catalog-in-the-interface.md).

- Record the curated pack catalog in run provenance. A run asserts `fw:PackCatalog` with the
  catalog version and the SHA-256 of `widgets/packs.json` as built, and every node plan states
  `fw:widgetDefinitionSource "host-registry"`, which the runtime shape requires from a closed
  set. The application still loads no pack — `runtimeFetching: "none"` is an admission rule —
  and that is why the receipt now says so positively instead of being silent, since an absence
  cannot be checked. Recorded metadata only: not a claim that any pack was reviewed, admitted,
  available or used. The identity is generated into `widgets/pack-catalog.json` by the build.
  Validation: 5 new unit checks within 128, 71 Chromium scenarios with 1 skipped, SHACL
  conformant, registry valid at 34 widgets and 66 releases, catalog verified at 8 pinned
  digests. See [experiment 49](docs/experiments/49-catalog-in-the-interface.md).
- Record parity evidence for widget releases in `widgets/parity.json`: which external
  implementation recomputed a release, under what criterion, with what measured result. Release
  files are immutable once committed, so evidence about a release accrues in a separate record
  pinned to a Validation Lab commit. `validate:widgets` checks its shape and registry agreement
  offline; the new `validate:parity` verifies each claim against the Lab's own result file and
  lists the widgets with no evidence. Recorded so far: `reproject` 0.1.0 agrees with pyproj within
  6.70e-5 m, and `clip_raster` 1.0.0 is partial — cell-centre agrees exactly, all-touched differs
  by 2 cells at a pixel-aligned cutline, and the margin case is an unresolved comparison. Also recorded, working through the Spatial
  operations group: `measure_area` 0.1.0 agrees with an independent spherical computation to
  4.8e-14 relative, while the same check quantifies the approximation the widget declares — 0.30 %
  against great-circle edges for an oblique triangle, and +0.45 % to -0.56 % against WGS84 between
  the equator and 60 N; and `mean_center` 0.1.0 agrees with pyproj to 4.1e-10 m. Parity is
  4 of 34 widgets, and the other 30 are printed by name. See
  [experiment 57](docs/experiments/57-parity-evidence.md).
- Make the pack validation report citable. `validate:packs` now records what it validated
  against — host version, registry digest, catalog version and digest, widget count — plus the
  rules it evaluated and, per pack, files verified against files pinned and the state of each
  required review. A review state is a claim; this is the evidence a curator attaches to it. See
  [experiment 56](docs/experiments/56-basis-behind-identity.md).

- Add **Tabular data**, a source widget that imports a long-format CSV: one row
  per observation, with the columns that identify a row declared as keys and one
  column holding the value. The key tuple must be unique, so a wide table or a
  dropped key column is refused by name rather than silently collapsed onto one
  row. A unit is recorded only as the person states it and is never inferred from
  the file; an absent value is kept as unknown and counted, never read as zero.
  The widget claims no geometry: `fw:DataTable` is declared disjoint from
  `fw:PointDataset`, so a table cannot be mistaken for a point set by the
  reasoner. Table output gains a Tabular data mode that displays an imported
  table with its unit stated or marked unstated. Limits: 2,000 rows and 5 MB, the
  same as point input. Validation: 8 new unit checks and 2 Chromium scenarios
  within 123 unit tests and 71 scenarios, SHACL conformance for
  `fw:DataTableShape`, and registry validation at 34 widgets and 66 releases. See
  [the design record](docs/experiments/48-tabular-input.md).

## 0.6.0 — 2026-10-08

- Add a colour theme: light, dark, or following the device, chosen from the
  header and saved on this device. The default follows the device, so a first
  visit matches the operating system, and an explicit choice beats a later device
  change. Every colour the interface used keeps its exact released value in
  light, verified by screenshot at 2,162 differing pixels of 1,760,000, all but
  71 of them the new control itself. Canvas node colours are authored separately
  for dark so the widget roles stay distinguishable. Exported SVG and GeoTIFF
  artifacts are unaffected and stay light. No workflow migration is required.
  Dark meets WCAG AA for every rendered text element, measured: fixing 38 colours
  written as the keyword `white`, which had left panels light in dark mode, and
  adding contrast tokens for text on filled accent and danger surfaces. The
  released light theme has 144 long-standing low-contrast labels which are
  recorded rather than changed, and a check ratchets them so they cannot get
  worse. Validation: 115 unit tests and 69 Chromium scenarios with 1 skipped.
  Colour-vision accessibility, non-text contrast and Firefox or WebKit rendering
  are not established; see [the design record](docs/experiments/46-colour-theme.md).
- Fix a latent defect in the encrypted-project dialog: opening it again before the
  previous one had closed left two elements sharing one id, which is invalid and
  made the dialog ambiguous to find. Opening is now idempotent. This was
  intermittent and predated the theme work.

## 0.5.0 — 2026-10-08

- **Change the All touched clipping rule to match GDAL.** A cell is now included
  only when the clipping boundary covers part of its area or crosses its
  interior. A boundary edge lying exactly on the border between two cells no
  longer pulls in the cell outside it, and the cropped window is no longer
  padded by a fraction of a pixel. Measured cell by cell against rasterio 1.5.2
  with GDAL 3.12.2, differences over a deliberately pixel-aligned cutline fall
  from 35 cells to 2, and the window now agrees; the residual 2 cells come from
  GDAL burning cells along a cutline vertex lying exactly on a cell border,
  which is an artifact of its line rasterizer rather than a stateable rule.
  **Migration:** re-running a saved All touched clip can retain fewer boundary
  cells, so a total derived from one can change. Cell center inside is
  unaffected. `clip_raster` is released as 1.0.0 with that effect recorded.
- Validation: strict TypeScript, production build, **112 unit tests**, ontology
  SHACL conformance, widget-registry validation at 33 widgets and 64 releases,
  and **63 Chromium scenarios with 1 skipped** (the local WorldPop raster, which
  is not bundled). Independent recomputation in the Validation Lab confirms
  reprojection against pyproj and cell-centre clipping against GDAL, and records
  a 2-cell residual on all-touched. **Not established:** scientific suitability,
  privacy effectiveness, cartographic suitability, or Firefox and WebKit
  behaviour. A first WebKit run passed 31 of 64 scenarios, with 21 of the
  failures attributable to the test harness rather than the application and the
  remainder untriaged.
- Record the inclusion rule and the outer margin in N3 evidence as
  `fw:rasterMaskConvention` and `fw:rasterMaskMarginPixels`, constrained by
  SHACL. Receipts previously stated only a method name, so two clips made under
  different rules, or with different margins, were indistinguishable in their
  evidence. Receipts exported before this change carry no convention and were
  produced by the earlier, more inclusive rule.
- Add a **Reproject input** source widget that imports a local CSV or GeoJSON in
  WGS84 UTM metres and converts it to CRS84 longitude/latitude, so projected
  files can reach the existing point widgets for the first time. The conversion
  runs once on import and replays offline; the output is the ordinary CRS84
  points contract, so no downstream widget changes.
- Record the declared source EPSG code, exact proj4 definition, axis order,
  units, operation, library version, converted and unconverted counts, maximum
  round-trip error and an explicit `datumShift: none` with the imported points.
- Admit WGS84 UTM zones only. A file on another datum needs a datum shift this
  prototype does not implement, and is refused rather than approximated.
  Coordinates outside the UTM easting/northing ranges, points outside the
  declared zone's validity guard and round-trip disagreements above 0.01 m are
  refused with an explanation.
- No workflow migration is required; existing saved projects are unaffected.
- Validation of this work in progress: strict TypeScript, production build, 111 unit tests, ontology and
  widget-registry checks (33 widgets, 63 releases) and 63 Chromium scenarios
  with 1 skipped. Unit checks assert UTM definitional invariants, round-trip
  tolerance and guard refusals. **Not established:** agreement with PROJ or
  GDAL to a stated tolerance, any datum other than WGS84, that a declared zone
  or hemisphere is the correct one for a given file, or Firefox and WebKit
  behavior. Raster warping is specified in
  [experiment 40](docs/experiments/40-reprojection-primitives.md) but not built;
  `raster_input` keeps its no-resampling contract.

## 0.4.0 — 2026-10-07

- Make Map outputs standalone communication views with configurable title,
  subtitle, visible map key, source/method note and local SVG export. Interactive
  polygon maps can choose no basemap, OpenStreetMap streets or OpenTopoMap
  terrain; online tiles are requested only for the current view and are absent
  from the SVG. Record the bounded map plan in N3 and validate it with SHACL.
  Existing saved maps default to local geometry; no migration is required.
  Validation covers structural evidence and Chromium interaction, not
  cartographic suitability or the correctness of source citations.

- Add an opt-in, locally bundled Vega-Lite Chart enhancement for the existing
  categorical counts: bar or dot marks, orientation, title, subtitle, axis
  labels, optional color legend, source note, SVG export,
  an underlying values table and an inspectable specification. Classic bars
  remain the default for saved workflows; no migration is required.
- Record the bounded chart specification in N3 and validate its structure with
  SHACL. This does not establish scientific correctness, chart suitability or
  practitioner comprehension. Local browser and cross-browser validation are
  recorded in [the spike note](docs/experiments/37-vega-lite-chart-spike.md).
- No saved-workflow migration is required. The release build passed 101 unit
  tests, ontology and widget validation, and a Chromium desktop/narrow-screen
  version check. Scientific suitability and Firefox/WebKit behavior remain
  unverified for this release.

## 0.3.0 — 2026-10-07

- Add a collapsible widget library and full-screen workbench and Results views,
  with Escape to restore the normal layout. No workflow migration is required.
- Add a John Snow geoprivacy experiment with configurable donut displacement,
  H3 cell aggregation, private before views, derived after maps/tables, and demo
  GeoJSON downloads. Compare original and moved locations in side-by-side maps
  with mean centers and pump context. The notebook map-encryption transform and contextual hide
  operation remain planned. No workflow migration is required.
- Expose Mean center as a reusable processing widget on both original and moved
  branches; Compare point sets consumes their typed outputs and verifies source
  identity, CRS, and counts. Existing saved comparisons retain their earlier
  three-input behavior.
- Local validation passed 99 unit tests and 60 Chromium browser scenarios,
  including the Botswana WorldPop GeoTIFF, desktop and narrow-screen version
  badge, positive and negative SHACL cases, and N3/evidence inspection.
  Privacy effectiveness and Firefox/WebKit behavior are not established.

## 0.2.0 — 2026-10-07

- Display the application version next to the Fieldwork mark, sourced from the
  root package version.
- Establish a versioning policy that distinguishes application releases from
  widget, ontology, workflow schema, and project revision versions.
- Add this release-note record.
- No workflow migration is required. The local build, widget and ontology checks,
  and a desktop/narrow-screen browser check passed. Broader browser regression
  runs are part of the publication pipelines.

## 0.1.0 — 2026-10-07

- Publish the browser-based visual GIS prototype to GitLab Pages and replicate
  the same source commit to GitHub Pages.
- Add shared study-area, point, raster, network, catchment, map, table, and chart
  workflow primitives, including the Old Naledi and John Snow worked examples.
- Export N3 and provenance evidence, validate runtime RDF with SHACL development
  checks, and package local projects with their binary reference assets.
- Validate the release with 94 unit tests and 57 distinct Chromium scenarios.
  Firefox, WebKit, and scientific outcome validation remain open.
