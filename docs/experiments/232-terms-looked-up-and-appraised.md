# 232 · Terms looked up in a published source, and appraised

_Created 2026-11-24 · Updated 2026-11-29_

**Status:** asked. The three questions are settled (2026-11-27, below); the literature search is designed, and its
query translators are built and unit-tested (2026-11-28, below); the widget, its search and its appraisal are not.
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
- **Not settled:** whether Map a column's terms to a vocabulary keeps its own choosing dialog or uses the new step; its
  judgement is picking one, which the 2026-11-27 reasoning held to be a different act.

The new widget owes its design and admission review (D1 to D9, [ontology audit](../audits/ontology-audit.md)) in this
record before it is built.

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

## A finding along the way

`validate:ontology` **passed** a class declared `rdfs:subClassOf fw:SemanticOperation` when no such class exists.
An undeclared superclass slips through both the SHACL check and the coupling ratchet. The term was removed rather
than invented into existence; the hole is still open and nothing currently catches it.
