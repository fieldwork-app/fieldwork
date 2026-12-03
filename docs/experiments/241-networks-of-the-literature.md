# 241 · Networks of the literature

_Created 2026-12-03 · Updated 2026-12-03_

**Status:** asked. Written before any code, with the choices that are the practitioner's listed at the end.

## The question

Can a review's works be read as networks, of authors, institutions, countries and citations, so that who works with
whom on a question, and which works build on which, are tables Fieldwork's other steps can count, chart and map?

The practitioner, 2026-12-02, asked how to extract a network graph from a table, then: *"I am thinking author
networks, institution networks, country networks, citation networks."* It belongs to the direction recorded as
literature as data: epidemiological tools turned on the literature itself.

## What exists (inventory, by input and output)

| What | Holds | For which network |
| --- | --- | --- |
| Appraisal summaries, "One row per author of a work" (`src/appraise-marts.ts`) | work, doi, author_position, author, orcid, role, corresponding, institutions, ror, countries, affiliations | authors (by ORCID, else name), institutions (by ROR), countries (ISO code) |
| Appraisal summaries, "One row per country of a work" | work, doi, country | countries |
| Find literature for each term (`src/literature-query.ts`) | OpenAlex's `id,doi,title,publication_year,authorships,primary_location,open_access,language,type,cited_by_count,abstract_inverted_index` | **not citations**: `referenced_works` is not asked for, so which work cites which is not kept |
| Transmission chains | one row per case naming its source, followed back into chains | the only step that reads links from a table; its meaning is an outbreak's, generations and offspring, not a network's |
| Street network | a graph, from OpenStreetMap | not from a table |

Nothing gives a network's nodes, links, degrees or connected groups from a table, or draws one.

## Two shapes, one result

- **Authors, institutions, countries: who appears together.** Each is a membership table, one row per author (or
  institution, or country) of a work, made into links between any two that share a work: co-authorship and its
  institution and country forms. The authors summary has this shape already.
- **Citations: which work cites which.** A link table, one row per citing and cited work, directed. It needs
  `referenced_works` from OpenAlex, kept with each work by the search, and then only links between works in the
  review, or also to works outside it, which is a choice.

Both end as the same two tables: **links** (one row per pair, with how many works join them, or 1 for a citation) and
**nodes** (one row per author, institution, country or work, with its number of works, its degree, its links' total
weight and which connected group it is in). Those are tables, so Total within groups, Select rows, charts, a join to
The world's countries for a map of country collaboration, and the Notes can use them as they are.

## How the counting is done, a choice the literature has not settled

A work with ten authors makes 45 pairs. **Full counting** gives each pair 1 for that work; **fractional counting**
gives each pair a share, so one work with many authors weighs no more than one with two. The two order a network's
strongest links differently, and the choice is a known one in bibliometrics (Perianes-Rodriguez, Waltman and van Eck,
Journal of Informetrics 2016, on fractional counting; to be read in an open copy before it is cited, and not read
yet). The step states which it used, in the receipt and on the table.

## How a person, an institution or a country is one node

- **An author** is one node by ORCID where the source gives one, otherwise by the name as the source wrote it. Two
  spellings of one person without an ORCID are two nodes, and the step must say how many authors it joined by ORCID
  and how many by name only, so the network is not read as more exact than it is.
- **An institution** by its ROR identifier; one with none by its name, said the same way.
- **A country** by its ISO code. A work with authors in three countries links each pair of them.

**Counted on the practitioner's own search, 2026-12-02** (bats, mines and miners, 1,380 works, OpenAlex, Europe PMC
and PubMed Central): 1,318 works carry their authors, 4,937 author rows in all. 2,835 of them (57%) have an ORCID;
3,398 (69%) have an institution with a ROR identifier and a country; 1,539 (31%) have neither, and would be in no
institution or country network. So 43% of author rows would be joined by name only, and nearly a third of authors
would fall out of the institution and country networks: each network must say how many it left out.

## A shape for it, proposed, not decided

1. **Appraisal summaries gains the link tables**: authors together, institutions together, countries together, and
   (once the search keeps references) works citing works. Each is one more summary of the appraised works, in the same
   step, as decided for the summaries on 2026-11-30.
2. **A step that reads any link table** gives its nodes with their measures. It is general on purpose: the same step
   reads contacts, referrals between facilities, or animal movements, which is where the question first came from.
   Whether Transmission chains is then a reading of the same links, or stays apart because its meaning is an
   outbreak's, is for the admission review.
3. **Drawing a network** is a figure of its own, after the tables: none exists, and a drawn network is easy to
   over-read (positions carry no meaning a reader can check). Not in the first step.

## Admission review, to be done before any of it is built

D1 (does a practitioner ask for it by name: "co-authorship network", "collaboration network", "citation network"),
D2 (what already exists: the summaries and Transmission chains, above), D11 (what it performs that nothing else does),
and the distinctions it carries:

| Distinction | How it would be held |
| --- | --- |
| A link is co-appearance, not collaboration in a work's making | **limitation**, stated: authors on one paper did not necessarily work together |
| Two names without an ORCID may be one person, and one name two people | **run-time check**: counts joined by ORCID and by name only, said |
| Full and fractional counting give different networks | **validation rule**: the counting is a declared setting, never implied |
| A citation network of the review's works leaves out what they cite outside it | **limitation**, stated, with how many references fell outside |

## Validation it would commit to

A lab check of the links and the node measures against networkx (BSD) on the epidemiology literature example's works,
and against bibliometrix's co-authorship and country collaboration networks (R, GPL-3) as a second implementation;
full and fractional counting both. A citation network against OpenAlex's own `referenced_works`, counted by hand on a
handful of works.

## For the practitioner to decide

1. Full or fractional counting by default (both would be offered and stated).
2. Authors without an ORCID: kept as name-only nodes and counted apart, or left out.
3. Citations: only between the review's works, or also to the works they cite outside it.
4. Which works: every work found, the included works only, or as the appraisal is set (Give the included works only).

**The practitioner observation, written before any result:** does a trainee read a country collaboration network of
their topic as a finding about who studies it, and not as a finding about where the disease is?

## What this does not establish

That OpenAlex's affiliations and country codes are right for a given work; that ORCID, ROR and country
coverage on one search says much about another;
anything about networks drawn or laid out.
