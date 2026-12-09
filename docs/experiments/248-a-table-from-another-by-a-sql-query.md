# 248 · A table from another by a SQL query

_Created 2026-12-09 · Updated 2026-12-09_

**Status:** asked. Written before anything is built. The practitioner, 2026-12-09: *"Is it possible to actually produce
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
| Select rows | Keeps rows by conditions, or the first rows by a number, in each group (0.8.0) | `WHERE`; `ROW_NUMBER() OVER (PARTITION BY … ORDER BY …)` |
| Total within groups | A count, sum, mean, median, minimum or maximum for each group, or each row beside its group's (0.11.0) | `GROUP BY`; `AVG(x) OVER (PARTITION BY …)` |
| Relate a column | Brings a column from another table by a key, saying what did not match | `LEFT JOIN … ON` |
| Append rows | Stacks tables with the same columns | `UNION ALL` |
| Apply ruleset | A category or a computed value for each record from declared rules: *if*, *and*, *or*, *then*, *otherwise* | `CASE WHEN … THEN … ELSE … END`; `a - b` |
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
