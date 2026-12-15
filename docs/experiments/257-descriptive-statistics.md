# 257 · Descriptive statistics of a table's columns

_Created 2026-12-14 · Updated 2026-12-15_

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
| A code is not a quantity: a district numbered 1 to 9 has no mean | **hard stop**, held in the computation rather than an axiom or a port type: no setting gives a column declared nominal or ordinal a mean. An undeclared code column is the next row's limitation |
| A column whose scale nobody declared is read from its values, which can be wrong | **limitation**: said in the step's sentence and receipt, column by column, as read from its values; the description is still made |
| A value not recorded is not a value: it is not in n, the mean or a percent | **hard stop**, held in the computation: it is counted in its own row, *not recorded*, and in no statistic |
| A percent of a group is not a percent of a value | **limitation**: the percent is of each group's recorded values, or of each value across the groups, as chosen, and the sentence says which; a reader can still read one as the other |
| A record with no value in the by or within column is not dropped | **hard stop**, held in the computation: it forms its own group, *not recorded*, and is in *All* |
| A value the file has, *All* or *not recorded*, is not the step's own group | **hard stop**, held in the computation: the step's group takes a number after its name, and the sentence says so (added 2026-12-15, PR #59's review) |
| Describing is not testing: a difference between groups here is not a finding | **out-of-scope decision**: no test is computed; the manual says which steps test |

*Corrected 2026-12-15* (PR #59's re-review): this table first named the receipt notes **run-time checks** and the
percent basis a **validation rule**. A note in a receipt stops nothing, so it is a limitation; and nothing here is a
SHACL shape or a `validate:*` rule. The three held in the computation are named hard stops for what they do (the wrong
answer cannot be produced), though they live in code, not in the ontology.

**D4, conditions in their place.** The wrong kind of input is a hard stop (port type `table`). The by and within columns
must be columns of the arriving table, different from each other, and at least one column must be chosen: **run-time
checks**, which stop the run with a sentence, and block Apply in Configure… where the preview meets them. *Corrected
2026-12-15:* first written as validation rules.

**D5, qualifiers on the input.** The columns described, the by and within columns and what a percent is of are declared
settings, said in the step's sentence and receipt.

**D6, the workflow end to end.** A line list: Tabular data (present) → Descriptive statistics, by sex (missing) →
Table (present). Within district (missing) is the three-column comparison. A test of the difference: Two by two, for two
values a side (present); for more values, or numbers by group, missing (see below).

**D7, the name.** *Descriptive statistics* says what is done, and claims no test. The port, `records`, says what it
carries. The name is pending the practitioner's review.

**D8, the evidence tests the distinctions.** Each row of D3 has a unit test: a nominal code described as categories, a
value not recorded counted apart, a record with no by value kept, a real *All* kept apart. Every case is synthetic; no
real line list has been described, which is the gap a worked example closes (D10).

**D9, effort.** No example has a question this answers yet, so no node count before and after is measured. What it
answers that could not be asked before: a column described within the groups of another, as a table a step reads.

**D10, a worked example.** None instantiates it (`npm run usage:widgets`: 0). Recorded, not a gap left silent: a
worked example that describes a line list is owed, with the lab check against R.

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

## What this does not establish

- That the numbers agree with R's `summary`, `sd`, `quantile` and `table` on a real table: the lab check is owed.
- That a practitioner reads *All*, *not recorded* and the percent basis as meant: not observed.
- That it composes with a real workflow: no worked example uses it.
- WebKit: its browser tests were run on Chromium only.

## A worked example, 2026-12-15

D10 said a worked example describing a line list was owed. Hagelloch's built-in *Who fell ill?* now has two steps:
age and complications, by gender and by school class, over the 188 children.

| What | Result |
| --- | --- |
| The numbers, against numpy, in Fieldwork's own tests | `tests/hagelloch-described.test.mjs`: 2 tests pass, on n, mean, standard deviation, median, quartiles, minimum and maximum per group |
| The rows, against numpy and R 4.4.1, in the Validation Lab | check 72, [pull request 8](https://github.com/fieldwork-app/validation-lab/pull/8), open: agrees, 44 rows a step; an upper quartile 10⁻⁶ high and a dropped row both diverge |
| The Results tabs, in Chromium | `tests/hagelloch-people-example.browser.mjs` passes, six tabs |

**Found:** gender is blank for 11 children, so the step's *not recorded* group is exercised on real data for the first
time. Complications is "yes" for all 188, as the source holds it, so the column shows as one category at 100%.

**Not established:** a described column with values not recorded, which Hagelloch's age and complications do not
have; Snow's line list, which comes next.

## Snow's deaths at each address, 2026-12-15

The practitioner, asked whether Snow's deaths per house should be described overall or by the nearest pump: *"can be
both?"*, then *"Nearest pump by walking distance"*. Snow's built-in *Where were the deaths?* now has two more steps:
the deaths at each of the 250 addresses overall, and, after **Measure distance** with the Soho street network
connected, the deaths at an address and the walk to the pump, by each address's nearest pump on foot.

| Nearest pump on foot | Addresses | Deaths | Mean deaths at an address | Median walk |
| --- | --- | --- | --- | --- |
| Broadwick Street | 175 | 370 | 2.11 | 185 m |
| Kingly Street | 44 | 81 | 1.84 | 148 m |
| Bridle Lane | 29 | 36 | 1.24 | 283 m |
| Warwick Street | 2 | 2 | 1.00 | 237 m |

| What | Result |
| --- | --- |
| The numbers, against numpy and networkx, in Fieldwork's own tests | `tests/snow-deaths-described.test.mjs`: 2 tests pass, overall and by pump |
| Each address's pump and walk, against pyproj and networkx, and the rows against numpy and R 4.4.1, in the Validation Lab | check 73, [pull request 8](https://github.com/fieldwork-app/validation-lab/pull/8), open: agrees; every address the same pump, every leg within 2 × 10⁻⁹ m; 9 and 90 rows; an address given another pump, a walk 1 mm longer and a median 10⁻⁶ high each diverge |

**Found:** on foot, four pumps are nearest an address; in a straight line, six. Rupert Street and Ramillies Place,
nearest 21 addresses in a straight line, are nearest none by the streets, and Broadwick Street's deaths rise from 340
to 370. Six addresses have a second pump within 5 m of the same walk; Fieldwork and the lab give each the same pump.

**Not established:** that the streets are Soho's in 1854 (the network is a present-day OpenStreetMap graph); which
pump anyone drank from; a house's risk, since every address in the file has at least one death, so the tables
describe stricken houses.

## For the practitioner to review

- The name, **Descriptive statistics**, through the name review.
- The group named **All**, and the value **not recorded**, as words in the table.
- Which test to build first, once the descriptions are in use.
