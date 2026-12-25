# Audit — the TODO swept again, from Urgent

_Created 2026-12-25 · Updated 2026-12-25_

A cleanup item of batch 0.237 (`cleanup-items-every-batch`). The last sweeps were
[2026-12-11](todo-sweep-2026-12-11.md), [2026-12-16](todo-sweep-2026-12-16.md) and one on 2026-12-18 recorded in
TODO.md itself. The 2026-12-16 sweep said the next should start with *Urgent*, which nobody had read item by item since
2026-12-11. TODO.md is 8,117 lines today.

## What this pass covered, and what it did not

**Covered:**
- the three items the 2026-12-16 sweep left open;
- the "still open" limbs of the 0.235 and 0.236 blocks;
- *Urgent* (TODO.md lines 4532 to 5090 at `8d216032`), item by item.

An agent read *Urgent* against the code, read-only. Four of its findings were checked again by hand: the save
messages, the lab-check count, the N3 panel and the space-time replay. Each verdict comes from the code, a release, a
parity entry or a registry.

**Not covered:** *Deferred*, *Known and recorded, not yet scheduled*, the numbered items 3 to 35 and the threads of
2026-11-20 to 2026-12-03. Nothing was moved to [docs/todo-history.md](../todo-history.md). The next sweep should
start with the numbered items.

## The three items left open on 2026-12-16

All three were closed on 2026-12-23, and the 0.236 block says so. Their own entries, further down, still read as open.
Each now has a dated pointer.

| Item | Verdict | Evidence |
| --- | --- | --- |
| The coverage report cannot name a widget's examples (cleanup 0d) | Done 2026-12-23 | `scripts/widget-coverage.mjs` reads `widgets/examples.json` |
| A lab pull request gets no checks | Done | the lab's Pages workflow runs on `pull_request` |
| `validate:parity` reads a working copy, not the pin | Done | `scripts/validate-parity.mjs:39-45` reads the pinned commit, and falls back only with `--working-copy` |

## The 0.235 and 0.236 blocks

Their "still open" notes are true, and one is resolved further along its own sentence (`fepi-3`'s lab check, written
as check 84). One finding outside TODO: lab check 81's `notEstablished` still says Move points in a donut does not
prevent points landing in water or across a border. Version 0.9.0 added that constraint, and check 81 does not cover
it. The sentence is the lab's, so it is corrected by lab PR. The bounded draw's own lab check is still open, as TODO
says.

## Urgent

| Item | Verdict | Evidence |
| --- | --- | --- |
| Stale assertions the fast gate cannot see | Open | `check:fast` runs no browser test, and nothing picks the suites that share a changed fixture |
| Check a deploy the way a reader reaches it | Partly | the fix and `tests/run-outlives-its-canvas.browser.mjs` exist; no step after deploy opens the published app |
| N3 evidence is unreadable | Open | `#n3-preview` is still filled with `textContent`, unformatted (`src/app.ts:2205-2207`) |
| A map that reveals points in date order | **Partly; the 2026-12-11 sweep said open** | the space-time scan's replay draws the cases dated up to each day (`src/catchment-map.ts:377`, `885`). Missing: a date column chosen in Map, the declared date kind, and the practitioner's rule that a replay plays only when the view holds all the data |
| A catalog entry names the workflow it opens as | Open | no `opensAs` anywhere |
| A save failure says why, through `saveFailureMessage` | **Open, and wider than written** | six messages bypass it: `src/input-data-ui.ts:525`, `src/edit-records-ui.ts:151`, `src/evidence-ui.ts:119`, `src/polygon-input-ui.ts:356`, `380` and `386` |
| Measure OPFS against IndexedDB | Open | no OPFS code or measurement |
| Refuse deleting a project while a workflow runs | Open, undecided | `deleteProject` has no busy check |
| An unexplained Chromium failure in `large-network-storage` | Not checkable | one runner event; the test has moved from line 25 to 33 |
| Storage capped by the smallest store | Mostly done | budgets removed, unreferenced payloads removable, `persist()` asked. Missing: what each engine grants, and write timing (experiments 121 and 231 say so) |
| A check for "below": release claims against code | Partly | `implementationStatus` is read now (`src/palette.ts`, `validate-widgets`, `validate-parity`); no general check |
| 1 · The four admission criteria never applied | Open | `widgets/admission.json`: D5, D6, D8 and D8a "never" |
| 2 · Shrink the widget set, and its sub-items | Done, but for the composite fork | `widgets/classification.json`: 91 types, 26 retired, 65 live, no pack; a retired widget is refused by name (`src/core.ts:953`). The fork, narrow or wide composites, has no recorded decision |
| 3 · "The 13 computing widgets still with no lab check" | **Now 6 awaiting and 1 blocked** | `widgets/check-coverage.json` (measured 2026-12-17): 47 covered, 6 awaiting (`clip_points_to_area`, `isochrone`, `line_input`, `point_grid`, `polygon_input`, `travel_over_ground`), `find_health_facilities` blocked, 11 owing none |
| A classic analysis package's command set as a checklist | Mostly done; the item's table is stale | FREQ and MEANS in Descriptive statistics, MERGE and SORT in Query tables, LOGISTIC in Regression; RECODE not confirmed |
| A disposition vocabulary; the adaptation pattern; an unsupported source kept visible | Open | `retired` is a boolean; a retired widget still stops the workflow opening (`src/core.ts:960`) |
| The two-by-two's measures and estimand | Done | RR, OR and RD with named methods (`src/two-by-two.ts`), checked by lab check 55 |
| Labels read off the original program | Open | every label source is the results panel; `original-program` is declared and unused (`src/epi-estimate.ts:92`) |
| A stated unit read as permission to add | Open | `src/data-table-ui.ts:1393` |
| A unit for each measure of a long table | Partly | the cross-tab's assertion is built; `DataTable` holds one `unit`, and `crossTab` does not read per-column units |

## What this says about the list

- *Urgent* holds about twenty-five items, and most are no longer urgent: eleven are open, and none has a batch.
  The name now describes when they were written, not what they ask.
- Lab-check counts disagree in four places: the item says 13, the 2026-12-11 sweep 10, TODO's 0.235 block eight,
  and the ledger 6. Only the ledger is measured.
- Most landings in *Urgent* are recorded only in the 2026-12-11 sweep, an audit, not beside the item. The same pattern
  as the last two sweeps: work lands, and its record goes elsewhere.
