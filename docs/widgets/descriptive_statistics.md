# Descriptive statistics

_Created 2026-12-14 · Updated 2026-12-24_

## What it does

It describes each column of a table by what the column holds:

| A column of | Is described by |
| --- | --- |
| Numbers, such as age | n, not recorded, mean, standard deviation, median, mode, values tied as mode, lower and upper quartiles, minimum, maximum |
| Categories, such as sex or outcome | each value's n and percent, and how many are not recorded |

A percent is of the recorded values: a value not recorded is in no n, mean or percent, and is counted on its own.

**By** compares two columns: each column is described within each group of the by column, beside **All**. Age by sex
gives age for F, for M and for everyone. Outcome by sex gives each outcome's n and percent for each sex.

**Within** adds a third: the same comparison for each stratum of the within column, beside All. Outcome by sex within
district repeats outcome by sex for each district.

It is a step that **takes a table** (`records`) and **gives a table**. It sits under **Summaries**.

## How to use it

1. Connect a table to **Descriptive statistics**.
2. Press **Configure…**.
   - Tick the columns to describe. All are ticked to begin with.
   - Choose **By** to compare groups, and **Within** to repeat that in strata.
   - With By chosen, choose what a category's percent is of: each group's recorded values, or each value's recorded
     values across the groups.
   - Type **Percentiles too, for numbers** to add percentiles beyond the median and quartiles, such as `90, 95`.
3. The preview beside the settings shows the table the last run's records make. Press **Apply**.
4. Connect the result to **Table** to show it, or to the write-up.

## Numbers or categories

A column is numbers or categories by the scale given in **Describe columns…** on the step that read the file.
Nominal or ordinal is categories, even if the values are numbers: a district written as 1 to 9 has no mean. Interval
or ratio is numbers.

A column with no scale given is read from its values: numbers if every recorded value is a number, otherwise
categories. The step names each column read that way. Give its scale in Describe columns… to be sure.

An ordinal column's values are listed in their declared order, and a nominal column's in the order of its codes, then
by how many. Every value is listed in every group, with n 0 where a group has none.

## How the numbers are worked out

- The standard deviation divides by n − 1.
- The quartiles, the median and any percentiles asked are R's `quantile` with its default, type 7.
- The mode is the smallest of the values that occur most often, and **values tied as mode** says how many did, so a
  column with two modes does not read as a column with one. Where no value repeats, there is no mode and both cells
  are empty.
- A record with nothing in the by or within column is not dropped: it forms a group of its own, **not recorded**.

## The delay from onset to report

To see how long reports take to arrive, compute each case's delay first: in **Apply ruleset**, a rule that takes the
onset date from the report date gives days. Describe that column with percentiles `90, 95`. The median is the usual
delay. The 95th percentile is about how many days it takes for nearly all of a period's reports to arrive, so roughly
that many of the latest days of an epidemic curve are still filling. A negative minimum is a report dated before its
onset: look at those records.

## Under a survey's design

Where **Describe columns…** on the table says which column is the sampling weight, the stratum or the cluster, every
column is also estimated under that design, beside its plain figures:

| For | The survey figures |
| --- | --- |
| A column of numbers | survey mean, its standard error, its 95% limits, its degrees of freedom, the design effect |
| Each value of a category | survey percent, its standard error, its 95% limits, its degrees of freedom, the design effect |

- The mean and percent are weighted. Their standard errors are worked by Taylor linearization, with the clusters taken
  as drawn with replacement and no finite population correction.
- A percent's limits are Korn and Graubard's, which stay between 0 and 100 when the percent is near either end.
- **Each group is estimated within the whole survey**, not as a survey of its own. Its degrees of freedom are its
  clusters less its strata, so a small group can have few.
- A stratum with one cluster is compared with the overall mean, and named in the step's sentence.
- The design's own columns are not described, unless you tick them in Configure….
- A record with no usable weight, stratum or cluster is left out of the survey figures only, and the sentence says how
  many. The plain figures keep it.
- The design effect compares the design's variance with that of a simple random sample of the same records.
- A survey percent is always of each group's recorded values, even where the plain percent is of each value across
  the groups.

## What it will not do

- It does not test a difference between groups. For two values a side, use **Two by two**, which gives chi-squares,
  exact tests and Mantel-Haenszel across strata. A test for more than two values, or for numbers by group, is not built
  yet.
- It does not give a correlation between two columns of numbers.
- It does not estimate a total under the design, or at a level other than 95%.

## History

### 2026-12-28 · A design with no stratum (0.4.1)

**Fixed:** A survey design that declares a cluster but no stratum, with one cluster in all, was said as *undefined has one cluster*. It is now said as *The design has one cluster, centred on the overall mean.*

### 2026-12-24 · Under a survey's design (0.4.0)

**Added:** where the table declares a sampling weight, stratum or cluster, each column is also estimated under the
design: the survey mean or percent, its standard error, 95% limits, degrees of freedom and design effect.

### 2026-12-22 · Percentiles beyond the quartiles (0.3.0)

**Added:** **Percentiles too, for numbers**: such as the 90th and 95th of an onset-to-report delay, by the same rule as
the quartiles. Nothing else in the table changes.

### 2026-12-16 · The mode, and the tie behind it (0.2.0)

**Added:** the mode of a column of numbers, and **values tied as mode** beside it. A row holds one cell for each
statistic, so a tie cannot be a list: the mode is the smallest of the values that occur most often, and the count says
how many did. Where no value repeats there is no mode, and both cells are empty rather than naming the smallest value
of a column that has no most frequent one.

### 2026-12-15 · Three repairs from the review (0.1.0)

**Fixed:** the number column is named **number**, not **value** beside a key column **value**. A group whose value is
**All** or **not recorded** keeps its own records: the step's own groups take a number after the name instead, and the
step says so. No column ticked blocks Apply, where it was read as every column.
The preview's **Next rows** and **Previous rows** turn its pages.

### 2026-12-14 · Added (0.1.0)

Describes each column of a table by its kind, by and within the groups of other columns.
