# 232 · Terms looked up in a published source, and appraised

_Created 2026-11-24 · Updated 2026-12-04_

**Status:** asked. The three questions are settled (2026-11-27, below); the literature search is designed, and its
query translators are built and unit-tested (2026-11-28, below); `find_literature_for_terms` is built (0.1.0,
2026-11-28) and its works can be read in Configure (2026-11-29). Appraisal is a widget of its own, *Appraise works*,
designed and reviewed below (2026-11-29), and built with its marts (0.1.0, 2026-11-30, below); its notes are not.
One slice is **tried**: looking a term up in Wikidata and keeping the entity a person chose is built, unit-tested and
registered as `map_terms_to_vocabulary` 0.1.0. Interconnected with [219](219-open-science-requirements.md), where the
search's open-science requirements are recorded.

**That name was provisional; question 3 kept it (2026-11-27).** A release file is immutable, so renaming means a new
release and a migration for any saved workflow naming the old type. That is cheap today and only today — the
retirement rule in AGENTS.md holds while nobody outside this project has built on it — so the name was registered
rather than held back, and is recorded here as unsettled so the next author does not read it as decided.

## The questions

The practitioner, 2026-11-24. First: *"Can we create a WikiData data retriever widget that takes a table, enables
user to select a column and adds a column with a Wikidata link such that if we pass on a term it would look up the
WikiData link?"* Then, settling how: *"The Wikidata widget configure dialog can help filter in the right link. That
is for a human to decide."* Then, widening it:

1. *"Given we can create tables in tabular input, can we create a table of search terms and pass them through this
   widget and pass it on to search APIs? (Semantic Scholar for related citations, WikiData)"*
2. *"Can we provide the user the dialog that enables him or her to exercise critical appraisal and judgment to
   include or [exclude] what were discovered?"*
3. *"What do we call this widget?"*

## What was measured, 2026-11-24

### Rank is not judgement — twice, in two different sources

Wikidata's `wbsearchentities`, four terms from work in hand, top four each:

| Term | Top hit | Right for a Nigerian LGA table? |
| --- | --- | --- |
| **Kano** | Q182984, *city in Nigeria* | **No** — the table means Kano **State**, Q682571, **fourth** |
| Ungogo | Q3510251, *local government council in Kano State* | Yes, with a constituency and two wards of the same name below |
| Kunchi | Q6444225, *LGA in Kano State* | Yes, with a ward of the same name fourth |
| measles | Q79793, *viral disease affecting humans* | Yes, with Q573943, the **pathogen**, below |

One top hit in four is wrong; three of four carry a competing entity **of a different kind** in the top four.

OpenAlex, searching *Ebola bats mining*: **1,164 works**, of which the first is *"Mining industry must adapt to
Ebola, Indaba delegates warn"* — trade news, **0 citations, closed access** — above a review with 359 citations
under a gold open licence.

**The same finding in both sources, and it is the finding the design turns on.** A step that takes what the source
ranked first is wrong often enough to matter, and wrong invisibly.

### Which literature source can actually be used

| | Unauthenticated | With a key | Open-access status in the result | Data terms |
| --- | --- | --- | --- | --- |
| Semantic Scholar | **HTTP 429 on both attempts** | 1 request per second | `openAccessPdf`, `isOpenAccess` | per their API terms |
| **OpenAlex** | **HTTP 200, first try** | not needed | `is_oa` and `oa_status` (gold, bronze, closed) | CC0 |

**A correction to an earlier reading in this record.** The two 429s were taken as evidence that Semantic Scholar
*requires* a key. Their tutorial says otherwise, and the practitioner said so first: *"the APIs can be accessed
freely"*. The page states that **"the use of API keys is optional but recommended"**, and explains the failure in
the next breath — *"users without API keys are affected by the traffic from all other unauthenticated users, who
share a single API key"*. So an unauthenticated caller shares one quota with everybody, and a 429 is contention
rather than a closed door. An individual key gives **1 request per second across all endpoints**. No daily figure
appears on that page.

**One request a second is ample here**, because a person drives the asking: a term is looked up, its candidates are
read, a judgement is made, and the next term follows. The rate would only bind on bulk automatic search, which is
the shape this design deliberately refuses.

What survives of the earlier argument is narrower and still worth weighing. A **shipped worked example** that
searches Semantic Scholar behaves unpredictably for a reader without a key, because they fall into the shared pool;
the same example on OpenAlex does not. That is a question about what an example stands on, not about which API is
better, and the two are good at different things: Semantic Scholar for the citation graph, OpenAlex for open-access
status and for author affiliation and country — which shows whether the literature on a Nigerian question was
written by Nigerian institutions, itself a finding a trainee should see.

### What a Semantic Scholar key commits you to

The key request form, read 2026-11-24 from the practitioner's screenshot. The daily figure they gave is confirmed
there — **1000 or less per day** is a tier on the form — and four of its acknowledgements are design constraints
rather than paperwork:

| The form says | What it means for a widget |
| --- | --- |
| *"I will apply exponential backoff and similar strategies to help protect our systems from overloading"* | Backing off on a 429 is **promised on the practitioner's behalf**, so it belongs in the code and not in a manual's advice. A tight retry would break a commitment they made to get the key |
| *"keys that are seen to be inactive for approximately 60 or more days may be removed"* | A key kept in Credentials can stop working through disuse. The widget must say that in those words when the service refuses it, because the alternative is a step that looks broken |
| *"there are only 2 rate plans"* | The ceiling is not negotiable per workflow: 1 request a second with a key, or the shared unauthenticated pool |
| *"I have read and agree to Semantic Scholar™ API License Agreement"* | There is a licence agreement over the API, distinct from the bulk datasets' AI2 Terms of Use. **Neither has been read here**, and what either permits for redistribution is unestablished |

The first of these settles something the earlier reading left open: a widget that searches Semantic Scholar is not
merely rate-limited, it is **obliged to behave well when limited**. That is a run-time requirement, and it is one
more reason the asking happens one term at a time with a person in the loop rather than in a burst.

### The bulk download, measured

The practitioner, 2026-11-24: *"I can even download the whole dataset"*, and *"I wonder how big that data set is."*
Semantic Scholar's Datasets API, release 2026-11-17:

| Dataset | Records | Download |
| --- | --- | --- |
| papers | 200M | 30 files of 1.5 GB — **45 GB** |
| abstracts | 100M | 30 of 1.8 GB — **54 GB** |
| citations | 2.4B | 30 of 8.5 GB — **255 GB** |
| paper-ids | 450M | 15 GB |
| authors | 75M | 3 GB |
| s2orc, s2orc_v2 (full text) | 10M, 16M | 120 GB, 180 GB |
| embeddings (two versions) | 120M each | **840 GB each** |
| tldrs | 58M | 6 GB |

Papers with abstracts and citations is about **354 GB**; everything is roughly **2.3 TB**.

**Fieldwork cannot read this, and the reason is not size alone.** It is a browser application, and a 45 GB JSONL
file has no index to window by. A 12 GB population raster is read in a tab because a byte range covers Kano; there
is no equivalent of a byte range for "papers about bats".

What the download is good for is **deriving a small table once, elsewhere**, and bringing that in — the pattern
`census-tables` already uses for census counts: a derived file with its provenance, its digest and a review date.
That buys no rate limit, no key, exact reproducibility, and **it works offline**, which in a field setting outweighs
the rest. The cost is a machine, a pipeline, and a refresh whenever a release moves.

Its terms are **not** the API's. The release README places the datasets under AI2's Terms of Use and states that
AI2 *"does not claim ownership of any materials on this site unless specifically identified"*, which is not the
settled CC0 that OpenAlex offers. Whether a derived table may be redistributed is **unestablished** and would have
to be read before anything derived from it entered a repository.

## Question 1 — one widget, or two?

A table of search terms is easy: **Tabular data**'s Type or paste tab already makes one. What is not settled is
whether the thing it feeds is one widget or two, because the two uses differ in both shape and judgement.

| | Wikidata | OpenAlex |
| --- | --- | --- |
| A term yields | **0 or 1** entity | **0 to n** works |
| The answer is | an *identity* | *evidence* |
| The output is | the same table, plus a column | a **new** table, one row per work |
| The judgement is | **disambiguation** — pick exactly one | **screening** — include or exclude each |
| Getting it wrong means | the row names the wrong thing | the review rests on the wrong papers |

Both are `table` in and `table` out, so the port contract does not separate them. What separates them is that
**picking one of many and keeping many of many are different acts**, and the receipt each owes is different: one
owes the entity chosen and how many candidates it beat; the other owes how many works were found, screened,
included and excluded, and why — which is a PRISMA-shaped count, and is what makes a search reportable.

**Options.** (a) One widget whose output shape follows the source chosen, with precedent in `summarize_combined_area`
and `sample_raster`, which already change what they make according to what they are given. (b) Two widgets sharing
one appraisal component. (c) One lookup widget plus a separate appraisal step that any set of candidates can be
passed through.

**Not settled here.** The author's reading is (b), because the two judgements are different enough that one dialog
would have two modes and one sentence would have two meanings — but the case for (a) is real and the precedent is
in the tree.

## Question 2 — appraisal, and a proposal

Yes, and a stronger version is worth considering: **record the reason, not only the verdict.**

A dialog that collects include/exclude with a reason makes three things true at once. The receipt can state a
reportable method — *n identified, n screened, n excluded with reasons, n included* — which is what a search has to
report to be a method rather than an anecdote. The trainee has to say why, which is the whole of critical
appraisal and is the only form in which this project will carry a judgement at all. And a later reader can
disagree with a specific reason rather than with an opaque list.

The open-access status belongs **in the dialog**, beside each work, because the standing rule is that closed papers
are of little use in the settings this serves: that judgement should be made with the fact visible, not discovered
afterwards.

## Question 3 — what it is called

Not answered here; it is the practitioner's. What the convention requires is recorded so the options can be
weighed: a transform verb is followed by what it acts **on**, and a second operand is stated with a preposition —
`summarize_points_to_polygon`, `snap_to_network`.

| If the answer to question 1 is | Candidate | Reads as |
| --- | --- | --- |
| Two widgets | `map_terms_to_vocabulary` | "Link a column's terms to Wikidata" |
| | `find_literature_for_terms` | "Find literature for each term" |
| One widget | `look_up_terms_in_source` | "Look up each term in a published source" |
| | `search_sources_for_terms` | "Search published sources for each term" |

"Literature search" and "critical appraisal" are the words practitioners already use, which the writing rules
prefer to anything invented here. One release file **is** cut, under the first of these, because
the alternative was leaving built and tested code unregistered and failing every paperwork ratchet. It is immutable
and provisional at once, which is a cost this record names rather than hides: answering question 3 differently means
a new release and a migration.

## Settled, 2026-11-27

The practitioner: *"Regarding #1: Two widgets for 232. Agree with plans for #2 and #3."*

1. **Two widgets**, sharing one appraisal dialog: `map_terms_to_vocabulary` (an identity: pick one) and
   `find_literature_for_terms` (evidence: include or exclude each).
2. **Appraisal records the reason**, not only the verdict, with each work's open-access status beside it when it is
   judged.
3. **The names** are those two. `map_terms_to_vocabulary` 0.1.0 stands; no migration.

## Revised, 2026-11-29: appraisal is a widget of its own

The practitioner, after the search's first slice and its list of works found: *"I think it may make more sense to have
a separate appraisal widget where we can make the adjudication. The DOI should be clickable so full text access can be
both validated and reviewed for inclusion, exclusion."*

This moves the literature side from option (b) to option (c) of Question 1: **Find literature for each term** finds
and keeps; a separate step appraises. The settlement above stands as the record of 2026-11-27. What changes:

- Adjudication is its own node, downstream of the search, so a search can be appraised again, by someone else, without
  searching again, and a set of works found another way can be appraised by the same step.
- Each work's DOI is a link, so the reader opens it, finds whether the full text can be reached, and reads it before
  deciding. Whether the full text was reached is part of what a decision records, beside open-access status.
- The practitioner, the same day: *"The second widget is also where we make authored notes for the Notes UI render
  targets."* Appraising a work is where its **authored note** is written: in the practitioner's own words (they write
  the notes; Fieldwork does not), placed in a **part of the write-up** such as Introduction or Discussion, attributed to
  its author, about the appraisal node, and citing the work by its DOI. Notes already carry each of these
  (`AuthoredNote`: `section`, `author`, `about`, its citations), and References lists every work a note cites
  (`src/references.ts`), so an included work reaches the reference list by being written about, not by being included.
- The practitioner, then: *"So essentially what will happen here is the search and critical appraisal become
  workflows and are integrated into the reproducible inputs, process and outputs of a fieldwork project."* Recorded as
  said. In the terms already built: the terms table is an input; the search is kept on its node, with who and when, and
  a run replays it rather than searching again; the appraisal's decisions are kept on its node the same way; the
  authored notes go to the project's write-up, and the works they cite to its References. **What this does not
  establish:** that a search is repeatable. Searching again on another day asks the sources what they hold then, which
  is why each search is kept beside the earlier ones and the run reads the last.
- **Deferred (see below):** whether Map a column's terms to a vocabulary keeps its own choosing dialog or uses the new step; its
  judgement is picking one, which the 2026-11-27 reasoning held to be a different act.
- **Decided by the practitioner, 2026-11-29.** The name is *Appraise works*. On the output: *"Every work with its
  decision (for example, a literature review paper), with the option to output only included works. The output table
  can include authored notes. Authored notes can be for a group of papers or one. One output record can also produce
  multiple Notes."* On how to show it: *"I do not yet know how to present this on the UI. One idea for one publication
  to many notes is to highlight the text source from any publication section and produce the authored note from it
  (precis, paraphrase, quote)."* Recorded as said; the presentation is open.
- **Exclusion reasons**, the practitioner, 2026-11-29, asked whether they are a fixed list with free text or free text
  only: *"Exclusion reasons yes."* Read as the first: a fixed list, with free text beside it.
- **Map to a vocabulary, deferred**, the practitioner, 2026-11-29: *"reviewing a publication does not necessarily need
  mapping of terms to a vocabulary. If it were, there could be multiple terms in the text to map. I would defer this
  for later."* Appraise works does not map terms; Map a column's terms to a vocabulary is unchanged.

Its design and admission review is [below](#appraise_works-the-design-review-2026-11-29), written before it is
built.

## The literature search, designed 2026-11-27

The practitioner asked for one query generator translating for both sources, and: *"We need the results to be
reproducible and the query to be part of provenance, ontology tracked"*; *"Make sure searches are also timestamped"*;
*"timestamped and user recorded as the one who did the search"*.

**One query, two translations.** The step's settings are the query: concept blocks (a term and its synonyms, OR'd),
blocks AND'd, a NOT block, and filters (years, open access, language, type). The terms table supplies the blocks, one
column for the concept and one for the term; Map to a vocabulary's names and aliases can become synonyms. Each source
gets its own string, shown verbatim before it runs:

| | OpenAlex | Semantic Scholar |
| --- | --- | --- |
| Endpoint | works `search`, or title and abstract only | the **bulk** search: the relevance search ignores operators |
| Operators | `AND`, `OR`, `NOT`, parentheses, quoted phrases | `+`, `\|`, `-`, quotes, `*`, parentheses |
| Filters | separate filter parameters | separate parameters; a filter a source lacks is said to apply to the other only |

Both syntaxes are from knowledge, **to be read against each API's current documentation before the translators are
written**. Each translation is a pure function from the query to a string, pinned by unit tests.

**Reproducible.** **Search** saves what came back with the step, by digest: each work's identifiers (DOI, OpenAlex ID,
Semantic Scholar ID), its metadata and its open-access status. A run reads the saved result and does not search
again, as Street network and Find health facilities read what was fetched. **Search again** saves a new result and
says what changed; every earlier result is kept.

**Timestamped and attributed.** Each search against each source: its start and end in UTC (ISO 8601), and the person
who ran it, from their open identity ([218](218-an-identity-you-carry.md)). Each include or exclude: its reason, its
time and who made it; a changed decision keeps its earlier one. With no identity open, the dialog asks for one before
it searches (proposed; the alternative, a search recorded as not identified and flagged, is for the practitioner).

**Provenance, in the ontology.** The query a `prov:Plan`; each search a `prov:Activity` with `prov:startedAtTime`,
`prov:endedAtTime`, `prov:wasAssociatedWith` the person and `prov:used` the plan; the saved result a `prov:Entity`
generated by it; the appraisal the person's activity, each decision at its `prov:atTime`. The method reported as
PRISMA-S counts: found per source, after duplicates (by DOI), screened, excluded by reason, included. New terms
(search strategy, search, search result, screening decision) through the admission review in
[the ontology audit](../audits/ontology-audit.md), reusing PROV-O, Dublin Core terms and the SPAR ontologies (FaBiO,
CiTO) where they fit, and versioned in `fieldwork-ontology`. Competency questions for [44](44-ontology-competency-questions.md):
*which works did this search find that the earlier one did not?*; *why was this work excluded, and by whom?*

**Checked by:** unit tests of the translators and of the counts from a saved result; a browser test answered from
recorded responses, the service worker blocked; a validation-lab check that rederives the counts from the saved
result and its decisions.

## The syntaxes read, and the translators built, 2026-11-28

Read against each source's own documentation, as the design required: OpenAlex at help.openalex.org (`/api/searching/`,
`/api/filtering/`, `/api/paging/`, `/api/authentication/`, `/access/pricing/`; docs.openalex.org now redirects there),
Semantic Scholar from its OpenAPI description, `graph/v1/swagger.json` (the rendered reference is drawn by script and
could not be read), and its tutorial. Built as `src/literature-query.ts`, pure functions; 9 unit tests in
`tests/literature-query.test.mjs`.

| | OpenAlex | Semantic Scholar |
| --- | --- | --- |
| Endpoint used | `works`, `search.title_and_abstract` | `paper/search/bulk` (`/paper/search`: *"No special query syntax is supported"*) |
| OR, AND, NOT | `OR`, `AND`, `NOT`, upper case; **a minus sign excludes nothing** | `\|`, `+`, `-`; no operator means every term must be present |
| Years | `publication_year:>2013,publication_year:<2021` (no range form documented) | `year=2014-2020`, `2014-`, `-2020` |
| Open access | `open_access.is_oa:true`, an open-access **status** | `openAccessPdf`, a flag that takes no value: a **public PDF** |
| Language | `language:fr` (filter name inferred from the attribute) | **none** |
| Per call | 100 | 1,000, with a continuation token |

Each translation quotes every term that is more than one word, holds anything but letters and digits, or is an
operator word, so nothing a person types becomes an operator. A filter one source lacks is said, in the translation's
notes, to apply to the other only, and the two open-access tests are named as different.

**What a search costs has changed, and the earlier measurement no longer stands alone.** On 2026-11-24 OpenAlex answered
without a key; it still does, but its documentation now prices searches: **$1 per 1,000** (any `search` or `.search`
filter), against a daily budget of **$0.10 with no key, $1 with a free key**. With no key that is about 100 searches a
day per caller; a search with more than five AND, OR and NOT operators is held to **1 a second** without a key, 2 with
one. Cursor paging past the first page needs a key. "Until 27 June 2026 every caller could send 100 requests per
second" is the documentation's own note of the change. A person asking one term at a time stays inside this; a worked
example read by a class at once may not.

**The same query, both sources, one live call each (2026-11-28).** Ebola or Ebola virus disease, and bats or fruit bats,
and mining, 2014 to 2024: OpenAlex **13** works in titles and abstracts, **953** across full text and keywords;
Semantic Scholar **4**. Both answered without a key. Semantic Scholar's first was *"Analysis of J48 Algorithm in
Classification-Ebola Virus"* and OpenAlex's *"Mining industry must adapt to Ebola"*: **data** mining and the **mining
industry**, neither of them exposure in a mine. The finding this record began with holds a third time, now for the
words as well as the rank: a term matches a word, not a meaning. So titles and abstracts are the default, the same
text in both, and searching OpenAlex's full text is a choice the translation names.

Semantic Scholar's bulk search returned `externalIds`, `isOpenAccess`, `openAccessPdf`, `authors` and `publicationTypes`
as asked; a paper with no public PDF carries `openAccessPdf` with an empty `url`, not none. Whether it returns
`abstract` in bulk was not tried. The DOI was absent from that paper's identifiers, so duplicates across the two
sources cannot be found by DOI alone.

**Google Scholar, by hand, the same query (2026-11-28; the practitioner: "We should try it with the same query for
evaluation").** It has no API and its terms forbid automated querying, so its translation is a link a person opens
(`toGoogleScholar`), and this one was opened once in the practitioner's browser: *(Ebola OR "Ebola virus disease")
(bats OR "fruit bats") mining*, 2014 to 2024, **about 5,500 results**. **All ten on the first page were on the
question**: miners, mines and bat roosts, Marburg beside Ebola, with snippets showing *mines* and *miners* where the
query said *mining*. Then each of those ten was looked for in OpenAlex with the same query:

| | Results | Of Scholar's first ten, found |
| --- | --- | --- |
| Google Scholar, full text, its ranking | about 5,500 | 10 |
| OpenAlex, full text and keywords | 953 | **6** |
| OpenAlex, titles and abstracts | 13 | **1** |
| Semantic Scholar, titles and abstracts | 4 | not checked |

OpenAlex's own first ten over full text were about Ebola and mostly not about mining; its thirteen over titles and
abstracts included two of the three irrelevant works named above. So for this question **the words that carry it are in
the body of a paper, not its abstract**, and a search held to titles and abstracts loses nearly all of it.

What this does not establish: one query, one day, one person's Google ranking, which is not reproducible and differs
by who asks. A miss in OpenAlex was looked for by title, and a title it holds differently would read as a miss.
Whether Scholar's ten are *the* relevant ten is a judgement nobody has made; that they are on the question is read from
their titles and snippets. It does argue against titles and abstracts as the default where the exposure is a detail of
the methods, and for Google Scholar as the hand search the reporting guidance already allows for.

**Europe PMC and Global Index Medicus, added the same day** (the practitioner: *"Let's add Europe PMC and Global Index
Medicus"*). Europe PMC's help pages could not be read, by fetch or in the browser (they moved, and the guide's sections
did not open), so its syntax was **tried against its API**, which lists its own 143 search fields; Global Index Medicus
was read in the browser. Both translators are in `src/literature-query.ts`, 13 unit tests in all.

| | Europe PMC | Global Index Medicus |
| --- | --- | --- |
| Holds | PubMed and more, with the full text of an open-access subset | the literature of low- and middle-income countries: AIM, IMEMR, IMSEAR, LILACS, WPRIM, about 2 million records |
| Reached by | its API, no key, a browser allowed (`Access-Control-Allow-Origin: *`) | **a link a person opens**: no public API is documented, and its API host answered 401 |
| Syntax | AND, OR, NOT, parentheses, quotes; `NOT` and `-` excluded alike (4,664 each) | AND, OR, AND NOT, parentheses, quotes, as the portal took them |
| Fields | `TITLE_ABS` titles and abstracts; none, the full text it holds | its default is titles, abstracts and subject headings |
| Filters | clauses: `PUB_YEAR:[2014 TO 2024]`, `[2014 TO *]`, `OPEN_ACCESS:y`, `LANG:eng` | set on its page, not in the link |
| Language codes | three letters, both forms in its records: `fre` 342 Ebola records, `fra` 49; so both are sent | — |

The same query, 2014 to 2024:

| Source | Results | Of Google Scholar's first ten, found |
| --- | --- | --- |
| Europe PMC, with full text | **369** | 5 (9 of the 10 are held) |
| Europe PMC, titles and abstracts | 3 | 1 |
| Global Index Medicus | **0**; Ebola and bats without mining, 11 | — |

Europe PMC's first ten over full text were all on the question, and one was not among Google Scholar's ten: *"Bat-Borne
Pathogens and Public Health in Rural African Artisanal Gold Mines"*. Global Index Medicus holds nothing on mining and
Ebola: its eleven on Ebola and bats came from IMSEAR, WPRIM, LILACS, AIM and IMEMR, in English, Chinese and Spanish,
which is the literature the others hold least of, and the question is not one it answers. **Some of its records show an
abstract marked "Created by AI"**, with the author's own behind *show original abstract*; the translation says to
appraise on the original.

**OpenCitations, for following references** (the practitioner, the same day: *"We can use Open Citations for following
references"*). A different act from searching: from a work already included, the works it cites and the works citing
it, by DOI. Not yet read or built; its documentation is to be read first, as the others' were.

**Full text by default, settled 2026-11-28.** The practitioner, shown the comparisons above: *"yes full text is
better"*. This supersedes the titles-and-abstracts default chosen earlier the same day, which is left standing above as
it was reasoned. OpenAlex and Europe PMC search the full text they hold unless the search is narrowed to titles and
abstracts; Semantic Scholar searches titles and abstracts whatever is chosen, and its translation says so.

**Keys, from a web page (2026-11-28).** Both sources answer a browser's preflight for a key in a header:
Semantic Scholar allows `x-api-key`, OpenAlex `Authorization` (and exposes its `X-RateLimit-*` headers, so the remaining
day's allowance can be shown). So neither key need travel in an address. The practitioner holds a key for each in
Credentials, as `openalex` at `https://api.openalex.org` and `semantic-scholar` at `https://api.semanticscholar.org`
(the Credentials manual). The keyless measurements here spent part of the practitioner's network's keyless day: 28% of
$0.10 by the evening of 2026-11-28.

**Settled, 2026-11-28.** The practitioner, of a search with no identity open: *"Yes for Open Science related
operations, identity should be unlocked."* So the search asks for an identity to be opened before it runs, as the
design proposed, and said of open-science operations generally rather than of this step alone
([219](219-open-science-requirements.md)).

**Open, for the practitioner:** ~~whether OpenAlex searches full text and keywords by default~~ (settled: full text);
whether Fieldwork asks for an OpenAlex key in Credentials, as it does for others (answered: the practitioner made one,
and the Credentials manual says how).

## `find_literature_for_terms`: the design audit, 2026-11-28

Written before the code, as the widget procedure requires (the practitioner, the same day: *"Yes"*, to the audit and a
first slice: the widget, Configure and search, saving what came back, without appraisal yet).

**D1 · Kind and placement.** Decomposed: a table of terms (Tabular data), a query built from it (`literature-query.ts`),
a request to each source, and a table of works. **A residual distinction remains**: *a search is an act, at a time, by a
person, whose result is kept*, so the table it yields is evidence of what the sources held that day, not a computation a
run can repeat. Nothing in the tree keeps a dated, attributed retrieval from several outside sources as one result.
**A primitive, on the palette**, under the name the practitioner gave: *Find literature for each term*.

**D2 · Does it exist already?** Searched: Map a column's terms to a vocabulary (one identity per term from one authority;
it neither searches literature nor returns works), Search a satellite catalog (a dated search kept by digest, the
nearest in shape, but over STAC items, not works), Find health facilities (outside registers, one kind of thing, returns
points), Relate (needs a key that exists). None performs it. Its saved result reuses the catalog search's storage
(`params.search`, kept by digest), and its query reuses `literature-query.ts`; neither is copied.

**D3 · Distinctions and how each is enforced.**

| Distinction | Enforced as |
| --- | --- |
| A search hit is not evidence for the question: it matched words | **limitation**, stated in the receipt and on the result; appraisal (the next slice) is where a person decides |
| A saved result is not the sources today | **run-time check**: a run reads the saved result and never searches; the receipt gives each search's start and end in UTC |
| A search is a person's act | **hard stop** in the dialog: no search with no identity open (settled 2026-11-28) |
| Found is not all there is | **limitation**: each source's reported total beside what was received; a source that refused or failed is named, not counted as zero |
| Two sources' open-access tests differ | **limitation**: the translation's notes, carried into the receipt |
| A hand search (Google Scholar, Global Index Medicus) is not fetched | **out of scope** for this step: a link, recorded in the receipt as not run by Fieldwork |

**D4 · Ports.** In: `terms`, a table (the port type refuses anything else: hard stop). Out: a table, one row per work.
Which column is the concept and which the term is a **validation rule** at run request: an unconfigured node stays a
valid draft. Absent a saved search, the run says *Search in Configure first*, which is a run-time check because the
result does not exist until a person acts.

**D5 · Qualifiers on the input.** The concept is a column of the terms table, not a setting of the step, so a table
written once carries its own grouping. Years, open access, language and full text or titles and abstracts are the
query's, recorded with each search, because they say what was asked, not what the terms are.

**D6 · The workflow, traced.** Question → terms typed in Tabular data (**present**) → optionally linked to Wikidata
(**present**) → the query, shown per source (**this slice**) → search, saved, dated, attributed (**this slice**) →
duplicates across sources by DOI (**this slice**, by DOI only; a work with none is kept once per source and counted)
→ appraisal with reasons (**next slice**) → following references through OpenCitations (**missing**) → a PRISMA-S count
in the write-up (**missing**) → the included works in Notes (**missing**).

**D7 · The name.** `find_literature_for_terms`, settled 2026-11-27. Ports: `terms` in, a table out.

**D8 · Evidence.** Unit tests of the query from a terms table, of each source's answer read into works (from recorded
answers, so no test reaches a network), of duplicates by DOI, and of a refusal (a 429 from Semantic Scholar is retried
with a growing wait, as the key's terms promised, and then named). Real data: the Ebola, bats and mining search, its
answers recorded once from the live sources. A browser test answered from those recordings, the service worker blocked.

**D9 · Effort.** Before: no question of this kind could be asked in Fieldwork; the search happened outside it and left
no record in the workflow. After: one node after a terms table. It adds a palette entry and answers a question that
previously could not be asked.

**D10 · An example.** None yet. What would exercise it: a worked example's literature step, the first candidate being
the Ebola and mining question (experiment 220's DR Congo model) or the Malawi cholera game.

**The first slice, built 2026-11-28.** `find_literature_for_terms` 0.1.0: the query from the terms table, Search in
Configure… with an open identity, each source's answer kept with who and when by digest (the catalog search's storage),
duplicates merged by DOI, and a run that reads the last search. 21 unit tests from answers recorded on 2026-11-28; a
browser test on Chromium and WebKit answered from the same recordings. The recorded first pages of the three sources
share no DOI, so the 14 works kept are 14 received. Not built: appraisal, hand-found works by DOI, OpenCitations, paging
past the first page.

## `appraise_works`: the design review, 2026-11-29

Written before the code, from the practitioner's decisions above. **Proposed, not approved**: nothing here is built.

**D1 · Kind and placement.** Decomposed: a table of works (Find literature for each term), a person reading each one,
a decision with a reason, and notes written from what was read. **A residual distinction remains**: *an include or
exclude is a person's judgement, at a time, with a reason, and a changed judgement keeps the one it replaced*. A
search hit matched words; an included work was read and judged. Nothing in the tree keeps a dated, attributed decision
per row with its history. **A primitive, on the palette**, named by the practitioner: *Appraise works*.

**D2 · Does it exist already?** Searched by input and output: Find literature for each term (finds, never judges);
Filter or Select rows (keep rows by a rule over values, not by a person's reasoned decision per row); Data quality's
recorded edits ([214](214-editing-a-table-inline.md): versioned and attributed, but a correction of a value, not a
judgement about a record); Find health facilities (records a person's choice among candidates; points, not works);
Map a column's terms to a vocabulary (picks one identity per term; deferred above). Notes' Add note dialog writes
authored notes, but about nothing it can show. **None performs it.** Reused, not copied: the kept, attributed result
of the literature search (`params.search` by digest, identity from [218](218-an-identity-you-carry.md)); `AuthoredNote`
and its two questions, *Whose words?* and *Whose argument?* ([183](183-forms-of-a-note.md)); References from cited
works (`src/references.ts`).

**D3 · Distinctions and how each is enforced.**

| Distinction | Enforced as |
| --- | --- |
| A decision is a person's act | **hard stop** in the dialog: no decision with no identity open, as the search |
| A changed decision does not erase the earlier one | **run-time check**: decisions are appended, each with who and when; the latest is the one in force |
| An exclusion at full text has a reason | **validation rule**: a full-text exclude with no reason chosen or written is refused in the dialog; at title and abstract a reason is optional, as PRISMA counts only the number |
| An undecided work is not an excluded one | **limitation, stated**: the output says how many are undecided; *included only* never counts them as excluded |
| A quote is the source's words | **run-time check**, where the passage was taken from text kept on the step: the quote is held against that text's digest. A pasted passage is recorded as pasted, not checked |
| A work's DOI is not its full text | **limitation**: the step says, per work, whether it read an abstract, an open full text, or nothing in Fieldwork |

**D4 · Ports.** In: `works`, a table, refused unless it carries the work identifiers Find literature writes (a
**validation rule** at run request; an unconnected node is a valid draft). Out, two tables (decided 2026-11-29,
below): *works*, one row per work, with its metadata and its decision at each stage, a setting giving *included only*;
and *authored notes*, one row per note with its provenance and the works it is about. Authored notes also go to Notes, `about` this node, `cites` their works; References
then lists every work a note cites.

**D4a · Block or assembly?** A block. Screening and note-writing could be split in two, and the practitioner put
them together: *"The second widget is also where we make authored notes."*

**D5 · Qualifiers on the input.** A work's identifiers, title, year and open-access status are the works table's,
carried from the search, not re-entered here. The decision, its reason and who made it are this step's.

**D6 · The workflow, traced.** Terms (**present**) → search, kept, dated, attributed (**present**) → the works found,
read in Configure (**present**, 0.207.0) → each work opened by its DOI (**this widget**) → abstract read in Fieldwork
(**this widget**: kept from the search where the source sent one) → open full text read by section (**this widget,
unmeasured**: whether Europe PMC's full text can be fetched from a browser is not yet tested) → passage highlighted,
note written (**this widget**) → include or exclude with a reason (**this widget**) → a count for a PRISMA flow in the
write-up (**missing**) → References from cited works (**present**).

**D7 · The name.** `appraise_works`, *Appraise works*, decided 2026-11-29. Ports: `works` in, a table out.

**D8 · Evidence.** Unit tests: a decision appended, changed and read back with its history; an exclusion with no reason
refused; *included only* against all; a quote held against its kept text and a changed character caught; a note citing
two works reaching References. Real data: the Ebola, bats and mining search already recorded. A browser test answered
from recordings, the service worker blocked.

**D9 · Effort.** Before: appraisal happened outside Fieldwork, in a spreadsheet or a reference manager, and left no
record in the workflow; notes citing a work were typed into Notes with the DOI by hand. After: one node after Find
literature. It adds a palette entry and answers a question that could not be asked.

**D10 · An example.** None yet; the same candidates as the search, the Ebola and mining question first.

**Decided by the practitioner, 2026-11-29**, on the two questions left open here: *"Exclusion: It should be two
stages, title and abstract, then full text. As PRISMA. For authored notes, here's my idea, two tables (1) Table one is
one row per publication/work reviewed, with DOI, title, authors, journal citation whatever structured metadata we can
get from publication. (2) Table 2 is authored notes and provenance, so one authored note can be about a few records
(example when pointing out several papers agree or disagree on some topic)."* Recorded as said. What it changes above:

- **Two stages.** A work is screened on its title and abstract, then, if not excluded there, on its full text. Each
  stage has its own decision and reason, each with who and when. A work excluded at the first stage has no second; one
  not yet screened at either is counted as such, never as excluded. The counts a PRISMA 2020 flow needs (found,
  duplicates removed, screened, excluded at each stage with reasons, included) are read from the decisions.
- **Two output tables.** *Works*: one row per work, with what the sources said of it (DOI, title, authors, journal,
  year, volume, issue, pages, open-access status, where each source gives them) and its decisions at each stage. A
  column a source does not give is empty and said to be, never filled in. **A gap this finds in the search:**
  `find_literature_for_terms` 0.1.0 keeps the first three authors and a count of the rest, and no volume, issue or
  pages (`Work`, `src/literature-search.ts`), so the search must keep every author and those fields before this table
  can hold them; a search kept before then says it has three.
- **Authors, the practitioner's two options, 2026-11-29:** *"(1) Full set of authors should be kept (for example,
  study about author collaborations so those authors can be standardized via ORCIDs) (2) Only first 3 (to help
  distinguish one publication from another."* Measured on the recorded Ebola, bats and mining answers: OpenAlex's five
  works carry 49 authors, 34 with an ORCID; Europe PMC's five, 38 authors, 19 with an ORCID; Semantic Scholar gives
  its own author identifier and no ORCID. Proposed: keep every author with any ORCID a source gives (the first), and
  show the first three and a count where a work is told apart from another (the second), since the second is read
  from the first and the first cannot be recovered from the second without searching again. **Settled by the
  practitioner's next statement**, 2026-11-29: *"Author and institution networks can be studied too"*, which needs
  every author: keep them all, show three. *Authored notes*: one row per note, with its
  text, its answers to *Whose words?* and *Whose argument?*, its section, its author, when it was written, the passage
  it was taken from where there is one, and the works it is about.
- **Not settled: how a note about several works is written in one row.** Either one column holding the DOIs, separated,
  which reads as one row per note but cannot be joined on; or a third table, one row per note and work, which joins
  and reads as long. Proposed: the first, since a reader sees one note per row and the step's own Notes and References
  already know which works a note cites.

**The practitioner, 2026-11-29**, on where notes are kept: *"Notes should be editable and viewable in two places,
because they need to be (1) In the widget that produces them, (2) and in the Notes section where they actually get
used / assembled."* Recorded as said. Read as one note in two views, not two copies: a note written in Appraise works
is the same `AuthoredNote` that Notes shows, and an edit in either is an edit to it. The *authored notes* table is
made from those notes at run time, so it always says what Notes says.

**Exclusion reasons, and whether PRISMA fixes them.** Asked by the practitioner, 2026-11-29: *"propose exclusion
reasons from PRISMA if those standardized reasons exist."* **They do not.** The PRISMA 2020 flow diagram's templates
give the full-text box as *Reason 1*, *Reason 2* and so on, for the authors to name
([prisma-statement.org](https://www.prisma-statement.org/prisma-2020-flow-diagram)); published reviews name their own.
Two things the template does fix: records excluded at title and abstract are a count, with no reasons asked; reports
excluded at full text are counted by reason. And a footnote asks how many were excluded by a person and how many by
an automation tool; in Fieldwork every decision is a person's, so the second is zero and said to be. Not read: the
explanation and elaboration (Page et al., BMJ 2021;372:n71), which may say more.

What changes in D3: **an exclusion at full text has a reason (validation rule); one at title and abstract may.**

**A proposed starting list, for the practitioner to rewrite** (the reasons are product text): the question's own
parts, as reviews name them, then the kind of report. Population · exposure · comparison · outcome · study design ·
setting · not a primary study (review, commentary, editorial) · conference abstract only · language · outside the
years · duplicate not caught by DOI · full text not available · other, written. Drawn from the categories published
PRISMA 2020 diagrams use, not from any standard.

**Reasons are for inclusion too, and several**, the practitioner, 2026-11-29: *"some of the reasons for inclusion can
be for inclusion too, and it may be more than one."* Recorded as said. Read as: the list is of the review's criteria
(population, exposure, study design and the rest), and a decision at either stage names one or more of them, each as
met or not, with free text beside. An include then says which criteria it met; an exclude, which it failed.
**What this opens:** the PRISMA full-text box counts reports by reason, and a report excluded for two reasons is
counted under both unless one is named first. Either each exclude names a main reason, so the counts add up to the
reports excluded, or the diagram says the reasons overlap. Not decided.

**What CHSP's screening does, read 2026-11-29.** The practitioner: *"In CHSP digital twins, there is an automated
workflow for screening papers but there is a human stage, exclusion. There are reasons for exclusions I remember - not
right genre (publication year), not right topic, not right domain. You can look it up."* Read only, in the Community
Health Simulation Platform (digitaltwin-aas, `digitaltwin/`), the practitioner's and JLT's work:

| CHSP | Where | What it is |
| --- | --- | --- |
| **Genre** | `docs/design_role_driven_extraction.md` §5.2; `src/chsp/ui/screening.py` | the article type, not the year: commentary, editorial or opinion · narrative review · primary research (RCT, cohort, cross-sectional, case-control) · program evaluation · systematic review or meta-analysis · case report or series · guideline · modelling study. Seeded from the source's own publication type (OpenAlex, Semantic Scholar), then confirmed by a person |
| **Topic and setting** | `docs/adr/0028-structured-gap-query.md` | the query's PICOTS: population, intervention or exposure, comparison, outcome, timing (the years, rendered as each source's date filter), setting (a place ladder, required) |
| **Domain** | the same ADR, *the domain anchor* | the twin's disease or pathogen, fixed for the twin, so a query cannot drift off it |
| **The decision** | `src/chsp/evidence/roles.py` | not include or exclude but three: a parameter candidate, a context attestation, or excluded as irrelevant; the binary decision was migrated into these |
| **The reason** | `src/chsp/ui/screening.py`, `tests/test_ui_screening.py` | free text (*off-topic venue*, *out of scope*), allowed blank; a duplicate is recorded as `duplicate_of:` the kept one |
| **Two gates** | `src/chsp/evidence/credibility.py` | nothing is excluded or down-weighted automatically: *"that is a human call (two-gate)"* |

What it suggests here, proposed: the criteria list is CHSP's axes, **domain**, the PICOTS **population, exposure,
comparison, outcome, timing and setting**, and **genre** as its article types, seeded from the source's publication
type where one is given and confirmed by the person, plus *duplicate* and *full text not available*. The year sits
under timing, not genre. CHSP's three-way decision says something the practitioner said above: an included work is
included *for* something. **Not carried over, for now:** CHSP's AI document summary and genre classifier. The
practitioner, 2026-11-29: *"I think in the genre classifier, I let the classifier classify and then I review the
classification, still a human gate. We can make it an option in the future."* Recorded as said: in CHSP the
classifier proposes and the person confirms, so the decision stays the person's. A future option, not built and not
designed; until then the genre starts from the source's own publication type and the person sets it.

**A DOI is checked, not trusted.** The practitioner, 2026-11-29: *"I remember also doing DOI hunting in CHSP,
classifier might not detect DOI but I always verify. And DOIs may be faulty too so I test that DOIs resolve to the
right publication. In our case, the DOI will either be copy/pasted or in the metadata."* Recorded as said. What CHSP
does, read only:

| CHSP | Where | What it does |
| --- | --- | --- |
| Resolve before keeping | `src/chsp/ui/screening.py`, `resolve_identifier` | a pasted DOI (a `https://doi.org/` or `doi:` prefix stripped) is looked up first; one that does not resolve is reported and never stamped: *"a wrong DOI is worse than none"*. Recorded as the person's act |
| The right publication | `src/chsp/evidence/verify.py`, `verify_doi` | Crossref's title for the DOI against the expected title (a similarity of 0.6 or more) and its year; a mismatch says what the DOI resolves to instead |
| Hunting | `verify.py`, `doi_candidates`, `search_doi` | for a work with no DOI, candidates from a Crossref search by title, scored, for the person to choose |
| A bad DOI kept earlier | `screening.py`, `resolve_dois` | a DOI that stopped resolving is removed and the work marked unresolved, not left in place |
| Unresolved is not bad | `src/chsp/evidence/credibility.py` | *"cannot screen yet (needs a DOI/PMID), NOT bad"* |

Proposed for Appraise works, where a DOI comes from a source's metadata or is pasted: each DOI is looked up and the
title and year it resolves to are shown beside the work's own, for the person to judge; a DOI that does not resolve is
said to, and kept out of the citation until corrected; a work with no DOI can be given one, pasted, checked the same
way. Shown rather than scored: CHSP's 0.6 is a chosen threshold, and here the person reads the two titles. Where the
check is made, in Find literature as works arrive or in Appraise works as they are read, is not decided. **Not
measured:** whether Crossref answers a browser directly, and how a DOI registered elsewhere than Crossref (DataCite,
for data and some reports) is looked up. **Not established:** how often CHSP's reviewers used each
reason; the reasons are free text there, so no count by reason exists to read.

**Layout, a first sketch to react to.** Left, the works list: decision, reason, number of notes. Right, the selected
work: its abstract, its open full text by section, its notes. Select text, then **Note from this passage**; tick
several works, then **Note on these works**. A highlight is kept as the W3C Web Annotation text-quote selector (the
exact passage, a few words either side), with the section's title and the kept text's digest. Text at least 14 px;
every action a visible button.

**Full screen, the one exception.** The practitioner, 2026-11-29: *"The Appraisal might be the exception widget to
have a full screen configuration because full text has to be read and annotated."* Recorded as said. Every other
Configure dialog is the standard one ([186](186-one-standard-inspector.md)), at most 1,100 px wide (`.config-dialog`),
which leaves a reading pane of a few hundred pixels beside a works list. Proposed: Appraise works' Configure fills the
window, with the standard dialog's title, Apply and Cancel, and Escape leaving it as it leaves the workbench's full
screen. **Not established:** that a full window is what reading at 14 px or larger needs, rather than a wider dialog;
that is checked on the first build with the Ebola search's works.

**Loaded on first use.** The practitioner, 2026-11-29: *"And can we make the 2 widgets lazy load?"* Find literature
now does (0.2.0): its Inspector is drawn from a small module, and Configure…, the query translators and the search
are a chunk of their own, fetched when Configure… is first pressed (`src/literature-config.ts`;
`tests/literature-search.browser.mjs` asserts it is not fetched before and is fetched once then). Measured on the
build: `app.js` fell from 621,351 to 612,091 bytes, and a 6,123-byte chunk holding the translators and the search is
no longer loaded at startup, about 15 kB in all. Small, because the code is; the larger point is the pattern
experiment 215 set for packs. The chunk is in the service worker's list, so it loads offline too. Appraise works is
built the same way from the start: its Inspector small, its full-screen Configure… and its reader loaded when opened.

## The literature steps in the ontology, and in their receipts, proposed 2026-11-29

The practitioner, 2026-11-29: *"All of the above should be represented in our FW ontology and just the same, when
processing literature, it should show N3 receipts as a result of that mapping."* Recorded as said. Today the search's
receipt says that a search ran, by whom, when, against which sources and how many works came back
(`fw:LiteratureSearch`, `ontology/fieldwork.ttl`); it names no work. None of its 12 terms carries an
alignment in `ontology/vocabulary-basis.json`.

**The rule already in force:** names come from existing standards, aligned rather than renamed, and *no standard
names this* is a dated finding with the standards checked (`vocabulary-basis.json`). So each thing below has a
standard proposed first, and a `fw:` term only where none was found. The standards are named from knowledge and are
**to be read against each one's current specification before any term is written**, as the source syntaxes were.

| What | Proposed | Standard |
| --- | --- | --- |
| A work found | the DOI's own IRI, `a dcterms:BibliographicResource`; `bibo:doi`, `dcterms:title`, `dcterms:issued`, `dcterms:isPartOf` its journal | DCMI Terms, BIBO |
| Its authors | `dcterms:creator`, each an ORCID IRI where a source gives one, its name otherwise | DCMI Terms, ORCID |
| Its genre | a FaBiO class (journal article, review article, editorial, case report and so on), beside the source's own type as it was given | FaBiO (SPAR) |
| Found by this search | candidate `fw:foundWork` from the search to each work; PROV relates activities to what they make or use, and a search neither makes a work nor uses it | none found yet: PROV-O, DCTERMS, BIBO, FaBiO to check |
| Who searched | `prov:wasAssociatedWith` the person, beside the `fw:searchedBy` already written | PROV-O |
| A DOI checked | an `earl:Assertion`: the test *this DOI resolves to this title and year*, `earl:outcome` passed, failed or can't tell, `earl:assertedBy` the person, with the title it resolved to | EARL, already used here |
| A screening decision | a `prov:Activity` per decision, by a person, at a time; its stage (title and abstract, full text); include or exclude; a changed decision `prov:wasRevisionOf` the one it replaced | PROV-O |
| The criteria | a `skos:ConceptScheme` of the review's criteria, each a `skos:Concept`; a decision names the ones met and the ones failed | SKOS; the PICO ontology (Cochrane linked data) to check for the PICOTS axes |
| An authored note | an `oa:Annotation`: its body the person's text, its target the work, a passage held by `oa:TextQuoteSelector` (`oa:exact`, `oa:prefix`, `oa:suffix`); `dcterms:creator`, `dcterms:created` | Web Annotation |
| A note on several works | `cito:cites` each; *the source's exact words* as `cito:includesQuotationFrom` | CiTO (SPAR); which CiTO properties match *Whose words?* to check |
| The PRISMA counts | each count a property of the appraisal: found, duplicates removed, screened, excluded at each stage by criterion, included | none known; PRISMA has no ontology found yet |

**In the receipt.** Each step's N3 states these for what it did: the search, every work it kept and the source it
came from; Appraise works, every decision, every DOI check and every note, with who and when. The receipt is shown
in the Inspector as every step's is, so a reader sees the mapping, not only a count.

**What it costs.** Four standards new to the vocabulary (BIBO, FaBiO, CiTO, Web Annotation), each an `adopted`
entry in `vocabulary-basis.json`, and a receipt that grows with the works found: the Ebola search's 14 works would be, by estimate, some
200 statements. **Not established:** that a reader of the receipt follows a work from search to decision to note;
that FaBiO's genres cover CHSP's list (programme evaluation and modelling study are the doubtful two).

## Literature as data, a direction, 2026-11-29

The practitioner, in a run of statements the same day, recorded as said:

- *"Is it possible to visualize literature along a temporal scale like this: https://timeline.knightlab.com?"*, then
  *"This is from the perspective of literature as data using epidemiology tools"*.
- *"Author and institution networks can be studied too"*.
- *"Literature can also be mapped if literature has spatial provenance"*.
- *"Hopefully this approach can shine a light on open science inequalities in production and access."*
- *"And FW itself can help facilitate open science publications where gaps exist."*
- *"Many parts of that road remain unpaved and untrodden. This is where we will enable FW to provide the most value."*

**Read as:** the works table is a line list, one row per work, read by time, place and person with the tools already
here.

| Epidemiology | The literature | In Fieldwork today |
| --- | --- | --- |
| Epidemic curve | works by year of publication | Group a table, then Chart |
| A rate, not a count | works a year over all works that year, since publishing grows | Rate; the denominator is not yet fetched |
| Unusual counts | years with more works than expected | Detect unusual counts |
| Place | where a study was done, from MeSH geographic headings where a source states them or a passage the person highlights; where its authors work, from their institutions (ROR) | Join table to area, then Map |
| Place, graded | the setting against the study area: direct, adjacent, national, regional, global | CHSP's grades, in [220](220-a-disease-model-configured-from-its-evidence.md) |
| Person, and contact | authors (ORCID) and institutions (ROR) as a co-authorship network: clusters, central authors, bridges | Transmission chains draws a network; whether it takes co-authorship pairs is not checked |

**What it would show:** who studies a place (works about a country with an author based there, and in which
position); who can read it (open-access status mapped by study setting); language and venue; and where in the
network the institutions of the places studied sit. **And then**, where the gaps are, a practitioner there doing the
study in Fieldwork, writing it from their own notes, and depositing it openly with a DOI (the Zenodo community, at no
charge), so the next search finds it.

**The time view.** A chart of every work at its year, coloured by its decision, is a new kind for Chart, not a new
widget. TimelineJS (Knight Lab) tells a story one slide at a time; it fits an export of the included works with their
authored notes for a write-up, not the analysis, and loads from its own servers by default.

**Cautions carried with it.** Publication date is report date, not onset. The indexes are themselves unequal, better
for the Global North and for English, so an absence of works about a place is a finding about the indexes as much as
the literature, and every count says which sources it came from. An authors' country is not the setting studied. A
co-authorship is who publishes together, not who works together.

**What it needs from the steps.** Every author kept, with any ORCID; institutions with their ROR identifiers; paging
past each source's first page; the place of each study with how it was found; the open-access status as each source
gives it. **Not established:** any of it run on a works table; whether OpenAlex gives the total works a year; how much
of a search carries MeSH geographic headings; whether OpenAlex's institutions carry ROR in the recorded answers.
A direction, not a plan: no dates.

## The sources, revised, 2026-11-30

**Semantic Scholar removed.** The practitioner: *"It's not very reliable, let's remove it from our list of resources."*
And: *"The unreliability is a tradeoff to what it offers."* Measured first: from a page, a refused key (403) and too many
requests (429) both arrive without the header a browser needs, so neither can be read; with the practitioner's own key,
outside a browser, 4 of 12 requests three seconds apart were answered, and from a page 2 of 6, without a key 0 of 6. A
step saved with it opens without it; a search kept before still names what it found.

**Added, each measured from a page before it was built** (*"We can add some more options to our list that we did not
add yet"*, *"Pubmed Central, MedArxiv"*, *"Let's add SciELO and LILAC"*, *"What about the COCHRANE database for
systematic reviews?"*):

| Source | How | Measured |
| --- | --- | --- |
| PubMed Central | searched, through NCBI's E-utilities: the IDs, then their summaries | 5 of 5 answers readable; 16,038 works for *field epidemiology*; Entrez adds MeSH headings, and what it searched is kept |
| medRxiv | inside Europe PMC, which holds its preprints; *Leave out preprints* removes them | medRxiv's own API has no keyword search (404); 64 of its works for *field epidemiology* in Europe PMC |
| Cochrane reviews | *Cochrane systematic reviews only*, by ISSN 1469-493X in every source | the Cochrane Library refused an automated request (419); 34 reviews for *ebola* in OpenAlex, 41 in Europe PMC |
| SciELO, LILACS, the Cochrane Library | links a person opens, as Google Scholar and Global Index Medicus are | SciELO's and the Virtual Health Library's searches answered with a security check (403); the BVS API needs a key |

**BIREME's terms, read 2026-11-29:** the BVS search API is a beta for registered users, each with an identification key
sent in an `apikey` header and asked for through a form; no terms of use, licence or rate limit were found. LILACS
stays a hand search until a key is granted and its terms are read.

**A work found by hand is added by its DOI** (built 2026-11-30), closing what the hand searches left open: the person
types the DOI and where they found it; Crossref's record is shown (Crossref answered a page readably, and a DOI it does
not know with 404, measured); the person adds it, recorded with who, when and where; the run's table lists it after the
works searched, once. Nothing is sent to Crossref but the DOI. **Not established:** that a SciELO or LILACS link
opens the right search on every browser; it was not opened.

## The works as JSON lines, 2026-11-30

Built in `find_literature_for_terms` 0.4.0: every author kept as each source described them, and **Save the works as
JSON lines** in Configure…, one work a line, every field. Asked of a table shape for authors and countries, the
practitioner answered: *"Perhaps save this as JSON or JSONL to capture the details of the results"*. Then, of the file:
*"It's almost like the JSONL models the evidence extracts"*, and *"Perhaps this is the only widget with a JSONL
output"*. Recorded as said, for the design of `appraise_works`.

Checked the same day: it is the only place Fieldwork writes JSON lines; it is a download from Configure…, not a port,
and the works table is still what flows to the next step. A port carrying the works whole would be a new port type, a
custom stud under D4, with Appraise works its natural reader; that is decided with Appraise works' design, not here.

Measured on the 25,634-work search (three terms, open access, 2020 to 2025): 191,818 authors of works, 59% with an
ORCID iD, 69% with an institution's ROR ID and country; 71% of works with at least one country; 195 countries. The
saved search is 85 MB, 50 MB before the authors were kept.

**Not decided:** the table shape for authors and countries (one row per work, author or country of a work, chosen on
the step, was proposed and not chosen).

### The receipt points to the store, 2026-11-30

The receipt proposed above names every work. With every page read, the 25,634-work search would make it some 400,000
statements, where 200 were estimated for 14 works. Asked, the practitioner chose to point to the store: the receipt
names the JSON lines by SHA-256 (`spdx:checksum`, `spdx:checksumAlgorithm_sha256`) and count, as a `dcat:Distribution`,
and each line carries the standard names through `ontology/literature-works.context.jsonld`. Read the same day: DCAT 3
(`spdx:checksum`, its range `spdx:Checksum`, `spdx:checksumValue` an `xsd:hexBinary`; `dcat:mediaType` an IANA type),
SPDX 2.2's terms, BIBO 1.3 (`bibo:doi`; `bibo:issn` on a `bibo:Collection`, so on the journal, not the article), and
IANA's register, which has no JSON Lines type. **Not done:** FaBiO genres; the context is checked by its mappings, not
expanded by a JSON-LD processor, none being installed.

### The works as a store, its tables as marts, 2026-11-30

The practitioner, the same day, recorded as said:

- *"The JSONL output is like a database that's queryable downstream. We have not implemented this model before. In
  particular I am not sure how we will record full text"*
- *"If we configure the Appraise widget to output different predefined tables we can manipulate those tables with our
  other processing widgets."*
- *"It's almost like by answering specific questions those predefined tables function like data marts in a data
  warehouse."*
- *"Maybe we do not need to keep full text. We just need to keep notes about the full text."*

Read against what exists, not yet a design: the table shape left undecided above would be one mart among several (works
for screening, authorships for networks, work by country for the map, journal by year for reach, decisions with
reasons for the PRISMA flow, the notes), each a fixed shape the table widgets already read. A note about a full text
could be anchored without the text, by the work's DOI and the passage quoted with its surrounding words (the W3C Web
Annotation model's text quote selector), so no licence decides what is kept. **Open:** which marts; what a note does
when a revised paper no longer holds its passage.

**Decided, 2026-11-30:** *"Appraise works for marts."* Find literature keeps one works table and the JSON lines; the
predefined tables come from Appraise works. The table shape left undecided above is decided by this: one row per
author, or per country, of a work are marts of Appraise works.

**How the marts come out, decided 2026-11-30.** A widget gives one output (`NodeDefinition.output`, experiment 47's
finding), and the marts are six. Asked, the practitioner chose a step after Appraise works: Appraise works gives the
works with their decisions, each work carried whole; a small step after it chooses the mart (authors, countries,
journal by year, decisions with reasons, notes), one node a mart, the decisions kept in one place. Not chosen: several
output ports (a change to the base contract) or a *Gives* setting on Appraise works.

**Named, 2026-12-02.** The step after Appraise works, proposed as *Table of appraised works*, was named by the
practitioner: *"Table of appraised works as a label is misleading when there are actually several types of tables"*,
then *"Appraisal summaries"*. The step on the canvas now shows which summary it makes.

### Concepts, NLP and parameters from literature, 2026-11-30

The practitioner, recorded as said:

- *"On the other hand if we want to extract concepts and ontology annotations from full text through a service like
  bioontology.org we can keep the results from the service as well. I have the API key for that service."*
- *"This is good for latent semantic analysis, topic clusters."*
- *"We are entering NLP territory so now is the time to think of basic NLP pipelines"*
- *"Then for ABM when we use literature to extract parameters for disease models we need a way to record that from
  literature. Parameters derived from literature are like special notes. They hold classes of model parameters plus
  any authored narratives."*
- *"So should it be JSONL or JSON?"*

Answered the same day, a proposal and not a design: JSON lines for collections of records, each a line pointing to its
work by `@id`, each collection its own file with its own digest, so a receipt naming one stays true when another grows
(works; annotations from a service; authored notes; parameters from literature); JSON for single documents (the
context, a review's criteria, a model's parameter set citing the parameter records it uses). Annotations would keep
the ontology class, the matched words and their offsets, the service, its version and the time, and not the text sent;
a parameter from literature would keep the work, the passage, the parameter's class, value, unit, distribution and
uncertainty, and the person's reasoning. A pipeline would add one collection a step (works, text read and not kept,
annotations, topics or LSA, marts), each with a receipt naming what it read and wrote by digest. BioPortal's Annotator
matches terms against ontologies; it is not a generative model.

**Open:** BioPortal's terms of use and limits on the text sent, and what a licence allows to be sent (open-access works
and abstracts are the safe start); whether a standard vocabulary for disease-model parameters exists; which topic and
LSA methods run in one browser tab. The key the practitioner holds was not read or used.

## Appraise works built, 2026-11-30

Built from the design review above and the decisions after it: `appraise_works` 0.1.0 and `appraised_works_table`
0.1.0, the step after it that makes the marts.

| Built | Not built |
| --- | --- |
| Two stages, title and abstract then full text; a full-text decision only after inclusion on the first | Notes: a note from a passage, a note on several works, the *authored notes* table, Notes and References |
| Each decision names criteria met or failed, with words beside them; kept with who and when, appended | The DOI checked against Crossref |
| A full-text exclusion refused with no reason; no decision with no identity open | Full text read in Fieldwork, by section |
| Configure… fills the window: the works by where they stand, found by title or DOI; the chosen one with its DOI, abstract and both stages | A PRISMA flow diagram drawn; the counts are in the receipt |
| Every work with where it stands, or the included only; the receipt gives PRISMA's counts and says how many are undecided | A main reason per exclusion: a report excluded for two reasons is counted under both, and the receipt says so |
| Marts: one row per author, one row per country of a work, works by journal and year, every decision | |
| Decisions in the payload store, by digest under `appraisalRef` | |

The criteria are the proposed starting list above, for the practitioner to rewrite.

**Found on the way, and fixed with a test that failed first.** Find literature's search was kept inline in local
storage, which holds about 5 MB, so a search of every page could not be saved: on 6,000 made-up works, about 7 MB,
the page said *"Workflow could not be saved"* and the node was lost on reload. It now goes to the payload store, as a
satellite catalogue search does (`tests/literature-search-store.browser.mjs`). The naming check read any *ise* in an
identifier as a British spelling, so `appraise_works` failed it; it now fires on the *-ise* ending only where *-ize* is
the other spelling (`tests/widget-naming.test.mjs`).

**Validation, 2026-11-30.** `tests/appraise-works.test.mjs`, 10 tests on a worked set of four works and six
decisions, every row stated by hand: a decision changed and its history kept; the three refusals; PRISMA's counts; every
work and the included only; each mart, and the countries mart counted and joined to the world's countries by code.
`tests/appraise-works.browser.mjs`: decided in the full-screen dialog with a test identity, refused at full text with
no reason, changed, applied, run, the decisions kept by reference and read back after a reload. Node and Chromium.

**Observed by the practitioner, 2026-12-04.** On Edge for Windows, with the open-access example changed: a work
included, the project backed up, and the backup imported again, with the decision on the work still there. The version
was the one deployed that day, so before decisions were kept as they are made (Appraise works 0.3.0): the decision had
been applied. Observed once, by one person, on one browser. Not observed: a backup imported on another device, or
decisions kept and not yet applied going through a backup.

**The practitioner observation, written before it is made.** Shown the counts line on a real search, can a reader tell
*not yet screened* from *excluded*, and is *awaiting full text* read as a decision or as work still to do?

**What this does not establish.** That the criteria list suits a review: it is a proposal. That 50 works a page is
usable for 25,000. That a full window is what reading at 14 px needs. That any decision recorded here is right.

## What exists (inventory, by input and output)

| Widget | In | Out | Could it do this? |
| --- | --- | --- | --- |
| Relate a column from another table | two tables | table | brings a column across a key that already exists; nothing makes the key |
| Apply ruleset | table | table | concludes a term from a **local** declared vocabulary; resolves nothing outside |
| Find health facilities (from a list) | table | points | **the near neighbour**: resolves names against outside registers, classifies the outcome, keeps ranked candidates and records the practitioner's choice. One kind of thing, and it returns points |
| Tabular data (Type or paste) | — | table | already makes the table of search terms question 1 starts from |

**Found:** nothing resolves a local term to anything outside the workflow, and nothing carries a person's appraisal
of what a search returned.

## What this does not establish

That Wikidata or OpenAlex is right about anything. Four terms and one search are enough to rule out taking the top
hit and nowhere near enough to state a rate. Nothing is known here about what share of any country's administrative
units resolve, or about coverage of literature from low- and middle-income settings — which is the coverage that
would matter most and is the likeliest to be thin. Whether a generic client name satisfies Wikimedia's User-Agent
policy for a tool many people run is unresolved. No worked example uses any of this.

## Appraisal guides by study design, researched 2026-12-04

The practitioner, 2026-12-04: *"It might be also very helpful for literature review for the user to have review guides
for evidence based practice … For example manual can link to guides for reviewing case control, cohort, randomized
control, etc. studies. Is this doable with current state of evidence based practice in public health?"*

**Yes.** Every established tool is free to read and free to link. Whether one can be built into the dialog depends on
its licence, which differs by tool. Read on the publishers' own pages, 2026-12-04; nothing was downloaded. **[NV]**
marks what could not be confirmed there.

### Which tool for which design

| Design | Tools | Kind | Built in? |
| --- | --- | --- | --- |
| Randomised trial | RoB 2 (Cochrane, 2019; cluster and crossover 2021); CASP RCT; JBI RCT (2023) | RoB 2: risk of bias, judged by domain; CASP, JBI: checklists | RoB 2 is CC BY-NC-ND 4.0: verbatim only, and an in-app form may count as an adaptation, so ask first. CASP is CC BY-NC-SA. JBI needs permission |
| Non-randomised intervention | ROBINS-I V2 (posted 2025-11-20, still a draft) | Risk of bias | CC BY-NC-ND 4.0, as RoB 2 |
| Cohort, exposure | ROBINS-E (2024); CASP cohort; JBI cohort (2025); Newcastle-Ottawa | Risk of bias; checklists; Newcastle-Ottawa a star score | ROBINS-E CC BY-NC-ND; CASP CC BY-NC-SA; JBI and Newcastle-Ottawa "all rights reserved", link only |
| Case-control | CASP; JBI; Newcastle-Ottawa | Checklists; star score | As above |
| Cross-sectional, prevalence | AXIS (BMJ Open 2016); JBI analytical cross-sectional (2026) and prevalence | Checklists | AXIS is CC BY-NC 4.0, its 20 items in the open article's Table 2 |
| Any quantitative design, public health | EPHPP Quality Assessment Tool (2010); NHLBI study quality tools (2021) | Strong/moderate/weak by component; good/fair/poor | EPHPP: ask, and its official home is not confirmed **[NV]**. NHLBI: a web page, likely public domain as US government work **[NV]** |
| Qualitative | CASP; JBI (2024) | Checklists | CASP CC BY-NC-SA |
| Mixed methods | MMAT (2018) | Checklist | Licence **[NV]** |
| Systematic review | AMSTAR 2 (BMJ 2017); ROBIS; CASP | Confidence rating; risk of bias | AMSTAR 2's article is CC BY 4.0, its supplement's terms **[NV]**; ROBIS: ask |
| Diagnostic accuracy | QUADAS-3 (Ann Intern Med 2026, supersedes QUADAS-2) | Risk of bias and applicability | Ask |
| Economic evaluation | CHEC list (2005), not for models; JBI; CASP | Checklists | CHEC for education and research only: ask |
| Outbreak report | **No appraisal tool exists.** ORION (2007) is a reporting guideline | — | Appraised by its analytic design: cohort or case-control |

### What they are not

- **Reporting guidelines are not appraisal tools.** STROBE says its checklist "is not an instrument to evaluate the
  quality of observational research"; EQUATOR says the same of all of them. These include CONSORT 2025, STROBE and
  PRISMA 2020; Appraise works already counts PRISMA's flow.
- **GRADE** rates the certainty of the whole body of evidence for one outcome, not a single study.
- So, three kinds of guide:
  - appraisal and risk-of-bias tools judge one study;
  - reporting guidelines say what a paper should contain;
  - GRADE judges the evidence as a whole.

### Scores are discouraged

- The authors of AMSTAR 2, NHLBI and AXIS each advise against adding items into a total.
- Newcastle-Ottawa is a star score. Reviewers' and authors' overall scores agreed no better than chance (κ = −0.004;
  Lo, Mertz and Loeb 2014, doi:10.1186/1471-2288-14-45, open, CC BY).
- Stang's critique (2010) is not confirmed open.
- This fits how Appraise works already decides: a reason, never a number.

### An open comparison

Ma et al. 2020, *Military Medical Research* 7:7, doi:10.1186/s40779-020-00238-8 (PMC7049186; BMC, very probably
CC BY **[NV]**), current to December 2019. Its picks:

- RoB 2 for trials;
- ROBINS-I for non-randomised interventions;
- Newcastle-Ottawa for cohort and case-control;
- JBI for cross-sectional and prevalence;
- QUADAS for diagnostic accuracy, now QUADAS-3;
- AMSTAR 2 and ROBIS for reviews;
- CASP for qualitative studies;
- no single tool for economic evaluations.

### What it would take

1. **Linking from the manual: possible now, for every tool.**
   - A section in Appraise works' manual, "Appraising a study by its design", with this table's tools as links.
   - Those links would sit in Fieldwork's open science inventory, and the live-check workflow could watch them.
2. **Within the dialog, at full text: a guide by design.**
   - The person names the study's design, and the dialog links its tools.
   - A judgement is recorded as a reason in their own words, as now.
   - Nothing reproduced; this needs no permission.
3. **A tool's questions in the dialog: only under its licence.**
   - CASP (CC BY-NC-SA) and AXIS (CC BY-NC) allow it, attributed and non-commercial.
   - Fieldwork is Apache-2.0, which allows commercial reuse, so such content would be kept and labelled apart under
     its own licence, as non-commercial data already is.
   - RoB 2 and the ROBINS tools need their authors' agreement first.
   - JBI, Newcastle-Ottawa, ROBIS, QUADAS-3, CHEC and EPHPP need permission.

### Not established

- **Unread files:** most tools are Word or PDF files, and none was opened, so items, versions inside the files and
  any terms printed in them are unread.
- **JBI's copyright page** returned 404. Its "for research purposes only" notice comes from search results **[NV]**.
- **CASP's site** states CC BY-NC-SA on its referencing page and "All rights reserved" in its footer. The two conflict;
  ask CASP before reproducing anything.
- **Which tools field epidemiology training programmes teach** is not established. It would decide the order the guide
  offers them in.

## MeSH headings beside the free text, 2026-12-08

Built: *Map a column's terms to a vocabulary* 0.2.0 can add each chosen entity's MeSH heading, read from Wikidata's
P486 and labelled from NLM's MeSH record (id.nlm.nih.gov, which allows a browser to read it). *Find literature for
each term* 0.7.0 searches a chosen heading column beside the terms.

| Source | Query form | Works for *Hemorrhagic Fever, Ebola*, measured 2026-12-08 |
| --- | --- | --- |
| PubMed | `"Hemorrhagic Fever, Ebola"[mh]` | 7,312 |
| Europe PMC | `KW:"Hemorrhagic Fever, Ebola"` | 7,318 |
| Europe PMC | `MESH:"Hemorrhagic Fever, Ebola"` | 187 |

Europe PMC's `MESH:` field misses records that are indexed, so `KW:` is used. OpenAlex, Google Scholar, Global Index
Medicus and a hand-search get the free text only, and the receipt says so.

**What this does not establish.** That a heading finds the right works: the counts show the query is accepted and
broad, not that it is precise. An entity with no P486 gets no heading, and that gap is listed, not filled.

## A finding along the way

`validate:ontology` **passed** a class declared `rdfs:subClassOf fw:SemanticOperation` when no such class exists.
An undeclared superclass slips through both the SHACL check and the coupling ratchet. The term was removed rather
than invented into existence; the hole is still open and nothing currently catches it.
