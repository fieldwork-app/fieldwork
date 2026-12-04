# Total within groups

_Created 2026-10-26 · Updated 2026-12-01_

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
| **Column to total** | The table's value column, or a key column that holds numbers, such as one a rule computed |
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
rows collapsed into how many groups, and every group that held an empty cell.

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

## What this does not establish

That a share is the measure you need. A share of rows is not a rate: it has no denominator of
people unless each row is one person.

## How it was checked

Validation Lab check **29**, `29-group-table-vs-pandas.ipynb`, against a pandas groupby. All six
totals of the Snow contingency table agree exactly — they are integer counts, so the tolerance is
zero rather than small.

The empty cell is the case worth checking, and **pandas has no option for the rule this widget
states**. `min_count=1` reads like it and is the first thing anyone writes: it bounds how many
values must be *present*, not whether any are *absent*, so on eleven numbers and one empty cell it
returns the eleven. On this data that is 147,945 people instead of nothing known — short by the one
sub-district nobody recorded. The comparison that does hold is a per-group `sum(skipna=False)`.

Validation Lab check **39**, `39-group-shares-vs-pandas.ipynb`, recomputes the shares with pandas on
the same table: each company's share of the people and of the deaths, a count's share of all, and one
emptied cell. Every number agrees exactly, in CPython and in the browser kernel.

What no check can verify is the protection that matters most here: summing is the only operation
offered, because this step cannot tell a count from a rate.

## History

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

Found by the stress tests of the table operations. Rows whose key was blank were totalled as a group with nothing to
name it, and "South" and "south" were totalled apart without a word. Both are now said in the step's sentence of what
it did, and nothing is merged or dropped: which spellings are one place is yours to say.

### 2026-11-19 · Shown on a made-up example (0.6.0)

**Show me how it works**, in Configure…, steps through five made-up rows gathered into two regions under the summary you have chosen; a group with an empty cell has an unknown total unless empty cells are left out, and a count of rows counts the empty one. Back, Step and Play; nothing moves where reduced motion
is asked for. Its last step is the table this step makes from the same rows. Experiment
[223](../experiments/223-a-table-step-shown-on-a-small-example.md).
