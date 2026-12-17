# Audit — verification on CI

_Created 2026-11-24 · Updated 2026-12-16_

Written after four releases went out in one afternoon and the run for each was reported to the practitioner. The
third report noted that `verify` had been cancelled rather than failed, which prompted counting how often it reaches
a verdict at all. The practitioner, on the three remedies offered: *"Agree with 3 and 2. Yes write to audit."*

The evidence is the last fifteen runs of **Publish GitHub Pages** on `main` (2026-11-23 20:39 to 2026-11-24 21:54),
their job conclusions, and `.github/workflows/pages.yml` as it stood. Nothing was run to produce it: the runs had
already happened.

## What CI is for here, and it is not publishing

Publishing does not wait for verification, and that was decided deliberately — `pages.yml` records the measurement
of 2026-10-18, where a push took 25 to 41 minutes to reach the site and 30.1 of those were the gate re-run on the
runner, against 0.1 minutes to publish. So `build` and `deploy` answer "is the site current", and they have been
reliable: of the fifteen runs, **every single `deploy` succeeded**.

`verify` answers a different question, and it is the only thing here that answers it. The release gate run before
every push is **Chromium only** on this machine; WebKit is exercised nowhere else. Whatever `verify` is worth, that
is where its worth lies.

## Verify reaches a verdict four times in fourteen

| outcome | runs |
|---|---|
| cancelled | 10 |
| failure | 3 |
| success | 1 |

(The fifteenth, for 0.191.1, was still running when this was written.) The last complete clean verification was
0.177.0 at 2026-11-23 20:39 — one in the twenty-five hours that followed.

## Why: a cancellation rule that outlived its premise

`pages.yml` carried, on the `verify` job:

    concurrency:
      group: pages-verify-${{ matrix.browser }}
      cancel-in-progress: true

with the reasoning beside it: *"A superseded verify is verifying a commit nobody is looking at any more, and two
30-minute gates queued behind each other is how the old lag was built."* That is sound when a release is further
apart than a verification. It no longer is. A complete `verify` takes 60 to 75 minutes — the timeout was raised to
75 on 2026-10-29 for exactly that reason — and the releases of 2026-11-24 landed 24 to 48 minutes apart:

    0.179.0  00:20     0.183.0  02:42     0.188.0  17:12
    0.180.0  01:08     0.185.0  03:30     0.190.0  19:49
    0.181.0  01:32     0.186.0  04:07     0.191.0  21:30
    0.182.0  01:57     0.187.0  11:17     0.191.1  21:54

So each release cancelled the verification of the one before it. The rule did what it says; the cadence changed
under it. Nobody chose to stop verifying.

## What it cost, and what it did not

The cost is specific: the one check that the local gate cannot perform is the one that mostly did not run. There is
evidence it is worth running — 0.188.0's WebKit job did complete, and failed on `tidy-and-reset.browser.mjs`, a node
added from the library not arriving within a 10-second poll (13 expected, 12 seen). No Chromium run would have found
it, and the local gate could not have.

**This audit does not establish that WebKit is broken.** Ten cancellations are ten absent verdicts, not ten hidden
failures, and a cancelled run is recorded as cancelled rather than as green, which is honest. What it establishes is
that the net was absent on most days of this stretch, so the project did not know either way.

Nor does it establish that the three observed failures were real defects. Two of the three — 0.187.0's
`nigeria-from-scratch` at 10.2 minutes and `seven-one-seven` at 18.2 seconds — are timeouts of the kind that pass on
re-run and are recorded elsewhere as runner starvation. The third, 0.190.0's `shared-sealed`, was traced the same day
to a race in the test rather than in the application, and fixed in 0.191.1.

## What was decided

Two changes, chosen by the practitioner from three offered:

**The Chromium leg of the matrix goes.** The release gate covers Chromium on this machine before every push, so that
leg verified what had just been verified. Removing it halves the runner MINUTES and leaves the engine nothing else
exercises.

> **Corrected 2026-11-24, the same day.** This first said that removing the Chromium leg "halves verify's wall-clock,
> which would let it finish inside your release cadence". That was wrong, and the correction matters because it was
> offered as a reason for the choice. The matrix ran the two engines as PARALLEL jobs -- the job's own comment, moved
> into `verify.yml`, says *"ONE JOB PER BROWSER, side by side ... neither waits on the other"* -- so the wall-clock was
> already one engine's duration, not two. Dropping Chromium halves what the runner spends, not how long a verdict
> takes.
>
> Measured immediately afterwards: the first nightly-shaped run, dispatched by hand on `568ab175`, took **59 minutes**
> for WebKit alone, 55.1 of them browser tests. So option 3 by itself would never have fitted a 24-to-48-minute
> release cadence. What makes verification reach a verdict is option 2, the schedule. Option 3 earns its place by not
> paying twice for Chromium, which is a smaller and different claim.

**Verification moves off the push and onto a nightly schedule**, against whatever `main` holds at the time, with
`workflow_dispatch` for when someone wants it sooner. Per-commit verification was never achieved in practice; one
complete WebKit verdict a day is more than the four-in-fourteen it replaces. **Moved to 01:00 EST (06:00 UTC) on 2026-11-26**, on the
practitioner's word; it had run at 07:00 UTC. A run was also dispatched by hand that day on `72f1ed62`, the merge of
0.202.0.

Taken together these make the cancellation rule almost inert — nightly runs do not overlap — so it stays as a guard
rather than as the mechanism it had become.

**It moves to its own workflow file.** Put a `schedule:` trigger on `pages.yml` and `build` and `deploy` fire nightly
too, republishing a site that has not changed, unless each job is gated on the event name — which means editing the
publishing path in order to change the verification path. A separate file leaves `build` and `deploy` exactly as they
are.

## WebKit over four machines (2026-12-06)

The practitioner, on the run for PR #24: *"1.8 hours is a long time to run WebKit"*, then, offered a split over four
machines: *"Yes let's do the WebKit run on 4 machines"*.

**Before.** Run 47725618675 (13e791ae): 814 WebKit tests, 105 minutes of them in the browser, 1.8 hours in all; setup
about one minute. The time is spread: the slowest file, `brazil-dengue-from-scratch`, took 12 minutes, the twelve
slowest 41 minutes together, the other 314 files 64. Its predecessor on the same commit, 47702132500, was cancelled at the
120-minute bound. Two files at once on one machine was tried twice (2026-11-22, 2026-11-28) and withdrawn both times: WebKit's
service worker refused the reasoning worker *"due to access control checks"*.

**Changed.** `verify.yml` runs four jobs, each on its own machine with its own server and browser, each running a quarter of
the test files one at a time (`FIELDWORK_SHARD`, read by `playwright.config.mjs`). Nothing runs two files at once, so the
refusal's condition is not met. The validators and unit tests run on the first machine alone. Each machine has its own
cancellation group, since one group for four would have each cancel the others, and keeps its own failure screenshots and
traces. The 120-minute bound is unchanged.

**What it costs.** A failure is reported by one of four jobs, so finding it means opening that job. Runner minutes are
about the same in total, plus three setups; the repository is public, so they are not billed.

**After.** Run 47742723011 (9b0ce8d1), the first split: **40 minutes** from start to the last machine done, against 1.8
hours. The machines took 18, 25, 28 and 40 minutes; the first is the longest because it also runs the validators and unit
tests (its browser quarter took 34.6 minutes). 813 passed, 4 failed, 44 skipped: the same 4 tests that failed on the run
before, each a click that waited 15 seconds, so the split neither caused nor cured them. Recorded in the
[gains audit](efficiency-and-effectiveness-gains.md).

## What this gives up, stated plainly

A WebKit regression can now live on `main` for up to a day before anything reports it, where previously it *could*
have been caught within the hour. Against that: within this stretch it would have been caught within the hour once in
fourteen releases. The trade is a worse bound in theory for a better one in practice, and `workflow_dispatch` is
there for the day a WebKit-shaped change makes waiting for the night the wrong call.

## The first run under the new arrangement (2026-11-24, dispatched by hand)

Dispatched rather than waited for, because a `verify.yml` that did not work would have meant no verification at all --
strictly worse than four-in-fourteen, and not discoverable until the morning.

It ran: 59 minutes on `568ab175`, **3 failed, 617 passed**, well inside the 75-minute bound, with one `verify` job
rather than two. All three failures are WebKit and all three are UI timing -- `buffer-point-inspector`,
`relate-proposed-keys` and `sample-satellite-areas-offline`, failing on "element(s) not found", `toBeVisible` and
`toHaveValue`.

**A fourth failure from the run before it did not recur.** `large-study-area-map` failed on WebKit in the run for
`a3458e79` with *"Fetch API cannot load ... /build/asset-manifest.json due to access control checks"*; `568ab175`
changed no `src` file, and it passed here.

> **Corrected 2026-11-24.** This first said the failure "reproduced on this machine under WebKit". It did not, and
> could not have: **WebKit was not installed on this machine**. `~/Library/Caches/ms-playwright/` held
> `chromium-1248`, `chromium_headless_shell-1248` and `ffmpeg-1013` and nothing else, so every local
> `--project=webkit` run ended at `browserType.launch: Executable doesn't exist`, and no test was evaluated. A
> launch failure was read as a test failure. The note elsewhere that the local gate is Chromium only says exactly
> this, and it was read as "not gated here" rather than "cannot run here".
>
> WebKit 27.2 (playwright webkit v2370) was then installed, with the practitioner's agreement, and all four tests --
> the three above and `large-study-area-map` -- **pass on macOS WebKit**, ten tests in 48 seconds.
>
> So the CI failures are not WebKit's behaviour as such: they are specific to the LINUX WebKit build, the runner, or
> both. Against a run that takes 55 minutes for 617 tests where the same work takes seconds here, a shared runner's
> timing is the more ordinary explanation, and all three are `element(s) not found` on a dialog.
>
> One consequence is worth retracting plainly: the suggestion that Safari users would find the write-up unstamped
> rested on that false local reproduction. macOS WebKit is the engine closest to Safari, and it does not raise the
> error at all. That does not prove Safari is unaffected; it removes the only evidence that it is.

What this says about the engine, stated carefully: WebKit has several real disagreements with Chromium in this suite,
and they were not visible while verification was being cancelled. It does not say they are new, or that they are
defects in the application rather than in the tests' assumptions about timing -- three of the four are waits, and the
fourth is a fetch the application already catches.

## Dependency updates (2026-12-07)

The practitioner asked how Fieldwork notices new versions of what it depends on, such as Vega-Lite, and agreed to
Dependabot: *"Yes to dependabot"*. `.github/dependabot.yml` asks GitHub each week for new versions of:

| What | Where | Grouped |
| --- | --- | --- |
| npm packages | `package.json` | vega, vega-lite and vega-embed in one pull request, since they move together |
| Rust crates | `kernel/Cargo.toml` | no |
| GitHub Actions | `.github/workflows` | no |

How its pull requests are used: as notices. An update is folded into the next batch, built and gated there, and
Dependabot's own pull request is closed in favour of the batch. Nothing merges on its own. No limit on open pull
requests was chosen; GitHub's default applies.

What this does not establish: Dependabot reports that a version exists, not that it works here. Whether a new Vega-Lite
changes a figure is found by the gate and the charts example, not by this.

**The first eleven, 2026-12-07** (pull requests 26 to 36, folded into 0.220). Each was read before it was taken:

| Update | What it touches | What was checked |
| --- | --- | --- |
| Vega-Lite 6.4.3 to 6.5.0, vega-embed 7.3.0 to 7.4.0 (32) | every chart | the unit tests and the gate draw every chart; Chart 0.29.1 pins them |
| terrio-js 0.9.0 to 0.11.0 (36) | every raster read | its notes' behaviour changes are in writing files and its CLI, which Fieldwork does not use; the unit tests read rasters through it; the old engine's cache is now deleted when the new one is kept |
| @turf/buffer 7.3.5 to 7.5.1 (33) | buffers | its new types inferred nothing from an argument cast to `never`; two calls now cast to a GeoJSON feature |
| react and react-dom 19.3.0 to 19.3.1, @types/react 19.3.3 (34, 35) | the canvas | the unit tests and the gate |
| libm 0.2.8 to 0.2.16 in the kernel (27) | the kernel's arithmetic | seventeen functions compared with the kernel built on 0.2.8, 20,000 random inputs each: every answer the same to the bit; the kernel 3.9 KB larger |
| actions/cache 6, configure-pages 6, deploy-pages 5, setup-node 7, upload-artifact 7 (26, 28 to 31) | CI | they run on Node 24, which GitHub's own runners have; tried only when CI next runs |

**The renderer pin, checked against the current release only.** `validate-widgets` checked every Chart release that
names its renderer against today's `package.json`. Release files are never edited, so the first Vega-Lite update failed
all 42 of them: no renderer could ever have been updated. The rule now holds the current release to the versions drawing
now, and each earlier release keeps the versions it was drawn with, as the ontology rule beside it already did. Security alerts are a separate repository
setting, not part of this file. The spike under `docs/spikes/` has its own `Cargo.toml` and is not watched.

## Five nights red, for files that exist on one machine (2026-12-16)

`Verify on WebKit` failed every night from 2026-12-12 to 2026-12-16 — the last green was `9e24432f` — and the local
gate and the pre-push check said green throughout. Found while reading main's runs after pull request #61 merged.

Four spike test suites from [experiment 259](../experiments/259-genomic-epidemiology-phase-b.md)'s Phase B read the
HIV-1 pol sequences they align against by absolute path:
`/Users/hermantolentino/workspace/digitaltwin-ph/data-downloads/steegen-2016-hiv-pol-fasta/…`, and one of them the
worked example's isolate table from a sibling repository. Three failed with `ENOENT` on the runner, six tests in all;
the fourth, `spike-rust-kernel-parity`, guarded with `existsSync` and **skipped silently**, so the parity it exists
to show was never checked away from that machine.

What this says about the arrangement, and it is not about WebKit:

- **A gate cannot see this class of defect.** Every check runs on the machine that holds the files, so the local gate
  and the pre-push check were right about the machine they ran on and wrong about the code. CI is the only reader
  that does not have the author's home directory, which is most of what makes a nightly run worth having.
- **A silent skip is worse than a failure.** The failing three were fixed within a day of being read. The skipping one
  had been reporting success by not running, and nothing would have surfaced it.
- **The nightly's verdict was not being read.** Five consecutive failures accumulated while two batches merged. The
  standing instruction is to report every failed run on main; what failed here was the reading, not the reporting.

Fixed the same day: the sequences, 464 kB with their accessions, licences and digests, are committed under
`tests/fixtures/steegen-2016-hiv-pol`, and all four suites and `scripts/export-validation-fixture.mjs` read them from
there. This reverses a decision stated in that script — that 433 kB of sequence was not something the repository
carries — and the trade is named there: `tests/fixtures` already holds 6.6 MB, one file of it 5.3 MB, and the
alternative is four suites that pass by not running. Proved by running the four with the author's copy renamed away:
12 tests, 12 passed, none skipped.

What this does not establish: whether other tests read paths that exist only here. Four were found by the failure;
nothing searches for the rest, though `grep -rn /Users/ tests/ src/ scripts/` now finds only
`scripts/probes/h5wasm-range-probe.mjs`, which points at a checkout that no longer exists.
