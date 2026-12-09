# 246 · One row per value of a listed cell

_Created 2026-12-08 · Updated 2026-12-08_

**Status:** tried 2026-12-08: admitted by the review below, and built the same day on the 0.221 branch.

## The question

A cell can list several values: a task assigned to `Ana, Ben`, a work by `Smith J; Lee K; Osei A`. How does a table
become one row for each value, so that each person or author can be counted, totalled, charted or linked?

The practitioner, 2026-12-08, on the Planner report: *"Let's do the one row person split of a multi-person cell. It
could be useful too for literature example where a row, a work of literature, may have multiple authors."* Then, of two
choices put to them: a new step rather than a tick box in Select rows, and a share column beside the copies.

## What exists (inventory, by input and output)

| What | Reads a listed cell | Gives |
| --- | --- | --- |
| Select rows by value 0.7.0 | splits on a separator to decide which rows to keep | the rows whole: a task for Ana and Ben stays one row |
| Total within groups | no: `Ana, Ben` is a group of its own | one row per group |
| Cases by period | no | counts by period |
| Shape as a network, membership | no: wants one row per member already | nodes or links |
| Appraisal summaries, "One row per author of a work" | not a cell: reads a search's works whole | one row per author, for a search Fieldwork ran |
| Tabular data | no | the file as written |

Nothing turns a table read from a file, with a listed cell, into one row per value.

## Admission review, 2026-12-08

Written before any code. One widget is proposed.

| | |
| --- | --- |
| Type, title | `one_row_per_value`, **One row per value** (name pending the practitioner's review) |
| Group | Summaries |
| Inputs | `records:table` |
| Output | `table`: each row copied once per value its chosen column lists, that column holding the one value, and a share column |

**D1, what it is.** A reshape: one row in, as many rows out as its cell lists. Select rows keeps or drops rows and
never makes one; Total within groups makes fewer; Append rows stacks tables. None makes more rows than came in from one
table. So it is a **primitive**. It is asked for by name (the practitioner, above), so it is **on the palette**.

**D2, does it exist under another name?**

| Near match | Why it differs in meaning |
| --- | --- |
| Select rows by value, with a separator | the same reading of a cell, but a filter: the row stays whole. Made a reshape, a filter's title would no longer say what it does (asked, 2026-12-08: a new step) |
| Appraisal summaries' table of authors | a search's works, read whole from the source; a file someone brings has only the cell |
| Tabular data's wide or long read | reshapes columns into rows, not one cell into several rows |

**D3, the distinctions.**

| Distinction | How it is held |
| --- | --- |
| A copy carries the whole row's numbers: a two-person task's 4 hours appears twice, 8 in all | **limitation**, stated in the write-up, and a **share** column (1/n) so a total can count a shared row once overall |
| The separator is the file's, not guessed: a comma may sit inside a name (`Lee, K`) | **validation rule**: the separator is a declared setting; nothing is inferred |
| A value named twice in one cell is one person, not two | **run-time check**: kept once, and how many were said |
| An empty cell is a row with no value, not a row to drop | **run-time check**: kept, with share 1, and how many were said |
| The row's key no longer identifies it | **validation rule**: a declared primary key gains the split column |

**D4, conditions in their place.** The wrong kind of input is a hard stop (port type `table`). The column must be one
of the arriving table's text columns, and the separator must be given: validation rules at the run request.

**D5, qualifiers on the input.** The column and the separator are declared settings, said in the step's sentence and
receipt. Neither is free inference.

**D6, the workflow end to end.** The Planner: Tabular data (present) → One row per value on Assigned to (missing) →
Total within groups by Assigned to (present) → Chart (present). The literature, from a file of works: Tabular data
(present) → One row per value on Authors (missing) → Shape as a network, membership by work (present) → Network
(present).

**D11, the residual function.** Making several rows of one, each holding one value of a listed cell, with the share
each carries. No existing step does it.

## Validation it commits to

Unit tests on a made-up task list and a made-up list of works, read long and read wide; the share column totalling
to the number of rows that came in; a browser test through Configure… on the made-up task list.

## For the practitioner to review

- The name, **One row per value**, through the name review.
- The share column's name, `share`, and that it is always added.
