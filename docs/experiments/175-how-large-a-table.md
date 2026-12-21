# 175 · How large a table: finding the limit rather than choosing it

_Created 2026-11-04 · Updated 2026-12-20_

**Status:** tried — tables moved to the dataset store (0.22.0); measured to 1,000,000 rows; caps set from the measurement (0.23.0); measured again on 0.235 on 2026-12-20, with the heap read and a slowed CPU.

## The task

The remote sensing plan for NYC ([research note](../research/eo-stac-nyc-architecture-and-plan-2026-11-04.md)) needs a
table of seven measures over 3,653 days, 25,571 rows; Fieldwork caps a table at 20,000. The practitioner, 2026-11-04:
*"That means we have to increase the cap"*, *"We need to move tables to IndexedDB"*, and *"That is why this is a DE
project. It's not about limits. It's about discovering what those are."*

So this does not choose a new number. It removes what made the old one necessary, then measures where the
application stops coping, and the cap follows from that.

## What held the cap: rows stored inside the saved workflow

A Table input kept its rows in its parameters, and the workflow is saved to the browser's local storage, about 5 MB
for everything. Every other input's data was already kept once in the dataset store (IndexedDB) by digest, with the
workflow holding a reference (`dataRef`); Table input never was. The same day, NYC's 92-column wide read failed to
save for this reason.

**Done:** a table's rows are now kept in the dataset store under a content key, `table-<rows>-<64-bit hash>`, set on
every save. The key is synchronous because a save is; it is recomputed every save rather than cached by object, since a
table edited in place would otherwise keep a key that no longer describes it. A fetched table with no rows on the device
has nothing to keep and no reference. Exports are unchanged: they carry the table inline, as before.

| Date | Check | Result |
| --- | --- | --- |
| 2026-11-04 | `tests/table-in-dataset-store.browser.mjs`, Chromium | 5,000 rows: the saved workflow holds `table-5000-…` and no rows, under 20 KB; after a reload the table is whole and runs |
| 2026-11-04 | `tests/measure-table-size.browser.mjs`, Chromium, lifted build | 25,571 to 1,000,000 rows; the table above |
| 2026-11-04 | the same, `MEASURE_ROWS=250000`, on the 0.23.0 build with the caps set | every step completed; panel chart 26 s |

## What was measured

`tests/measure-table-size.browser.mjs`, skipped unless `MEASURE_ROWS` is set, against a local build with every row
ceiling lifted. Two tables at each size: a long one (date, variable, site, value; seven variables a day) and a wide one
for the regression (date, site, o3, tmean, stratum, holiday, count). Each step is run on its own and timed from the
click to the page saying it is done. Chromium, on the development Mac, 2026-11-04. Times in seconds.

| Step | 25,571 | 100,000 | 250,000 | 500,000 | 1,000,000 |
| --- | --- | --- | --- | --- | --- |
| Import long: read, save | 0.06, 0.25 | 0.20, 0.87 | 0.43, 2.3 | 0.82, 4.8 | 1.7, 10.7 |
| Import wide: read, save | 0.19, 0.30 | 0.69, 1.2 | 1.1–1.8, 2.8 | 3.9, 5.7 | 10.4, 13.2 |
| Reload, both tables back whole | 0.9 | 3.1 | 7.5–7.9 | 12.9 | 17.6, then the page did not answer a click within 15 s |
| Whole table to a table | 0.9 | 3.3 | 8.3–8.5 | 27.3 | 36.5 |
| Select a date range | 0.2 | 0.6 | 1.5 | 10.9 | 17.5 |
| Panel chart, every row | 2.7 | 10.3 | 26.0–31.7 | 52, then the page did not answer a click within 15 s | **the tab crashed** |
| Inspector, the dates listed | 0.15 | 0.44 | 1.0 | 3.0 | not reached |
| Poisson regression, strata, HAC | 0.23 | 0.79 | 2.0–2.1 | the page did not answer a click within 15 s | not reached |
| Export (file size) | 0.4 MB | 1.7 MB | 4.3 MB | 8.5 MB | not reached |

The saved workflow was 1.3 KB at every size: the rows were in the dataset store, as intended.

**The first failure is the tab crashing at 1,000,000 rows** while drawing the panel chart. At 500,000 the page stopped
answering for over 15 s twice. At 250,000 every step completed; the slowest is the panel chart, about 30 s.

### Caps set from it (0.23.0)

| Cap | Was | Now | Basis |
| --- | --- | --- | --- |
| Table rows (`MAX_TABLE_ROWS`) | 20,000 | 250,000 | the largest size at which every step completed |
| Regression kernel rows (`MAX_ROWS`, Rust) | 20,000 | 250,000 | the same; 2 s at 250,000 |
| Panel points (`PANEL_POINT_LIMIT`) | 20,000 | 250,000 | the table's limit, so a table that can be read can be drawn |
| Table file (`MAX_TABLE_FILE_BYTES`) | 5 MB | 40 MB | rows, not bytes, are where it stopped; a 42 MB file read in 10 s |

All four are in `widgets/caps.json` and the ontology as `measured` discovery caps.

### Found on the way

- **A second 5 MB ceiling, in the CSV reader** (`parseCSV`), separate from the dialog's file check and never listed. It
  refused the 250,000-row file as "CSV exceeds the 5 MB prototype limit." The reader now takes the caller's limit.
- **The kernel's stratum buffer started filled with a marker value**, so the compiler wrote the whole buffer into the
  binary: 80 KB at 20,000 rows, and it would have been 1 MB at 250,000. `glm_reset` marks every row it uses, so the
  starting value never mattered; it now starts at zero, and the kernel is 37 KB, down from 117 KB.
- **The measuring harness was wrong four times before it measured anything**: a wait that matched a hidden alert, a row
  count written with a comma, a chart looked for before its tab was opened, and test data whose dates repeated within a
  panel — which the panel chart correctly refused. Each cost a 10-minute timeout before the step timeouts were made
  short while the harness was being written.

## Practitioner observation, written before the result

Whether a practitioner meeting a slow step reads it as the application failing or as the data being large, and whether
the message they get says which.

## What this does not establish

- That a table of 250,000 rows is usable in every widget. The measurements cover the steps the NYC plan uses.
- WebKit, Edge on another machine, or a computer with less memory. One Chromium run on one Mac; memory was not
  measured, because Chromium's reported heap did not change between sizes and is not a usable reading.
- A wide file with many columns: the wide table here had seven. NYC's 92-column read is a different shape.
- Whether 30 seconds for a chart is acceptable. That is the practitioner observation above, not something a timing
  can answer.

## A table saved before its rows were kept, found 2026-11-08

`table-in-dataset-store.browser.mjs` failed on CI's Chromium in two of three runs on main (0.60.0 and 0.62.0) and
passed in every local gate. A reload straight after *Save* found no table step. The cause was in the application,
not the test: *Save* put the rows in the in-memory cache and started their write to IndexedDB without waiting, so the
saved workflow already held only a reference to them. A reload, or a closed tab, before the write committed left that
reference pointing at nothing. Every other input waited for its data to be kept (`keepDataset`) before the step
pointed at it; Tabular data did not. It does now (0.63.0): *Save* closes once the rows are written. Found by reading
the CI failure rather than re-running it.

## Measured again, 2026-12-20 (0.235, commit `efaaf36c`)

Asked by the practitioner when Measure distance's every point to every candidate (0.14.0) was found to make tables past
the table limit: *"The decision should be how much can we safely tolerate in a typical setting?"*, then *"Did we test
the 250k table limit?"* The answer was once, on 0.23, in this experiment. So it was run again on today's build, in a
separate copy with the row ceilings lifted to 1,000,000 (`MAX_TABLE_ROWS`, `PANEL_POINT_LIMIT`, `POINT_LIMIT` and the
kernel's `MAX_ROWS`) and the file limit to 200 MB. Two things were added to the harness: the heap read through the
DevTools protocol (`Performance.getMetrics`), which moves with size where `performance.memory` did not, with
`MEASURE_GC` collecting garbage before each reading; and `MEASURE_SLOW`, which slows Chromium's CPU by that factor to
stand in for an ordinary laptop's speed. Chromium, on the development Mac (14 cores, 38 GB), one run at each size.
Times in seconds. **This first table was taken with Playwright's trace recorder on and overstates every step; it is
corrected below, the same day, with the recorder off.**

| Step | 100,000, CPU 4x slower | 250,000 | 250,000, CPU 4x slower | 500,000 | 500,000, CPU 4x slower | 1,000,000 |
| --- | --- | --- | --- | --- | --- | --- |
| Import long: read, save | 2.0, 0.8 | 1.0, 0.4 | 3.9, 1.6 | 1.8, 0.7 | 7.3, 3.1 | 3.5, 1.4 |
| Import wide: read, save | 3.4, 1.7 | 2.0–2.2, 0.9 | 8.1, 3.8 | 1.5–1.6, 1.8 | 6.0, 7.7 | 3.2, 3.6 |
| Reload, both tables back whole | 2.2 | 1.3–1.4 | 5.3 | 2.4–2.6 | 10.6 | 4.7 |
| Whole table to a table | 2.7 | 1.6 | 6.6 | 3.1–3.2 | 13.3 | 11.2 |
| Select a date range | 1.6 | 1.0–1.2 | 4.4 | 2.0–2.1 | 8.7 | **no answer within 120 s** |
| Panel chart, every row | 33.0 | 22.0–23.8 | **the page froze**: no answer to a click within 15 s, after 56 s | **375–392**, then the page did not load the next step within 30 s | **the page froze**, after 62 s | **no answer to a click** |
| Inspector, the dates listed | 2.4 | 1.5 | 5.8 | not reached | 11.3 | not reached |
| Poisson regression, strata, HAC | 2.6 | 1.6–1.7 | 6.7 | not reached | 13.7 | not reached |
| Export (file size) | 1.2 (1.7 MB) | 0.8–0.9 (4.3 MB) | 3.0 (4.3 MB) | not reached | 6.3 (8.5 MB) | not reached |

At 500,000 at full speed the run stopped at the panel chart, so the steps after it were not reached; on the slowed CPU
the chart froze the page and the steps after it ran once it answered again.

**The heap at 250,000**, with garbage collected before each reading: 76 MB after reading the long file, 341 MB after
saving the wide one, 755 MB at the most, while the panel chart was drawn, and 244 MB at the end. Without collecting,
the same run read 2,375 MB by the end: what was not yet collected, not what was held. Chromium's ceiling for the tab
here is 3,760 MB.

**Measure distance's every point to every candidate**, run in the application, made 250,000 pairs in 1.0 s and Chart's
heat map drew them in 1.0 s (4.1 s and 7.4 s with the CPU 4x slower), the heap at 340-370 MB; 1,000,000 pairs in 2.1 s,
which Chart refused at its 250,000 points, and which Table showed in a page of rows; 4,000,000 in 8.4 s, 1.3 GB, and
9,000,000 in 20.5 s, 2.6 GB. Every point to every candidate does not apply the table limit: every other way a table is
made does.

### Corrected the same day: the trace recorder, not the chart

Asked to investigate why the panel chart was slow (the practitioner: *"For slow chart we have to investigate"*), its
code was timed on its own in the page: at 250,000 rows the summary took 0.15 s, the Vega-Lite specification 0.04 s and
the drawing 0.67 s. In the application it took 1.5 s to run and about 2 s to draw. Inside the harness, a CPU profile
put 10.7 s of the drawing's 17.7 s in `captureSnapshot`, Playwright's trace recorder, which copies the whole page at
every action. `playwright.config.mjs` has `trace: 'retain-on-failure'` since 2026-10-06: every test is recorded and
the trace kept only on failure, so every measurement in this experiment, November's included, carried that cost. The
harness now turns tracing off itself (`test.use({trace:'off'})`).

The same measurement with the recorder off, garbage collected before each heap reading. Times in seconds.

| Step | 250,000 | 250,000, CPU 4x slower | 500,000 | 500,000, CPU 4x slower | 1,000,000 |
| --- | --- | --- | --- | --- | --- |
| Import long: read, save | 0.9, 0.4 | 3.4, 1.5 | 1.7, 0.7 | 6.5, 2.8 | 3.4, 1.4 |
| Import wide: read, save | 1.9, 0.9 | 7.4, 3.4 | 1.5, 1.7 | 5.7, 7.5 | 3.1, 3.5 |
| Reload, both tables back whole | 1.3 | 4.9 | 2.5 | 9.8 | 4.5 |
| Whole table to a table | 1.6 | 6.0 | 3.2 | 12.6 | 10.5 |
| Select a date range | 1.1 | 4.0 | 5.7 | 8.3 | 11.6 |
| Panel chart, every row | **5.0** | **19.6** | 10.2 | **the page froze**: no answer to a click within 15 s | 26.3 |
| Inspector, the dates listed | 0.8 | 2.7 | 1.4 | 5.6 | 2.8 |
| Poisson regression, strata, HAC | 1.5 | 6.2 | 3.1 | 12.7 | 10.7 |
| Export (file size) | 0.8 (4.3 MB) | 3.0 (4.3 MB) | 1.6 (8.5 MB) | 6.5 (8.5 MB) | 3.0 (17.0 MB) |
| Heap at the most | 518 MB | 515 MB | 1,016 MB | 650 MB | 2,022 MB |

### What it shows

- **250,000 holds on both speeds, with the recorder off**: every step completes, the slowest the panel chart at 5.0 s,
  and 19.6 s with the CPU 4x slower. The table limit and the panel limit stand.
- **The first step to fail is the panel chart at 500,000 with the CPU 4x slower**, which froze the page. At full speed
  this Mac completes every step at 1,000,000, the panel chart in 26 s, with the heap at 2.0 GB of a 3.76 GB ceiling: a
  fast computer can take more, an ordinary one not twice as much.
- **The panel chart is the slowest step, but not by the margin first measured**: 5.0 s at 250,000 against 1.6 s for a
  whole table to a table. Its own code takes under 1 s; what the rest of the run does with a chart's input is not yet
  profiled with the recorder off.
- **What the earlier tables said about the brink was the recorder's cost**: the panel chart's 22-24 s at 250,000 and
  six minutes at 500,000, the freeze at 250,000 slowed, and in November the tab crashing at 1,000,000.

### What this does not establish

- WebKit, or a computer with less memory: a slowed CPU stands in for a slower computer, not a smaller one.
- One run at each size; the times at 250,000 and 500,000 at full speed were each run twice and are given as ranges.
- Where the panel chart's remaining 4 s at 250,000 goes, outside its own code.
- Whether November's caps would have been set higher with the recorder off: its measurements carried the same cost.
- Whether a practitioner would wait 33 s for a chart, which is this experiment's practitioner observation.
