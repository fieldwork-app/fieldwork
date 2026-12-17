# 261 · Bibliometric studies as a declared study design

_Created 2026-12-16 · Updated 2026-12-16_

**Status:** asked — evidence review, codebase audit, standards mapping, and design proposal written 2026-12-16; nothing built yet. Follows [Experiment 154](154-a-workflow-declares-how-as-well-as-where.md) (`study_design` and the closed-set licence rule), [Experiment 202](202-one-record-several-products.md) (role-mapped target report formats), [Experiment 232](232-terms-looked-up-and-appraised.md) (`find_literature_for_terms`, `appraise_works`, and `appraised_works_table`), [Experiment 241](241-shaping-data-as-networks.md) (`shape_table_as_network` and fractional co-authorship), and [Experiment 245](245-a-review-that-pools-hiv-drug-resistance.md) (pooled review evidence).

## Prior search

Searched `docs/` (`docs/experiments/`, `docs/audits/`, `docs/research/`) for `bibliometr`, `co-authorship`, `fractional count`, `BIBLIO`, `PRISMA-ScR`, and `scoping review`, and audited `src/literature-search.ts`, `src/literature-sources.ts`, `src/appraise-marts.ts`, `src/network-shape.ts`, `src/study-design.ts`, and `widgets/report-formats.json`. Found:

- [Experiment 232](232-terms-looked-up-and-appraised.md) already implements multi-source search (`OpenAlex`, `Europe PMC`, `PubMed Central`, `PubMed`, plus `Semantic Scholar` in recorded schemas) typed in DCMI Terms / BIBO (`dcterms:BibliographicResource`, `bibo:doi`), frozen retrieval payloads, `appraise_works`, and six `appraised_works_table` marts (`authors`, `countries`, `journal-year`, `decisions`, `classes`, `flow`). On 2026-11-29 the practitioner framed this direction as *literature as data*: reading published works as a line list with epi tools (time, place, person, networks) to expose open-science inequalities and help publish openly where gaps exist, while stating that the indexes themselves are unequal so absence is a finding about indexes too.
- [Experiment 241](241-shaping-data-as-networks.md) already implements `shape_table_as_network` with Newman (2001) fractional link weighting (`1/(n-1)`) and three-tier identifier fallback (`orcid` → `openalex_author` → `name` / `leave-out`), tested on 25,634 epidemiology works (191,818 authorships), and flags R's `bibliometrix` as the owed Validation Lab second implementation.
- [Experiment 154](154-a-workflow-declares-how-as-well-as-where.md) and `src/study-design.ts` hold `STUDY_DESIGNS` to six clinical/epidemiological designs (`cohort`, `case-control`, `cross-sectional`, `ecological`, `case-series`, `diagnostic-accuracy`) under the rule that *a design is added only when it licenses or gates real computation in existing widgets*.
- [Experiment 202](202-one-record-several-products.md) and `widgets/report-formats.json` define five outbreak/surveillance formats (`sitrep-who`, `sitrep-ocha`, `surveillance-ecdc`, `surveillance-mmwr`, `mmwr-report`) alongside `publication`, `gallery`, and `story-map`, with no bibliometric or scoping-review target format.

Nothing prior wires the bibliometric widgets from 232 and 241 into `study_design`, reconciles them against current bibliometric reporting and responsible-metrics standards, or adds a bibliometric target render.

## The question

The practitioner, 2026-12-16: *"The study design widget features several types of studies. If we include bibliometric studies what would that contribute from a methods (process), output and target render perspectives?"* — followed by *"Let's fully research the implications of adding bibliometric studies to Fieldwork and enhance 261 with current evidence, including what study standards to use."*

What standards should govern a `bibliometric` study design in Fieldwork, what concrete gaps in our existing literature/network widgets does current evidence (2023–2026) expose, and what would `bibliometric` contribute across **methods (process)**, **outputs**, and **target renders**?

## Study standards stack

No single guideline covers every dimension of a public-health bibliometric study. Current evidence points to a layered six-standard stack, where each standard governs a distinct layer of Fieldwork's architecture:

| Layer | Standard & citation | Scope & role in Fieldwork |
| --- | --- | --- |
| **1. Primary reporting guideline** | **BIBLIO** — Montazeri et al., *Preliminary guideline for reporting bibliometric reviews of the biomedical literature*, *Systematic Reviews* 2023;12:239 (`doi:10.1186/s13643-023-02410-2`) | **20-item minimum reporting checklist** (Title 1–2, Abstract 3, Introduction 4–5, Methods 6–12, Results 13–16, Discussion/Conclusions 17–20). Directly defines the slots of a `bibliometric-review` target format in `widgets/report-formats.json`. |
| **2. Search reproducibility** | **PRISMA-S** — Rethlefsen et al., *PRISMA-S: an extension to the PRISMA Statement for Reporting Literature Searches*, *Systematic Reviews* 2021 (`doi:10.1186/s13643-020-01542-z`) | **16-item search transparency standard** (sources, exact query strings, limits, date of search, deduplication, records per source). Mostly auto-satisfied by `SourceSearch` in `src/literature-search.ts` once surfaced into Methods prose. |
| **3. Screening & scoping overlap** | **PRISMA-ScR** — Tricco et al., *Ann Intern Med* 2018 (`doi:10.7326/M18-0850`) + **PRISMA 2020 flow** (already in `src/prisma-flow.ts`) | Governs corpus selection ledgers and evidence-gap synthesis when a bibliometric study maps a research landscape or pairs with scoping appraisal (`appraise_works`). |
| **4. Conduct & network counting** | **Donthu et al.**, *J Bus Res* 2021 (`doi:10.1016/j.jbusres.2021.04.070`); **Perianes-Rodriguez, Waltman & van Eck**, *J Informetrics* 2016;10(4):1178–1195; **Newman** (2001) | Governs performance analysis vs. science mapping, full vs. fractional counting (`1/n` work shares vs. `1/(n-1)` collaboration edge weights), and preventing hyper-authored consortium distortion. |
| **5. Responsible metrics & open metadata** | **Leiden Manifesto** — Hicks et al., *Nature* 2015 (`doi:10.1038/520429a`); **DORA** (2013); **CoARA** (2022); **Barcelona Declaration on Open Research Information** (2024, `doi:10.5281/zenodo.10958522`) | Governs **what Fieldwork must refuse** (using Journal Impact Factor or raw h-index to rank individual researchers; un-normalized cross-era citation means; closed proprietary metadata dependencies) and commits Fieldwork to open CC0/open-licence metadata (OpenAlex, PubMed, Europe PMC, Crossref/Retraction Watch, ORCID, ROR). |
| **6. Global public-health authorship equity** | **Equitable Authorship Consensus Statement** — Morton et al., *Anaesthesia* 2022 (`doi:10.1111/anae.15597`, adopted across *BMJ Global Health* / *PLOS Global Public Health*); **CRediT** (ANSI/NISO Z39.104-2022) | Governs **study-setting vs. author-affiliation separation** and first/last/corresponding authorship equity audits (flagging "parachute/helicopter research" in LMIC-focused public-health corpora). |

### BIBLIO 20-item mapping onto Fieldwork

| BIBLIO items | Section | Fieldwork source today / with Experiment 261 |
| --- | --- | --- |
| **1–2** | Title (identify as bibliometric review; topics + period) | `project.publication` `title` + `period` |
| **3** | Abstract (structured summary) | `abstractParts` (background, methods, results, conclusions) |
| **4–5** | Introduction (rationale/epi context; objectives) | Notes (`Introduction` / `rationale`, `objective`) |
| **6–8** | Methods: search engines, search strategy, timeframe | Auto-machined from `SourceSearch` (`src/literature-search.ts`) + `study_design` **B1** |
| **9–11** | Methods: eligibility, data refinement/deduplication, optional appraisal | Auto-machined from `appraise_works` criteria + `flow` mart + `study_design` **B4** |
| **12** | Methods: data synthesis & mapping tools | Auto-machined from `study_design` **B2, B3, B5, B6** + `network-shape.ts` receipts |
| **13** | Results: descriptive findings (yields, years, document types, countries, impact) | `journal-year`, `countries`, `descriptive_statistics` (median/IQR), `rate` |
| **14** | Results: schematic maps and trends (citations, journals, author/keyword networks) | `chart_output`, `network_output`, `map_output` |
| **15** | Results: structured tabulation (sub-topics, designs, historical origin) | `classes` mart, `table_output` |
| **16** | Results: synthesis, gaps, frameworks | Authored Results/Discussion notes + gap callouts |
| **17–20** | Discussion: summary of evidence, interpretation, strengths & limitations, conclusions | `interpretation`, `limitations` (auto-populated from **B1–B6** + coverage/retraction audits), `gaps`, `recommendations` |

## Current evidence & Fieldwork codebase audit (implications)

Auditing Fieldwork's live literature modules against 2024–2026 bibliometric evidence exposes **six concrete implications** — three where Fieldwork is already ahead of standard tools, and six gaps that adding `bibliometric` makes visible and solvable:

### What Fieldwork already gets right

1. **Frozen, PRISMA-S-grade retrieval provenance (`src/literature-search.ts`):** Every search is stored by digest with `startedAt`, `endedAt`, `by`, per-source `request`, `outcome` (`answered`/`refused`/`failed`), `reported`, `received`, and `pages`. Runs never silently re-query live APIs — directly matching Barcelona Declaration reproducibility goals.
2. **Authorship-equity columns already exist (`src/appraise-marts.ts`):** The `authors` mart already emits `author_position`, `role` (`first` / `middle` / `last`), `corresponding`, `orcid`, `openalex_author`, `ror`, `openalex_institutions`, and `countries`, while `countries` already tracks `worksWithoutCountryCount` and explicitly warns that a row is an *author's institution country*, not a work count.
3. **Fractional co-authorship & 3-tier disambiguation already exist (`src/network-shape.ts`):** `shape_table_as_network` already implements Newman (2001) `1/(n-1)` fractional link weighting alongside `orcid` → `openalex_author` → `name` / `leave-out` fallback with explicit audit counts (`byIdentifier`, `bySecond`, `byName`, `leftOut`).

### Six empirical gaps and design risks uncovered

1. **OpenAlex 2024–2026 coverage & metadata volatility (implies mandatory metadata-completeness reporting):**
   - Large-scale 2024–2026 audits show OpenAlex indexes roughly double the combined volume of Scopus and Web of Science, captures 95–98% of PubMed plus diamond open-access and non-Anglophone journals, and is viable for citation evaluation — *but* exhibits documented metadata gaps: lower institutional/ROR disambiguation accuracy for Global South repositories, transient affiliation coverage dips across infrastructure updates (e.g., the late-2025 Walden release affecting specific publisher feeds), and incomplete abstracts/reference lists for older or non-traditional records.
   - **Implication for Fieldwork:** `bibliometric` must automatically surface `worksWithoutAuthorsCount`, `worksWithoutCountryCount`, `withoutIssnCount`, `untypedWorkCount` (already emitted as RDF facts in `src/appraise-marts.ts`!), and `byName / totalNodes` disambiguation share directly into the machined Limitations note rather than burying them in individual receipts.
2. **Retracted works and "zombie citations" (`is_retracted` is missing from `Work`):**
   - Following Crossref's late-2023 acquisition of the Retraction Watch database (~50,000+ records) and OpenAlex's `is_retracted` pipeline, 2024–2025 audits show >75% of retracted papers continue receiving post-retraction citations while keeping active DOIs.
   - Today `Work` (`src/literature-search.ts`) does **not** store `isRetracted`. Under a `bibliometric` design, `find_literature_for_terms` should record `isRetracted` from OpenAlex/Europe PMC where stated (never inferred), expose a count of retracted works in the search receipt, and let `appraise_works` filter or audit them explicitly so zombie citations do not distort impact summaries.
3. **Mixed-source citation counts break comparability (`src/literature-search.ts` L648):**
   - Currently `cited_by` stores *"Citations counted by the first source that found it, on the day of the search."* Because OpenAlex and Europe PMC index different citing corpora, a single column silently mixes two incompatible citation scales whenever a multi-source search merges works.
   - **Implication:** Under `bibliometric`, `Work` should record `citedBySource` (or prefer a single declared citation authority such as OpenAlex for citation metrics, leaving works absent from that authority missing rather than substituting another index's count) — required by Leiden Manifesto Principles 5–6.
4. **Two distinct fractional-counting formulas (`1/n` entity counts vs. `1/(n-1)` pair links):**
   - Perianes-Rodriguez, Waltman & van Eck (2016) distinguish **entity-level fractional counting** (each author/country on a $k$-entity paper gets $1/k$ of a work, so summed shares equal exact corpus size $N$) from **pair-level collaboration weighting** ($1/(n-1)$ per pair in `src/network-shape.ts`, so each author's incident link weights sum to $1$ per paper, or $2/(n(n-1))$ so each paper's total link weight sums to $1$).
   - Today `appraise-marts.ts` `authors` and `countries` marts emit `value: null` (supporting full counts only, which already caused the *"29,444 works counted of ~18,000"* trap noted at `src/appraise-marts.ts` L53). Adding an explicit `fractional_share` (`1/k`) column or mart option — governed by design question **B2** — prevents double-counting across countries, institutions, and authors without adding a new widget.
5. **Missing subject/keyword/topic mart for BIBLIO Item 14 thematic mapping:**
   - `appraised_works_table` currently offers `authors`, `countries`, `journal-year`, `decisions`, `classes`, and `flow`, but has no `topics` / `keywords` / `mesh` mart (and `Work` does not yet store OpenAlex `topics`/`keywords` or PubMed `MeSH` headings per work, nor `referencedWorks` for bibliographic coupling).
   - **Implication:** Co-authorship and country networks work today, but **thematic keyword/MeSH co-occurrence maps** (BIBLIO Item 14) require either carrying per-work `mesh` / `topics` from OpenAlex/PubMed into a `topics` mart or relying on practitioner-coded `classes` from `appraise_works`. Documenting this boundary keeps v1 honest.
6. **Responsible-metrics guardrails (Leiden Manifesto, DORA, CoARA) & boundary with `systematic-review`:**
   - Adding `bibliometric` creates a real risk that users treat Fieldwork as a researcher-ranking or journal-ranking calculator (raw h-index, JIF rankings) or confuse a bibliometric map of papers with a clinical systematic review.
   - **Implication:** Fieldwork should explicitly **decline** to ship Journal Impact Factor or individual-researcher h-index scorecards (citing DORA / Leiden Manifesto / CoARA), always pair publication growth with corpus/index context and citation skewness/age caveats, and keep `bibliometric` distinct from a future `systematic-review` design (which licenses `pool_estimates` on extracted clinical outcomes).

## 1. Methods (process, distinctions, and receipts)

### 1a. Distinctions and how each is enforced

Following `AGENTS.md`, each distinction carried by `bibliometric` is stated as a non-identity and classified strictly under one of the five enforcement categories (**hard stop**, **validation rule**, **run-time check**, **limitation**, or **out-of-scope decision**):

| Non-identity distinction | Category | Mechanism in Fieldwork |
| --- | --- | --- |
| *A published work is not a person at risk; publication share is not disease burden.* | **Hard stop** | `study_design` defaults `unitOfAnalysis` to `'work'`; `DESIGN_LICENCES['bibliometric']`, `REGRESSION_LICENCES['bibliometric']`, and `RATE_RATIO_LICENCES['bibliometric']` stop `two_by_two` and `regression` from emitting risk/odds/rate ratios or diagnostic accuracy metrics. |
| *A citation count from OpenAlex is not on the same scale as one from Europe PMC.* | **Run-time check** | `Work` records `citedBySource`; under `bibliometric`, citation summaries alert or filter to one declared citation authority rather than silently mixing counts across sources (`B3`). |
| *A country-row count under full counting is not a count of works.* | **Run-time check** | `appraise-marts.ts` (`authors`, `countries`) carries fractional `1/k` work shares alongside full counts; `B2` checks consistency with `shape_table_as_network` (`counting: 'full'` vs. `'fractional'`). |
| *A retracted work with an active DOI is not valid peer-reviewed evidence.* | **Run-time check** | `Work.isRetracted` is recorded from OpenAlex/Europe PMC where stated; search receipts report the retracted count and `B6` records whether retracted works were excluded or flagged. |
| *Author affiliation is not study setting.* | **Validation rule** | `B5` requires declaring whether mapped geography represents author affiliation, study setting, or both kept distinct; `countries` mart labels its column as institution country and never equates it with disease location. |
| *Absence from an index is not absence of research; recent publication years are right-censored.* | **Limitation** | Auto-machined into Limitations from `B1`, `B3`, and upstream metadata counts (`worksWithoutAuthorsCount`, `worksWithoutCountryCount`, `withoutIssnCount`, `byName` fallback share). |
| *A journal metric (JIF) or raw h-index is not a measure of an individual researcher's quality.* | **Out-of-scope decision** | Fieldwork declines to compute Journal Impact Factor or individual-researcher h-index scorecards (DORA; Leiden Manifesto Principles 1 and 7). |

### 1b. Bibliometric design questions (`B1–B6`, parallel to `DA1` and `S1–S11`)

Six structured questions in `src/study-design-questions.ts`, each emitting a machined Methods sentence (and an automatic Limitations entry when `"Not sure / not stated"` or a biased option is chosen):

| ID | Standard | Question & downstream effect |
| --- | --- | --- |
| **B1** | BIBLIO 6–8, PRISMA-S, Barcelona Decl. | **Index coverage & retrieval freeze** — Which open/indexed databases were searched, with frozen date and language/document-type limits? Emits coverage-bias caveat (*non-indexed regional/non-English journals and grey literature are excluded*) and surfaces OpenAlex/PubMed metadata-completeness counts from upstream marts. |
| **B2** | Perianes-Rodriguez 2016, Newman 2001 | **Counting rule (`full` vs. `fractional`)** — Governs entity totals (`1` vs. `1/k` work share) and audits `shape_table_as_network` (`counting: 'full'` vs. `'fractional'`). Warns under full counting that entity sums exceed total works and hyper-authored consortia dominate network hubs. |
| **B3** | Leiden Manifesto 4 & 6, BIBLIO 13 | **Citation window & comparability** — `Publication counts only` vs. `Fixed citation window / age-normalized (same citation source)` vs. `Cumulative raw citations` (emits mandatory right-censoring caveat for recent publication years, blocks un-normalized cross-era mean comparisons, and alerts if `cited_by` mixes multiple sources). |
| **B4** | PRISMA-S, BIBLIO 10 | **Deduplication & entity disambiguation** — `Persistent IDs (DOI + ORCID + ROR)` vs. `DOI deduplication + OpenAlex IDs` vs. `Raw names only / not stated`. Audits `shape_table_as_network`'s `byIdentifier` / `bySecond` / `byName` counts. |
| **B5** | Morton et al. 2022, BIBLIO 13–14 | **Meaning of geography & authorship equity** — `Author affiliation (institution country)` vs. `Study setting / population` vs. `Both kept distinct (enabling partnership-equity / first-and-last-author audit)`. Prevents conflating where researchers sit with where disease burden sits. |
| **B6** | Crossref / Retraction Watch, BIBLIO 10 | **Retraction & preprint handling** — `Retracted works audited and excluded from impact totals; preprints separated from peer-reviewed articles` vs. `Kept and flagged` vs. `Not checked` (emits zombie-citation / unrefereed-preprint caveat). |

### 1c. Auto-machined BIBLIO + PRISMA-S Methods & Limitations receipt

When `study_design` is `bibliometric`, the run compiles a single reproducible Methods & Limitations block from upstream provenance (`map_terms_to_vocabulary`, `find_literature_for_terms`, `deduplicate_records`, `appraise_works`, `appraised_works_table`, `shape_table_as_network`):

1. **PRISMA-S search record:** every source queried, query string/MeSH blocks, dates, reported vs. received counts, refusals/failures;
2. **PRISMA 2020 / BIBLIO selection flow:** identified → deduplicated → screened → included + exclusion reasons + retracted/preprint counts;
3. **Methodology declarations (`B1–B6`):** counting rule, citation-source & truncation policy, disambiguation coverage (`%` resolved by ORCID/ROR/OpenAlex ID vs. name), and geographic semantics;
4. **Auto-populated metadata audit:** exact counts of works missing authors, countries, ISSN, or work type.

## 2. Outputs (computations, tables, and figures)

A `bibliometric` study design reuses Fieldwork's existing output widgets while tightening what they compute and display:

1. **Corpus flow & eligibility ledger (`flow` mart → `table_output`):** BIBLIO Items 10 & 13 / PRISMA-ScR funnel linked to the frozen retrieval digest.
2. **Annual production & denominator-checked growth (`journal-year` mart → `case_series` / `rate` → `chart_output`):** Yearly publication volume and CAGR, paired where available with baseline index growth to avoid mistaking OpenAlex/PubMed database expansion for genuine field growth.
3. **Skewness-honest citation & venue summaries (`descriptive_statistics` → `table_output` / `chart_output`):** Reports **median, IQR, p90/top-decile share, and zero-cited share** rather than mean ± SD alone, carrying the `B3` right-censoring and single-citation-source caveats on the output receipt.
4. **Collaboration & thematic networks (`authors` / `countries` / `classes` [and future `topics`] marts → `shape_table_as_network` → `network_output`):** Co-authorship, institutional (ROR), country, and thematic co-occurrence networks with `B2` fractional weighting (`1/(n-1)`) and `B4` disambiguation coverage declared.
5. **Geographic & authorship-equity maps (`countries` + `authors` marts → `join_table_to_area` → `map_output`):**
   - Choropleths explicitly labeled by `B5` (*author affiliation* vs. *study setting*);
   - Authorship-equity breakdown using `authors` mart's existing `role` (`first`, `last`) and `corresponding` columns (operationalizing Morton et al. 2022 without new widgets).
6. **Deferred to v2 (only if a worked example requires them + Lab parity against R `bibliometrix`):** Bradford core-journal zones, Lotka productivity fits, Gini/HHI concentration indices, per-work `topics`/`mesh` mart, and `referencedWorks` bibliographic coupling / co-citation.

## 3. Target renders (publication and reporting formats)

1. **New role-mapped format in `widgets/report-formats.json`: `bibliometric-review` (BIBLIO 20-item + PRISMA-S + PRISMA-ScR):**
   - Slots map directly onto BIBLIO Items 1–20 (`title`/`period`/`dataAsOf` → `abstractParts` → `background`/`objectives` → auto-machined `methods` [`B1–B6` + PRISMA-S + PRISMA flow] → `situation` [descriptive trends, skewed citations, networks, `B5`-labeled maps] → `interpretation` → auto-populated `limitations` [coverage, disambiguation, right-censoring, retractions] → `gaps`/`recommendations` → audited `references`).
2. **Research Landscape / Evidence-Gap Story Map (existing `story-map` target):**
   - Structured narrative walking funders or health ministries through *growth vs. index denominator* → *affiliation vs. disease-burden geography* → *collaboration hubs and equity* → *thematic clusters and neglected research gaps*.
3. **Research-Agenda / Funder Evidence Brief (compact executive option):**
   - Reuses `mmwr-report`'s three-question role keys (`alreadyKnown` / `addedHere` / `practiceImplications`) reframed for science policy (*What is well-studied? Where are the geographic/equity/thematic blind spots? What should future research prioritize?*), preserving format-switching without rewriting prose ([Experiment 202](202-one-record-several-products.md)).

## Architectural fit & trade-offs

- **Extending existing widgets before adding new ones:** v1 adds no new palette widget — `bibliometric` extends `STUDY_DESIGNS` (`src/study-design.ts`), adds six design questions (`B1–B6`, `src/study-design-questions.ts`), enriches `Work` (`isRetracted`, `citedBySource`) and `appraise-marts.ts` (`1/k` fractional share in `authors`/`countries`), and adds one role-mapped format (`bibliometric-review`) in `widgets/report-formats.json`.
- **Notes authorship boundary:** Machine receipts emit exact search provenance, counts, and caveats (`Methods`, `Limitations`); interpretive notes and product text may be drafted by an agent for **human review** before publication, never published unreviewed as final findings.
- **Clean separation from `systematic-review`:** A bibliometric review maps *what has been published, by whom, where, and on what themes* (unit = `work`); a quantitative systematic review extracts and pools *clinical/epidemiological estimates* across studies (`pool_estimates`, [Experiment 245](245-a-review-that-pools-hiv-drug-resistance.md)). Keeping them distinct prevents `bibliometric` from licensing clinical effect pooling while allowing both to share the `find_literature_for_terms` → `appraise_works` front end.

## Competency questions (for [Experiment 44](44-ontology-competency-questions.md))

1. *Answerable:* Which bibliographic indexes, query strings, date ranges, and retrieval timestamps produced this corpus, and how many works failed, were deduplicated, screened, excluded, or flagged as retracted?
2. *Answerable:* Under fractional counting (`1/k` per work and `1/(n-1)` per pair), which countries and ROR-identified institutions lead production, and how does the picture shift from full counting?
3. *Answerable:* Across works studying a given country or region, what share have a first, last, or corresponding author affiliated in that region versus outside it?
4. *Answerable:* What is the median, IQR, top-decile share, and zero-cited share of citations from one declared citation source, with right-censored publication years flagged?
5. *Declined (hard stop):* What is the risk ratio, odds ratio, or diagnostic sensitivity of a bibliometric corpus?
6. *Declined (out of scope):* Which individual researcher has the highest h-index or Journal Impact Factor score?

## Practitioner observation (written before building)

Two things can come out badly when a practitioner opens a `bibliometric` workflow and should be watched directly once built:

1. **Country map misreading:** On a map built from the `countries` mart, does a practitioner mistake *author-affiliation country* for *study-setting country* when both are not explicitly contrasted side by side?
2. **Full vs. fractional confusion:** When a table shows fractional work shares (e.g., `142.3 works` for a country), does a practitioner read decimals as an error rather than as the fractional sum that adds back to exact corpus size?

## Benchmark open datasets to reproduce and enhance

Because most published bibliometric studies exported raw records from Scopus or Web of Science — whose licences prohibit redistributing raw corpora — Fieldwork's bibliometric worked examples should build on **Barcelona Declaration–aligned open archives** (CC BY / CC0 Zenodo, GitHub, PubMed, Europe PMC, OpenAlex). Three landmark public-health studies together cover every guardrail in `B1–B6` and every target render:

| Benchmark study | Open source & licence | What Fieldwork reproduces | How Experiment 261 enhances it | Guardrails exercised |
| --- | --- | --- | --- | --- |
| **1. Mbaye et al. (2019)** — *Who is telling the story? Authorship for infectious disease research in Africa (1980–2016)*, *BMJ Global Health* | `doi:10.1136/bmjgh-2019-001855` (CC BY 4.0; supplementary tables + reproducible PubMed query, 1,182 articles across HIV, malaria, TB, salmonellosis, Ebola, Buruli ulcer) | `93.2%` African co-authorship vs. `49.8%` first-author and `41.3%` last-author shares via `appraised_works_table` (`authors` mart: `role`, `corresponding`, `countries`, `ror`, `orcid`). | Extends `1980–2016` → `1980–2025` via frozen OpenAlex + PubMed (`B1`), contrasts **full vs. fractional** country/institution shares (`B2`), maps study-setting vs. leadership affiliation (`B5`), and tests whether equity shifted after Morton et al. (2022). Connects directly to Fieldwork's Ebola, Africa HIVDR, and Western Cape DR-TB examples. | `B1`, `B2`, `B4`, `B5`; Morton et al. 2022; BIBLIO + Story Map |
| **2. Berrang-Ford et al. (2021)** — *Systematic mapping of global research on climate and health using machine learning*, *The Lancet Planetary Health* | Zenodo `doi:10.5281/zenodo.4972514` (openly archived systematic-map corpus) | Annual growth curves, climate-hazard × health-outcome matrices, and Global North vs. Global South geographic choropleths (`map_output`). | Enriches DOIs via OpenAlex CC0 to separate **author-affiliation country** from **study-setting country** (`B5`), adds **fractional country & ROR institutional collaboration networks** (`B2`, `B4`), and tests topic growth against total OpenAlex health volume (`B3` denominator control). | `B1`, `B2`, `B3`, `B4`, `B5`; PRISMA-ScR + Research Landscape Story Map |
| **3. Fraser et al. (2021)** — *The evolving role of preprints in COVID-19 research*, *PLOS Biology* | Zenodo `doi:10.5281/zenodo.4587214` + GitHub `nicholasmfraser/covid19_preprints` (open data + scripts) | 2020 bioRxiv/medRxiv COVID-19 vs. non-COVID preprint surge, peer-review conversion proportions (`rate` with Wilson/exact CIs), and heavy-tailed citation distributions (`descriptive_statistics` median/IQR). | Re-links the frozen 2020 DOIs against OpenAlex + Crossref/Retraction Watch five years later to audit **long-term journal conversion**, **preprint-vs.-article separation**, **citation right-censoring** (`B3`), and **post-retraction ("zombie") citations** (`B6`). | `B1`, `B3`, `B6`; Leiden Manifesto + BIBLIO + Funder/Policy Brief |

## Staged progression: exercising the design flow example after example

Rather than building all bibliometric machinery in one monolithic batch, each of the three open benchmark studies exercises a distinct slice of `study_design: 'bibliometric'` (`B1–B6`), downstream widget behavior, and target rendering in sequence — so every gate and caveat is tested on real data before moving to the next:

| Stage | Worked example | Design declarations exercised | Downstream widget effects proved | Target render exercised |
| --- | --- | --- | --- | --- |
| **Stage 1** | **Mbaye et al. (2019 → 2025)** — African infectious disease authorship equity | `B1` (frozen OpenAlex + PubMed), `B2` (full vs. fractional), `B4` (ORCID/ROR/OpenAlex IDs), `B5` (affiliation vs. study setting + Morton et al. 2022 leadership equity) | `two_by_two`/`regression` clinical-ratio refusal; `authors` & `countries` marts emitting `1/k` fractional shares alongside full counts; `shape_table_as_network` full vs. fractional (`1/(n-1)`) co-authorship & country graphs (Lab parity vs. R `bibliometrix` + NetworkX); dual affiliation vs. study-setting `map_output`. | **`bibliometric-review`** (BIBLIO 20-item + PRISMA-S) + Authorship Equity Story Map |
| **Stage 2** | **Fraser et al. (2021 → 2026)** — COVID-19 preprints, 5-year conversion & retractions | `B1` (frozen 2020 DOI cohort re-linked to 2026 OpenAlex/Crossref), `B3` (citation window, right-censoring, single `citedBySource`), `B6` (`isRetracted` + preprint-vs.-article split) | `Work.isRetracted` & `Work.citedBySource` provenance flowing through `appraise_works`; `rate` Wilson/exact 95% CIs on 5-year peer-review conversion; `descriptive_statistics` median/IQR/p90/zero-cited share carrying automatic `B3` right-censoring and `B6` zombie-citation caveats. | **Funder / Science-Policy Brief** (three-question summary) + BIBLIO methods/limitations |
| **Stage 3** | **Berrang-Ford et al. (2021)** — Global climate & health systematic map (~16,000+ works) | All six (`B1–B6`) combined at scale, plus denominator-controlled topic growth (`rate` vs. total OpenAlex health output) | Stress-testing payload-ref storage (`project.ts`) and `shape_table_as_network` on >10k works; deciding with measured byte counts whether a `topics`/`mesh` mart belongs alongside `classes`; verifying format switching across targets without rewriting prose ([Experiment 202](202-one-record-several-products.md)). | **Research Landscape / Evidence-Gap Story Map** + **BIBLIO / PRISMA-ScR** report from shared role keys |

Each stage's worked-example workflows are **built through the live Fieldwork browser UI by code** (e.g. Playwright driving the palette, `Configure…` dialogs, port wiring, Run, and export — not hand-assembled JSON bypassing the UI), so every stage simultaneously exercises the real practitioner interface and enforces the same standard on examples as on hand-built workflows. Each stage becomes an executable regression gate for `study_design: 'bibliometric'`: if a future edit breaks fractional sharing, drops `isRetracted`, mixes citation sources, breaks a dialog control, or re-enables clinical odds ratios under `bibliometric`, the corresponding worked example's browser build fails immediately.

## What this does not establish

- That every indicator in R's `bibliometrix` or VOSviewer (Bradford/Lotka models, thematic evolution Sankey diagrams, co-citation clustering, field-weighted citation impact) belongs inside Fieldwork; v1 deliberately stops at operations backed by existing widgets and responsible-metrics standards.
- Live Validation Lab parity against R's `bibliometrix` for fractional co-authorship, country collaboration, and fractional entity counts (still owed from [Experiment 241](241-shaping-data-as-networks.md)).
- Whether `find_literature_for_terms` should store OpenAlex `topics`/`keywords`/`referenced_works` (which affects saved payload size under `project.ts`'s payload-ref store) — that trade-off requires a measurement on a real 10,000-work search before adding a `topics` or `references` mart.

## What would close this

This experiment moves from `asked` to `validated` when:

1. `bibliometric` is added to `STUDY_DESIGNS` in `src/study-design.ts` with `DESIGN_LICENCES`, `REGRESSION_LICENCES`, and `RATE_RATIO_LICENCES` hard stops covered by unit tests that fail if reverted;
2. Questions `B1–B6` are implemented in `src/study-design-questions.ts` with SHACL receipt validation and tests verifying that `B2` (full vs. fractional), `B3` (right-censoring / citation-source consistency), `B5` (affiliation vs. study setting), and `B6` (retraction audit) surface in machined Methods and Limitations notes;
3. `Work` in `src/literature-search.ts` records `isRetracted` and `citedBySource` where stated by OpenAlex/Europe PMC, and `appraise-marts.ts` (`authors` and `countries` marts) exposes fractional `1/k` work shares alongside full counts;
4. `bibliometric-review` (mapped to BIBLIO Items 1–20 + PRISMA-S) is added to `widgets/report-formats.json` and passes `validate:docs` and `validate:experiments`; and
5. At least Stage 1 (Mbaye et al. 2019 → 2025) is built end-to-end through the live browser UI by code under `bibliometric`, with fractional entity counts (`1/k`) and fractional network weights (`1/(n-1)`) checked in the Validation Lab against R's `bibliometrix` and NetworkX — followed sequentially by Stage 2 (Fraser et al. 2021 → 2026, validating `B3`/`B6` citations, preprints, and retractions) and Stage 3 (Berrang-Ford et al. 2021, validating >10k scale, denominator-controlled growth, and multi-target rendering).

It moves to `retired` if we decide instead to model bibliometric studies strictly as a domain pack ([Experiment 215](215-domain-packs-of-widgets-and-examples.md)) without adding `bibliometric` to `STUDY_DESIGNS`.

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
