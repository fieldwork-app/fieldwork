# 248 · A table from another by a SQL query

_Created 2026-12-09 · Updated 2026-12-17_

**Status:** asked; answered 2026-12-09; the smaller step first (question 6) built for all four table steps, 2026-12-10; the SQL step's admission review written 2026-12-10, and the step built the same day as Query tables with SQL 0.1.0, with the visual builder in its dialog; the worked example added 2026-12-11 (the sea-level example's sixth workflow); the DuckDB check, lab check 67, merged 2026-12-11 (validation-lab PR #16): eight portable queries agree, 32 of 32 figures, and the four dialect queries differ as expected. Written before anything is built. The practitioner, 2026-12-09: *"Is it possible to actually produce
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

> **Superseded 2026-12-17, on where it is shown and on "nothing runs it".** The practitioner, looking at Hagelloch's
> join: *"I think the AS SQL should be in Configure dialog, as a tab"*, and *"am wondering if as written the SQL
> statement can be shown to execute on the input table?"*; then, of the point of the whole surface, *"The SQL part is
> actually educational (informatics) [...] maximize its value for learning, and validation"*; and of the other steps,
> *"Let's follow the pattern"*. So the query is now an **As SQL** tab of each step's **Configure…**, written from the
> draft rather than the applied step, with a pointer left in the Inspector; Apply ruleset joined the four. Three of the
> five carry **Run it**, which runs the shown query in the dialog through `queryTables` on the step's own tables and
> compares the rows with the step's own table (`src/sql-run-tab.ts`). Apply ruleset has none, because the table its
> rules make is made by the run. The reasoning in this section stands as written; the two claims corrected are the
> surface and "nothing runs it".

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
empty cell, were added to its data, it caught both. `tests/inspector-shows-the-sql.browser.mjs` showed the queries in
the Inspector, Chromium. (Renamed 2026-12-17 to `tests/the-inspector-points-at-the-query.browser.mjs`, when the queries
moved into each step's Configure dialog: it now asserts that the rail points at the tab and prints no query.)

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

**Built 2026-12-10 for the other two (Relate a column from another table 0.20.0, Append rows 0.9.0).** Append rows is
`UNION ALL`: each table's columns lined up as the step lines them up (a column stacked under another name, the values
under one name), `''` for a key column a table has not got and `NULL` for a number, the source column as each table's
label, and the new key as `ROW_NUMBER()` in the stacked order. Relate is a `JOIN` on the keys folded in the query:
`LOWER(TRIM(…))`, and for the default comparison each punctuation character the keys hold replaced by a space and runs
of spaces made one. SQLite's `LOWER` changes A to Z only and its `TRIM` removes spaces only, so the fold is checked on
the step's own keys before the query is shown: a key it would fold otherwise, such as `ÉVORA` or a trailing tab, is
named and no query is shown. Unmatched rows dropped is a `JOIN`; kept under a name or kept empty is a `LEFT JOIN` with
`COALESCE`; one row per match keeps each distinct value in the second table's order. A date within a period and names
allowing for spelling are said to have no query. A step's refusal, such as a key the second table gives two values, is
said as its run says it.

`tests/sql-equivalent.test.mjs` gains 9 checks (26 in all): three and two tables stacked, with a source, a new key, a
column stacked under another name, values under one name and two wide files whose columns differ, and a refusal; keys
with punctuation, case and spaces, the three decisions, the second table's value brought, one row per match, two key
columns, a wide first table, and two keys SQLite cannot fold. All passed at once; each was then checked by breaking the
built query: no punctuation folded (2 checks failed), no unmatched rows kept (4), a key's empty value brought beside its
others (1, a check added for it), and the stacked order left unset (2). `tests/inspector-shows-the-sql.browser.mjs`
showed both in the Inspector, Chromium (renamed 2026-12-17, as above; Relate's and Append's queries are now asserted in
`tests/the-shown-query-runs-in-the-dialog.browser.mjs` and `tests/every-table-step-runs-its-query.browser.mjs`).

**A median is shown, 2026-12-10 (Total within groups 0.12.1).** The paragraphs above say SQLite has no median. SQLite
on its own has none, but the sql.js build Fieldwork ships compiles in SQLite's extension functions, and its `median` is
this step's: the middle value, or the mean of the middle two, empty cells skipped (1, 2, 10 and 20 give 6). [SQLite and
DuckDB: the SQL each one runs](../audits/sqlite-and-duckdb-sql.md) had measured it on 2026-12-09 (23 in both engines);
the step's message contradicted the project's own audit, and no check compared the two. Found while drafting the SQL
step's review, below.

**Not shown yet, each said in the Inspector:** a date within a period, names allowing for spelling, keys SQLite folds
otherwise. Still to come: the SQL step, after its admission review, then the builder.

## The SQL step: admission review, 2026-12-10

Written before the step is built, as [the audit procedure](../audits/ontology-audit.md) asks, on the practitioner's
answers above. Proposed name `query_tables`, titled **Query tables with SQL**, in Summaries beside Relate and Append
rows. The name is the draft's; a node type is durable, so it is the practitioner's to change before it ships.

**What it does.** One or more tables in. A single `SELECT` (or `WITH … SELECT`) written in Configure…, over the tables
named by their steps' labels. Its rows out, as a table.

| Check | Answer |
| --- | --- |
| **D1** · kind and place | **Primitive.** It decomposes into `WHERE`, `GROUP BY`, `JOIN` and `UNION ALL`, which four steps already make, but a distinction remains that does not follow from them: the plan is a query, written by the practitioner and kept verbatim, and it can combine those parts and add what no step does (a table joined with itself, `HAVING`, a running total). **On the palette**: the practitioner asked for it by name (*"produce a table from another by SQL query"*) and answered that it is for everyone (question 1). |
| **D2** · exists already? | Searched: Select rows by value, Total within groups, Relate a column from another table, Append rows, Apply ruleset, One row per value. Each states its meaning in its settings; this step states only its query. None runs a query. Not the same operation, and none merges into it: they stay the stated ways to make a table, and their **As SQL** is the bridge to this one. |
| **D3** · distinctions and how each is enforced | See the table below. |
| **D4** · port and graph conditions | Inputs on `table` ports, as Append rows has them: `records`, `records_2`, … one more port per table. A non-table input is refused by the port type (**hard stop**). An empty query is a **validation rule** at run request; an unconfigured node stays a valid draft. Two inputs named alike (two steps with one label) is a **validation rule** over the edge set, named, since the query could not tell them apart. |
| **D4a** · standard studs | `table` in, `table` out: the standard stud both ways. No new port type. |
| **D5** · qualifiers on the input | A new column's unit is declared on the step, asked in Configure… as Apply ruleset asks it (question 5); undeclared, the result says which columns have no unit. A column passed through under its own name keeps the unit its input declared. The engine and its version are written into the receipt, not typed. |
| **D6** · the workflow, end to end | Tables arrive (present) → the practitioner reads a step's **As SQL** (present) → writes or pastes a query in Configure… (missing: this step) → previews its rows (missing) → runs it and gets a table (missing) → charts, maps or tabulates it (present). Copying a step's As SQL into this step (missing) comes with it. |
| **D7** · the name says what is done | *Query tables with SQL*: it queries, it reads tables, and SQL is the practitioner's word for how, so the method is named as `voronoi` and `isochrone` are. Ports `records`, `records_2`: what they carry, as on Append rows. Nothing in the name claims the query is right. |
| **D8** · evidence tests the distinction | Each table step's As SQL, run through this step on the step's own input, must give the step's own table, so the four steps are its first reference. The lab then runs the same queries in DuckDB on the rows Fieldwork handed SQLite (*How it would be checked*, above). A real case: one worked example uses it for something no other step does (D10). |
| **D8a** · port cases at three levels | A non-table refused at the port; an empty query, a write, two statements and a name no input has each refused with SQLite's or the step's message naming where; a query returning no rows gives an empty table, said, not refused. |
| **D9** · effort, measured | A question asking for groups above a threshold needs Total within groups and Select rows today, two nodes; here one. Measured on a worked example when one uses it, before and after. It adds a palette entry, and answers questions no step could (a table joined with itself, a running total over dates, several of these at once). |
| **D10** · a worked example | None yet. To be chosen when it is built: a question the example asks that no other step answers. Until then the gap is recorded here, not hidden. |

**Its distinctions, and how each is enforced (D3).**

| Distinction | Enforced as |
| --- | --- |
| *A query reads; it does not change a table.* Only one statement, starting `SELECT` or `WITH`, and run on a fresh database holding copies of the inputs and nothing else, so a write could change nothing even if one were attempted. A statement that changed a row is refused | **validation rule** (one statement, `SELECT`/`WITH`) and **run-time check** (rows changed after the run must be 0). A port type cannot see inside a query, so no hard stop is available |
| *A wide file is one row per record.* Each input is loaded with the file's own columns, as As SQL shows it | **run-time check** by construction (`sqlRowsOf`), tested |
| *A computed column has no unit unless declared.* | **validation rule** in Configure… offering the unit; **limitation** when left empty: the result says it, the run goes on (*diagnose, never refuse data*) |
| *A query that runs is not a query that is right.* | **limitation**, stated in the result: rows in and rows out, columns new, nothing more |
| *No cap on rows, query length or time.* | **out-of-scope decision**: no limit without a decision; a slow run is measured and recorded |
| *The engine is SQLite as shipped (sql.js 1.14.1), whose extension functions include `median` and `stdev`.* | **run-time check**: the receipt names the engine and its version |

**The result's columns.** A column whose every value is a number, or empty, is a column of numbers; any other is a
key. One column of numbers is the table's value; several make a wide table, one row per record, as a wide file is
read. A query that returns no column of numbers gives a table of keys only. Keys that identify a row are not inferred:
none is declared, and the result says so.

**What this review does not establish.** That the step is wanted at the size above; that a trainee learns SQL from it;
that SQLite in a tab is fast enough on a large table. The name and the result's reading of columns are the draft's, for
the practitioner to change.

## The SQL step, built 2026-12-10

**Query tables with SQL 0.1.0**, as the review above describes it, under its proposed name, accepted by the
practitioner 2026-12-11 (*"Query tables with SQL is OK"*). One table or more in, on `records`, `records_2` and on, as many as **How many tables it reads**
sets; each named in the query by its step's label. Each is loaded into a fresh SQLite database as its file view, one
row per record with the file's columns. The query must start with `SELECT` or `WITH`; only its first statement is run,
anything after it but comments is refused, and a query that changed a row (SQLite's `total_changes()`) is refused
after it runs. Two columns of the result with one name are refused.

The result is read back by its values: a column is numbers when every value in it that is not empty is a finite number
and one is there. One such column makes a long table with that column's unit; none makes a table of keys; several make
a wide one. A column passed through keeps the unit its inputs agree on; a new one takes the unit typed in
Configure…, or is reported as having none.

What is checked, in `tests/query-tables.test.mjs`: the As SQL of Total within groups, Select rows by value, Relate a
column and Append rows, each run through this step on the step's own input, gives the step's own table; `HAVING` and a
table joined with itself; the three shapes and their units; the refusals; an empty result. In
`tests/query-tables.browser.mjs` (Chromium): two tables listed in the dialog, a join previewed, a unit asked and kept,
the run, and a `DELETE` refused before Apply. The DuckDB check was written later, on 2026-12-11 (lab check 67).

## The visual builder, designed 2026-12-10

Option 1 above, in Query tables with SQL's own dialog, written before it is built. No new package: CodeMirror and
`node-sql-parser` would each be a download to ask for, and the builder does not need them, because it writes the
query rather than reading one.

**What it is.** A form above the query, in plain words, one part for each clause. Each change writes the whole query
into the box below it, where it can be read, copied, or changed by hand. The query is still the step's plan and the
only thing that runs; the form is kept beside it so the dialog can open where it was left.

| Part of the form | What it writes |
| --- | --- |
| **From**: one of the tables | `FROM "Table"` |
| **Join with**: another table, a column of each that must match, and whether rows of the first without a match are kept, their new cells empty, or left out | `LEFT JOIN … ON …` or `JOIN … ON …` |
| **Keep rows where**: a column, a comparison (is, is not, less than, at most, more than, at least, is empty, is not empty) and a value | `WHERE …`, joined by `AND` |
| **Group by**: columns | `GROUP BY …`, and those columns first in the result |
| **Columns**: a column as it is, or count of rows, sum, mean, smallest, largest or median of a column, or one column divided by another, times a number, each named | the `SELECT` list |
| **Keep groups where**: a result column, a comparison and a number | `HAVING …` |
| **Order by**: result columns, each ascending or descending | `ORDER BY … NULLS LAST` |

**The SQLite pitfalls it closes**, from [the engine audit](../audits/sqlite-and-duckdb-sql.md): a division is written
`1.0 * a / b`, so whole numbers are not divided as whole numbers; a ratio within groups is the sum over the sum, not a
mean of ratios; an order puts empty cells last, as DuckDB does; a value compared with a column of numbers is written as
a number, and one that is not a number is said, not compared as text; a column that is neither grouped nor summarised
cannot be added while the rows are grouped, since SQLite would take it from one row of each group without saying which;
an empty cell is `IS NULL OR = ''`, which holds for a key and a number column alike.

**Changed by hand.** Once the query in the box is not the one the form writes, the form says so and stops writing.
A button puts the form's query back. Nothing the practitioner typed is replaced without that press.

**Not in it.** A table joined with itself, more than one join, `OR`, window functions (the previous row, a running
total) and `WITH`: written by hand. The previous row within groups is Apply ruleset's already.

**Built 2026-12-10**, as designed, in `src/query-builder.ts` (the plan and the SQL it writes) and
`src/query-builder-ui.ts` (the form). An empty step opens with the form's query, every column of the first table, so
the preview shows at once. A column's name follows what it holds until one is typed. Checked in
`tests/query-builder.test.mjs`: each part writes its clause, and each query runs in the step to the rows meant. Six
of the closed pitfalls were each broken in the built file and caught: `1.0 *` removed, `NULLS LAST` removed, a number
compared as text, a ratio within groups not summed, a join always inner, an empty cell as `NULL` only. In
`tests/query-tables.browser.mjs` (Chromium): a join, a group, a count and a rate built by the form, the query it
writes, the rows previewed, a query changed by hand kept until the form's is asked for, and the form as it was left
when the dialog opens again; and an axe scan of the dialog with the form filled, WCAG 2 A and AA in the light theme,
with no violations. The scan of every dialog opens this one before any run, when the form is not shown.

## The worked example, 2026-12-11 (D10)

The practitioner: *"For SQL, we can just add a workflow to an existing worked example"*, then *"It would be good to demo
two table inputs to SQL widget"*. Chosen from three proposed (sea level, syndromic surveillance, Brazil dengue): the
sea-level example's sixth workflow, [example-2026-sea-level-rise-philippines](https://github.com/digital-twin-ph/example-2026-sea-level-rise-philippines)
at 1ddd9f9, *How much faster does the sea rise at Manila than at Surigao, and does AR6 say the same?*

_Corrected 2026-12-11, at 7fe8508: the workflow's name field holds 80 characters, so the project kept that name cut off
before its question mark, and `validate:examples` refused it as not a question. Found by the fast checks after the
example was pinned. Now *How much faster does the sea rise at Manila than at Surigao, and does AR6 agree?*, 80
characters._

| Step | Reads | What no other step does |
| --- | --- | --- |
| Manila against Surigao | the PSMSL annual means, one table | joins the table with itself: each year's Manila and Surigao rows side by side, each gauge less its own mean over the 15 years both recorded |
| The gauges against AR6 | the annual means and the AR6 projections, two tables | a straight-line rate from the records (10.86 mm a year, 1988–2014) beside AR6's land motion from the projections (5.79 mm a year), in one query |

**Validation, 2026-12-11.** Both queries run through `queryTables` on the example's rows give 15 years and 10.86 and
5.79; a Python calculation on the source files gives the same numbers. The example's manual, performed from an empty
canvas (tests/sea-level-from-scratch.browser.mjs), passes on Chromium with all six workflows. **D9, effort:** the
fourth workflow takes nine steps (four Select rows, three Relate, a ruleset, a table) for one subtraction across
years; the first query here does a comparable join in one step. Not a before-and-after on the same question, so not
the measurement D9 asks for.

**Found while building it.** The project file held PSMSL's 556 rows, though its README said PSMSL's terms allow no
copy. PSMSL states no licence and asks only to be cited (read 2026-12-11), so with nothing that allows a copy the rows
were taken out and the README corrected: opened from the project, workflows 4 to 6 name the eight files to download
and choose. Two defects came with it, both fixed with tests that failed first (Tabular data 0.29.1): several PSMSL
files chosen together were recorded under a zip's name no file has and the digest of nothing; and a table whose rows
are not kept said only "Import a table before running."

**Not established:** that trainees can read a query of this length; why the gauges and AR6 differ.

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

- That the step agrees with DuckDB beyond the eight queries Check 67 runs (corrected 2026-12-11: this line had said the check was not written).
- That practitioners want to write SQL, or that trainees learn it better here than elsewhere.
- That SQLite in a browser tab is fast enough on a large table: not measured.
