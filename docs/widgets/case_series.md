# Cases by period

_Created 2026-11-07 · Updated 2026-12-24_

**An epidemic curve's counts.** Cases per day, week, month or quarter, or by day of the week or month of the year, by a date whose kind you state: onset, report, death,
specimen collection, or a date of unstated kind.

## What it does

It counts the records in each period, or adds up a count each record carries, and keeps every period between the first
and the last, empty ones as zero. A gap in a curve is a fact about the outbreak, so it is not closed up.

## What you connect

**Records arrive as** decides the input:

- **points, one per record**: a line list with a date, such as Hagelloch's 188 measles cases. Each record is one case,
  or carries its count in **Cases per record**.
- **a table, each row a count**: a table with a date key column, such as Snow's deaths by day or Brazil's notified
  cases by municipality and week. Each row adds its value column to its period.
- **a table, each row one case**: a line list that arrives as a table, such as MERS's cases with their recorded
  sources. Each row counts once, and its value column is not read: MERS's is age. Where a case has a row for each
  recorded source, choose **Each case is named in** and each case counts once, at its date; two rows for one case with
  different dates are refused, naming the case.

Changing it disconnects the input, because points and a table are not the same shape.

It gives back a table of periods and counts. **＋ Add epidemic curve** draws it as a Chart.

**A register** is optional: a table listing the units that should report, such as every facility in the district.
Connected, reporting completeness is counted against it. See **Reporting completeness** below.

## How to use it

The step's panel holds its **Label**, its input, one sentence saying what it counts, and **Configure…**, where these are
set and applied with **Apply**:

| Setting | What it decides |
| --- | --- |
| **Records arrive as** | Points, one per record; a table, each row a count; or a table, each row one case |
| **Date column** | The column holding the date, written as an ISO 8601 date (2024-01-07), or in the form its table declares |
| **Which date is it?** | Onset, report, death, specimen collection, or other. It is written on the chart's axis and caption |
| **Period** | Hour, for dates and times; day; several days; week, starting Monday (ISO 8601); week, starting Sunday (the epidemiological week); week, starting Saturday; month; quarter of the year; day of the week; or month of the year |
| **Days in each period** | With several days: how many, 3 to begin |
| **Cases per record** | Points only, optional: a column holding how many cases each record stands for |

**Choose the week your data uses.** Brazil's notification system and the United States count epidemiological weeks
from Sunday, and Brazil's `data_iniSE` is that Sunday. Counted by the Monday week instead, each Sunday falls into the
week of the Monday six days before it, and every bar is labelled a day early. A week starting Saturday runs Saturday to
Friday. A week is labelled by its first day: *Week beginning 2024-01-07*.

**Each week is numbered** in the table's **week** column, as DHIS2 names its weekly periods: *2024W12* for a week
starting Monday, *2024SunW12* starting Sunday, *2024SatW12* starting Saturday. Week 1 of a year is the first week with
four or more of its days in that year, so the week beginning Monday 2024-12-30 is *2025W1*, and some years have a week
53. For weeks starting Monday this is the ISO 8601 week; for weeks starting Sunday, the MMWR week.

**By several days**, the dates are counted in periods of the number of days you choose, such as a 3-day epidemic
curve. The first period begins on the earliest date, so it is never cut short, and each is labelled by its first day:
*3 days beginning 2026-03-04*. Choose a period short enough to show the shape of the outbreak: often a third to an
eighth of the disease's usual incubation period.

**By quarter of the year**, the dates are counted in three-month quarters, each labelled as a narrative writes it:
*2014-Q1* for January to March. It is a time axis, not a cycle, so 2014-Q4 and 2015-Q4 are separate periods and a
quarter with no cases between two that have them is kept. A quarter is not a date, so a marked date cannot be placed on
a quarterly chart.

**By day of the week**, the dates are counted Monday to Sunday, all seven kept, so a weekly rhythm can be seen: a
clinic closed on Sundays, reports filed on Mondays. It is a cycle, not a time axis, and it does not say whether the
differences between days are more than chance.

**By month of the year**, the dates are counted January to December, every year's January together, all twelve kept: a
season across several years of data. Over less than a year it shows only the months the outbreak lasted, and a month
counted in more years than another holds more cases for that reason alone.

**When the source does not say which date it is**, choose *other*. The chart's axis then names the date by its column, such as *Start, by month*.
Brazil's weekly counts are notified cases by epidemiological week, and the source does not say whether the week is of
onset or of notification.

The chart's line under the title gives the total and what it was counted from: *423,795 cases from 4,692 records* when
each record carries a count, *188 records* when each record is one case.

### Counted for each value of a column

**Count each value of** names a column of the records, such as a school class. Each period is then counted for each
of its values, every period kept for every value, a blank its own value; the table is keyed by period and the column,
and Chart draws it in panels or, with **Draw** *Stacked bars*, as one bar per period divided by the values. Hagelloch's
*Who fell ill?* counts its cases by week for each school class. For points, and for a table whose rows are each one
case: MERS's curve by generation splits its cases by the `generation` column **Transmission chains** adds. Not for a
table of counts.

### Counted in every period a record spans

For a table whose rows are each one record, **Each record runs until** names a column holding where each record ends,
such as the date a person left a team. Each record is then counted in every period from its date's to its end's, so a
staff list gives the staff in post each month: someone from August to October 2025 counts in August, September and
October. **A blank … runs to** states the date a blank end is taken as, such as the day the list was made; without it
the step stops and names the records with no end. An end before its date stops the step and names the record. Day of
the week and month of the year are cycles, not periods in order, so a span is not counted over them.

### Reporting completeness

A weekly count can drop because facilities stopped reporting, not because there were fewer cases. **Reporting unit**
names the column saying which unit each record came from, such as `facility`. Each period then gets the number of
units with at least one record in it, out of the units expected, and the silent units are named.

- **The units expected** are those a connected register lists, in the column chosen under **Register column**. With
  no register, they are the units seen anywhere in the series. A unit that never reported is then not counted, so
  each figure is an upper bound, and the sentence says so.
- **A count of 0 is a report.** In a table of counts per unit and period, a row with 0 counts the unit as reporting,
  and a missing row counts it as silent.
- **In a list of cases alone, a unit with no case has no record either**, so it reads as silent. Completeness means
  what it says for a table of counts per unit, or for a feed of every visit, where a working facility has records
  every week.
- **Completeness target, %** is 80, WHO's target for IDSR, unless you set another. The periods below it are named
  beside the table and in the chart's caption, and written as a limitation in Methods.
- Units with records that the register does not list are named. Records with no unit are counted as cases, and as no
  unit's report.
- No count is withheld or changed. Not for day of the week or month of the year, where every week falls on the same
  day.

## What it will not do

**It will not treat one kind of date as another.** A curve by date of death is not a curve by date of onset, so the
kind of date is required and is written on the chart.

**It will not guess a date.** A value that is not an ISO 8601 date is left out and counted, never read as day-first
or month-first. Dates written another way, such as 18/03/2026, are read where Tabular data's **Describe columns…** says
how the column writes them.

**It will not restrict the curve to a period.** Use **Select rows by value**, a range of dates, before it.

**It will not count more than 150,000 periods.** That is the most a browser tab was measured to hold and draw. Past
it, the step stops and names the earliest and latest dates: a date typed a century early, by the hour, makes about
877,000. Check those dates, or choose a longer period. Below it, the step's line in Methods states the span, from the
first period to the last and how many.

**It will not join places to dates.** Snow's map has places and no dates, and his table has dates and no places.

## Whether the latest period is complete

A series almost always ends in a period reporting has not caught up with, and the last bar falls. Nothing in the dates
says whether that fall is real.

Connect a **Study design** step upstream, give surveillance as the source, and answer **Is the latest period complete,
given reporting delay?**:

- **Complete** marks nothing. The series is drawn as it is.
- **Incomplete, delay known** draws the last period fainter, labels it *(so far)*, puts a sentence under the figure's
  title naming that period, and records in Methods that its count is a count so far and not a total.
- **Not sure** withholds any decline claim in Methods and marks no bar, because it is not a statement about one period.

The declaration reaches this step through the workflow: a `design` port wired to it if you draw one, otherwise the
Study design step upstream of it. Two different designs upstream of one series are refused rather than picked between.
Leave the question unanswered and nothing is marked and nothing is claimed.

## By the hour

**Hour** counts dates and times, `1940-04-19T00:30`, by the hour, every hour between the first and the last kept. A
date with no time cannot be placed in an hour, so it is listed with the records without a usable date, as written,
never put at midnight. Oswego's *When did they fall ill?* counts 44 cases from 3 PM on 18 April to 10 AM on 19 April,
the date and time put together from the line list's two columns by Apply ruleset.

## History

### 2026-12-27 · Long series counted, the span stated (0.19.0)

**Changed:** a series of up to 150,000 periods is counted, where it stopped at 5,000: 14 years by the day and a year
by the hour now run. The limit was measured in a browser. Past it, the step names the earliest and latest dates.
The step's line in Methods states the span, from the first period to the last and how many.

### 2026-12-24 · Weeks starting Saturday, and week numbers (0.18.0)

**Added:** **week, starting Saturday** as a period, Saturday to Friday. A series by week now has a **week** column with
each week's number as DHIS2 writes it: *2024W12*, *2024SunW12*, *2024SatW12*.

**Fixed:** a series by quarter now writes a receipt that passes the receipt checks.

### 2026-12-22 · Reporting completeness (0.17.0)

**Added:** **Reporting unit**, an optional **register** input, and **Completeness target, %**. Each period gets the
units that reported in it out of the units expected, with the silent units named, beside the table, in the chart's
caption, the receipt and the Methods limitations. The counts are unchanged.

### 2026-12-18 · Whether the latest period is complete (0.16.0)

**Added:** the series reads S4 from the study design upstream of it. An incomplete latest period is drawn fainter and
labelled *(so far)*, the figure says so under its title, and Methods records that the count is a count so far and not a
total, so the fall at the end reads as reporting delay rather than as a fall in cases. *Not sure* withholds the decline
claim without marking a bar; *Complete* marks nothing, so a mark always means something. A split series marks the
latest period in every panel, matched by the period and not by the bar's position.

### 2026-12-16 · Quarter of the year (0.15.0)

**Added:** cases counted by quarter, keyed and labelled as a narrative writes them -- *2014-Q1* for January to March.
It is a time axis like month, not a cycle, so 2014-Q4 and 2015-Q4 are separate periods and an empty quarter between two
dated ones is kept. A quarter's key is not a date, so the Chart step does not offer a marked date on a quarterly chart.

**Fixed:** the dialog's list of periods was written by hand beside the list the run accepts, so a period added to the
run was not among the periods offered. The dialog now reads the one list.

### 2026-12-15 · Several days (0.14.0)

**Added:** **Several days** as a period, with **Days in each period**, 3 to begin, for a 3-day epidemic curve. The first
period begins on the earliest date.

**Fixed:** a run by the hour, by day of the week or by month of the year now records its period in a form the receipt
checks accept.

**Added:** where the preview shows a rate on the Wilson score interval, it says z = 1.96 and gives the interval at the
exact quantile, z = 1.959964, beside it.

### 2026-12-15 · The count's name kept and carried (0.13.0)

**Fixed:** a count named for what one record is never takes the name of **period** or the split-by column. When what a
record is is said or changed, the steps after it that read the count, such as a Rate after Select rows, read the new name.

### 2026-12-14 · Counted as what the records are (0.13.0)

**Added:** records counted once each are counted as what one record is, where Describe columns… says it: emergency
visits as **visits**, the chart's axis **Visits**. Not said, the count is **cases**. A weighted count keeps its unit.

**Added:** the count is marked a count, so a Map shading it on areas says so.

### 2026-12-08 · Counted in every period a record spans (0.12.0)

A staff list gives the staff in post each month: each row is counted in every period from its date to its end, and a
blank end runs to a date you state. Added so a team's tasks can be divided by the staff in post as
people leave. The method line no longer ends in two full stops.

A date of unstated kind is named on the chart's axis by its column, such as *Start, by month*.

Before release, a span of more than 5,000 periods was found counted before it was stopped, and by the hour a blank end given a date alone sent open records to the undated. A long span now stops at its record, and by the hour a blank end needs a time.

### 2026-12-04 · Run and view this table, first in Result (0.11.1)

**Run and view this table** is the first thing under Result, the same place on every step that makes a table.

### 2026-11-28 · The Preview draws the curve (0.11.0)

**Configure…**'s Preview draws the curve the step would make, one bar per period with empty periods kept, above the
counts it gave before. Split by a column, each bar is the sum over its values; Chart draws them stacked.

### 2026-11-26 · The Preview follows the input type you are choosing (0.10.0)

Switching this step from points to a table left the Preview counting the points still connected — a reading of
records that applying the change would discard along with the connection.

It follows the choice in front of you now. Where the type you have chosen has nothing on it yet, it says what to
connect instead of counting something else.

### 2026-11-25 · The Preview counts, instead of repeating the settings (0.9.0)

Its Preview read the settings back, so it looked like a preview while showing nothing of the records connected.

It now runs this step's own counting on those records, before any run: the total, how many periods, the span, and the
busiest one. Records whose date it cannot read are counted and named, because a count by date drops them in silence and
the curve is then drawn as though they had never been there.

### 2026-11-22 · A blank count is not zero, and what is left out is counted (0.8.0)

A row with an empty count made its period's total 0; it is now
refused, saying how many rows have none, since a count is not guessed. Dates it cannot read as ISO 8601 were said to be
excluded and counted, without the count: the sentence now gives how many, of how many, and what they held, such as
"06/01/2026". And a date range too long to draw, which one mistyped year can make, names its first and last date.
