# UI, UX, and low-vision accessibility audit of Fieldwork: workspace, Configure dialogs, and identity & credentials

_Created 2026-12-18 · Updated 2026-12-18_

**Status:** an audit, not a disposition. Nothing is built, gated, renamed, or scheduled by this document. Every layout
measurement, CSS rule, contrast ratio, keyboard path, dialog contract, and identity/credential flow cited below was
inspected directly in `index.html`, `styles.css`, `flow.css`, `study-area.css`, `src/`, and existing accessibility and
surface audits on 2026-12-18.

The practitioner, 2026-12-18: *"Can we do the same for UI? As a UI expert, look for strengths and weaknesses"*, *"Yes to
audit doc for UI and UX. Please include recommendations"*, *"Please include in the UI UX audit the handling of identity
and credentials"*, and *"And also for UI UX, whether the configure dialogs are as effective as they can be."*

---

## 1. Scope of the interface, dialog, and identity/credential surfaces audited

Fieldwork is an offline-first browser studio where field epidemiologists, public-health analysts, and learners assemble
visual analyses (`Workflow`), inspect tables, maps, charts, and statistical estimates (`Results`), inspect formal N3
receipts (`N3 & evidence`), sign notes and encrypted backups (`Identity`, `Credentials`, `Back up`), and author reports
(`Notes`, `Story map`, `Publication`). Because Fieldwork's standing practitioner rule establishes **low-vision
accessibility (`>= 14 px` text floor, WCAG AA/AAA contrast, keyboard and magnification resilience)** as a hard floor,
this audit evaluates visual hierarchy, cognitive load, task efficiency, and WCAG 2.1 / 2.2 + Revised Section 508
compliance together across three pillars:

1. **Workspace shell, visual canvas, widget library, Inspector, and Results views** (Section 3, `ui-1` to `ui-9`);
2. **`Configure…` dialog effectiveness across 45+ widget editors** (Section 4, `cfg-1` to `cfg-6`);
3. **Identity (`.fwid`), Credentials (`.fwcredentials`), idle-lock, and sealed-backup flows** (Section 5, `id-1` to `id-4`).

| UI surface | Primary files inspected | Related prior audits |
| --- | --- | --- |
| **Application chrome & workspace shell** | `index.html:14-64`, `styles.css:19,25,30-59`, `study-area.css:47-83`, `src/app.ts:8295-8325`, `src/panel-layout.ts` | [section-508-audit.md](section-508-audit.md) |
| **Theme & colour token architecture** | `styles.css:1-18, 346-363, 2085-2096, 2240-2355`, `flow.css:1-10` | [46-colour-theme.md](../experiments/46-colour-theme.md), [story-map-wcag-audit.md](story-map-wcag-audit.md) |
| **Widget library & step discovery** | `index.html:26-32`, `styles.css:19,2119-2123`, `src/app.ts:2443`, `src/catalog-ui.ts` | [which-steps-follow-an-input.md](which-steps-follow-an-input.md) |
| **Visual canvas, ports & connections** | `src/canvas.tsx:1-249`, `flow.css:1-10`, `src/port-symbols.ts`, `src/port-names.ts`, `src/canvas-fit.ts` | [canvas-hygiene.md](canvas-hygiene.md), [buttons-and-ports-audit.md](buttons-and-ports-audit.md) |
| **Inspector panel** | `index.html:61`, `styles.css:19,409-415`, `study-area.css:31,42` | [inspector-surface-audit-2026-12-04.md](inspector-surface-audit-2026-12-04.md) |
| **`Configure…` dialogs & step editors** | `src/config-dialog.ts:1-270`, `styles.css:310-408, 2132-2235`, `src/study-design-dialog.ts`, `src/two-by-two-ui.ts`, `src/ruleset-ui.ts`, `src/rule-editor.ts`, `src/data-table-ui.ts`, `index.html:66-99` | [widget_sql.md](widget_sql.md), [preview-audit.md](preview-audit.md) |
| **Identity, Credentials & sealed backups** | `src/identity-ui.ts:1-395`, `src/credentials-ui.ts:1-214`, `src/session-keep.ts:1-112`, `src/seal-ui.ts:1-130`, `src/app.ts:8325-8343, 8846-8890` | [export-encryption-audit.md](export-encryption-audit.md) |
| **Results views, Notes & Manuals** | `index.html:47-59`, `styles.css:644-700, 2099-2118, 2181-2204`, `study-area.css:18,32-41,68-95`, `src/manual.ts` | [outputs-on-screen-audit.md](outputs-on-screen-audit.md), [notes-audience-2026-12-17.md](notes-audience-2026-12-17.md) |

---

## 2. Nine architectural UI, ergonomic, and accessibility strengths

Compared against mainstream visual-workflow, GIS, and biostatistics tools (QGIS, KNIME, Orange, ArcGIS ModelBuilder,
RStudio), Fieldwork solves several notoriously difficult UI problems unusually well:

1. **Enforced `>= 14 px` typographic floor and four-mode theme architecture (`Light`, `Dark`, `High contrast`, `Match device`):**
   Most node-and-wire tools set port labels, badges, and status bars at `10`–`11 px` in low-contrast grey. Fieldwork sets
   `body` at `16 px` (`styles.css:19`), holds dense chrome and table cells at `>= 14 px`, sets `.config-dialog` prose,
   manuals, SQL editors, and `Appraise works` full-text reading at `15`–`16 px` in full `--ink` (`styles.css:310-322, 2151, 2216`),
   and ships a dedicated **High contrast** mode (`[data-theme="contrast"]`, `styles.css:2088-2096`) with `>= 7:1` AAA text
   contrast, tint-free white surfaces, and a dual-halo focus ring (`3px solid #000` + `5px #fff`). White-paper targets
   (`.story-map`, `.publication-page`, `styles.css:7`) isolate light-paper tokens cleanly even while the workbench runs in
   Dark mode.
2. **Redundant shape + word encoding rather than colour-only signalling (`src/port-symbols.ts`, `src/canvas.tsx:37-100`, `styles.css:346-363`):**
   Every data shape pairs a distinct `16×16` geometric SVG mark (`Symbol`) with plain words (`SYMBOL_WORDS`). Unfed
   library widgets use dashed borders plus screen-reader text (`", nothing on the canvas feeds it yet"`, `src/app.ts:2443`)
   instead of reduced text opacity. Even SQL syntax highlighting (`styles.css:346-363`) pairs ≥4.5:1 theme-specific hues
   with non-colour cues (bold clauses, quoted identifiers/strings, `--` italic comments).
3. **Calm, spatially stable canvas geometry and intelligent viewport choreography (`src/canvas.tsx:63-215`):**
   Selecting a step never changes its height (preventing click-target shift); multiple inputs of one kind share one summary
   row (`portRows`); clicking a connection selects rather than immediately severing it (`interactionWidth: 8`,
   `src/canvas.tsx:164-175`); adding a step pans only by the overflow margin (`24 px` in `api.reveal`); and when a run
   halts at a step, `api.focus` (`src/canvas.tsx:199-215`) zooms to at least `100%` and re-centres after the alert badge
   mounts so the affected step and message are readable together.
4. **Full keyboard and screen-reader operability for a visual DAG (`index.html:14`, `src/canvas.tsx:59-60, 220-224`):**
   Rather than forcing keyboard users to emulate pointer drag-and-drop across port dots, pointer handles carry
   `aria-hidden="true"`, keyboard `Tab` automatically selects steps (`onFocusCapture`), arrow keys move steps, and labelled
   `<select>` menus in the Inspector connect and disconnect every input (`Skip to the canvas` / `Skip to the Inspector`).
5. **Disciplined `openConfigDialog` foundation (`src/config-dialog.ts:1-270`, `styles.css:312-408`):**
   Standardized section order (`Settings`, `Presentation`, `Preview`, `Decisions`, roving-tabindex `tabs`), `44×44 px`
   `.config-close` button (`styles.css:318`), `40 px`-tall `Cancel`/`Apply` footer buttons (`styles.css:384`),
   transactional `structuredClone` drafts with explicit `Keep editing` / `Discard changes` protection, initial focus on
   the first editable setting (skipping `Show me how it works`), and `Waiting for the run…` queuing (`runSettled()`).
6. **Zero-server, user-owned cryptographic identity (`.fwid`) and origin-bound credentials (`.fwcredentials`) (`src/identity-ui.ts`, `src/credentials-ui.ts`, `src/seal-ui.ts`):**
   Fieldwork separates portable authorship/signing (`FWID-<name>.fwid`, Ed25519 signing + X25519 backup sealing) from
   service API secrets (`FWCRED-<name>.fwcredentials`, origin-checked before resolution), supports offline ORCID check-digit
   verification, fragment-only phone QR codes (`key.html#k=…`) for GitHub SSH key setup, spoken fingerprints for sealed
   multi-recipient backups (`fwkey1:…`), live provider `Check` probes, and a plain-language **`This computer is shared`**
   switch (`src/session-keep.ts:63-66`).
7. **Progressive pedagogical scaffolding without cluttering daily work (`index.html:24,38-39`, `styles.css:2102-2118`):**
   Guided two-step blank-canvas prompt, non-destructive `Play back the build` replay, container-query responsive manuals
   (`@container (min-width:760px)` sticky table of contents), step-by-step table/spatial walkthroughs, and live `As SQL`
   tabs with `Run it` verification.
8. **Layout resilience and motion respect (`study-area.css:47-82`, `src/movable-dialog.ts`, `styles.css:2353`):**
   Desktop panel splitters, `Hide widget library`, `Full screen` (`Escape` to exit), draggable dialog title bars
   (`.dialog-handle`), and `@media (prefers-reduced-motion: reduce)` across animations.
9. **Publication-grade tabular and reading ergonomics (`styles.css:669-700, 2099, 2133-2169`):**
   Right-aligned `tabular-nums` numbers, sticky headers, non-data absent-cell markers (never sorting `"Not supplied"` as
   literal data), and dedicated two-column reading layouts for `Appraise works` and `Deduplicate records` pair review.

---

## 3. Workspace, canvas, chrome, and Results weaknesses (`ui-1` to `ui-9`)

### `ui-1` — Hardcoded light-mode canvas strokes and icon tints fail WCAG 1.4.11 non-text contrast and break Dark / High Contrast modes
- **Evidence:**
  - `src/canvas.tsx:174` hardcodes inline SVG strokes on connections: unselected `{stroke:'#9fb5a5',strokeWidth:1.7}` and
    selected `{stroke:'#0f4a3d',strokeWidth:4}`; line `229` hardcodes `connectionLineStyle={{stroke:'#176b59',strokeWidth:2}}`;
    and lines `233-234` set `forceColorMode="light"` with `<Background color="#c8d3c1" gap={18} size={1}/>`.
  - `flow.css:3-5` hardcodes light pastel icon tints (`--tint:#dce2e6`, `#ffe0b8`, `#cee7ce`) and dark-on-light foregrounds
    (`--tone:#52616b`, `#995215`, `#306b3a`) on `.react-flow .node[data-node-role]` with no `[data-theme="dark"]` or
    `[data-theme="contrast"]` overrides.
- **Impact:**
  1. **Light theme:** Unselected edges (`#9fb5a5` on `#f7f9f5`) measure **2.05:1**, failing **WCAG 2.1 / 2.2 SC 1.4.11
     Non-text Contrast (`>= 3:1`)**.
  2. **Dark theme (`#19211e`):** Selecting an edge changes its stroke to `#0f4a3d` (**1.86:1** against `#19211e`), making a
     **selected** connection *harder* to see than an unselected one (`5.3:1`), while step icons keep glaring light boxes.
  3. **High contrast theme (`#ffffff`):** Unselected edges stay `#9fb5a5` (**2.18:1** on white) instead of `#000000` (`21:1`).
- **Recommendation:** Replace inline hexes in `src/canvas.tsx:174,229,234` with theme CSS variables (`--edge-stroke`:
  `#5b7063` light / `#88a899` dark / `#000000` high contrast, `stroke-width: 2px`; `--edge-selected-stroke`: `#0f4a3d`
  light / `#7ce0c3` dark / `#00473a` high contrast, `4px`), theme `.node[data-node-role]` in `flow.css`, and add a
  Playwright 3-theme edge contrast gate.

### `ui-2` — Quadruple stacked top chrome consumes `285 px`–`350+ px` of vertical height and duplicates Project controls across three bars
- **Evidence:** Four full-width bars stack above `<main class="studio">` (`index.html:15-24, 34`; `styles.css:19,25,45`):
  `.app-header` (`71 px`), `.project-bar` (`~90 px`, `position: sticky; top: 0`), `.example-bar` (`52`–`95+ px`), and
  `.canvas-toolbar` (`48 px`), while `.studio` sets `height: calc(100vh - 285px); min-height: 720px`.
- **Impact:** On 13"–14" field laptops (`1366×768` or `1440×900` at 125%–150% OS scale, `650`–`780 CSS px` tall), top
  chrome consumes **37%–48% of screen height** and `min-height: 720px` triggers nested outer-page + inner-panel vertical
  scrollbars. Meanwhile `Project` selection/creation appears simultaneously in `.project-bar` (`h1#project-title`),
  `.example-bar` (`#project-select`, `+ New project`), and `.canvas-toolbar` (`Project` tab).
- **Recommendation:** Merge the four top bars into **two `48 px` bars (`<= 104 px` total)**:
  1. **Studio Header (`48 px`):** Brand + version pill, unified `Project ▾ / Workflow ▾` breadcrumb + `Workflow actions ▾`
     menu (`Add workflow`, `From template…`, `Play back the build`, `Reset example`, `Delete`), and right-side session/app
     controls (`Storage`, `Theme`, `Identity`, `Credentials`, `?`).
  2. **Workbench Toolbar (`48 px`):** `Library` toggle, View tabs, `Inspector` toggle (`ui-3`), `Undo`/`Redo`,
     `Full screen`, `Import / Back up`, and primary **`▶ Run workflow`** (`Ctrl/Cmd + Enter`).
  Use `height: calc(100dvh - var(--chrome-height))` with `min-height: 420px` to eliminate double vertical scrollbars.

### `ui-3` — Non-collapsible Inspector (`292 px`) squeezes the central workspace at 150%–200% low-vision zoom (WCAG 1.4.4 / 1.4.10)
- **Evidence:** `.canvas-toolbar` offers `#toggle-library` (`Hide widget library`, `study-area.css:47`), whereas
  `<aside class="inspector">` (`292 px` default, `253 px` at `<= 1150px`, `styles.css:19,31,45`) has a splitter
  (`.inspector-divider`) with **no collapse toggle**.
- **Impact:** At `150%` zoom on a `1440 px` laptop (`960 CSS px`), `library (175 px) + inspector (253 px)` takes **45% of
  the width**, leaving `~530 px` for wide epidemiological tables, forest plots, or multi-branch workflows, and permanently
  reserving `292 px` on `Notes`, `Project`, and `Widgets` views where the Inspector often sits idle.
- **Recommendation:** Add a symmetric **`Hide Inspector` / `Show Inspector`** button (`Ctrl/Cmd + ]`, paired with
  `Ctrl/Cmd + [` for the Widget library), auto-expanding when `Skip to the Inspector` is used.

### `ui-4` — Disconnected `Workflow` and `Results` views force a 5-click tab round trip during iterative calibration
- **Evidence:** `styles.css:644-648` makes `Workflow` and `Results` mutually exclusive views inside `.work-area`.
- **Impact:** While full-height `Results` fixed the earlier cramped `335 px` vertical split (`styles.css:650-656`), three
  workflow-to-result bridges are absent: (1) pressing `▶ Run workflow` on `Workflow` gives no one-click jump to the
  updated output; (2) selecting a `Table`, `Map`, `Chart`, `Two-by-two table`, or `Regression` step on the canvas offers
  no `Open in Results ›` link to its `#result-tabs` tab; and (3) adjusting a step's settings while viewing `Results`
  requires switching back to `Workflow` -> selecting the step -> `Configure…` -> `Apply` -> `Run workflow` -> `Results`.
- **Recommendation:**
  1. Add an **`Open in Results ›`** action in the Inspector (and on double-click after a run) for every step with a
     `Results` tab.
  2. Synchronize `#result-tabs` selection in `Results` with the active step in the **Inspector**, so a practitioner viewing
     a `Regression`, `Chart`, or `Map` output can press **`Configure…`** and **`▶ Run workflow`** directly from `Results`.
  3. Offer an optional **`Split view (Workflow | Results)`** toggle on wide displays (`>= 1440 px`).

### `ui-5` — Hover-only canvas descriptions (`.hover-description`) and output shape tips (`.node-output-tip`) fail WCAG 1.4.13 and miss keyboard/touch canvas users
- **Evidence:** `styles.css:19` triggers `.hover-description` (`pointer-events: none`) on `.node:hover` and
  `.palette-node:focus-visible`, **omitting `.react-flow__node:focus-visible`**, while rendering `data.more` (overflow
  column lists, `src/canvas.tsx:15,70`) inside that `aria-hidden="true"` tooltip. Similarly, `.node-output-tip`
  (`styles.css:2098`, `pointer-events: none`) only appears on pointer `:hover` over an `11×11 px` output dot.
- **Impact:** Fails **WCAG 2.1 / 2.2 SC 1.4.13 (Content on Hover or Focus)**: under `200%`–`400%` OS screen magnification,
  moving the pointer onto the tooltip to pan across a column list dismisses the tooltip (`pointer-events: none`), pressing
  `Escape` does not dismiss it, and keyboard/tablet users never see canvas `data.more` or `.node-output-tip`.
- **Recommendation:** Render **output shape (`Symbol + outputLabel`)** and **`data.more`** persistently in the **Inspector**
  for the selected step; add `.react-flow__node:focus-visible > .hover-description`; make hover tips hoverable
  (`pointer-events: auto` with a `6 px` hover bridge) and `Escape`-dismissible.

### `ui-6` — `11×11 px` port handles and sub-`32 px` chrome icon controls strain pointer and touch targeting (WCAG 2.2 SC 2.5.8)
- **Evidence:** `.react-flow__handle` is `11×11 px` (`flow.css:1`); `.zoom-controls button` is `28×28 px` with `0` gap;
  `.icon-button` is `29×29 px` (`styles.css:19`, whereas `.config-close` is properly `44×44 px` at `styles.css:318`); and
  `#result-tabs button` is `~26–28 px` tall.
- **Recommendation:** Add a `24×24 px` (`36×36 px` on `@media (pointer: coarse)`) transparent `::before` hit halo around
  `.react-flow__handle` and `.panel-divider`, and raise `.icon-button`, `.zoom-controls button`, and `#result-tabs button`
  to at least **`32×32 px` desktop / `40×40 px` touch**.

### `ui-7` — Flat `65`-widget library scroll and passive `+ Add an input` rows slow pipeline construction
- **Evidence:** `src/app.ts:2443` renders all `~65` widgets in one vertical list, and `+ Add an input` / `+ Add a layer`
  (`src/canvas.tsx:48,90`) is a passive drop target rather than an interactive picker — even though
  [which-steps-follow-an-input.md](which-steps-follow-an-input.md) showed tight, predictable step transitions.
- **Recommendation:** Add a **"Fits selected step"** filter chip + collapsible `.library-group` accordions in
  `#node-library`, and make clicking `+ Add an input` (or an Inspector `+ Add next step…` button) open a keyboard-accessible
  popover to connect an existing canvas step or add-and-wire a compatible widget in one click.

### `ui-8` — Static `#map` SVG in `Results` lacks viewport zoom/pan and `Network`'s keyboard feature list
- **Evidence:** Catchment/basemap results use interactive Leaflet (`#catchment-map-host`), whereas vector spatial outputs
  render into static `<svg id="map" viewBox="0 0 850 295">` (`index.html:55`) without pan/zoom or the searchable,
  keyboard-focusable feature list (`.network-side`, `styles.css:2190-2203`) that `Shape as a network` provides.
- **Recommendation:** Add lightweight SVG zoom/pan + `Fit` controls (pointer + keyboard `+`/`−`/arrows) to `#map-panel`
  without altering SVG/PNG export, and pair spatial maps with a collapsible, keyboard-navigable feature list synchronized
  with map highlighting.

### `ui-9` — Residual inline Inspector parameters and ~150 numbered CSS tokens across four stylesheets
- **Evidence:** `study-area.css:31,42` still styles editable settings directly inside `#inspector-content`
  (`[data-catchment-param]`, `#catchment-output-mode`, `#polygon-source`, `#polygon-output-label`, `#network-json`),
  drifting from [inspector-surface-audit-2026-12-04.md](inspector-surface-audit-2026-12-04.md); meanwhile ~150 numbered
  tokens (`--text-faint-1`..`45`) repeat five times in `styles.css` while raw hexes in `flow.css` escape theming (`ui-1`).
- **Recommendation:** Migrate the remaining `#inspector-content` inputs into `openConfigDialog` (locked by a read-only
  Inspector DOM test) and add `validate:theme-tokens` banning unthemed hex literals in `flow.css`, `study-area.css`, and
  `src/*.tsx`.
- **Done 2026-12-24 (0.237):** the Inspector rules styled elements that no longer exist and are removed; the 217 numbered tokens are one value per family in every theme, with the canvas role, port and halo colours named; `validate:theme-tokens` bans numbered colour tokens everywhere and colour literals outside custom properties in `flow.css`, `study-area.css` and `src/*.tsx`. Recorded in TODO under `ui-9`.

---

## 4. Are `Configure…` dialogs as effective as they can be? (`cfg-1` to `cfg-6`)

`openConfigDialog` (`src/config-dialog.ts`) was a major leap forward over the 24 ad-hoc dialogs that preceded it: its
`15 px` `--ink` typography, `44×44 px` close target, transactional draft, dirty-close prompt, `Show me how it works`
walkthroughs, and `As SQL` tabs set a strong standard. Auditing all `40+` `openConfigDialog` call sites alongside the
remaining bespoke editors reveals **six structural bottlenecks** keeping `Configure…` from reaching peak effectiveness:

### `cfg-1` — Only 5 `Configure…` dialogs place `Preview` beside `Settings`; the rest bury live `Preview` below the fold next to `500 px` of empty space
- **Evidence:** (checked 2026-12-18: the five are exact — `previewBeside:true` appears at five call sites across four
  files and nowhere else. The denominator is an estimate, not a count: `openConfigDialog` is reached through helpers, so
  `grep` finds six direct call sites, and "~45 dialogs" is a count of widgets that configure, not of call sites.)
  - `styles.css:312` sizes `.config-dialog` to **`width: min(1100px, calc(100vw - 32px))`**, while `styles.css:390-392`
    caps every `<select>`, `<input>`, and `<textarea>` in `.config-body` at **`max-width: 34rem` (`544 px`)** in a single
    left-aligned column — leaving **`~500 px` of unused blank whitespace on the right half** of the `1100 px` dialog!
  - Only **five** widget dialogs enable `previewBeside: true` (`contour-lines-ui.ts:143`,
    `descriptive-statistics-ui.ts:34`, `genomic-ui.ts:76,492`, `raster-ui.ts:120` — all paired with `fullScreen: true`).
  - The remaining **~35–40 dialogs** (`two-by-two-ui.ts`, `ruleset-ui.ts`, `relate-ui.ts`, `select-ui.ts`, `chart-ui.ts`,
    `series-rate-ui.ts`, `detect-ui.ts`, `area-join-ui.ts`, `distance-ui.ts`, `spatial-autocorrelation-ui.ts`,
    `table-output-ui.ts`, etc.) stack `Preview` **vertically below** `Settings` and `Presentation` (`src/config-dialog.ts:221`).
- **Impact:** The core promise of `Configure…` (*"the preview is what they are deciding from"*, `styles.css:311`) breaks
  whenever `Settings` has more than 4–5 fields: mapping columns in `Two-by-two table`, tuning thresholds in `Apply ruleset`,
  or styling a `Chart` updates a `Preview` table/figure scrolled completely out of view below the fold, forcing constant
  up-and-down scrolling while nearly half the dialog's horizontal width sits empty.
- **Recommendation:** Make **`previewBeside: true` the automatic default in `openConfigDialog` whenever `parts.preview` is
  present** on viewports `>= 900 px` (without requiring `fullScreen: true`). `.config-beside` (`styles.css:2134-2139`)
  already implements a tested `minmax(320px, 2fr) 3fr` split with independent column scrolling and automatic single-column
  reflow below `900 px`.

### `cfg-2` — Major step editors still bypass `openConfigDialog`, fracturing typography, close targets, dirty-draft guards, and `Waiting for the run…` safety
- **Evidence:** Several heavily used step configuration surfaces still mount bespoke `<dialog>` elements outside
  `openConfigDialog`:
  1. `Study area` (`#area-dialog`, `index.html`, styled in `study-area.css`);
  2. `Point data` / `Polygon layer` / `Line layer` editor (`#input-dialog`, built in `src/input-data-ui.ts`, styled in
     `study-area.css`);
  3. `Tabular data` (`src/data-table-ui.ts`, built with `createElement('dialog')` + nested column chooser in
     `src/columns-dialog.ts`);
  4. `Map` layer manager (`#layer-dialog`, `index.html` — mutates live with a `Done` footer rather than `Cancel / Apply`);
  5. `Edit records` (`src/edit-records-ui.ts:141`);
  6. `Evidence` references (`#evidence-dialog`, `src/evidence-ui.ts:13`).
- **Corrected 2026-12-18 by a second reader:** this finding first listed seven and named `#dedup-review` as a
  `Deduplicate records` pair-review dialog. There is no such dialog: `#dedup-review` is a `<input type="number">` for
  the `reviewThreshold` parameter (`src/deduplicate-step-ui.ts:86`). `#data-table-dialog` does not exist either; the
  `Tabular data` dialog is built in script without that id. Six surfaces stand, not seven.
- **Impact:** Practitioners moving from `Study area` or `Tabular data` into `Relate a column` encounter `14 px` muted grey
  prose (`.area-draft`, `.evidence-body label`, `.input-inline>label` in `study-area.css`) instead of the `15 px`
  `--ink` that `.config-dialog p, li, label, td, th` sets (`styles.css:322`), `29×29 px` `.icon-button` `×` targets
  instead of `.config-close`'s `min-width: 44px; min-height: 44px`, inconsistent `Keep editing / Discard changes`
  protection on `Escape`, and no unified
  `Waiting for the run…` queue (`setRunInFlight`).
- **Recommendation:** Migrate the remaining step dialogs onto `openConfigDialog` (using `bodyOnce: true` + `previewBeside: true`
  for interactive Leaflet/pin editors) or share `openConfigDialog`'s header, `15 px` ink stylesheet, dirty-close guard, and
  run-in-flight queue across all seven.

### `cfg-3` — "Cold-pipeline" configuration degrades value dropdowns into error-prone free-text boxes before a full workflow run
- **Evidence:** When a practitioner wires `Tabular data -> Select rows -> Two-by-two table` (or edits `Select rows`) and
  opens `Configure…` on `Two-by-two table` *before* pressing `▶ Run workflow`, upstream intermediate tables are not yet
  materialized: `view.values[from]` is empty (`src/two-by-two-ui.ts:82-87`, falling back from `<select>` to raw `<input>`
  text boxes for `Exposed`, `Unexposed`, `Case`, `Non-case`), and `Preview` says *"Run the workflow once the table is
  connected, and the cells these settings make are counted here"* (`src/two-by-two-ui.ts:126`; similar fallback in
  `src/ruleset-ui.ts:456-457`).
- **Impact:** Typing categorical values blindly by hand invites case or whitespace mismatches (`"Yes"` vs. `"Y"`), turning
  workflow authoring into an awkward `Configure half-blind -> Apply -> Run workflow -> Re-open Configure -> Fix values -> Apply -> Run again`
  loop.
- **Recommendation:** When `openConfigDialog` opens on a step whose upstream connected inputs are fast synchronous/WASM
  transforms without pending network calls, lazily materialize upstream tables (or offer a one-click **`Run upstream steps
  for preview`** button inside `Preview`) so column schemas, distinct categorical `<select>` options, and live `Preview`
  counts are available on the first open.

### `cfg-4` — Multi-page wizard `Next` vs. `Apply` ambiguity in `Study design` and ungrouped form length in dense analytical dialogs
- **Evidence:**
  - `Study design` (`src/study-design-dialog.ts:227-244`) puts a multi-page questionnaire (`Page 1 of N`, `Back` / `Next`)
    inside `.config-body`, directly above `.config-foot`'s always-enabled primary green **`Apply`** button. On `Page 1`,
    `Next` (neutral secondary button) sits right above `Apply` (prominent green primary button), inviting premature
    submission before pages `2..N` (selection, confounding, measurement limitations) are even seen, with no clickable step
    bar showing section names or completion counts.
  - Conversely, single-page dialogs with 12–20 controls (`Chart`, `Regression`, `Map`, `Table`) present core required
    mappings and advanced options at equal visual weight.
- **Recommendation:**
  - Add a clickable **step progress strip** at the top of `Study design` (`1. Design ✓` · `2. Selection (1/3)` ·
    `3. Measurement (0/4)`), style `Next →` clearly for page progression, and label the footer button `Apply & close` (or
    note unanswered pages before closing).
  - In `Chart`, `Regression`, and `Table`, keep the 3–5 primary mappings open beside `Preview` and group optional
    diagnostics/formatting into `<details class="config-group">` disclosures whose `<summary>` echoes active non-default
    choices.

### `cfg-5` — Bottom-pinned refusal banners lack field-level `aria-invalid` linkage and re-fire `role="alert"` on every redraw
- **Evidence:** `src/config-dialog.ts:143, 240-243` renders `parts.message` only in `.config-message-slot` at the bottom
  of the dialog with `role="alert"`, without marking the offending `<input>`/`<select>` `aria-invalid="true"` or linking
  it via `aria-describedby`.
- **Impact:** In tall forms, practitioners must hunt upward to guess which field blocked `Apply`; screen readers navigating
  by form control are not told which control is invalid; and rebuilding `slot.innerHTML` with `role="alert"` on every
  keystroke while `parts.message` persists causes repetitive assertive screen-reader announcements.
- **Recommendation:** Extend `ConfigMessage` with optional `fieldId?: string` (auto-applying `aria-invalid="true"`,
  `aria-describedby`, and a `"Jump to field"` link), and emit `role="alert"` only when `parts.message.text` changes
  (`role="status"` across unchanged redraws).

### `cfg-6` — `body.innerHTML` redraws drop focus on un-ID'd controls, floating manuals collide with modals, and `Apply & run` is missing
- **Evidence:**
  1. `src/config-dialog.ts:189-192, 213, 256-260` replaces `body.innerHTML` on every `redraw()` and restores focus only if
     `active.id` is non-empty — dropping focus to `<dialog>`/`<body>` on dynamically indexed controls (`data-*` rows in
     rule/query builders) and resetting `<details open>` states and inner `.long-table-scroll` horizontal scroll offsets.
  2. Launching a manual or child editor from inside `Configure…` (`src/ruleset-ui.ts:459`, `styles.css:2175-2178`
     `placeManualFloat`) layers floating boxes or stacked `showModal()` backdrops over form fields at `150%`–`200%` zoom.
  3. Closing `Configure…` via `Apply` never runs the workflow: practitioners must still click `▶ Run workflow` and then
     switch to `Results`.
- **Recommendation:**
  1. Add a deterministic fallback focus locator (`data-*` signature or `[name, type, index]`) plus `<details>` and inner
     scroll preservation across `drawNow()` (enforced by a Playwright focus-retention sweep across all dialogs).
  2. Dock contextual widget manuals as a toggleable side column inside `.config-dialog` (reusing `.config-beside`) instead
     of reparenting `#widget-manual-float` over open modals, and prefer `ConfigSections.tabs` over modal-on-modal stacking.
  3. Add an **`Apply & run`** action (`Ctrl/Cmd + Enter`) beside `Apply` in `openConfigDialog` when the workflow is ready
     to run.

---

## 5. UI, UX, and low-vision accessibility of Identity and Credentials (`id-1` to `id-4`)

Fieldwork's local-first security model (`src/identity-ui.ts`, `src/credentials-ui.ts`, `src/session-keep.ts`,
`src/seal-ui.ts`) avoids central accounts while supporting cryptographic note signing, GitHub attestation, origin-bound
API tokens, and multi-recipient sealed backups. Auditing the end-to-end practitioner experience uncovers **four critical
usability and accessibility issues**:

### `id-1` — `#lock-warning` renders behind open modal `<dialog>` backdrops, becoming unreachable and invisible right before session lockout
- **Evidence:** `src/app.ts:8850-8860` appends `#lock-warning` (`role="alert"`, containing `#lock-keep` **"Keep them
  open"**) directly to `document.body` as a normal `<div>` (`document.body.append(warning)`). Meanwhile, `lastActivity` on
  `Identity` (`src/identity-ui.ts:192-198`) and `lastInteraction` on `Credentials` (`src/credentials-ui.ts:128-133`) only
  advance when events occur *inside `#identity-dialog` / `#credential-dialog`* or at the exact moment a signature/token is
  consumed — **not** while a practitioner reads or types elsewhere in Fieldwork.
- **Impact:**
  1. **Top-layer modal trap (WCAG 2.2.1 Timing Adjustable & 2.4.11 Focus Not Obscured):** Native `<dialog>.showModal()`
     places the active modal and its `::backdrop` in the browser's **top layer** and makes sibling `<body>` elements
     **inert**. If a practitioner spends 14 minutes reading full-text articles in `Appraise works` (`fullScreen: true`
     modal), writing SQL in `Query tables`, or authoring a long note in `Notes` before pressing `Save`, `#lock-warning`
     renders *underneath* the modal backdrop — **visually obscured and completely unclickable / unfocusable by mouse or
     keyboard** — so their open identity and credentials silently lock after 15 minutes without an operable warning!
  2. **Unexpected lock during active `Notes` authoring:** A practitioner actively typing an outbreak report in `Notes` for
     16 minutes before saving discovers at save time that their identity locked while their hands never left the keyboard.
- **Recommendation:**
  - Promote `#lock-warning` into the top layer (using `<dialog popover="manual">` / ` warning.showPopover()` or appending/
    mirroring the banner inside `document.querySelector('dialog[open]')` whenever a modal is active) so **`Keep them open`
    is visible and keyboard-reachable above every modal**, and add a Playwright test opening `Configure…`, advancing the
    clock to `14m 05s`, and clicking `#lock-keep` while the modal stays open.
  - Count active typing inside `Notes` editors (when an identity is open to sign notes) or display a quiet non-intrusive
    countdown pill on the `Identity` / `Credentials` buttons during the final 2 minutes.

### `id-2` — Split header placement, two competing notions of "who you are", and inconsistent modal chrome across `#identity-dialog` and `#credential-dialog`
- **Evidence:**
  - **Split placement:** `Identity` lives at the top right of `.app-header` (`index.html:18`), whereas `Credentials` sits
    one bar lower in `.project-bar` between `↑ Import` and `↓ Back up` (`index.html:22`).
  - **Competing identity states:** `src/identity-ui.ts:3` states *"an identity is not a credential"*, yet unlocking a
    GitHub token in `Credentials` (`src/credentials-ui.ts:141, 174`; `src/app.ts:8326-8336`) calls `attestIdentity(token)`
    and announces: *"Signed in to GitHub as … Projects you create will carry this name."* Meanwhile `#identity-dialog`
    still reports: *"No identity is open. Notes you save are kept with their versions, unsigned"* (`src/identity-ui.ts:267`),
    and `Back up -> This project, encrypted` reports *"No identity is open, so it cannot be sealed for you"*
    (`src/seal-ui.ts:44`).
  - **Inconsistent dialog frame:** Neither `#identity-dialog` (`src/identity-ui.ts:99-162`) nor `#credential-dialog`
    (`src/credentials-ui.ts:140-141`) includes a top-right `44×44 px` `×` close button; `#identity-dialog` uses `<h3>`
    instead of `<h2>` and is fixed in place, whereas `#credential-dialog` uses `<h2>` and `makeMovable`.
- **Impact:** Practitioners reasonably confuse *"Signed in to GitHub as @name"* (project metadata attribution only) with
  having an open signing/sealing `Identity` (`.fwid`), leading to accidentally unsigned notes or blocked encrypted backups,
  while hunting across two different bars for session security state.
- **Recommendation:**
  - Place `Identity` and `Credentials` **side by side** in the top-right session cluster of the Studio Header (`ui-2`),
    each showing clear lock/open badges.
  - Clarify the cross-link inside `#credential-dialog`: when a GitHub token confirms `@login` while no `.fwid` identity is
    open, append an explicit one-line note + button: *"Project authorship is set to …; your `.fwid` signing & backup
    identity is still closed — [Open Identity…]"*.
  - Give both `#identity-dialog` and `#credential-dialog` the standard `.config-head` (`<h2>` + `44×44 px` `×` button +
    `makeMovable` drag handle).

### `id-3` — Raw developer slugs, API-key wipe on metadata edits, overloaded unlock/download form, and unguarded dirty close in `Credentials`
- **Evidence:**
  1. **Five raw developer inputs (`src/credentials-ui.ts:141`):** Adding a credential asks the practitioner to type
     `Reference`, `Provider identifier` (raw internal slug: `github`, `carto`, `esri`, `supabase`, `ncbi`, `openalex`,
     etc.), `Label`, `Allowed HTTPS origin` (exact `https://api.github.com` URL), and `Repository` into plain text inputs
     with no provider `<select>` preset.
  2. **Secret wiped when editing a label or repository (`src/credentials-ui.ts:63-70, 152`):** Pressing `Edit` on an
     unlocked entry clears `#credential-secret` and throws `"Enter the API key again: it is not shown, so an edit needs
     it typed"` — forcing the user to find or regenerate a 90-character token just to fix a typo in `Label` or `Repository`!
  3. **Single overloaded form & silent loss of un-downloaded edits (`src/credentials-ui.ts:122, 141, 149`):** One long
     scrolling form mixes `Unlock`, `Start a new collection`, `Add or replace`, and `Download`, repurposing
     `#credential-password` from the *unlock* passphrase into the *new download* passphrase when `#credential-download-passphrase`
     unhides underneath it. Worse, pressing `Close` or `Escape` while `dirty === true` (keys added/edited in session memory
     but not yet downloaded to `.fwcredentials`) **closes without any confirmation prompt**, so the new key works for 15
     minutes and is permanently lost when the session locks.
- **Recommendation:**
  1. Replace free-text `Provider identifier` + `Allowed HTTPS origin` with a **Provider preset `<select>`** (`GitHub
     shared projects`, `CARTO basemaps`, `Esri basemaps`, `NCBI / PubMed`, `OpenAlex`, `Supabase`, `Custom HTTPS service…`)
     that auto-fills `Provider identifier` and `Allowed HTTPS origin` (leaving `Origin` editable only under `Custom`).
  2. In `editEntry` (`src/credentials-ui.ts:63`), keep the existing in-memory secret when `#credential-secret` is left
     blank (placeholder: `"Leave blank to keep the current API key, or paste a new key to replace it"`).
  3. Split `#credential-dialog` into two clean states matching `#identity-dialog` (**Locked:** `Open .fwcredentials` |
     `Start new collection`; **Unlocked:** active keys list + `+ Add key` + dedicated `Save .fwcredentials` prompt), and
     add `openConfigDialog`'s dirty-close warning whenever `dirty === true` and the user presses `Close`/`Escape` without
     downloading.

### `id-4` — Re-uploading `.fwid` from disk to edit profile fields, duplicate Downloads file drift, and missing "Show passphrase" toggles
- **Evidence:**
  1. In `#identity-dialog` (`src/identity-ui.ts:148-157`), even when an identity is **already open**, `Change your avatar,
     ORCID iD or affiliations` requires re-selecting the `.fwid` file from disk (`#identity-change-file`), re-typing its
     passphrase, and downloading a new `FWID-<name>.fwid` (which browsers save as `FWID-Name (1).fwid` alongside the old
     one in `Downloads`, creating confusion over which `.fwid` holds the updated affiliations or newly added sealing key).
  2. Across `#identity-dialog`, `#credential-dialog`, `#seal-dialog`, and `#package-dialog`, every 12+ character passphrase
     and API key box is `<input type="password" autocomplete="off">` with **no `Show / Hide` reveal toggle**.
- **Impact:** Low-vision practitioners typing 16–30 character passphrases or checking pasted tokens without visual
  confirmation face unnecessary lockout/mismatch friction (related to **WCAG 2.2 SC 3.3.8 Accessible Authentication**).
- **Recommendation:**
  - Add an accessible **`Show` / `Hide`** toggle button (`aria-pressed`, `type="button"`, automatically resetting to
    `password` on close/blur) beside passphrase and API-key inputs across `Identity`, `Credentials`, and `Back up`.
  - Where Chromium supports the File System Access API (`showSaveFilePicker`, with standard `<a download>` fallback on
    Safari/Firefox), offer **"Save over existing `.fwid` / `.fwcredentials` file…"** so profile updates and added keys
    update the practitioner's canonical file in place rather than spawning `FWID-Name (1).fwid` duplicates, and display
    the file's `updatedAt` date stamp on `#identity-open-part` before/upon unlock.

---

## 6. Prioritized remediation roadmap across Workspace, `Configure…`, and Identity/Credentials

| Priority & ID | Area | Problem | Concrete recommendation | Standard / verification gate |
| --- | --- | --- | --- | --- |
| **1 · `id-1`** | Identity & Credentials | `#lock-warning` renders behind modal `<dialog>` backdrops (inert & obscured during long `Appraise` / `Configure…` work); active `Notes` typing does not count as use | Render `#lock-warning` in the top layer (`popover="manual"` or mirrored inside `dialog[open]`); count `Notes` authoring toward open-identity activity | WCAG 2.2 **2.2.1** (Timing Adjustable) & **2.4.11**; Playwright modal + clock-advance lock-warning test |
| **2 · `ui-1`** | Canvas & Themes | Unselected edges at `2.05:1` (Light) & `2.18:1` (High contrast); selected edges drop to `1.86:1` in Dark mode; unthemed pastel node icons | Replace inline hex strokes in `src/canvas.tsx` with 3-theme CSS variables (`>= 4.5:1` unselected, `>= 7:1` selected/contrast) and theme `.node[data-node-role]` in `flow.css` | WCAG 2.2 **1.4.11** (`>= 3:1` non-text); Playwright 3-theme edge contrast gate |
| **3 · `cfg-1` & `cfg-3`** | `Configure…` Dialogs | ~40 `Configure…` dialogs stack `Preview` below the fold next to `500 px` of blank right-side whitespace; cold pipelines degrade value dropdowns to raw text inputs | Default `openConfigDialog` to `previewBeside: true` (`>= 900 px`) whenever `parts.preview` exists; lazily materialize fast upstream tables for live value `<select>`s & previews | Preview visibility above-the-fold check at `1280×800`; cold-pipeline `Two-by-two` preview test |
| **4 · `id-2`, `id-3`, `id-4`** | Identity & Credentials | Split bar buttons; GitHub token name vs. closed `.fwid` confusion; raw provider/origin slugs; `Edit` wipes API secret; unguarded dirty close; no `Show passphrase` | Co-locate `Identity` + `Credentials` in header; add Provider preset `<select>`; keep existing API secret on metadata `Edit`; guard dirty `Credentials` close; add `Show/Hide` passphrase buttons | Zero-data-loss dirty-close browser test; keyboard + low-vision auth walkthrough |
| **5 · `ui-5` & `ui-6`** | Canvas, Ports & Chrome | Hover-only `pointer-events: none` tooltips vanish under screen magnifiers and miss keyboard/touch; `11×11 px` port handles | Show output shape & `data.more` in Inspector; make hover tips hoverable, `Escape`-dismissible & `:focus-visible`-triggered; add `24×24 px` (`36 px` touch) port hit halos & `>= 32 px` icon buttons | WCAG 2.2 **1.4.13** (Hover/Focus) & **2.5.8** (Target Size `>= 24×24 px`) |
| **6 · `ui-2` & `ui-3`** | Top Chrome & Inspector | Four top bars (`285+ px`) cause double vertical scrollbars on laptops; non-collapsible `292 px` Inspector squeezes 150%–200% zoom | Consolidate four top bars into two `48 px` bars (`100dvh` shell); add symmetric `Hide Inspector` toggle (`Ctrl/Cmd + ]`) | WCAG 2.2 **1.4.4** (200% zoom) & **1.4.10** (Reflow without nested scrollbars) |
| **7 · `cfg-2`, `cfg-4`, `cfg-5`, `cfg-6`** | `Configure…` Dialogs | 7 bespoke editors bypass `openConfigDialog`; `Study design` `Next` vs. `Apply` collision; bottom-only `role="alert"` chatter; `body.innerHTML` focus drop; no `Apply & run` | Align 7 bespoke dialogs with `openConfigDialog`; add `Study design` step progress bar; add `fieldId` `aria-invalid` linkage; preserve un-ID'd focus & `<details>` state; dock manuals; add `Apply & run` | WCAG 2.2 **2.4.3 / 3.3.1 / 4.1.3**; Playwright focus-retention sweep across all `Configure…` dialogs |
| **8 · `ui-4` & `ui-7`** | Workflow ↔ Results & Library | 5-click round trip between `Results` and `Configure…`; scrolling 65 flat tiles and passive `+ Add an input` rows | Add `Open in Results ›`; sync `#result-tabs` with Inspector (`Configure…` + `Run` inside `Results`); add `"Fits selected step"` library filter & interactive `+ Add an input` picker | Task-step reduction (`5` -> `2` clicks) & E2E workflow-assembly test |
| **9 · `ui-8` & `ui-9`** | Spatial Results, Inspector & CSS | Static `#map` SVG lacks zoom/pan and keyboard feature list; residual inline Inspector settings; raw hexes bypass themes | Add SVG zoom/pan + `Network`-style keyboard feature list to `#map`; finish migrating inline Inspector settings to `Configure…`; add `validate:theme-tokens` | WCAG 2.2 **1.1.1 / 2.1.1** on maps; read-only Inspector DOM gate; CSS token gate |
