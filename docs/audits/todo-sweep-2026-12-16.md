# Audit — the TODO swept again, five days on

_Created 2026-12-16 · Updated 2026-12-16_

A cleanup item of batch 0.233 (`cleanup-items-every-batch`). The last sweep was
[2026-12-11](todo-sweep-2026-12-11.md), which moved 124 blocks and 1,253 lines to
[docs/todo-history.md](../todo-history.md) and left TODO.md at 4,414 lines. It is 5,825 lines today, five days later.

## What this pass covered, and what it did not

**Covered:** the batch entries written since the last sweep — 0.230 to the worked-examples batch — and the three
cleanup items 0.233 carried. Each verdict below comes from the code, a release, a parity entry or a test, not from
the TODO's own wording.

**Not covered:** *Urgent*, *Deferred* and *Known and recorded, not yet scheduled*. The 2026-12-11 sweep read them
item by item five days ago, and nothing in this pass gives a reason to doubt that reading. This is the limit of
what the pass establishes, and the next sweep should start there rather than here.

## What was found

| Item | Verdict | Evidence |
| --- | --- | --- |
| **0.232 item 8** — a 3-day epidemic curve, diagnostic accuracy in the two-by-two, and a sample-size calculator | **Done**, and still read as "asked, in this batch" | `PERIODS` in `src/case-series.ts:24` carries `days`, with `periodWord` saying "3-day period"; `diagnostic-accuracy` is one of the six in `STUDY_DESIGNS`; `src/sample-size.ts` implements Kelsey, and Fleiss with and without the continuity correction, naming both; and the lab has checked both — `widgets/parity.json` pins check 70 `diagnostic-accuracy` against `two_by_two` and check 71 `sample-size` against `study_design` |
| **0.232 item 7** — CHMv2 as a raster source | **Partly.** The checks are done; the worked use is not | Experiment 260 measured the tile and built reading at the file's own levels, in 0.233. No worked example reads CHMv2 |
| **0.233 step 9 / item 5** — the zoom and layout control that scrolls out of sight | **Done 2026-12-16**, in this sweep's own commit | `src/canvas-footer-pin.ts`, with `tests/the-zoom-control-stays-in-view.browser.mjs` failing at all three window sizes before it and passing after, and `tests/canvas-footer-pin.test.mjs` on the arithmetic |
| **0.233** — "the lab pin follows here, not in 0.233" | **Superseded.** It followed the same day | Lab PR #12 merged as `8a99d5e8`; `widgets/parity.json` is pinned there and carries the three digests `297f6411…`, `5f700e59…`, `f2f878da…` |
| **0.233** — "the version is still the open question" | **Answered 2026-12-16.** `0.233.0` | `package.json` and `package-lock.json` at 0.233.0; the changelog's in-development section renamed, since 0.232 never shipped and that section carries both batches' work |
| **Cleanup 0d** — `usage:widgets` cannot say which examples use a widget | **Open**, confirmed today | `scripts/widget-coverage.mjs` still hand-lists its built-in workflows, and four sources still fail to load. Note that `widgets/examples.json` *does* carry a `uses` list per example — it answered "five of the twenty-one pinned examples declare a study design" in minutes today — so the coverage report's gap is in which built-ins it loads, not in the data |
| **Cleanup** — a lab pull request gets no checks | **Open**, confirmed today | `.github/workflows/pages.yml` still runs `on: push: branches: [main]` and `workflow_dispatch` only |
| **`validate:parity` reads a working copy, not the pin** | **Open**, confirmed today | The check digests the lab checkout beside the repository, whichever branch it is on. It was what turned a gate red on 2026-12-16 while the lab sat on a pull request's branch |

## What this says about the list itself

One item in eight was stale, and it was stale in the direction that matters least — work done and still listed,
rather than work listed and not done. But 0.232's item 8 was three pieces of real capability, each with a lab check
pinned against it, sitting under the word "asked". A reader deciding what to do next would have reached for it.

The pattern is the same one the 2026-12-11 sweep recorded: an item is written when the work is planned, and the
record of its landing goes into the batch's closing paragraph rather than back into the item. Nothing here proposes
a mechanism for that. It is a reading habit, and the sweep is the reading.

## What this does not establish

- That the three ranges left unread are accurate. They were read on 2026-12-11 and are not re-read here.
- That the verdicts marked **open** are the only open items in the ranges covered. Each item was checked for whether
  it had landed; the pass did not ask whether an item that has not landed is still worth doing.
- That TODO.md's length is a problem. It grew 1,411 lines in five days, which is what writing down what was measured
  costs. Nothing here was moved to the history for length alone.
