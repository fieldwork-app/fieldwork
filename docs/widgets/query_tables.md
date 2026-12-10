# Query tables with SQL

_Created 2026-12-10 · Updated 2026-12-10_

## What it does

Runs one SQL query that you write over the tables connected to it, and gives the rows it returns as a table. Use it
when no other step does what you need, or to check another step: the **As SQL** section of **Total within groups**,
**Select rows by value**, **Relate a column from another table** and **Append rows** shows a query that this step runs
to the same table.

Each table is named in the query by the label of the step it comes from, in double quotes:

```sql
SELECT "District", SUM("Cases") AS "Cases"
FROM "Weekly cases"
GROUP BY "District"
HAVING SUM("Cases") > 100
```

Each table has one row per record and the file's own columns. A key column holds text, and an empty cell in it is
`''`. A column of numbers holds numbers, and an empty cell in it is `NULL`.

The query runs in SQLite, the database engine the app already uses to read GeoPackage files. The step's record names
the engine and its version.

It is a step that **takes tables** (`records`, `records_2`, …) and **gives a table**. It sits under **Summaries**.

## How to use it

1. Connect a table to **Query tables with SQL**.
2. Press **Configure…**. To read more than one table, set **How many tables it reads**, press **Apply**, and connect
   the others to the new inputs.
3. The dialog lists each table by its name, with its columns. Write the query and leave the box: the preview shows the
   rows it makes from the tables the last run handed the step.
4. If the query makes a new column of numbers, such as a rate, type its unit. A column of numbers the query passes
   through keeps its unit when the tables agree on one.
5. Press **Apply**, then run the workflow.

## What it will not do

- It runs one `SELECT`, or `WITH … SELECT`. A query that would change or remove anything, or a second statement after
  the first, is refused before it runs.
- It does not guess units. A new column of numbers without one is reported as having none.
- It does not keep two columns with the same name. Name each column with `AS`.
- SQLite divides whole numbers as whole numbers: `7 / 2` is `3`. Write `1.0 * 7 / 2` for `3.5`.
- `LOWER` and `UPPER` change only the letters A to Z, and `TRIM` removes only spaces.

## History

### 2026-12-10 · Added (0.1.0)

Runs one SQL query over the tables connected to it and gives the result as a table.
