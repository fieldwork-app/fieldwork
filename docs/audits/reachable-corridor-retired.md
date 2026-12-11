# Reachable corridor and Travel time band, retired into Network isochrone

_Created 2026-12-11 · Updated 2026-12-11_

**Result:** retired 2026-12-11, in 0.227.0. `reachable_corridor` 1.0.0 and `travel_time_band` 1.0.0 are retired.
Network isochrone draws the same corridor and several time bands in one step.

## Why

The practitioner, 2026-12-11, while 0.227 gave Reachable corridor a release for earth-8: *"Is reachable corridor still
even needed?"*, then *"Retire then."* Asked whether Travel time band, which only fed the corridor, should go with it:
*"Retire it too"*.

| Checked | Found |
| --- | --- |
| Why they were built | 2026-10-10: two of six steps that rebuilt Network isochrone as visible steps (Snap sites to the network, Reachable junctions, Travel time band, Reachable corridor; experiments 83–85). They ran together only through the *Walking catchment* micro-workflow. |
| Whether that reason stands | No. Micro-workflow retired on 2026-11-07, and the practitioner judged micro-workflows not worth pursuing. |
| What else does the work | Network isochrone. Both call `taperedCorridor` in `src/catchments.ts`; the two routes were measured equal within 2 parts in 100,000 on the John Snow network (experiment 64). |
| Where they are used | No workflow or worked example placed either (`docs/audits/worked-example-audit.md`, *Used by no workflow*). |
| What Travel time band did that nothing else does | It narrowed one search to several shorter times, recomputing the budget left at each junction, so the corridor could draw nested bands from one search. Its output had no other reader: its own comment says filtering and recomputing had to happen together or not at all, and the corridor was the reason. |
| What they still lacked | Neither had a manual page or the standard Inspector; both were among the five live widgets outside it (audit of audits, 2026-12-11). |

## What changed

- **A saved workflow** holding either **refuses to open**, naming it, as every retired widget that cannot be replaced by
  one other step does. Neither can: the corridor reads junctions that Reachable junctions found, and the isochrone
  starts from sites. `docs/usage.md` says to replace the steps from Snap sites to the network onward with one Network
  isochrone.
- **Removed:** `src/reachable-corridor.ts`, `src/travel-time-band.ts`, their runners, validators and tests, and their
  lab fixture exports (`band-soho-001`, `corridor-soho-001`). The lab's checks 08 and the band's stay as their record.
- **Kept:** `taperedCorridor`, `reachChunks` and `prepareEdges`, which the isochrone uses. The snap step's site
  attributes, which the corridor read to draw the first leg, are read by Reachable junctions.
- **The layer with holes** that Fill interior gaps' tests and the summarising steps' lab fixtures use is now the
  isochrone's unfilled corridor. The gap counts (0, 6, 54, 81) and death counts (21, 201, 250, 250; 21, 204, 250, 250
  filled) are unchanged.
- **Ontology:** `fw:ReachableCorridor`, `fw:TravelTimeBand` and the nine properties only they asserted are deprecated,
  replaced by `fw:NetworkIsochrone`.
- **Counts:** 62 live widgets to 60; the name-review ledger and lab check coverage lose their two entries.

## What is given up

- **Nested bands from one search.** Network isochrone repeats the search for each band. On Soho that is four searches
  for four bands; slower, not different.
- **Each stage of the isochrone as a step of its own.** Snap sites to the network and Reachable junctions remain, so the
  moved sites and the junctions reached can still be shown; the strip itself is the isochrone's.

## Regime

No deprecation period: nobody outside this project uses it (AGENTS.md, *Retiring a widget*).

## Not established

That no one wants the stages shown separately for teaching. Snap sites to the network and Reachable junctions were not
reviewed here; each may earn its place or not on its own.

## Checked

`tests/retired-widgets.test.mjs`: a saved workflow holding either refuses to open, naming it; both describe themselves
as retired. It failed before the retirement. `tests/fill-interior-gaps.test.mjs`: the isochrone's corridor gives the
same gaps and counts. Unit tests, Node.
