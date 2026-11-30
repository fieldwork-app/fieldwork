# Find literature for each term

_Created 2026-11-29 · Updated 2026-11-29_

## What it does

Searches published research for a table of search terms and keeps what came back, with who searched and when, as a
table of works: one row each, with its title, authors, year, journal, DOI, open-access status and which sources found
it. Its citation count is the table's number.

It is a step that **takes a table** (`terms`) and **gives a table**. It sits under **Semantic reasoning**, beside **Map
a column's terms to a vocabulary**.

A work it finds matched the words you searched for. That does not make it evidence for your question: on one search,
"mining" found papers on data mining and on the mining industry. Read each one before relying on it.

**Searched by Fieldwork:** OpenAlex, Europe PMC and Semantic Scholar. **Searched by you, from a link:** Google Scholar
and Global Index Medicus, which have no service Fieldwork may use; a work you find there can be added by its DOI.

## How to use it

1. Make the terms table under **Tabular data**, **Type or paste**, with two columns: one naming the concept and one
   holding a term for it. Give a concept several rows for its synonyms:

   | concept | term |
   | --- | --- |
   | disease | Ebola |
   | disease | Ebola virus disease |
   | reservoir | bats |
   | exposure | mining |

   A work must match every concept, and any one term within each.
2. Add **Find literature for each term** and connect the table to it.
3. Open your identity: a search is recorded as yours, and is refused without one.
4. Unlock your credentials if you have keys for OpenAlex or Semantic Scholar. Without them both still answer, with a
   smaller daily allowance. The **Credentials** manual says how to make each key.
5. Press **Configure…**. Choose the concept and term columns, the years, whether to keep open-access works only, a
   language, and the sources. Each source's exact query is shown before anything is sent.
6. Press **Search**. Each source's answer is kept: how many works it said it held, how many it sent, or why it refused.
   The works found are listed below it, each title linked to its DOI where it has one, so you can read them before
   pressing **Apply**.
7. Run the workflow. The run reads what the search kept and never searches again, so the table shows what the sources
   held on the day you searched. **Search again** keeps a new search beside the earlier ones.

### What is searched

The full text of each work where the source holds it; titles and abstracts if you narrow it. Semantic Scholar searches
titles and abstracts only, whatever you choose, and says so.

## What it will not do

It does not judge the works. It does not fetch more than each source's first page: what the source said it held is
shown beside what it sent. It does not search Google Scholar or Global Index Medicus itself. Two works with no DOI found
by two sources are kept twice, since nothing else reliably says they are the same.

## History

### 2026-11-29 · The works found, readable in Configure (0.2.0)

After a search, Configure… lists every work kept: its title, linked to its DOI, its authors, year, journal, the
sources that found it and whether it is open access. Configure… and the search now load when Configure… is first
pressed rather than when Fieldwork opens; they are stored for offline use like the rest of Fieldwork.
When Semantic Scholar's request fails where the page cannot read why, which is how its refusals reach a page, the
search waits and tries again, longer each time, as it does for a refusal it can read; if every try fails it says so,
and that Check beside its key in Credentials tells a refused key from too many requests.

### 2026-11-28 · Added (0.1.0)

A table of terms searched in OpenAlex, Europe PMC and Semantic Scholar, kept with who searched and when.
