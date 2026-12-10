# 248 · A table from another by a SQL query

_Created 2026-12-09 · Updated 2026-12-09_

**Status:** asked; answered 2026-12-09; the smaller step first (question 6) is being built. Written before anything is built. The practitioner, 2026-12-09: *"Is it possible to actually produce
a table from another by SQL query?"*, then, told what it would meet: *"Yes as an experiment"*.

## The question

Can a practitioner write a `SELECT` over a table a workflow holds, and have its answer go on as a table to the next
step? This document asks what that step would be, what it would add to the table steps Fieldwork has, and what it
would have to keep that those steps keep.

**Where it sits, the practitioner, 2026-12-09:** *"The SQL approach will become one of the ways to "skin a cat"
Skin a cat - producing analytic tables Instead of skin a cat just use multiple options to produce tables for
analysis."* Recorded as said. SQL would be one of several ways to produce a table for analysis, beside the table steps
below, not in place of them. This bears on questions 1 and 6 under *To settle before building*; it does not answer them.

**A builder, the practitioner, 2026-12-09:** *"Can we develop a visual query constructor for configure dialog with a
preview of the table result?"* Recorded as asked. A dialog where choosing tables, columns, conditions, joins and
summaries writes the query, each choice shown as its line of SQL, and the Preview runs that query on the step's rows.
Because it knows each column's type, a builder could avoid the quiet wrong answers measured in
[SQLite and DuckDB: the SQL each one runs](../audits/sqlite-and-duckdb-sql.md): whole-number division, text compared
with a number, missing values sorted first. It overlaps Select rows by value, Total within groups, Relate a column from another
table and Apply ruleset, each already a builder for one part of a query. Open: whether it comes before or after question 6.

## What exists, examined 2026-12-09

**An engine is already shipped.** sql.js 1.14.1, SQLite compiled to WebAssembly (660 KB), reads GeoPackage files in
Point data and Polygon layer. It is loaded only when a GeoPackage is opened (`loadSQLite` in `src/input-data.ts`), so a
SQL step would add no download for anyone who does not use it. DuckDB-WASM is not in Fieldwork. It is faster on large
tables and has more of SQL's analytic functions; the size of the build a page would load has not been measured.

**The table steps, each with a stated meaning:**

| Widget | What it does | The SQL it amounts to |
| --- | --- | --- |
| Select rows by value | Keeps rows by conditions, or the first rows by a number, in each group (0.8.0) | `WHERE`; `ROW_NUMBER() OVER (PARTITION BY … ORDER BY …)` |
| Total within groups | A count, sum, mean, median, minimum or maximum for each group, or each row beside its group's (0.11.0) | `GROUP BY`; `AVG(x) OVER (PARTITION BY …)` |
| Relate a column from another table | Brings a column from another table by a key, saying what did not match | `LEFT JOIN … ON` |
| Append rows | Stacks tables with the same columns | `UNION ALL` |
| Apply ruleset | A category or a computed value for each record from declared rules: *if*, *and*, *or*, *then*, *otherwise*; a value from the previous row, in a declared order within groups | `CASE WHEN … THEN … ELSE … END`; `a - b`; `LAG(x) OVER (PARTITION BY … ORDER BY …)` |
| One row per value | One row for each value a cell lists, with its share | a table function; SQLite has none built in |
| Deduplicate records | Finds records that are the same person | no plain SQL |

Apply ruleset took in Derive a value, a step that computed one column from two, when that step was retired on
2026-11-08. So computing a column and recoding by conditions both have a home already, with rules that can be read and
published.

**A choice made before.** Experiment 146, on joins: *"The options are not symmetric and should not be offered as a
menu of join types borrowed from SQL."* What a practitioner needs is what each choice does to the numbers they are about
to compute, stated before they choose. A SQL step leaves that to whoever writes the query.

## What a SQL step would add

- **What no step does:** a join of a table with itself; `HAVING`; a running total or a lag in time order; a query that
  needs several of the above at once.
- **A query brought from elsewhere:** an analyst's query from a database, a paper's supplement, or a course.
- **Teaching:** SQL is a skill an epidemiologist uses outside Fieldwork too, and a trainee can learn it here, on their
  own data.

## Visual query constructor options (Gemini suggestions, 2026-12-09)

Examined against Fieldwork's constraints (React 19 + TypeScript, browser-only/offline, Apache-2.0 license, custom
accessible dialogs checked by `@axe-core/playwright`, wide tables exposed as one row per record, and guardrails against
the silent SQLite/DuckDB differences in [SQLite and DuckDB: the SQL each one runs](../audits/sqlite-and-duckdb-sql.md)):

**What exists open-source today.** There is no drop-in, maintained open-source React library for full visual SQL
(`SELECT`, `JOIN`, `GROUP BY`, `HAVING`, window functions) that fits Fieldwork cleanly:

- **`react-querybuilder` (MIT):** Mature, accessible, unstyled, with SQL export/parse, but limited to `WHERE`/`HAVING`
  condition trees — overlapping *Select rows* and *Apply ruleset* without covering projections, joins, or summaries.
- **`@react-awesome-query-builder/ui` (MIT):** Same `WHERE`-only scope and coupled to heavy UI kits (AntD/MUI).
- **Standalone canvas demos** (`nodesql`, `visual-query-builder`, `SQLJoiner`): Not embeddable, accessible libraries;
  commercial visual SQL builders are license-incompatible with Apache-2.0 offline distribution.
- **Supporting pieces that do fit:** **CodeMirror 6 (`@codemirror/lang-sql`, MIT)** for a lightweight, accessible,
  schema-aware SQL editor with autocomplete over wired tables and columns; and **`node-sql-parser` (Apache-2.0)** for
  in-browser AST parsing (enforcing read-only `SELECT`, tracking column lineage/units, and validating queries).

**Three Fieldwork-compatible paths:**

1. **Option 1 — Metabase-style clause-by-clause constructor in a Fieldwork dialog.** A vertical, structured builder
   using Fieldwork's own dialog controls rather than a diagramming canvas inside a modal:
   - *Tables & joins:* wired input ports as named tables, with plain-language wording for unmatched rows (Experiment 146).
   - *Keep rows (`WHERE`):* reusing *Select rows*' condition pattern (or headless condition rules).
   - *Columns, compute & summarise (`SELECT`, `GROUP BY`, `HAVING`, window lag/running total):* automatically emitting
     safe SQLite idioms (e.g., `1.0 * a / b` for ratios, explicit `ORDER BY … NULLS LAST`) so the builder prevents the
     silent wrong answers measured in the engine audit.
   - *Live SQL & Preview:* shows each clause's generated SQL alongside a live table preview on the step's rows, with a
     one-click **"Edit as SQL"** escape hatch into CodeMirror 6.
2. **Option 2 — Existing table steps as the visual constructor** *(directly advances Question 6 below)*. *Select rows*,
   *Total within groups*, *Relate a column*, *Append rows*, and *Apply ruleset* already construct most of SQL visually
   with stated statistical meaning. Showing each step's read-only SQL equivalent — plus a **"Copy into SQL step"** action
   that opens a schema-aware CodeMirror 6 editor with clickable table/column chips — gives practitioners a direct visual
   on-ramp without inventing a second full-SQL DSL first.
3. **Option 3 — Embedded `@xyflow/react` mini-canvas for multi-table joins.** Technically possible with zero new UI
   dependency since Fieldwork already ships `@xyflow/react` 12, but nesting a node graph inside a dialog on an already
   node-graph workspace creates awkward UX compared to wiring table inputs on the main canvas and configuring clauses
   inside the dialog.

**Recommendation: Options 1 and 2 together.**
Start with **Option 2** (read-only SQL equivalent on existing table steps + "Copy into SQL step" into CodeMirror 6) to
deliver immediate teaching value and validate demand before adding a new builder surface. Then build **Option 1**
(the Metabase-style clause-by-clause constructor with live table preview, SQLite pitfall guardrails, and AST validation
via `node-sql-parser`) as the SQL step's configure dialog, compiling cleanly to editable verbatim SQL. Avoid **Option 3**
(a nested join canvas) so the main workflow canvas remains the single spatial graph.

**Checked against the code, 2026-12-09.** Most of the above holds: React 19, Apache-2.0 and `@xyflow/react` 12 are in
`package.json`; the accessibility scan covers every Inspector and the dialogs it opens (`tests/a11y-scan.browser.mjs`);
Relate a column from another table and Append rows already take two tables on named ports; `NULLS LAST` and
`1.0 * a / b` were measured to work in the shipped SQLite; the licences named for react-querybuilder (which has
`formatQuery` and `parseSQL`), `@codemirror/lang-sql` and `node-sql-parser` are as said. Corrections:

1. **Not offline.** Fieldwork does not promise to work offline. Work is planned, cached and downloaded while connected.
2. **No "headless condition rules".** Nothing in the code has that name.
3. **The previous row exists already.** Apply ruleset reads a column's value in the previous row, within groups, in a
   declared order, by row, day, week or month (`src/authored-rules.ts`). That is `LAG() OVER (PARTITION BY … ORDER BY …)`.
4. **react-awesome-query-builder** does not need AntD or MUI; those are separate packages. Its `/ui` package brings
   redux, react-redux, lodash and chroma-js, and its latest version is an alpha.
5. **`node-sql-parser` is 92 MB unpacked**, with builds for many SQL dialects. The size of the one build a page would
   load is not measured.
6. **Units are not the parser's.** It lists tables and columns. Carrying units forward would be Fieldwork's code, as
   Apply ruleset does now.
7. **"Copy into SQL step" needs a SQL step**, which waits on questions 1 to 5. Showing each step's SQL, read only, does not.

Not checked: whether the two query-builder libraries build only conditions, whether the canvas demos can be
embedded, and the licence claim about commercial builders. CodeMirror 6 and `node-sql-parser` are not in Fieldwork;
adding either is a download to ask for.

## What it would have to keep

Each of these holds for every table step today. A SQL step that broke one would be the first that did.

1. **A table is shown as its file is written.** A wide file is held with one row per record per column. The query must
   see one row per record, with the file's own column names, or a `COUNT(*)` counts the wrong thing.
2. **What the data states goes with it.** A column's unit, the key columns, the country and the year travel from step
   to step. A column selected as it is can keep them. A computed column, `cases * 1000.0 / population`, has no unit
   unless one is declared for it.
3. **The record is kept.** The query is kept verbatim with the step and in its provenance: the query as the plan, the
   run as an activity, as Find literature for each term keeps its search. The engine and its version are named.
4. **The step says what it did.** An Inspector sentence cannot restate a query. It can say how many rows went in and
   came out, which columns are new, and which input columns each came from where that is known.
5. **Nothing is refused for the data's sake.** A query that fails says SQLite's message and where in the query it
   failed. A data quality problem is a flag, as elsewhere.
6. **No limit without a decision.** No cap on rows, query length or time unless the practitioner decides one; a run
   that is slow is measured and recorded.

## To settle before building

1. **Who it is for.** As one of several ways to produce a table for analysis (above): offered beside the table steps
   to anyone, or kept for an analyst, outside the steps a trainee is taught first?
2. **The engine.** SQLite, which is shipped, or DuckDB, which has more of SQL? Measured side by side in
   [SQLite and DuckDB: the SQL each one runs](../audits/sqlite-and-duckdb-sql.md) (2026-12-09).
3. **One input or several.** A join needs two tables, each named in the query. How each input gets its name: from
   its step's label, or a name the practitioner gives it.
4. **Reading only.** Only a single `SELECT` (or `WITH … SELECT`). Nothing that writes, attaches a file or loads an
   extension.
5. **A unit for a computed column.** Asked in the dialog, as Apply ruleset asks it, or left undeclared and said so.
6. **The smaller step first?** Before any of this: each existing table step could show, read only, the SQL it amounts to
   (the third column above). That teaches SQL and changes no result, and where there are several ways to the same
   table, it shows they are the same.

## The practitioner's answers, 2026-12-09

Asked with a recommendation for each; each recommendation was chosen.

| Question | Answer |
| --- | --- |
| 1. Who it is for | Everyone: beside the other table steps, as one more way to make a table for analysis |
| 2. The engine | SQLite, already shipped |
| 3. Names of the inputs | Each input named by its step's label (taken as the default; the practitioner did not object) |
| 4. Reading only | A single `SELECT` or `WITH … SELECT`; nothing that writes, attaches or loads (taken as the default) |
| 5. A computed column's unit | Asked in the dialog, as Apply ruleset asks it |
| 6. The smaller step first | Yes: each table step shows, read only, the SQL it amounts to, before a SQL step is built |

The visual builder comes after the smaller step and the SQL step.

## The SQL each table step amounts to, read only (question 6)

**Where.** In the Inspector of Select rows by value, Total within groups, Relate a column from another table and Append
rows, a section *As SQL*: the query that would make the same table, with the input named by its step's label. Nothing
runs it; it changes no result.

**What it must be.** The query a practitioner could run in SQLite on the step's input and get the step's table, not an
illustration. Where the step and plain SQL differ, the query is written to match the step and the difference is said in
a comment line in the query:

- A wide file is a table with one row per record and the file's own columns.
- *Leave out* keeps rows whose cell is empty: `c IS NULL OR c NOT IN (…)`, since `NOT IN` alone drops them.
- A total over a group with an empty cell is unknown unless empty cells are excluded: SQL's `SUM` skips them silently.
- SQLite has no median and no way to split a cell listing several values; the query says so rather than pretend.

**How it is checked.** For each step, a test runs the shown query in SQLite (sql.js, the build Fieldwork ships) on the
step's input and compares the rows with the step's own result. A query that runs and gives other rows is a defect in
the query shown. This checks that the SQL is the same as the step; it does not check either against a third
implementation.

**Built 2026-12-09 for two of the four (Select rows 0.9.0, Total within groups 0.12.0).** `src/sql-equivalent.ts`;
`tests/sql-equivalent.test.mjs`, 12 checks on a long table with empty cells, blank keys and numbers held as text, and a
wide file with an empty cell: values kept in the order named, left out, a range of numbers and of dates, the first rows
by a number with ties, a wide file's columns chosen; a sum with and without empty cells excluded, a count, mean,
minimum and maximum, groups in their numbers' order, a key column totalled, and a wide file's columns totalled and its
records counted. All 12 passed at once, so the test was itself checked: with the empty-cell rules taken out of the SQL
it first caught one of the two; after a group holding both a value and an empty cell, and a number column with an
empty cell, were added to its data, it caught both. `tests/inspector-shows-the-sql.browser.mjs` shows the queries in
the Inspector, Chromium.

**Gemini's review of Fieldwork PR #40 (2026-12-09)** found three queries that gave other rows than the step, each
reproduced by a test that failed first: the first rows by a value, on a table already holding a column named `rank`,
were chosen by that column; groups were ordered wrongly when the step before was named `first`, the inner table's
name; and a range of numbers over a column with no values was written as dates. The rank now takes a name the table
has not got and the file's own columns are selected by name; the inner table takes a name the input has not got; and
an empty column is read by the range's own ends. Its final review found the first two still open where only the case differs (`Rank`,
`First`), because SQLite matches names whatever their case; the names are now compared in lower case, again with a
test that failed first.

**Not shown yet, each said in the Inspector:** a cell listing several values (SQLite cannot split a cell); shares; each
row beside its group; a wide file totalled by its own columns; a column read in its unit; the median (SQLite has none).
The SQL does not round a sum to the decimals of what it adds, as the step does; a comment says so.

**Relate a column and Append rows are next.** Relate compares keys with punctuation and spacing folded by default,
which SQLite does only with an extension, so for most Relate steps the query would be marked as not shown. Its exact
comparison is `LOWER(TRIM(…))`. Append rows is `UNION ALL` with the columns lined up and the source named.

## How it would be checked

SQLite on its own is not a reference for itself: a check that runs the same query in the same engine shows only that
the engine ran. The lab would run each query in **DuckDB**, by other authors, on the rows Fieldwork handed SQLite, and
compare the results. What Fieldwork adds around the engine would be checked separately:

- the wide file seen as one row per record;
- the types each column is given;
- the units and keys carried over;
- the query kept verbatim in the provenance.

## What its result must not be read as

- **A query that runs is not a query that is right.** A join on a key with stray spaces runs, and drops rows. The step
  would say how many rows went in and came out. It cannot say whether that was meant.
- **The same as a step that says what it does.** A Total within groups step states its grouping and its total; a query
  that does the same states nothing beyond itself.

## What would close it

The practitioner's answers to the six questions above, then an admission review of the step they describe, before any
code. Then a lab check against DuckDB, and one worked example using it for something no other step does.

## What this does not establish

- Anything yet: nothing is built.
- That practitioners want to write SQL, or that trainees learn it better here than elsewhere.
- That SQLite in a browser tab is fast enough on a large table: not measured.
