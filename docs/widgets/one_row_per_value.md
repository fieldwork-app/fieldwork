# One row per value

_Created 2026-12-08 · Updated 2026-12-23_

## What it does

Some cells list several values: a task assigned to `Ana, Ben`, a paper by `Smith, J; Lee, K`. Counted as written,
`Ana, Ben` is one more person. This step copies each row once for each value its chosen column lists, so each copy
holds one value:

| Task | Assigned to | share |
| --- | --- | --- |
| 1 | Ana | 0.5 |
| 1 | Ben | 0.5 |
| 2 | Ben | 1 |

Every other column is copied whole. A two-person task's 4 hours is on both copies, 8 in all. **share** is each copy's
part of the row it came from, 1 divided by the number of values, so a total of **share** counts each row once.

A value named twice in one cell is kept once. A row whose cell is empty is kept, with nothing in that column and a share
of 1. The step says how many of each it found.

It is a step that **takes a table** (`records`) and **gives a table**. It sits under **Summaries**.

## How to use it

1. Connect a table to **One row per value**.
2. Press **Configure…**. Choose the column whose cells list several values, and type what separates them, as the file
   writes it: a comma, a semicolon, a slash. Spaces around each value are removed.
3. The preview shows the rows the last run's table makes. Press **Apply**.
4. Connect the result to any table step:
   - **Total within groups**, by that column: **Count rows** counts every task each person is on, alone or with
     others. **Sum** of **share** gives each person's part of the work.
   - **Shape as a network**, membership: a list of works becomes a network of co-authors.
   - **Select rows by value** keeps one person's rows.

If the table declares which columns identify a row, the chosen column is added to them: the task alone no longer names
one row.

## What it will not do

- It does not guess the separator. A comma may sit inside a name, as in `Lee, K`; then choose another separator.
- It does not divide the other columns. Hours, costs and counts are copied whole; use **share** to weigh them.
- It does not decide that two spellings are one person. Values are compared as written, after removing spaces around
  them.

## History

### 2026-12-23 · The share is a number in a query (0.1.2)

**Fixed:** the share column is a number when you query the table, in **As SQL** and **Query tables**. Before, it was
read as text, so `share > 0.5` found nothing.

### 2026-12-11 · The note reads as evidence (0.1.1)

**Fixed:** the note on what each copy of a row carries is now evidence a reasoner can read.

### 2026-12-08 · Added (0.1.0)

Copies each row once for each value a column lists, with each copy's share of the row.
