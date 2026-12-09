# SQLite and DuckDB: the SQL each one runs

_Created 2026-12-09 · Updated 2026-12-09_

_Created 2026-12-09_

**Status:** an audit, not a decision. It answers question 2 of
[experiment 248](../experiments/248-a-table-from-another-by-a-sql-query.md) with measurements. Nothing is built,
added or chosen by this document.

**What was run.** The same 40 query texts in each engine, each in a fresh database holding one small line list
(`cases`, 5 rows) and one population table (`pop`, 3 rows). Then 6 SQLite queries and 11 DuckDB queries that do the
same jobs in each engine's own words. Every query, runner and result is kept in
[sqlite-and-duckdb-sql/](sqlite-and-duckdb-sql/); `run-sqlite.cjs` reproduces the SQLite results byte for byte.

| Engine | Version measured | How it was run | Size |
| --- | --- | --- | --- |
| SQLite | 3.49.1, in sql.js 1.14.1 | Node, the same package Fieldwork ships | wasm 660 KB |
| DuckDB | 2.0.1 | Python package, in the lab's environment | not measured for the browser (see below) |

## The tally

| Same 40 query texts | Count |
| --- | --- |
| Same answer in both | 19 |
| Both run, **different answers** | 6 |
| SQLite only | 5 |
| DuckDB only | 7 |
| Neither | 3 |

## Same in both

Grouping with `HAVING`; left, right, full outer and self joins; `EXCEPT`; `WITH` (CTE); window functions
(`ROW_NUMBER`, `LAG`, a running total, a mean beside each row); `COUNT(*) FILTER (WHERE …)`; `CASE` recodes;
`ORDER BY … NULLS LAST`; `median`; `power`; `group_concat` and `string_agg`; `ATTACH`.

The core of building a table for analysis, filtering, joining, grouping and recoding, reads and answers the same.

## Same query, different answer

These matter most. Nothing fails; the answer is just different.

| Query | SQLite | DuckDB | Why it matters |
| --- | --- | --- | --- |
| `SUM(deaths)/COUNT(*)`, 2 deaths in 5 | **0** | 0.4 | SQLite divides whole numbers as whole numbers. A case fatality ratio comes out 0 with no warning. `5/2` is 2 against 2.5. |
| `agetext > 9`, ages held as text | no rows | refused: needs a cast | SQLite compares the text `'34'` with `'9'` as text, so every age "is below 9". DuckDB stops and says so. |
| `ORDER BY age` with a missing age | missing first | missing last | A "first rows" step gives different rows. `NULLS LAST` makes them agree. |
| `district LIKE 'north'` | 2 (case ignored) | 0 (case kept) | DuckDB has `ILIKE` to ignore case (2); SQLite has a pragma to keep it (0). |
| `json_each('["fever","rash"]')` | `fever`, `rash` | `"fever"`, `"rash"` | DuckDB keeps the quotes. Its own `unnest(string_split(…))` gives `fever`, `rash`. |
| `SELECT TRUE, FALSE` | 1, 0 | true, false | A yes/no column is a number in one and a boolean in the other. |

A seventh difference appears through each engine's own words, not the same text: **one month after 31 January
2024** is 2024-03-02 in SQLite (`date(…,'+1 month')` runs over) and 2024-02-29 in DuckDB (`DATE + INTERVAL 1 MONTH`,
which also turns the date into a timestamp, `2024-02-29 00:00:00`).

The writes probe also differs: `UPDATE` runs in both; DuckDB returns the count of rows changed (1), SQLite returns
nothing.

## Summaries with the same name and a different meaning

On ages 34, 5, 61, 12 (one missing):

| Summary | SQLite (sql.js's added functions) | DuckDB |
| --- | --- | --- |
| Median | 23 | 23 |
| Lower and upper quartile | 8.5 and 47.5 (`lower_quartile`, `upper_quartile`) | 10.25 and 40.75 (`quantile_cont`) |
| Mode, every value once | null | 5 (one of the tied values) |
| Standard deviation | 25.23 (`stdev`) | 25.23 (`stddev`) |

The quartiles are two definitions of a quartile, not an error in either. A step that offered SQL would have to say
which one it gives.

## SQLite only (5)

- Dates as text, with modifiers: `date(d,'+7 days')`, `julianday`, a calendar of weeks by recursive `WITH`.
- `strftime('%W', '2024-01-10')` on a text date.
- `iif(…)`.
- Comparing text with a number without complaint (above).

DuckDB does each of these in its own words: `DATE '…' + INTERVAL 7 DAY`, `week()`, `if(…)`.

## DuckDB only (7)

- `percentile_cont(0.5) WITHIN GROUP (ORDER BY …)`, and `quantile_cont` for several at once.
- `stddev`, `ln`. SQLite in sql.js has `stdev`, `log` under other names.
- `PIVOT` and `UNPIVOT`: long to wide and back in one statement.
- `QUALIFY`: keep the first row per group without a subquery.
- `GROUP BY ALL`.
- Typed dates: a `DATE` column, `onset + 7` is a date.
- Also measured in its own words: `regexp_matches`, `unnest(string_split(…))`, `generate_series`, `ILIKE`.

## Neither (3)

- `REGEXP` as an operator. DuckDB has `regexp_matches`; SQLite in sql.js has no regular expressions.
- `generate_series` read as a column named `value`. DuckDB's column is named `generate_series`; SQLite has none.
- `load_extension`. sql.js is compiled without it; DuckDB has no such function (it loads extensions with `LOAD`).

## What a query can reach outside its tables

Experiment 248's question 4 asks for reading only. These are the routes out that were seen:

| Route | SQLite (sql.js) | DuckDB |
| --- | --- | --- |
| `ATTACH 'x.db'` | runs, on sql.js's in-memory file system | runs, and **wrote a real file** `x.db` to the folder (removed after) |
| Read a file by name | no such function | `read_csv('cases.csv')` tried the disk (failed only because no file was there) |
| Load an extension | compiled out | not by function; `INSTALL`/`LOAD` statements exist and were not probed |
| `UPDATE`, `INSERT` | run | run |

In a browser, DuckDB-WASM's `read_csv` and its relatives can fetch a URL. Not probed here. Either engine would need
the step to accept only a single `SELECT` (or `WITH … SELECT`), checked before it runs.

## What this establishes for question 2

- For filtering, joining, grouping and recoding, the two engines agree on these probes.
- SQLite's whole-number division and text-against-number comparison give quiet wrong answers to queries a trainee
  would write. DuckDB gives the expected ratio and refuses the comparison.
- DuckDB has more of what analytic tables use: `PIVOT`, `UNPIVOT`, `QUALIFY`, percentiles, typed dates.
- SQLite is already shipped; a SQL step on it adds no download.

## What it does not establish

- **Speed and memory.** Not measured. Five rows say nothing about a 100,000-row line list.
- **DuckDB in the browser.** DuckDB was measured through Python 2.0.1, not DuckDB-WASM. The npm package
  `@duckdb/duckdb-wasm` (latest tag 1.33.1-dev57.0, MIT) is 149,377,663 bytes unpacked across several builds; the size
  of the one build a page would load was not measured. WASM's functions and versions may differ from Python's.
- **Every function.** 40 probes plus idioms, chosen for building tables for analysis. Not a full catalogue of either
  dialect.
- **Which engine is better for trainees.** That is the practitioner's call under question 1 and 2; this audit gives the
  differences, not the choice.
- **"Agrees" is not correct.** The 19 matching answers match each other; their correctness was checked by hand on 5
  rows only.
