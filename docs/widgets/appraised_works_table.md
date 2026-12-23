# Appraisal summaries

_Created 2026-11-30 · Updated 2026-12-17_

## What it does

Makes one summary of the works **Appraise works** appraised, as a table. Choose which in **Configure…**; the step on the
canvas shows which it makes, so several side by side read apart:

| Table | One row for each | Columns |
| --- | --- | --- |
| One row per author of a work | author of each work | work, doi, author_position, author, orcid, openalex_author, role, corresponding, institutions, ror, openalex_institutions, countries, affiliations; the share of the work |
| One row per country of a work | country of an author's institution, once per work | work, doi, country; the share of the work |
| Works by venue and year | venue type, work type, venue and year | venue_type, work_type, issn, journal, year; the number of works |
| Every decision, with who and when | decision, a changed one included | work, stage, decision, criteria, words, by, by_id, at, in_force |
| One row per class of a work | class each work was given in Appraise works | work, doi, class_id, class_name |
| The PRISMA 2020 flow | box of the PRISMA 2020 flow diagram | route, stage, box, reason; n |

It is a step that **takes a table** (`works`), Appraise works', and **gives a table**. It sits under **Semantic
reasoning**. It follows what Appraise works gives: with **Give the included works only**, each table is of the
included works.

**The PRISMA 2020 flow** counts every work appraised, even with **Give the included works only**. Its first boxes come
from **Find literature for each term**: what each source sent, and the duplicates by DOI counted once. Works you added
by their DOI are counted under **Other methods**. To see it as a diagram, connect it to a **Chart** and set **Draw** to
*PRISMA 2020 flow diagram*.

Authors and countries are as the search's source described them. A country is an author's institution's country, as
its two-letter ISO code (KE for Kenya). A work with authors in three countries is in three rows of the country table,
so counting that table by country with **Total within groups** counts works in each country.

**Two ways to count, from one table.** Both the author and the country tables carry **the share of the work**: a work
with four authors gives each author a quarter, and a work naming three countries gives each country a third. So you
can count either way, and say which you did.

- **Count the rows** — every author and every country gets credit for a whole work. The totals then add up to more
  than the number of works, and a paper with two hundred authors counts two hundred times.
- **Add the share of the work** — the totals add back to the number of works. A country's total can read `142.3`,
  which is not an error: it is that country's share of the works, and the shares of all countries add to the works.

A country's share is of the work, not of its authors: a work naming three countries gives each a third even where
two of its three authors are in one of them. Joined to **The world's
countries** in a study area, it maps them.

## How to use it

1. Connect **Appraise works** to **Appraisal summaries**.
2. Press **Configure…** and choose the table.
3. Connect it to what uses the table, a **Table output** or **Chart output** to see it, or a table step such as
   **Total within groups**, and run the workflow. For several summaries, add one **Appraisal summaries** for each.

## What it will not do

- It does not guess a country from an affiliation written as text. A work whose source states no country is in no row
  of the country table, and the Result says how many.
- A work added to a table some other way than Find literature's search has only that table's columns, so it is in no
  row of the author or country tables.

## History

### 2026-12-23 · An author's position is a number in a query (0.5.1)

**Fixed:** in the authors table, `author_position` is a number when you query it, in **As SQL** and **Query tables**.
Before, it was read as text, so the tenth author sorted before the second.

### 2026-12-17 · Counting a work whole, or sharing it out (0.5.0)

**Added:** the author and country tables carry **the share of the work**, so one table gives both counts — count the
rows to credit every author and country with a whole work, or add the share column for totals that add back to the
number of works. A country's share is of the work and not of the authors in it.

### 2026-12-10 · The PRISMA 2020 flow (0.4.0)

One row per box of the PRISMA 2020 flow diagram, from the records each source sent to the reports included. Works added
by their DOI are counted under **Other methods**. **Chart** draws it as the diagram.

**Fixed (PR #42 review, 2026-12-11):** The PRISMA 2020 flow counts the works Appraise works appraised: from any table of
works, and after Select rows, not the whole search.

### 2026-12-05 · Works by venue and year, by type first (0.3.0)

**Works by journal and year** is now **Works by venue and year**: one table with **venue_type** and **work_type** as
its first columns, so journals, preprint servers, repositories and works naming no venue add up to the works. A
venue with no ISSN is counted by its name, in **journal**.

### 2026-12-04 · One row per class of a work (0.2.0)

Each class a work was given in **Appraise works**, by its `class_id` and `class_name`. A work in two classes is in two
rows, so counting the table by class counts the works in each class.

### 2026-12-04 · Run and view this table, first in Result (0.1.2)

**Run and view this table** is the first thing under Result, the same place on every step that makes a table.

### 2026-12-02 · Named Appraisal summaries (0.1.1)

Renamed from Table of appraised works, which hid that the step makes one of four tables. The step on the canvas now
shows which summary it makes.

### 2026-11-30 · Added (0.1.0)

Added with **Appraise works**.
