# Rate with a denominator

_Created 2026-11-08 · Updated 2026-12-28_

**Counts divided by a population at risk, with what the population counts said.** Cases per 100,000 people,
deaths per 1,000 houses.

## What it does

It divides a numerator, what was counted, by a denominator, the units at risk, for each group, and multiplies by
1, 100, 1,000, 10,000 or 100,000. The denominator's unit, the period the numerator covers and the vintage of the
denominator travel with the result, because a rate whose denominator is unstated cannot be compared with any other.

## What you connect

**Records arrive as** decides the input:

- **points, one per subject**: each point carries the numerator and the denominator as attributes.
- **a table**, in one of two forms, chosen under **The table holds**:
  - **one row per measure, named in a key column**: Snow's South London table, where `measure` says population or
    deaths, or Brazil's, where `variable` says `casos` or `pop`.
  - **both numbers on each row, as columns**: Sierra Leone's cases by district, with the 2021 census brought beside
    each count by **Relate a column from another table**.

Changing **Records arrive as** disconnects the input, because points and a table are not the same shape. So choose
it first, apply, then connect.

It gives back a table of groups and rates, which **Join a table to the study area** can map and **Chart** can draw.

To standardize, also connect a **reference** table to the **reference** input: one row per stratum, such as an age
band, with its people and, for the indirect method, its events. See **Standardizing by age** below.

The table's first column is named after the column you grouped by: grouped by `month`, it is `month`. Banded by
`age`, it is `age band`. With no grouping, it is `all`.

## How to use it

The step's panel holds its **Label**, its input, one sentence saying what it divides by what, and **Configure…**,
where every setting is. The dialog's preview shows each group's numerator, denominator and rate before you apply,
once the table can be read.

| Setting | What it decides |
| --- | --- |
| **Numerator** | What is counted: a measure's name, or a column |
| **Denominator** | The units at risk: a measure's name, or a column |
| **The denominator counts** | people, houses, households, person-time, or other |
| **Kind** | **proportion**, where the numerator is part of the denominator and cannot exceed it; or **ratio**, events per unit, which can |
| **Per** | 1 to 100,000 |
| **Group by** | The column each rate is for, such as a district; none gives one rate for everything |
| **Band width** | For a numeric grouping, the width of each band |
| **Smallest denominator that gets a rate** | Groups below it report their counts and no rate |
| **Period the numerator covers**, **Vintage of the denominator** | Recorded and compared |
| **Unresolved** | For a proportion only, and optional. The column or measure counting the cases whose outcome is not yet known, such as those still in hospital. See **Cases still unresolved** below |
| **Give each proportion its 95% interval** | For a proportion only. Exact (Clopper-Pearson) where a group's denominator is below 300, the Wilson score from 300. The table then has three rows per group: the proportion and its lower and upper limits, which **Chart** draws as a point with whiskers |

## Cases still unresolved

During an outbreak, deaths divided by every notified case counts those still ill as survivors. The case fatality
ratio then looks lower while the outbreak grows.

Name the **Unresolved** count, and each group gets a second figure: the numerator over the cases whose outcome is
known, which is the denominator less the unresolved. With the interval asked for, that figure has one too, by the same
rule.

- The table keeps the figure over every case, so the steps after it read what they read before.
- Beside the table, one sentence gives the unresolved count, the figure over every case and the figure among the
  outcomes known. The chart's caption, the receipt and the Methods note say the same.
- While outcomes are pending, neither figure is the final one, and the sentence says so.
- A group with a blank unresolved count has no second figure. A blank is not read as zero. A group whose unresolved
  and numerator together exceed its denominator has none either, and the reason is given. Its rate is still reported.

## Standardizing by age

Two areas whose people differ in age have crude rates that differ for that reason alone. Standardizing compares them
as though they had the same age structure: the reference's.

1. Connect the reference table to the **reference** input. It can be any population you choose, such as a national
   census by age band or a standard population. Fieldwork does not supply one.
2. In **Configure…**, set **Standardize** to directly or indirectly.
3. Choose the **Stratum column** of your records, such as `age band`. Its values must match the reference's.
4. Choose the reference's columns: the stratum, its people and, for the indirect method, its events.

| Method | What it gives | Its interval |
|---|---|---|
| **Directly** | Each stratum's rate weighted by the reference's share of people in it | Fay and Feuer's gamma interval |
| **Indirectly** | The events observed over those the reference's stratum rates expect among your people | The exact Poisson interval on the events observed |

- The table then carries the standardized figure, and its column says so, for example `per 100,000 people,
  standardized by age band`. The crude rate is still in the sentence beside the table, the receipt and the Methods
  note.
- **Give each standardized figure its 95% interval** is offered for a ratio as well as a proportion.
- An area missing one of the reference's strata has no direct figure: a missing stratum is not a rate of zero. A
  stratum the reference does not have, or a record with no stratum, also gives no figure. Each time the crude rate is
  kept, and the sentence above the table names the group and the reason. A group whose crude rate is held back, below
  **Smallest denominator that gets a rate**, has no standardized figure either.
- Repeated rows of one stratum in the reference are added together.

## Under a survey's design

Where the table's **Describe columns…** says which column is the sampling weight, the stratum or the cluster, Rate
estimates each group under that design. Nothing is set in Rate itself.

- Each group's figure is its weighted events over its weighted units.
- Its standard error is by Taylor linearization, with clusters taken as drawn with replacement and no finite population
  correction.
- With **Give each proportion its 95% interval**, the interval is t on the degrees of freedom of the clusters and
  strata holding the group. Where every record counts 0 or 1 out of 1, such as one row per person, it is Korn and
  Graubard's, as **Descriptive statistics** gives a percent's.
- Each group is estimated within the whole design.
- A stratum with one cluster is centred on the overall mean, and named.

What you see:

- The table carries the survey figures, named as such: `survey per 100 people`, and with the interval `survey lower
  95%` and `survey upper 95%`.
- The unweighted rate stays in the preview, the sentence beside the table, the receipt and the Methods note.
- The preview shows each group's survey figure, its interval and its design effect beside the unweighted rate.
- The design effect compares with a simple random sample of the table's rows. A row per person and a row per cluster
  give the same rate and standard error, and different design effects.
- A record with no usable weight, stratum or cluster is in the unweighted rate and in no survey figure, and the
  sentence counts it.
- Standardized figures are not estimated under a design, and the sentence says so.
- Records that arrive as points are read without a design.

## What it will not do

- **It will not compute a rate from a value it cannot read.** A row without a number for the numerator or the
  denominator stops the run and names the row.
- **It will not let a proportion exceed one.** That is a ratio, or a numerator that is not part of its denominator.
- **It will not give an interval for a ratio.** The interval is for a share of the units; events per unit are not one.
- **It will not give a rate for a small denominator.** Below the stated minimum, a rate is unstable rather than
  precise, so the counts are reported and the rate is not.
- **It will not decide whether the numerator's period and the denominator's vintage match.** It records both; a
  2019–2023 count over a 2021 census is a choice you state.

## Where it is used

South London (deaths per 1,000 people, by sub-district), Brazil (notified cases per 100,000 residents, by
municipality), and Sierra Leone (cases per 100,000 people by district, over the 2021 census).

## History

### 2026-12-28 · A design with no stratum (0.13.1)

**Fixed:** A survey design that declares a cluster but no stratum, with one cluster in all, was said as *undefined has one cluster*. It is now said as *The design has one cluster, centred on the overall mean.*

### 2026-12-27 · Rates under a survey's design (0.13.0)

**Added:** where the table declares a sampling weight, a stratum or a cluster in **Describe columns…**, each group's
rate is estimated under that design: its weighted events over its weighted units, with its standard error, its 95%
interval and its design effect. The table carries the survey figures and the unweighted rate stays beside them.
Standardized figures are not estimated under a design.

### 2026-12-26 · Rates per km², from a polygon layer (0.12.0)

**Added:** Records can arrive as polygons, one row per area with its columns. The denominator can count km², such as
a district's `land_km2` from a Polygon layer, for cases per 1,000 km² of land. A rate per km² is a ratio; a
proportion per km² is refused.

### 2026-12-23 · A very small rate written as a decimal (0.11.1)

**Fixed:** a rate below one in a million, such as 1 death among 20 million per person, was written in the receipt as
5e-8, which the receipt's number type does not accept. Every number in the receipt is now written out in full,
0.00000005. The figures in the table, the chart and the notes are unchanged.

### 2026-12-22 · Standardizing by age (0.11.0)

**Added:** direct and indirect standardization against a reference table connected on the new **reference** input,
each with its 95% interval. Standardized, the table carries the standardized figure; the crude rate is kept beside it.

### 2026-12-22 · Cases still unresolved (0.10.0)

**Added:** an optional **Unresolved** count for a proportion. Each group, and every group together, gets its figure
among the cases whose outcome is known, beside the figure over every case. The unresolved count is said with both.
The table is unchanged.

### 2026-12-15 · Both quantiles named (0.9.0)

**Added:** a Wilson score interval says it is computed at z = 1.96 and gives the interval at the exact quantile,
z = 1.959964, beside it, from a denominator of 300. The receipt records both. The interval shown is unchanged.

### 2026-12-09 · A wide file said as wide (0.8.1)

**Fixed:** the Inspector said a wide file was a table with one row per measure. It now says both numbers are on each row.

### 2026-12-08 · The column is named after the grouping (0.8.0)

The table's first column was `group` whatever you grouped by. It is now named after the column you grouped by, `age band`
for bands, and `all` with no grouping. A saved workflow whose next step read `group` reads the new name when opened.

A column named inside a list of settings is renamed too; a label, a note or a value reading group is left as written.

### 2026-12-08 · Per 1 person (0.7.1)

A rate per 1 of a unit says the unit in the singular: tasks per 1 person, not per 1 people.

### 2026-12-07 · A 95% interval for a proportion (0.7.0)

A proportion can carry its 95% interval, asked for in **Configure…**: exact below a denominator of 300, the Wilson
score from 300. Asked for by a review that pools the prevalence of HIV drug resistance (experiment 245). In review
before release, a group without a reportable rate was found drawn at zero on the chart; it is now left off and counted
in the caption.

### 2026-12-04 · Run and view this table, first in Result (0.6.3)

**Run and view this table** is the first thing under Result, the same place on every step that makes a table.

### 2026-11-30 · A wide file read as declared (0.6.1)

On a wide file, Configure… reads the table as it was declared: the numerator and denominator are the file's columns and the groups its key columns, and it no longer asks whether the table holds one row per measure or which key column names them.

### 2026-11-24 · The two vintages are compared on the year (0.6.0)

A census of **2022-08** and cases of **2022** are the same year. They used to be reported as two different vintages,
because the two fields were compared as text.

Where the two really are apart, the figure now says **how far**: "vintages 3 years apart" rather than "different
vintages".

If you write something no year can be read from — "the 1854 outbreak" — the two fields are compared as words, exactly
as before, and no distance is claimed.

You still type both periods.

### 2026-11-22 · A denominator of zero gives no rate (0.5.0)

A group counted against a population of 0 was refused as a
proportion above one, which is not what is wrong with it. It now has no rate, and says how many were counted against
the zero, so the two columns can be checked.
