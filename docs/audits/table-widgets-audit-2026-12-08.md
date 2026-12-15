# Audit — Table-Related Widgets: Wide-Format Leakage, Configure Clarity & Walkthrough Alignment

_Created 2026-12-08 · Updated 2026-12-15_

**Audited state:** `next-batch-0.221` @ `03bcaf80`.
**Follows:** [`wide-format-audit.md`](wide-format-audit.md) (2026-11-25).
**Widgets audited (all 20 active table-producing / table-consuming widgets):** `table_input`, `table_output`, `select_rows`, `group_table`, `relate_table`, `append_rows`, `one_row_per_value`, `deduplicate_records`, `map_terms_to_vocabulary`, `join_table_to_area`, `case_series`, `rate`, `two_by_two`, `regression`, `detect_unusual_counts`, `transmission_chains`, `shape_table_as_network`, and the literature table widgets (`find_literature_for_terms`, `appraise_works`, `appraised_works_table`).

**Validated 2026-12-09** against `next-batch-0.222`: each finding of section 1 read in the code, then fixed from a failing
test or found not to be a defect. Sections 2 to 4 are proposals for how the dialogs and walkthroughs should be laid out;
they are not acted on, and wait for the practitioner. See [Validation, 2026-12-09](#validation-2026-12-09).

---

## Executive summary

Three practitioner concerns were audited directly against the current source code and confirmed:

1. **Long-format language & internal melt artifacts still leak onto the surface across 9+ widgets.** The 2026-11-25 audit fixed most table row previews via `wideFrame`/`wideCells`, and a 2026-11-30 pass cleaned up several pickers — but the internal `measure` key, `valueField`, melted row counts, and *"key column"* / *"one row per measure"* language still leak into Configure dropdowns, Inspector sentences, previews, and column-mapping grids (most visibly in `group_table`, `append_rows`, `relate_table`, `rate`, `select_rows`, `two_by_two`, and `table_input`).
2. **Configure dialogs are hard to understand because they flatten every edge case to the same visual weight.** Routine choices sit inside dense walls of 10–20 controls mixed with database jargon (`Key columns to keep`, `Value column`, `Create a new primary key`), audit-style disclaimer paragraphs, and no concise *"Input shape → Output shape"* summary at the top.
3. **"Show me how it works" explains the algorithm on a toy 3-column table, not how Configure controls shape the output.** Every walkthrough omits the exact controls users struggle with most (multi-column `group_table` + `Share within`, `append_rows` column alignment grid, `relate_table` multi-column / date-window / lag-shift joins, `select_rows` separator), covers up the Configure dialog as a separate modal, and uses different labels than the dialog underneath.

---

## 1. Where long-format language & views still leak on wide tables

Even when a practitioner uploads a standard wide spreadsheet (one row per record, one column per variable), Fieldwork melts it internally into `(subjectKeys..., measure, value)` rows. Here is every place that internal representation still shows through:

| Widget | Source location | Exact leak on a wide origin table |
| --- | --- | --- |
| **Tabular data (`table_input`)** | `src/data-table-ui.ts:215`, `276-302`, `1606` | Intro text tells the user *"the rest of the application reads one long table, and this converts."* Forces choosing `Key columns` vs `Value columns` + a single `Unit of the value` (even when wide spreadsheets have numeric columns in different units) + `Convert the source table on each run` (*"melted when the workflow runs"*). Inspector counts `missingValueCount` across melted cells. |
| **Total within groups (`group_table`)** | `src/table-steps-ui.ts:336`, `src/group-ui.ts:33-78` | **Severe leak:** `table-steps-ui.ts:336` passes raw `table.keys` (not `fileKeyColumns(table)`) and raw `table.valueField` (`"value"`). On a wide file, `Key columns to keep` shows the synthetic `measure` column as a checkbox, and `Column to total` defaults to `"value"` and lists `measure`, while hiding all of the wide file's actual numeric columns (e.g., `cases`, `deaths`, `hours`). Labels use *"Key columns to keep"* throughout. |
| **Append rows (`append_rows`)** | `src/append-ui.ts:102-111`, `130-158` | **Severe leak:** `Before` renders each table wide (`dataTableMarkup`), but the `Columns` alignment grid right above it reads `t.keys` — showing the synthetic `measure` column and omitting the wide file's numeric columns. Meanwhile `Value column` asks *"Stack every value column as"* and claims *"All must measure the same thing in the same unit"*. |
| **Relate a column (`relate_table`)** | `src/relate-ui.ts:240-272`, `254`, `330-381` | `made` (`measure`) is filtered out of `Bring across`, but not out of `Matched on`, `The same, in the second table`, `And also matched on`, or the date/period selectors. Also `And also bring` (`L254`) omits the wide second table's `fileColumns`, so you cannot bring a second numeric column from a wide table. Preview counts melted `table.rowCount` and `g.rows` (`L330`, `L359`, `L380`) and prints *"one value per row"* (`L381`) when `wideFrame` declines. |
| **Select rows (`select_rows`)** | `src/select-ui.ts:80`, `97`, `151`, `src/table-steps-ui.ts:310` | Label says *"Key column to choose by"*. Exposes `measure` in the dropdown as *"which of its columns: …"* — mixing column projection into a row-filtering widget. Preview switches from *"records"* to melted *"rows"* when filtering on `measure`, and Inspector Result always says *"rows kept"*. |
| **Rate (`rate`)** | `src/series-rate-ui.ts:31`, `185`, `207-220` | **Inspector contradiction:** When a wide file arrives, `L185` sets `draft.tableForm = 'long'` internally, so `rateSentence` (`L31`) tells the user *"from a table with one row per measure"* even though their file was wide. Checkbox `L220` also exposes long-format output: *"The table then has one row for the proportion and one for each limit."* |
| **Two-by-two (`two_by_two`)** | `src/two-by-two-ui.ts:90-96`, `src/table-steps-ui.ts:349` | Non-line-list mode (`events and units at risk` or aggregated `cases and non-cases`) expects a melted long table where `"deaths"` and `"houses"` are values inside one outcome column — yet `table-steps-ui.ts:349` uses `fileKeyColumns(table)` to hide `measure`, making aggregated wide tables awkward or unreachable in `rates` mode. |
| **Detect unusual counts (`detect_unusual_counts`)** | `src/detect-ui.ts:217`, `233` | `Before` prints melted `t.rows.length` right above a widened `wideCells(t)` table; `After` says *"the step hands on every series, each period's five measures."* |
| **Join to study area (`join_table_to_area`)** | `src/area-join-ui.ts:96`, `104` | `Before` prints melted `t.rows.length` under a widened table; `Frames from` injects `measure` as *"each of its columns: …"* right below `Column to map`. |

By contrast, `one_row_per_value` (`src/one-row-per-value-ui.ts`), `map_terms_to_vocabulary` (`src/vocabulary-map-ui.ts`), `deduplicate_records` (`src/deduplicate-step-ui.ts`), and `regression` (`src/table-steps-ui.ts:157-162`) already hide the melt cleanly using `fileKeyColumns` / `wideRecords`.

---

## 2. Why table Configure dialogs are hard to understand

Across the table widget family, five structural patterns drive cognitive load:

### A. Zero progressive disclosure — common tasks drowned by edge-case controls
- **`relate_table`** (`src/relate-ui.ts:259-434`) puts 16+ settings controls, 6 preview subsections (overlap bar, spelling table, numeric shares table, rate-multiplier calculator, machined Methods prose, joined table), and 4 decision subsections into one dialog. Over 70% of the dialog (spelling thresholds, drop-words, date-within-period windows, multi-day lag shifts, `Bring it in as`, multi-match fan-out) is specialized and should sit inside collapsed `<details>` groups (*"Matching options"*, *"Match a date within a period / lag shifts"*) rather than between the 3 primary controls (`Match column in Table 1`, `Match column in Table 2`, `Columns to bring across`).
- **`table_input`** (`src/data-table-ui.ts:208-310`) exposes internal mechanics (`Shape of the file`, `Key columns`, `Value columns`, `List the distinct values of`, `Convert the source table on each run`) on every normal CSV/Excel upload.
- **`rate`** (`src/series-rate-ui.ts:203-228`) and **`regression`** (`src/table-steps-ui.ts:169-227`) mix essential selections (`Numerator`/`Denominator`, `Outcome`/`Exposure`) with optional provenance or advanced statistical knobs (`Band width`, `Smallest denominator`, `Numerator period`, `Denominator vintage`, `HAC lags`, `follows the shift`) at identical visual hierarchy.

### B. Confusing or actively wrong labels
- **`group_table`** (`src/group-ui.ts:75`): Label stays **`Column to total`** even when `Aggregate` is set to **Mean**, **Median**, **Minimum**, or **Maximum**. And **`Key columns to keep`** frames grouping backward (practitioners think *"Group by"*, not *"which key columns to keep so the others disappear"*).
- **`two_by_two`** (`src/two-by-two-ui.ts:98-110`): In line-list mode (`Each row is one subject`), the `Exposed` and `Unexposed` dropdowns render **above** the `Exposures to compare` checkboxes, so users pick exposed/unexposed values before seeing which exposure columns are checked.
- **`select_rows`** (`src/select-ui.ts:177-178`): Ticking/unticking checkboxes silently controls output row sort order (*"in the order you name them"*) with no visible rank/order indicator.
- **`case_series`**, **`rate`**, **`deduplicate_records`**: Still ask the user to manually declare *"Records arrive as: points / a table"* (disconnecting wired edges when switched), unlike `apply_ruleset` which automatically follows what is connected on the canvas.

### C. Output shape is buried instead of led with
- None of the table Configure dialogs open with a scannable **shape summary** (*"In: 140 rows × 7 columns → Out: 12 rows × 3 columns — one row per `region`, keeping `region`, `cases`, `% of all`"*).
- Instead, the user has to scroll past dense settings and multiple diagnostic panels to reach `After` at the bottom of the preview pane to discover what columns and grain the step will actually produce.

### D. Prose-heavy hints & audit footnotes inline
- Many help strings read like methodological essays or internal rationales (e.g., `src/data-table-ui.ts:215`, `src/data-table-ui.ts:292`, `src/series-rate-ui.ts:220`, `src/group-ui.ts:87`). Users scanning a Configure dialog need short **action → effect** cues (*"Rows with empty values are excluded from the mean"*), with deeper rationale tucked behind a disclosure or manual link.

### E. Cold-start degradation before the first run
- Before a workflow has been run once, `select_rows`, `group_table`, `append_rows`, `one_row_per_value`, `detect_unusual_counts`, and `map_terms_to_vocabulary` fall back to raw textareas or empty disabled dropdowns (*"Run the workflow once"*). Even when columns are knowable from upstream metadata, the preview disappears — forcing a confusing "configure blind → run → reopen Configure" loop.

---

## 3. Why "Show me how it works" does not match the Configure dialog

Reading [`src/table-walkthrough.ts`](../../src/table-walkthrough.ts), [`src/table-walkthroughs.ts`](../../src/table-walkthroughs.ts), [`src/relate-walkthrough.ts`](../../src/relate-walkthrough.ts), and `src/detect-ui.ts:104-169` reveals four root causes:

### 1. Walkthroughs teach the row algorithm, not which Configure settings shape the output
- Every walkthrough runs a step-by-step row animation (*"Alpha is North: kept. Beta is South: set aside..."*), but never names or points to the Configure controls that produced that behavior.
- Because `openWalkthrough()` opens a separate modal dialog on top of Configure (`src/table-walkthrough.ts:88-89`), the user cannot see the Configure controls while stepping through, nor toggle a setting to see how the shaped output changes.

### 2. Major output-shaping controls in Configure are absent from "Show me how"

| Widget | Controls in Configure that shape the output | What "Show me how" actually demonstrates | Gap (missing from walkthrough) |
| --- | --- | --- | --- |
| **Total within groups** (`src/group-ui.ts`) | Multi-column `by`, `Aggregate`, `Column to total`, `Exclude empty cells`, `Add share %`, `Share within` | Single-column `region` group, `aggregate`, `excludeMissing` only (`src/table-walkthroughs.ts:108-144`) | **Missing:** multi-column grouping, choosing `Column to total`, `Add share %`, `Share within` (the most confusing control), and wide multi-column totalling. |
| **Append rows** (`src/append-ui.ts`) | `Columns` alignment/rename grid (`stackUnder`), `Value column` stacking (`valuesAs`), `Name source` + numeric labels, `New primary key`, 3+ tables | Only `nameSource` on two tiny tables whose columns already match identically (`src/table-walkthroughs.ts:26-59`) | **Missing:** the entire `Columns` alignment/rename grid (the core task in Configure), mismatched value columns, primary key creation, and wide spreadsheets. |
| **Relate a column** (`src/relate-ui.ts`) | Differently named keys (`rightOn`), composite keys (`alsoOn`), `Bring across` + `Bring it in as` + `And also bring`, spelling words/threshold, `Several matches`, `Date within period`, `Shifts in days`, unmatched `Decisions` | Only `exact`/`fuzzy`, `several`, and `drop`/`keep` on two tables with identical `district` key names (`src/relate-walkthrough.ts:30-109`) | **Missing:** differently named join keys, composite keys, bringing multiple columns / renaming, `Date within period`, lag `Shifts in days`, and drop-words/spelling decisions. |
| **Select rows** (`src/select-ui.ts`) | `mode` (`values`/`leave-out`/`range`), `separator` (multi-value cells), value tick ordering, wide column vs record selection | Only `mode` on a 5-row flat table (`src/table-walkthroughs.ts:62-102`) | **Missing:** multi-value cell `separator`, wide-table behavior, and how tick order controls output row order. |
| **Join table to area** (`src/area-join-ui.ts`) | `Column naming each part`, `Match names`, `Column to map`, `Frames from`, `Shade by a class` | Only `normalisation` (`fuzzy`/`exact`) | **Missing:** choosing `Column to map`, `Frames from` (multi-frame maps), and `Shade by a class`. |
| **Detect unusual counts** (`src/detect-ui.ts`) | Time column, `A series for each`, `Method`, and 3–5 method parameters | Hardcoded default numbers for `method` only (`src/detect-ui.ts:104-169`) | **Missing:** user's chosen parameters, multi-series (`groupField`), and how output columns (`observed`/`expected`/`threshold`/`signal`) are shaped. |
| **No walkthrough at all** | `table_input`, `one_row_per_value`, `two_by_two`, `rate`, `case_series`, `regression`, `deduplicate_records`, `map_terms_to_vocabulary`, `table_output` | — | 9 table widgets — including some of the hardest (`two_by_two`, `rate`, `table_input`, `one_row_per_value`) — have no walkthrough at all. |

### 3. Different vocabulary between Configure and Walkthrough
- Walkthrough says *"smallest"*, *"largest"*, *"total"*, *"leave empty cells out"*, *"set aside"*.
- Configure says *"Minimum"*, *"Maximum"*, *"Sum"*, *"Total what is present, excluding empty cells"*, *"left out"*, *"Key columns to keep"*.
- A user reading the walkthrough still has to translate its wording back to the actual controls in Configure.

### 4. Toy tables never look like real wide tables
- All table walkthroughs use tiny 2–3 column flat tables (`district, cases`). They never demonstrate what happens when a realistic wide spreadsheet (multiple categorical + numeric columns) passes through `group_table`, `select_rows`, `append_rows`, or `relate_table`.

---

## 4. Recommended remediation plan

### Phase 1 — Eliminate remaining wide-to-long leaks (highest immediate clarity gain)
1. **`group_table` (`src/table-steps-ui.ts:336`, `src/group-ui.ts`):**
   - Pass `fileKeyColumns(table)` for grouping columns (hiding synthetic `measure`).
   - On a wide table, populate the summary-column picker with the wide file's actual numeric columns (plus an explicit *"Every numeric column"* option matching current default behavior), never `"value"` or `measure`.
   - Rename *"Key columns to keep"* → **`Group by (one row per combination)`** and *"Column to total"* → dynamic **`Column to summarize`** (matching the chosen aggregate).
2. **`append_rows` (`src/append-ui.ts`):**
   - Build the `Columns` alignment grid over each table's file-level columns (wide columns when wide, never showing synthetic `measure` or collapsing numeric columns into `valueField`), and only show the `Value column` block for natively long tables.
3. **`relate_table` (`src/relate-ui.ts`):**
   - Filter synthetic `made` (`measure`) out of `hereColumns` and `thereColumns` (so `Matched on`, `And also matched on`, and date selectors never show `measure`).
   - Add wide `fileColumns` to `alsoBringable` (`L254`) so users can bring multiple numeric columns from a wide second table.
   - Count records (via `recordsSaid` / `wideRecords`), not melted `table.rowCount` / `g.rows`, everywhere in Preview and Decisions.
4. **`rate`, `select_rows`, `detect_unusual_counts`, `join_table_to_area`, `table_input`:**
   - Fix `rateSentence` (`src/series-rate-ui.ts:31`) so wide files never say *"from a table with one row per measure"*.
   - Replace *"Key column"* jargon in `select_rows` and `group_table` with **`Column`**.
   - Separate `select_rows`'s wide-column projection from its row-filter column picker (or label it explicitly as *"Keep only some columns"* vs *"Keep only some rows"*).
   - Report record counts (not melted `t.rows.length`) in `detect_unusual_counts` and `join_table_to_area` `Before` headers.
   - In `table_input`, tuck internal melt prose (*"the rest of the application reads one long table"*, `Convert on each run`, `List the distinct values of`) behind an **Advanced / Import options** `<details>` section.

### Phase 2 — Restructure Configure dialogs around "Shape in → Choices → Shape out"
1. **Standard 2-tier Settings layout for every table Configure dialog:**
   - **Primary choices (always visible, 2–4 controls max):** What columns go in, what operation runs, what columns come out.
   - **Advanced / Options (`<details>`, collapsed by default unless active):** e.g., in `relate_table`: *"Matching & spelling options"*, *"Date-within-period & day shifts"*; in `rate`: *"Denominator minimum, bands & vintage"*; in `table_input`: *"Long-format / import options"*.
2. **Add a 1-line "Output shape" banner at the top of Preview:**
   - Example: `480 rows × 6 columns → 12 rows × 3 columns (one row per region: region, hours, % of all)` — so the user immediately sees how every control reshapes the table before scrolling.
3. **Auto-detect input type from the canvas** in `case_series`, `rate`, and `deduplicate_records` (just like `apply_ruleset` already does), removing the manual *"Records arrive as"* switch.
4. **Fix `two_by_two` line-list control order:** Put `Exposures to compare` above `Exposed` / `Unexposed` values, and allow wide aggregated tables to pick two numeric columns directly (`Events column`, `Units at risk column`) without requiring a melted `outcomeColumn`.

### Phase 3 — Redesign "Show me how" as a Configure-mirroring shape guide
1. **Mirror the actual Configure controls 1:1:** Each walkthrough step should name the exact Configure control and show how changing it changes the output table's columns and rows (e.g., in `group_table`: toggling `Group by`, `Share %`, and `Share within`; in `append_rows`: aligning two differently named columns in the `Columns` grid; in `relate_table`: matching differently named keys, bringing multiple columns, and handling unmatched rows).
2. **Use realistic wide 4–5 column example tables** (not 2-column long stubs) so users see how real spreadsheets behave.
3. **Make "Show me how" interactive or side-by-side** (a quick control-pill switcher inside the walkthrough using the exact same labels as Configure), instead of a static animation that hides the controls it is supposed to explain.
4. **Close walkthrough coverage gaps:** Add concise shape-guide walkthroughs for `one_row_per_value`, `two_by_two`, and `rate` first.

---

## Validation, 2026-12-09

Each row of section 1, read in the code of `next-batch-0.222`. Tests: `tests/table-widgets-audit.test.mjs` (5) and
`tests/table-widgets-audit.browser.mjs` (2), Chromium.

| Finding | Read in the code | Done |
| --- | --- | --- |
| table-1, Total within groups offers the melt column and hides the file's columns | Confirmed: `table-steps-ui.ts` passed `table.keys` and `valueField` | Fixed: `groupPickers` offers the file's columns; one column of numbers can be totalled alone (`groupTable`); the picker is named for the aggregate |
| table-2, Append rows' grid reads the melt column | Confirmed, and worse: two wide files stacked gave a long table with no wide mark, and a new key numbered each value | Fixed: the grid lists `fileColumnsOf`; a column of numbers can be stacked under another name; a stack of wide files stays wide; a new key numbers records |
| table-3, Relate a column offers the melt column to match on | Confirmed for Matched on, The same, And also matched on and the date lists | Fixed: `matchable` |
| table-4, Relate's And also bring omits a wide file's columns | Confirmed; the run itself reads only key columns for it | Fixed 2026-12-12 (0.228): offered in the dialog, and the run brings each as a number in the table's unit; tests/relate-wide.test.mjs and tests/relate-also-brings-a-wide-files-columns.browser.mjs failed first |
| table-5, Relate's preview counts melted rows | Confirmed 2026-12-15: a census read wide, two counties, previewed as *6 rows* | Fixed 2026-12-15 (Relate a column 0.20.2): the preview says the records, *2 records*; `tests/relate-preview-counts-records.browser.mjs` |
| table-6, Select rows offers "which of its columns" | Deliberate (2026-11-30, the pickers' group C): choosing it keeps or drops whole columns | Not a defect; whether to split it from row choice is a design question |
| table-7, Rate's sentence says "one row per measure" for a wide file | Confirmed | Fixed |
| table-8, Two-by-two on aggregated wide tables | Not reproduced; `fileKeyColumns` is used on purpose | Open, needs a worked case |
| table-9, Detect unusual counts' Before counts melted rows | Confirmed | Fixed: records counted |
| table-10, Join's Frames from offers "each of its columns" | Deliberate (2026-11-30, Nigeria's years) | Not a defect |
| table-11, Join's Before counts melted rows | Confirmed in the "first N of M rows" line | Fixed |
| table-12, Two-by-two's Exposed and Unexposed above Exposures to compare | The order is by design: the values are chosen first, then the columns holding them are offered | Not a defect; whether it reads well is the practitioner's to judge |
| table-13, Tabular data's intro and Key and Value columns | Confirmed as text | Open: product text, the practitioner's to write |

Found while validating, outside the audit: Regression's rows with their residuals (new in 0.222) were marked wide
without their subject keys, so Join's Configure… threw before its dialog showed. Fixed from a failing test
(`tests/regression-linear.test.mjs`, `tests/join-after-residual-rows.browser.mjs`); it was what stopped the dengue
example's seventh workflow at step 115.

**Not established:** that the fixed pickers read clearly to a practitioner. The dialogs were not tried by one. Three of
the new tests (group pickers, Rate's sentence, Detect's count) were first run against a build that lacked the modules
they import, so their red was read from the old code, not seen.

