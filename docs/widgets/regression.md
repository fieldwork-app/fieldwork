# Regression

_Created 2026-11-04 · Updated 2026-12-27_

**A model.** Logistic regression for a case-control or cross-sectional study, reporting odds ratios; Poisson
regression for counts over time or area, reporting rate ratios; negative binomial for counts that vary more than
Poisson allows; linear regression for a measured outcome, reporting differences. Each estimate is adjusted for the
variables you add.

## What it does

The two-by-two gives crude measures. A published study usually reports adjusted ones: the Salmonella outbreak's Galia
melon odds ratio adjusted for age group and sex, NYC's ozone rate ratio adjusted for the other pollutants, temperature,
holidays and time. This fits those models in Fieldwork's own kernel, by iteratively reweighted least squares, and
builds the model's columns as R does, so the same model here and in R has the same columns and the same estimates.

## What you connect

**records** — a table. The outcome and every variable are its columns: its key columns and its value column alike.
**design** — optional, the study design. A declared design decides what the result may be called, and which model it allows.

It gives back a table: one row per reported term, with the ratio, the interval limits and p (with several exposure
columns, one row per model and term; see below). The table says which
statistic is the ratio and which are its limits, so **Chart** draws each ratio with its interval without guessing
from the names.

## How to use it

The step's panel holds its **Label**, its input, one sentence saying what model it will fit, and **Configure…**, where
these are set and applied with **Apply**. After a run, the panel says the main estimate and how many rows were used and
left out.

| Setting | What it decides |
| --- | --- |
| **Model** | Logistic (odds ratios), Poisson (rate ratios), **negative binomial** (rate ratios, for counts that vary more than Poisson allows, with alpha and k) or linear (differences) |
| **Outcome** | The column modelled. For logistic, tick which of its values are **cases** and which **controls**; rows with other values are left out |
| **Exposure** | The column whose ratio you want, as **numeric** (a ratio per unit, or **per how many units**: 10 gives a ratio per 10 µg/m³), **categorical** (a ratio per value against a **reference value**), a **spline** with its **degrees of freedom**, or **groups of equal size** with **how many groups** |
| **Add a variable** | Each adjustment variable, one at a time, as numeric, categorical, **Spline, 4 df** (R's `bs(x, df)`, for a curved relation such as season and trend; its **degrees of freedom** can be changed, and the choice then names them) or **Groups of equal size** (the column cut at its quantiles, as R's `cut(x, quantile(x, 0:10/10))` for tenths; the lowest group is the reference). A column of dates is read as days, so a spline of the date is a spline of time |
| **Strata** (Poisson) | Fixed effects for each value of a column, or for each combination of several: choose a column, then **Together with** for each further one. Municipality, year and month together compare each week only with weeks of the same municipality, month and year. Absorbed, so thousands of strata cost little |
| **Offset** (Poisson) | A column holding the log of person-time or population |
| **Matched sets** (logistic) | The column naming each matched set of one case and its controls. The model is then **conditional logistic regression**: each case is compared only with the controls of its own set, and there is no intercept. A set with no case or no control is dropped; a set with more than one case is left out, and the result says how many. Intervals are likelihood-ratio or Wald |
| **Intervals** | **Likelihood-ratio** (the default; R's `confint()`), **Wald**, Wald **scaled for overdispersion**, or Wald with **HAC** standard errors for counts that are correlated from day to day, with the number of lags and the column giving the rows' order. Linear regression's intervals are from the model, on Student's t |
| **No exposure** (counts) | The outcome's mean alone, or its rate per unit of the offset, with no exposure column: for a count you want described rather than compared. A negative binomial then offers **Wald** and not **Likelihood-ratio**, because the refit would leave alpha to fit with no column |
| **An interaction** | One numeric or categorical variable the exposure's effect may differ by. The result gives the exposure within each level of it, and the interaction's p-value |
| **Adjust for many tests** | Holm or Benjamini–Hochberg across the estimates, reported as an adjusted *q* beside each *p*. Unadjusted is the default |
| **Gives** | The **estimates**, one row per term, or **each row** of the input with its **fitted** value and **residual**. A residual is what the model leaves unexplained; connect the rows to **Spatial autocorrelation**, through a join to the areas, to see whether it clusters |

**A row missing any variable the model uses is left out**, as R does by default, and the result says how many and why.

### One model per exposure column

Under **Exposure**, **Also fit, one model each, with** lists the table's other columns. Tick one or more, and the step
fits one model per column: the same model each time, with only the exposure swapped. This is for a lag-response
question, where **Relate a column from another table** has brought the temperature at several shifts, one column each.

- **Each model is fitted on its own rows.** A week with no value at one shift is left out of that shift's model only.
  Fitting every model on the weeks that have a value at every shift would be a different analysis, and is not done.
- **The models come out as one table**, one row per model, term and statistic. Its columns are **exposure** (the
  column the model is for), **shift_days** (the shift Relate recorded, as a number of days; only when there is one),
  **role** (*exposure* or *adjusted for*), **term** and **statistic**. To chart one point per lag, keep the rows whose
  role is *exposure* with **Select rows by value**, and choose **shift_days** as the chart's category column.
- **A column that cannot be fitted is a row saying so**, with empty values, and the result says why. The step stops
  only when no column can be fitted.
- **The result says how many intervals there are**, and that the intervals themselves are not adjusted for the number
  of comparisons. Holm and Benjamini–Hochberg adjust each *p*, reported as a *q* beside it; the interval around each
  estimate is unchanged. Unadjusted is the default.

**An adjusted variable can follow the shift.** With several models, each adjusted variable has a box, *follows the
shift: each model is adjusted for its own column*. Tick it, and a column is chosen for each model, filled in Relate's
order and each one changeable. The 2010–2025 Brazil workflow uses it: the model of the temperature 2 weeks before is
adjusted for the rainfall 2 weeks before, from a second Relate that brings the rain at the same lags. The result says
*each adjusted for precip_total_semana at its own shift*.

Untick every column to go back to one model.

### Under a survey's design

Where the table's **Describe columns…** says which column is the sampling weight, the stratum or the cluster,
logistic, Poisson and linear models are fitted under that design. Nothing is set in Regression itself.

- The coefficients are the weighted fit's: each record counts as many times as its weight says.
- Their standard errors are by Taylor linearization, with clusters taken as drawn with replacement and no finite
  population correction.
- The intervals and p-values are t on the clusters less the strata, less one for each coefficient beside the
  intercept.
- A stratum with one cluster is centred on the overall mean, and named.
- The design's intervals take the place of the ones chosen in Configure…. Where you chose likelihood-ratio, HAC or
  scaled intervals, the sentence says they are not used.
- A record with no usable weight, stratum or cluster is left out, and counted with the other rows left out.
- Matched sets, strata in Configure… and negative binomial models are not fitted under a design, and the sentence says
  so.
- The Inspector, the receipt and the sentence name the design.

## What it will not do

**It will not choose the variables.** It fits what it is given; deciding what to adjust for is the investigator's.

**It will not report a model that did not converge**, or one whose columns carry the same information twice
(collinear). It says which.

**A declared study design decides the measure**, read from the same declaration the Two-by-two table reads:

| Design | Logistic | Poisson |
| --- | --- | --- |
| cohort | odds ratio | rate ratio |
| case-control | odds ratio | stops: case-control sampling fixes the number of cases, so there is no population for a rate |
| cross-sectional | prevalence odds ratio | stops: each subject is measured once, so there is no follow-up time |
| ecological | odds ratio, of groups | rate ratio, of groups |
| case series | stops: no comparison group | stops |

Linear regression reports a difference, whatever the design.

With no design connected the measure keeps its plain name, odds ratio or rate ratio, and the receipt says no design was
declared.

**In the N3 & evidence view** the fit is a `fw:RegressionModel`: the family, the outcome, the exposure and each
adjustment with how it entered the model, strata, an offset, how the intervals were made, and the rows used. Each
coefficient is an `fw:EpiEstimate` naming its term, interval method and level, and two SHACL shapes check that it
says so.

**It does not do** model selection, more than one interaction, random effects, matched sets with more than one case,
or exact methods.

## History

### 2026-12-28 · No degrees of freedom, and a design with no stratum (0.19.1)

**Fixed:** Under a survey design whose clusters and strata leave no degrees of freedom for the coefficients, the errors were said as *t on 0* or *-1 degrees of freedom*. They now say no degrees of freedom are left for t, so no interval or p. A design with a cluster and no stratum is no longer said as *undefined has one cluster*. A model fitted after a survey model no longer carries the survey fit’s degrees of freedom in the kernel.

### 2026-12-27 · Fitted under a survey's design (0.19.0)

**Added:** where the table declares a sampling weight, a stratum or a cluster in **Describe columns…**, logistic,
Poisson and linear models are fitted under that design. The coefficients are weighted, and their intervals take
account of the strata and clusters. Matched sets, strata and negative binomial models are not fitted under a design,
and the sentence says so.

### 2026-12-25 · Conditional logistic regression (0.18.0)

A logistic model now offers **Matched sets**. Name the column of matched sets, and each case is compared only with the
controls of its own set: conditional logistic regression, for 1:1 and 1:M matched case-control studies. A set with
more than one case is left out and counted.

Also fixed: a likelihood-ratio interval for a stratified model's only column had both limits on the estimate. It is
now found as for any other term.

### 2026-12-21 · A likelihood-ratio interval for the outcome alone (0.17.5)

With **no exposure** ticked, Intervals offers **Likelihood-ratio (profile)** again. Holding the one coefficient at a
limit leaves the offset to fit by itself, which the kernel now does, so each limit is found the same way as for any
other term. A negative binomial is the exception: its refit would leave alpha to fit with no column, so there the
interval stays **Wald**, and the option comes back when the family does.

### 2026-12-21 · The outcome alone, and the width a negative binomial holds (0.17.4)

With **no exposure** ticked, Intervals no longer offers **Likelihood-ratio (profile)**: that interval refits the model
with one column held, and the outcome alone has no other column to hold. A model already set to it moves to **Wald**.
The usable-rows line names only the columns the model reads, where it used to name the exposure column it had been told
to leave out. A negative binomial is refused above 63 columns rather than 64, and says that alpha is fitted beside
them.

### 2026-12-21 · A numeric exposure within a reference level with no cases (0.17.3)

The exposure within each level of a categorical modifier is reported level by level. Where the modifier's reference
level holds no cases, there is nothing to estimate within it; a numeric exposure said otherwise, because it belongs to
no categorical term and so was never marked. It now gives the same reason the other levels give.

### 2026-12-21 · A separated level is separated within the modifier too (0.17.2)

An exposure level with no cases of its own, or no controls, has no finite estimate; the table has said so since
0.11.0. The exposure within each level of a categorical modifier is the sum of the exposure's coefficient and the
interaction's, and it was built from the fit whatever the table had found, so a level already refused showed a ratio
near zero and an upper limit of Infinity. Those estimates now carry the same reason as the term they are built from,
and so does the interaction itself.

### 2026-12-20 · Alpha and k in the table (0.17.1)

**Fixed:** a negative binomial model's alpha and k were in its sentence only. They are now rows of the table of
estimates: alpha with its lower and upper limits, and k with its own. Where one model is fitted per exposure column, each
model has its own alpha and k rows, with the role **dispersion**, and each model's line in the sentence gives them.

### 2026-12-20 · No exposure, for a count (0.17.0)

**Added:** **No exposure: the outcome's mean and its spread alone** in Configure…, for Poisson and negative binomial
models. The result gives the outcome's mean, or its rate per unit of the offset, and for negative binomial alpha and k.
Ticking it takes away the exposure, the variables adjusted for and the strata; the offset stays.

**Fixed:** a spline exposure gave no result. Its numbers are now shown, one for each basis column, and the sentence says
they are read together, as a curve.

### 2026-12-20 · Negative binomial, for counts that vary more (0.16.0)

**Added:** **Negative binomial regression** in Configure…, beside Poisson, for counts that vary more than a Poisson
model allows. It gives rate ratios and takes strata and an offset, as Poisson does. The result adds **alpha**, how far
the counts spread beyond Poisson, and **k = 1 / alpha**: the smaller k, the more the counts are held by a few rows.
Where the counts vary no more than Poisson allows, the result says alpha is 0 and gives the Poisson estimates. Its
intervals are Wald or likelihood-ratio; the scaled and HAC choices are not offered, since it allows for the spread
itself.

### 2026-12-20 · An effect that differs by another variable (0.15.0)

**Added:** **Let the effect of the exposure differ by** in Configure…, offered once the model is adjusted for a
numeric or categorical variable. Choosing one adds an interaction: the result gives the exposure's estimate within each
level of that variable, and the interaction's p-value. The exposure's own estimate is then its effect where the
variable is at its reference (or 0, if numeric), and the sentence says so. Removing the variable removes the
interaction. Nothing is chosen by default.

### 2026-12-20 · Many exposures adjusted together, if you choose (0.14.0)

**Added:** with one model per exposure column, **Each exposure's p-value** in Configure…: as it is, adjusted by
Benjamini and Hochberg, or adjusted by Holm, over every exposure term of the models. The sentence gives each model's
**q** and says the intervals are not adjusted; the table adds a `q` row for each exposure term. Unadjusted stays the
default.

### 2026-12-19 · What the dispersion does to the interval (0.13.0)

**Changed:** beside a Poisson model's Pearson dispersion, the sentence now says what it means, for example *the counts
vary about 3.2 times as much as these intervals assume. Allowing for it, 95% 1.066 to 1.160.* The second interval is
the one **Wald, scaled for overdispersion** gives. **Added:** each Poisson model's dispersion is listed in the data
quality tab with both intervals.

### 2026-12-19 · The Pearson dispersion stated (0.12.0)

**Changed:** a Poisson model with Wald or likelihood-ratio intervals states its Pearson dispersion after the sentence,
for example *Pearson dispersion 3.186; these intervals take it as 1.* Those intervals assume the variance equals the
mean, which is a dispersion of 1. Choose **Wald, scaled for overdispersion** or **HAC** for intervals that allow for it.
One model per exposure states each model's. The receipt records it as `fw:pearsonDispersion`. Audit finding `stat-5`.

### 2026-12-14 · A level named by its column and its value (0.11.3)

**Fixed:** a term in the table, and on its chart, reads *age_group7: 10-14* and *sex: Male*, not *age_group710-14* and
*sexMale*, and so does the sentence above the table. The estimate in the receipt keeps R's name.

### 2026-12-11 · A p-value never above one (0.11.2)

**Fixed:** a Wald p-value is never above one; at a coefficient of exactly zero it was 1.00000003.

### 2026-12-11 · A separated term has no number (0.11.1)

**Fixed:** a term whose category has no cases, no controls or no events is said to be *separated* and has no
number in the table, the sentence or the evidence. It had been given a ratio from wherever the fit stopped.

### 2026-12-09 · Per ten units, a spline of time, groups of equal size (0.11.0)

A numeric exposure's ratio can be given **per** so many units. A **spline** takes its **degrees of freedom**, and a
column of dates as days. A column can enter as **groups of equal size**, cut at its quantiles. A model can have 64
columns, where it had 32. These fit London's ozone and deaths as Bhaskaran and others did in 2013, crude, then
adjusted for season and trend, then for temperature in tenths. A linear model's outcome can be below zero; such a row
had been fitted as zero. One model per exposure now rounds a negative difference by its size, as one model does.

### 2026-12-09 · Residuals of a logistic regression, and a column already named residual (0.11.0)

**Fixed:** a logistic regression's rows had fitted probabilities and every residual blank. The residual is now the
outcome coded as the fit reads it, a case 1 and a control 0, less the fitted probability.

**Fixed:** a file with its own `fitted` or `residual` column was given a second of the same name, and read back as
twice the records. The step now stops and says to rename the column, or give the estimates.

### 2026-12-09 · Rows with residuals open in the next step (0.11.0)

**Fixed:** a join after **Gives: Each row with its fitted value and residual** could not open Configure…: the rows were
marked as a wide file's without the columns that name each record.

### 2026-12-08 · Linear regression, and each row's residual (0.11.0)

**Linear regression** fits a measured outcome and reports differences, with intervals and p on Student's t. **Gives**
can return each row of the input with its fitted value and residual instead of the estimates.

### 2026-12-04 · Run and view this table, first in Result (0.10.1)

**Run and view this table** is the first thing under Result, the same place on every step that makes a table.

### 2026-11-30 · A wide file fitted on its records (0.10.0)

On a wide file, the model is fitted on one row per record, each of the file's columns a variable, where it was fitted on one row per record per column; the file's columns are offered by name as outcome, exposure, adjustment, strata, offset and order, and the melt's key and its value are not.

### 2026-11-26 · Each model’s own sample, and one reading of a cell (0.9.0)

With several exposure columns this step fits one model for each, and every model leaves out only the rows its own
variables are missing on. The Preview reported the first column's sample as though it were all of them.

It now reports each. And the case count reads a cell the way the fit does: a value padded with spaces was being
admitted as a case by one part of the Preview and counted as a non-case by another.

### 2026-11-25 · The Preview counts the rows the fit will use (0.8.0)

It counted rows that had something in every column the model names. The fit asks for more than that: an outcome has
to be a case or a control, a category written NA is not a category, and a number has to be a number. The Preview was
promising a larger sample than the run would use.

Both now ask the same question of a row, and the Preview says why the others are left out, in the same words the run
uses.

### 2026-11-25 · The Preview counts the rows the model would be fitted on (0.7.0)

The Preview read the plan back and never said whether a model could be fitted at all. That turns on how many rows
carry every column the plan names, how the outcome divides, and whether a level of the exposure is left with too few
rows to estimate on.

Those are counted now, from the table connected, without fitting anything.
