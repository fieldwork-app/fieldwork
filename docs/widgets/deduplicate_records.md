# Deduplicate records

_Created 2026-10-21 · Updated 2026-12-11_

**A comparison.** It finds records that are the same thing entered more than once: rows of one table, such as the
works a literature search returns, or points from two or more sources that are the same place. It merges the pairs
that agree, and gives you the pairs it is unsure about.

## What it does

**The records are** sets which form it takes: **Points, in two or more sources**, described first, or **Rows of one
table**, described after.

Two sources over one study area draw the same hospital twice. A count of facilities is then wrong
by however many of those there are, and no amount of care downstream fixes it, because nothing
downstream knows which records were the same place.

This compares records **across** sources and asks two questions of every pair it considers:

- **Do the names agree?** Either exactly, after normalising, or by similarity.
- **Are they in the same place?** Within a distance you set.

Each question that answers yes is worth one point. A pair scoring two merges on its own. A pair
scoring one **waits for you**, because the two questions disagree and that is a judgement rather
than a calculation. A pair scoring none was never a candidate.

## Rows of one table

Choose **Rows of one table** under **The records are**. The widget then takes one table and compares rows that
share the columns identifying a row, by default the table's declared primary key. These are the rows Data
quality reports as repeating a key.

| Pair | What happens |
| --- | --- |
| Identical on every compared column | One record entered twice: the later row is left out on its own |
| Any compared column differs | Waits for you. Choose **Two records**, or **Same record** and which row to keep |

**Match those columns** chooses how the identifying columns are matched: *Exactly as written*, or *Setting aside
case and punctuation*, so "COVID-19 in prisons: a review" and "Covid 19 in Prisons. A Review" are compared. A row with
nothing in any identifying column is not compared: an empty title is not a shared one. The receipt counts those rows.

The rows left out are named in the receipt, and the input table is not changed. A row is never dropped because
it came second: keeping the first row of a pair that disagrees would silently delete a case.

## What you connect

For **Rows of one table**: one table, such as Find literature's works.

For **Points, in two or more sources**: two or more **point** layers, each from a different source. One layer has
nothing to compare with, so two is the floor rather than the shape; use **Add point input** for a third and a fourth.

## How to use it

The step's panel holds its **Label**, its **Inputs**, one sentence saying what it compares, and **Configure…**. After a
run, **Result** says in one line how many records came in, were merged away and came out, and how many pairs wait for
your review. Under that, **Manual**, **Evidence** and **Version**, then **Duplicate** and **Remove**.

**Configure…** opens the step's dialog, where every setting is. **The records are** chooses *Points, in two or more
sources* or *Rows of one table*; the settings below follow it. After a run, **Preview** shows the last run in two
tables: the pairs considered, compared, matched, in review, awaiting you and not a match, each as a share of all pairs
and of the pairs compared; and the records that came in, were merged away and came out. **Decisions** holds
**Review pairs**. Settings change only when you choose **Apply**; a decision about a pair is kept as you make it, so
**Cancel** does not undo it.

To match the names of one table to another's, such as a line list's districts to the boundaries', use **Relate a
column from another table** and allow for spelling there.

| Setting | What it decides |
| --- | --- |
| **Name attribute** | Which attribute carries the name. `name` for most sources. |
| **Name comparison** | *Exact* after normalising, or *Jaro–Winkler similarity*. |
| **Similarity at or above** | The similarity at which two names count as agreeing. |
| **Compare pairs within** | Pairs further apart than this are never compared at all. |
| **Count as the same place within** | The distance at which two records are in one place. |
| **Merge automatically at a score of** | Two means both questions must agree. |
| **Ask me at a score of** | One means a single agreement brings the pair to you. |

### Choosing the distances

These are the two numbers worth measuring rather than accepting. Sources digitise a facility
differently — one marks the building, another the compound gate, a third the signpost on the road
— so how far apart two records of one facility sit is a property of **your** sources. Run it once
with a generous *compare pairs within*, read the distances on the pairs it offers you, and set
*count as the same place within* from what you see.

### Deciding a pair

Select the widget, choose **Configure…**, then **Review pairs** under **Decisions**. The dialog shows one pair at a
time, with:

- **Both records side by side**, each under the name of the source it came from.
- **Every attribute either record carries**, lined up in one table, with the fields that agree
  marked apart from the fields that differ. This is usually what settles it: a second field
  agreeing, or a second field flatly disagreeing. A field missing on one side shows as a gap,
  because a missing value is not agreement.
- **How far apart** the records are, **how closely the names matched**, and which of the two tests
  agreed.

Answer **The same place** or **Different places**, and say why. The reason is required: a judgement
nobody can read six months later is not a record of one. It is kept with the decision, and the
decision is pinned to the records as they were — **edit either record and the judgement lapses**,
rather than a stale answer riding on changed data. A decision can be taken back from the same
dialog.

## Reading what you get

A point layer with one record per place. A merged record keeps the first source's values and
carries a `mergedFrom` attribute naming every record that went into it. Records with no usable
location pass through untouched — they were never candidates, and nothing has been said about them.

The receipt records the whole rule: the name method and its threshold, both distances, both score
thresholds, how many pairs were compared, how many the blocking rule withheld, how many matched,
how many are still waiting, and for every candidate its score, its distance and its name
similarity. A figure that reports a deduplicated count can therefore say what produced it.

## What it will not do

- **It will not look inside one source.** Comparison is across sources, so a layer's duplicates of
  itself are not found.
- **It will not read abbreviations.** `HGR Goma` and `Hôpital Général de Référence de Goma` are one
  facility and this will not say so: there is no nickname dictionary, no transliteration, no
  phonetic key and no learned model. That pair reaches you in the review band, which is where the
  judgement belongs.
- **It will not merge on a name alone**, at the settings it ships with. Two clinics in one town can
  share a name; two unrelated facilities can stand twenty metres apart.
- **It will not decide for you.** A pair in the review band stays two records until somebody
  answers. The gate is on the merge, not on the run.
- **It cannot tell you the thresholds are right.** They are declarations about your data, and the
  only way to know is to look at the pairs it offers.

## History

### 2026-12-11 · Pairs are found in the kernel (0.8.1)

Pairs within the blocking distance are found by the kernel, about seven times faster for a few thousand records. The pairs and their distances are the same.

### 2026-12-08 · The run's tables and the review in the dialog (0.8.0)

The Inspector's **Result** held two tables of counts and the **Review pairs** button, where every other step shows one
line. Result is now one line: the records that came in, were merged away and came out, and the pairs that wait for
you. The tables are in the dialog's **Preview** and **Review pairs** in its **Decisions**. A decision is kept as it
is made, so **Cancel** does not undo it and **Apply** keeps it, and the count of pairs waiting falls as you decide.

### 2026-12-06 · Only the settings its form reads (0.7.0)

A step comparing a table keeps no name field, distances or match thresholds, which only points use; a step comparing
points keeps no blocking or compared columns; and with exact names, no fuzzy threshold is kept. A workflow saved with
them opens without them, and the run says the same as before. Changing the form starts the other form's settings from
their defaults.

### 2026-12-05 · Renamed Deduplicate records (0.6.0)

The widget was saved as `deduplicate_points`; it is now `deduplicate_records`, since it also compares rows of one
table. A saved workflow with the old name opens with the new one, its settings and decisions kept.

### 2026-12-05 · Matched setting aside case and punctuation (0.6.0)

Rows of one table: **Match those columns** can set aside case and punctuation. A row with nothing in any identifying
column is no longer compared, and is counted.

### 2026-11-30 · A wide file's records compared whole (0.5.0)

On a wide file, records are compared whole, the file's rows with its columns by name, where each record's own columns were compared with each other as candidate pairs; the file's columns can be chosen to compare; a record removed takes all its columns with it, and rows are numbered as the file's rows.

### 2026-11-30 · The file's own columns (0.4.1)

On a wide file, the columns to block and compare on are the file's own key columns; the melted table's measure key and value are not offered.

### 2026-11-22 · Blank on both sides is not agreement (0.4.0)

Two rows with no name, in the same district, were merged as one
record entered twice. A pair whose compared column is empty in both now waits for you, and the review says the column is
empty in both. Its Inspector and dialog moved out of the application's main file, unchanged.
