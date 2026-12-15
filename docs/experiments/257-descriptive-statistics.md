# 257 · Descriptive statistics of a table's columns

_Created 2026-12-14 · Updated 2026-12-14_

**Status:** tried 2026-12-14: admitted (the review below) and built the same day on the 0.231 branch. The tests between groups
are not built: each waits for its kernel function and a Validation Lab check.

## The question

The practitioner, 2026-12-14: *"We do not seem to have a widget for basic descriptive statistics that we can use for
tables with numeric and categorical variables."* Then *"Can it do two variable and three variable comparisons?"*, and
*"Let's include the descriptive statistics in 0.231"*.

## What exists (inventory, by input and output)

| What | Reads | Gives |
| --- | --- | --- |
| Total within groups 0.13.0 | one value column, by groups | its sum, minimum, maximum, count, mean or median, or a count's share |
| The column profile (`src/column-profile.ts`) | every column | absent values, quartiles, median, range, distinct values: in the table viewer's headings and the data quality tab only, never a step's output |
| Two by two | two columns of two values each, and a third as strata | risks, ratios and their intervals, chi-squares, exact tests, Mantel-Haenszel across strata |
| Regression | an outcome and terms | a fitted model |
| Query tables | anything written in SQL | the query's table |

Nothing gives each column's summary as a table a step after it can read, and nothing describes a numeric column within
the groups of another, or a categorical column against a categorical column with more than two values.

## Admission review, 2026-12-14

Written before any code. One widget is proposed.

| | |
| --- | --- |
| Type, title | `descriptive_statistics`, **Descriptive statistics** (name pending the practitioner's review) |
| Group | Summaries |
| Inputs | `records:table` |
| Output | `table`: one row for each numeric column, and for each value of a categorical column, with its statistics as columns; within each group of a **by** column and each stratum of a **within** column, where those are chosen |

**D1, what it is.** A summary of many columns at once, each by the statistics its kind has. Total within groups
summarises one column by groups; the profile describes columns but hands nothing on. A table of every column's summary
is asked for by name (the practitioner's words, above; *descriptive statistics* is the name every course uses), so it is
**on the palette**. Underneath it uses what exists: the absence rule and the reading of a number from text are the
profile's, and the declared scale and codes are the columns' metadata (experiment 211).

**D2, does it exist under another name?**

| Near match | Why it differs in meaning |
| --- | --- |
| Total within groups, mean or median | one column a step; no spread, no missing count; a category is only counted |
| The column profile | the same facts for one column, shown and not handed on; its frequencies stop at five values |
| Two by two | two values a side, and its purpose is a measure of association with its interval, not a description |

**D3, the distinctions.**

| Distinction | How it is held |
| --- | --- |
| A code is not a quantity: a district numbered 1 to 9 has no mean | **validation rule**: a column the practitioner declared nominal or ordinal is described as categories whatever its values look like |
| A column whose scale nobody declared is read from its values, which can be wrong | **run-time check**: said in the receipt, column by column, as read from its values |
| A value not recorded is not a value: it is not in n, the mean or a percent | **run-time check**: counted in its own row or column, *not recorded*, and the percent says it is of recorded values |
| A percent of a group is not a percent of a value | **validation rule**: the percent is of each group's recorded values, or of each value across the groups, as chosen, and said |
| A record with no value in the by or within column is not dropped | **run-time check**: it forms its own group, *not recorded*, and is in *All* |
| Describing is not testing: a difference between groups here is not a finding | **out-of-scope decision**: no test is computed; the manual says which steps test |

**D4, conditions in their place.** The wrong kind of input is a hard stop (port type `table`). The by and within columns
must be columns of the arriving table, different from each other: validation rules at the run request.

**D5, qualifiers on the input.** The columns described, the by and within columns and what a percent is of are declared
settings, said in the step's sentence and receipt.

**D6, the workflow end to end.** A line list: Tabular data (present) → Descriptive statistics, by sex (missing) →
Table (present). Within district (missing) is the three-column comparison. A test of the difference: Two by two, for two
values a side (present); for more values, or numbers by group, missing (see below).

**D11, the residual function.** Each column's descriptive statistics, by its kind, in groups and strata, as a table a
step after it can read. No existing step does it.

## What it computes

| Kind | Statistics |
| --- | --- |
| Numbers | n, not recorded, mean, standard deviation (n − 1), median, lower and upper quartiles (R's `quantile` type 7), minimum, maximum |
| Categories | n and percent of each value; not recorded as a value of its own, with no percent |

An ordinal column's values are in its declared order; a nominal one's in its declared codes' order, then by how many.
Every value is listed in every group, with n 0 where a group has none, so the groups line up.

**Not built, and why.** The tests: a chi-square for more than two values a side, the t-test and analysis of variance,
the Wilcoxon and Kruskal-Wallis tests, and Pearson's and Spearman's correlation. None is in the kernel, and each is
shown only once a lab check against R at the same settings agrees. A correlation between two numeric columns is not a
description by group, and is not here either.

## Validation it commits to

Unit tests on a made-up line list: numbers against values worked by hand, quartiles against R's type 7 printed in the
test, a code column declared nominal described as categories, values not recorded counted apart, by and within, and
percent of a group and of a value. A browser test through Configure… on the made-up line list. A lab check against R's
`summary`, `sd`, `quantile` and `table` is owed.

## For the practitioner to review

- The name, **Descriptive statistics**, through the name review.
- The group named **All**, and the value **not recorded**, as words in the table.
- Which test to build first, once the descriptions are in use.
