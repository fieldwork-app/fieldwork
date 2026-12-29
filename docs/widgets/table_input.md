# Tabular data

_Created 2026-11-02 · Updated 2026-12-28_

**A source.** It reads a CSV, Excel, Stata or Parquet file into a table.

## What it does

It reads a CSV, Excel (`.xlsx`), Stata (`.dta`) or Parquet (`.parquet`) file in wide or long shape and hands a table to the next step. An absent value is kept as
unknown, never read as zero.

## How to use it

The Inspector says in one sentence what the step reads: the file, its shape, its value columns and its unit. **Configure…**
opens the import.

1. Choose where the table comes from, in the tabs **Your file**, **From an address**, **Census tables**, **Tide gauges** or **DHIS2**, and say
   whether it is wide or long.
2. Tick the key columns and choose the value column or columns. A file with no number column, such as a list of
   search terms, needs no value column: leave them all unticked and it is read as a list, one row per line.
3. Under **What identifies a row?**, mark any primary and secondary keys.
4. **Apply.** Nothing changes until you do; **Cancel**, **×** or Escape leaves the step as it was, and asks first once a
   file is read or a setting chosen.

After it, the Inspector's **Result** says how many rows were read and how many values are absent, what Data quality
found, and how many columns are described, with **Quick look at the table**, **Data quality** and **Describe
columns…**. If it names a Data quality finding, open it before relying on the table.

In the dialog, **Before** shows the file as published 40 rows and 40 columns at a time, with the key columns on every
page. **Previous rows**, **Next rows**, **Previous columns** and **Next columns** move through the rest.

**Quick look** shows 2,000 rows at a time. Beside the row count, **Previous** and **Next** move through the rest.

**Convert the source table on each run**, in the dialog, keeps the file as published and melts it when the workflow
runs, so the run's receipt names the columns it took. It can be changed without reading the file again.

## Excel workbooks

A workbook of several sheets offers **Sheet**: choose the one holding the table, and it is set up as a CSV is. The
dialog says which sheet it read, and the step keeps it, so a table fetched again reads the same sheet. Cells are read
as written: a formula gives its saved result. A date is read as year-month-day, `2025-08-20`, with its time of day
where the cell holds one, `2025-08-20T15:00`. When a sheet's header is below a block of details and an empty row, as in
a Planner export, the dialog says which row the header is on and names the rows above it. An older `.xls` file needs
saving as `.xlsx` or CSV first.

## Stata files

A Stata file, from Stata 8 onward, is read as Stata wrote it and then set up as a CSV is. Numbers are as stored. A
missing value, `.` or `.a` to `.z`, is empty, never zero. A variable Stata formats as a date is read as a date. Value
labels are not applied: codes stay as stored, and the import says which variables carry labels.

## Parquet files

A Parquet file is read in its columns and then set up as a CSV is. Each cell is written as text the way a CSV of the
same table would show it:

- a date is year-month-day;
- a time is year-month-day and its time, ending in `Z` where the file says it is UTC;
- a decimal keeps the places the file declares, so 0.10 stays 0.10;
- a large whole number is kept exactly;
- a list or group of values is written as JSON, and a geometry as GeoJSON;
- a missing value is empty.

The import says the file's rows, columns and row groups, and which columns were written as JSON, UTC or decimals.

## Separators

A CSV's header line decides what separates its columns: commas, semicolons or tabs, outside quotes. A file saved from
a spreadsheet set for French, Spanish or German is often separated by semicolons. The import says when it is not
commas.

## From an address

In the tab **From an address**, give the address of a CSV, a Stata file or a zip, and **Fetch**. For a zip, choose
the file inside. The table is then set up as any other.

The project keeps where the table came from, the URL, the file inside and the digests, in place of its rows. An
exported project carries no rows, so sharing it does not republish data whose terms do not allow that. On another
device the step says its rows are not fetched yet, and **Fetch the table**, under Result, reads the same file again
with the same settings. A file whose digest has changed is refused, and nothing is read.

**Downloaded once per device.** What is fetched is kept on the device by its digest. Any table, in any project on the
device, that names the same file reads it from there, checked again, instead of downloading it. Typed again in the
dialog, a URL reads the copy and says when it was fetched; **Fetch again from the source** checks for a newer file. A
source that has not finished after two minutes is stopped and said to be late.

## Census tables

The tab **Census tables** lists the countries in [census-tables](https://github.com/digital-twin-ph/census-tables),
counts as each national statistics office published them. For each it says the census, how many rows, the publisher,
the terms of use and when the table is next reviewed. A table past its review date says so, and is still offered.

Choose a country. Its counts are fetched by address, as in **From an address**, and its data dictionary with them, so
what each column holds is proposed for you to accept. Both are fetched at the commit this version of Fieldwork names,
and each is checked against the digest recorded with it: a file that differs is refused, and nothing is kept.

Each country is offered in the units today's maps use. Where its census counted other units, the table offered is
summed from them and says so: DR Congo's only census, of 1984, counted 9 regions and 44 cities and sub-regions
(KIVU, SHABA) that match no map today, so it is offered **Summed to today's 26 provinces (2015)**, with each
province's name as geoBoundaries spells it (`geoboundaries_name`) to relate to a map of today's provinces. Its counts
are still 1984's. The line beside it links to the counts as printed, kept in the repository as the source, with how
each unit was placed and what the placing does not establish. Rwanda's and Botswana's districts are offered the same way, each
with the name geoBoundaries gives it in `geoboundaries_name`: Rwanda's are the census's own, and 8 of Botswana's are
spelled differently.

Nigeria is offered as two tables, one button each: **Its 37 states, with geoBoundaries' names** and **Its 774 LGAs,
with geoBoundaries' names**. The volume prints "JIGAWA STATE" where geoBoundaries writes "Jigawa", and 31 LGAs are
spelled differently in the two; `geoboundaries_name` gives each unit the map's spelling, and `geoboundaries_id` its ID.
Choose the table at the level of your study area: the states for a map of states, the LGAs for a map of LGAs.

Sierra Leone is offered the same way, as its 14 districts and its 164 chiefdoms and areas. geoBoundaries cuts chiefdom
names at 15 characters, and 41 are spelled differently; Kenema's Koya has no unit of its own there, so its
`geoboundaries_name` is empty.

Malawi's census counts its four cities apart from their districts, but geoBoundaries draws each city inside a district,
so **Its 28 districts with their cities** adds each city to the district it lies in, and `with_city` names it. Kenya's
workbook prints its sub-counties only, and geoBoundaries' level below the counties holds the 290 constituencies, not
the 349 sub-counties, so **Its 47 counties, summed** adds each county's sub-counties. Each of the two is also offered
**As printed**, in the census's own units.

Brazil's states and municipalities are offered as printed, in the census's own units, each with the level it is at in
`level`. Their names are the census's spelling: a map's may differ, and Relate says which do not match.

Where the data dictionary gives some numeric columns a unit, those are proposed as the values and every other column as
a key, whether the dictionary is chosen before the table or after it. Sierra Leone's `printed_page` is written in digits but has no unit: it is the page the row was read from, so it
is a key, and men, women and total, in persons, are the values.


## Tide gauges

The tab **Tide gauges** holds the coastal countries in
[coastal-sea-level](https://github.com/digital-twin-ph/coastal-sea-level), on a map of every gauge: filled where PSMSL
computes a long-term trend, hollow where it holds the record only. The map is drawn here, with no network.

Choose a country on the map, by its outline or one of its gauges, or from the **Country** list above it. The map closes
in on the country, and the line beneath says how many gauges it has, how many with a trend, and its latest year;
**The whole map** goes back. Cabo Verde, Mauritius, São Tomé and Príncipe and the Seychelles are too small to have an
outline at this scale, so their gauges, or the list, choose them.

Press **Read** for the country. Its index of its gauges is read, one row per station, with the data dictionary every country shares,
fetched at the commit this version of Fieldwork names and checked against its digest. Each row gives the station's ID
and name at PSMSL, its position, the years its record covers and how complete it is, the trend PSMSL computes where it
computes one, its numbers at UHSLC, and how fast the land moves at the nearest GNSS station within 15 km, where one is.

**An index, not the records.** The monthly and annual means are at PSMSL, and the hourly and daily values at UHSLC;
neither states terms that allow copying them, so each row links to the station's page, where its record is.

**Reading a gauge's record.** Download it from [PSMSL](https://psmsl.org/data/obtaining/): one station's annual or
monthly means (a `.rlrdata` file), or every station's (`rlr_annual.zip` or `rlr_monthly.zip`). Choose the file under
**Your file**, or several stations' `.rlrdata` files together. It is read as a table, one row per station and year, or month:

| Column | Holds |
| --- | --- |
| `psmsl_id` | The station's number at PSMSL |
| `name` | Its name, from the whole set's station list; not in a single station's file |
| `year`, and `month` in monthly means | When |
| `msl_mm` | The mean sea level, in millimetres on the station's own datum |
| `missing_days_flag` | Annual means: `Y` where a month is missing from the average or the year lacks 30 days or more |
| `missing_days` | Monthly means: the days missing; 99 where the month was filled in |
| `attention_flag` | As PSMSL writes it: `001` to treat with caution, `010` a mean tide level in a mean sea level record |

A year with no value is kept as a row with an empty `msl_mm`, so a gap in the record shows in **Data quality**. Take
`psmsl_id` and `year` as keys and `msl_mm` as the value. Cite PSMSL with the date of the download.

**What a gauge measures.** A tide gauge measures the sea against the land it stands on. Where the land sinks, the gauge
shows more rise than the sea's own; where it rises, less. PSMSL's trends carry no correction for it, and PSMSL says they
are not for planning or policy. A GNSS station near a gauge is not the gauge: the ground can move at different rates a
few kilometres apart. A station on PSMSL's *metric* list is never to be used for a trend.

![How heights on a low coast are measured: local mean sea level sits above the geoid by an offset measured at a levelled tide gauge, and a projected sea level is that baseline plus the rise.](../images/vertical-datums.svg)

Cite the archives when using a row: PSMSL (Holgate et al., 2013) and the date of its extraction; UHSLC (Caldwell et
al., 2015); SONEL ULR7a (Gravelle et al., 2023), whose velocities are CC BY 4.0. The repository's README gives each
citation in full.

## DHIS2

The tab **DHIS2** reads a DHIS2 server's analytics: aggregate values by data element or indicator, period and
organisation unit, as a country's DHIS2 holds its routine surveillance.

1. Type the server's address, and choose its token from **Credentials** (provider `dhis2`). The token is never typed
   here and never kept in the project.
2. **Connect.** The tab says which DHIS2 version answered and how many levels of organisation units it has.
3. **Find** data elements and indicators by name, and tick those to read. Choose the level of the units, for example
   *District*, and the periods, for example *the last 12 months, by month*.
4. **Read the table.** It arrives long, one row per data, period and unit, with the names and DHIS2's IDs, its value
   in `value`, and a short data dictionary of its columns for you to accept.

The step keeps where the table came from: the server, the request and when it was read. The units read are the
token's own: those its user is assigned to, and the level below them chosen.

**The server must list this page's address** in its CORS allowlist, which its administrator sets; a public
demonstration server does not. Without it, export a table from DHIS2's Data Visualizer and read it under **Your file**.

The step reopens on the tab its table came through. A new step opens on the tab last used on this device.

## Countries

**Countries** reads Fieldwork's own country table, with nothing fetched: one row for each name a source gives a
country, with four columns.

| Column | What it holds |
| --- | --- |
| **name** | The country's name as a source writes it. Côte d'Ivoire has two rows, *Côte d'Ivoire* and *Ivory Coast*. |
| **iso3** | Its ISO 3166-1 alpha-3 code, such as `CIV`. |
| **iso2** | Its ISO 3166-1 alpha-2 code, such as `CI`. |
| **named_by** | The sources that write the name so: geoBoundaries, Natural Earth, UN M49. |

To give a column of country names its codes, **Relate** it to this table on **name**, allowing for spelling, and bring
**iso3** or **iso2**. A misspelt name such as *Domincan Republic* is matched allowing for spelling. A former name such
as *Burma* is not in the table: Relate lists it as not found, and you can match it to *Myanmar* by hand there. A value
that is no country, such as *HQ*, is not found either, and you decide whether those rows are dropped or kept.

## Keys

**A file with more than 12 columns** lists them in a dialog of its own: Key columns shows how many are ticked and which,
and **Include these columns…** opens the list, with **Columns to keep** (paste or type names, separated by commas, then
**Keep these**), **Find a column**, **Untick all** and **Ticked only**. A name the file does not have is said. Read long,
such a file starts with nothing ticked; a smaller one ticks every column but the value, and lists them inline. Value
columns, for a wide read, work the same way.

Key columns are read as labels. Among them you decide what identifies a row:

| Declaration | Means | Checked |
| --- | --- | --- |
| **Primary key** | One column or several together are unique | Yes |
| **Secondary key** | Groups or links rows, and may repeat | No |
| **Neither** | An answer or category | No |

With no primary key declared, the check is on all the key columns together.

An empty cell is a data quality finding only in a column that identifies a row: the primary and secondary keys, or,
with none declared, every key column. A Planner export read as a list, with **Task number** as its primary key, is
not flagged for an empty Notes cell.

**List the distinct values of** ticks key columns whose values the table lists, for a step that needs them as a list.
**Assign projection site** reads the sites it assigns against from `site_id` here, so tick it on the projections
table. Nothing else changes: the rows are the same.

## What the columns mean

**Describe columns…** on the step opens a dialog for every column the table keeps: a **label**, a **unit** and a
**description**. The column's name stays as the file spells it; the label is shown beside it, in a regression's
terms and a chart's panels. Describing the columns is your step, and a data quality check: a column nobody has
described is a finding in Data quality and in the write-up's Methods, never a reason to refuse the table.

**What one row is.** At the top of the dialog, say what one row is and what many are: *visit* and *visits*. A count
of the rows is then named for it: Group table counts **visits**, and Cases by period counts visits and draws its axis
as **Visits**. Give both or neither. Not said, a count reads **rows**, and its step says what one row is was not
described.

**From a data dictionary.** Under *Propose from a data dictionary*, choose a CSV, Excel workbook or Stata file with one
row per variable, or, for a table fetched from a zip, a file in the same archive (read from this device). Say which of
its columns holds the variable name, label, description, unit and missing count; a first guess from its headers is
filled in. **Propose descriptions** fills the columns it describes, marked *not yet accepted*, and checks it against
the table: which kept columns it does not describe, and whether each missing count it states agrees with the table's.
Accept each proposal, or **Accept every proposal**; typing in a field makes the description yours.

A Stata file's own variable labels are proposed the same way when it is imported.

**Its data dictionary, imported with it.** Configure… takes a second, optional file beside the table: its data
dictionary. The project keeps it, and **View the data dictionary** under Result shows it as it was published. What it
says each column means is proposed, not yet accepted. A dictionary chosen later in Describe columns… is kept the same
way; one inside a fetched archive is not, because the project keeps where a fetched source came from, not its contents.

**What kind of values.** Each column can say its values are *categories in no order*, *categories in an order*,
*numbers with no true zero* or *amounts counted from zero*, and list its codes: `0 = pre-school; 1 = first class`. For
categories in an order, the list is the order. A dictionary written in R's words, *(factor: 0, preschool; 1, 1st
class)*, proposes the codes and **no order**, because a factor is R's word for categories with none; whether they have
one is yours to say. Data quality then counts a column of categories, in its order, with what each code means, and
gives it no median.

**Its part in the survey's design.** For a sample survey, say which column is **the sampling weight**, which is
**the stratum** and which is **the cluster (primary sampling unit)**. Each part is one column's: give two columns the
same part and nothing is saved until one is changed. Quick look and Data quality show the part beside the column's
scale, and the steps after the table receive it with the table.

**Its dates are written.** Where a column's dates are not written year-month-day, say how they are: *day/month/year*
(18/03/2026), *month/day/year* (03/18/2026), *day, month name, year* (18-Mar-2026, 18 mars 2026, 18-mar-2026; month names in English, French, Spanish or
Portuguese, with or without accents), *Excel serial number* (46099), or
*DHIS2 week* (2026W12, 2026SunW12, 2026SatW12, read as the week's first day). Under the choice, the dialog counts how
many of the column's cells it reads as dates and how many do not fit. Once saved, the steps after the table read
each date that fits as year-month-day. A cell already written year-month-day is read as it is, where it is a
day: 2026-02-30 is listed with the dates that do not fit. A time after the date,
such as 18/03/2026 14:05, is kept. A two-digit year is not read.

Nothing is guessed: 03/04/2026 is 3 April or 4 March, and only the form you choose says which. A cell that does not
fit, such as 31/02/2026, is listed in Data quality and passed on as written, so a step after counts it as undated.
Correct it in **Edit records…**. Quick look and Edit records show the cells as the file wrote them.

## Where it came from

**Describe source…** on the step says where the table came from: what it is, who published it, its **DOI or web
address**, its **licence** and where the licence is stated, when it was retrieved, and a note. A DOI is kept as one, so
a reader can resolve it. Left empty, the licence is *not stated*; `none-applies` says that no terms attach. Under
Result, **Where it came from** says what was stated.

A map's credits, a write-up's references and the study design checklist read it. So does **Apply ruleset**, where a
published ruleset says what the table's source must state: what is missing is named on that step as **Not declared**.

## Data quality

A file is not refused for a quality problem. Every row is kept, the step's Result names what Data quality found, and the
**Findings** tab of Data quality lists:

- rows repeating a key value
- rows with no value in a key column
- values that are not numbers, kept as unknown and never as zero
- values in another unit than the column's confirmed unit
- dates that do not fit the column's declared form

A finding left unresolved goes into the write-up as a machined limitation.

A file with no rows, too many rows or a missing column is still refused, because there is no table to look at.

**Read as wide, a repeated subject is kept.** When the key columns repeat a subject, the dialog says the file may be
long and offers to read it so. Read as wide anyway, every row is kept and each repeat is a finding in Data quality.

## Editing records by hand

**Edit records…**, in the Inspector or in **Data quality**, shows the records with their edits, a page at a time, each
value in a box. Dates are shown as the file wrote them, before their declared form is read. Change a value and leave the box: it becomes an **edit**, with the
value it replaced and when, and the run applies it to a copy of the records. Nothing is kept until **Apply**, which keeps every edit and every record added or removed as one change on the step (one Undo takes it back); Cancel asks before discarding them. The file is not changed. An empty value can
be filled the same way; such edits are counted apart, because a supplied value is not a reading.

**Add a record** takes a value for each column and adds the record at the end. In a wide table, the column that names
each row must be given. **Remove**, beside a record, removes it. Each is an edit like a changed value.

**Edits (n)** lists every edit, newest first, each with **Take back**. **History** keeps every version, and any of them
can be restored.

An edit is applied only where the record still holds the value it was made against, and a record is removed only while
it holds the values it held. If the data has changed under it, after a new import, the edit is not applied and Edit
records says so. The run's record states each edit (`fw:CellEdit`, `fw:RecordAdded`, `fw:RecordRemoved`).

**Download as CSV** writes the records as shown, with every edit applied, to a new file.

## What it will not do

It does not choose between rows that disagree. The table stays as read until a later step changes it.

## History

### 2026-12-28 · Excel serials past 9999, blank first lines, and early years from Parquet (0.38.2)

**Fixed:** A date column written as Excel serial numbers listed a number past 2,958,465 (9999-12-31, Excel’s last day), such as a mistyped 20260318, as a date in the year 57369, and a larger one stopped the read. Each is now listed in **Data quality** as after Excel’s last day. A CSV opening on blank lines takes its separator from the first line that holds anything. A Parquet date before the year 1000 is written with four digits of year.

### 2026-12-27 · A data dictionary separated by semicolons or tabs (0.38.1)

**Fixed:** a data dictionary given as a CSV in **Describe columns…** is read with its own separator, commas, semicolons
or tabs, as the table itself is. One separated by semicolons was read as one column.

### 2026-12-27 · Parquet files, and CSVs separated by semicolons or tabs (0.38.0)

**Added:** a Parquet file is read as a table, from a file or from an address. Dates, times, decimals, large whole
numbers, lists and geometry are written as text the way a CSV of the same table would show them, and the import says
which columns were. **Fixed:** a CSV file separated by semicolons or tabs was read as one column without a word. Its
header line now decides the separator, and the import says when it is not commas.

### 2026-12-25 · Before shows the file a page at a time (0.37.0)

**Changed:** in the dialog, **Before** shows 40 rows and 40 columns of the file at a time, with the key columns on every
page, and buttons for the next and previous rows and columns. It showed the first 1,000 rows of every column, which for a
file of 230 columns, such as the Sri Lanka leptospirosis study, made every choice in the dialog take seconds. Keep these
and Done on that file went from 14 seconds to under one.

### 2026-12-24 · Month names in French, Spanish and Portuguese (0.36.0)

**Added:** a column whose dates are written *day, month name, year* now reads its months in French, Spanish and
Portuguese as well as English, full or short, with or without accents: 18 mars 2026, 2-ene-2026, 12 out 2025. The
order of day, month and year is still the one you choose. A month in another language is not read.

**Fixed:** a cell already written year-month-day is read as it is only where it is a day and its time is hh:mm.
2026-02-30 and 25:99 were passed on as dates; they are now listed in Data quality.

### 2026-12-24 · Configure… in the standard dialog (0.35.0)

**Changed:** Configure… is the standard step dialog in full. Cancel, × and Escape now ask before discarding a file read
and the settings chosen, where they discarded them without asking; an Apply pressed during a run waits for the run and
then applies, as in every step dialog; a refusal is said in the dialog's message, above Apply.

### 2026-12-24 · Edit records… keeps its edits on Apply (0.34.0)

**Changed:** Edit records… is the standard step dialog. Each edit, added record and removed record was kept on the step
the moment it was made; now they are a draft until **Apply**, which keeps them as one change, and Cancel, × and Escape
ask before discarding, as in every step dialog.

### 2026-12-24 · Dates written as the file writes them (0.33.0)

**Added:** **Its dates are written**, in Describe columns…: day/month/year, month/day/year, day month-name year, an
Excel serial number or a DHIS2 week. The steps after the table read those dates. A cell that does not fit is listed in
Data quality. The file is not changed.

**Changed:** a step's preview reads the table with its edits and its confirmed units, as the run does. Data quality's
Findings now list values in another unit.

### 2026-12-23 · A survey's design, declared (0.32.0)

**Added:** **Its part in the survey's design**, in Describe columns…: the sampling weight, the stratum or the cluster,
one column each.

### 2026-12-15 · A wide table's records named (0.31.1)

**Fixed:** a table read wide counts its records in what one record is, *3 districts*, where Describe columns… says it.

### 2026-12-15 · A count renamed where it is read (0.31.0)

**Fixed:** saving what one row is renames the count named for it in the steps after it, so a Rate or a Chart reading
the count still finds it.

### 2026-12-14 · What one row is (0.31.0)

**Added:** **What one row is**, in Describe columns…: one row is one *visit*, many are *visits*. A count of the rows
is named for it downstream.

### 2026-12-13 · Describe source… (0.30.0)

**Added:** Describe source… on the step, and Where it came from under Result. A table typed by hand is pointed here.

### 2026-12-12 · A wide table's keys fitted on the canvas (0.29.3)

**Fixed:** a wide table with many key columns names as many as fit in the step's description and says how many more,
with every one on hover. It listed them all, so thirty key columns made the step run down the canvas.

### 2026-12-11 · A failed choice leaves the table as it was (0.29.2)

**Fixed:** choosing several PSMSL files that cannot be read together leaves the table already read, and where it came
from, as they were. Before, saving wrote the failed files' names, size and digest onto the earlier table.

**Fixed:** a table whose rows are not kept in the project says so under Result, and names the file to choose again in
Configure…, where it said "No table imported yet".

**Fixed:** an empty PSMSL station file is not counted as a station.

### 2026-12-11 · Where PSMSL's files were read from, and rows not kept (0.29.1)

Several PSMSL files chosen together are recorded by their own names, with a digest of what they hold. A table whose
rows are not kept in the project, only where they were read from, names the files to choose again when it is run.

### 2026-12-10 · A tide gauge's record from PSMSL (0.29.0)

Reads PSMSL's annual and monthly means, one station's file or the whole set, as a table under Your file; a year with
no value is kept as an empty row.

**Fixed, 2026-12-11 (PR #42's review):** a blank days-missing field in a monthly file is an empty cell, not 0; and
several stations' files chosen together are refused, naming the file, where one is not named by its station's number.

### 2026-12-09 · Every row in Quick look

Quick look showed the first 2,000 rows and no more. Its rows now come in pages of 2,000, with Previous and Next.

The data quality line counted each empty cell in a key column as a row; it now counts the rows, with the empty cells
beside them. Where a primary key is marked, only it and any secondary keys must hold a value. Quick look describes a
list as a list, without an empty value column.

### 2026-12-08 · Include these columns (0.28.1)

The button that opens a long list of key columns reads **Include these columns…**.

Before release, a cell showing a time of day or a duration was found read as a date in 1899, and a formatted empty cell far below a table stopped the read, and one far to its right added empty columns; all are fixed. A short unit ending in s, such as ms, is no longer read as m.

### 2026-12-08 · A number written with its unit (0.28.0)

A column whose cells write a number and a unit, `4 hours` or `1 hour`, has that unit proposed in **Describe columns**,
not yet accepted. Once you accept it, the column holds numbers in that unit, and the cells stay as written. A value in
another unit, `3 hours` in a column of days, is not read and not converted: **Data quality** names it.

### 2026-12-08 · A workbook as Planner exports it, and its dates (0.28.0)

A workbook exported from Microsoft Planner read as nothing: its tags carry a prefix, its cells no address, and its
header is on row 9 under the plan's details and an empty row. It is read now, and the dialog names the rows above the
header. A number in a date format is read as a date, `2025-08-20`, with its time of day where the cell holds one,
`2025-08-20T15:00`, even where Excel shows the date only.

**Countries**, a new tab, reads the world's countries as a table: each name a source gives a country, with both ISO codes.

### 2026-12-06 · One kind of edit at a time (0.27.1)

An edit in a step's edit log is a value changed, a record added or a record removed, never two at once. An entry holding
a change and an addition had been accepted, and applied as an addition.

### 2026-12-06 · Edit records…, with records added and removed (0.27.0)

Editing moved out of Data quality into **Edit records…**. A record can now be added and removed, each kept as a version
that can be taken back, and **Download as CSV** writes the edited table to a new file.

### 2026-12-04 · A card of many columns stays two lines (0.26.3)

On the canvas, a table's card named every one of its columns, so a line list of many columns made a card as long as
its list. The card now names the columns that fit in two lines, then how many more, such as *id, fall, wamelo_apr2 and
5 more → alter*. Every column is named in the card's hover box, and in the Inspector's sentence.

### 2026-11-30 · The palette says wide or long (0.26.2)

The hover text on the palette said the step imports a long-format table, a month after it began reading wide files.
It now says it reads a CSV, Excel or Stata file, wide or long, into a table.

### 2026-11-29 · Shown wide in every view (0.26.1)

Data quality's Records, Quick look, the import's status line and the node on the canvas now show a wide file as
the file is: its own columns and its records, not the melted table's *measure*, *value* and rows.

### 2026-11-29 · A wide file keeps its own names; a list needs no numbers (0.26.0)

A wide file is no longer asked for names for a column of variable names and a column of values: those are how
Fieldwork holds the table, not part of the file. One value column keeps its own name, so a census's *total* is
*total* in every step after it; to stack it with tables that call theirs *population*, choose the name in **Append
rows**. The preview after the settings shows the table as the file has it, one row per record.

A file with no number column was refused with "Choose at least one column holding a value." It is read as a list.

### 2026-11-25 · A display choice stays a display choice (0.25.0)

*Always show this table wide* was writing the field that says a file arrived wide. That field is not a preference:
steps read it to rebuild one record per subject, and Apply ruleset then judges rules against those subjects instead of
against rows.

It is kept separately now, and only views read it. Two more from the same reading: a key that varies within a record —
a year, say — is shown as its own column rather than only used to keep two records apart, and the offer to keep a
reading still works after filtering the table, which it did not.

### 2026-11-25 · Quick Look says when the shape is not the table's own (0.24.0)

Quick Look has shown long tables wide since October, because a long table is hard to read. But every other view
showed the same table as it is stored — so one table had two shapes a click apart, and nothing said which was which.

It now says so: **this table is stored long**, here is how it is being shown, and elsewhere it is shown as stored.
If the wide reading is the one you want everywhere, **Always show this table wide** keeps it — and the choice travels
with the table, so the steps below it read it the same way.

The note appears for a table a step computed too, where there is nothing to keep the choice on yet. Those were being
widened with no explanation at all.

### 2026-11-24 · A census brings its date with it (0.22.0)

Take a table from Census tables and it now carries the census's reference date — 2022 for Botswana, 2022-08 for
Rwanda, 1984-07-01 for DR Congo — read from the catalogue rather than typed, and marked as **enumerated**: people
were counted, not modelled.

Nothing is guessed. A table from a file states no period unless you say so, and the date is dropped if you choose a
different file afterwards, so one source's date can never end up on another's rows.

### 2026-11-23 · A coordinate is a key, and the count says what it counts (0.19.0)

A column named as a **latitude** or a **longitude** is read as a key, beside the rule that an identifier written in
digits is one. Proposed as a variable, both were melted into `measure` and `value`, so the table carried no coordinates
and **Point data** had none to offer. Repetition does not make a poor key: repeats are judged on the whole combination of key
columns.

The **Result** now says what it counts: records, not the rows of the melted table. The receipt asserts
`fw:tableRecordCount` beside the row count, never in place of it.

### 2026-11-23 · A column with no name, and a file that is not UTF-8 (0.18.0)

A CSV whose first column has no name — what R writes for its row numbers — was refused whole, saying only that headers
must be nonempty and unique. That column is now read as **column_1**, a name an earlier column already has takes
**_2**, and each is said on the **Data quality** tab. A file that is not UTF-8 is read as Windows-1252, the encoding
Excel on Windows writes, and that too is said: accented place names came through as replacement characters before.

### 2026-11-21 · Sierra Leone, Malawi and Kenya by level (0.17.0)

**Census tables** offers Sierra Leone's districts and chiefdoms, Malawi's districts with their cities and Kenya's
counties, each with geoBoundaries' names and IDs; Malawi and Kenya also as printed. A data dictionary chosen after its
table proposes the values again.

### 2026-11-21 · A table per level; the dictionary says which columns are counts (0.16.0)

**Census tables** offers a country's levels as separate tables where its census-tables folder does: Nigeria's 37
states and its 774 LGAs, each with geoBoundaries' name and ID for every unit, where Nigeria was one printed table of
all its levels with names like "JIGAWA STATE". In a wide read, a numeric column the data dictionary gives no unit, such
as a printed page number, is proposed as a key rather than a value.

### 2026-11-20 · Tide gauges chosen on the map; DHIS2 says what is missing (0.15.0)

**Tide gauges**: a country is chosen on the map, by its outline or one of its gauges, or from a short list, where it
was a long list beneath the map. **DHIS2**: an empty or partial server address is named, where it was "Invalid URL";
the tokens are read again on **Connect**, each shown with the address it is for, and a token for another address is
named with the address it is for.

### 2026-11-20 · Tide gauges (0.14.0)

The dialog's sources gain **Tide gauges**: the coastal countries in coastal-sea-level, over a map of every gauge, each
country's index of its gauges read with the shared data dictionary at a pinned commit, checked by digest. A column
named *id*, or ending in *_id*, *_code* or *_no*, is offered as a key in a wide read, though written in digits.

A long read can name its value, as a wide read could: DR Congo's census read long gave *total* beside three models'
*population*. A long read reopens with its value column and keys as saved, where the guess had replaced them. **After**
shows the rows as stored, one per key with its value, then the same table as a crosstab. The column a wide read makes
for the variables' names is said as made by the read wherever it is offered.

Census tables gains Brazil (2022), Kenya (2019), Malawi (2018), Nigeria (2006) and Sierra Leone (2015), eight countries
in all, each with its terms as found and its checks.

**DHIS2**, a fifth source: a server's analytics read with a token from Credentials, long, with a dictionary of its
columns, and the step keeping the server and the request.

### 2026-11-20 · Census tables in today's units; a step's choices for its own table (0.13.0)

DR Congo is offered as its 1984 counts summed to today's 26 provinces, with each province's name as geoBoundaries
spells it, so the counts relate to a map of today's provinces; the 1984 units (KIVU, SHABA) match none of them. The
counts as printed are linked, not offered.

A step reopened and given another table starts from that table's defaults. The key and value columns it was saved
with had been carried over by name, so a column that had been a key could not be taken as a value. A step keeps its
choices for its own table: the same address, or a file chosen again. A refused read no longer shows the last table
read beside the refusal.

A table read from an address reopens read, where it opened empty until fetched again. One value column read wide is
advice, not a refusal, so a census's total can be named as the value. The value column is guessed only where it holds
numbers. The data dictionary picker is under **Your file** only: a census table brings its own. The second name box
reads *Name for the column holding variable values*. The unit of the value is taken from the data dictionary where it
states one for the columns read, and said so; typing one replaces it.

### 2026-11-20 · Where the table comes from, as tabs; census tables (0.12.0)

The dialog's sources are three tabs: **Your file**, **From an address** (until now **Or fetch from a URL**, a section
that opened under the file box) and **Census tables**, new. The tab chosen shows only its own controls; what follows,
the shape, the keys and the columns, is the same for all three.

**Census tables** reads a country's counts and its data dictionary from the census-tables repository at a pinned
commit, checked by digest. Three countries to begin with: Botswana (2022), DR Congo (1984) and Rwanda (2022).

The heading no longer repeats the widget's name when the step still has it: "Tabular data", not "Tabular data ·
Tabular data".

### 2026-11-19 · A large table no longer stalls the dialog (0.11.1)

- **Rows that repeat a key were grouped by copying the group at every row.** They are now added in place; the groups
  are the same. A finding names its first ten rows and how many more, not every row.
- **The table under the dialog drew every row.** It now shows 200 rows at a time, with Previous and Next, as Results
  does.

A table of 200 rows or fewer looks as it did.
