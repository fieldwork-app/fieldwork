# Append rows

_Created 2026-11-03 · Updated 2026-12-18_

**A summary step.** It stacks the rows of two or more tables, one after another, as pandas `concat` does.

## What it does

Two or more tables become one, with every row of each, in the order of the ports. Columns are lined up by name, or
as you line them up under **Columns**. A column some tables lack is empty on their rows, and the run says which
column, which table and how many rows, because empty there means the question was not asked.

## What you connect

| Port | What goes there |
| --- | --- |
| **records** | the first table, whose rows come first |
| **records_2** | the second table, whose rows follow |
| **records_3**, ... | each further table, added with **＋ Add a table** in Configure… |

## How to use it

Connect the tables, then open **Configure…**. The **Preview** shows the stacked table your settings make, and nothing
changes until **Apply**.

| Setting | What it decides |
| --- | --- |
| **Name the source of each row** | Adds a column holding a label for each table's rows |
| **Column naming the source** | That column's name, `source` unless you change it |
| **＋ Add a table** and **Remove the last table** | How many tables it stacks: one port each, two at least |
| **Label for rows of** each table | What that column holds on that table's rows |
| **The labels are numbers**, and **Their unit** | Says the labels are numbers, such as a lag in weeks, so a chart places them as numbers and titles its axis with the unit |
| **Create a new primary key** | Adds a column numbering every row 1 to N, and makes it the primary key |

### Columns

Once the workflow has run, **Columns** shows one row per column of the stacked table, and for each table the column
that fills it, or *none*: that table's rows are then empty there.

- **A table's own name for a column.** Choose its column in that table's box, and it is stacked under the row's name.
  DR Congo's census names its provinces `province`; the population models name theirs `name`. Stacked as they are,
  the census rows would have no `name`. Choose `province` under `name` in the census's box.
- **Rename a stacked column** in its first box: every table's column in that row takes the new name.
- **Start again from what the tables hold** clears every choice made here, back to what is lined up without asking.
- **A suggestion** appears where a table lacks a column and one of its own seems to hold the same names: how many of
  its names are in that column of the other tables is shown beside it.
- **Lined up without asking** where every one of its names is there: the grid and the run say which column went
  under which, and any of it can be changed. Where only some match, the step asks.

Below, **Before** shows each table as read, with where each column goes, and **After** the stacked table.

A table holding the same names as the others under a column of its own stops the step, naming the column to stack
it under. The name most of the tables use is the one offered, whatever the order of the inputs: three tables naming
their areas `name` and one naming them `province` are lined up under `name`.

### When the old keys would repeat

Each table's own `id` is unique, but two tables stacked can share an `id`. Where both declare the same primary
key, the stacked table's key is:

| Options on | Primary key | Also unique |
| --- | --- | --- |
| Neither | the old key; any repeat is a Data quality finding | |
| Source named | source with the old key | |
| New key | the new key | |
| Source named and new key | the new key | source with the old key |

The old key column is always kept.

The Salmonella example stacks 32 cases, selected from the complete file, on the 81 matched panel controls from
the second file, so the two-by-two can compare them.

### Many tables, one step

Five models, one per lag, are five tables. One Append rows stacks them all: add a port for each with **＋ Add a
table**, rather than chaining four steps. The Brazil dengue example stacks five Regression tables this way and
labels each table's rows with its lag, `0`, `2`, `4`, `6` and `8`.

**The labels are numbers** only when you say so. Nothing is read off the labels. A label that is not a number, such
as `2 weeks`, is a data quality finding naming its rows, and the rows are kept. A chart cannot place those on a
numeric axis.

An estimate's interval, declared by Regression, survives the stacking when every table declares it the same way, so
**Chart** can draw each estimate with its interval.

## As SQL

**Configure…** has an **As SQL** tab showing the query that makes this step's table in SQLite from its inputs, each
named by its step: their rows one after another, `UNION ALL`, each table's columns lined up as this step lines them up.
A column a table has not got is empty on its rows. It is written from the settings as they stand in the dialog.

**Run it**, in that tab, runs the query here on this step's own tables and says whether what came back is the table the step itself made, cell for cell. It runs in the same SQLite build the **Query tables with SQL** step uses, and adds nothing to your workflow. Two implementations agreeing on this data is what it reports; it does not establish that either is right. Where two of the steps feeding this one have the same name, the query still reads
correctly but cannot be run here, and the tab says so.

**Show me how it works** shows the same query over its made-up example, with the clause doing each step marked as the rows move.

The query is coloured by what each piece is: the words that open a clause — **SELECT**, **FROM**, **WHERE**, **GROUP BY** — in the strongest ink and the heaviest weight, since a query is read by its shape first; the other words SQL reserves in a quieter slate; your own column and table names, the text it compares against, numbers, and the comment lines the query carries. A keyword is bold as well as coloured and a name keeps its quotes, so nothing is told by colour alone.

## What it will not do

- Stack tables whose units differ. Counts of people under counts of houses measure different things, and one column
  cannot mean both.
- Stack value columns named differently until you choose one name for them under **Value column** in **Configure…**.
  Choose one only if they are the same quantity: a census's *total* and a model's *population* are.
- Stack a table whose names are held under another column than the others', until you line it up.
- Use a source column name any table already has, or one label for two tables.
- Check that the two tables were collected the same way. Two surveys with different questions stack without
  complaint if their value column has one name.
- Find a primary key repeated across the tables.
- Read a label as a number unless you say the labels are numbers.

## History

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


### 2026-12-10 · The SQL it amounts to (0.9.0)

The Inspector shows, read only, the SQL query that makes the step's table from its inputs (experiment 248).

**Fixed, 2026-12-11 (PR #42's review):** **As SQL** no longer keeps a column stacked under another name under its own
name too.

### 2026-12-09 · Wide files stack as wide (0.8.0)

**Fixed:** two wide files stacked gave a long table, and every step after read it as one. The stack is now wide, one
record per row of each file.

**Changed:** **Columns** lists each file's own columns, its columns of numbers among them, so a column named `n_cases` in
one file can be stacked under `cases` from another. **Create a new primary key** numbers each record once.

**Fixed:** two wide files with the same keys and different columns, such as cases and deaths in one and population
in the other, were read back as one record. Each record now has every column of the stack, a blank where its file
had none, so the records stay apart.

### 2026-12-04 · Run and view this table, first in Result (0.7.2)

**Run and view this table** is the first thing under Result, the same place on every step that makes a table.

### 2026-11-29 · Each table shown as it was read (0.7.1)

Configure…'s Before pane draws each table wide where its file was, with its records counted, and names the
columns stacked under another name above it.

### 2026-11-29 · One name for every value column (0.7.0)

Tabular data now names a wide file's value after its own column, so a census arrives as *total* beside models'
*population*. **Value column**, in **Configure…**, stacks them under one name. The units are still compared.

### 2026-11-24 · The years you are stacking are said (0.6.0)

Stack a 2025 model under a 2022 census and the step now says so: *three years apart*. Each table's period is carried
on the result, one per source, named the way the source column names each row.

The **widest** gap is the one reported.

Where no table says anything about its period, the step says nothing. Where some do and others do not, the silent ones are named.

### 2026-11-23 · One column under two names (0.5.1)

Where the other tables hold the same names in two columns, as Botswana's population models do in **id** and **name**, a
table's one column of names now fills both. It was moved under one and lost from the other, so Botswana's census had no
**id** and the step stopped, asking for it.

### 2026-11-22 · Columns whose values match (0.5.0)

Configure… now lists,
for each table after the first, its columns whose values match a column of the first table under another name, with
how many values they share, ignoring capitals, punctuation and spacing. **Stack under** puts the one under the other's
name. The line-up made without asking, where every name matches, is unchanged.

### 2026-11-19 · Shown on a made-up example (0.3.0)

**Show me how it works**, in Configure…, steps through two made-up tables stacked, one lacking a column the other has, so its rows are empty there, not zero, and a district appearing once from each; with rows naming their table if you have chosen that. Back, Step and Play; nothing moves where reduced motion
is asked for. Its last step is the table this step makes from the same rows. Experiment
[223](../experiments/223-a-table-step-shown-on-a-small-example.md).

### 2026-11-19 · The example's own names (0.3.1)

Show me how it works follows the choice to name each row's table and uses the example's own column and labels, not the person's.

### 2026-11-20 · Columns lined up in a grid (0.4.0)

Under **Columns**, one row per column of the stacked table, and for each table the column that fills it, or none. A
stacked column can be renamed, for every table at once, and a table's own column can be stacked under another's name:
DR Congo's census names its provinces in "province", the population models in "name". Below it, each table as read,
with where each column goes; the stacked table follows. A table holding the others' names under another column
is refused, naming the column to stack it under, where it had been stacked with its names in a column of their own and
every later step found none; one whose every name matches is lined up without asking, and said. A table whose value
column or unit differs is named, with where to change it; "persons" and "people" are one unit.
