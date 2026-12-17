# Find literature for each term

_Created 2026-11-29 · Updated 2026-12-17_

## What it does

Searches published research for a table of search terms and keeps what came back, with who searched and when, as a
table of works: one row each, with its title, authors, year, journal, DOI, open-access status and which sources found
it. Its citation count is the table's number.

**A citation count belongs to an index, not to the work.** OpenAlex and Europe PMC each count only the citing works
their own index holds, so their numbers are different quantities. **cited_by_source** names which index counted this
row, and where the table mixes two the run says so and says the counts may not be added. A work with no count is not
a work cited zero times.

**Retraction has three answers, not two.** **retracted** says yes or no, **retraction_checked_by** says who says so,
and a blank means **nobody here checked** — which is not the same as not retracted. OpenAlex states it; Europe PMC's
record does not, so a work found only there is blank. A retracted work keeps its DOI and keeps being cited.

Each work's journal is given three ways: **venue**, as the source spelled it; **issn**, the journal's linking ISSN; and
**journal**, OpenAlex's name for that ISSN. Count by **issn** or **journal**: by **venue**, one journal spelled two ways
by two sources counts twice. A journal OpenAlex did not name in the search keeps the first ISSN its source gave, and
no **journal**. PubMed Central gives no ISSN: a work with none takes the ISSN of the one journal in the search with its
name, and **issn_from** says whether its ISSN came from its source or by **journal name**. A name two journals share
links nothing. A journal article OpenAlex places in a repository, such as PubMed Central, takes its journal from
another of its locations that is a journal with an ISSN, and **issn_from** says **another location**.

Each work's type is given as its source states it: **venue_type**, the type of its venue (from OpenAlex: journal,
repository, ebook platform…), **work_type**, the type of the work (from OpenAlex: article, preprint, dataset…; from
Europe PMC: its publication types, such as Preprint), and **typed_by**, the source whose words these are. Each source
has its own words, so both come from one source. Where none states a type, the cell is empty. A Europe PMC preprint
names its server, such as Research Square, as its **venue**. A search saved before 0.217 has no types; search again to
get them.

Every author of each work is kept, as their source described them: from OpenAlex, with their ORCID iD, OpenAlex's ID
for the author, their institutions with ROR IDs and OpenAlex's IDs, and the institutions' countries; from Europe PMC, with ORCID and the affiliation as written;
from PubMed Central, the name only. No country is guessed from an affiliation's text. **Save the works as JSON lines**,
under the search, saves all of it, one work a line, for any tool that reads JSON. Each line names its work in standard
terms (the DOI's address, its journal by ISSN, each author by ORCID iD where known, else by OpenAlex's ID), so tools that read linked data can
read it too. The run's receipt names this file by its SHA-256 and the number of works in it: a file saved from the
same search can be checked against the receipt.

It is a step that **takes a table** (`terms`) and **gives a table**. It sits under **Semantic reasoning**, beside **Map
a column's terms to a vocabulary**.

A work it finds matched the words you searched for. That does not make it evidence for your question. Read each one before relying on it.

**Searched by Fieldwork:** OpenAlex, Europe PMC (with medRxiv's and other preprints), PubMed Central and PubMed. **Searched by
you, from a link:** Google Scholar, Global Index Medicus, SciELO, LILACS and the Cochrane Library, which Fieldwork cannot
search for you; a work you find there can be added by its DOI.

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
4. Unlock your credentials if you have a key for OpenAlex or NCBI. Without an OpenAlex key it still answers, with a
   smaller daily allowance shared with everyone on your network, and gives at most 10,000 works. Without an NCBI key,
   PubMed and PubMed Central answer more slowly. The **Credentials** manual says how to make each key.
5. Press **Configure…**. Choose the concept and term columns, the years, whether to keep open-access works only, a
   language, and the sources. Each source's exact query is shown before anything is sent.
6. Press **Search**. Every page each source holds is read, and how many works have come so far is shown as they come.
   A large search takes minutes. **Stop** keeps what has come and says the search
   was stopped. Each source's answer is kept: how many works it said it held, how many it sent, or why it refused.
   The works found are listed below it, each title linked to its DOI where it has one, so you can read them before
   pressing **Apply**.
6. Run the workflow. The run reads what the search kept and never searches again, so the table shows what the sources
   held on the day you searched. **Search again** keeps a new search beside the earlier ones.

### What is searched

The full text of each work where the source holds it; titles and abstracts if you narrow it. PubMed holds no full text:
it searches each citation, its abstract and its subject headings. PubMed and PubMed Central also search the MeSH heading
for each term, and keep what they searched with the search.

### MeSH headings beside the free text

Give the terms table a column holding each term's MeSH heading, and choose it as **Column holding the MeSH heading**.
**Map a column's terms to a vocabulary** can add one. PubMed and PubMed Central search each heading, and the headings
under it; Europe PMC searches it as a keyword. OpenAlex, Google Scholar and the hand-searched sources do not index by
MeSH, so they get the free text only, and the query shown says so. Works not yet indexed, and preprints, have no
headings, so the free-text terms stay. A concept needs at least one free-text term.

### A work you found by hand

Under the works found, type its DOI, choose where you found it, and press **Look up**. Crossref's record of it is shown:
check it is the work you mean, then press **Add this work**. It is recorded as yours, with the time and where you found
it, and the run's table lists it after the works the search found.

### Narrowing it

**Cochrane systematic reviews only** keeps the Cochrane Database of Systematic Reviews, in every source. Their abstracts
are free to read; most full reviews are not. **Leave out preprints** removes medRxiv's, bioRxiv's and others'.

## What it will not do

It does not judge the works. Some sources give only part of a large search, and it says so beside what they sent:
OpenAlex gives 10,000 works without a key, and PubMed and PubMed Central each list 10,000 of a search's works. It does not search Google Scholar or Global Index Medicus itself. Two works with no DOI found
by two sources are kept twice, since nothing else reliably says they are the same.

## History

### 2026-12-17 · Whose count it is, and whether anyone checked (0.9.0)

**Added:** **cited_by_source**, the index whose citation count this row holds, carried with the count itself so a
number can never appear under the wrong index's name. Where a search mixes indexes the run says the counts may not
be added.

**Added:** **retracted** and **retraction_checked_by**, with a blank meaning nobody checked rather than not
retracted. The run says how many works nobody checked.

### 2026-12-10 · What the flow's first boxes count (0.8.0)

The table carries what each source sent, the works left once duplicates by DOI are counted once, and the works added
by hand, so **Appraisal summaries** can make the PRISMA 2020 flow.

### 2026-12-08 · MeSH headings beside the free text (0.7.0)

A column of MeSH headings can be chosen. PubMed and PubMed Central search each heading and those under it, Europe PMC
searches it as a keyword, and the other sources are told they get the free text only. Fixed before release, 2026-12-09:
a concept with no term and no heading was said to have a MeSH heading.

### 2026-12-07 · PubMed, and an NCBI key (0.6.0)

PubMed is a fourth source. A work it finds keeps its PMID, its DOI where PubMed gives one, its PubMed Central ID where
there is a copy there, and PubMed's publication types as **work_type**. An NCBI key in Credentials is used for PubMed
and PubMed Central. Searches kept before are read as they were. In review before release: PubMed lists at most 9,999
works of a search, so it is asked for no more, and a DOI it gives after "doi:" keeps no trailing full stop.

### 2026-12-05 · Each work's venue type and work type, as its source states them (0.5.0)

Three columns, **venue_type**, **work_type** and **typed_by**. A Europe PMC preprint names its server as its venue. A
journal article OpenAlex places in a repository takes its journal from another location; **issn_from** says so.

### 2026-12-05 · A missing title left empty (0.4.3)

A work its source gives no title has an empty title, where it said "(no title)", in searches kept before too.
Configure… shows **No title given**.

### 2026-12-04 · Run and view this table, first in Result (0.4.2)

**Run and view this table** is the first thing under Result, the same place on every step that makes a table.

### 2026-11-30 · Every page (0.4.0)

It reads every page each source holds, where it read the first 100 works of each. It shows how many have come as they come, and **Stop** keeps what
came. Each work's journal has its linking ISSN and OpenAlex's name for it, in **issn** and **journal**. Every author is
kept, with ORCID, institution and country where the source gave them, and the works can be saved as JSON lines, which
the receipt names by their SHA-256.

### 2026-11-30 · New sources (0.3.0)

Semantic Scholar is no longer searched. PubMed Central is searched in its place, and SciELO, LILACS and the Cochrane Library are
offered as searches you run by hand; a work found there is added by its DOI. Cochrane reviews only, and leaving out
preprints, are new choices. A search kept
before still names the works Semantic Scholar found.

### 2026-11-29 · The works found, readable in Configure (0.2.0)

After a search, Configure… lists every work kept: its title, linked to its DOI, its authors, year, journal, the
sources that found it and whether it is open access. Configure… and the search now load when Configure… is first
pressed rather than when Fieldwork opens; they are downloaded and kept with the rest of Fieldwork while you are connected.
When Semantic Scholar's request fails where the page cannot read why, which is how its refusals reach a page, the
search waits and tries again, longer each time, as it does for a refusal it can read; if every try fails it says so,
and that Check beside its key in Credentials shows whether it answers now.

### 2026-11-28 · Added (0.1.0)

A table of terms searched in OpenAlex, Europe PMC and Semantic Scholar, kept with who searched and when.
