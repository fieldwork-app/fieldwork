# Pool estimates across studies

_Created 2026-12-08 · Updated 2026-12-22_

## What it does

Several studies each report how many of those tested had the outcome: 12 of 100, 3 of 40, 25 of 150. This step pools
them into one proportion, with its interval. Five studies, pooled with the settings a new step starts with:

| study | statistic | value |
| --- | --- | --- |
| S1 | proportion | 0.12 |
| S1 | weight (%) | 27.6 |
| Pooled, random effects | proportion | 0.128 |
| Pooled, random effects | lower 95% | 0.076 |

Each study counts by its size and by how far the studies differ from one another. A large study counts more, but when
the studies disagree, the small ones count more than their size alone would give.

The table holds each study's proportion, its 95% interval and its weight, then the pooled proportion, its 95% interval
and, from three studies, its 95% prediction interval: where a new study's proportion is expected to fall.

The step also says I², the share of the spread between studies beyond what chance gives, and Cochran's Q with its p.

A study with no events, or with all events, has 0.5 added to its events and non-events, and the step says how many. A
study whose events exceed its total, or whose total is 0, is left out, and the step names it.

There are two models. The **logit** model, the one a new step starts with, is described above. The **binomial-normal**
model fits each study's own events, so it needs no 0.5 at zero. It gives no weights, and it tests heterogeneity with a
likelihood ratio test in place of Cochran's Q.

It is a step that **takes a table** (`studies`) and **gives a table**. It sits under **Epidemiology**.

## How to use it

1. Connect a table with one row per study to **Pool estimates across studies**.
2. Press **Configure…**. Choose:
   - the column naming each study;
   - **Events**, the column holding those with the outcome;
   - **Total**, the column holding those tested.
3. To pool each outcome, region or drug class on its own, choose it in **Pool within each value of**. The step then
   also compares the groups with Cochran's Q between them.
4. Choose the **Model**: **Logit, inverse-variance weights** or **Binomial-normal, maximum likelihood**.
   - With the logit, choose the **Between-study variance**: **Paule-Mandel** or **DerSimonian-Laird**. Leave **Modified
     Hartung-Knapp interval** ticked unless you need the normal interval.
   - With the binomial-normal model, tick **Interval on t, k − 1 degrees of freedom** for a wider interval with few
     studies, or leave it for the normal interval.
5. The preview shows the pooled estimate from the last run's table. Press **Apply**.
6. Connect the result to **Table**, or to **Chart** to draw each study and the pool with their intervals.
7. A study left out, or named twice in one pool, is listed under **Findings** in the result's **Data quality**.

## What it will not do

- It does not pool across outcomes. If the table holds several outcomes, choose that column in **Pool within each
  value of**. A study named twice in one pool is reported: its estimates are not independent.
- It does not give a prediction interval from fewer than three studies, and does not pool a group of one study.
- It does not refuse studies whose figures cannot be pooled. It leaves them out and lists them.
- With the binomial-normal model, it stops if every study in a pool has no events, or every one has all events.

## History

### 2026-12-23 · Cochran's Q's p with very many studies (0.2.2)

The p of Cochran's Q, and of the binomial-normal model's likelihood ratio, is now right with any number of studies. With
about 20,000 studies it was off by about 0.1%, and further beyond. With fewer than about 2,000 studies, no p shown
changes.

### 2026-12-09 · The binomial-normal model (0.2.0)

Adds the binomial-normal model, fitted by maximum likelihood, beside the logit. A study left out of a pool, or named
twice in one, is now listed in the result's Data quality.

### 2026-12-08 · Added (0.1.0)

Pools proportions across studies on the logit scale with random effects, with each study's weight, a prediction
interval, I² and Cochran's Q. Before release, the Hartung-Knapp interval of studies that agree closely was found
narrower than the normal one; it is now the modified Hartung-Knapp, never narrower.
