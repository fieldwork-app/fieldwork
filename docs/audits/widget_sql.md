# Widget SQL audit: execution, coverage, and shape equivalence

_Finding ids renamed 2026-12-18 from `SQL-01`…`SQL-21` to `sql-1`…`sql-21`, the house form ([[readable-finding-names]]): one id per finding, no letter codes and no leading zeros. Commits and pull-request replies written before that date name the old form; they are the same findings._

_Created 2026-12-17 · Updated 2026-12-18_

## 1. Executive summary

This audit examines every table-manipulating and table-transforming widget in Fieldwork across two questions:

1. **Process and consistency:** Do table-transforming widgets consistently emit the SQL commands that shape their output, and do they actually execute SQL to produce that output?
2. **Equivalence across input shapes:** Does each emitted SQL command accurately reproduce the widget's output `DataTable` across Fieldwork's input shapes (`long`, melted `wide`, keys-only `valueField: ""`, `numericKeys`, ragged missing cells, duplicate keys, and refusal states), both in raw SQLite (`sql.js` 3.49.1 WASM) and when pasted into **Query tables with SQL** (`query_tables`)?

### Headline answers

- **Only 1 of 65 active widgets executes SQL.** `query_tables` (*Query tables with SQL*, `src/query-tables.ts`) is the sole step that runs `sql.js` at runtime and records its SQL query in the run receipt.
- **Five widgets emit read-only, post-hoc SQL that is never executed.** `select_rows`, `group_table`, `append_rows`, `relate_table`, and `apply_ruleset` (on a table input) compute their outputs in TypeScript (or EYE-JS N3) and render an Inspector-only `As SQL` block via `src/sql-equivalent.ts` *after* upstream data arrives. Their SQL is absent from receipts, N3 provenance, machined notes, and workflow exports.
- **Five pure relational table-reshaping widgets (plus two table boundary widgets) emit no SQL at all.** `one_row_per_value`, `map_terms_to_vocabulary`, `deduplicate_records` (in `format: "table"` mode), `appraise_works`, and `appraised_works_table` perform deterministic relational projections, joins, unnests, and group aggregations in TypeScript with zero `As SQL` surface.
- **Several emitted queries are data-dependent rather than schema-invariant.** `selectRowsSql`, `groupTableSql`, `relateTableSql`, and `applyRulesetSql` inspect cell values in the *current* input batch to decide SQL types, `REPLACE(...)` punctuation chains, space-folding depth, or enumerated `IN (...)` literals (even emitting `WHERE ... AND 0` when no current row matches a term). Pasting that SQL into `query_tables` silently breaks when upstream rows change under the same schema.
- **Live execution in `sql.js` 3.49.1 uncovered 19 concrete divergences (6 High, 8 Medium, 5 Low),** including total data loss on wide-plus-long `append_rows`, lexicographic comparison and zero-imputed `AVG` on `numericKeys` columns inside `query_tables`, row-order inversions in `group_table`, false rule firing on shared output columns in `apply_ruleset`, whitespace ranking inversions in `select_rows`, refusal-parity failures where `As SQL` outputs runnable queries that silently coerce invalid text to `0.0` when the widget itself refuses to run, and wide/long `DataTable` shape mutations when round-tripping `As SQL` through `query_tables`.

### Summary of findings

| ID | Severity | Widget / module | Finding |
| --- | --- | --- | --- |
| `sql-1` | High | `query_tables`, `sqlRowsOf`, `query-builder` | `sqlRowsOf` ignores `DataTable.numericKeys`, loading numeric key columns into SQLite as `TEXT` (`""` for missing): `WHERE "pop" > 50` compares lexicographically (`"9" > "50"` kept, `"100"` dropped), `AVG` imputes `""` as `0.0`, and the form builder refuses arithmetic on `numericKeys`. |
| `sql-2` | High | `query_tables` round-trip (`relate_table`, `apply_ruleset`) | Pasting `relate_table` or `apply_ruleset` `As SQL` into `query_tables` melts 2+ numeric columns into a `wide` table (losing `numericKeys` and `unit`), unless at least one row is empty (`""`), which flips the output back to `long` text keys. |
| `sql-3` | Medium | `relate_table`, `append_rows` | Two upstream steps sharing a label (such as the default `"Tabular data"`) run cleanly on separate ports, but `As SQL` emits self-referencing `FROM "Tabular data"` clauses that query one table twice in SQLite and are refused by `query_tables`. |
| `sql-4` | High | `append_rows` (`appendRowsSql`) | Appending a melted `wide` table and a `long` table sharing `valueField` emits `'' AS "measure", NULL AS "value"` for the wide input, wiping out 100% of its values and collapsing its row count. |
| `sql-5` | Low | `append_rows` (`appendTables` + `appendRowsSql`) | Appending two `wide` tables with different `measureKey` names (`"variable"` vs `"measure"`) fails auto-alignment because `lineUpOf` proposes stacking `measure` while `tableColumns` hides `measureKey`. |
| `sql-6` | High | `select_rows` (`selectRowsSql` `first`) | Whitespace-only cells (`"   "`) are skipped as empty by `selectFirst`, but pass `<> ''` in `selectRowsSql`, cast to `0.0` in SQLite, and rank ahead of positive numbers. |
| `sql-7` | Medium | `select_rows` (`selectRowsSql` refusals) | `selectRowsSql` skips `selectFirst` / `selectRange` validation: when the step refuses non-numeric text, unit-suffixed `numericKeys` (`"4 hours"`), mixed date/text columns, whitespace cells, non-ISO date suffixes (`"2024-01-05-draft"`), or `valueField` ranges, `As SQL` still emits a query that coerces invalid text to `0.0`. |
| `sql-8` | Low | `select_rows` → `query_tables` | Keeping a single measure column on a `wide` table preserves `wide` provenance in `select_rows`, whereas running its `SELECT "district", "cases"` query in `query_tables` collapses the output to a `long` table. |
| `sql-9` | High | `group_table` (`groupTableSql` ordering) | `ORDER BY CAST(col AS REAL)` lacks a `MIN(rowid)` tie-breaker and parses scientific notation differently from TypeScript's `/^\s*(-?\d+(?:\.\d+)?)/`: tied prefixes (`"2020-02"` before `"2020-01"`, `"5"` before `"05"`) and `"1e3"` vs `"2"` return rows in the wrong order. |
| `sql-10` | Medium | `group_table` (`groupTableSql` keys-only & `COUNT`) | On keys-only tables (`valueField: ""`), default `sum` emits `AS ""`; on `count`, grouping by a column already named `"rows"` (or `record.many`) emits `SELECT "rows", COUNT(*) AS "rows"`, colliding where `groupTable` renames to `"rows 2"`. |
| `sql-11` | Medium | `group_table` (`groupTableSql` refusals & rounding) | When `total` names a key column holding non-numeric text (`"abc"`), `groupTable` refuses while `groupTableSql` silently coerces `"abc"` to `0.0`; unique-key no-op groupings also emit SQL when refused, and decimal `SUM` (`0.1 + 0.2`) is unrounded (`0.30000000000000004` vs `0.3`). |
| `sql-12` | Low | `group_table` (`beside`, `share`) | Window totals (`beside: true`) and group shares (`share`) always return `notShown`, though SQLite 3.49 supports `SUM(...) OVER (PARTITION BY ...)`. |
| `sql-13` | Medium | `relate_table` (`relateTableSql` wide `alsoBring`) | When all left keys match (`label === undefined`), wide `alsoBring` numeric columns omit `COALESCE(..., '')`, returning SQLite `NULL` (and `REAL` numbers) where `relateTable` stores `""` (and string keys with `numericKeys`). |
| `sql-14` | Medium | `relate_table` (`relateTableSql` fuzzy folding) | Fuzzy key folding generates `REPLACE` calls only for punctuation present in the current rows and space-collapse passes bounded by current cell lengths, breaking when reused on new rows with other punctuation (e.g. `"-"`). |
| `sql-15` | Low | `relate_table` (multi-shift & non-ASCII) | Multi-shift lag joins (`shifts.length > 1`) and non-ASCII uppercase keys (`"SAN JOSÉ"`) return `notShown`. |
| `sql-16` | High | `apply_ruleset` (`applyRulesetSql` shared column) | When two rules conclude different predicates (`fwa:highRisk`, `fwa:lowRisk`) into one explicit `column: "risk"`, a downstream rule reading `fwa:highRisk` reads `"risk"` in SQL and fires falsely on `fwa:lowRisk`'s value. |
| `sql-17` | Medium | `apply_ruleset` (`containsToken`, `countTokens`) | JavaScript splits tokens on `/[,;/&\s]+/` (including `\u00A0` non-breaking space), whereas `applyRulesetSql` only replaces `, ; / & \t \n \r` and does not flag `\u00A0` as unsupported, causing `"fever\u00A0cough"` to match 2 tokens in TypeScript and 0 in SQLite. |
| `sql-18` | Medium | `apply_ruleset` (term baking & refusal parity) | `equals` on a `term` field compiles to `col IN (<current matching spellings>)` or `0` when absent from current rows; `applyRulesetSql` also emits SQL when `executeWorkflow` refuses unitless numeric fields or multi-word `containsToken` targets. |
| `sql-19` | Low | `apply_ruleset` (coverage holes) | Wide tables (`isWide`), all date/datetime rules (including published `seven-one-seven` `1.0.0` and `2.0.0`), row-ordered lag rules (`order`), `startsWith`, and `Known` checks on chained conclusions return `notShown`. |

---

## 2. Execution process and architectural audit

### 2.1 One SQL executor vs. five post-hoc SQL renderers

Out of 65 active step runners in `src/step-runners.ts`, 34 steps statically or dynamically consume or produce a `DataTable`. Their relationship to SQL falls into three architectural paths:

1. **Actual SQLite execution (`query_tables` only):**
   `runQueryTables` (`src/run-tables.ts:225–241`) loads `vendor/sql-wasm.wasm` (`SQLite 3.49.1 (sql.js, WASM)`), materialises each connected `DataTable` into an in-memory SQLite database through `sqlRowsOf(table)` (`src/query-tables.ts:95–102`), locks the database with `PRAGMA query_only = ON`, registers a custom `MEDIAN` aggregate, executes the practitioner's `SELECT` or `WITH ... SELECT` statement, and reconstructs a `DataTable` via `resultTable()` (`src/query-tables.ts:119–154`). Its receipt records `query` and `engine` verbatim (`src/run-tables.ts:238–239`).
2. **TypeScript / EYE-JS execution + Inspector-only post-hoc SQL (`select_rows`, `group_table`, `append_rows`, `relate_table`, `apply_ruleset`):**
   None of these five steps invokes SQLite during `executeWorkflow`. Each computes its output `DataTable` in TypeScript (or via the EYE-JS N3 reasoner for `apply_ruleset`), and only when the practitioner selects the node in the UI does its Inspector call `src/sql-equivalent.ts`:
   - `select_rows` → `selectRowsSql` (`src/table-steps-ui.ts:358–359`)
   - `group_table` → `groupTableSql` (`src/table-steps-ui.ts:375–376`)
   - `append_rows` → `appendRowsSql` (`src/append-ui.ts:205–206`)
   - `relate_table` → `relateTableSql` (`src/relate-ui.ts:590–591`)
   - `apply_ruleset` → `applyRulesetSql` + `contractSql` (`src/ruleset-ui.ts:557–564`)
3. **TypeScript / Rust WASM execution with no SQL surface (all remaining table widgets):**
   Every other `table → table` step runs purely in TypeScript or the Rust `epi` kernel with no SQL representation in the UI or receipts.

### 2.2 Consequences of lazy, Inspector-only SQL generation

Because `src/sql-equivalent.ts` runs inside Inspector markup rendering rather than in `src/run-tables.ts` or `src/run-ruleset.ts`:

- **Unavailable before a run:** `sqlSectionBody` (`src/sql-equivalent.ts:37–43`) requires live `DataTable` payloads in memory (`ready === true`). Before running the workflow — or if a downstream failure prevented upstream tables from arriving — the Inspector shows only `"Shown once the table arrives: run the workflow."`
- **Absent from receipts, N3 evidence, write-ups, and exports:** Unlike `query_tables`, none of the five `As SQL` widgets writes its SQL equivalent into `Receipt` objects, N3 provenance graphs, machined `Methods` notes, or validation fixture exports (outside `query_tables`'s own parity checks).
- **Data-dependent query strings:** Because the generators receive the concrete `DataTable` rows (`table.rows`) rather than just column declarations, four of the five generators inspect cell values to emit the SQL text:
  1. `selectRowsSql` (`src/sql-equivalent.ts:88–97`) inspects current non-empty cells of the range column to choose between string/date comparisons (`substr(col, 1, 10) <= ...`) and `CAST(col AS REAL)`.
  2. `groupTableSql` (`src/sql-equivalent.ts:137–139`) inspects current cells of each `by` column to choose between `ORDER BY CAST(col AS REAL)` and `ORDER BY MIN(rowid)`.
  3. `relateTableSql` (`src/sql-equivalent.ts:216–222`) inspects current key cells of both tables to build `REPLACE(...)` chains *only* for punctuation characters present in those cells, and `ceil(log2(longest))` nested space-collapse passes *only* up to the longest space run currently observed.
  4. `applyRulesetSql` (`src/sql-equivalent.ts:398–403`) evaluates `term(v)` across current rows for any `equals` / `notEquals` condition on a `term` field and emits `col IN (<currently observed spellings>)` — or literal `0` (`WHEN ("age" <> '' AND 0)`) if no row in the current batch happens to hold that term.

As Experiment 248 (`docs/experiments/248-a-table-from-another-by-a-sql-query.md`) frames `As SQL` as a bridge allowing practitioners to read a step in SQL and carry that query into `Query tables with SQL`, data-dependent query generation creates a quiet trap: a query copied from Batch A silently misclassifies or drops records when Batch B arrives with a new hyphen, an extra space, or a previously unseen category value.

---

## 3. Widget SQL coverage matrix

### 3.1 SQL-executing and SQL-emitting table widgets (6 widgets)

| Widget (`NodeType`) | Executes SQL? | SQL surface | Configurations where SQL is omitted (`notShown` or hidden) |
| --- | --- | --- | --- |
| **Query tables with SQL** (`query_tables`) | **Yes** (`sql.js` 3.49.1) | Configure dialog (visual builder `planSql` + SQL editor), Inspector `<pre>`, and run receipt (`receipt.query`). | Visual builder (`src/query-builder.ts`) covers 1–2 tables (`INNER` / `LEFT JOIN`), basic `WHERE`, `GROUP BY`, 6 aggregates, `divided by`, `HAVING`, `ORDER BY`, `LIMIT`; hand-written SQL covers full read-only SQLite 3.49 `SELECT` / `WITH`. |
| **Select rows by value** (`select_rows`) | No (TypeScript) | Inspector `As SQL` (`selectRowsSql`). | `separator` list-cell matching (`"reading each cell as a list separated by ... is not shown as SQL yet"`). |
| **Total within groups** (`group_table`) | No (TypeScript) | Inspector `As SQL` (`groupTableSql`). | `beside: true` (group total beside each row); `share` (percentage within strata); `median` (SQLite has no native `MEDIAN`, though `query_tables` registers one); unit-suffixed `numericKeys` cells (`"4 hours"`). |
| **Append rows** (`append_rows`) | No (TypeScript) | Inspector `As SQL` (`appendRowsSql`). | Whenever `appendTables(...)` throws a refusal (caught by `sqlSectionBody` and shown as `Not shown: <error>`). |
| **Relate a column from another table** (`relate_table`) | No (TypeScript) | Inspector `As SQL` (`relateTableSql`). | Multi-shift lag joins (`shifts.length > 1`, `relateAtShifts`); fuzzy joins containing non-ASCII letters (`"SAN JOSÉ"`) or non-space outer whitespace (`\t`) that SQLite `LOWER`/`TRIM` cannot fold; unconfigured or refused joins. |
| **Apply ruleset** (`apply_ruleset`, on `table`) | No (TypeScript or EYE-JS N3) | Inspector `As SQL` (`applyRulesetSql` + `contractSql` comment note). | Wide tables (`isWide(table)`); `order` / `previous` row-lag rules; any rule reading or assembling `date` / `datetime` / `datePart` (including bundled `seven-one-seven` `1.0.0` and `2.0.0`); `startsWith` / `notStartsWith`; non-ASCII words in `contains` / `containsToken` / `countTokens`; `Known` checks on a rule-concluded column; multiple rules computing/counting into one column; rules overwriting an input column read by another rule; circular rule dependencies; unit-suffixed or non-numeric cells in `numericKeys`. |

All five bundled rulesets in `rulesets/` (`extract-contract` `1.0.0` & `1.1.0`, `compare-level-to-elevation` `1.0.0`, and `seven-one-seven` `1.0.0` & `2.0.0`) carry `authored` trees and `inputContract.fieldFrom`, so `src/ruleset-ui.ts:558–564` reaches `applyRulesetSql` for all five; three render SQL (with `contractSql` noting that table-contract validation happens outside SQL), while both `seven-one-seven` versions render `Not shown: Here a rule reads a date. SQL is not shown for it yet.`

### 3.2 Pure relational and table-reshaping widgets with zero SQL output (7 widgets)

These widgets perform deterministic relational operations over `DataTable` rows that map naturally to SQL (or explain why SQL is partial), yet expose no `As SQL` section:

| Widget (`NodeType`) | Implementation | Relational operation performed | SQL expressibility |
| --- | --- | --- | --- |
| **One row per value** (`one_row_per_value`) | `src/one-row-per-value.ts` | Splits delimited cells in `column` by `separator`, emitting one row per trimmed item and adding `<column>_share = 1 / k` (`numericKeys`). | Expressible in SQLite 3.49 via a recursive CTE over `instr` / `substr` (with `1.0 / k` share). |
| **Map a column's terms to a vocabulary** (`map_terms_to_vocabulary`) | `src/vocabulary-map.ts` | Deterministic lookup join over practitioner-approved term mappings (`params.mappings`), adding `<col>_wikidata`, `<col>_qid`, `<col>_wikidata_label`, and `<col>_mesh`. | Directly expressible as a `LEFT JOIN (VALUES ...)` or `CASE LOWER(TRIM(col))` projection — arguably the cleanest missing `As SQL` candidate. |
| **Deduplicate records** (`deduplicate_records`, `format: "table"`) | `src/deduplicate-table.ts` | Within-table record linkage: keeps non-merged rows and coalesces non-empty attributes across pairs marked `"same"` (`decisions` / auto-matched exact or fuzzy pairs). | Final apply pass over resolved cluster IDs / decisions is expressible via a `VALUES` cluster map + `GROUP BY`; candidate pair scoring (`Jaro-Winkler` / fuzzy blocking) is procedural. *(Note also that `TYPES.deduplicate_records.output` in `src/core.ts` statically declares `"points"` and only switches to `"table"` dynamically via `outputPortType` when `format === "table"`.)* |
| **Appraise works** (`appraise_works`) | `src/appraise-works.ts` | Filters a `works` table by stored screening/full-text `decisions` (`includedOnly`) and projects practitioner-assigned `classifications` columns onto rows. | Expressible over the stored decision/classification records as a `JOIN` / `WHERE decision = 'include'` projection (though it also carries the hidden `table.literature` object payload). |
| **Appraisal summaries** (`appraised_works_table`) | `src/appraise-marts.ts` | Builds 6 relational summary marts (`authors` with `1/k` fractional authorship, `countries` with `1/c` fractional country share, `journal-year` `GROUP BY venue, year`, `classes`, `decisions`, `flow`). | `journal-year` is a direct `GROUP BY` on flat columns; the other 5 marts read nested arrays (`authors[]`, `countries[]`, `decisions[]`) from `table.literature` rather than flat `DataTable` columns, explaining why flat-table SQL cannot reproduce them without normalised child tables. |
| **Tabular data** (`table_input`) | `src/data-table.ts`, `src/table-edits.ts` | Projects selected `keys` + `valueField` (`valueAs`), melts wide files (`wideDataTable` + `measureNames`), applies cell-level audit log edits (`applyTableEdits`), and parses confirmed unit columns (`declaredUnits`). | Column projection, renaming, `UNION ALL` unpivot/melt, and keyed `CASE` cell edits are all SQL-expressible, though `table_input` acts as the source table boundary. |
| **Table** (`table_output`) | `src/table-output.ts`, `src/core.ts` | Coerces `points`, `polygons`, or `distances` into tables (`pointsAsTable`, `polygonsAsTable`, `distancesAsTable`), filters/sorts rows (`NULLS LAST`), hides columns, and pivots `shownWide` for presentation. | Presentation-only view step; no downstream `table` output port. |

### 3.3 Domain, statistical, and graph steps where omitting SQL is appropriate (11 widgets)

The remaining steps that consume or emit `DataTable` run iterative numerical solvers, exact statistical distributions, graph layout/traversal algorithms, sequence alignment, or offline corpus snapshots that are outside relational algebra and appropriately omit `As SQL`:

- **Summaries & network:** `descriptive_statistics` (Type-7 quartiles, stratified means/SDs, category shares), `transmission_chains` (ancestor graph walk, cycle detection, generation depth, offspring counts), `shape_table_as_network` (bipartite co-membership projection and force-directed `x, y` layout).
- **Epidemiology & genomics:** `two_by_two` (exact/Wald RR, OR, RD + CIs), `regression` (IRLS logistic / Poisson GLM in Rust `epi` kernel), `pool_estimates` (DerSimonian–Laird / Paule–Mandel random-effects meta-analysis), `detect_unusual_counts` (EARS, CUSUM, EWMA, Farrington flexible), `case_series` (`source: "table"` epi-curve binning), `rate` (`source: "table"` denominator rate + CI), `call_mutations`, `genetic_distance`, and `tree_input`.
- **Literature acquisition:** `find_literature_for_terms` (replays hashed JSONL search snapshots into a `works` table).

---

## 4. Empirical SQL equivalence findings across input shapes

Every SQL generator in `src/sql-equivalent.ts` and `src/query-builder.ts` was tested live against `sql.js` (SQLite 3.49.1 WASM) across six input shapes:
1. **Standard long** (`keys` + numeric `valueField`, including `null`, floats, ties, blanks, and whitespace).
2. **Melted wide** (`DataTable.wide = {measureKey, subjectKeys}`, including single-measure, ragged missing measures, and duplicate subject keys).
3. **Keys-only list** (`valueField: ""`, produced by `wideDataTable` with `valueFields: []`, `pointsAsTable`, or `query_tables` queries with no numeric output columns).
4. **Long/wide with `numericKeys`** (numeric key columns produced by `relate_table`, `apply_ruleset`, `group_table` `beside`, `one_row_per_value`, or unit-confirmed `table_input`).
5. **Mixed multi-table shapes** (`wide` + `long`, `keys-only` + `long`, `numericKeys` + plain `long`, and duplicate step names).
6. **Refusal inputs** (inputs where the TypeScript step refuses to compute for methodological or data-quality reasons).

---

### 4.1 Cross-widget & `query_tables` findings (`sqlRowsOf`, `resultTable`, `planSql`)

#### `sql-1` (High) — `sqlRowsOf` ignores `numericKeys`, causing lexicographic filtering and zero-imputed `AVG` in `query_tables`

- **Where:** `src/sql-equivalent.ts:47–55` (`sqlRowsOf`), `src/query-tables.ts:95–102` (`queryTables`), `src/query-builder.ts:49` (`isNum`).
- **Mechanism:** In Fieldwork's `DataTable` model, a long table has only one `valueField`; every additional numeric column — a population brought across by `relate_table`, a quantity computed by `apply_ruleset`, a window total added by `group_table` (`beside`), a fractional share from `one_row_per_value`, or a unit-confirmed column on `table_input` — is stored in `row.key[col]` as a string alongside `table.numericKeys[col] = unit`. However, `sqlRowsOf(table)` defines `numbers` solely as `table.valueField ? [table.valueField] : []` (or wide measures). Every `numericKeys` column is loaded into SQLite as `TEXT`, with missing cells inserted as `""` rather than `NULL`.
- **Empirical reproduction in `sql.js` (`query_tables`):**
  Input `Cases`: `keys: ["district", "pop"]`, `valueField: "cases"`, `numericKeys: {pop: "people"}`, rows:
  `("North", pop="100", cases=10)`, `("South", pop="50", cases=5)`, `("East", pop="9", cases=2)`.
  - **Handwritten numeric filter** `SELECT * FROM "Cases" WHERE "pop" > 50`: because `"pop"` has `TEXT` affinity in SQLite, SQLite coerces the integer literal `50` to `'50'` and compares text lexicographically — **dropping `"North"` (`"100" < "50"`) and keeping `"East"` (`"9" > "50"`)**.
  - **Visual Query Builder (`planSql`)**:
    1. Refuses all numeric summaries and ratios on `"pop"` (`"rate: pop of Cases holds no numbers to divide by."`).
    2. Emits `WHERE "Cases"."pop" > '50'` on `"more than"`, returning only `pop = "9"`.
  - **Aggregates with a missing cell** (`("North", pop="100")`, `("South", pop="")`, `("East", pop="200")`):
    `SELECT COUNT("pop"), AVG("pop"), MIN("pop"), MAX("pop") FROM "Cases"` returns **`cnt = 3` (instead of `2`), `AVG = 100` (instead of `150`, coercing `""` to `0.0`), and `MIN = ""` (instead of `100`)**. Only the custom `MEDIAN` function (`src/query-tables.ts:90`) explicitly guards `v !== ""`.

#### `sql-2` (High) — `As SQL` is not pipeline-substitutable in `query_tables` whenever 2+ numeric columns are returned

- **Where:** `src/query-tables.ts:122–154` (`resultTable`), interacting with `relateTableSql` (`src/sql-equivalent.ts:201–263`) and `applyRulesetSql` (`src/sql-equivalent.ts:278–503`).
- **Mechanism:** `resultTable()` inspects raw SQLite result values: if 2 or more output columns contain only `number | null` (with at least one `number`), `query_tables` automatically melts them into a **`wide` `DataTable`** (`wide: {measureKey: "measure", subjectKeys: [...]}, valueField: "value"`), multiplying `rowCount` by the number of numeric columns and discarding `numericKeys`. Conversely, if even *one* row in a numeric column holds `""` (which `relateTableSql`'s `COALESCE(col, '')` and `applyRulesetSql`'s `ELSE ''` emit for missing values and division by zero), `typeof v !== 'number'` triggers, `resultTable()` classifies that column as a **non-numeric text key** (`numericKeys` omitted), and keeps the table `long`.
- **Empirical reproduction:**
  1. `apply_ruleset` computing `rise_m = rise_mm / 1000` on a 2-row `Gauges` table (`rise_mm` in `millimetre`):
     - Widget output: **long** table, `2` rows, `keys: ["site_id", "egm2008_m", "mss_m", "rise_m"]`, `valueField: "rise_mm"`, `numericKeys: {..., rise_m: "metres"}`, `unit: "millimetre"`.
     - Running its `As SQL` in `query_tables`: **melted wide** table, `4` rows, `keys: ["site_id", "egm2008_m", "mss_m", "measure"]`, `valueField: "value"`, `numericKeys: undefined`, `unit: undefined`.
  2. Add 1 row with a missing operand (`egm2008_m = ""`): SQLite returns `""` on that row and `REAL` on the other two; `query_tables` abruptly flips back to a `3`-row **long** table, stringifies the floats, and strips `numericKeys` for `sea_above_geoid_m`.
  3. The same wide-melt mutation occurs when pasting `relate_table`'s `As SQL` into `query_tables` after bringing `pop` and `hospitals` onto a long `cases` table (`2` long rows become `6` melted wide rows, and `unit: "cases"` is lost).

#### `sql-3` (Medium) — Duplicate upstream step labels produce self-querying SQL in `relate_table` and `append_rows`

- **Where:** `src/sql-equivalent.ts:169–196` (`appendRowsSql`), `src/sql-equivalent.ts:201–263` (`relateTableSql`), vs. `src/query-tables.ts:52–59` (`sameNames`).
- **Mechanism:** Two newly added `Tabular data` steps default to the same label `"Tabular data"`. Both `append_rows` and `relate_table` distinguish inputs by port (`records` vs `records_2` / `related`) and execute cleanly. Neither `appendRowsSql` nor `relateTableSql` checks `sameNames`:
  - `appendRowsSql` emits `SELECT ... FROM "Tabular data" UNION ALL SELECT ... FROM "Tabular data"`, which in SQLite stacks Table 1 onto itself instead of Table 2, and is refused by `query_tables` (`Two tables are named "Tabular data"`).
  - `relateTableSql` emits `WITH first AS (... FROM "Tabular data"), second AS (... FROM "Tabular data")`, joining Table 1 to itself (or failing with `no such column` for Table 2's brought column).

---

### 4.2 `append_rows` (*Append rows*)

#### `sql-4` (High) — Data loss when appending a melted `wide` table and a `long` table

- **Where:** `src/sql-equivalent.ts:169–180` (`appendRowsSql`) vs. `src/append-rows.ts:307–336` (`appendTables`).
- **Mechanism:** When Table 1 is a melted `wide` table (`county`, measures `male` and `female` in `measure` / `value`) and Table 2 is a `long` table (`county, measure`, `valueField: "value"`), `appendTables` sees `!tables.every(t => wideMeasure(t) === firstWide)` (`src/append-rows.ts:307`), drops the `wide` wrapper, and stacks all melted rows into a `6`-row `long` table (`out.columns = ["county", "measure", "value"]`).
  `appendRowsSql` then iterates over each input and calls `own = sqlRowsOf(table)` (`L170`). For Table 1, `sqlRowsOf(Wide1)` unmelts it back to wide columns `["county", "male", "female"]` (`2` rows). When mapping `out.columns` (`["county", "measure", "value"]`), neither `"measure"` nor `"value"` exists in `own.columns`, so `L178` falls through to the missing-column literal **`'' AS "measure", NULL AS "value"`**!
- **Empirical reproduction:**
  - `Wide1`: `C1 (male=10, female=12)`, `C2 (male=8, female=9)` (`4` melted rows).
  - `Long2`: `C3 (male=15, female=16)` (`2` rows).
  - **Widget output (`6` rows):** `C1 male 10`, `C1 female 12`, `C2 male 8`, `C2 female 9`, `C3 male 15`, `C3 female 16`.
  - **Emitted `As SQL` output (`4` rows):** `C1 "" NULL`, `C2 "" NULL`, `C3 "male" 15`, `C3 "female" 16` — **100% of `Wide1`'s measurements are destroyed**.

#### `sql-5` (Low) — Appending two `wide` tables with different `measureKey` names fails in both widget and SQL

- **Where:** `src/append-rows.ts:24–57` (`automaticLineUp`, `tableColumns`, `applyLineUp`).
- **Mechanism:** If `Wide1` was melted with `measureKey: "variable"` and `Wide2` with `measureKey: "measure"` over identical measure columns (`male, female`), `suggestedLineUp` sees matching melted domain values and auto-generates `{table: 1, column: "measure", as: "variable"}`, which `applyLineUp` immediately rejects with `"W2" has no "measure" column to stack under "variable". Its columns are county, male, female.` Passing `stackUnder: []` also refuses via `suggestedLineUp`.

---

### 4.3 `select_rows` (*Select rows by value*)

#### `sql-6` (High) — Whitespace-only cells rank as `0.0` in `selectRowsSql` (`first`) instead of being skipped

- **Where:** `src/sql-equivalent.ts:76` vs. `src/select-rows.ts:158`.
- **Mechanism:** `selectFirst` trims cells before checking emptiness (`const v = read(table.rows[rows[0]!]).trim(); return v === '' ? null : Number(v);`). `selectRowsSql` emits `WHERE "score" IS NOT NULL AND "score" <> ''` **without `TRIM()`**. In SQLite, `"   " <> ''` is true, and `CAST('   ' AS REAL)` evaluates to **`0.0`**.
- **Empirical reproduction:**
  Rows `(a, score="   ", cases=1)`, `(b, score="5", cases=2)`, `(c, score="10", cases=3)` with `first: {n: 1, by: "score", order: "smallest"}`:
  - **Widget output:** `[{id: "b", score: "5", cases: 2}]`.
  - **Emitted `As SQL` output:** `[{id: "a", score: "   ", cases: 1}]`.

#### `sql-7` (Medium) — Refusal parity failure: `selectRowsSql` emits runnable queries that coerce non-numbers to `0.0` when the step refuses

- **Where:** `src/sql-equivalent.ts:57–111` vs. `src/select-rows.ts:86–178`.
- **Mechanism:** Unlike `appendRowsSql` and `relateTableSql` (which invoke `appendTables` / `relateTable` first), `selectRowsSql` never runs `selectFirst`, `selectRange`, or `selectRows`. When the step itself fails and refuses to run, the Inspector still shows a valid-looking SQL query that produces silent garbage in SQLite:
  1. **`selectFirst` on non-numeric text (`"pending"`) or unit-suffixed `numericKeys` (`"4 hours"` vs `"12 hours"`):** `selectFirst` throws `"holds values that are not numbers"`; `selectRowsSql` emits `ORDER BY CAST("score" AS REAL) ASC`, where SQLite casts `"pending"` to `0.0` (winning smallest rank) and casts `"4 hours"` to `4.0` (silently succeeding where the widget refused!).
  2. **`selectRange` on mixed date/text (`"2024-01-05"` and `"unknown"`):** `selectRange` throws `"holds values that are not all dates or all numbers"`; `selectRowsSql` sees `values.every(isDate) === false`, falls through to the **numeric** branch `CAST("when" AS REAL) >= 0 AND <= 2025`, casts `"2024-01-05"` to `2024.0` and `"unknown"` to `0.0`, and returns both rows!
  3. **`selectRange` unanchored date regex:** `src/select-rows.ts:86` checks full ISO dates (`/^\d{4}-\d{2}-\d{2}(T...)?$/`), rejecting `"2024-01-05-draft"`, whereas `src/sql-equivalent.ts:90` tests unanchored `/^\d{4}-\d{2}-\d{2}/` and emits a date-range query returning `"2024-01-05-draft"`.
  4. **`selectRange` on `table.valueField` (a long table's measure column):** `selectRange` refuses (`This table has no "cases" column. Its columns are district.`), while `selectRowsSql` emits `WHERE "cases" <> '' AND CAST("cases" AS REAL) >= ...`.

#### `sql-8` (Low) — Single kept measure on a `wide` table loses `wide` shape on `query_tables` round-trip

- **Where:** `src/sql-equivalent.ts:83–85`, `src/query-tables.ts:146–153`.
- **Mechanism:** Choosing 1 measure column (`keyColumn: "measure", values: ["cases"]`) on a wide table emits `SELECT "district", "cases" FROM "Wide"`. `selectRows` keeps `wide: {measureKey: "measure", subjectKeys: ["district"]}` (`valueField: "value"`), whereas `query_tables` sees a single numeric column and returns a `long` table (`wide: undefined, valueField: "cases"`).

---

### 4.4 `group_table` (*Total within groups*)

#### `sql-9` (High) — Row/value ordering inversions on tied leading numbers (`"2020-02"` vs `"2020-01"`, `"5"` vs `"05"`) and scientific notation (`"1e3"`)

- **Where:** `src/sql-equivalent.ts:137–145` vs. `src/group-table.ts:380–392`.
- **Mechanism:** Two mismatches occur in `groupTableSql`'s `ORDER BY`:
  1. **Missing `MIN(rowid)` tie-breaker on `CAST(col AS REAL)`:** In TypeScript (`src/group-table.ts:380`), `leading` extracts `/^\s*(-?\d+(?:\.\d+)?)/`. For ISO year-months (`"2020-02"`, `"2020-01"`), ISO dates (`"2024-03-10"`, `"2024-01-05"`), hyphenated codes (`"1-B"`, `"1-A"`), or zero-padded codes (`"5"`, `"05"`), the leading numbers tie (`2020 === 2020`, `1 === 1`, `5 === 5`). TypeScript's `Array.prototype.sort` is stable, preserving **first-seen group order**. `groupTableSql` emits `ORDER BY CAST("month" AS REAL)` with no `, MIN(rowid)` tie-breaker; SQLite's `GROUP BY "month"` B-tree orders tied `2020.0` groups lexicographically (`"2020-01"` before `"2020-02"`, `"05"` before `"5"`).
  2. **Scientific notation prefix mismatch:** For group labels `"1e3"`, `"2"`, `"10"`, TypeScript's regex `/^\s*(-?\d+(?:\.\d+)?)/` stops before `e` and reads `"1e3"` as **`1`** (ordering `"1e3"`, `"2"`, `"10"`), whereas SQLite `CAST('1e3' AS REAL)` parses **`1000.0`** (ordering `"2"`, `"10"`, `"1e3"`).
- **Empirical reproduction (`2020-02` seen before `2020-01`):**
  Input rows: `("2020-02", 5)`, `("2020-01", 3)`, `("2020-02", 2)`.
  - **Widget output:** `[{"month": "2020-02", "cases": 7}, {"month": "2020-01", "cases": 3}]`.
  - **Emitted `As SQL` output:** `[{"month": "2020-01", "cases": 3}, {"month": "2020-02", "cases": 7}]`.

#### `sql-10` (Medium) — Keys-only tables (`valueField: ""`) emit `AS ""` on `sum`, and `COUNT(*)` collides when grouping by `"rows"`

- **Where:** `src/sql-equivalent.ts:124, 135, 149` vs. `src/group-table.ts:397–405`.
- **Mechanism & reproduction:**
  1. **Column name collision on `count`:** When grouping a table by a column already named `"rows"` (or matching `table.record.many`, e.g. `"works"`) with `aggregate: "count"`, `groupTable` calls `clearOf(record?.many ?? 'rows', by)` (`src/group-table.ts:402`) and names the count column **`"rows 2"`**. `groupTableSql` (`L135`) emits `SELECT "rows", COUNT(*) AS "rows"`, producing duplicate column names that `query_tables` refuses (`Two columns of the result are called "rows". Name each with AS.`).
  2. **Empty `valueField: ""` on `sum`:** On a keys-only table (`valueField: ""`), `measures` becomes `[""]`, and `groupTableSql` emits `SUM(CAST(NULLIF(TRIM(""), '') AS REAL)) END AS ""` — referencing a non-existent `""` column and creating an unnamed `""` result column.

#### `sql-11` (Medium) — Refusal parity failure (`p.total` coercing `"abc"` to `0.0` in SQLite) and unrounded float `SUM`

- **Where:** `src/sql-equivalent.ts:116–163` vs. `src/group-table.ts:304–316, 358–360, 412`.
- **Mechanism & reproduction:**
  1. **Non-numeric text in `p.total`:** If `p.total` names a key column holding `"10"` and `"abc"`, `groupTable` refuses (`"amount" holds "abc" in row 2, which is not a number, so it cannot be totalled`). `groupTableSql` does not check cell parsability (beyond unit suffixes on `numericKeys`) and emits `CAST(NULLIF(TRIM("amount"), '') AS REAL)`. In SQLite, `CAST('abc' AS REAL)` evaluates to **`0.0`** (non-null!), so `COUNT(...) = COUNT(*)` passes and `SUM` silently returns **`10`** (treating `"abc"` as zero!).
  2. **Grouping unique keys:** When `by` names all key columns of a table with no duplicate keys, `groupTable` refuses (`every row is already its own group`), while `groupTableSql` still displays a `GROUP BY` query.
  3. **Decimal `SUM` rounding:** `groupTable` rounds `sum` to the maximum input decimal places (`0.1 + 0.2 -> 0.3`, `1.1 + 2.2 -> 3.3`), whereas `groupTableSql` emits raw `SUM(...)` (`0.30000000000000004`, `3.3000000000000003`), noting the difference in a SQL comment (`-- Fieldwork rounds a sum to the most decimals among the values it adds`).

#### `sql-12` (Low) — `beside: true` and `share` always fall back to `notShown`

- **Where:** `src/sql-equivalent.ts:118–119`.
- **Note:** Both features are common spreadsheet/SQL window patterns (`SUM(val) OVER (PARTITION BY ...)` and `ROUND(100.0 * val / SUM(val) OVER (...), 1)`), currently omitted from `groupTableSql`.

---

### 4.5 `relate_table` (*Relate a column from another table*)

#### `sql-13` (Medium) — Missing `COALESCE` on wide `alsoBring` numeric columns when all keys match (`NULL` vs `""`)

- **Where:** `src/sql-equivalent.ts:234, 248–255` vs. `src/relate-table.ts:355–361`.
- **Mechanism:** When bringing columns from a `wide` second table (`bring: "pop", alsoBring: ["hospitals"]`) where every left key matches a right key (`result.declared` is `undefined`, so `label === undefined`), `relateTableSql` wraps the primary brought measure in `COALESCE("pop", '') AS "pop"` inside the `second` CTE (`L248`), **but** leaves `alsoBring` columns bare (`"hospitals"` in the CTE, `second."hospitals"` in the outer `SELECT` at `L234`). When a matched right record has an empty `hospitals` cell (`null` in `second`), SQLite outputs `NULL` (and numeric `REAL` values on populated rows), whereas `relateTable` converts brought wide measures into string keys (`""` for empty, `"2"` for `2`) accompanied by `numericKeys`.

#### `sql-14` (Medium) — Data-dependent punctuation and space-run folding breaks on new rows

- **Where:** `src/sql-equivalent.ts:216–222`.
- **Empirical reproduction:**
  - Batch A holds `"North.East"` (left) and `"north east"` (right). `relateTableSql` inspects Batch A's cells, sees only `"."`, and emits `LOWER(TRIM(REPLACE("region", '.', ' ')))`.
  - When that SQL is run in `query_tables` on Batch B containing `"South-West"` and `"south west"`, `relateTable` folds `"-"` and relates both rows (`2` rows), whereas the Batch A SQL fails to fold `"-"` and **drops `"South-West"`** (`1` row).

#### `sql-15` (Low) — Multi-shift temporal joins (`shifts.length > 1`) and non-ASCII folded keys omit SQL

- **Where:** `src/sql-equivalent.ts:206, 211–213`.
- **Note:** Multi-lag joins (`relateAtShifts`, e.g. `-7d, -14d, -21d`) could be expressed with one `LEFT JOIN` per shift (`date(left.d, '-7 days') = right.d`), while non-ASCII fuzzy folding (`"SAN JOSÉ"`) honestly reports SQLite `LOWER()`'s ASCII limitation.

---

### 4.6 `apply_ruleset` (*Apply ruleset*)

#### `sql-16` (High) — False rule firing and spurious column creation when two predicates share an explicit `column`

- **Where:** `src/sql-equivalent.ts:315–326, 419` vs. `src/rule-evaluation.ts:289, 347–353`.
- **Mechanism:** Multiple rules can conclude *different* predicates into the *same* output table column via `t.column` (tested without chaining at `tests/apply-ruleset-sql.test.mjs:139–144`). In `evaluateAuthored`, forward-chaining `facts` are keyed by **`t.predicate`**, whereas output table cells are written by **`columnOf(t)`**. In `applyRulesetSql`, `concludedColumn` maps each `t.predicate` to `columnOf(t)` (`L315–318`), and any downstream rule reading `t.predicate` compiles via `read(predicate)` (`L325–326`) to read **`ident(concludedColumn.get(predicate))`** — conflating every predicate that shares that column!
- **Empirical reproduction:**
  - Rule 1: `temp > 38` → conclude `fwa:highRisk` (`column: "risk"`) = `fwa:High`
  - Rule 2: `temp <= 38` → conclude `fwa:lowRisk` (`column: "risk"`) = `fwa:Low`
  - Rule 3: `fwa:highRisk = fwa:Low` → conclude `fwa:alert` = `fwa:Wrong`
  - On `(id="1", temp="40")` and `(id="2", temp="36")`:
    - **Widget output:** Columns `["id", "temp", "risk", "n"]`; Rule 3 matches 0 rows (`fwa:highRisk` is never `Low`), so `"alert"` is not even created.
    - **Emitted `As SQL` output:** Columns `["id", "temp", "risk", "alert", "n"]`; outer `layer_1` tests `WHEN (COALESCE("risk", '') <> '' AND "risk" = 'Low') THEN 'Wrong'` and writes **`alert = "Wrong"`** on row 2!

#### `sql-17` (Medium) — Non-breaking space (`\u00A0`) mismatch in `containsToken` and `countTokens`

- **Where:** `src/sql-equivalent.ts:357, 369–370, 454–457` vs. `src/authored-rules.ts:53` (`tokenItems`).
- **Mechanism:** In TypeScript, `tokenItems` splits words on `/[,;/&\s]+/`, where JavaScript `\s` matches Unicode whitespace including `\u00A0` (non-breaking space, common in clinical notes and tables pasted from Word, HTML, or Excel), `\f`, and `\v`. In `applyRulesetSql`, `padded` only replaces `,`, `;`, `/`, `&`, `char(9)`, `char(10)`, and `char(13)` with `' '`. Because `\u00A0` has no uppercase equivalent, `unlike` (`v.replace(/[A-Z]/g, ...) !== v.toLowerCase()`, `L357`) does not flag it as `notShown`.
- **Empirical reproduction:**
  On `symptoms = "fever\u00A0cough"` with `containsToken: "fever"` and `countTokens: "fever, cough"`:
  - **Widget output:** `tokFever = "Yes"`, `cnt = "2"`.
  - **Emitted `As SQL` output:** `tokFever = ""`, `cnt = 0`.

#### `sql-18` (Medium) — Data-dependent `term` SQL (`WHERE ... AND 0`) and refusal parity mismatches

- **Where:** `src/sql-equivalent.ts:278–306, 398–403` vs. `src/run-ruleset.ts:105–108` and `src/core.ts` (`validateWorkflow`).
- **Empirical reproduction:**
  1. **Data-dependent `AND 0`:** On Batch A where `age` holds only `"Adult"`, a rule `age equals fwa:Under_5 -> band = fwa:Child` emits **`WHEN ("age" <> '' AND 0) THEN 'Child'`**. Running that query on Batch B where `age` holds `"Under 5"` yields **`band = ""`** instead of **`"Child"`**.
  2. **Refusal parity:** When a numeric binding omits a unit (`authoredUnitProblems`) or `containsToken` is given a multi-word phrase (`"chest pain"`), `executeWorkflow` refuses to run the step, whereas `applyRulesetSql` does not call `authoredUnitProblems` or token-item validation and still outputs an executable SQL query.

#### `sql-19` (Low) — Wide tables, date/datetime rules (including `seven-one-seven`), and row-ordered lags omit SQL

- **Where:** `src/sql-equivalent.ts:283–296`.
- **Note:** `applyRulesetSql` declines all `wide` tables (`isWide`), all `date` / `datetime` / `datePart` rules (which SQLite `julianday()` / `strftime()` could express for ISO dates, unlocking SQL for `seven-one-seven`), and `order` / `previous` lag rules (expressible via `LAG(...) OVER (PARTITION BY ... ORDER BY ...)`).

---

## 5. Prioritised recommendations

### Priority 1 — Fix silent value and row-order divergences (High severity)

1. **Preserve `numericKeys` as `REAL` (with `NULL` for empty cells) in `sqlRowsOf`, or expose numeric metadata to `query_tables` and `planSql` (`sql-1`, `sql-2`):**
   - In `sqlRowsOf` (`src/sql-equivalent.ts:47–55`), any key column listed in `table.numericKeys` whose non-empty cells parse cleanly as numbers (no unit suffix) should either be materialised as `REAL` (with `""` mapped to `NULL`) in `query_tables`, or `query_tables` should accept/carry `numericKeys` metadata so numeric columns are not compared lexicographically (`"9" > "50"`), averaged with `"" -> 0.0`, or melted into unintended `wide` tables when 2+ numeric columns appear in `SELECT`.
2. **Unmelt or refuse mixed `wide` + `long` inputs in `appendRowsSql` (`sql-4`):**
   - In `appendRowsSql` (`src/sql-equivalent.ts:170`), when `!result.table.wide` (the appended output is `long`) but an individual input `table.wide` is set, `Wide1` is melted in the step's output while `sqlRowsOf(Wide1)` is wide in SQLite. Either emit a `UNION ALL` unpivot (`SELECT "county", 'male' AS "measure", "male" AS "value" FROM "Wide1" UNION ALL ...`) so all rows and values match, or return `notShown` explaining the wide-to-long melt rather than emitting `'' AS "measure", NULL AS "value"`.
3. **Add `TRIM()` to `selectRowsSql` (`first` and `range`) (`sql-6`):**
   - Replace `WHERE col IS NOT NULL AND col <> ''` with `WHERE col IS NOT NULL AND TRIM(col) <> ''` at `src/sql-equivalent.ts:76, 94, 96` so whitespace-only cells are never cast to `0.0`.
4. **Fix `groupTableSql` ordering on tied numeric prefixes and scientific notation (`sql-9`):**
   - Append `, MIN(rowid)` after `CAST(col AS REAL)` in `groupTableSql` (`src/sql-equivalent.ts:143`) so groups with tied leading numbers (`"2020-02"` vs `"2020-01"`, `"5"` vs `"05"`) preserve first-seen order as `groupTable` does; and tighten `leading` (`L137`) so scientific-notation strings (`"1e3"`) either match TypeScript's prefix parse or fall back to `notShown`.
5. **Key chained rule conclusions in `applyRulesetSql` by predicate, or guard shared output columns (`sql-16`):**
   - In `applyRulesetSql` (`src/sql-equivalent.ts:315–326`), if two rules write different predicates into the same `columnOf(t)` and any later rule reads one of those predicates, either expose distinct predicate aliases in the inner subquery (`layer_k`) or return `notShown`.

### Priority 2 — Close refusal-parity, schema-collision, and data-dependence gaps (Medium severity)

6. **Run step validation before emitting `As SQL` (`sql-3`, `sql-7`, `sql-10`, `sql-11`, `sql-18`):**
   - Call `selectFirst` / `selectRange` / `selectRows` inside `selectRowsSql`, `groupTable` inside `groupTableSql` (inheriting `result.table.valueField` so `clearOf("rows", by)` -> `"rows 2"` and empty `valueField` refusals match automatically), `authoredUnitProblems` + word-comparator validation inside `applyRulesetSql`, and `sameNames` inside `appendRowsSql` and `relateTableSql`. If a step refuses to compute, `As SQL` must never display a query that silently coerces bad text to `0.0` or queries the wrong table.
7. **Eliminate data-dependent SQL baking where schema-level SQL exists (`sql-14`, `sql-18`):**
   - In `relateTableSql`, fold the fixed ASCII punctuation set that `normaliseName` folds (rather than only characters seen in the current batch), or note clearly in a SQL comment when a query's `IN (...)` / `REPLACE(...)` list is tailored to the current rows.
   - In `applyRulesetSql`, avoid emitting `AND 0` when a `term` is absent from the current batch; at minimum compare `LOWER(TRIM(col)) = 'under 5'` (with punctuation folding) so the query remains valid when new rows arrive.
8. **Handle `\u00A0` (NBSP) in `applyRulesetSql` and wide `alsoBring` `NULL`s in `relateTableSql` (`sql-13`, `sql-17`):**
   - Include `replace(..., char(160), ' ')` (or detect `/[\u0080-\uFFFF]/` in whitespace) in `applyRulesetSql`'s `padded` helper (`L369, L454`).
   - Apply `COALESCE(..., '')` consistently to numeric `alsoBring` columns from wide right tables in `relateTableSql` (`L234, L248`), matching `bring`.

### Priority 3 — Expand `As SQL` consistency across relational table widgets (Low severity)

9. **Add `As SQL` to the pure relational table transformers (`Section 3.2`):**
   - `map_terms_to_vocabulary` (`LEFT JOIN (VALUES ...)` / `CASE` lookup) and `one_row_per_value` (recursive CTE split + `1.0 / k` share) are pure deterministic table transformations that belong in the same `As SQL` family as `select_rows`, `group_table`, `append_rows`, and `relate_table`.
   - For `appraised_works_table`, add `As SQL` for the flat `journal-year` summary (`GROUP BY venue, year`) and state explicitly via `notShown` on the other 5 marts that they unnest multi-valued work records (`authors`, `countries`, `decisions`) not held in flat table columns.
10. **Lift high-value `notShown` branches in existing SQL widgets (`sql-12`, `sql-15`, `sql-19`):**
    - `group_table` `beside` and `share` via `SUM(...) OVER (PARTITION BY ...)`.
    - `apply_ruleset` ISO `date` differences via `julianday(a) - julianday(b)` (unlocking `As SQL` for `seven-one-seven` `1.0.0` and `2.0.0`) and `order` / `previous` via `LAG(...) OVER (...)`.

---

## 7. Validation of this audit, 2026-12-17

_Added by a second reader. The sections above were written by Gemini; nothing in them is recorded as
a finding of this repository on their say-so, the way Gemini's genomic work was checked and pinned
rather than taken. This section says what was reproduced against the code, what was not, and what
was found to be wrong._

The practitioner, 2026-12-17: *"We can review and validate towards the end of this batch."*

### Reproduced, and confirmed

Each was run against the built code on 0.233.0, not read and agreed with.

| Finding | What was run | What came back |
| --- | --- | --- |
| **`sql-1`** | `sqlRowsOf` on a table whose `numericKeys` declares `pop`, with cells `9`, `50`, `100` and one empty | `numbers` is `cases` alone; `pop` is absent. Every key cell arrives as a **string**, and the empty one as `""` rather than `NULL`. The loader never reads `table.numericKeys` — the only places that do are `groupTableSql`'s `total` check and the ruleset generator. **Confirmed**, including the `""`-not-`NULL` half |
| **`sql-4`** | `appendTables` and `appendRowsSql` on a melted wide table (2 districts × 2 measures) appended to a long table sharing `valueField` | The widget gives **6 rows with every value**. The SQL gives the wide input `'' AS "measure", NULL AS "value"` and one row per **record** — so 2 rows where the widget made 4, and not one of the wide table's values survives. **Confirmed**, and the mechanism is explicit in the code: `const valueAs=!table.wide&&…`, under a comment saying a wide file's value is not one of its columns |
| **`sql-6`** | `selectFirst` and `selectRowsSql` on a column holding `5`, `"   "` and `3`, keeping the first 2 by value | The widget keeps `C=3` and `A=5`: the whitespace cell is skipped as empty. The SQL filters `WHERE "cases" IS NOT NULL AND "cases" <> ''`, and `'   ' <> ''` is true in SQLite, so the row the widget excluded is ranked. **The divergence is confirmed.** What was *not* checked here is the rest of the claim — that it casts to `0.0` and ranks ahead of positive numbers — which depends on column affinity in `sql.js` and was not run |
| **`sql-9`** | `groupTable` and `groupTableSql` grouping `2020-02`, `2020-01` by period | The widget lists the groups as they first come: `2020-02=4`, then `2020-01=6`. The SQL ends `ORDER BY CAST("period" AS REAL)`, where both cast to `2020` — a tie, with **no `MIN(rowid)` tie-breaker**, so SQLite's order among tied groups is unspecified and need not be the widget's. **Confirmed** |
| **`sql-11`, second limb** | The same `groupTableSql`, on a table whose `by` names every key column | `groupTable` **refuses** — *"every row is already its own group and totalling would change nothing"* — while `groupTableSql` returns a complete, runnable query. **Confirmed**, and found by accident while setting up `sql-9`, which is its own small argument that the refusal-parity gap is easy to walk into |

### Not reproduced

Not disputed either — they were not run, and this document should not be read as having checked them.

- **`sql-2`** (round-tripping `As SQL` through `query_tables` melts 2+ numeric columns into a `wide`
  table) — needs a live `query_tables` run and a `DataTable` shape comparison.
- **`sql-16`** (two rules concluding different predicates into one `column`, a downstream rule firing
  falsely) — needs the EYE-JS reasoner and an authored ruleset.
- **`sql-3`, `sql-5`, `sql-7`, `sql-8`, `sql-10`, `sql-12` to `sql-15`, `sql-17` to `sql-19`** —
  the Medium and Low findings, and the coverage-hole lists in section 3.

### Found to be wrong

**The headline "Only 1 of 65 active widgets executes SQL" is not accurate as stated.** `polygon_input`
executes a real SQLite `SELECT` against a GeoPackage: `src/geopackage-polygons.ts:52` runs
``SELECT * FROM `<layer>` `` through `sql.js`, reached from `src/polygon-input-ui.ts`, and
`src/input-data.ts` and `src/input-data-ui.ts` are on the same path. The claim is true of **querying a
`DataTable`** — `query_tables` is the only step that does that — and the distinction matters, because
the audit's own architectural argument is about where SQL execution lives in this application.

The five post-hoc renderers and their call sites were checked one by one and are exactly as section 2.1
lists them, to within a line.

### Found afterwards, by the step's own `Run it`, 2026-12-17

Not by reading the generator, and not by the agreement suite. When `apply_ruleset` gained a **Run it**
in its `Configure…` dialog's `As SQL` tab, the first comparison it made between the query and the
table the rules actually build reported a difference, on a published ruleset the suite had been
passing for weeks.

**`sql-20`** — *A computed column with nothing in it was written `''`, where the step writes `NULL`.*
In `applyRulesetSql`'s compute branch, a record failing the rule, or missing an operand, fell to
`ELSE ''`. `evaluatedTable` declares a computed column numeric (`numericKeys`), so the step's own
empty cell there is `NULL`. A `''` sitting in a column of numbers is read as **zero** by a later
`AVG` or `SUM` over the query's output, so the query and the step disagree on every average taken
over a column with a gap in it. The generator now emits the column itself where it already exists in
the file, and `NULL` otherwise. Fixed in this batch, with a test that fails while the defect is there
(`tests/apply-ruleset-sql.test.mjs`, *"a computed column is NULL where an operand is empty, not an
empty string"*).

**Why the agreement suite could not see it.** `tests/apply-ruleset-sql.test.mjs`'s own `cell()`
helper maps `null` to the empty string before comparing, so `NULL` and `''` are the same cell to it.
`sameRows`, which the dialog's **Run it** uses, keeps them apart. That is the more interesting half of
this finding: **seventeen agreement tests were comparing less than they appeared to**, and the
looseness was invisible until a second comparator was put beside them. It is the same shape as
`sql-1`'s `""`-not-`NULL` limb, reached from the other end.

This does not establish that the rest of the suite is loose in the same way, nor that `sameRows` is
the right comparator — only that where two comparators disagree about `NULL`, one of them is hiding a
real divergence.

## Found afterwards, by a second reader, 2026-12-18

### `sql-21` — a step and its query order their columns differently, and the comparison does not look

Gemini's review of batch 0.234 proposed that `sameRows` compare the two tables' columns positionally
rather than as a set: today none missing and none extra is enough, so a query returning the right
columns in the wrong order is reported as **The same table**. The reasoning is sound — a table is
what a reader sees, and that is the columns in their order.

**It was tried, and it turned a working example red.** With a positional check in place,
`tests/the-shown-query-runs-in-the-dialog.test.mjs`'s self-join on the 188 Hagelloch cases reports:

> the columns are in a different order: the step has `"case_ID"` where the query has `"gender"`

So Relate's generator and Relate's own step do not agree on column order, on an example that ships.
The difference is real and visible; what is not settled is what **Run it** should say about it.
Enforcing order would make every Relate step report that its query does not make its table, which is
true as far as the order goes and misleading as far as the values go, and that is a change to what a
teaching surface tells a practitioner rather than a bug fix. Left as a finding, with today's
behaviour held by a test so that the day it changes is deliberate.

**Fixed in the same review, so they are not findings here:** `countTokens` wrote `''` where
`evaluatedTable` declares the column numeric and the step writes `NULL` — the same defect as
`sql-20`, eight lines up in the same file and missed by the pass that fixed it; and `sameRows`
compared cells after `String(v).trim()`, so a query that trimmed text the step kept, or left `'   '`
where the step wrote `''`, was reported as agreement.

### What this validation does not establish

- **That the unreproduced findings are wrong.** Four of the five reproduced were accurate in both
  mechanism and consequence, which is some evidence about the rest, and is not a check of it.
- **That any of it should be fixed.** This is an audit; nothing here is scheduled, and the ordered
  recommendations in section 6 are the author's, not a decision of this repository.
- **That `As SQL` is wrong to be data-dependent.** Section 2.2's trap is real and well argued, but a
  generator that reads the rows can say *this* table's SQL exactly, which is what a practitioner
  reading one step is asking for. Whether the bridge to `query_tables` is worth giving that up is a
  design question nobody has put to the practitioner.

### Owed

The finding names are `sql-1` to `sql-19`. This repository's convention is readable, lower-case
names — `sql-1`, `sql-6` — as the kernel audit uses `gis-kernel-1`, which is why the finding added
above is `sql-20` and not `sql-20`; the document now mixes the two. Renaming nineteen identifiers
across a document written by somebody else is churn with a real chance of error, so it is recorded
here as owed rather than done quietly in the same pass as the validation.
