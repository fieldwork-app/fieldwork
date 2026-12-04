# Detect unusual counts

_Created 2026-11-21 · Updated 2026-12-02_

**An epidemiology widget.** It reads a table of counts per period, such as Cases by period gives, and flags each period
whose count passes a threshold set from the series' own past. A signal says a count passed a threshold set for few
false alarms; whether it is an outbreak is for the person who looks at the cases behind it.

## What it does

For each period it takes a baseline from the same series' past, either the periods just before it or the first
periods of the series, and sets a threshold from the baseline's mean and spread. A period whose count passes the
threshold signals. CUSUM adds up small excesses so that a modest rise that persists signals; EWMA smooths the series
so that a slow shift signals; the EARS methods react to a sudden rise within days. **Farrington flexible** and
**historical limits** compare each period with the same weeks in earlier years, so a series with a yearly cycle is
held to its own season: they need those years first.

## What you connect

| Port | What goes there |
| --- | --- |
| **records** | a table of counts: one row per period, or per period and series |

Its output is a table: for each period (and series), six rows under a `measure` column: **observed**, **expected**,
**threshold** (in counts), **statistic** and **limit** (on the method's own scale), and **signal** (1 where the period
signals, 0 where it does not, empty before there is a baseline). A Chart draws it; a Table lists it; Select rows keeps the signals.

## How to use it

In **Configure…**:

1. **Column holding each period**: dates, weeks or numbers; periods are put in order.
2. **A series for each** (optional): a column such as syndrome or district, each value its own series.
3. **Method**, and its settings. **After** draws the counts as bars, the threshold as a dashed line and the periods that
   signal as dark bars, and lists every period, before anything is applied.

| Method | Compares each period with | Settings |
| --- | --- | --- |
| **EARS C1** | the mean of the 7 periods before it | baseline, α (0.001), least standard deviation |
| **EARS C2** | the 7 periods ending 3 before it, so a rise does not lift its own threshold | as C1 |
| **EARS C3** | C2's excess over the period and the 2 before it, added | as C1, α 0.025 |
| **CUSUM** | the mean of the first periods; each period's excess over it is added up | baseline periods (7), slack k (1.04), signal at h (2.26), start again after a signal |
| **EWMA** | the mean and spread of the first periods; a weighted average leaning on recent periods | baseline periods (7), λ (0.3), L (3) |
| **Farrington flexible** | the same week, and 3 either side, in each of the past 5 years: a model with a trend only where it is clear, and past unusual weeks weighed down | periods in a year (52), years (5), window (3), α (0.05) |
| **Farrington flexible, Noufaily's settings** | as Farrington flexible, reading the whole of each past year in 10 seasonal blocks, and a negative binomial limit | as Farrington flexible |
| **Historical limits (CDC)** | the last 4 weeks' count against the 4-week counts around the same weeks of the past 5 years | weeks only (52), years (5), α (0.025) |

The seasonal methods watch a period only once it has the years before it; earlier periods have no threshold. A
Farrington period needs at least 5 cases in its last 4 periods to signal, as Farrington and colleagues set it. A year is
taken as exactly the periods in a year: 52 weeks back, not the same date.

Beneath it, **the method's own computation**: its statistic over time as a solid line, its decision limit dashed, and a
triangle on each day that signals. For CUSUM the line is the running sum against h; for EWMA the smoothed level against
a limit that widens from narrow; for the EARS methods the day's count in standard deviations against z(1−α).

**Show me how it works** walks the chosen method through ten made-up days, or, for the seasonal methods, six made-up
years: the weeks read, what the method expects and its upper limit.

## What it will not do

- **It will not say a signal is an outbreak.** α, h and L are decisions about how many false alarms to accept.
- **It will not guess missing periods.** A period a series has no row for is counted as 0, and the step's sentence says
  how many were.
- **It will not read two counts for one period.** A series with two rows for a period is refused: choose the column that
  splits the series, or select one measure first.

## How it was checked

Against R's `surveillance` package (1.25.0) on a series with five days of excess: EARS C1 and C2 thresholds within 7e-8
and the same signals; CUSUM's sums, bounds and signals the same. EARS C3 follows the published definition, which
counts the current period; R's bound does not, so this step can signal a day earlier. EWMA is checked against its
formula. Sources: Hutwagner and colleagues, J Urban Health 2003 (EARS, open at PubMed Central); Page, Biometrika 1954
(CUSUM); Roberts, Technometrics 1959 (EWMA).

Farrington flexible and historical limits are ported from `surveillance`'s own code and checked against it on seven
years of simulated weekly counts with an outbreak: upper limits, expected counts and dispersion within 1e-7, and the
same signals, with its defaults and with Noufaily's settings; the historical limits exactly. One behaviour of
`surveillance` is kept so the two agree: after weighing down unusual weeks, its trend test and the prediction's spread
use a dispersion computed from those weights rather than the model's, which keeps a trend more readily. Sources:
Noufaily and colleagues, Statistics in Medicine 2013, and Farrington and colleagues, JRSS A 1996 (Farrington flexible);
Stroup and colleagues, Statistics in Medicine 1989 (historical limits).

## History

### 2026-12-04 · Run and view this table, first in Result (0.4.2)

**Run and view this table** is the first thing under Result, the same place on every step that makes a table.

### 2026-12-02 · The same season in earlier years (0.4.0)

Farrington flexible, with its defaults or Noufaily's settings, and the CDC's historical limits, each checked against R's
`surveillance`. Every method, EARS, CUSUM and EWMA included, is now computed by the Rust kernel, the same checks against
R passing; EARS's thresholds move by under 1e-7, its normal quantile now computed as R's is.

### 2026-11-30 · The file's own columns (0.3.1)

On a wide file, Configure… no longer offers the melted table's measure key, which names the file's columns and is not one of them. Both the period and the series pickers read the table's own measure key, where the series picker had filtered the literal word.

### 2026-11-21 · The method's computation drawn (0.2.0)

A `limit` measure, the decision limit on the statistic's own scale, and a chart of the statistic against it in
Configure…; Show me how for each method.

### 2026-11-21 · First release (0.1.0)

EARS C1, C2 and C3, CUSUM and EWMA, on one series or one per value of a column, with the counts and threshold drawn in
Configure… and Show me how. See experiment 228.
