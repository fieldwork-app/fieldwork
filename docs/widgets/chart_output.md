# Chart

_Created 2026-10-28 · Updated 2026-12-23_

**An output widget.** It draws bars: a set of labelled categories with a number each. It creates a
named tab in Results and changes nothing about the data it is given.

## What it does

It takes whatever you connect and draws a bar per category, or an estimate with its interval.

**A table**, on the **Table** port. One bar per row. The table already says which column names the categories and which
number goes on the bar, so nothing is asked of you: a rate of deaths per 1,000 people across 32
sub-districts is 32 bars, labelled by sub-district, each as tall as its own rate. Any table works —
a rate, a total within groups, a derived value, a related column, a two-by-two, a case series. A case series is
drawn as a curve over its periods.

**A summarised polygon layer**, on the **Polygon summaries** port. One bar per polygon, carrying the count of locations inside it or
the total of a numeric field, whichever the summary holds.

Connect one of them. The chart draws what it is given, so there is no mode to set first and no
question to answer before you have the shape.

**What a bar's number is** travels with the chart. A count of records is a count; a rate is a rate,
printed as the number it is rather than rounded to a whole one, and the axis is titled with the
unit the table declared — "per 1,000 people" — instead of "Recorded count".

**A table's own chart is preferred** where it has one. A rate carries a chart that knows things the
rows alone cannot say: that the numerator and the denominator come from different vintages, and how
many groups had too small a denominator to report. Those appear in the caption.

**Rows with no value are drawn at zero and counted in the caption.** A group whose rate was
suppressed is not a group whose rate is zero, and a chart that quietly dropped it would be shorter
than the table beside it.

## How to use it

1. Add **Chart** and select it. Name the Results tab under **Label**, and choose where it goes in the write-up.
2. Under **Inputs**, pick what it should draw: *Table* or *Polygon summaries*.
3. Press **Configure…**. Everything else is set there, and **Apply** writes it:
   - **Draw**: what to draw, listed by the question each form answers. Once the workflow has run, the forms that suit
     the data come first, under *Suits these data*, and the reason for the one chosen is written beneath it: *Who
     infected whom? Transmission tree* is offered first for a table with a column naming each case, one naming its
     source and a date. Forms that need other data follow, with what they need. The choice is yours; nothing is drawn
     until you pick.
   - If the table keys on more than one column, which one labels the bars.
   - The mark: bars, dots, or a **line**, which runs along the categories in their order, upright, with a dot at each
     value. And the orientation, for bars and dots. Bars read best horizontally when the labels are long or there are many of them;
     32 sub-districts is many.
   - A title, a subtitle, axis titles and a source note, if you want them in the figure. Each may take words from the
     workflow, below. With no source note, the figure says **No source.**
   - Optionally the category legend, which colours each bar. It holds at most six categories, because the validated
     palette is six hues; past that, group the tail upstream rather than ask for a seventh colour.
4. Run the workflow. Afterwards, **Configure…** shows a **Preview** at the bottom: the last run drawn with the
   settings as you change them, before **Apply**. Nothing is run again.

### Words from the workflow

A title, subtitle, axis title or source note may say **{country}**, **{units}**, **{unit}** or **{census}**. Each is
filled from the workflow where the figure is drawn: the study area's country, what its units are called (stated on the
study area, or its boundary's own name for them), and the year of a census read from **Census tables**. A copy of the
workflow over another country reads that country. A word the workflow does not state is written as such, for example
*[country not stated]*, never guessed. The dialog says what each reads here.

### The PRISMA 2020 flow diagram

Connect **Appraisal summaries** set to **The PRISMA 2020 flow**, or any table with the columns route, stage, box and
reason. In **Configure…**, set **Draw** to *How did the works pass through the review? PRISMA 2020 flow diagram*.

Each box is drawn with its count, in the stages Identification, Screening and Included. Works found by other methods,
such as works added by hand, get a column of their own, which joins the first at the reports included.

### Who infected whom: a transmission tree

Connect a table, or a point layer, with one row per case: a column naming the case, one naming its infector, and a
date. In **Configure…**, set **Draw** to *Who infected whom? Transmission tree* and name the three columns.

Each case is a dot at its date, on a row of its own. A line runs from its infector's date down to its row and across
to its own date, so the length across is the **serial interval**. A case naming no infector starts a chain; its
children are drawn beneath it, earliest first, so generations read left to right and chains top to bottom.
**Colour is the generation**: the first case in a chain is darkest, and each generation after it lighter, from deep
violet to coral. The same colours mark generations on Map's lines between records, so generation 3 is one colour in
both. **Shape is what the case is**: a circle for a case whose infector is listed, a square for no infector recorded,
and so on, named in the key.

Drawn by Vega-Lite, as other charts are, so it exports as SVG with its title and source note; hover a point for the
case, its date, its infector and its generation, and a line for its serial interval.

Nothing is dropped, and each is counted and said:

| A case that | is drawn |
| --- | --- |
| names no infector | starting a chain |
| names an infector the table does not hold | starting a chain, counted apart |
| sits in a loop (A infected by B, B by A) | starting a chain, counted as in a loop, which no chain can be |
| has no readable date | at its infector's date, outlined |
| records more than one source, one row per source | under the first source listed, each other recorded link dashed, counted |

**More than one recorded source.** A table may hold a case in several rows, one per source recorded for it, as
Relate's *keep one row per match* makes from MERS's contacts. The case is drawn once, under the first source listed;
each other recorded link is drawn as a dashed line, and the cases and links are counted. **Written where no source is
recorded** names a value, such as *none recorded*, that means no source; an empty cell always does.

The tree draws the reconstruction of who infected whom that the table holds; it does not estimate one.

### A date marked on the curve

Where the chart's axis is dates, as an epidemic curve's is, **Configure…** has **Marked dates**: a day and a label in
your own words, such as *Pump handle removed*, and **+ Add a date** for more. Each is drawn as a dashed line at the day,
in the bar that holds it for a weekly or monthly curve, with its label beside it, by the enhanced renderer; the classic
bars do not draw them. A day of the week or a month of the year is a cycle, not a date, and is not offered; neither is a quarter, whose *2014-Q1* is a period and not a day. The run's
receipt records each date and its label. John Snow's *When did people die?* marks 8 September 1854.

### A line across the chart: a threshold, the mean or the median

On bars or a curve drawn as one chart, and on an estimate with its interval, **Configure…** has **A line across the
chart**. Choose where it sits:

- **At a value I give**, such as an alert threshold of 8 cases a week;
- **At the mean of the bars** or **At the median of the bars**, worked out from the values drawn.

Give it a label in your own words. Left empty, the label names the mean or median and its value to three figures,
such as *Mean, 6* or *Mean, 973*. **Colour the bars above the line** draws those bars in a second colour and names
both colours in a legend. The option is unavailable while each bar has its own colour, and on a line. The line is
drawn dashed, with its label just past its right-hand end, clear of the bars; on horizontal bars, above the chart.

The preview shows the line before **Apply**. The run's receipt records it as part of the chart's specification.

A threshold that changes from week to week, such as the median of the same week over past years, is a column. Draw it
with **Series together** as a dashed line. Panels have their own line, set per panel.

### A line through the values: a moving average, or each month's mean

On bars or a curve over dates, **Configure…** has **A line through the values**:

- **A moving average**, over as many bars as you say: by default over each bar and those before it, or **Centred on
  each bar**. It is not drawn where its bars would run off the chart, so a 7-day average starts on the seventh day.
- **The mean of each week**, **month** or **year**: one level for every bar in it, drawn as steps. Weeks start on
  Monday. A week or month only partly on the chart is the mean of the bars shown, so a last week of one day is that
  day.

The line is dark and named at its last value, such as *7-day moving average* or *Mean of each month*. It is not
offered on bars that are not dates.

### Shaded periods

Where the chart's axis is dates, **Configure…** has **Shaded periods**: a first and last day and a label in your own
words, such as *School holiday* or *Reports still coming in*, and **+ Add a period** for more. Each is shaded behind
the bars, curve, series or panels, both days included, with its label at its start. An empty **From** or **To** runs
to the chart's edge. On panels the period is shaded behind every panel and labelled on the first. A period wholly
outside the chart's dates is not drawn, and one with neither day is not kept.

A workflow saved with the earlier single shaded period on panels opens with it as one period with no label.

### A curve divided by a column: stacked bars

Where Cases by period counts each value of a column, as Hagelloch's school classes, **Draw** *When, and of which kind? Stacked epidemic curve* gives one
bar per period, its height the total, divided by those values in one colour each, the first at the bottom, with a key.
More values than the six colours that can be told apart is refused, naming how many; draw panels instead, which is
what the chart does where Draw is left at bars. Hagelloch's *Who fell ill?* stacks its curve by school class.

### What the columns were declared to be

Where a column was described at its source, in Tabular data's or Point data's **Describe columns…**, Chart reads that
before the values, for any column that reaches it under the same name. A column declared as **categories in an order**
draws its bars, and the panels or stack of a curve divided by it, in that order, and each code with its meaning beside
it: *0 preschool*, *1 1st class*. One declared **in no order** is never offered as a pyramid's bands, however much its
values look like ages. A column a step computes, such as a count, carries nothing from the source. Only accepted
descriptions are read, never a dictionary's proposals.

### Two groups back to back: a population pyramid

In **Configure…**, **Draw** *How are two groups spread across ages? Population pyramid*, then name the column whose two values
sit left and right, such as gender. Each band of the category column, such as age, is a row, the youngest at the
bottom; one group's counts run left and the other's right, and the axis reads as a count on both sides. Rows where the
column is blank are not drawn, and the subtitle says how many. A column with other than two values is refused, naming
them. Hagelloch's *Who fell ill?* draws its cases by age and gender this way.

The two sides can also be two columns of a wide file, such as `male` and `female`: choose them together in **Back to
back, the two groups of**.

**One pyramid per** draws a pyramid for each value of a further column, such as one per census, side by side on the
same bands and the same scale. **Scale** is **Count**, or **Percent of each pyramid's people**: each bar is a share of
its own pyramid, both sides together, so a country of 7 million and one of 47 million can be compared by shape. The
hover shows each bar's count and percent.

### Several series in one panel: series together

**Draw → Series together** draws the values of one column as series in a single panel, on one scale: one line for each
syndrome, or a day's count as bars with its threshold dashed over them. For each series choose **Bars**, **A line**,
**A dashed line**, or leave it **Not drawn**; until one is chosen, every series is a line. **Mark the periods where a
series is 1** puts a triangle on another series wherever that one is 1, with your label in the legend: Detect unusual
counts' `signal` is 1 on the days it signals.

One scale says the series measure the same thing. Draw a count with its threshold together; draw a count and a
standardized statistic in panels (below), each on its own scale.

### Every row a mark: dots, ranges, a heat map, two numbers, a middle line and its range

Five forms draw a table's rows themselves rather than a bar per category, for a table with many rows on each date or
for each subject. Nothing is added up.

| **Draw** | What it shows | What you choose in Configure… |
| --- | --- | --- |
| **Every value through time** | A dot for each row along a date column | **Along the bottom**, a date column; **Colour by**, at most six values |
| **Range of each** | One row for each subject, a tick for each of its values, the highest median first | **One row for each**; **Colour by** |
| **Heat map** | A cell for each subject and date, shaded light to dark by its value | **One row for each**, **Along the top**, and **One at a time**: a column whose values are a choice under the chart |
| **Two numbers against each other** | A dot for each row, one number across and the value up | **Numbers across**, a column of numbers; or **Or pair two values of** a column, one **Across** and one **Up**, paired on the rows that agree on the columns you tick, with a dashed line where they are equal |
| **Middle line and its range** | A line through the middle values along the bottom, shaded from the low to the high, a line and a shade for each colour | **Along the bottom**, numbers such as years or dates; **Low, middle and high from**, a column of three values, such as a projection's quantiles 0.17, 0.5 and 0.83, with **The low**, **The middle** and **The high** filled in from it in order; **Colour by** |

On a table with one row per subject and day, such as Time to event's, **The low**, **The middle** and **The high**
are chosen from its columns.

**As steps**, on Middle line and its range, holds each value until the next, as a survival curve is drawn. Connect
**Time to event**, then choose **day** along the bottom, and **lower 95%**, **survival** and **upper 95%** as the low,
the middle and the high. A point with a middle and no low or high, such as day 0, stays on the line, unshaded.

**Shade by a number**, on Every value through time and Two numbers against each other, names a column of numbers, such
as cases per 100,000: each mark is shaded on the ordered ramp, light to dark, with its key above. A mark with no number
is grey, and the caption counts them. It is one or the other with **Colour by**: a mark has one colour. **Colour ramp**
chooses the ramp, for shaded marks and the heat map: the project's yellow, green and blue (the default), viridis, magma,
plasma or cividis as matplotlib names them, or ColorBrewer's yellow, orange and red. Each runs light to dark and is read
by colour-blind readers. **A dark edge round each mark** draws an outline, as matplotlib's edge colour does; it is on
where marks are shaded, since a ramp's light end fades into the page, and can be turned off.

**Pick out** names a column, such as the municipality: a list under the chart picks one, or a click on a mark does, and
the rest fade; double-click lets it go. On Every value through time the one picked is drawn as a line through the
dates, broken where it has no value.

A row with no value is not drawn and is counted in the caption; in the heat map its cell is blank. On Middle line and
its range, the rows that agree on every column but the three values' make one point; a point missing its low, middle or
high is not drawn, and is counted. Two lines at one place along the bottom are refused, naming the column they differ
in: colour by it, or select rows first. The range and the
heat map order their rows by each subject's median, the one number these forms compute, and the caption says so. Tick
**Rows and columns in the table's order** to draw a heat map as the table lists it instead, as a displacement matrix
needs. A heat
map with two rows in one cell is refused, naming them: choose a column to show one value at a time, or select rows first.
Opened, each form fills the columns that suit it, and you can change them. These forms are drawn by the Vega-Lite
renderer only.

### Variables moving together through time: one panel each

When a table carries several variables in one column — what Table input's **Wide** shape makes of a file with a
column per variable — set **One panel per** to that column. Each variable gets its own panel and its own scale,
stacked on one shared axis, so a reader runs down one date and reads every series, and a lag shows as an offset
between panels.

| Setting | What it decides |
| --- | --- |
| **One panel per** | The key column whose values become panels. *No panels* is one chart, as before |
| **Mark for** each panel | Bars or a line. *Automatic* is bars up to 60 points and a line beyond |

A value missing from a panel is a gap in its line, never a zero. Panels draw up to 250,000 points, the same as a
table holds. They are drawn by the Vega-Lite renderer; the plain renderer and the write-up figure say so
instead of drawing them on one scale.

**Or one panel per column.** When the variables are separate columns of numbers in one table, tick them under **Or one
panel per column**: each is its own panel, on its own scale, along the category column. A column holding a blank or a
word is not offered, and a cell with no number is a gap. Under each ticked column, **A dashed line at** draws a line at
a value you state, with **Its label**. Hagelloch's daily scan draws each evening's p-value with a line at 0.05,
labelled *p = 0.05*, over the cases known by then: the line is where a reader would call a cluster, and the subtitle
says that 78 evenings were looked at with no adjustment for looking every day.

**Two y axes on one plot are not offered.** The ratio between two axes is arbitrary, so it can make any two series
look correlated. **Aligned panels show timing, not effect**: that visits rose with PM2.5 in the same week is not a
measure of how much PM2.5 raises them.

### An estimate with its interval: a lag-response or forest plot

A table that declares an interval, as every **Regression** table does and **Rate with a denominator** does when asked, is drawn as a point at each estimate with a
whisker from the lower to the upper limit. Choose the **Category column** the estimates are placed at. Keep one term
upstream with **Select rows by value**; a table holding several terms gets one point per term, labelled with it.

**For a ratio, a log scale and a dashed line at 1 are on by default.** On a log scale a ratio and its inverse, 0.5
and 2, sit equally far from 1, and the line marks no association. The figure says both on its subtitle, with the
interval's level. **Log scale** and **A dashed line at 1** in the Inspector turn them off.

**A line at a value** goes across the estimates too, such as a prevalence above which a treatment is changed: **A line
across the chart**, above, where the mean and median are of the estimates and there are no bars to colour. On a log
scale a value at or below zero is not drawn.

**A category declared a number is placed as one.** Append rows can declare its labels numbers in a unit, so lags of
0, 1, 2, 4 and 8 weeks sit at their distances and the axis is titled with the unit. Otherwise the categories are
evenly spaced, in the table's order.

The Brazil dengue example's fourth workflow draws its five lag models this way: five Regression tables stacked by
**Append rows**, the temperature term kept, one point per lag.

**Each point is what the table holds, and no more.** Five points from five separate models are not adjusted for each
other, and a figure cannot add what the models left out.

### It states its own shape in the write-up

Every run machines a note into **Results** on the Notes tab stating what this chart is made of. It carries the line the chart already states rather than writing over it, and adds the number of bars, the column they are one per, and a warning where a bar sits at zero — because a withheld value and a measured zero are drawn the same way.

**The caption is yours.** A caption states the subject, the population, the place and the period
in your words, and none of that can be read off a chart. What this writes is what the chart
declares about itself — the material you write the caption from, sitting beside it in the same
section.

**And it carries no number.** A figure's number depends on where it sits in the write-up and on
the venue you are preparing — set one figure aside and the ones after it move up — so the number
is worked out when the document is rendered. Nothing here says "Figure 1".

Edit it and it forks into a note of your own, like any machined note; the machined one goes on
being rewritten by every run.

### Where it goes in the write-up

**In the write-up, under**, just below **Label** in the Inspector, chooses the part of the Notes write-up this output's figure and its note go in:
Introduction, Methods, Results or Discussion. **Results** is the default. A map of the study area belongs in the
Introduction; a figure that shows how the analysis was done can go in Methods. References is not offered, because it
holds works and not figures. The run's receipt states the section and whether you chose it, and a validation rule
checks that the note describing the figure is filed in that same section.

**Not in the write-up**, the last choice, keeps the figure in Results and out of Notes and the publication: the run writes no note for it, and its receipt says it was left out. Hagelloch's day-by-day map is left out this way.

## What it will not do

**It will not aggregate.** One bar per row, per category or per polygon — it never adds rows
together. If you want totals, total them upstream with **Total within groups**, where the
arithmetic is visible and ends up in the receipt.

**It will not choose a column for you.** Where a table keys on several columns and you name none,
it uses the first, and says which in the caption. Nothing is guessed from a column's name.

**It will not merge two rows that share a category.** They stay as two bars. Adding them would be a
total nobody asked for, and rates cannot be added at all.

**It will not colour more than six categories.**

**It will not put a count and a concentration on one scale.** Use panels.

**It is not a time series by itself.** Connect **Cases by period** and the periods come with it; a
plain table of dates is a table, and its rows are drawn in the order they are in.

**It does not filter, weight or reinterpret.** Every record it is given is counted once, and the
receipt records the renderer, its version, the specification and what each bar's number means.

## Worked examples that use it

**NYC child asthma and ozone, 2016 to 2025** draws daily visits, ozone, PM2.5 and temperature as four aligned
panels for May to July 2023, with the June smoke days shaded.

**Snow's South London water supply study, 1854** draws the 32 registration sub-districts as bars of
deaths per 1,000 people, from the rate's own chart, so the figure carries the vintage caveat with
it.

## History

### 2026-12-26 · A middle line and its range as steps (0.41.0)

**Added:** **As steps** on Middle line and its range: the line and its range hold each value until the next, so
Time to event's survival and its 95% interval draw as a Kaplan–Meier curve.

**Fixed:** Middle line and its range can be set up on a table that arrives wide, such as Time to event's: the low,
the middle and the high are chosen from its columns.

### 2026-12-24 · The 0 kept clear of the first date (0.40.3)

**Fixed:** in series drawn together over many periods, the vertical axis's 0 reached into the first period's label,
which stands upright at the corner. The axis's end labels now sit inside its ends, so the 0 is drawn just above the
corner.

### 2026-12-21 · A banded receipt, and a line, conform to the chart shape (0.40.2)

A chart writes a receipt and a shape says what a receipt may hold. Two values it writes were missing from the shape:
the unit status for a chart that differences its bands, and the `line` mark. Nothing a reader sees changes; a receipt
that failed its own shape now passes it.

### 2026-12-20 · A banded chart's receipt passes its check (0.40.1)

A chart drawing the difference between neighbouring bands wrote a receipt its own check refused. It passes now.

### 2026-12-20 · Charts read at their size on the page (0.40.0)

Charts drawn for the gallery and the write-up are now drawn at the width they are shown at, panels included, so their text is 14 px on the page. Long names under vertical bars are set level, on lines under their bar, instead of turned on end.

### 2026-12-20 · A heat map in the table's order (0.39.0)

The heat map can keep its rows and columns in the order the table lists them.

### 2026-12-18 · A period still being reported (0.38.0)

**Added:** where the step that made the chart declares a period still being reported -- today **Cases by period**, from
the study design's S4 -- that bar is drawn fainter and a sentence under the title names the period and says its count
is a count so far. Both renderers carry it. The mark means nothing on its own: a figure is handed on without the run
that made it, so the sentence states the finding and the fill opacity only says which bar it is about.

### 2026-12-16 · No marked date on a quarterly curve (0.37.0)

**Fixed:** a marked date is no longer offered on a curve counted by quarter. A quarter's key is *2014-Q1*, a period and
not a day, so no line could be placed on it; a day of the week and a month of the year were already left out for the
same reason.

### 2026-12-16 · Period labels that would meet, behind panels (0.36.0)

**Fixed:** labels of periods close together behind panels are each set a row lower, as they have been behind bars
since 0.219. Three shaded windows beginning within five weeks of each other — each country's national surge in the
West Africa Ebola story map — printed their names over each other at the top of the first panel: on a 99-week axis
the last two begin about seven pixels apart, and every label was drawn in one layer at one height.

### 2026-12-16 · Drawn by Vega 6.4.2 (0.35.0)

**Changed:** Vega 6.4.2 and vega-embed 7.5.0 draw every chart, from 6.4.0 and 7.4.0, as Dependabot reported them
(its pull request 54); Vega-Lite stays at 6.5.0. The new Vega carries the security fixes in vega-functions 6.2.1 and
6.2.2 into the bundle, sets `vertical-align: bottom` on the canvas and SVG roots, which shortens a chart's laid-out
height by about six pixels, makes an ordinal scale honour a colour scheme's count, puts an unplaced label at its
mark's centre and hides overlapping labels inside a mark, draws a zero-radius arc as a line, and tightens the bounds a
stroke claims. Every chart the unit tests, the gate and the charts example draw is drawn by the new versions.

### 2026-12-15 · A middle line and its range (0.34.0)

**Added:** **Middle line and its range**, a fifth form under Every row a mark. It draws a column of three values, such as
a projection's 17th, 50th and 83rd percentiles, as a line through the middle, shaded from the low to the high, one line
and shade for each value of **Colour by**. It is drawn as Kopp and others (2014) drew each tide gauge's projected sea
level by scenario.

### 2026-12-15 · The source note's placeholder (0.33.1)

**Fixed:** the source note's placeholder says what an empty note gives, *No source.*

### 2026-12-14 · No source, said so (0.33.0)

**Changed:** with no source note written, the chart's source line says **No source.** It named the step before
it, such as *Source: Tabular data.*

**Changed:** a count's axis is named for what is counted, where its records are described: **Visits**, not
*Recorded count* or *Cases*. A y-axis title you type is kept.

### 2026-12-14 · Labels that are the chart's, not Fieldwork's (0.32.3)

**Fixed:** a y-axis title typed for a chart in panels is on every panel, under the panel's name. A panel named by a
number says by what, *fall 0*, not *0*.

**Fixed:** the line above a chart no longer ends *grouping: value*.

**Fixed:** a category's name is shown whole on the axis, on a forest plot too. Names longer than 180 pixels were cut short.

### 2026-12-12 · A draft's chart at its column's width (0.32.2)

**Fixed:** a chart in a draft is fitted to the width of the page's column, labels included, so its text reads at 14 px.
A tall chart was drawn wider than the column and squeezed to one page's height on screen, where its ticks read at 7.9 px.
Printed, a chart is still held to one page, and a tall one is smaller there.

**Changed:** a chart of access zones over locations from Snap to network says *Input locations*, since those locations
are no longer moved (Snap to network 0.4.0).

### 2026-12-11 · Snapped locations named in the caption (0.32.1)

**Fixed:** a chart of access zones over locations that Snap to network moved says *Locations moved to the network*
in its caption.

### 2026-12-10 · The PRISMA 2020 flow diagram (0.32.0)

**Draw** offers *PRISMA 2020 flow diagram* for a table with the columns route, stage, box and reason, as
**Appraisal summaries** gives for **The PRISMA 2020 flow**.

**Fixed (PR #42 review, 2026-12-11):** The PRISMA 2020 flow diagram draws its source or method note under it, where
Configure… had offered it and it was never drawn; a flow table with no route draws a whole diagram; with four sources
searched, the arrow to the duplicates box meets it. A flow with no route wraps its note to the diagram's width, not
one word a line.

### 2026-12-09 · Pyramids side by side, and a percent scale (0.31.0)

A population pyramid can be drawn once per value of a further column, side by side on the same bands and scale, and on
a percent scale, each bar a share of its own pyramid's people. A wide file's two columns can be its two sides.

### 2026-12-08 · The number axis says what the number is (0.30.1)

A bar chart of a table titles its number axis as the table names its number, such as *rows*, where the table has no unit, rather than *Value*.

### 2026-12-07 · A line across an estimate with its interval (0.30.0)

The line at a value, or at the mean or median of the estimates, is drawn across an estimate with its interval, and
the axis reaches it. Asked for by a review that pools the prevalence of HIV drug resistance (experiment 245). In review
before release, its Settings sentence was found saying bars past the line are coloured, where there are no bars.

### 2026-12-07 · Drawn by Vega-Lite 6.5.0 (0.29.1)

Vega-Lite 6.5.0 and vega-embed 7.4.0 draw every chart, from 6.4.3 and 7.3.0; Vega stays at 6.4.0. Nothing else changed.
The first update of the library that draws Chart since it was pinned.

### 2026-12-07 · As many bars as the series has, and weeks by their dates (0.29.0)

A chart held at most 100 bars, so six months of daily counts could not be one chart. It now draws as many as it is
given: 5,000 daily bars, the most Cases by period makes, drew in 83 milliseconds (experiment 244). Under a weekly
curve, each label was cut to *Week beginning …*; the date now goes under the bar and *week beginning* into the axis
title.

In review before release, stacked bars and series together were found still to stop past about 1,000 periods, and are
drawn as single bars are. A marked date followed the bars' old order when they were ordered by size; a line at a value
below zero over bars that are not was drawn outside the plot; a shaded period whose day is not a date stopped panels
being drawn, and is now refused when a workflow is read; labels of periods down horizontal bars were set a row lower
when they did not meet. Each is repaired.

### 2026-12-07 · A line through the values (0.29.0)

A moving average, trailing or centred, or the mean of each week, month or year, drawn over bars or a curve over dates
and named at its end: from the charts gallery's gaps (experiment 244), where Vega-Lite's *Layering Rolling Averages
over Raw Values* and *Layering Averages over Raw Values* had no counterpart.

### 2026-12-07 · Shaded periods, labelled, on any dated chart (0.29.0)

Periods shaded behind bars, a curve, series together, stacked bars or panels, each with its own label, as many as
wanted: from the charts gallery's gaps (experiment 244), where Vega-Lite's *Line Chart with Highlighted Rectangles* had
no counterpart. Panels had one period, unlabelled. A line or period drawn over a chart whose labels do not sort as
its dates no longer re-sorts its bars: a marked date on weeks labelled *Week of 8 Jul* had put that week last.
Labels of periods close together are set on separate rows. The legend of series together and of stacked bars names
each value in full; *gastrointestinal* had been cut to *gastrointesti…*.

### 2026-12-07 · A line across the chart (0.29.0)

A dashed line at a value given, or at the mean or median of the bars, labelled, with the bars above it coloured where
asked: an alert threshold on an epidemic curve. From the charts gallery's gaps (experiment 244), where Vega-Lite's
*Bar Chart with a Threshold* and *Bar Chart with a Mean Line* had no counterpart. WHO AFRO's IDSR training draws alert
and epidemic thresholds this way.

### 2026-12-06 · Each figure named with its form (0.28.4)

A gallery says over each chart its name and the form it is drawn as, as **Draw** names it: *Simple Bar Chart · Bars*. A
heat map, a scatter, a strip or every value through time drawn from a case series is named for what is drawn; it had been
named an epidemic curve. A curve or bars drawn as a line or as dots say so.

### 2026-12-06 · Two blank rows in one cell (0.28.3)

A heat map says when two blank rows fall in one cell, whether a value is empty or only spaces. Both are drawn as one
row, *column* blank, and one had been drawn over the other.

### 2026-12-06 · A bar below zero, a gap in a line (0.28.2)

A bar below zero is drawn inside the plot, from zero, as a change from one period to the next needs. It had been drawn
below the plot, or over the category labels when horizontal.

**Series together** breaks a line where a value is missing, as its caption says. The line had been joined straight
across it. **Stacked bars** name the count in the tooltip as the axis does; it always read *cases*.

The four forms that draw every row are drawn in **Notes**, every draft and the gallery as the chart. They had appeared
there as the table behind the chart. Their note counts the marks drawn and the rows with no value.

The note for **series together** and for **panels** counts the lines and bars drawn. It had counted every point as a bar.

In a **heat map** and **the range of each**, a row with no value is named *column* blank, as a blank panel is. It had no name.

### 2026-12-04 · The write-up section in Configure… (0.28.1)

The write-up section is chosen in **Configure…** and kept on Apply, as on Map, rather than under Name.

### 2026-12-01 · Every row a mark (0.27.0)

Four forms that draw every row: every value through time, the range of each, a heat map, and two numbers against each
other, each with a subject picked out from a list or by a click.

### 2026-11-30 · A wide file drawn a panel per column (0.26.0)

A wide file with no panels chosen is drawn one panel per column, each on its own scale and a bar per subject in each, where it drew a bar per melted row (each county once per column, on one scale) captioned "keyed also by measure"; panels by its columns are captioned "one panel for each of its columns".

### 2026-11-30 · The file's own columns (0.25.4)

On a wide file, the transmission tree's case, source and date pickers no longer offer the melted table's measure key.
"One panel per" and "One series per" offer the file's columns as one choice, *each of its columns*, and "Or one panel
per column" is not offered there.

### 2026-11-26 · Its code out of app.ts (0.25.3)

The Inspector moved into `src/chart-ui.ts`, beside Configure…. Nothing it shows or does changed.

### 2026-11-23 · No trailing zeros on a panel's axis (0.25.2)

A panel whose values were all 0 labelled its axis 0.000000. It now reads 0.

### 2026-11-22 · Squares in a series chart's legend (0.25.1)

A series chart's legend showed a line series as a short stroke, hard to tell apart at six syndromes. Each series is now
a filled square in its colour, as in the bar charts' legend.

### 2026-11-21 · Series together (0.25.0)

The values of a column as series in one panel, each as bars, a line or a dashed line, and the periods where one series
is 1 marked with triangles: what syndromic surveillance needs to show a day's count against its threshold, and its
signals. Its settings moved, with the rest of Configure…, out of the application's main file into the widget's own.

### 2026-11-20 · Words from the workflow (0.24.0)

The title, subtitle, axis titles and source note take {country}, {units}, {unit} and {census} from the workflow, so a
copy over another country reads its own. A copy of a workflow leaves the subtitle empty: it was the original's finding.

### 2026-11-19 · The source line ends at its source (0.23.1)

A chart's default source line read "Source: … · See N3 & evidence for method.", and the pointer, an instruction for
someone in the application, was printed in every figure and draft. The default is now "Source: …" and nothing more. A
source line written in Configure is printed as written.
