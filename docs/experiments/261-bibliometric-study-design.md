# 261 · Bibliometric studies as a declared study design

_Created 2026-12-16 · Updated 2026-12-17_

**Status:** tried — the design is declared and its refusals are built and tested; no corpus has been run through it. The standards, the gaps and the design were written first, and revised later the same day after review, which corrected a rule misattributed to [Experiment 154](154-a-workflow-declares-how-as-well-as-where.md), reclassified how each distinction would be enforced, and marked which figures here have no source recorded. Section 1 landed on 2026-12-16; see the record below.

Follows [154](154-a-workflow-declares-how-as-well-as-where.md) (`study_design` and its licences), [202](202-one-record-several-products.md) (one record, several report formats), [232](232-terms-looked-up-and-appraised.md) (`find_literature_for_terms`, `appraise_works`, `appraised_works_table`), [241](241-shaping-data-as-networks.md) (`shape_table_as_network` and fractional co-authorship), and [245](245-a-review-that-pools-hiv-drug-resistance.md) (pooled review evidence).

## The question

The practitioner, 2026-12-16: *"The study design widget features several types of studies. If we include bibliometric studies what would that contribute from a methods (process), output and target render perspectives?"* — then *"Let's fully research the implications of adding bibliometric studies to Fieldwork and enhance 261 with current evidence, including what study standards to use."*

A **bibliometric study** reads published works as its data: how many there are, by whom, where they work, on what topics, and who cites them. The unit counted is a work, never a person at risk.

Three questions follow. What standards should govern such a study here. What it would add to methods, outputs and target renders. And what it would break if added carelessly.

## What Fieldwork already has

Searched `docs/` for `bibliometr`, `co-authorship`, `fractional count`, `BIBLIO`, `PRISMA-ScR` and `scoping review`, and read `src/literature-search.ts`, `src/literature-sources.ts`, `src/appraise-marts.ts`, `src/network-shape.ts`, `src/study-design.ts` and `widgets/report-formats.json`.

Three pieces are already built, and each was checked against the code:

1. **Searches are frozen, with their provenance.** Every search in `src/literature-search.ts` is stored by digest with `startedAt`, `endedAt`, `by`, each source's `request`, its `outcome` (`answered`, `refused` or `failed`), and the counts `reported`, `received` and `pages`. A run never re-queries a live interface quietly.
2. **The authorship columns exist.** The `authors` mart in `src/appraise-marts.ts` already emits `author_position`, `role` (`first`, `middle`, `last`), `corresponding`, `orcid`, `openalex_author`, `ror`, `openalex_institutions` and `countries`. The `countries` mart counts works that state no country, and says in words that a row is an author's institution country and not a work.
3. **Fractional co-authorship exists.** `shape_table_as_network` weights a collaboration link `1/(n-1)` after Newman (2001), and resolves authors by `orcid`, then `openalex_author`, then name, with the counts `byIdentifier`, `bySecond`, `byName` and `leftOut` recorded. Experiment 241 ran it on 25,634 works and 191,818 authorships.

Whether these are better or worse than `bibliometrix` or VOSviewer is not known: no comparison has been run, and 241 still owes the Validation Lab a second implementation.

What is missing is the join. Nothing declares a bibliometric study, reconciles these widgets against bibliometric reporting standards, or renders a bibliometric report.

The practitioner framed the direction on 2026-11-29 as *literature as data*: reading published works as a line list with the ordinary epidemiological tools — time, place, person, networks — to show where open science is unequal, and to publish where the gaps are. He added that the indexes are themselves unequal, so an absence is a finding about the index as much as about the field.

## The standards, and what each one governs

No single guideline covers a public-health bibliometric study. Six do, between them, and each governs a different layer here.

| Standard | What it is | What it governs in Fieldwork |
| --- | --- | --- |
| **BIBLIO** (Montazeri et al. 2023) | A 20-item reporting checklist for bibliometric reviews of biomedical literature | The slots of a `bibliometric-review` report format |
| **PRISMA-S** (Rethlefsen et al. 2021) | 16 items on reporting a literature search: sources, exact queries, limits, date, deduplication, records per source | The Methods prose, most of which the frozen search already holds |
| **PRISMA-ScR** (Tricco et al. 2018), with the PRISMA 2020 flow already in `src/prisma-flow.ts` | Reporting a scoping review and its selection flow | The corpus ledger: identified, deduplicated, screened, excluded |
| **Donthu et al. 2021; Perianes-Rodriguez, Waltman & van Eck 2016; Newman 2001** | How bibliometric analysis is conducted, and how entities and links are counted | Full against fractional counting, and what a hyper-authored paper does to a network |
| **Leiden Manifesto** (Hicks et al. 2015), **DORA** (2013), **CoARA** (2022), **Barcelona Declaration** (2024) | Responsible use of metrics, and open research information | What Fieldwork refuses to compute, and that its metadata stays openly licensed |
| **Equitable authorship consensus** (Morton et al. 2022) and **CRediT** (ANSI/NISO Z39.104-2022) | Authorship equity in international research partnerships | Keeping study setting apart from author affiliation, and auditing first, last and corresponding authorship |

### BIBLIO's 20 items against what Fieldwork holds

| Items | Section | Where it comes from |
| --- | --- | --- |
| 1–2 | Title: that it is a bibliometric review, its topic and period | `project.publication` `title` and `period` |
| 3 | Structured abstract | `abstractParts` |
| 4–5 | Introduction: rationale and objectives | Notes |
| 6–8 | Methods: engines, strategy, timeframe | The frozen search, plus question **coverage** |
| 9–11 | Methods: eligibility, deduplication, appraisal | `appraise_works` criteria and the `flow` mart, plus **matching** |
| 12 | Methods: synthesis and mapping | **counting**, **citation window**, **geography**, **retractions**, and `network-shape.ts` receipts |
| 13 | Results: yields, years, document types, countries, impact | `journal-year` and `countries` marts, `descriptive_statistics`, `rate` |
| 14 | Results: maps and trends | `chart_output`, `network_output`, `map_output` |
| 15 | Results: structured tabulation | `classes` mart, `table_output` |
| 16 | Results: synthesis and gaps | Authored notes |
| 17–20 | Discussion: evidence, interpretation, limitations, conclusions | `interpretation`, `limitations`, `gaps`, `recommendations` |

## Six gaps the standards expose

Each gap is written the same way: what is the case, why it matters, and what a `bibliometric` design would do about it.

**A note on the figures below.** The percentages and release names in gaps 1 and 2 came from the session that drafted this document, and **no source for them is recorded here or anywhere else in the repository**. They are repeated because they are the reason the gaps were noticed, not because they have been checked. Before any of them justifies code, each needs a citation to an openly readable source, or needs to go. The gaps themselves do not depend on the exact numbers: each is visible in Fieldwork's own data.

### 1. An index's coverage is uneven, and changes

OpenAlex indexes far more than Scopus and Web of Science together, including diamond open-access and non-English journals. Its metadata is less complete in places: institution matching is weaker for Global South repositories, affiliation coverage has dipped across its own infrastructure releases, and older or unusual records can lack abstracts or references.

**Why it matters.** A count of works per country is a count of what one index knows about. Read without that, a thin country looks like a field with no research rather than an index with no records.

**What `bibliometric` would do.** Put the completeness counts Fieldwork already emits — `worksWithoutAuthorsCount`, `worksWithoutCountryCount`, `withoutIssnCount`, `untypedWorkCount` — and the share of authors resolved by name alone into the machined Limitations note, instead of leaving them in separate receipts.

### 2. A retracted paper keeps its DOI and keeps being cited

Crossref now holds the Retraction Watch database, and OpenAlex carries an `is_retracted` field. Most retracted papers go on being cited after retraction.

**Why it matters.** Citation totals and "most cited" tables silently include work the literature has withdrawn.

**What `bibliometric` would do.** Record `isRetracted` on a `Work` where a source states it, never inferred; report how many retracted works a search found; and let `appraise_works` exclude or flag them, with **retractions** recording which was done. `Work` holds no such field today.

### 3. One citation column, two citation scales

`src/literature-search.ts:648` describes `cited_by` as *"Citations counted by the first source that found it, on the day of the search."* OpenAlex and Europe PMC count citations over different corpora.

**Why it matters.** When a multi-source search merges results, one column holds numbers from whichever source happened to answer first. Two works in the same table can be on different scales, and nothing says which.

**What `bibliometric` would do.** Record `citedBySource` on a `Work`, or take citations from one declared source and leave a work absent from it missing rather than filling in another index's number. Leiden Manifesto principles 5 and 6.

### 4. Two different fractional counts, easily confused

There are two, and they answer different questions.

- **Per entity**, each of the `k` authors or countries on a work gets `1/k` of it, so the shares add back to the exact number of works.
- **Per pair**, each collaboration link on an `n`-author paper gets `1/(n-1)`, so each author's links sum to 1 for that paper. This is what `shape_table_as_network` already does.

**Why it matters.** Today the `authors` and `countries` marts support full counts only, which is what produced the trap recorded at `src/appraise-marts.ts:51` — about 18,000 works totalling "29444 works counted", because a work with authors in three countries is three rows.

**What `bibliometric` would do.** Add a `1/k` share beside the full count in those two marts, under question **counting**, and check it against the network's counting rule. No new widget.

### 5. No topic or keyword mart, so no thematic map

`appraised_works_table` offers `authors`, `countries`, `journal-year`, `decisions`, `classes` and `flow`. A `Work` stores no OpenAlex topics or keywords, no PubMed MeSH headings, and no referenced works.

**Why it matters.** Co-authorship and country networks work today. Keyword and MeSH co-occurrence maps — BIBLIO item 14 — and bibliographic coupling do not, and cannot without carrying that data.

**What `bibliometric` would do.** In a first version, nothing: say so, and use practitioner-coded `classes` from `appraise_works` instead. Carrying topics costs saved payload size, which is a measurement to make before deciding (gap noted below).

### 6. A bibliometric map invites the two things these standards forbid

Adding this design makes it easy to read Fieldwork as a ranking calculator for journals or researchers, and easy to confuse a map of papers with a systematic review of clinical results.

**What `bibliometric` would do.** Decline to compute Journal Impact Factor or an individual's h-index, citing DORA and the Leiden Manifesto. Always show publication growth against the index's own growth. Keep `bibliometric` distinct from any future `systematic-review` design, which is the one that would license pooling clinical estimates.

## 1 · Methods

### 1a. What the design distinguishes, and what would actually enforce it

AGENTS.md asks each distinction to be stated as a non-identity, and placed in exactly one of five categories: **hard stop**, **validation rule**, **run-time check**, **limitation**, or **out-of-scope decision**. Two of those prevent nothing, which is why the placing matters. The first review of this document put four distinctions in stronger categories than the mechanism beside them would earn, so each row now names what it would take to hold the category claimed.

| The distinction | Category | What would enforce it |
| --- | --- | --- |
| A published work is not a person at risk; a publication share is not a disease burden. | **Hard stop** | `DESIGN_LICENCES`, `REGRESSION_LICENCES` and `RATE_RATIO_LICENCES` refuse risk, odds, rate ratios and diagnostic accuracy under `bibliometric`, as they already refuse by design elsewhere. `unitOfAnalysis` defaults to `work`. |
| A citation count from OpenAlex is not on the same scale as one from Europe PMC. | **Limitation today; a run-time check only if it refuses** | Recording `citedBySource` and warning on a receipt is a limitation. It becomes a check when a citation summary refuses to total two sources, which is what **citation window** should require. |
| A country row under full counting is not a count of works. | **Run-time check since 2026-12-17**, and a limitation before it | The marts carry both counts and say in words what adding the column means. The check is between the DECLARED answer and the network's setting, not between two marts: a contradiction stops the run (**counting**). See the record below for why the plan's version of this check could not be the one built. |
| A retracted work with a live DOI is not current evidence. | **Limitation, unless excluded by default** | Recording `isRetracted` and counting it is a limitation. Only excluding retracted works from impact totals unless the practitioner opts in makes it stronger (**retractions**). |
| An author's affiliation is not the study's setting. **Measured 2026-12-17: on 8,410 titles naming a country, 5.4% name one no author is in and 31.6% of them state no affiliation country at all.** | **Limitation, not a validation rule** | **geography** asks which the geography means, and allows "not sure / not stated", which only adds a caveat. It would be a validation rule if an unanswered **geography** stopped a country map from being drawn. The first draft of this document called it a validation rule; the mechanism beside it did not support that. |
| Absence from an index is not absence of research, and recent years are right-censored. | **Limitation** | Machined into Limitations from **coverage**, **citation window** and the completeness counts. Nothing can enforce it. |
| A journal's impact factor, or a researcher's h-index, is not a measure of their quality. | **Out-of-scope decision** | Fieldwork does not compute either. DORA; Leiden Manifesto principles 1 and 7. |

### 1b. The six questions a bibliometric workflow is asked

Six questions in `src/study-design-questions.ts`, beside the ones the other designs already ask. Each emits a Methods sentence, and a Limitations entry when the answer is "not sure / not stated" or names a known bias.

Each is called here by what it asks about — **coverage**, **counting**, **citation window**, **matching**, **geography**, **retractions** — because a reader should not have to hold a key in their head to check the document. The existing questions carry codes in the code (`DA1`, `S1` to `S11`, in `src/study-design-questions.ts`), and these would follow that convention there; the codes do not belong in prose.

| The question | Standard | What it asks, and what it changes downstream |
| --- | --- | --- |
| **coverage** | BIBLIO 6–8, PRISMA-S | Which indexes were searched, on what date, with what language and document-type limits. Adds the coverage caveat and the completeness counts. |
| **counting** | Perianes-Rodriguez 2016, Newman 2001 | Full or fractional counting. Governs the `1/k` entity share and checks it against the network's `full` or `fractional` setting. Under full counting, warns that entity totals exceed the number of works and that large consortia dominate the hubs. |
| **citation window** | Leiden Manifesto 4 and 6, BIBLIO 13 | Publication counts only, a fixed or age-normalised citation window from one source, or cumulative raw citations. Adds the right-censoring caveat for recent years and refuses to mix citation sources. |
| **matching** | PRISMA-S, BIBLIO 10 | How records and entities were resolved: persistent identifiers (DOI, ORCID, ROR), DOI plus OpenAlex identifiers, or raw names. Audits the network's `byIdentifier`, `bySecond` and `byName` counts. |
| **geography** | Morton et al. 2022, BIBLIO 13–14 | What the geography means: author affiliation, study setting, or both kept apart. The third allows the partnership-equity audit. |
| **retractions** | Crossref / Retraction Watch, BIBLIO 10 | Retractions and preprints: audited and excluded, kept and flagged, or not checked. |

### 1c. The Methods and Limitations block the run writes

Under `bibliometric`, a run assembles one block from the steps upstream of it (`map_terms_to_vocabulary`, `find_literature_for_terms`, `deduplicate_records`, `appraise_works`, `appraised_works_table`, `shape_table_as_network`):

1. the search, as PRISMA-S asks: every source, query, date, and reported against received counts, with refusals and failures;
2. the selection flow: identified, deduplicated, screened, included, with reasons, and counts of retracted works and preprints;
3. the answers to all six questions;
4. the metadata audit: how many works lack authors, countries, an ISSN, or a type.

## 2 · Outputs

A `bibliometric` design adds no output widget. It tightens what the existing ones compute.

1. **The corpus ledger** — `flow` mart into `table_output`, tied to the frozen search digest.
2. **Publications per year, against the index's own growth** — `journal-year` mart into `rate` and `chart_output`, so growth in an index is not read as growth in a field.
3. **Citation summaries that admit the shape of the distribution** — `descriptive_statistics` into `table_output` or `chart_output`: median, interquartile range, top-decile share and the share with no citations, rather than a mean alone.
4. **Collaboration and thematic networks** — `authors`, `countries` and `classes` marts into `shape_table_as_network` and `network_output`, with **counting**'s weighting and **matching**'s resolved share declared.
5. **Maps, labelled by what they mean** — `countries` and `authors` marts into `join_table_to_area` and `map_output`, each choropleth labelled by **geography**, with first, last and corresponding authorship from the columns the `authors` mart already has.
6. **Left for later, and only if a worked example needs it, with Lab parity first:** Bradford zones, Lotka fits, concentration indices, a topics or MeSH mart, and coupling or co-citation from referenced works.

## 3 · Target renders

1. **A new format, `bibliometric-review`**, in `widgets/report-formats.json`, its slots mapped to BIBLIO items 1–20 with PRISMA-S and the PRISMA flow inside Methods. Today that file holds five formats — `sitrep-who`, `sitrep-ocha`, `surveillance-ecdc`, `surveillance-mmwr`, `mmwr-report` — beside `publication`, `gallery` and `story-map`, and none of them is bibliometric.
2. **A research-landscape story map**, in the existing `story-map` target: growth against the index denominator, then affiliation against study setting, then collaboration and equity, then themes and gaps.
3. **A brief for funders or a health ministry**, reusing `mmwr-report`'s three role keys — what is already known, what this adds, what it implies — asked instead as: what is well studied, where are the blind spots, what should be funded next. Format switching without rewriting the prose, as Experiment 202 built it.

## Fit, and one question left open

**No new palette widget in a first version.** `bibliometric` joins `STUDY_DESIGNS`, six questions join `src/study-design-questions.ts`, a `Work` gains `isRetracted` and `citedBySource`, two marts gain a `1/k` share, and one report format is added.

**Whether the licences should be code at all is Experiment 154's open question, and this would add a seventh row to the code.** 154 says the six designs are "currently closed by a TypeScript union", that "D1 said the vocabulary should be closed, not that it should be closed *in a type*", and that `DESIGN_LICENCES` "should probably be knowledge" rather than a hand-written record, because "nothing in `ontology/` says what a cohort licenses". Adding `bibliometric` the way this document proposes deepens exactly that. The first draft of this document cited 154 as holding a rule that a design is added only when it licenses or gates real computation; **154 states no such rule**, and the misquotation hid the conflict. This is a deliberate deferral: a seventh row costs one row, and moving the licences into the ontology is a separate piece of work that this design should not be made to wait for. If that is wrong, it is wrong here and should be settled before step 1.

**Apart from a systematic review.** A bibliometric review maps what has been published, by whom, where and on what. A systematic review extracts and pools estimates from studies, which is `pool_estimates` and Experiment 245. They share the search and appraisal front end and nothing else.

## Competency questions, for [Experiment 44](44-ontology-competency-questions.md)

1. *Answerable:* Which indexes, queries, date ranges and retrieval times produced this corpus, and how many works failed, were deduplicated, screened, excluded, or marked retracted?
2. *Answerable:* Under fractional counting, which countries and institutions lead production, and how does that differ from full counting?
3. *Answerable:* Among works about a given country or region, what share have a first, last or corresponding author affiliated there?
4. *Answerable:* What are the median, interquartile range, top-decile share and zero-cited share of citations from one declared source, with recent years flagged as right-censored?
5. *Declined, by hard stop:* What is the risk ratio, odds ratio or diagnostic sensitivity of a bibliometric corpus?
6. *Declined, out of scope:* Which researcher has the highest h-index, and which journal the highest impact factor?

## Practitioner observation, written before building

Two things that can go wrong, to watch when it exists:

1. **The map.** On a choropleth from the `countries` mart, is an author's institution country read as the country the research was about, when the two are not shown side by side? **How far apart the two are was measured on 2026-12-17** (below): on the open-access corpus the title names a country no author is in on 5.4% of the titles that name one, and a third of those works state no affiliation country at all.
2. **The decimals.** When a table shows a country with `142.3 works`, is that read as an error rather than as a fractional share that adds back to the exact corpus size?

## Benchmarks to reproduce

Most published bibliometric studies export from Scopus or Web of Science, whose licences forbid redistributing the records. These three are openly archived, and between them they exercise all six questions.

**The figures in the second column are what each paper reports. Nothing here has checked them; reproducing them is the point of the stage.**

| Study | Open source | What it reports, and what Fieldwork would reproduce | What this would add | Questions exercised |
| --- | --- | --- | --- | --- |
| **Mbaye et al. (2019)**, infectious disease authorship in Africa, 1980–2016 | `doi:10.1136/bmjgh-2019-001855`, CC BY 4.0, with supplementary tables and a reproducible PubMed query over 1,182 articles | African co-authorship on 93.2% of articles, but a first author on 49.8% and a last author on 41.3%, from the `authors` mart's `role`, `corresponding`, `countries`, `ror` and `orcid` | Extends to 2025 from a frozen OpenAlex and PubMed search (**coverage**), contrasts full with fractional country shares (**counting**), separates setting from leadership (**geography**), and asks whether the shares moved after 2022 | coverage, counting, matching, geography |
| **Fraser et al. (2021)**, preprints in COVID-19 research | Zenodo `doi:10.5281/zenodo.4587214`, with scripts on GitHub | The 2020 preprint surge, the share that reached peer review, and a heavy-tailed citation distribution | Re-links the frozen 2020 records five years on to audit conversion, preprint against article, right-censoring (**citation window**) and post-retraction citation (**retractions**) | coverage, citation window, retractions |
| **Berrang-Ford et al. (2021)**, global climate and health map | Zenodo `doi:10.5281/zenodo.4972514` | Annual growth, hazard against outcome, and a Global North and South split | All six questions at a scale over 10,000 works, with topic growth measured against the index's own growth | all six |

## What was built, 2026-12-16

Section 1's first part: the design itself, and its refusals. `study_design` 0.10.0.

| What the design claims | What now holds it |
| --- | --- |
| A published work is not a person at risk | `DESIGN_LICENCES['bibliometric']` licenses no estimate, so `notEstimable` names the risk ratio, odds ratio and risk difference as not estimable and the Inspector says why rather than showing an empty box |
| A publication share is not a disease burden | `REGRESSION_LICENCES` stops both logistic and Poisson, and `RATE_RATIO_LICENCES` stops the two-by-two's rate layout, each naming what to count instead. `regressionMeasure` and `rateRatioMeasure` throw a licence's `stops`, so the refusal runs through code that was already there |
| The unit is a work | `unitOfAnalysis` is `work` |

**The hard stop is a hard stop.** The table in section 1a said what it would take, and this is it: the refusals are
in the licence tables the other six designs are gated by, not beside them. 63 tests across
`a-study-design-is-a-checklist`, `a-workflow-declares-its-study-design` and `regression-ontology` pass, and the four
that were written first failed while the design did not exist.

### The shared questions were wider than their evidence

The practitioner, reading the plan: *"Each type of study should probably get their own set of questions. I am not
sure if in bibliometric studies sampling is a thing."*

**Sampling is not a thing here, and the answer is more specific than that.** A bibliometric study draws no sample
from a population — it retrieves a corpus with a query, which has no sampling frame and no design effect. What it
does have is corpus construction, which is the most consequential choice in the design and is already the
**coverage** question. So the survey sampling question is out and nothing is lost.

**The shared questions turned out to be a decision whose scope the code had widened.** They were deliberate: the
decision tree is built on three separate records — the design, who allocated exposure, and how time is structured —
which is why those are not per design. But the tree's own words are "asked of every design **that compares an
exposure**" and, of the person-to-person question, "every design **that reports a measure**". The code said
`section:'any'`. A bibliometric study does neither, so six of the shared questions fell outside the evidence that
put them there, and `A1`'s only available answer would have been *No exposure compared*, every time.

So a shared question now states what it needs of the design it is asked under — an exposure compared, a measure
reported, subjects drawn from a population, or the shared source question — and a design states which of the four it
has. The six designs that were already here have all four, so **their question lists are unchanged**, and a test
writes out each of the six exactly rather than computing them, so a later change to the scoping has to come through
it.

Two things this had to get right beyond the happy path, both tested: answers survive a change of design on purpose,
so a stale *a survey* or *a surveillance system* answer must not reopen the sampling or surveillance questions under
a design that samples nothing; and decision 3's stop, which fires when investigators allocated exposure, is itself
about an allocated exposure and so cannot be reached by a design that compares none.

**What was NOT made per-design, and why.** Giving each design its own full set would copy `SRC`, `A1` and `T1` seven
times. `A1`'s caveats cite Craig, Dunning and DiNardo; the next correction to them would have to be made in seven
places or silently drift in six. The cost of the shared section was that it over-asked a design comparing no
exposure. The cost of copying would be the same question answered differently depending on which design was
declared. Scoping pays the first cost off without buying the second.

### The 1/k shares, 2026-12-17

Both marts whose rows are entities of a work now carry the work's fractional share, so **one table gives both
counts**: count the rows for the full count, add the share column for the fractional one. `appraised_works_table`
0.5.0.

A country's share is **of the work, not of its authors**. A work naming three countries gives each a third even where
two of its three authors are in one of them — Perianes-Rodriguez 2016's straight fractional count of the work. The
alternative, weighting a country by how many of the work's authors are in it, is a different quantity and is not what
the counting question offers.

Tested on the fixture: a work with three authors gives each a third, the author shares add back to the four works
that listed an author, the country shares add back to the three works that stated a country, and the work stating
none is in no row and no share. The test was written first and failed.

**What this does not yet do.** Nothing checks the mart's counting against the network's `full` or `fractional`
setting. Section 1a is explicit that **counting** is a limitation until a mismatch *stops the run* rather than
annotating it, and that is not built, so the category stands at limitation.

**A finding about column metadata, not about counting.** A column's `origin` is one of `dictionary`, `file` or
`practitioner`, and the share is none of the three: this step computes it. It is declared as `practitioner` and
unconfirmed, which is what the sibling `country` column in the same table already does — also computed. So the
metadata model has no way to say *this application worked this column out*, and two columns now say something false
about where they came from rather than nothing. Widening the union would reach the Inspector and the metadata model,
which is more than this change should carry; it is recorded here rather than done quietly.

### Counting became a run-time check, 2026-12-17

Section 1a put **counting** at "limitation today; a run-time check only if it refuses", and said what would earn the
stronger category: *a mismatch between the mart's counting and the network's stops the run rather than annotating it*.
It now does, and the category changes with it.

`shape_table_as_network` 0.2.0 takes an optional **design** port, as the two-by-two and the regression do. With a
bibliometric design connected, the counting answer and the step's counting setting must agree: a network counted fully
under a design that declares fractional counting stops the run, and the message names both ways out — the setting or
the answer — because a refusal that names one picks for the practitioner. Absent, unanswered, or answered *both* or
*not sure*, nothing changes.

**The mart is not what is checked, and that is a change from the plan.** 1a said the check was between the mart's
counting and the network's. The mart has no counting setting: it carries both counts at once, so there is nothing on
that side to contradict. What can contradict the network is the *declared answer*, which is the thing the question
exists to record. So the check is between the declaration and the step, which is where every other licence in this
application is checked.

**Why the port had to be added, and what it cost.** `designFor` finds a declaration by walking upstream, deliberately:
a workflow may hold several designs on different branches, and reaching for a global would be the objection experiment
154 records against a workflow-level field. But a `study_design` node's only output is a `design` port, so with no such
port on the network the declaration could never be upstream of it — the check could not fire at all. The first version
of the test proved that: it passed while asserting the counting was unreadable. The port is optional, and absent keeps
working, for the reason recorded in `core.ts` for the two-by-two: requiring it would make every existing workflow
refuse to run until somebody answered a question they may not be able to answer.

Tested: the declaration is read by the walk and is undefined with no edge; *both* and *not sure* are not returned as a
setting, and another design's answers are not read as one; a contradiction stops the run both ways round; agreement
runs through, and full and fractional give different node strengths on the same table — which is the only reason the
check is worth having.

### The Methods and Limitations block, 2026-12-17

Section 1c asks a bibliometric run to assemble one block: the search, the selection flow, the answers to all six
questions, and the metadata audit. Three of those four were already written by the steps that know them — the search
and the selection flow by `find_literature_for_terms` and `appraise_works`, the metadata audit by the marts. The
answers were half-written: their Methods sentences have gone into the write-up since experiment 159, and **their
caveats went nowhere but the dialog**.

That was the gap, and it was not a bibliometric one. Every design's options name what choosing them costs — "Name why
trends would have run parallel", "Measured variables only", "Coverage is uneven by language, discipline and region" —
and a person read that while choosing and then nothing carried it forward. An answer that narrows what a result means
narrowed it only on the screen where it was given. `study_design` 0.11.0 writes a second note from the same
declaration holding the caveat of every chosen answer.

**It goes in Discussion, not in a section called Limitations.** `notes.ts` records why, and it is not a detail: in
IMRAD, Limitations is a subsection of Discussion, so a note filed under a section of that name is **dropped** by
`readNotes` rather than coerced. 1b's phrase "a Limitations entry" is the function, and the function is
`fn:'limitation'`. The first version of this change took the phrase as a section name, and the typechecker refused it.

**Only the caveat, not the reading beside it.** An unknown answer carries both, and Methods already says what a
not-stated answer withholds — *"was answered not sure or not stated, so causal wording is not given"*. The first
version wrote the reading in both places.

**A finding about the caveats themselves.** They are written to sit beside a radio button, so none ends in a full
stop and this adds one; a test holds every option to that, since a caveat ending in one would read with two. But they
are **not all sentences**: `CC1.3` is "13 of 150 unclear in Knol", a note to the person choosing rather than a
statement for a write-up. The first version of the test asserted every caveat began with a capital letter, which
would have meant rewriting forty of them to suit a test — the test deciding the wording. The rule kept is the one that
matters, and the wording is left as experiment 159 wrote it.

### A count that names its index, and retraction as three values, 2026-12-17

`find_literature_for_terms` 0.9.0. Gap 3 of this document said one citation column held two citation scales; gap 2
said a retracted paper keeps its DOI and keeps being cited. Both were read from the code and neither was recorded
anywhere a reader of a result would meet it.

**The citation defect was in the merge, which is worse than it sounds.** `mergeWorks` fills an absent field from
whichever source has one. A corpus searched in OpenAlex and Europe PMC therefore carried some counts from each, with
nothing saying which — and a column like that can be added up. The sum is a number, it is not wrong in any way a
reader can see, and it is a total of nothing. The count and its index now travel as a **pair**: copied together or not
at all, so a number can never sit under the wrong index's name, and a count whose index is unknown is not carried
forward at all.

**Retraction is three-valued.** True and false are both statements by a source; undefined is **not checked**, which is
a different fact from not retracted. OpenAlex states `is_retracted`; Europe PMC's record as read here does not, so a
work found only there is unchecked and the column is blank rather than "no". The receipt counts how many works nobody
checked, which is the figure that matters and is not the number that are clean.

**Still a limitation, not a check, and 1a's table is unchanged for it.** The receipt says a mixed column may not be
added; nothing refuses to add it. 1a says this becomes a check "when a citation summary refuses to total two
sources", and there is no citation summary step to refuse in — the counts are a table's value column, which any Total
step will sum. Writing that refusal into a general-purpose Total step would put bibliometric knowledge in a widget
that has nothing to do with literature, which the widget rules forbid. So this stays recorded and stated, and what
would close it is a citation summary of its own.

**What "not retracted" means here, exactly.** That OpenAlex did not mark it. Crossref and Retraction Watch are not
queried, and 1b's **retractions** answer of "checked, and retracted works excluded" therefore cannot be supported by
anything this application does on its own: a person answering it is reporting their own check, not this one.

### The format, and what a format can and cannot gather, 2026-12-17

`bibliometric-review` is in `widgets/report-formats.json`: a masthead asking for the corpus and the search date, then
Abstract, Key messages, Introduction, Methods, The literature mapped, Discussion, the gaps, what should be studied
next, Conclusion, data and code availability, and references. It maps only roles that already existed, so it adds no
machinery -- which was not obvious before reading the render.

**Section 1c needs nothing built.** The four parts meet under the Methods heading because the `methods` role takes
every note filed in Methods, and the search, the selection flow, the six answers' Methods sentences and the marts'
metadata audit are each already written there by the step that knows them. The answers' caveats are limitations, and
the `limitations` role gathers a limitation wherever it sits. 1c read as a thing to assemble; it is a thing that
assembles itself once a format names the two roles.

**A format render resolves six record-backed roles, not ten.** `background`, `situation`, `methods`, `interpretation`,
`limitations` and `references`. The finer roles -- `dataSources`, `howItWasDone`, `dataChecks`, `objectives` -- are
read by the **outline**, which is what tells a person what to write and how long, and are not rendered as separate
headings by a format. So BIBLIO's item-level split lives in this format's outline, where the person meets it while
writing, and the printed report keeps one Methods block. The first draft of the format tried to give each its own
heading and they silently printed nothing.

**It prints no References heading when the sources are in Methods.** Experiment 202 built that rule, and this format
prints its data notes, so a corpus with no cited works beyond its own sources ends at data availability. Tested.

### The shares checked by two other implementations, 2026-12-17

Lab check 78 recomputes both marts' `1/k` shares from the authorships alone, in pandas, and tallies every author's
output again in R with `bibliometrix::biblioAnalysis`. All three agree: 192,210 author rows and 29,549 country rows
by digest, all 195 countries and all 130,010 authors counted whole and shared out, and the shares adding back to the
25,293 works naming an author and the 18,326 naming a country. Duplicate authorships are counted twice by all three.
Pinned in `widgets/parity.json` at lab `c3c0684`.

**Check 61 had already paid half the debt.** Experiment 241 owed a second implementation of fractional
co-authorship, and reading check 61 showed its fractional link weights -- Newman's `1/(n-1)` -- were already compared
with networkx's `collaboration_weighted_projected_graph`, to 1e-9, since 5 December. What was owed was the entity
shares, which go into a table rather than a network. Stage 1's row in the table above asked for both.

**Both references are compared with Fieldwork's table, not with each other.** The first version of the check would
have had bibliometrix agree with the pandas recomputation, which the digest then compared with Fieldwork. That is
transitive and weaker than it reads, so the fixture now carries a digest over every author and the twenty-five
largest fractional totals in full, and each implementation is held to Fieldwork directly.

**bibliometrix is not asked about the countries, and that is a finding.** Its country tally counts the
**corresponding author's** country; the countries mart counts the straight fractional count of the work. Comparing
them would report a difference of definition as a disagreement -- and keeping those two apart is exactly what the
**geography** question exists for.

### Whether a setting can be read at all, 2026-12-17

The practitioner, on the two geographies: *"Can you review the titles and abstracts as a draft so we can tell apart
the geography problem?"* Measured on the frozen search of `example-2026-open-access-epi-journals` (25,749 works,
recorded 2026-11-30), against Fieldwork's own country table of 284 countries. A title names a country when the
country's name is in it as a whole word; nothing here is read by a model.

**There are no abstracts.** All 25,749 works carry a title and none carries an abstract: the search's provenance
records `abstractsRemoved: 21255`. So on this corpus the question can be asked of titles only, and reading abstracts
would mean running the search again and keeping them. That is a decision about the frozen file's size, not a thing
to assume.

**Two thirds of titles name no country.** 8,410 of 25,696 titled works (32.7%) name at least one, 342 name more than
one. The rest say the setting another way or not at all: *"the Eastern Mediterranean Region"*, *"three west African
countries"*, *"A Reference Guide for Field Epidemiologists"*.

**Of the titles that do name a country:**

| | Works | Share |
| --- | ---: | ---: |
| The named country is among the authors' affiliation countries | 5,299 | 63.0% |
| It is **not** among them | 453 | 5.4% |
| The work states no affiliation country at all | 2,658 | 31.6% |

The 453 are what the map gets wrong, and they read as section 1b's row predicted: a training-programme evaluation in
Guinea authored from the United States and Uganda, African swine fever in Mongolia from Italy and Germany, a dengue
outbreak in Taiz Governorate, Yemen, from the United States. The 31.6% is the larger obstacle: a third of the works
that say where they are about say nothing about where they are from.

**The two counts side by side are the finding worth having.** Counting each country by the titles that name it and by
the works it has an author on separates being studied from doing the studying: Nigeria 782 against 701, Ethiopia 519
against 509, Ghana 233 against 211 — studied more than they author; China 667 against 1,528, India 408 against 1,019,
South Africa 188 against 522 — authoring more than they are studied. This is the comparison Mbaye and Morton are
about, and it is answerable from what the corpus already holds. It is not a measure of who led a work: that is the
`authors` mart's `role` and `corresponding`.

**What the gazetteer gets wrong, counted rather than waved at.** 104 titles match an inner country name only because
a longer one is present — "Guinea" inside "Papua New Guinea", "Congo" inside "Democratic Republic of the Congo",
"Sudan" inside "South Sudan"; nineteen such pairs exist in the table. Those are *wrong* countries, so worse than
misses, and matching the longest name first removes them, which is a rule and not a judgement. Past that: all four
"Jersey" titles are New Jersey, several of the 21 "Georgia" titles are the US state in CDC-style headings (a crude
test reads 6; the four read by hand are all the state, so the test is a floor and not an estimate), and 7 of 43
"Turkey" titles are the bird. The floor on error is about 115 titles, 1.4% of the hits, and it falls on Papua New
Guinea, the DRC, South Sudan and United States works naming a state that is also a country. One title is about no
real place: *"an unknown gastrointestinal illness in District Victoria, Country Mala, 2016"*, a teaching exercise
inside a corpus of published works.

**What this does not establish.** That a title's country is the study's setting — a title may name a country as a
comparison, a funder, or a programme's host, and only reading the work settles it. Anything about the 67.3% of
titles naming no country, which is most of the corpus. That abstracts would do better: they are longer and name more
places, which cuts both ways, and they are not here to test. Who led the work. And that the 453 are errors in the
data: they are works whose setting and whose authors' institutions are in different countries, which is true of them
and is the thing worth reporting.

**What follows.** Match the longest country name first. Keep the two columns side by side and never one alone — this
example's choropleth is already labelled "by the countries of their authors' institutions", and a setting column
would need the same discipline, which is what **geography** asks the practitioner to state. Decide about abstracts
before re-running any search. And leave an ambiguous title to a person: Georgia and Turkey are not a parsing problem.

### Still unbuilt from section 1

Nothing of section 1. `isRetracted` and `citedBySource` landed on 2026-12-17, the answers' caveats the same day, and
`bibliometric-review` gathers all four of 1c's parts. Of the six answers, **counting** is read downstream and stops a
run that contradicts it; **citation window** and **matching** are still only written, so they cannot yet audit what 1b
says they will. That is the next thing a worked example will press on.

## Stage by stage, not all at once

Each benchmark exercises a different slice, so every caveat is tested on real data before the next begins.

| Stage | Example | What it proves |
| --- | --- | --- |
| **1** | Mbaye, 1980–2025 | The clinical-ratio refusal; `1/k` shares beside full counts; full against fractional co-authorship networks, with Lab parity against R's `bibliometrix` and NetworkX; two maps, affiliation and setting, side by side |
| **2** | Fraser, 2020–2026 | `isRetracted` and `citedBySource` carried through appraisal; confidence intervals on the conversion proportion; median, interquartile range, top decile and zero-cited share carrying the **citation window** and **retractions** caveats |
| **3** | Berrang-Ford | Over 10,000 works through the payload store and the network shaper; a measured decision on whether a topics mart is worth its bytes; one record rendered to three targets |

Each stage's workflows are built by driving the live interface through code — the palette, the `Configure…` dialogs, the ports, Run and export — rather than assembling workflow JSON, as AGENTS.md now requires of every worked example. Each stage then becomes a regression gate: if a later edit drops `isRetracted`, mixes citation sources, breaks a dialog, or re-enables odds ratios under `bibliometric`, that example's build fails.

## What this does not establish

- **That the evidence behind gaps 1 and 2 is sound.** The coverage percentages, the index release named, the size of the retraction database and the share of retracted papers still cited have no source recorded. Each needs an openly readable citation before it justifies code.
- **That Fieldwork's existing literature widgets compare well with `bibliometrix` or VOSviewer.** No comparison has been run. The Validation Lab second implementation of fractional co-authorship is still owed from Experiment 241.
- **That every bibliometric indicator belongs here.** Bradford and Lotka models, thematic evolution diagrams, co-citation clustering and field-weighted citation impact are deliberately left out of a first version.
- **That topics and references can be carried.** Storing OpenAlex topics, keywords or referenced works affects saved project size, and that needs measuring on a real 10,000-work search before a mart is added.
- **That a bibliometric study is a study design rather than a domain pack.** This document argues the first; [Experiment 215](215-domain-packs-of-widgets-and-examples.md) is the other shape.

## What would close this

This moves from `asked` to `validated` when:

1. `bibliometric` is in `STUDY_DESIGNS`, with its licences refusing clinical ratios under tests that fail if the refusal is removed;
2. **coverage** to **retractions** are in `src/study-design-questions.ts`, with tests showing that each one reaches the machined Methods and Limitations notes;
3. a `Work` records `isRetracted` and `citedBySource` where a source states them, and the `authors` and `countries` marts carry a `1/k` share beside the full count;
4. `bibliometric-review` is in `widgets/report-formats.json` and the gate passes; and
5. Stage 1 is built end to end through the live interface by code, followed by stages 2 and 3. The lab half of this is **done, 2026-12-17**: the `1/(n-1)` link weights by check 61 against NetworkX, the `1/k` entity shares by check 78 against pandas and R's `bibliometrix`.

It moves to `retired` if bibliometric work is modelled as a domain pack instead, and `bibliometric` never joins `STUDY_DESIGNS`.

## References

- Montazeri A, Mohammadi S, Hesari PM, Ghaemi M, Riazi H, Sheikhi-Mobarakeh Z. *Preliminary guideline for reporting bibliometric reviews of the biomedical literature (BIBLIO): a minimum requirements.* **Systematic Reviews** 2023;12:239. doi:10.1186/s13643-023-02410-2
- Rethlefsen ML, Kirtley S, Waffenschmidt S, et al. *PRISMA-S: an extension to the PRISMA Statement for Reporting Literature Searches in Systematic Reviews.* **Systematic Reviews** 2021;10:39. doi:10.1186/s13643-020-01542-z
- Tricco AC, Lillie E, Zarin W, et al. *PRISMA Extension for Scoping Reviews (PRISMA-ScR): Checklist and Explanation.* **Annals of Internal Medicine** 2018;169(7):467–473. doi:10.7326/M18-0850
- Perianes-Rodriguez A, Waltman L, van Eck NJ. *Constructing bibliometric networks: A comparison between full and fractional counting.* **Journal of Informetrics** 2016;10(4):1178–1195. doi:10.1016/j.joi.2016.10.006
- Donthu N, Kumar S, Mukherjee D, Pandey N, Lim WM. *How to conduct a bibliometric analysis: An overview and guidelines.* **Journal of Business Research** 2021;133:285–296. doi:10.1016/j.jbusres.2021.04.070
- Hicks D, Wouters P, Waltman L, de Rijcke S, Rafols I. *Bibliometrics: The Leiden Manifesto for research metrics.* **Nature** 2015;520:429–431. doi:10.1038/520429a
- Barcelona Declaration on Open Research Information (2024). doi:10.5281/zenodo.10958522
- Morton B, Vercueil A, Masekela R, et al. *Consensus statement on measures to promote equitable authorship in the publication of research from international partnerships.* **Anaesthesia** 2022;77(3):264–276. doi:10.1111/anae.15597
- Mbaye R, Gebeyehu R, Hossmann S, et al. *Who is telling the story? A systematic review of authorship for infectious disease research conducted in Africa, 1980–2016.* **BMJ Global Health** 2019;4(5):e001855. doi:10.1136/bmjgh-2019-001855
- Berrang-Ford L, Sietsma AJ, Callaghan M, et al. *Systematic mapping of global research on climate and health using machine learning.* **The Lancet Planetary Health** 2021;5(8):e514–e525. Dataset: Zenodo doi:10.5281/zenodo.4972514
- Fraser N, Brierley L, Dey G, et al. *The evolving role of preprints in the dissemination of COVID-19 research and their impact on the science communication landscape.* **PLOS Biology** 2021;19(4):e3000959. Dataset: Zenodo doi:10.5281/zenodo.4587214
