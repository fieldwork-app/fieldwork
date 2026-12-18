# Relate a column from another table

_Created 2026-10-26 · Updated 2026-12-18_

**A join, narrowly.** It takes two tables that name the same subjects, and brings a *category* from the
second one onto the rows of the first.

## What it does

Two tables often describe the same subjects and carry different things about them. John Snow's
Table VIII gives each of 32 South London sub-districts its population and its cholera deaths;
his Table XII gives each of the same 32 sub-districts the company that supplied its water. Neither
table alone can answer *how many people died in the sub-districts supplied by one company*.

Relating Table XII's `water_supply` onto Table VIII gives every row a supply category. Nothing is
added up yet; that is the next step.

## What you connect

| Port | What goes there |
| --- | --- |
| **records** | the table being added to |
| **related** | the table being read from |

Both are tables, or point layers read as tables: each point a row of its attributes, without its location. The order
matters: the first keeps its rows and gains a column, the second is only read. **One table can go into both**, to relate
its rows to each other: Hagelloch's cases, each matched on `infector` to its infector's `case_ID`.

## How to use it

The step's panel holds four things: its **Label**, its two **Inputs** (*Table being added to* and *Table read from*), one
sentence saying what it will do, and **Configure…**. After a run it says, in one line, how many rows related and which
were dropped. Under that, **Manual**, **Evidence** and **Version**, then **Duplicate** and **Remove**.

**Configure…** opens the step's dialog, where everything is set. It has three parts, top to bottom:

- **Settings**, below;
- **Preview**: the join these settings would make, before anything is applied;
- **Decisions**: what happens to rows that did not match, which the step will not choose for you.

Nothing changes the workflow until **Apply**. **Cancel**, **×** and the Escape key leave the step as it was; if you
have changed something, the dialog asks before discarding it.

| Setting | What it decides |
| --- | --- |
| **Matched on, in the first table** | the column holding the names or codes, such as `sub_district` |
| **The same, in the second table** | the second table's column for them; the column of the same name where there is one. A line list's `Residential District` against a population's `district` |
| **And also matched on** | more shared columns, where one column does not identify a subject: a monitor's reading is one row per `site` **and** `date`. A row relates only where every chosen column agrees |
| **Bring across** | the second table's column to add, such as `water_supply`, or its **value column**, such as a monitor's reading in ppb or a district's census population, which arrives as written and **as a number**, with its unit, so **Rate with a denominator** can divide by it |
| **Bring it in as** | the name the brought column is written under. Needed where the first table already has a column of that name, as when a table is related to itself: `date_of_prodrome` brought in as `infector_prodrome`. Left empty, the column keeps its own name |
| **And also bring** | more of the second table's columns, from the same matched row, each under its own name: a country's `iso3` and `iso2` in one step. From a table read wide, its other columns too, each a number: `male` and `female` beside `total`. A key whose rows disagree on one of them stops the step, naming the column, unless **Keep one row per match** is chosen. A row kept unmatched carries the category you name in the first column brought and nothing in the others |
| **Where a key matches several rows** | *Stop, and say which key*, as before; or *keep one row per match*: the row is repeated once for each, and the step says how many keys matched several rows and how many rows that added. MERS's cases related to their recorded sources: SK_39 becomes three rows |
| **Compare keys** | folding punctuation and case; exactly after trimming; or allowing for spelling, and dropping words |
| **A date within a period** | optional; see below |
| **Shifts, in days** | optional; see below |

### Compare keys

Two sources spell names differently. Folding punctuation and case is the default, and the choice is recorded in the
evidence.

Tighten it to **exactly** when a punctuation difference means two different subjects. Loosen it
when it means one subject written twice.

**Allowing for spelling, and dropping words.** Sources also differ by more than punctuation. A line list writes
"Bo District" where the boundaries write "Bo", and "Falaba District" where they write "Fabala". With this chosen:

- **Words to drop** are taken out of both columns before comparing, as whole words: `District` takes "Bo District"
  to "bo", and leaves "Districtville" alone. Separate several with commas.
- **Spelling allowed** is the similarity a name must reach to match one spelled differently: 0.88 to start, from
  0.5 to 1. Higher allows fewer differences; 1 allows none. It is Jaro-Winkler, as Deduplicate records uses.

Each name is matched once. The preview lists every name, how it was compared, what it matched and how: **matched
exactly**, **matched allowing for spelling** with its score, **ambiguous** where two names are as close, or **not
found**. An ambiguous name is listed under **Decisions** with its candidates: choose one, or none. A name not found,
such as a former name (*Burma* for *Myanmar*), can be matched by hand under **Names not found**: choose the name, type
or pick the value it means, and **Match**. A name not found and not matched, or left undecided, is an unmatched row,
decided as any is.

The result gains a column saying how each row matched, such as `Residential District match`. You can bring the second
table's own column across, such as `district`, to have its spelling on every row.

Check the spelling matches in the preview. A close spelling is not always the same place: "Fabala" is Falaba because
the boundaries hold no other district like it, which you can see and the step cannot.

### The preview

The dialog's **Preview** shows three things, and they change together as you choose:

1. **The shape of the join** — a bar of the keys only in the first table, in both, and only in the
   second. Keys, not rows: a table here holds several rows per subject, so counting rows would say
   that nine unmatched sub-districts are eighteen unmatched things.
2. **The effect on each numeric variable** — what each one totals over the whole table, over the
   rows that matched, and the share retained. Read this before anything else; see below.
3. **The Methods note** this step will machine, and a **preview of the table** that will travel on, with the key
   columns marked **Matched on** and the column added **Brought across**, as in **View this table**.

Then **Apply**. Nothing is written until you press it.

### What the shares are telling you

If two variables keep different shares, the rows that did not match are **not a random sample** of
what you are measuring. On Snow's Table VIII against the published boundaries, 68.2% of population
is retained against 61.2% of deaths — so a mortality rate computed on the matched rows comes out at
**89.6% of its value over the whole table**, 2.787 per 1000 against 3.109.

That multiplier is arithmetic and not an estimate: a rate of one variable over another is
multiplied by exactly the ratio of their retained shares. It runs backwards too. If the figure you
expected and the figure you are looking at differ by that ratio, you are looking at a number
produced by a join you did not intend — and the shares say which one.

Had both variables kept the same share, the exclusion would cost precision and leave the estimate
alone.

### The rows that did not match

Where any key of the first table has no row in the second, **the step will not run until you say
what to do**, under **Decisions** in the dialog. No choice is ticked to begin with: the
answers give different totals and the result cannot be read for which one you got, so nothing here
chooses for you.

| Choice | What you get |
| --- | --- |
| **Drop them** | only the matched rows, and the totals the shares describe |
| **Keep them under a category I name** | every row, and the totals of the whole first table |
| **Keep them with the value left empty** | every row, the brought cell empty; a column of numbers stays numbers |

Keeping needs a name, and it has to be yours — nothing here will invent a stratum the data never
measured, and a name already used by the second table is refused so that unmeasured rows cannot
join a measured group.

**A name that is a number is written as that number**, and the column stays a number, so it can be added up. Use one
only where no match means none. Hagelloch's cases, counted by `infector` and related back on `case_ID`: the 126
children nobody names as infector infected no one recorded, so they are kept as `0`, and 188 rows add up to 184. A
word, such as `none recorded`, keeps the column a category.

Your decision is stored with a signature of the gap it was made about. Edit either table, or change
how keys are compared, and the decision lapses rather than riding on data it was not made about.

### Why it brings a category and not a number

A table in this application is **long**: it has key columns, which hold labels, and one value
column, which holds numbers. A water supply company is a label, so it can only arrive as a key
column — and a key column lands on every row, which is why **the row count does not change.**

Bringing *numbers* across would mean adding rows instead, and that is a different operation with a
different way of going wrong: two tables can disagree about the same measure. It is not built.

## As SQL

**Configure…** has an **As SQL** tab showing the query that makes this step's table in SQLite from its two inputs, each
named by its step: a `JOIN` on the keys, compared as this step compares them. Rows with no match are dropped by a `JOIN`,
or kept by a `LEFT JOIN` under the name you gave or with the column empty. It is written from the settings as they stand
in the dialog, so changing the decision about unmatched rows rewrites the join before anything is applied. SQLite's
`LOWER` changes A to Z only, so where a key holds another capital letter, such as É, or a tab, the tab says no query is
shown. A date within a period and names allowing for spelling have no query yet.

**Run it**, in that tab, runs the query here on this step's own tables and says whether what came back is the table the step itself made, cell for cell. It runs in the same SQLite build the **Query tables with SQL** step uses, and adds nothing to your workflow. Two implementations agreeing on this data is what it reports; it does not establish that either is right.

**Show me how it works** shows the same query over its made-up example, with the clause doing each step marked as the rows move.

The query is coloured by what each piece is: the words that open a clause — **SELECT**, **FROM**, **WHERE**, **GROUP BY** — in the strongest ink and the heaviest weight, since a query is read by its shape first; the other words SQL reserves in a quieter slate; your own column and table names, the text it compares against, numbers, and the comment lines the query carries. A keyword is bold as well as coloured and a name keeps its quotes, so nothing is told by colour alone.

## A date within a period, and a lag

Some tables do not share a date. Weekly cases have a week; a satellite product has an 8-day period with a start and
an end. **Match a date within a period** relates each row to the row of the second table whose start and end hold
its date, alongside the columns matched on as usual (the municipality, say).

| Setting | What it decides |
| --- | --- |
| **Date, in the first table** | the date to place, such as `data_iniSE`, the Sunday a week starts |
| **Period start** and **Period end**, in the second | the span each row of the second table covers |
| **Shifts, in days** | **+ Add a shift**, then the days added to the date before it is placed: **+3** takes a week's Sunday to its Wednesday, and a lag of *k* weeks is 7*k* days fewer, so a 2-week lag from the Wednesday is **−11** |

The result keeps the shifted date and the matched period's start on every row, so each match can be checked. A
date that falls inside two periods of the second table, such as two satellites' rows for one period, is refused
by name: keep one row per period first. A date in no period is a row with no match, decided as any other.

**Several shifts in one step.** Add two or more shifts and the column is brought once per shift, each as a column of
its own named by the shift: `LST_Day_1km_-11d`, `LST_Day_1km_-25d`. Every row is kept. A row with no value at a shift
has that column left empty, and the preview and the run count the empties per shift. So there is no decision about
unmatched rows to make: nothing is dropped. Several shifts need a date within a period, each a whole number of days,
none listed twice. There is no limit on how many.

**A table can be related to itself, shifted.** Rainfall two weeks before each case week is the weekly table's own
rainfall, 14 days earlier: choose the week's start as the date, the period's start and its end. The first table
already has that column, so the matched week is written as `data_iniSE_matched` and the first table's own date is
kept. A second shift on a table that already holds one is written as `data_iniSE_shifted_2`, beside the first.

**A decision about unmatched rows is kept as a short digest** of the rows it was made about, so it lapses when they
change. A decision saved before 0.41.0 still holds.

## Reading what you get

The same table with one more column, and, on the step after a run, one line saying **what the join did**: for
example *4 of 6 rows related; 2 dropped, with no district in supply.csv: Charlie.*

Read the dropped count first. A row that found no match is **absent from the table that travels
on**, so the result is internally consistent whether it holds all of your rows or two thirds of
them. The line names the keys that did not match, so you can go and look at the second table
rather than only know that something is missing. Where nothing was dropped it says so, because
"none" is the claim you need and a zero is easy to pass over. With several shifts, the line counts
the empty rows per shift instead.

**View this table** repeats the column origins above each column heading, so a wide
related table says which half of the row came from where. It also marks the join's own columns:
each key column **Matched on**, tinted, in every *Before* and in *After*, and the column added
**Brought across** in *After*.

### The Methods note

This step machines a note for the **Methods** section of a write-up: what was brought from where,
on what key, compared how, how many keys appeared in both tables, and — where rows were
excluded — which keys those were and what share of each variable survived. A join is a thing you
did to the data, and the count of what it excluded is Methods prose in an epidemiology paper rather
than a limitation.

The dialog's preview shows the note each choice would produce, so you can read the sentence before
applying it. The run records it in the evidence.

## What it will not do

- **It will not choose between two answers.** If the second table gives one key two different
  values of the column being brought across, this refuses and names the key. Taking the first
  would produce a grouping that is wrong in a way no total reveals, and the ambiguity is usually
  telling you the key does not identify what you think it identifies.
- **It will not invent a category.** A key the second table has no row for is **reported by name**
  and those rows are dropped. Filling in "unknown" would put a stratum in your table that nobody
  measured.
- **It will not match approximately unless you ask.** Keys are compared exactly after trimming, or with
  punctuation and case folded, unless you choose **allowing for spelling** (see **Compare keys**). Even then it
  will not choose between two names equally close: you do.
- **It will not allow for spelling on a date within a period.** Choose one or the other.
- **It will not tell you the two tables describe the same subjects.** That is your judgement. The
  widget checks that the keys line up, not that they mean the same thing.

## Where it is used

The South London example: *Were deaths more common with one water supply than the other?* The NYC example: *Did the satellite
see the city's NO₂?*, which matches satellite and ground readings on `site` and `date` together and
brings the ground reading, the second table's value, across.

## History

### 2026-12-18 · The walkthrough's query can be scrolled by keyboard (0.21.1)

**Changed:** the query under **Show me how it works** carries a tab stop, a region role and a label, so it can be
reached and scrolled without a mouse, as the queries in the panel and in **As SQL** already could.

**Changed:** a step of the walk that makes no query says why and no longer draws an empty query box under the note.

### 2026-12-15 · The preview counts records (0.20.2)

**Fixed:** the preview counts the records of the table the next step reads. A table read wide said its rows as
stored, 6 for two counties with three columns each; it now says 2 records.

### 2026-12-14 · A count brought stays a count (0.20.2)

**Changed:** a count brought from the second table stays a count, so a Map shading it on areas says so.

### 2026-12-13 · Each record's own columns

**Fixed:** a second table read wide that holds a subject twice brings each record's columns together. Two records for
district A, cases 10 with population 100 and cases 20 with population 200, came back as four rows, two of them
mixes the file never held.

### 2026-12-12 · And also bring takes a wide table's columns (0.20.1)

**Fixed:** a second table read wide offered its columns to **Bring across** and none to **And also bring**, so a second
column of numbers took a second Relate. Its other columns are offered now, and each comes across as a number in the
table's unit.

### 2026-12-10 · The SQL it amounts to (0.20.0)

The Inspector shows, read only, the SQL query that makes the step's table from its two inputs (experiment 248).

**Fixed, 2026-12-11 (PR #42's review):** bringing more columns from a key whose only rows have an empty value no
longer stops the run; the receipt says rows kept with the value empty as such; and **As SQL** is right where the column
is brought under a name the second table already has, or kept under a category that looks like a number.

### 2026-12-17 · The query moved into Configure…, as a tab (0.21.0)

**Changed:** **As SQL** is a tab of **Configure…** rather than a section of the Inspector. **Added:** **Run it**, which
runs the shown query here on this step's own tables and compares what comes back with the table the step made; the same
query in **Show me how it works**, with the clause doing each step marked; and colour, by what each piece is — the words that open a clause in the strongest ink and the heaviest weight, the other reserved words quieter, and functions in an ink of their own.

### 2026-12-10 · An empty value is a row; keep unmatched rows with the value left empty (0.19.0)

**Fixed:** a row of the second table whose value is empty was counted as no row, and the join asked for a decision
about a key the second table holds. It is now matched, and brings an empty cell.

**Added:** a third choice under Decisions, **Keep them with the value left empty**. Every row stays and the brought
cell is empty. A column of numbers stays a column of numbers, so a rule after the join can still use it.

**Fixed:** a column the second table declares a number, other than its value, is brought as a number with its unit.
A shift the rules worked out in millimetres arrived as text.

### 2026-12-09 · A wide file's columns offered before a run (0.18.2)

In the Brazil example, the population was selected and totalled from a file read wide, then brought beside the cases.
Before the workflow had run, **Bring across** offered `variable` and `value`, the names Fieldwork gives a wide file's
columns once it is read, and not the file's own `pop`. The columns are now read from the file's settings, through the
steps between it and Relate, so `pop` is offered before a run, whether or not the file's rows are kept in the project.

### 2026-12-09 · No made-up column to match on (0.18.1)

**Fixed:** on a wide file, the match lists offered the column Fieldwork makes to hold the file's column names. They now
list the file's own columns.

### 2026-12-08 · Several columns from the same row (0.18.0)

**And also bring** brings more of the second table's columns from the same matched row, each under its own name, so a country's iso3 and iso2 take one step, not two.

### 2026-12-08 · A name not found, matched by hand (0.17.0)

Allowing for spelling, a name that no value of the second table comes close to, such as a former name, can be matched by hand under **Names not found**: choose the name, type or pick the value it means, and **Match**. A value the second table does not hold is refused.

### 2026-12-04 · Each shift planned once (0.16.1)

With several shifts, every change in the dialog planned every shift again. A shift already planned for the same two
tables and settings is now read back, and only a new one is planned.

**Run and view this table** is the first thing under Result, the same place on every step that makes a table.

### 2026-11-30 · A wide file's column, brought by its name (0.16.0)

From a wide second table, Bring across offers the file's own columns and brings the one chosen by its name, once per row; it offered only the value, a mix of every column, and matching on the subject found one row per column. The melt's key and the bare value are no longer offered there, and a column the file does not have is refused naming the ones it has.

### 2026-11-24 · Show me how keeps the rows it has matched (0.15.0)

When a key is found twice and you have chosen to stop, the walkthrough said *"the step will stop once every row is
checked"* — and emptied the result beside it at the same moment.

The rows now stay while the walk goes on, because the step really does go on matching them, with a line underneath:
**None of this will be passed on.** The last step is unchanged: no table, nothing passed on.

### 2026-11-22 · Keys proposed from their values, and an empty cell is one of a key's values (0.14.0)

It matched a column only by its name.
Now, with nothing chosen to match on, Configure… proposes the pair of columns whose values link most, one from each
table, after the same folding the match uses: "LGA" in one table and "lga_name" in the other, where both name the same
places. It says how many keys the pair links, and the choice stays yours. Every other pair sharing values is listed beside it, with the counts, and **Match on these** chooses one. Where no pair links anything and one column
holds codes, such as P-codes, while the other holds names, it says so: relating them needs a table that holds both.

Where the second table held North twice, once with 4 and once with an empty cell, North was related as 4: a choice nobody made. The empty cell now counts as one of North's values, so
the step stops as it does for any key with two values, and says "4" and an empty cell. A key whose only values are
empty still brings nothing.

### 2026-11-20 · What each table holds, when nothing matches (0.13.2)

When no key of the first table appears in the second, the message names both columns and shows a few keys from each,
so two kinds of key are seen side by side: DR Congo's 1984 regions beside today's provinces.

### 2026-11-19 · The example's own names (0.13.1)

Show me how it works follows the choice to keep unmatched rows and writes the example's own name, "Not known", not the person's, which is about their data.

### 2026-11-19 · Shown on a made-up example (0.13.0)

**Show me how it works**, in Configure…, steps through a join of two made-up tables, with the choices made in the
dialog and not yet applied: a plain match, a name with a full stop in one table and not the other, a name the second
table does not have, a name it has twice, and a name only the second table has. Back, Step and Play; nothing moves
where reduced motion is asked for. Its last step is the table this step makes from the same rows, or the words it
stops with. Experiment [223](../experiments/223-a-table-step-shown-on-a-small-example.md).
