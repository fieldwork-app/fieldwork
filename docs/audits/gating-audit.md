# Audit — the release gate

_Created 2026-11-19 · Updated 2026-12-20_

Asked by the practitioner on 2026-11-19, while gate 219 ran: *"Why does gate 219 take that long?"*, then *"Maybe
conditional gates, where things will likely fail given the updates?"*, and, on the proposal to write it up as an
experiment: *"Not an experiment. This is an audit of gating."*

The evidence is the logs of gates 182 to 218 (37 gates, 2026-11-15 to 2026-11-19) and the commits between them. Each
failure was traced to the change that ended it. Nothing was run to produce it.

## How long a gate takes, and where

A gate builds, runs the validators and unit tests (about 7 minutes), then every browser test on Chromium, one at a
time. Gate 218: 557 tests in 223 files, 38.1 minutes of browser time.

| What | Time | Share |
| --- | --- | --- |
| The nine from-scratch tests, each building an example by following its manual | 15.8 min (Brazil alone 7.5) | 41% |
| The accessibility scan | 5.1 min | 13% |
| The other 213 files | 17.2 min | 45% |

The files run in name order, so the slowest come first and a gate looks stalled for its first quarter hour: about 30
tests in 15 minutes, then 200 in the next 10.

## What the gate caught

Of 37 gates, 16 failed.

| Kind | Gates | What |
| --- | --- | --- |
| **Real defects in the code** | 189, 196, 213, 215 (one of its three) | A CHANGELOG paragraph where a bullet belonged; the georeferencing pane not reachable by keyboard; a vendored licence file with no date stamp; a map's PNG export broken by an invalid XML attribute |
| A test made wrong by an intended change | 183, 187 | Fixed in the test |
| A test catching a passing moment | 199 | A toast measured mid-fade; fixed in the test |
| **A live service** | 193, 198, 208, 209, 210, 215, 216, 217 | Sentinel-5P files (5) and geoBoundaries downloads (3), slow or refused |
| The machine | 186, 212 | A new dependency not yet in the shared `node_modules` |

**No from-scratch test caught a code defect in this window.** Every time one failed, it was a live boundary
download. The accessibility scan caught one (196).

## Conditional gating, replayed over 32 releases

**The proposal:** run build, validators, unit tests and the quick browser tests always. Run a from-scratch test only
when the change touches its example, its manual or the code of a widget its manual adds. Run the accessibility scan
only when styles or dialog markup change. Shared files force the full gate, and there is a full gate at least once a
day.

| Rule | Full gates, of 32 | Saved per gate |
| --- | --- | --- |
| As proposed | 27 | 2.3 min |
| A `package.json` change that is only the version bump does not count | 22 | 3.9 min |
| … and a `build.mjs` change that only adds a module does not count | 20 | 5.0 min |
| … and `src/app.ts` is not a shared file | 5 full, but the same tests still run | 5.0 min |

**Why it saves so little.** `src/app.ts` (11,024 lines) changed in 18 of the 32 releases. Each widget's release names
its code files, and 34 of 72 widgets name `app.ts` and 66 name `core.ts`. Every from-scratch test uses some of those
widgets. So a rule that reads which files changed cannot tell the tests apart.

**What it would have missed.** As proposed, nothing. With the two refinements, gate 196's defect would have been
missed. That release made the accessibility scan stricter, which exposed a fault in a file that had not changed. So a
test must always run when its own file or its helpers change.

## A gap the gate cannot see

**The Brazil example was published on 2026-11-07 holding the satellite search its from-scratch test makes up**
(`MOD11A2.p0.fixture` and on). An export had been saved from a run whose Planetary Computer answers were stubbed.
Every gate passed for twelve days: the test that would have shown it reads only the stub. The practitioner found it
on 2026-11-19, running the published example.

| Test | Stubs | Can export | Guarded |
| --- | --- | --- | --- |
| Brazil from scratch | Planetary Computer MODIS, unless `BRAZIL_SATELLITE_LIVE` | `BRAZIL_EXPORT` | From 0.151.1 |
| NYC from scratch | Sentinel-5P, unless `SATELLITE_LIVE`; Zenodo from a local copy | `NYC_EXPORT` | From 0.151.1. Its published project is clean |
| Nigeria from scratch | the PMTiles archive, unless `NIGERIA_REAL_TILES` | `NIGERIA_EXPORT` | From 0.151.1 |
| Sea level from scratch | the geoid grid, only when not exporting | `SEA_LEVEL_EXPORT` | Already |
| Sierra Leone from scratch | GRID3 facilities, from a recorded copy | `SIERRA_LEONE_EXPORT` | A recorded copy, not made up; it can go stale |
| Every browser test | OpenStreetMap tiles, answered blank | the exports above | Not checked whether a blank tile can reach an export |

From 0.151.1 a unit test reads every example checked out beside Fieldwork and fails on any address or name a stub
writes.

## What the evidence supports

1. **Conditional gating by changed files is not worth adopting now.** It saves about 5 minutes in 38, and only by
   rules that would have missed one of the four real defects unless patched.
2. **Most failures were live services, not code.** Seven of the ten environmental failures were Sentinel-5P or
   geoBoundaries. Answering them from recorded copies in the gate, as Sierra Leone's facilities already are, and
   checking the live services separately would remove most red gates that mean nothing.
3. **A published example needs a check the gate does not give.** Each example's own services, read live once a day,
   would have found the Brazil example on 2026-11-08 instead of 2026-11-19.
4. **Saving real time needs finer coverage than files.** Either record which functions each slow test runs, from a
   coverage run, or move the code they share (the Notes, the publication and the static figures, which most often
   changed) out of `app.ts` into modules a widget can name.

## Decided

- **`app.ts` is split opportunistically** (the practitioner, 2026-11-19: *"We can be opportunistic again with app.ts like
  we did with widgets."*). When a widget is touched, its Inspector branch, its Configure… opener and their helpers move
  to the widget's own module in the same pass, as its move to the standard Inspector already does, and its release
  stops listing `app.ts`. No refactoring campaign of its own. Measured from 2026-11-19: `app.ts` 11,024 lines, of which
  `renderInspector` 2,172; 34 of 72 widgets list `app.ts`.

## Measured: browser tests in parallel, 2026-11-19

The practitioner: speeding up the gate is a priority. Nothing recorded why the browser tests ran one at a time on a
14-core machine with 36 GB, so the number of files run at once was measured on the full Chromium suite (557 tests),
outside any gate, at 0.151.2 in development:

| Workers | Time | Passed | Failed | Load |
| --- | --- | --- | --- | --- |
| 1 (gate 220) | 46.6 min | 551 | 0 | |
| **4** | **13.1 min** | 551 | 1, a release note not yet regenerated, fails alone too | about 13 on 14 cores |
| 8 | 14.4 min | 551 | 1, `recovery-urls`, which passes at 1 and 4 | |

**Decided: the gate runs 4 at a time** (`scripts/gate.sh`, `FIELDWORK_WORKERS`, default 4; `playwright.config.mjs`
keeps 1 for a run by hand unless set). The limit was found, not chosen: past 4 the cores are saturated, it is slower,
and a test starts to fail beside the others. **Not established:** whether 5 or 6 is faster still.

**The first gate at 4 (gate 221) failed on `recovery-urls`**, the test that had failed at 8: its browser tests took
13.2 minutes, 551 passed. The cause was a race in the test, not load on the application: after the cleanup address,
the page goes to "/", and the application then opens its default example and rewrites the address; the test waited
to catch "/", which a busier machine passes by. It now checks that the cleanup address is gone and the application has
started again: 16 of 16 at 4 workers, Chromium and WebKit. Running in parallel did not cause the fault; it exposed one.

## Decided 2026-11-19, after gates 223 and 224

Both gates failed only on live downloads (Brazil's 65.7 MB of boundaries from geoBoundaries, at about 33 KB/s; the
South London example from GitHub), and `validate:sentence-numbers` spent about 25 minutes reading satellite files from
Planetary Computer: it says *"Nothing else is fetched"*, but it held 27 connections to Azure. Not counted above.

- **Recorded copies in the gate** (the practitioner: *"Agree with 1 and 2"*): Sentinel-5P, Planetary Computer,
  geoBoundaries and the examples' files answered from recorded copies, as Sierra Leone's facilities already are.
- **The from-scratch tests on several workers**, measured as the browser tests were.
- **The live services checked in the cloud, not in the gate.** First proposed nightly on the Mac, at midnight and
  after any running gate (*"Live check should be done at mignight"*; *"if there's no gate running at midnight,
  otherwise it waits"*); then only on changes that touch them (*"only when we touch satellite or raster facing
  updates"*); then on GitHub (*"Can we do those checks instead on the cloud on GitHub?"*). Settled: a workflow of its
  own, run on a push that touches code reading an outside service and weekly on Sunday at midnight in New York, since
  services change with no change of ours; a failure opens an issue and never blocks a release. The rule against
  editing `.github/workflows` is lifted for this one file (*"Let's override #1. I will update token permissions."*).
- **Conditional gating by coverage is not pursued.** Moving widgets out of `app.ts` makes rules by file finer at no
  cost; it is measured again after the three changes above.

## Built 2026-11-20: the live services checked weekly on GitHub

Found first: the verify job in `.github/workflows/pages.yml` has no recorded copies, since they are kept beside this
repository and not in it. Every push has therefore been checked against the live services all along; only the local
gate is answered from copies. What was missing was a check when nothing is pushed, and a record when one fails.

`.github/workflows/live-check.yml` runs the browser tests in Chromium against the live services (`FIELDWORK_LIVE=1`),
weekly on Sunday at 05:00 UTC and on demand, with the pinned repositories placed beside this one as verify places them.
A failure opens an issue titled *Live services check failed*, or adds to the open one, listing the failed tests and
linking the run; it never blocks a release. It does not run on a push, which verify already covers.

**Not established:** that the weekly run passes; it has not run yet. Whether two workers fit a shared runner's time.

## Measured 2026-11-20: what a gate asks of the outside world

Every request leaving this computer during the Chromium browser suite (572 tests, four at a time) and
`validate:sentence-numbers` was logged, with `FIELDWORK_NETLOG` naming a file (`tests/fixtures.mjs`,
`scripts/sentence-numbers.mjs`).

| Where | Requests | From |
| --- | --- | --- |
| Planetary Computer's storage (MODIS land surface temperature) | 27,728 | `validate:sentence-numbers` |
| Planetary Computer's catalogue | 9 | `validate:sentence-numbers` |
| OpenFreeMap tiles | 17 | 3 basemap tests |
| Overpass, three servers | 6 | 1 accessibility scan |
| GitHub, raw files | 3 | 2 accessibility scans |

The browser suite is nearly self-contained already; the sentence check was the gate's outside dependency, and 5 min
38 s of its time.

**Decided by the practitioner, the same day:** the gate leaves the workflows that search a satellite catalog to the
weekly live check, which runs the sentence check with `FIELDWORK_LIVE=1`. Four are left: NYC's NO₂ and Brazil's three
temperature workflows. The gate's sentence check then took 21 s and made no outside request. Recording Planetary
Computer's answers was the alternative, not taken: hundreds of MB, unmeasured.

**Not established:** that the four pass in the weekly check before it has run; whether the 26 remaining outside
requests in the browser suite ever fail a gate.

## Replayed 2026-11-22, after the Inspector move

Asked by the practitioner on 2026-11-22: replay the rules over every release since 2026-11-19, once batches C to E of
the Inspector move were done. The replay covers 24 releases, 0.151.0 to 0.170.0. Each release's changed files were
compared with the release before it. A widget's files were read from **its release record at that commit**, not from
today's, which closes one of the gaps listed below. A from-scratch test was taken to use a widget when the widget's
type appears in the test file or in its example repository's JSON. Times are from the last gate (0.170.0, 620 tests).
At that gate the twelve from-scratch tests took 19.8 minutes of browser time, Brazil 8.8 of it. The accessibility scan
took 6.0 minutes.

The proposal was refined first, as the audit had suggested. A version-only change to `package.json` or
`package-lock.json` does not count. Neither does a change to `build.mjs` that only adds a module to its list.

| Rule | Full gates, of 24 | Saved per gate, browser time | At 4 workers, wall time |
| --- | --- | --- | --- |
| `src/app.ts` a shared file | 24 | 0 | 0 |
| `src/app.ts` not shared: each test runs when its widgets' files change | 23 | 1.7 min | about 25 s |
| … and `src/core.ts` not counted | 23 | 1.9 min | about 30 s |
| … and `src/types.ts` and `styles.css` not counted | 23 | 2.1 min | about 30 s |

**Why it still saves so little.** The Inspector move cut the widgets naming `app.ts` from 34 of 72 to 29 of 73. In
the same window, 67 widgets name `core.ts`. Two other things outweigh both:

- **Releases are batched.** One release, one gate: a release changed from 63 to 400 files, about 200 on average.
- **The shared modules now carry the load.** The standard Inspector moved code into a few modules that many widgets
  name. After `styles.css` and `core.ts`, the files that most often decided a test should run were
  `src/data-table-ui.ts`, the census tables' catalogue, `src/types.ts`, `src/config-dialog.ts` and
  `src/catchment-map.ts`.

Only one release, 0.165.0, would have skipped most from-scratch tests (11 of 12).

**What it would have missed: nothing.** Four gates in the window failed because a from-scratch test found a fault:

- **228:** five manuals quoted a label that had changed.
- **242:** the rulesets example ran into the new arriving-columns check.
- **251:** the rulesets and sea-level manuals still said Save Edits.
- **254:** Brazil's manual kept a key that Relate had proposed; this one was a defect in the code.

In every case the rules would still have run the test that found it. The accessibility scan would have run at 23 of
the 24 releases.

**Item 5, checked.**

- **Recorded copies are in the gate.** geoBoundaries is answered from `../fieldwork-recorded` (`tests/recorded-copies.mjs`).
- **The from-scratch tests share the gate's four workers.** The browser part of the last gate took 14.1 minutes,
  against 38 at gate 218. Its floor is Brazil's 8.8 minutes, one test on one worker.

**What the evidence supports.** Conditional gating by changed files is still not worth adopting. With releases batched
and the standard Inspector's shared modules, a rule by file saves under a minute of a 14-minute gate. The next saving
is in Brazil's test: at 8.8 minutes it sets the floor of a 14-minute gate.

## CI's verify, 2026-11-18 to 2026-11-23

CI's verify runs each browser on its own shared runner, one test file at a time (`FIELDWORK_WORKERS` is not set in
`.github/workflows/pages.yml`), with a limit of 75 minutes.

| Browser | Successful runs | Median by day | Longest | Stopped at the limit |
| --- | --- | --- | --- | --- |
| Chromium | 27 | 46 to 61 min | 70 min | 1 |
| WebKit | 14 | 52 to 62 min | 74 min | 2 |

No steady rise shows in five days. The margin is the problem: a successful WebKit run comes within 1 to 27 minutes of
the limit, and three runs reached it.

**0.170.0's WebKit verify failed** on `hagelloch-who-infected-whom` (run 45090224607). Locally it failed 1 time in 4.
The test reloaded and opened Configure… before the page was ready. Once it waited, WebKit's service worker refused the
reasoning worker "due to access control checks", as in `relate-proposed-keys`. The fix is the same as there: wait for
`html[data-ready]` and block service workers. After the fix it passed 20 of 20 on WebKit and 20 of 20 on Chromium.

**Measured 2026-11-23, the first run at two workers (0.170.1, run 45103751148):** Chromium's verify took 34 minutes and
passed. WebKit's took 68 and failed 17 tests: 9 were WebKit's service worker refusing `reasoning-worker.js` "due to
access control checks", the error seen in single tests before, and the rest page errors and timeouts of the same run.
WebKit is set back to one worker; Chromium stays at two.

**0.171.0 (run 45113294353):** Chromium at two workers 36 minutes, WebKit at one 58. Both failed only on tests of their
own making, fixed in 0.171.1: the line layer's tests wrote pictures to a local folder, and a quick drag counted as a hold
on a loaded runner. No WebKit test failed on the service worker at one worker.

**Not established:**

- Why WebKit's service worker refuses the reasoning worker, and whether Safari users meet it outside tests.
- Whether the workflow edit that two workers need is wanted: `pages.yml` is not the one workflow that may be edited.
- That a file-to-widget map read from release records is complete: a widget whose record leaves out a file would be
  skipped silently, as before.

## Measured 2026-12-04: the checks at once

The practitioner, 2026-12-03: *"How can we make the gate more efficient?"*, then *"Yes to 1-3"*: (1) the validators run
at once, (2) Brazil dengue from scratch profiled, (3) 5 and 6 workers tried. This is (1).

**Before**, on the 14-core machine, the 37 checks between the build and the browser tests, one after another: 139 s.
Three took 127 s of it: `validate:sentence-numbers` 56 s, the unit tests 46 s, `validate:fixtures` 25 s. The other 34
took 12 s together, most of each the start of a Node process.

**What changed.** `scripts/run-checks.mjs` runs the checks `check` and `check:fast` name, as many at once as the machine
has processors, the three slow ones first, each as package.json spells it without npm's start-up. A failure shows that
check's whole output; every check runs to its end, so one failure does not hide another. Read first: none of the 37
writes a file in check mode (each script that can write does so only under `--write`, and the fixtures only without
`--dry-run`). `validate:parity -- --quiet` became `validate:parity:quiet`, a named script.

**After**, the same 37: **71 s**, 186 s of their times added up, since they share the processors. `check:fast` (34
checks) ran end to end in 51.5 s, its checks in 48 s. The gate now waits for `validate:sentence-numbers` alone, and
within it for three workflows, each run twice: syndromic surveillance's NSSP syndromes matched to each visit (16.6 s),
its norovirus definition (8.6 s) and the open-access example (8.0 s). Making those faster is work on Fieldwork itself,
and shortens a practitioner's run as well as the gate.

**Seen on the way, not changed:** 17 of the workflows `validate:sentence-numbers` reads are not run, and so not checked.
Some are expected (the blank canvas, a map image only a person can choose); others are not: Oswego's and Sierra Leone's
"Who fell ill?" and "Who were the cases?" stop on a column their table does not have, and two workflows stop because
Node has no store for a PDF reference.

## Measured 2026-12-04: Brazil dengue from scratch, step by step

The second of the three. `FIELDWORK_STEP_TIMES` (tests/manual-runner.mjs) writes each manual step's milliseconds; run
alone in Chromium, the test's 861 steps took 383 s. The runs themselves, 15 of them, took 31 s; connecting 117 s
(85 connections, each after a Tidy and a fixed 400 ms wait), clicks 92 s, fills 62 s. One workflow of six, *Across
sixteen years*, took 238 s, and in it a click or a fill grew from under half a second at its start to two at its end.

The slow steps were in Relate's dialog: each **+ Add a shift** and each shift's value, 2 to 4 s. The dialog plans the
join again on every change, and planned every shift again each time. That is Fieldwork's cost, not the test's: a
practitioner typing those values waits the same. Now each shift is planned once for the same two tables and request
and read back after (`relateAtShifts`, src/relate-table.ts; tests/relate-shifts-kept.test.mjs checks that what is read
back is what planning again gives). After, the same run: the 29 shift clicks and fills 31.0 s against 74.1 s (mean
1.1 s against 2.6 s); the test's steps 348 s against 383 s, the test 5.9 minutes against 6.5.

**Left:** a shift change still takes about a second, the rest of the dialog's redraw over sixteen years of rows; and
the 400 ms wait in each of the 85 connections, 34 s of the test, which a wait for the tidied canvas could replace.

## Measured 2026-12-04: four, five and six workers

The third of the three. The full Chromium suite, 794 tests passed and 17 skipped, on the same build, one run each, on the
14-core machine with nothing else running:

| Workers | Time | Failed |
| --- | --- | --- |
| 4 | 15.4 min | 0 |
| 5 | 13.6 min | 0 |
| 6 | 12.9 min | 0 |

Six saved 2.5 minutes of the browser tests, 16%, with no test failing for running beside another; 8 had been too
many on 2026-11-19 (one failure). One run of each says nothing about how often six would fail where four would not.

**Decided 2026-12-04:** the practitioner chose six, `scripts/gate.sh`'s default now; a test that fails only at six
sends it back to four, recorded here.

## Measured 2026-12-17: what a gate costs, and how often it goes red by itself

TODO item 11, raised because two gates went red in one session from parallel load, each on a different test and each
passing clean on re-run. Measured rather than estimated: **39 gate logs kept in this session's scratchpad**, of which 32
record a browser-suite summary, and the JUnit report of the 12:30 run, which times all 1,016 tests individually.

### Where the time goes

| | |
| --- | --- |
| Browser suite, wall clock | **16.4 to 17.1 min**, 25 runs between 2026-12-16 and 2026-12-17 (993 to 999 tests) |
| Browser test time, summed | **87.9 min** over 435 files, 1,016 tests |
| Longest single file | **8.7 min** — `a11y-scan.browser.mjs`, 9 tests on one worker |
| Longest single test | **7.9 min** — `brazil-dengue-from-scratch`, one test |
| The three heaviest files | **22.6 of the 87.9 minutes, 26%**, and two of the three are a single test |

`fullyParallel` is `false`, so **a file is the unit a worker takes**, start to finish. Scheduling the 435 files
longest-first, which is what Playwright does:

| Workers | Perfectly split | Packed longest-first | Observed |
| --- | --- | --- | --- |
| 4 | 22.0 min | 22.0 min | |
| 5 | 17.6 min | 17.6 min | |
| 6 | 14.7 min | 14.7 min | 16.5 min |
| 8 | 11.0 min | 11.0 min | |
| 10 | 8.8 min | 8.8 min | |
| 12 | 7.3 min | **8.7 min** | |
| 16 | 5.5 min | **8.7 min** | |

**Two findings, both discovered and neither chosen** ([[limits-are-discovered]]):

1. **The packing is not the problem.** Up to ten workers the longest-first schedule reaches the perfect split exactly,
   so no reordering of files can save anything. The 1.8 minutes between the 14.7-minute bound and the 16.5 observed is
   fixed overhead — per-worker server and browser startup — about 12%.
2. **Parallelism runs out at about eleven workers.** Past that the longest file binds and the suite cannot finish in
   under **8.7 minutes** however many cores are thrown at it. That is the measured ceiling of this approach, not a
   number anybody picked. Going below it would mean splitting `a11y-scan`, `brazil-dengue-from-scratch` and
   `sea-level-from-scratch`, each of which is one long walk through a worked example on purpose.

### How often a gate goes red by itself

Of the **32 runs with a recorded result, 8 were red on a single browser test**, and in every case the named test
passed on the next run with no change to the code in between. **Seven of the eight were flakes; the eighth was a
defect, and this audit got it wrong first.** The 2026-12-12 red on `a11y-scan-recent-widgets` is listed below as a
flake because that is what it looked like; the same scan failed again on the gate of `012d7aa0`, hours after this
section was drafted, with `scrollable-region-focusable (serious)` on `.sql-equivalent` in Query tables' panel. A query
scrolls sideways and the `pre` had no `tabindex`, so it could not be scrolled without a mouse. It appears only when the
query is wide enough to overflow, which is why it comes and goes with the width of the rail when the scan runs, and why
re-running made it look innocent. **So the rate is 7 flakes in 32 runs, not 8**, and the lesson is the sharper half of
this item: a test that passes on re-run is not thereby a flake, and counting it as one hid a serious accessibility
defect for five days.

| Date | Test that failed | Next run |
| --- | --- | --- |
| 12-12 19:57 | `a11y-scan-recent-widgets` | passed — **not a flake: see above** |
| 12-13 00:12 | `a-stopped-step-is-brought-into-view` | passed |
| 12-16 06:06 | `manual-opens-once` | passed |
| 12-16 06:27 | `pushpin-save` | passed |
| 12-17 07:06 | `geotiff-sheet` | passed |
| 12-17 10:16 | `a-reload-shows-the-last-run` | passed — **not a flake: see below** |
| 12-17 12:10 | `geotiff-sheet` | passed |

**And the second row of this table was a defect too (2026-12-21).** `a-reload-shows-the-last-run` was counted a flake
here because it passed on re-run. It was the start that `?forget-datasets` returns to failing outright: `build/app.js`'s
imports aborted inside the service worker, about two starts in five, leaving a page with nothing bound. It went red
again in the gates of 0.235 and was repaired there. That is the second entry in this table to turn out to be a defect,
against the same reasoning, so the rate is **5 flakes in 32 runs, not 7**, and the item's own lesson now has two
instances rather than one: **a test that passes on re-run is not thereby a flake**, and re-running it is how both of
these stayed hidden.

**Five distinct tests flaked, six incidents, and only `geotiff-sheet` twice.** A defect would show as the same test failing
repeatedly; a different test each time, each unreproducible, is the signature of timing under load, which
[[gate-timeouts-are-starvation]] already records from the other direction.

**And measuring it cost 2.7 minutes.** The gate of `012d7aa0` took **19.2 minutes** against the 16.4 to 17.1 baseline,
because the JUnit report and these logs were being parsed beside it. The measurement perturbed what it measured, which
is the same effect as `geotiff-sheet`'s 5.6x under load, seen from the inside.

**What a red costs.** `retries` is `0`, so one flaky test fails the whole gate and the whole gate is run again: about
17 minutes. At one run in four, **the expected cost of flakes is about 4 minutes of every landing**, a quarter of the
gate again.

### Added 2026-12-18: two red gates in a row, on the same commit

The two gates run after this section was drafted both went red, with **four failures across four different tests** and
no overlap between the runs: `a11y-scan-recent-widgets` and `pin-map-room`, then `area-measurement` and
`mers-from-scratch`. The first of those four was the accessibility defect above. The other three were interaction
timeouts -- a 15-second click, a 10-second poll waiting for an edge to appear on the canvas -- and `area-measurement`
and `mers-from-scratch` were then run together, alone on the machine, and **both passed in 1.9 minutes**.

**Two reds in two runs is a worse rate than the 7 in 32 above**, and two failures in one run had not happened before in
this window. What is different: the machine now carries the practitioner's own server on 4199, a browser on it, and
these test runs, where most of the 32 ran with less beside them. The second gate still took 17.0 minutes, inside the
normal band, so the contention is not extreme, and the suite has grown to 1,009 tests.

**Then a third red, and the cause was the machine, which nobody had looked at.** The gate was re-run on the same
commit with the practitioner's server and these analyses deliberately stopped, and it failed again -- two more tests,
`epidemic-curve` and `raster`, both waiting 15 seconds for something to appear. Only then was the machine itself
measured:

| | |
| --- | --- |
| `mediaanalysisd` | **179% of a core** |
| `spotlightknowledged.updater` | 81% |
| Load averages, 1 / 5 / 15 min | **6.05 / 14.06 / 17.50**, on 14 cores |

So all three gates ran inside a macOS indexing storm, at a load of 14 to 17 where six workers alone would be about 6.
"The machine was quiet" was an assumption, stated twice, and it was false both times. **The six failures are one
finding, not six**: a gate's result depends on work the gate cannot see and nobody was recording.

`scripts/gate.sh` now prints the load averages and the core count at the start of every gate and again at the end, so a
red gate can be read at all. That is a line in a log, not a threshold: nothing waits for a quiet machine or refuses a
busy one (`no-limits-without-decision`).

**A timeout and a wrong answer are not the same kind of red**, which is the distinction the eighth failure taught. A
test that times out on a click and then passes alone was starved of a machine; a test that asserts something false and
then passes is being asked a question whose answer depends on the conditions, and that is where a defect hides. The
three timeouts here are the first kind on the evidence available, and that evidence is one clean re-run each, not a
reproduction of the failure.

### What follows, and what is not decided

Nothing here chooses a worker count, a retry count, a timeout or a cap: `no-limits-without-decision`. Three things the
figures would support, each with its measured cost, for the practitioner to decide or refuse:

- **`retries: 1` for the browser project.** A flaky test would cost its own time again — at most 8.7 minutes, usually
  seconds — instead of a 17-minute re-gate, and Playwright marks it `flaky` rather than passing it silently, so the
  rate stays visible. The argument against is that a retry can hide a real intermittent defect; the rate above says
  what would be hidden.
- **More workers, up to about ten.** The machine has 14 cores. Ten workers would put the bound at 8.8 minutes, close
  to the 8.7-minute floor, so it is the last worker count that buys anything. Against: 8 workers failed a test on
  2026-11-19, and the standing rule is that a test failing only at a higher count sends it back.
- **Splitting the three long walks.** It is the only route below 8.7 minutes, and it would mean a worked example's walk
  no longer runs as one walk, which is what makes it evidence.

### What this does not establish

- **That the flake rate is one in four in general.** It is one in four across 32 runs on one machine in two days, with
  other work running beside most of them. A quieter machine would differ.
- **That the seven remaining reds were all flakes.** Each passed on re-run, which is what a flake looks like and also
  what a real defect looks like when it only shows under some layout or some timing. One of the original eight was
  exactly that. Nothing here reproduces any of the seven, and none has been read the way the eighth was.
- **Where the rest of the gate's time goes.** These figures are the browser suite. Build, the unit suite and the
  thirty-odd validators sit outside them and were not timed here.
- **That the per-test times are the same under other loads.** `geotiff-sheet` took 12.3 s under load against 2.2 s
  alone, 5.6x, which is the same measurement from the other end.

## What this does not establish

- That the slow tests rarely catch defects. One window of 37 gates over four days is not a rate.
- The widget dependencies at each commit: each widget's current release was read, not its release at the time. The
  2026-11-22 replay read the release at the time.
- That widget releases name all their files. A missing file would make a conditional rule skip silently.
- Savings under other loads. Gate 214 took 45 minutes on a similar suite.
- Whether the NYC and Nigeria published projects came from live runs. That was inferred from their contents.

## Measured 2026-12-20: what `validate:fixtures` asks of the outside world

Asked by the practitioner on 2026-12-20 (*"Yes 31"*), after three pushes that day were held by a red gate with
nothing of ours at fault: `contours-001: fetch failed` twice, then `contours-001` and `rate-rio-001` together. The
dry run was run with `fetch` replaced by one that refuses and records the host.

| Builder | Host | Why |
| --- | --- | --- |
| `contours-001` | planetarycomputer.microsoft.com | Copernicus DEM, read live |
| `rate-rio-001` | raw.githubusercontent.com | the Brazil example's table, fetched by its URL though the same bytes sit in the checkout beside this one |

TODO item 31 had also named `population-districts-001` (GHSL on S3) and `regression-nyc-001` (Zenodo). Neither reached
out: both stop first for want of a local copy and are named *not built here*.

**Changed (0.235 item 31):**
- `rate-rio-001` reads the table from the example's checkout, at the table's own commit or, where CI holds the example
  one commit deep, at the commit it is at, either only if its SHA-256 is the one the table was read with.
- `contours-001` is listed in `LIVE_BUILDERS` with its host. The gate does not build it and says so. The weekly live
  check builds it with `--dry-run --live`, and a failure there joins the issue the check opens.
- The gate's dry run refuses the network. A builder that reaches out fails, naming the host and the two ways out: a
  recorded copy, or `LIVE_BUILDERS`. Seen failing with the list emptied: `contours-001: reaches
  planetarycomputer.microsoft.com at gate time`.

After the change, 70 of 73 builders build and seal in the gate with the network refused, and `--live` builds the one
live builder.

**Not established:** that the weekly run passes the live builder; it has not run with it yet. Whether any outside
request is made by a means other than `fetch`; none is known, and the refusing `fetch` would not see one.
