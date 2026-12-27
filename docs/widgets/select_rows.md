# Select rows by value

_Created 2026-10-26 · Updated 2026-12-18_

**A selection.** It keeps the rows whose chosen column holds one of the values you name, in the
order you name them, and drops the rest.

## What it does

What a figure should show is often less than what a table carries. After *Derive a value* computes
`houses without a death`, Snow's Table IX holds three measures — `houses`, `deaths` and
`houses without a death` — and only the last two belong in a 2×2, because `houses` is the **total
the other two partition**. Leaving it in gives the grid a third column and a totals row that counts
every house twice.

Keeping `deaths` and `houses without a death` leaves exactly the 2×2, and its totals come out as
the houses supplied.


## Seeing what this step did

The Inspector says in one sentence what the step keeps, such as *Keeps the rows with date from 2023-06-01 to
2023-06-14, both ends included*, and after a run, in one line, how many rows it kept and left out, and any value named
that the table does not hold.

**View this table** at the top of the Inspector opens the output. **Before** and **After** switch between the table
that came in and the one that went out, and After says how many rows and columns there were before.

## The SQL it amounts to

**Configure…** has an **As SQL** tab showing the query that makes this step's table in SQLite from its input, which is
named by its step. It is written from the settings as they stand in the dialog, so changing one rewrites a clause before
anything is applied. Where plain SQL would give another answer, the query is written to match the step and a comment line
in it says why: leaving out a value keeps the rows whose cell is empty, and the first rows by a number keep ties. A cell
listing several values has no plain SQL, and the tab says so.

**Run it**, in that tab, runs the query here on this step's own tables and says whether what came back is the table the step itself made, cell for cell. It runs in the same SQLite build the **Query tables with SQL** step uses, and adds nothing to your workflow. Two implementations agreeing on this data is what it reports; it does not establish that either is right.

**Show me how it works** shows the same query over its made-up example, with the clause doing each step marked as the rows move.

The query is coloured by what each piece is: the words that open a clause — **SELECT**, **FROM**, **WHERE**, **GROUP BY** — in the strongest ink and the heaviest weight, since a query is read by its shape first; the other words SQL reserves in a quieter slate; your own column and table names, the text it compares against, numbers, and the comment lines the query carries. A keyword is bold as well as coloured and a name keeps its quotes, so nothing is told by colour alone.

## What you connect

**records** — a table. It gives back the same table with fewer rows. Key columns, value field and
unit are unchanged, because selecting rows does not change what a table measures.

## How to use it

**Configure…** in the Inspector opens the step's settings. They show what they keep as you change them: how many rows
of how many, and the table. Nothing changes until **Apply**; **Cancel**, **×** or Escape leave the step as it was,
and ask first if you changed something.

| Setting | What it decides |
| --- | --- |
| **Key column to choose by** | Which column the values belong to. |
| **Keep** | **The values I tick**, **Every value except those I tick**, **A range of dates** (or numbers), or **The first rows by a number in this column**. The range is offered only when every value in the column is a date, or every one a number. |
| **Each cell lists several values, separated by** | Optional. For a column whose cells hold a list, such as `Ana, Ben` for a task with two people, type the character between the values. Each value is then offered on its own, and a row is kept when any value in its cell is one you tick. Leave it empty when each cell holds one value. |
| **Values to keep** | Ticked from the values on offer, or typed one per line. A list of more than 12 can be searched, and **Ticked only** shows what you have kept. |
| **From** and **To** | The range. Both ends are kept; leave one empty to run from the start or to the end. |
| **How many rows**, **With the** and **In each value of** | For the first rows by a number: how many to keep, the **Largest values** or the **Smallest values**, and optionally a column to do it within. With **1** and a column chosen, it keeps the largest, or smallest, in each group. |

**Leaving values out keeps the table's order**, and every row whose value is not one of those ticked. A value
ticked that the table does not hold is reported, as when keeping.

**A range keeps the table's order**, and a row with no value in the column is outside every range. Dates compare as dates written
year-month-day; numbers as numbers, so 9 comes before 10. A column of names gets no range, because any order for it
would be one the application made up.

**The first rows by a number** keep rows tied for the last place, all of them, so asking for 5 can give 6. A row with no
number in the column is left out and counted. The rows come out largest first (or smallest first), each group's
together.

**Order matters.** The rows come out in the order you name the values, so a 2×2 reads the way you
asked for rather than the way the file happened to be written. Unticking a value and ticking it
again moves it to the end, which is how you reorder without a second control.

## What it refuses, and why

**A value the table does not hold is reported, not ignored.**

**Keeping nothing the table holds is refused** in the settings, where **Apply** waits until it is changed, rather than handing back an empty table. So is a range that keeps
nothing, which says where the column runs from and to; a range written backwards; and an end that is not a date, or
not a number, when the column holds those.

## What it will not do

It will not tell you whether what you kept is a fair selection. Dropping the categories that
disagree with you looks exactly like dropping a double-counted total. Decide which you are doing,
and say so where a reader can see it.

It will not add a value that is missing. Naming a value the table does not hold leaves it out and
reports it; it does not create an empty category to hold a place in a figure.

It will not change what the rows mean. The unit, the value field and the key columns are the
table's, and they come back as they went in.

## History

### 2026-12-27 · What it did is written for the reader of Methods (0.11.0)

**Changed:** what the step did is written for someone reading the finished product, where its line is printed under
Methods. It names the step, says how many rows were kept or left out of how many, quotes every value named, and says
when a value named is in no row. A column somebody described is glossed beside its name. Before, the line read like
*kept Y of Ill*.

### 2026-12-18 · The walkthrough's query can be scrolled by keyboard (0.10.1)

**Changed:** the query under **Show me how it works** carries a tab stop, a region role and a label, so it can be
reached and scrolled without a mouse, as the queries in the panel and in **As SQL** already could.

**Changed:** a step of the walk that makes no query says why and no longer draws an empty query box under the note.

### 2026-12-17 · The query moved into Configure…, as a tab (0.10.0)

**Changed:** **As SQL** is a tab of **Configure…** rather than a section of the Inspector, where a query with quoted
column names wrapped mid-identifier in a rail about 400 wide. It is written from the settings as they stand in the
dialog, so a change rewrites a clause before anything is applied, and the Inspector points at it.
**Added:** **Run it**, which runs the shown query here on this step's own tables and compares what comes back with the
table the step made, in the same SQLite build the **Query tables with SQL** step uses; and the same query in **Show me
how it works**, with the clause doing each step marked.
**Added:** the query is coloured by what each piece is, with a bold keyword and quoted names so that nothing is told by
colour alone.

**Changed, the same day:** the words that open a clause are told apart from the other reserved words. A clause word carries the query's shape, so it takes the strongest ink and the heaviest weight, while **AND**, **CASE** and **NULL** sit inside a clause and read quieter, in a slate. Functions have an ink of their own too.


### 2026-12-09 · The SQL it amounts to (0.9.0)

The Inspector shows, read only, the SQL query that makes the step's table from its input (experiment 248).

### 2026-12-09 · The first rows by a number (0.8.0)

Keeps the first rows by a number in a column, the largest or the smallest, in the whole table or in each group, with
ties kept. Found as a gap when reproducing the chart gallery's top five and the largest in each group.

### 2026-12-08 · Cells that list several values (0.7.0)

A column whose cells each list several values, with a separator between them, can be chosen by one of those values: give the separator, and ticking one person keeps every row that names them, alone or with others.

A range ending on a day now includes a date and time on that day.

### 2026-12-04 · Run and view this table, first in Result (0.6.1)

**Run and view this table** is the first thing under Result, the same place on every step that makes a table.

### 2026-11-30 · A column of a wide file selects whole records (0.6.0)

On a wide file, the file's own columns can be chosen: ticking values of one, or a range on it (counties whose total is at least 150), keeps or leaves out whole records, every column of each, and what is kept is counted in records. The melt's key, which keeps some of the file's columns, is offered once as "which of its columns: ...".

### 2026-11-19 · Shown on a made-up example (0.5.0)

**Show me how it works**, in Configure…, steps through a made-up table checked row by row under the way of choosing you have picked: values to keep, values to leave out, or a range; a row with an empty cell is set aside by keeping values and kept by leaving one out, as this step does. Back, Step and Play; nothing moves where reduced motion
is asked for. Its last step is the table this step makes from the same rows. Experiment
[223](../experiments/223-a-table-step-shown-on-a-small-example.md).
