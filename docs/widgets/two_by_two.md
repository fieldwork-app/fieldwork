# Two-by-two table

_Created 2026-10-26 · Updated 2026-12-02_

**The analysis under the table.** It takes four counts — two groups by two outcomes — and reports
the risk in each group, the risk ratio, the odds ratio and the risk difference, each naming the
method that produced it, and, folded under them, the tests against no association. Read as **events and units at risk** instead, it reports the rate ratio.

## What it does

A two-by-two is the central table of field epidemiology, and this application could draw one for
months before it could analyse one: it showed the four counts and their margins and stopped there.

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

## Why this exists, and the number to be careful about

The same project carries a **rate ratio of 8.40** on Snow's houses. The risk ratio here, on his
people, is **5.35**. Both are correct and they are 57% apart.

It is tempting to say that is because one is a rate ratio and the other a risk ratio. **It is
not.** A risk ratio over the same houses is **8.401853429780243** — the rate ratio's value exactly,
bit for bit. Deaths per house *is* a risk when a house can hold at most one death, so the two are
the same division. Only the intervals differ, and only in the second decimal: **6.84 to 10.32**
from the rate ratio against **6.85 to 10.31** here.

So what moves the number from 8.40 to 5.35 is the **subject being counted**: a house, or a person.
And that is the one thing the familiar layout does not show. A reader who takes 8.40 for the risk
ratio beside the houses table is right — and is thereby taught that the substitution is always
safe, which it is not. Make the outcome common instead of rare and the two part company.

This widget supplies the estimate. **Reading the denominator is still yours.**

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
the mapping did not name it. Oswego's 14 foods take one node. Under a declared case-control design the
table shows the four cells and the odds ratio, and no attack rate, because the study fixed the columns.
Choose a control group by choosing the non-case value; the others are named as left out.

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

This replaced the **Rate ratio with an interval** widget on 2026-11-05. That widget read only a Rate
step's result; this reads the table. The numbers are the same to the last digit.

**What it writes into the notes.** A Methods note gives the four cells, each formula the declared design
reports, the numbers substituted and the interval method, and cites the method. With several exposures on one
node the formulas are written once, in symbols. The numbers are in the step's table, which a Table output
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
| **Interval level** | 90%, 95% or 99% |

### Why you name the two groups

Because a table may hold more than two. Snow's people-denominated table has **three** supply
categories: 16 of his 32 sub-districts were supplied by *both* companies. That stratum is not an
exposure group, and it is the reason Snow's sub-district comparison could not settle the question
and he went to the house level.

Whatever you leave out is **named on the result**, and the totals are of the two groups you chose
rather than of the table. A stratum silently excluded is the commonest way a two-by-two misleads.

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

**Read from an earlier engine's results panel, not from a classic analysis package.** That is a sibling project whose epi
kernel was synthesized from the original, so these are a good deduction and not a verification —
and every estimate records which, in `conventionalLabelSource`. The receipt says `deduced`. If somebody
reads the labels off a classic analysis package itself the source becomes `verified`, and the words may or may not
change; that is a different claim and the field keeps the two apart.

`Odds Ratio (cross product)` keeps its qualifier on purpose: the same panel prints an
`Odds Ratio (conditional MLE)` beside it, which is a different estimator. Since 0.9.0 it is computed too, as **odds
ratio, conditional MLE**: the odds ratio at which the exposed cases expected from the margins equal those observed,
reported twice, with Fisher's exact interval and with the mid-P one. On Snow's people it is close to the cross product;
on a small table it is not: [[3,1],[1,3]] gives a cross product of 9 and a conditional MLE of 6.41 (0.21 to 626.24,
Fisher exact). Under a cross-sectional design it is the prevalence odds ratio, conditional MLE.

**One scale difference, stated rather than reconciled.** That panel prints the risk difference as a
*percentage*. Snow's figure is `0.004093` here and `0.4093%` there — the same quantity on a
different scale, and the estimate says so where the number is, so nobody reads the two screens
side by side and concludes the implementations disagree.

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
expected count is under 5, so Fisher's exact test applies*. Snow's smallest is 88.3. Where nobody is a case, or nobody is not, a margin is zero
and each test says it has no value. The rate layout has no tests. Each test's label as the results panel prints it
(`Chi-square - uncorrected`, `Mid-p exact`, `Fisher exact`, …) travels in the receipt as `deduced`, as the estimates'
do. With strata, the Mantel-Haenszel chi-square and Breslow-Day join the table; with matched pairs, McNemar's and the
exact tests ([experiment 237](../experiments/237-tests-inside-two-by-two.md)).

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

### Matched pairs

In a line list, **Matched sets** names the column holding each matched set. A set of one case and one control is a
pair; the pairs are counted by who was exposed: both, the case only, the control only, neither. Only the pairs where
just one was exposed carry the comparison:

- **odds ratio, matched pairs**: the case-only pairs over the control-only pairs, with its exact interval, at 95% only;
- **McNemar**, uncorrected and corrected, and the **exact** and **mid-P** two-sided p values.

A set that is not one case and one control is left out and counted by its reason: a missing value, a value not named,
more than one control (1:2 matching is a different design), or any other mix. Matched sets and strata are not named
together: the matching is already the strata.

**In Study design, these follow the boxes you already have:** the conditional MLE, the Mantel-Haenszel odds ratio and
the matched odds ratio are reported where **odds ratio** is ticked, the Mantel-Haenszel risk ratio where **risk ratio**
is.

### The equation, as a note for your Methods section

Every run machines a note into **Methods** on the Notes tab, writing the four cells as `a`, `b`,
`c` and `d` — the letters every textbook formula is in, and the ones an FETP trainee is taught —
and then each measure twice: once as the formula, once with this run's numbers substituted.

$$\mathrm{RR} = \frac{a/(a+b)}{c/(c+d)} \qquad \mathrm{OR} = \frac{ad}{bc}$$

**Why both forms.** A formula on its own restates a textbook. The same formula with your numbers
in it lets a reader check the arithmetic without rerunning anything, which is the thing a Methods
section is for.

**Each interval method is cited, or it says no source has been read for it.** A citation here is
read off a source or it is absent; none is written from memory, because a plausible-looking
reference is the kind of error a reader stops checking at.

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

- **It will not claim agreement with another package.** These are standard methods, named honestly, with
  labels deduced from a project built from a classic analysis package. A parity claim needs a parity suite nobody has
  written.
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
- **It will not check that the equation it prints is the one the source paper states.** The
  formulas in the note were read off this widget's own code, so they state what it computes. That
  the code matches Katz and Woolf is a different question, and the computations audit that would
  answer it is not written.

## Where it is used

The South London example: *Were deaths more common with one water supply than the other?*, and, in the rate layout, *How many died per
house supplied by each water company?*

The MERS-CoV example: *Death by sex, a two-by-two*.

## History

### 2026-12-04 · Run and view this table, first in Result (0.9.2)

**Run and view this table** is the first thing under Result, the same place on every step that makes a table.

### 2026-12-02 · The tests folded under the estimates (0.9.1)

The tests sit in a closed **Statistical tests** section under the estimates, here and in the write-up figure, and no
p value stands above an estimate. Where the smallest expected count is under 5, the section's label says Fisher's
exact test applies. Fisher's p is not promoted beside the estimates, as another engine does; the reasons are in
experiment 237. The receipt and the Methods note carry every test as before.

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
draft. What to do about it, connecting a study design, is said in the application only. Found by the target outputs
audit ([audit](../audits/target-outputs-audit.md)).
