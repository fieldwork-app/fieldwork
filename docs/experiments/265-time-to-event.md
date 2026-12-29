# 265 · Time to event: person-time, Kaplan–Meier and the log-rank test

_Created 2026-12-26 · Updated 2026-12-27_

**Status:** tried (2026-12-27). The design and its admission review, written before the code, as
[the widget procedure](../../widgets/README.md) asks. Built on 2026-12-26 as Time to event 0.1.0, with Chart 0.41.0's
step curve; the lab check agrees (check 98), the MERS example's workflow is pinned, and parity covers 0.1.1 (both
2026-12-27).

## What was asked

TODO item 15 of 0.237, `data-1` of [the data types audit](../audits/data_types_audit.md): no step reads entry and exit
dates with an event, so nothing accumulates person-time or estimates survival with censoring, while Study design's
`C2.2` already tells a practitioner to use "person-time or survival methods". The practitioner, 2026-12-26, choosing
the scope: *"New Time to event step (Recommended)"*: one new widget giving person-time, a Kaplan–Meier curve with its
interval, the cumulative risk at a chosen day and a log-rank test between groups, and Chart gaining a step-curve form.

## The question it answers in the field

Mid-outbreak, deaths over cases understates how many cases will die, because the still-ill are counted as survivors.
The MERS Korea line list held as a worked example (`example-2015-mers-korea`) was cut on 16 June 2015: 162 cases, 19
recorded deaths, 11.7% crude. Time to event asks instead what share of cases had died by day 14 or 28 after onset,
counting each case only for the days it was followed. fepi-3 (0.236) already gives the proportion among outcomes known;
this gives the curve over time, which neither the crude nor that proportion shows.

## The design

**Input:** one table, one row per subject (a melted table is read back to one record per subject, as Rate does). The
practitioner names:

| Setting | What it is |
| --- | --- |
| Starts | a date column: when the subject's time begins (onset, enrolment, exposure) |
| Ends | a date column: when the event happened or follow-up stopped; optional where Follow-up ends is set |
| Event | a column, and which of its values mean the event happened (`Dead`) |
| Follow-up ends | a date: where a subject without the event has no end date, they are followed to here, then censored |
| Group by | optional: one curve per value, and the log-rank test between them |
| Risk at day | optional days: the cumulative risk read off the curve at each |

Time is whole days, end less start. A subject with the event and no end date has no time to the event: left out and
counted, never given the follow-up date. A subject whose end is before its start is left out and counted. An empty
start is left out and counted. Each count is said beside the result and flagged on the table, which is how Fieldwork
treats a quality problem: diagnosed, never refused.

**Output:** a table, one row per group and day at which something happened, as a survival table is printed: at risk,
events, censored, survival, its lower and upper 95% limits, and the cumulative risk. The receipt carries, per group:
subjects, events, person-days, the median time (or that it is not reached), the risk at each day asked, and the
log-rank chi-square, its degrees of freedom and p.

**The arithmetic, in the kernel** (`kernel/src/survival.rs`, with Rust tests), each choice that of Python's
`lifelines`, so the lab can hold it to that library at the same settings:

- Kaplan–Meier product limit over the distinct times; at a time with both, events are counted before censorings, so
  a subject censored that day is still at risk.
- Greenwood's variance; the interval is the exponential Greenwood (log(−log)) interval, lifelines' default. No interval
  where survival is 0 or 1.
- The median is the first time survival is 0.5 or below; "not reached" otherwise.
- The log-rank test between k groups is the full statistic, (O − E)ᵀ V⁻¹ (O − E) on k − 1 degrees of freedom with V the
  hypergeometric covariance, as `lifelines.statistics.multivariate_logrank_test`; for two groups that is
  `logrank_test`.
- Person-days are the sum of each subject's days.

## Admission review (D1–D10)

| | Answer |
| --- | --- |
| **D1** | **Primitive, on the palette.** Decomposed: a date difference (Derive a value), a filter (Select rows by value) and a count by group (Total within groups) give the pieces of person-time, but no arrangement of them gives a product-limit estimate: the risk set changes at each time, and censoring is the distinction that does not follow from the parts. Practitioners ask for it by name: "survival curve", "Kaplan–Meier", "time to death". |
| **D2** | Searched: Rate with a denominator (declares `person-time` as a unit but takes it given, never builds it from dates); Regression (Poisson with a log person-time offset, again given); Case series and Cases by period (count by date, no follow-up); Two-by-two's rate layout (units at risk given). None estimates survival or censors; Rate's person-time unit is the consumer of what this makes, not a duplicate. |
| **D3** | The distinctions and their enforcement: *censored is not survived* (the curve and the receipt; a limitation where a reader reads the curve's end as cure); *an event without a time is not censored* (run-time check: left out and counted, never given the follow-up date); *time is days from the stated start* (run-time check on the date form, through the column's declared form); *a log-rank p compares curves, it does not estimate a hazard ratio* (limitation, in the method sentence). |
| **D4** | One input port, `records: table`, output `table`. No new port type: a survival table is a table, and Chart reads it. Graph conditions (the columns exist, Follow-up ends is a date) are validation rules in `validateWorkflow`. |
| **D4a** | A block: one operation, not an assembly. |
| **D5** | The date form is the column's own, declared in Describe columns… (fepi-1), read rather than asked again. |
| **D6** | Traced: Tabular data (the MERS line list) → Time to event (onset to death, follow-up to 16 June 2015, by age class) → Chart (the step curve) and Table. To be built through the interface by a from-scratch test. |
| **D7** | "Time to event". The port is `records`, as Rate's. The output's columns say what they are: `at risk`, `events`, `censored`, `survival`, `lower 95%`, `upper 95%`, `cumulative risk`. |
| **D8** | Unit tests on the distinctions (an undated event left out, a censoring on an event day still at risk, a negative time left out) as well as the arithmetic; the lab check against lifelines with probes that must diverge. |
| **D8a** | Port cases: no table connected, a table missing a named column, an empty table after what is left out. |
| **D9** | Measured when built: the number of steps and settings to the 28-day risk on MERS, against the nothing it takes today, where it cannot be done. |
| **D10** | The MERS Korea example gains the workflow (D6). |

## What this does not establish

- That the MERS line list's censoring is uninformative, which Kaplan–Meier assumes: a case still in hospital on 16 June
  is not a random survivor. The receipt says it; the step cannot test it.
- Competing risks: recovery is not a competing event here, but where one exists, 1 − KM overstates the risk of the event
  of interest. Not built.
- Hazard ratios (Cox regression), time-varying exposures and left truncation (late entry). Not built.
- Nowcasting (`stat-7`'s other side). Not built.
- That agreement with lifelines makes the method suitable for a question: the lab says two implementations match.

## What would close it

The step built and released, the MERS workflow shipped with its from-scratch test, and the lab's check against
lifelines merged with its parity entry. Then the status becomes `tried`.

## Validation record

**2026-12-26, Chromium only, local.**

| Check | Result |
| --- | --- |
| `kernel/src/survival.rs`, Rust tests | 5 pass. Written with the code, so none was seen failing. |
| `tests/time-to-event.test.mjs` | 8 pass: survival, the exponential Greenwood interval and the two-group log-rank statistic worked by hand in the test; each of the six reasons a subject is left out; follow-up to a date; a group with no value; the table from day 0. |
| `tests/chart-band-steps.test.mjs` | 2 pass, failing before Chart 0.41.0: as steps, day 0 stays on the line and both layers step after; without steps, the band is drawn as before. |
| `tests/mers-time-to-event-from-scratch.browser.mjs` | 1 pass: the MERS line list from an empty canvas through Time to event and Chart, the preview's counts checked against the file's own. |

What the MERS run gave, onset to death, those alive followed to 16 June 2015, by sex: F 54 followed, 2 deaths, 770
person-days; M 73 followed, 5 deaths, 1,043 person-days; median not reached in either; risk by day 14 3.8% (95% 1% to
14.4%) and 6.1% (2.3% to 15.5%); log-rank chi-square 0.58 on 1 degree of freedom, p = 0.445. **35 of 162 were left
out: 27 with no onset, 8 who died with no date of death** (a ninth such death also has no onset). So 7 of the file's 19
deaths can be timed. This is the file's state, not the step's, and a reader of the curve has to be told it.

The test groups by sex, not by age class as D6 planned: age class has eight values, most with one or two deaths, and
the test checks the counts; it is not a choice for the example's workflow, which is still owed.

Found while building: Chart's Middle line and its range could not be set up on a table that arrives wide, since the
table's measure key is never offered as a column. Fixed in Chart 0.41.0: the low, middle and high are chosen from the
table's columns. Study design's `C2.2` said survival curves were run elsewhere; it names Time to event since 0.14.1.

**2026-12-26, lab check 98** ([validation-lab PR #43](https://github.com/fieldwork-app/validation-lab/pull/43), merged 2026-12-26; parity recorded at lab commit 6180056e),
CPython 3.13 with lifelines 0.30.3, fixture `time-to-event-001`: agrees on the MERS case, a made-up cohort of 25 in
three arms with ties, day-0 events and each reason to be left out, and the same with no groups and no follow-up date.
Survival within 2.2e-16 of lifelines', limits within 1.4e-15, the log-rank statistic and p equal to the last few
digits. Five planted errors caught.

**Found by the check:** a survival of exactly 0.5 (2/3 × 3/4, arm B on day 8) is 0.5000000000000001 in lifelines, so
its `median_survival_time_` is day 15; Fieldwork holds 0.5 and says day 8, which is the declared rule. The lab compares
the first day at or below 0.5 within 1e-12. A search the same day found it in Fieldwork
too: 12 subjects whose day-3 survival is exactly 1/2 (10/12 · 9/10 · 7/9 · 6/7), held as 0.5000000000000001, gave a
median of day 4. Time to event 0.1.1 reads one half within 1e-12 (the practitioner: *"OK yes then to median
tolerance"*), with a test that failed first; the case is in the fixture, and check 98 re-ran against 0.1.1
([validation-lab PR #44](https://github.com/fieldwork-app/validation-lab/pull/44), open): agrees on all four cases.

Still owed: parity moved to 0.1.1 once PR #44 is merged, and the MERS example's workflow, exported and pinned.

**2026-12-27, Chromium only, local: the MERS example's workflow, exported and pinned.** *How soon after onset did cases
die, and did it differ by sex?* is the example's twelfth workflow
([example-2015-mers-korea at a2acf21](https://github.com/digital-twin-ph/example-2015-mers-korea/commit/a2acf210ac2e1b376652abc5844c0b4e9cfaf65e)),
built through the interface by a second test in `tests/mers-time-to-event-from-scratch.browser.mjs` that opens the
pinned project, adds the workflow with each step named for its role and the chart titled, and exports it under `MERS_EXPORT`. 2 pass. The
first eleven workflows are unchanged, byte for byte. The preview gave the figures above again, unchanged by 0.1.1, since
neither median is reached. The workflow groups by sex, as the test did; D6's age class stays unchosen for the reason
above.

**2026-12-27: parity moved to 0.1.1.** [validation-lab PR #44](https://github.com/fieldwork-app/validation-lab/pull/44)
merged at lab commit 0d91048; `widgets/parity.json` covers Time to event 0.1.1 with four cases. The one-half case's
median is day 3 in both; the other three cases' medians, log-rank results and largest differences are identical to
the 0.1.0 run's. With the step released, the MERS workflow shipped with its test, and the lab's check merged with its
parity entry, the status is `tried`: Chromium only, and no practitioner has yet read the curve.

