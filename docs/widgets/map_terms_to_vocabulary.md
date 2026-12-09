# Map a column’s terms to a vocabulary

_Created 2026-11-24 · Updated 2026-12-09_

**A semantic operation.** It takes a table, and gives each term in a column you choose the Wikidata entity **you**
judged that term to name. The rows come out with a link that means something outside your workflow.

## What it does

Every term in a Fieldwork workflow is, until now, a string that means something only inside that workflow. "Kano"
in your table and "Kano" in somebody else's are the same six letters and nothing more. A Wikidata entity — `Q682571`
— is an identifier the rest of the world shares, so a reader of your receipt can follow it and see exactly which
thing you meant.

**You choose each link, one term at a time.** The step does not search and take the best answer.

**A run asks Wikidata nothing.** The choosing happens in **Configure…**; what the step keeps is your decisions. So a
run is the same every time, waits on nobody's server, and a workflow saved today gives the same
answer in five years. **Look up** needs a connection; a run does not. What it cannot do is notice that Wikidata has changed its mind — the date of each decision is
recorded so a reader knows how old it is.

## What you connect

| Port | What goes there |
| --- | --- |
| **Table** | any table. Run the workflow once first, so the step knows which terms it is being asked about |

## How to use it

1. Connect the table and run once.
2. In **Configure…**, choose the column whose terms you want linked.
3. Type what kind of thing the terms name — *state*, *district*, *disease* — in the filter box. This **reorders** the
   candidates and removes none, so narrowing can never hide the right entity.
4. Beside a term, choose **Look up**. Wikidata's candidates appear with the name and description it gives each one.
5. Choose the right one, or **None of these name it**.
6. **Apply**, then run. Each row gains a link in `<column>_wikidata`.

You can also add the bare identifier and the name Wikidata gives it as columns of their own.

**Also add the MeSH heading, where Wikidata records one** adds `<column>_mesh`: the MeSH heading Wikidata records for
each entity you choose, named as the National Library of Medicine names it. It is read when you choose the entity, so
choose a term again to read its heading if you turned this on afterwards. An empty heading means Wikidata records none,
not that MeSH has none. **Find literature for each term** can search the headings beside your terms.

## What it will not do

- **It will not choose for you.**
- **It will not claim the row *is* that entity.** It records that you, on a date, judged this term to name it. The
  receipt says so, and says how many candidates you were choosing among — one of one is a different thing from one
  of ten.
- **It will not treat "none of these" as a failure.** A term you looked up and judged absent from Wikidata is a
  finding about the term. It is held apart from a term nobody has looked at yet, and the result says which is which.
- **It will not re-check.** Wikidata is edited by anyone. An entity you cite may later be merged, split or removed,
  and this step keeps what you decided rather than what is current.
- **It will not look anything up during a run.**

## History

### 2026-12-08 · The MeSH heading (0.2.0)

**Also add the MeSH heading** adds each chosen entity's MeSH heading, as Wikidata records it, for searching the
literature by heading.

### 2026-12-04 · Run and view this table, first in Result (0.1.2)

**Run and view this table** is the first thing under Result, the same place on every step that makes a table.

### 2026-11-30 · The file's own columns (0.1.1)

On a wide file, Configure… no longer offers the melted table's measure key, which names the file's columns and is not one of them. Nor its value: a term is text.

---

*How this widget is built, what it assumes, and what has been measured about it:
[docs/widget-specs/map_terms_to_vocabulary.md](../widget-specs/map_terms_to_vocabulary.md).*
