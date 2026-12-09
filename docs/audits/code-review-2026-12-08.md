# Audit — Gemini's duplicate and stale code review

_Created 2026-12-08 · Updated 2026-12-08_

On 2026-12-08 the practitioner passed on a review by Gemini of duplicate and stale code, read at 0.221.0 in
development. Each finding was checked against the code before anything was changed. This records what each finding
said, what checking it found, and what was done.

## Findings

| Finding | What the review said | What checking found | Done |
| --- | --- | --- | --- |
| duplication-1 | `osm-areas.ts` copies `pbf-thin.ts`'s block inflater and number reader, and has drifted: no 32 MiB check on a block's declared size, no check on a number cut off mid-way | **Confirmed.** A block declaring 64 MiB was inflated up to what it declared; a cut-off number was read on past the end | One copy, in `src/pbf-blocks.ts`, used by both readers. `tests/osm-areas-read-guards.test.mjs` failed on both cases first |
| duplication-2 | Moving the street download to `downloadOSMInTiles` dropped `downloadOSM`'s up-front `osmQuery` check and its `abortMessage` translation | **Half confirmed.** A margin over 2,000 m was refused only after the 60-second pause had started. A request past its budget did **not** reach the panel in the browser's words: `requestOSM` tries the other instances and ends with its own sentence ("No Overpass instance answered …"), measured with every fetch aborting | The check runs before the pause. `tests/tiled-download-keeps-its-edge.test.mjs` failed first. No abort translation added: no failure to show |
| unused-1 | `noUnusedLocals` finds 18 unused imports and locals in 10 files | **Confirmed**, 18. Removing the dead exports below freed 5 more, and removing wasted work in `chart-ui.ts` freed 2 more: 25 in all. Two were work, not names: `chart-ui.ts` classified and sorted a chart's dates on every redraw and used neither | All removed; `noUnusedLocals` is on in `tsconfig.json`, which `tsconfig.workers.json` extends |
| dead-1 | Five exports have no callers: `extractDecisions`, `extractFromRuleset`, `downloadOSM`, `OVERPASS`, `densityGpu` | **Confirmed** in `src/`, `tests/`, `scripts/` and the sibling repositories. `densityGpu` is experiment [225](../experiments/225-webgpu-as-an-accelerator.md)'s WebGPU spike, kept on purpose so Fieldwork is ready when the need arrives | Four removed. `densityGpu` kept |
| build-1 | `full-text` is listed twice in `build.mjs`'s entries | **Confirmed** | Listed once |
| precache-1 | Six modules only tests import are precached | **Confirmed**: `contributions`, `density`, `disease-model`, `figure-check`, `game-model`, `wkb` | Declared `TEST_ONLY` in `build.mjs`, built and not precached. `tests/build-entries-are-used.test.mjs` fails if an entry is used by nothing and not declared, or declared and used |

## Found while checking

- **`abortMessage` has no caller in the application** once `downloadOSM` is gone; only `tests/download-stall.test.mjs`
  and `tests/network-limits.test.mjs` use it. It records the toast of 2026-10-22, and the review did not name it, so
  it is kept for now.
- **`@turf/buffer` was not bundled** by its unused import in `area-buffer.ts`, although `verbatimModuleSyntax` is on:
  `build/area-buffer.js` went from 523 to 488 bytes.
- **`wkb.ts` decodes every WKB geometry, and the application uses none of it.** Point data's GeoPackage reader lists
  point layers only (`src/input-data.ts`), and no other reader opens a GeoPackage. Whether boundaries from a GeoPackage
  should come through it is not decided here. **Decided the same day** (the practitioner: *"Yes to Geopackage"*):
  Polygon layer 0.9.0 reads a GeoPackage's polygon layers through it, so `wkb` is no longer `TEST_ONLY` and is
  precached with the application.

## Measured

| Measure | Before | After |
| --- | --- | --- |
| Files precached | 638 | 633 |
| Bytes precached | 23,914,570 | 23,879,793 |

## What this does not establish

- That nothing else is duplicated. The review named two drifted pairs; no wider search for copies was made.
- That the two readers now refuse every damaged file. The tests cover the two cases the review named.
- WebKit. Every browser result here is Chromium.
