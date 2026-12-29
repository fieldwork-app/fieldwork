# Two-by-two table

_Created 2026-10-26 · Updated 2026-12-28_

**The analysis under the table.** It takes four counts — two groups by two outcomes — and reports
the risk in each group, the risk ratio, the odds ratio and the risk difference, each naming the
method that produced it, and, folded under them, the tests against no association. Read as **events and units at risk** instead, it reports the rate ratio.

## What it does

On Snow's South London people, built inside the application from two of his tables:

| | died | survived | |
| --- | --- | --- | --- |
| **Southwark and Vauxhall only** | 844 | 166,810 | 167,654 |
| **Lambeth only** | 18 | 19,115 | 19,133 |

| | | |
| --- | --- | --- |
| Risk, exposed | 5.03 per 1,000 | |
| Risk, unexposed | 0.94 per 1,000 | |
| **Risk ratio** | **5.35** | 3.36 to 8.53 · Katz log |
| **Odds ratio** | **5.37** | 3.37 to 8.57 · Wald log |
| **Risk difference** | **4.09 per 1,000** | Wald unpooled |

**The names above assume a declared cohort.** Connect a *Study design* and it decides what is
reported. With none connected, every measure is still computed, named by its arithmetic:

| With a cohort declared | With no design connected |
| --- | --- |
| Risk ratio | Ratio of row proportions |
| Odds ratio | Cross-product ratio |
| Risk difference | Difference of row proportions |

The numbers do not change. A line under the estimates says no design is connected, and the receipt
records it, because *"risk ratio"* over an undeclared table claims a design nobody chose.

## What you connect

**records** — a table holding **one row per combination** of the exposure and the outcome. Total it
first with *Total within groups*: a cell matching more than one row is refused rather than added up
here, because summing silently is how a two-by-two acquires subjects nobody counted.

**Or a line list.** Tick **Each row is one subject** and connect it directly: a cell is how many rows
agree. The tick is yours to make, because a table does not say which it is, and the two disagree about
an empty cell. In a table of totals a missing row means nobody counted it, and it is refused. In a line
list everybody is present, so a combination nobody fell into is a true zero.

This cannot tell whether a person appears on two rows.

**Several exposures.** With a line list, tick more than one under **Exposures to compare**, and the
result is one table with a row per exposure: the counts, the risk in each group, the ratio and its
interval, and how many rows are **left out**, in neither group, whether nobody recorded the answer or
the mapping did not name it. Oswego's 14 foods take one step. Under a declared case-control design the
table shows the four cells and the odds ratio, and no attack rate, because the study fixed the columns.
Choose a control group by choosing the non-case value; the others are named as left out.

Each row also has **% of cases exposed**, and, where a study design is connected, **PAF, %**: the population
attributable fraction. **Stratify by** works here too: every exposure is stratified by that column, and its
Mantel-Haenszel ratio and interval sit beside the crude one. Oswego's other foods stratified by vanilla ice cream is
one step.

Each cell's column says what it holds beside its letter: **a: exposed cases**, **b: exposed controls**, **c: unexposed
cases**, **d: unexposed controls** under a case-control design, and *non-cases* in place of *controls* otherwise. The
letters are the ones the equations in Notes use, and stay the columns' names. An exposure that cannot be read keeps
the table's layout, its cells empty, so every row lines up.

The rows stay in the order you ticked them. Nothing is ranked or highlighted: seeing which exposure
stands apart is the reading. The result says how many comparisons were made and that **no interval is
adjusted for that number**. Exposures also overlap, so one food's association can belong to another,
and this table cannot separate them.

**Which columns are offered.** The widget does not know which columns are exposures: you tick them. It leaves out
the outcome, any column with more than 12 distinct values, and any column with a different value on every row,
so a numbered `ID` is not offered. Once Exposed and Unexposed are chosen, a column must hold both, whether they
are `Y` and `N` or `1` and `0`. A column coded differently from those two is not offered, so recode it first.

**Events and units at risk: the rate ratio.** Under **The outcome column holds**, choose **events and
units at risk**, then name the value holding the events and the one holding the units at risk. Each
group then needs two rows, not two outcomes: Snow's Table IX gives deaths and houses per company.

| | deaths | houses | rate |
| --- | --- | --- | --- |
| **Southwark and Vauxhall Company** | $a_1$ = 1,263 | $n_1$ = 40,046 | 0.031539 |
| **Lambeth Company** | $a_0$ = 98 | $n_0$ = 26,107 | 0.0037538 |

**Rate ratio 8.40**, 6.84 to 10.32, log-normal. A unit at risk is not a non-case: a house can hold more
than one death, and person-time counts nobody, so this layout has no $b$ and $d$ and no risk ratio.
Units at risk may be person-time and need not be whole numbers; events must be. A group with no events
keeps its counts and says why there is no ratio. The interval treats events as independent, which a
transmitted disease is not, so it is narrower than clustered events warrant.

A declared study design decides whether a rate ratio may be reported: a **cohort** or an
**ecological** study, the same designs that license one from a Poisson regression. Under any other
design the step stops and says why. With no design connected the rate ratio keeps its name, because
events over units at risk is a rate under any design.

**What it writes into the notes.** A Methods note gives the four cells, each formula the declared design
reports, the numbers substituted and the interval method, and cites the method. With several exposures on one
step the formulas are written once, in symbols. The numbers are in the step's table, which a Table output
connected to it draws in the write-up with a note of its own.

## How to use it

Connect a table, then open **Configure…**. The **Preview** shows the four cells your settings make, each with its
letter and count, or what is wrong with it: no row with that combination, several rows, or an empty value. Nothing
changes until **Apply**.

| Setting | What it decides |
| --- | --- |
| **Each row is one subject** | a line list: each cell is how many rows agree, and several exposures can be compared |
| **Exposures to compare** | with a line list, the columns ticked, each its own two-by-two |
| **Exposure column** | the column holding the groups |
| **Exposed** / **Unexposed** | which two of its values are being compared |
| **Outcome column** | the column holding the outcome |
| **The outcome column holds** | cases and non-cases, or events and units at risk |
| **Case** / **Non-case** | which value is the case |
| **Events** / **Units at risk** | in the rate layout, which value holds each |
| **Stratify by** | a third column, one table per value; with several exposures, each of them |
| **Dose-response** | one exposure only: a score for each ordered level, such as 0, 1, 2, 3 servings; blank leaves a level out |
| **Interval level** | 90%, 95% or 99% |

### Why you name the two groups

Because a table may hold more than two.

Whatever you leave out is **named on the result**, and the totals are of the two groups you chose
rather than of the table.

## Reading what you get

The four cells as a table, with the estimates carried on it, and a receipt holding each estimate's
value, bounds, level and **method by name**.

**Each estimate also carries the label the familiar layout prints for the same quantity**, so you
can find the row you were trained to look for:

| this widget computes | printed as |
| --- | --- |
| risk ratio · Katz log | `Risk Ratio (RR)` |
| odds ratio · Wald log | `Odds Ratio (cross product)` |
| risk difference · Wald unpooled | `Risk Difference (RD%)` |

In the receipt, each of these labels, and each test's, is marked `deduced`: it was taken from another program's
results, not checked against the program that first printed it. A label checked that way would be marked `verified`.

`Odds Ratio (cross product)` keeps its qualifier: the **odds ratio, conditional MLE** is a different estimator, and is
computed too: the odds ratio at which the exposed cases expected from the margins equal those observed,
reported twice, with Fisher's exact interval and with the mid-P one. Under a cross-sectional design it is the prevalence odds ratio, conditional MLE.

### The tests

Under the estimates, folded under **Statistical tests** and closed until you open it: a table of tests against no
association, how often counts this far from equal risks would arise by chance were there no difference. The estimates
and their intervals come first, and no p value stands above them; nothing here calls a result significant. On Snow's
people:

| test | chi-square | p, one-tailed | p, two-tailed | method |
| --- | --- | --- | --- | --- |
| chi-square, uncorrected | 62.64 | | < 0.0001 | Pearson chi-square |
| chi-square, Mantel-Haenszel | 62.64 | | < 0.0001 | Mantel-Haenszel chi-square |
| chi-square, corrected | 61.75 | | < 0.0001 | Yates corrected chi-square |
| mid-P exact | | < 0.0001 | | mid-P exact |
| Fisher exact | | < 0.0001 | < 0.0001 | Fisher exact |

**The chi-squares rest on an approximation where a cell is expected to be small.** The figure states the smallest
expected count, the count each cell would hold were exposure and outcome unrelated, and warns below 5; Fisher's and the
mid-P exact tests do not rest on it. Below 5 the folded section's own label says so: *Statistical tests: the smallest
expected count is under 5, so Fisher's exact test applies*. Where nobody is a case, or nobody is not, a margin is zero
and each test says it has no value. The rate layout has no tests. With strata, the Mantel-Haenszel chi-square and Breslow-Day join the table; with matched pairs, McNemar's and the
exact tests ([experiment 237](../experiments/237-tests-inside-two-by-two.md)).

### What it means for the cases

Under the estimates, a table headed **What it means for the cases**:

| measure | formula | reported |
| --- | --- | --- |
| **cases exposed** | a / (a + c) | always |
| **attributable fraction among the exposed** | (R − 1) / R | a design is connected and R is above 1 |
| **population attributable fraction** | a/(a+c) × (R − 1) / R (Miettinen 1974) | the same |
| **prevented fraction among the exposed** | 1 − R | a design is connected and R is below 1 |
| **vaccine effectiveness, screening method** | 1 − [PCV/(1 − PCV)] · [(1 − PPV)/PPV] (Farrington 1993) | a coverage is typed |

R is the risk ratio a cohort reports, or the odds ratio of a case-control study. The table says which. Where the
exposure is a vaccine, the prevented fraction is the vaccine effectiveness. The fractions among the exposed have the
ratio's interval carried through the same formula. The population fraction's interval is worked out by the delta
method on ln(1 − PAF), and the table names that method. On Oswego's vanilla ice cream, 93.5% of cases were exposed and
the population attributable fraction is 76.7%.

**The screening method.** Where the exposure is vaccination, type **Vaccine coverage in the population, %**. PCV is
the share of cases vaccinated, a / (a + c), and PPV is the coverage you typed. The non-cases are not used. The interval
is Wald's on the logit of PCV, with the coverage taken as known. A coverage that was itself estimated makes the true
interval wider. With every case vaccinated there is no finite estimate, and the table says so.

With no study design connected, only the share of cases is reported. The table says why the fractions are not.

### Dose-response

Under **Dose-response** in Configure, give each ordered level of the exposure column a score. The figure lists the
levels in order of their score, each with its cases and non-cases and its odds ratio against the lowest. Below that it
gives the **chi-square for linear trend** (extended Mantel-Haenszel) with its p on one degree of freedom. Two levels
or more are needed. Levels with the same score give no trend, and the figure says so. In a table of counts, a level
with no row stops the step: a missing row is not a zero. Not with several exposures, the rate layout or matched pairs.

### A test against its reference

Under a **diagnostic-accuracy** design in *Study design*, the table reports **sensitivity**, **specificity** and, where
people were enrolled as they came, the **positive** and **negative predictive values**. Each has a 95% interval:
exact (Clopper-Pearson) where its denominator is below 300, the Wilson score from 300, as Rate's proportions do. Set to
90% or 99%, each value is reported and its interval says it is computed at 95% only. The risk and odds ratios are
listed as not reported.

### Strata

**Stratify by** names a third column, such as age group. Each of its values is a table of its own, listed with its own
odds and risk ratios, and the table above is the strata added up. Across them:

- **odds ratio, Mantel-Haenszel**, with the Robins-Breslow-Greenland interval;
- **risk ratio, Mantel-Haenszel**, with the Greenland-Robins interval;
- **chi-square, Mantel-Haenszel, across strata**, uncorrected and corrected;
- **Breslow-Day**, with Tarone's correction: whether the strata's odds ratios agree. Where they do not, one adjusted
  figure hides a difference the strata show.

A row with no value in the stratum column is in no stratum, and counted. Under a case-control design the
Mantel-Haenszel risk ratio is not reported, as the crude one is not.

### Matched pairs and matched sets

In a line list, **Matched sets** names the column holding each matched set. Each set holds one case and one or more
controls.

**Where every set is one case and one control**, the sets are pairs. The pairs are counted by who was exposed: both,
the case only, the control only, neither. Only the pairs where just one was exposed carry the comparison:

- **odds ratio, matched pairs**: the case-only pairs over the control-only pairs, with its exact interval, at 95% only;
- **McNemar**, uncorrected and corrected, and the **exact** and **mid-P** two-sided p values.

**Where any set holds more than one control** (1:2, 1:3, 1:4), each set is a stratum of its own, and every control is
kept:

- **odds ratio, matched sets**: the Mantel-Haenszel odds ratio over the sets, with its Robins-Breslow-Greenland
  interval;
- **Mantel-Haenszel, matched sets**, uncorrected and corrected.

The table under Results counts the sets by how many controls each holds.

A set is left out and counted by its reason: a missing value, a value not named, no case, more than one case, or no
control. A set with more than one case needs a calculation that is not done here. Matched sets and strata are not
named together: the matching is already the strata.

**To adjust for other variables as well**, use **Regression**, logistic, with the same **Matched sets** column: that
is conditional logistic regression.

**In Study design, these follow the boxes you already have:** the conditional MLE, the Mantel-Haenszel odds ratio and
the matched odds ratio are reported where **odds ratio** is ticked, the Mantel-Haenszel risk ratio where **risk ratio**
is.

### Under a survey's design

Where the table's **Describe columns…** says which column is the sampling weight, the stratum or the cluster, the risk
difference, the risk ratio and the odds ratio are also estimated under that design. Nothing is set in Two-by-two
itself.

- It needs **Each row is one subject**, one exposure, and no **Stratify by** or matched sets. Otherwise the sentence
  says the layout is not estimated under the design, and the unweighted figures are given as before.
- Each group's risk is its weighted share of cases, with Korn and Graubard's interval, as **Descriptive statistics**
  gives a percent's.
- The standard errors are by Taylor linearization, with clusters taken as drawn with replacement and no finite
  population correction. The ratios' intervals are worked on the log scale.
- The intervals are t on the degrees of freedom of the clusters and strata holding either group.
- A stratum with one cluster is centred on the overall mean, and named.

What you see:

- Each measure under the design sits right after its unweighted one, named the same with **, under the survey's
  design** added. The unweighted measure stays first.
- The sentence gives each group's weighted risk and its interval.
- A record with no usable weight, stratum or cluster is in the four cells and in no survey figure, and the sentence
  counts it.
- The receipt and the Methods note carry the design, each group's weighted risk and the measures under it.

### The equation, as a note for your Methods section

Every run machines a note into **Methods** on the Notes tab, writing the four cells as `a`, `b`,
`c` and `d` — the letters every textbook formula is in, and the ones an FETP trainee is taught —
and then each measure twice: once as the formula, once with this run's numbers substituted.

$$\mathrm{RR} = \frac{a/(a+b)}{c/(c+d)} \qquad \mathrm{OR} = \frac{ad}{bc}$$

**Each interval method is cited, or it says no source has been read for it.**

| method | source |
| --- | --- |
| risk ratio · Katz log | Katz D, Baptista J, Azen SP, Pike MC. Obtaining confidence intervals for the risk ratio in cohort studies. Biometrics. 1978;34(3):469-474. doi:10.2307/2530610 |
| odds ratio · Wald log | Woolf B. On estimating the relation between blood group and disease. Annals of Human Genetics. 1955;19(4):251-253. doi:10.1111/j.1469-1809.1955.tb01348.x |
| risk difference · Wald unpooled | **None read.** The construction is standard and the implementations consulted state it without attributing it. |
| Pearson chi-square | Pearson K. On the criterion that a given system of deviations from the probable … arisen from random sampling. Philosophical Magazine. 1900;50(302):157-175. doi:10.1080/14786440009463897 |
| Mantel-Haenszel chi-square | Mantel N, Haenszel W. Statistical aspects of the analysis of data from retrospective studies of disease. Journal of the National Cancer Institute. 1959;22(4):719-748. doi:10.1093/jnci/22.4.719 |
| Yates corrected chi-square | Yates F. Contingency tables involving small numbers and the χ2 test. Supplement to the Journal of the Royal Statistical Society. 1934;1(2):217-235. doi:10.2307/2983604 |
| Fisher exact | Fisher RA. The logic of inductive inference. Journal of the Royal Statistical Society. 1935;98(1):39. doi:10.2307/2342435 |
| mid-P exact | Lancaster HO. Significance tests in discrete distributions. Journal of the American Statistical Association. 1961;56(294):223-234. doi:10.1080/01621459.1961.10482105 |

The note is editable like any machined note: editing it forks it into a note of your own, and the
machined one goes on being rewritten by every run.

## What it will not do

- **It will not treat an empty cell as a zero.** An empty cell is unknown, and a two-by-two
  computed as though it were zero would understate that group.
- **It will not add half a case to make a ratio computable.** A group with no cases has no risk
  ratio, and this says so. The usual repair is an assumption, not a measurement.
- **It will not withhold the estimates it can still compute.** A zero cell removes the odds ratio
  and leaves the risk difference perfectly well defined, so each estimate reports its own
  availability and its own reason.
- **It will not accept a table of rates or percentages.** These estimates count subjects. A
  non-whole number is refused, except as units at risk in the rate layout, which may be person-time.
- **It will not adjust for anything you do not name.** Without a stratum column this is a contrast between two groups as
  they were supplied: the stratum you left out is excluded, not controlled for. With one, the Mantel-Haenszel ratios
  are adjusted for that column alone. No estimate here is an effect.
- **It will not call a result significant.** The tests' p values stand beside the estimates; no threshold is applied
  and no word is put on them.

## Where it is used

The South London example: *Were deaths more common with one water supply than the other?*, and, in the rate layout, *How many died per
house supplied by each water company?*

The MERS-CoV example: *Death by sex, a two-by-two*.

## History

### 2026-12-28 · No degrees of freedom, and a design with no stratum (0.15.1)

**Fixed:** Under a survey design whose clusters and strata leave no degrees of freedom, the measures had no interval and blamed a weighted risk of 0 or 1. Each now says there are no degrees of freedom, and the sentence says no measure has an interval rather than *t on the 0 degrees of freedom*. A design with a cluster and no stratum is no longer said as *undefined has one cluster*.

### 2026-12-27 · Any number of strata and trend levels (0.15.0)

**Changed:** stratified, the Mantel-Haenszel figures and Breslow-Day are given over any number of strata, where they
stopped past 1,024. Scored, the chi-square for trend is given over any number of levels, where it stopped past 1,024.
A trend over many levels is also faster: 50,000 levels took 53 s and now take about 4 s.

### 2026-12-27 · The exact tests for any table (0.14.0)

**Changed:** Fisher's exact test, the mid-P exact test and the conditional odds ratio's exact intervals are given for
any table, where they stopped past 100,000 tables sharing its margins; the matched pairs' exact test and interval are
given past 100,000 discordant pairs. A large table can take seconds: about 9 s for a million people half of them ill.

### 2026-12-27 · Measures under a survey's design (0.13.0)

**Added:** where the table declares a sampling weight, a stratum or a cluster in **Describe columns…**, a line list of
one exposure also gives the risk difference, the risk ratio and the odds ratio under that design. Each comes with its
interval, right after the unweighted measure. Each group's weighted risk is in the sentence. Counts, strata, matched
sets and several exposures are not estimated under a design, and the sentence says so.

### 2026-12-25 · Matched sets with more than one control (0.12.0)

A set of one case and several controls is now read. Before, a set with more than one control was left out, and with
it most of a small investigation's data. Each set is its own stratum, and the result is the Mantel-Haenszel odds ratio
over the sets, its interval, and the Mantel-Haenszel chi-square. Sets that are all pairs give the same figures as
before. A set left out is now counted as having no case, more than one case, or no control.

### 2026-12-22 · What it means for the cases, and dose-response (0.11.0)

**Added:** an interval for the population attributable fraction, and vaccine effectiveness by the screening method
where the population's coverage is typed.

**Added:** the share of cases exposed, and, under a declared design, the attributable fractions or the prevented
fraction, each with its formula.

**Added:** **Dose-response**: scored levels of one exposure, each level's odds ratio, and the chi-square for trend.

**Added:** a screen of several exposures can be stratified. Each exposure's Mantel-Haenszel ratio sits beside the crude
one, with **% of cases exposed** and **PAF, %**.

The Methods note in Notes writes the share of cases exposed, each fraction with its formula and the ratio it was
read from, and the chi-square for trend with each level's odds.

**Fixed:** the receipt of each fraction states how its interval is made and at what level, and why where there is none.

### 2026-12-21 · One reason under the rate layout (0.10.1)

Under the rate layout the declaration's four-cell reason, which speaks of `a/(a+b)`, is replaced by the rate-ratio one.
Where an answer contradicted the declared design the sentence carried both at once.

### 2026-12-15 · A test against its reference (0.10.0)

**Added:** under a declared diagnostic accuracy design, sensitivity, specificity and the positive and negative
predictive values, each with its interval and formula in the Methods note.

**Added:** a Wilson score interval says it is computed at z = 1.96 and gives the interval at the exact quantile,
z = 1.959964, beside it. The receipt records both.

### 2026-12-04 · Run and view this table, first in Result (0.9.2)

**Run and view this table** is the first thing under Result, the same place on every step that makes a table.

### 2026-12-02 · The tests folded under the estimates (0.9.1)

The tests sit in a closed **Statistical tests** section under the estimates, here and in the write-up figure, and no
p value stands above an estimate. Where the smallest expected count is under 5, the section's label says Fisher's
exact test applies. The receipt and the Methods note carry every test as before.

### 2026-12-01 · The tests, strata and matched pairs, inside the table (0.9.0)

Strata, with the Mantel-Haenszel ratios and Breslow-Day; matched pairs, with the matched odds ratio and McNemar
(experiment 237, steps 2 and 3). A group with nobody in it is said without naming a risk.

Chi-square uncorrected, Mantel-Haenszel and Yates', mid-P exact and Fisher exact, under the estimates, each named by
method and cited in the note; and the odds ratio, conditional MLE, with its Fisher and mid-P exact intervals (experiment
237, step 1).

### 2026-11-30 · The file's own columns (0.8.4)

On a wide file, Configure… no longer offers the melted table's measure key, which names the file's columns and is not one of them.

### 2026-11-19 · What to do is the application's, not the draft's (0.8.2)

With no study design connected, the table says its measures are named by their arithmetic, in the application and in a
draft. What to do about it, connecting a study design, is said in the application only.
