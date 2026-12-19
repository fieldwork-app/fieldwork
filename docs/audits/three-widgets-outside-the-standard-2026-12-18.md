# The three widgets that were outside the standard Inspector

_Created 2026-12-18 · Updated 2026-12-18_

**Status:** an audit with a disposition. The three widgets were examined and the answer is
**keep all three**. The standardisation that follows from that answer was carried out in the
same pass (0.234 item 10), so this document records what was found and why, not a proposal.
Every count was read from the code on 2026-12-18.

The practitioner, 2026-12-17: *"Those three widgets need a deeper dive look and revisit."*
(*Deeper dive* is their plain words here, not the Dive Deeper notebooks, which are separate
and deferred.) The entry the revisit reverses had said, hours earlier, that these three had
sat outside the standard through two Inspector audits without obstructing anybody, so they
were a finding and not yet work. That reading is withdrawn.

The three are **Combined area** (`summarize_combined_area`), **Fill interior gaps**
(`fill_interior_gaps`) and **Point grid** (`point_grid`) — the last three live widgets drawing
the pre-186 panel, named in
[the Inspector surface audit](inspector-surface-audit-2026-12-04.md) and in
[widget levels](widget-levels.md).

## What was asked

Two questions, in this order, because the second only matters if the first is answered keep:

1. Does each widget **earn** its place — is it a real operation somebody would reach for, or is
   the honest finding that an unexercised, undocumented widget should be reconsidered entirely?
2. Where the answer is keep, `standardize-widgets-when-touched` carries the Inspector, the
   dialog, the manual page and the code out of `app.ts` in the same pass.

Both endings were open. `retirement-is-an-audit-result` puts a retirement in `docs/audits/`,
never in an experiment, and `remove-now-notice-later` governs the regime: while Fieldwork has
no outside users a widget that does not earn its place is retired outright rather than
deprecated. That is the path this audit did **not** take, and the reasons are below.

## What was found

### `keep-1` · Each is a distinct spatial operation, not a duplicate

`examine-widgets-before-proposing` asks what the closest existing widget is before anything new
is built; asked in reverse, it asks whether anything else already does this. Nothing does.

| Widget | In → out | What it does that nothing else does |
| --- | --- | --- |
| Combined area | `polygons` + `area` + `area2` → `polygons` | Unions overlapping and touching polygons into one shape, in the kernel, all parts at once; or yields the combined *area* of two study areas |
| Fill interior gaps | `polygons` → `polygons` | Replaces each polygon by its outer ring, so enclosed gaps become solid, reading the metric CRS its upstream states rather than asking for a UTM zone again |
| Point grid | `area` → `points` | Regular points at a stated spacing across a study area, in metres |

Buffer point's union joins two at a time and is a step of buffering, not a step of its own.
Fill interior gaps is isochrone's `fillHoles` lifted out; nothing else exposes it. No widget
produces a regular point lattice over an area.

### `keep-2` · Each is covered by unit tests that pass

- `tests/combined-area.test.mjs` and `tests/combined-area-areas.test.mjs` and
  `tests/fill-interior-gaps.test.mjs`: **21 tests, 21 pass** (2026-12-18).
- Point grid has no test file of its own; `tests/shared-samples.test.mjs` runs the widget in a
  workflow and asserts its output equals `gridPoints(AREA,250)` called directly, and
  `tests/audit-metres-runs.test.mjs` asserts it appears in the metres audit. That is thinner
  than the other two and is recorded as `gap-2` below.

The three modules are small and self-contained — `src/point-grid.ts` 52 lines,
`src/fill-interior-gaps.ts` 92, `src/combined-area.ts` 137 — so the cost of keeping them is
low and the cost of writing them again, were an example later to need one, is not.

### `gap-1` · None is instantiated by any example (D10 unmet)

`npm run usage:widgets` lists all three in **never instantiated by any example (28)**. That
report declares four example sources it could not load, so its counts are a floor; this audit
checked those four by hand. No source under `src/` other than the widget's own module, the
runner, the registry, the types and the new Inspector mentions any of the three node types, so
the finding holds for the unmeasured examples too: the count is a floor, but **zero is zero**.

D10, the audit procedure's requirement that some example instantiate the widget, is therefore
unmet for each. This is the substance of the original finding and it is **not** closed by
standardising them. `examples-teach-widget-features` is what would close it, and
`widgets-not-configured-for-examples` is the constraint on how: the example changes, not the
widget.

### `gap-2` · Point grid's evidence is the thinnest of the three

Covered only through `shared-samples`, which pins the widget to the function rather than
testing the function's behaviour (spacing honoured, points inside the area, a degenerate area).
Recorded, not fixed here.

### `code-1` · Point grid had no `label` param at all

`{type:'point_grid',params:{spacingM:250}}` was the canvas default (`src/app.ts`), where every
standardised widget carries a `label`. The standard Inspector opens with Name, so this widget
had no name to show — a plausible mechanical reason it was never moved, and a code fact rather
than an oversight.

### `code-2` · All three are classified `standard`

`widgets/classification.json` has `"classification": "standard"` for each, so none is retired
and `no-standardizing-retired-widgets` does not exclude them.

### `docs-1` · None had a manual page

Neither `docs/widgets/fill_interior_gaps.md` nor `docs/widgets/point_grid.md` existed.
Combined area is documented as part of the area steps.

## Disposition

**Keep all three.** `keep-1` and `keep-2` together are the reason: each is a real spatial
operation that nothing else performs, implemented in a small tested module. `gap-1` is a
finding about the **examples**, not about the widgets — an unexercised widget is a gap in the
teaching material, and retiring the widget would close the gap by removing the subject rather
than by teaching it. Nothing in `remove-now-notice-later` asks for that; it governs *how* a
retirement proceeds once a widget has been judged not to earn its place, and none of these has.

What was done in the same pass, by `standardize-widgets-when-touched`:

- All three moved to the 186 standard Inspector, with a preview and an `openConfigDialog`
  dialog each (`#combined-area-dialog`, `#fill-gaps-dialog`, `#point-grid-dialog`), registered
  in `AREA_STEP_INSPECTORS` and added to `STANDARD_INSPECTOR`; the code lives in
  `src/area-steps-ui.ts`, not `src/app.ts`.
- Point grid gained a `label` — optional in `src/types.ts` so saved workflows still validate,
  filled by `validateWorkflow` in `src/core.ts`, default `'Point grid'` on the canvas.
- Manual pages written for Fill interior gaps and Point grid.

What this does **not** establish: that the three are used. `gap-1` and `gap-2` stand open.
They belong to `examples-teach-widget-features` and are carried in
[widget features exercised](widget-features-exercised.md), not here.
