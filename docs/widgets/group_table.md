# Total within groups

_Created 2026-10-26 · Updated 2026-12-28_

**Addition, or a count.** It takes a table, keeps the key columns you name, and adds up the values
of every row that agrees on them, or counts those rows.

## What it does

32 sub-districts, each with a population and a death count, each belonging to one of three water
supply categories. Totalling within the supply category and the measure turns 64 rows into six:
the people and the deaths in each category. That six-row table is a contingency table, and it is
what the next steps turn into a two-by-two.


## Shares within groups

Tick **Add each group's share, %** and every group gets its share beside its count or total. Under
**Share within**, tick the columns whose groups each make 100%: a line list counted by classification
and by what was recorded, with the share within classification, shows how a classification's cases
divide. Tick none and each share is of the whole table.

The result has a column `statistic` naming each number, the count and the share, and the table view
shows them side by side. A share is held to one decimal place, so a classification can total 99.9 or
100.1. A share is offered with **Sum** and **Count rows**, which add up to a total, and not with a
minimum or a maximum. A share of a total that is unknown, because a group summed over an empty cell,
is unknown too.

## Every row, with its group's value beside it

Tick **Keep every row, with its group's value beside it** and the rows are not collapsed. Each keeps its own columns
and gains one more, named for what it holds, such as `mean of cases within region`. A chart can then show each row
against its group's mean. A group whose value is unknown, because it held an empty cell, gives its rows an empty cell.
It is not offered with shares, which are one per group.

## The SQL it amounts to

**Configure…** has an **As SQL** tab showing the query that makes this step's table in SQLite from its input, which is
named by its step. It is written from the settings as they stand in the dialog, so a column ticked changes the
`GROUP BY` before anything is applied. SQL's `SUM` skips an empty cell without saying, so where empty cells are not
excluded the query makes a group's total unknown when it holds one, as this step does. Not shown yet: shares, each row
beside its group, a wide file totalled by its columns, and a column read in its unit. A median is `MEDIAN`, which the
SQLite build Fieldwork uses has and SQLite on its own does not.

**Run it**, in that tab, runs the query here on this step's own tables and says whether what came back is the table the step itself made, cell for cell. It runs in the same SQLite build the **Query tables with SQL** step uses, and adds nothing to your workflow. Two implementations agreeing on this data is what it reports; it does not establish that either is right.

**Show me how it works** shows the same query over its made-up example, with the clause doing each step marked as the rows move.

The query is coloured by what each piece is: the words that open a clause — **SELECT**, **FROM**, **WHERE**, **GROUP BY** — in the strongest ink and the heaviest weight, since a query is read by its shape first; the other words SQL reserves in a quieter slate; your own column and table names, the text it compares against, numbers, and the comment lines the query carries. A keyword is bold as well as coloured and a name keeps its quotes, so nothing is told by colour alone.

## Seeing what this step did

After a run, **View this table** at the top of the Inspector opens the output. **Before** and
**After** switch between the table that came in and the one that went out, and After says how many
rows and columns there were before.

## What you connect

**records** — any table.

## How to use it

Connect a table, then open **Configure…**. The **Preview** shows the table your settings make, and
nothing changes until **Apply**.

| Setting | What it decides |
| --- | --- |
| **Key columns to keep** | The key columns that survive. Rows agreeing on all of them become one row. |
| **Aggregate** | Sum, Minimum, Maximum, Count rows, Mean or Median |
| **Column to total** | The table's value column, or a key column that holds numbers, such as one a rule computed. On a wide file, every column of numbers apart, or one of them. Named for the aggregate: **Column to take the mean of** with Mean |
| **Total what is present, excluding empty cells** | Off: a group holding an empty cell totals to nothing known. On: what was recorded is totalled, and the receipt and the write-up say so |
| **Add each group's share, %** | A share beside each count or total |
| **Share within** | The columns whose groups each make 100%. None ticked: the whole table |

### Why you name what is kept rather than what is dropped

Because files change. Name the columns you keep and a column added to the file later is simply
dropped, leaving you the same groups you had before. Name the columns you drop and that new column
silently becomes a grouping key, splitting your groups without telling you.

### Counting a line list

A line list has no count in it: Oswego's 75 people are a row each, with a Y or an N under every
food. Choose **Count rows** and each group holds how many rows agree, which is what a two-by-two
needs. Keep the exposure and the outcome and the four cells come out.

Count rows never reads the value, so a blank is still a row and the result's value is called
`rows`. **It counts rows, not people.** Import one value column from a line list: two value columns
give two rows per person, and each person then counts twice. The step cannot detect that.

### Adding, and what does not add

Adding counts gives you a count. Adding **rates** gives you a number with no referent — deaths per
1,000 in three sub-districts do not add up to deaths per 3,000 in one. This step cannot tell a
count from a rate, and will add up rates if asked.

**Mean** and **Median** summarise the values present in each group: an incubation period or a serial
interval is usually reported as a median. Neither is offered with a share, because neither adds up to a total.

### Totalling a column other than the value

A table holds one value column, and that is what is totalled unless you choose another. A key column holding
numbers can be chosen instead: the days from exposure to onset that a rule computed for every case, say, with
**Median** by outcome. Its blank cells are empty cells, as in the value column; a cell that is not a number stops the
run and names the row. The result carries no unit, because the unit the table declares is its value column's.

**Every column kept, one column chosen to total.** Keeping every other column makes each row its own group, and the
step still does one thing: the chosen column becomes the value the table hands on. Salmonella's map uses this. Each
Land arrives with its count of cases as a column brought from another table, and **Sum** of `cases` within `bula` and
`iso` makes that count what Join a table to the study area draws. Without a column chosen, keeping every column is
refused, because nothing would change.

## Reading what you get

One row per group, and a receipt stating which columns were kept, which were dropped, how many
rows collapsed into how many groups, and every group that held an empty cell. Where you group by one column, it is the key
of the rows, so a step that keeps the rows, such as **Relate a column from another table**,
gives one row per group too, and **Table** shows each group on one row.

## What it will not do

- **It will not treat an empty cell as a zero.** A group holding any empty value totals to
  **nothing known**, and is named in the receipt. This is the whole risk of the operation: summing
  over an empty cell gives a total that is too small by an amount nobody can state, and a stratum
  whose population was never recorded should come out *unknown* rather than *small*.
- **It will not check that the rows belong together.** You named the columns; it adds up what
  agrees on them. If you ask it to total a column of rates it will do that, and the number will
  mean nothing.
- **It will not group by everything.** That is a no-op, and it says so rather than handing back
  your table unchanged.

## Where it is used

The South London example: *Were deaths more common with one water supply than the other?* The MERS-CoV example: *How long from exposure to onset, and from onset to death?*.

## History

### 2026-12-28 · Methods no longer says each row was its own group (0.15.1)

**Fixed:** Where rows were totalled into fewer groups and no column was left out, **Methods** said *Each row was its own group*. It now says that only where no two rows were combined.

### 2026-12-28 · Methods says what was totalled, in sentences (0.15.0)

**Changed:** the line this step writes into **Methods** names the step, says the rows were totalled, counted or reduced
within which columns and into how many groups, and says which columns are not in the result. Empty cells, other units,
shares, blank names, names differing only in capitals or spaces, and rows kept each get a sentence of their own, where
before they were joined by semicolons.

### 2026-12-18 · The walkthrough's query can be scrolled by keyboard (0.14.1)

**Changed:** the query under **Show me how it works** carries a tab stop, a region role and a label, so it can be
reached and scrolled without a mouse, as the queries in the panel and in **As SQL** already could.

**Changed:** a step of the walk that makes no query says why and no longer draws an empty query box under the note.

### 2026-12-17 · The query moved into Configure…, as a tab (0.14.0)

**Changed:** **As SQL** is a tab of **Configure…** rather than a section of the Inspector, where a query with quoted
column names wrapped mid-identifier in a rail about 400 wide. It is written from the settings as they stand in the
dialog, so a change rewrites a clause before anything is applied, and the Inspector points at it.
**Added:** **Run it**, which runs the shown query here on this step's own tables and compares what comes back with the
table the step made, in the same SQLite build the **Query tables with SQL** step uses; and the same query in **Show me
how it works**, with the clause doing each step marked.
**Added:** the query is coloured by what each piece is, with a bold keyword and quoted names so that nothing is told by
colour alone.

**Changed, the same day:** the words that open a clause are told apart from the other reserved words. A clause word carries the query's shape, so it takes the strongest ink and the heaviest weight, while **AND**, **CASE** and **NULL** sit inside a clause and read quieter, in a slate. Functions have an ink of their own too.


### 2026-12-15 · A count beside each row named for what a row is (0.13.1)

**Fixed:** a count beside each row is named for what one row is, **visits within ward**, and the steps after it are
offered the count by that name before any run. One row counted reads *1 visit counted*.

### 2026-12-15 · The count's name kept and carried (0.13.0)

**Fixed:** a count of rows never takes the name of a column grouped by. When what a row is is said or changed, the steps
after it that read the count read the new name.

### 2026-12-14 · A count named for what it counts (0.13.0)

**Added:** a count of rows is named for what one row is, where Describe columns… on the table's source says it:
**visits**, not **rows**. Where nobody has said it, the count reads **rows** and the step's receipt says so.

**Added:** a count, and a sum, least or greatest of one, stays a count, so a Map shading it on areas says
**A count shaded on areas**. A mean, median or share does not.

### 2026-12-11 · The note on empty cells reaches the evidence (0.12.2)

**Fixed:** when empty cells are left out of a total, the note saying so is now in the step's evidence as well as
in the write-up.

### 2026-12-10 · A median as SQL (0.12.1)

**As SQL** shows a median as `MEDIAN`; it had said SQLite has none, which is not true of the build Fieldwork uses.

### 2026-12-09 · The SQL it amounts to (0.12.0)

The Inspector shows, read only, the SQL query that makes the step's table from its input, for a total, count, mean,
minimum or maximum by groups (experiment 248).

### 2026-12-09 · A group's value beside each record of a wide file (0.11.0)

**Fixed:** on a wide file, putting each group's value beside every row split each record into one per column. Each
column totalled now gets its group's value as a new column of the record, such as **mean of cases within region**.
A count, or a key column totalled, is one column per record, counted over the records. Totalled over all rows, or
by the file's column names, each record gets its value; two records with the same keys each get theirs.

### 2026-12-09 · A wide file's own columns (0.11.0)

**Fixed:** on a wide file, Configure… offered the column Fieldwork makes to hold the file's column names, as a key column
to keep and as the column to total, and not the file's own columns of numbers. It now offers the file's columns. Each
column of numbers can be totalled alone; the first choice totals every one apart, as before. The column picker is named
for the aggregate, such as **Column to take the mean of**.

### 2026-12-09 · Every row, with its group's value beside it (0.11.0)

Can keep every row with its group's sum, count, mean, median, minimum or maximum beside it. Found as a gap when
reproducing the chart gallery's difference from the mean.

### 2026-12-08 · A column with its unit (0.10.0)

A column whose unit was accepted in **Describe columns** is totalled from cells such as `4 hours`. A value in another
unit is not read: its group totals to nothing known, and the sentence counts those values by their unit.

### 2026-12-08 · One row per group, declared (0.10.0)

A count of tasks by bucket, related to the countries table allowing for spelling, was shown in Table with its counts
spread across columns headed *matched exactly*, *matched allowing for spelling (0.99)* and *decided*. A total by one
column now names that column as the key of its rows, and Table shows one row per bucket with its code and how its name
matched. A total by several columns names no key, because Chart would read a column of two values among them, such as
sex, as a paired design. A key the input's rows had, such as a task number, is no longer carried onto the groups.

### 2026-12-04 · Run and view this table, first in Result (0.9.1)

**Run and view this table** is the first thing under Result, the same place on every step that makes a table.

### 2026-12-01 · Numbered groups in order (0.9.0)

Where every value of a grouping column starts with a number, as age groups and years do, the groups are listed in
the order of those numbers; any other column keeps the order its values first appeared in.

### 2026-11-30 · A count says what it counts (0.8.0)

**Count rows** on a table that says what its rows are counts them by name: on Find literature's works, the count is a
column called **works**, in works, and a Chart of it reads *works by year*. Other tables count rows, as before. The
review of 0.209 also changed this step: a wide file's records are counted whole, including one missing a column; two
records sharing every kept key are added up rather than refused; shares are taken within each of a wide file's columns.

### 2026-11-29 · The Before pane counts records (0.7.1)

Configure…'s Before pane says how many records come in, where it counted the stored rows of a wide file.
Grouped by its subject, a wide file's columns are each totalled on their own, where they were added into one
number, and a count counts records.

### 2026-11-22 · What the keys hide, said (0.7.0)

Rows whose key was blank were totalled as a group with nothing to
name it, and "South" and "south" were totalled apart without a word. Both are now said in the step's sentence of what
it did, and nothing is merged or dropped: which spellings are one place is yours to say.

### 2026-11-19 · Shown on a made-up example (0.6.0)

**Show me how it works**, in Configure…, steps through five made-up rows gathered into two regions under the summary you have chosen; a group with an empty cell has an unknown total unless empty cells are left out, and a count of rows counts the empty one. Back, Step and Play; nothing moves where reduced motion
is asked for. Its last step is the table this step makes from the same rows. Experiment
[223](../experiments/223-a-table-step-shown-on-a-small-example.md).
