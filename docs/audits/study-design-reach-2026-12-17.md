# What a declared study design reaches, and which designs could be added

_Created 2026-12-17 · Updated 2026-12-27_

**Status:** an audit, not a disposition. Nothing is built, gated, renamed or scheduled
by this document. Every count in it was read from the code on 2026-12-17.

**Corrected 2026-12-17**, by a second reader on PR #63: the question count read 51 and
is 53. Two were missed — `A2`, *"What supports the allocation claim?"*, and `BIB1`,
*"Which indexes were searched, and when?"* — both of which carry `multi: true` between
`section` and `text`, which is what the reading that produced the table skipped over. So
the reach is three of 53 rather than three of 51; the finding is unchanged and the
denominator is two larger.

The practitioner, 2026-12-17: *"Perhaps we need a study design audit — what
opportunities exist for study design widget configuration to shape downstream process
and outputs? This goes for all designs including bibliometric studies. And what study
design classes are within the purview of fieldwork that can be potentially added?"*

Two questions, answered in that order. The second pass over this subject: the first is
[study designs against the computations we actually have](study-designs-and-our-computations.md),
2026-10-28, which found that nothing declared a design at all. That is no longer true, and
part of this audit is checking what became of its list.

## 1. Where the previous pass got to

Its five numbered items, each checked against today's code rather than against the
record.

| 2026-10-28 said | Today |
| --- | --- |
| 0. Surface the cells as `a`, `b`, `c`, `d` | **Done.** `src/two-by-two.ts:528` declares the four cells in their letters with every margin and the total, and records the argument for it — an FETP-trained reader is taught the letters |
| 1. Gate `two_by_two`'s measures on a declared design | **Done.** `DESIGN_LICENCES` in `src/study-design.ts`, read by `two_by_two`, `regression` and the rate layout |
| 2. Declare the design on the two South London workflows | **Done.** South London declares one, and so do four more worked examples: Salmonella Germany 2021, the Los Angeles endometrial example, Western Cape DR-TB 2018 and the charts example — **5 of 21** |
| 2a. Machine the empty two-by-two with its cell mappings into the Methods note | **Done.** `run-epidemiology.ts:80` writes stage 2 into Methods, one sentence per answer |
| 3. Record estimand and sampling design in a receipt | **Partly.** A receipt now carries `fw:licensedEstimate` and `fw:withheldEstimate`, which name the estimand, and `plannedSample` facts where a sample was calculated. There is no `fw:samplingDesign` term: how the sample was drawn is recorded as the answer id `X4.n` and not as a sampling design |
| 4. Leave the rest alone — seventeen designs unimplemented | Two were added since, by the practitioner's decision rather than this list's: **diagnostic accuracy** (2026-12-15) and **bibliometric** (2026-12-16) |

So the previous pass is substantially discharged. What follows is a different question:
not whether a design can be declared, but what declaring one *does*.

## 2. What a design declaration is, measured

**Seven designs**, a closed set in `src/study-design.ts:49`: cohort, case-control,
cross-sectional, ecological, case-series, diagnostic-accuracy, bibliometric.

**Fifty-three questions** in `src/study-design-questions.ts`, by section:

| Section | Questions | Ids |
| --- | --- | --- |
| any (shared) | 7 | SRC, A1, A2, A3, T1, EX1, G1 |
| cohort | 4 | C1–C4 |
| case-control | 6 | CC1–CC6 |
| cross-sectional | 4 | X1, X2, X3, X5 |
| sampling | 1 | X4 |
| sampling-design | 1 | X6 |
| ecological | 8 | E1–E8 |
| case-series | 4 | CS1–CS4 |
| surveillance | 11 | S1–S11 |
| diagnostic-accuracy | 1 | DA1 |
| bibliometric | 6 | BIB1–BIB6 |

**What a declaration emits.** `studyDesignReceipt` writes `fw:studyDesignKind`,
`fw:studyPeriod`, `fw:unitOfAnalysis`, one `fw:licensedEstimate` per licensed measure,
one `fw:withheldEstimate` per measure deliberately left out, one `fw:refinementAnswer`
per answered question, the planned-sample facts, and `fw:designStopped` where the
investigator allocated the exposure.

## 3. The reach, which is the finding

**Three of 65 computing widgets consult a design.** `src/core.ts` declares a
`['design','design']` input port on four node types, one of which is retired:

| Widget | What the design changes |
| --- | --- |
| `two_by_two` | Which measures are offered, which are withheld with a reason, and what `a/(a+b)` is *called* — a risk, a prevalence, or not a quantity at all |
| `regression` | Which family is licensed and what its coefficient is named: a rate ratio under cohort and ecological designs only, a prevalence odds ratio under cross-sectional, neither under case-series |
| `shape_table_as_network` | Whether the step's counting setting is allowed to disagree with the design's counting answer; the run stops if it does (2026-12-17) |
| ~~`rate_ratio`~~ | **Retired 2026-11-05** into the two-by-two's rate layout. Its design port survives in `core.ts` only so a saved workflow holding one is refused by name |

**Three of 53 answers change a computation.** The rest are recorded and written into
prose, and nothing reads them:

| Answer | What it decides | Where |
| --- | --- | --- |
| **DA1** — how people entered the study | Withholds PPV and NPV where enrolment was by the reference result, because the study's prevalence is then not the population's | `licensedFor`, `notEstimableBecause` |
| **X4** — how the sample was drawn | Which sample-size calculations are offered, and how a calculated size is read | `samplingOf`, `underSampling`, `sample-size-ui.ts` |
| **BIB2** — how a work is credited | The counting check above | `COUNTING_ANSWERS`, `study-design.ts:365` |

Everything else — all 50 remaining answers, including the eleven surveillance
questions and five of the six bibliometric ones — reaches exactly two places: a
sentence in the machined Methods note, and a `fw:refinementAnswer` id in the receipt.
That is the shape of the opportunity, and it is why the next section is long.

**Not a complaint about the sentences.** A declaration that only states something is
doing real work, and in the bibliometric case the refusal *is* the work: a published
work is not a person at risk, so the risk, odds and rate ratios are not quantities that
design has. The point is narrower — **the application knows 53 things about a study and
acts on 3.**

## 4. The opportunities, ordered by what they prevent

Ordered by what a wrong answer costs today, not by effort. Each names the answer that
would drive it and the widget that would read it. None is built, none is scheduled, and
none should be built because it appears here.

### 4a. Answers that would refuse a wrong number

1. **A denominator a design cannot have (CS3, E4).** A case series answering "no
   denominator or comparator" (CS3) still lets `rate` divide by whatever column is
   wired to it. An ecological design whose group does not match the exposure with a
   stable population (E4) still gets a group-level rate with nothing said. Both answers
   are recorded; neither is read. This is the same class of defect the October pass
   found in `two_by_two`, one widget along.
2. **An incomplete latest period (S4). CLOSED 2026-12-18 (0.234 item 4).** Surveillance's
   "is the latest period complete, given reporting delay?" is the single most
   consequential answer in the set: a curve whose last bar is incomplete reads as a
   decline. `case_series` had no idea the question was asked, and nothing marked the bar.
   It now reads it through `latestPeriodDeclaredFor` (`src/study-design.ts`), which calls
   the walk this audit's 4d records and then asks `designQuestions` whether S4 was put at
   all, so a stale answer under a changed source reaches nothing. An incomplete latest
   period is drawn fainter and labelled *(so far)* in both renderers, the figure says so
   under its title, and Methods records that the count is a count so far. *Not sure*
   withholds the decline claim and marks nothing. Cases by period 0.16.0, Chart 0.38.0,
   held by `tests/the-last-period-says-whether-it-is-complete.test.mjs`.
3. **A changed case definition inside the period (S1).** Answered, and then a trend is
   drawn across the change as though it were one series.
4. **A sampling design the analysis ignores (X6).** The question asks whether the
   analysis accounts for strata, PSU and weights. Nothing downstream weights anything,
   so answering "no" and answering "yes" produce identical numbers.
   **Closed 2026-12-27** (Study design 0.15.0): since 0.237 a design declared in Describe
   columns… changes what Two-by-two and Regression estimate, and X6 is read against the
   steps it governs: Methods says how the design is accounted for, a step not under it is
   a limitation where X6 says yes, and a no or not sure is not printed where a step is.
5. **Retraction and preprint status unchecked (BIB6).** 261 already records that
   "not retracted" means only that OpenAlex did not mark it. The answer is stored; no
   step refuses to total a column of mixed citation counts.

### 4b. Answers that would shape a surface rather than a number

6. **The unit of analysis on every figure.** A declaration carries
   `fw:unitOfAnalysis`, and an ecological design's unit is a group, not a person. Map
   legends, chart axis labels and table captions do not say so. This is the cheapest
   item here and the one the October pass predicted would matter.
7. **The claim a design makes (E1, CS4).** "What is the claim about?" and "What claim
   is made?" are answered in the dialog and go no further than Methods. A figure
   presenting a group-level association as though individual could be labelled from the
   answer already given.
8. **What the surveillance system is for (S8), and whether it represents its
   population (S9).** Both bear directly on whether a map should be drawn at all —
   S10 even asks whether locations are accurate enough for this map — and no map step
   reads any of them.

### 4c. Where the bibliometric design specifically could reach

The practitioner asked for all designs *including* bibliometric, and the bibliometric
answers are the newest, so their reach is the thinnest.

9. **BIB3, what counts as impact**, is answered and unread. `find_literature_for_terms`
   now carries `citedBySource` per work, and 261 records that a mixed citation column
   must not be added while nothing refuses to add it. BIB3 is the declaration a
   citation summary step would check — which is exactly the step 261 names as the
   closing condition for that limitation.
10. **BIB4, how records and entities were resolved**, is the declaration that
    `deduplicate_records` and `map_terms_to_vocabulary` would answer to. Author-name
    disambiguation is the largest error source in any co-authorship count, and the
    answer naming the method does not reach the step performing it.
11. **BIB5, what a country means in this study**, is the one this batch measured
    directly: 453 of 8,410 titles name a country no author is affiliated with
    ([261](../experiments/261-bibliometric-study-design.md)). The answer distinguishes
    setting from affiliation, and `appraised_works_table` builds a countries mart
    without consulting it.

### 4d. The structural one

12. **Nothing carries a declaration to a step that is not wired to it.** A design
    reaches a step only through a `design` port, found by walking upstream — which is
    why `shape_table_as_network` had to gain a port before its counting check could
    fire at all, and the first version of that test passed while asserting the counting
    was unreadable. Every item above therefore implies either a new port or a different
    mechanism: a declaration that is a property of the **workflow** rather than an
    input to a step. That is a design decision, not a defect, and it is the one worth
    settling before items 1 to 11 are costed, because it decides whether each costs a
    port or nothing.

    **Already settled, 2026-10-28 — found 2026-12-18, on the way to asking.** The
    choice this item raises was made two months ago and is recorded in
    [docs/directions.json](../directions.json) under
    `a-study-design-opens-a-workflow-as-a-study-area-does`, which rules out *both* of
    the shapes 4d names. Its `requiresInCode` reads: *"The declaration reaches a
    computation through the graph and not as ambient workflow state — D5, each
    qualifier on the input rather than in each consumer."* A workflow-level property is
    therefore not open: the direction's own check of that date records that *"the D5
    objection that sank a workflow-level field was that each consumer reaches for a
    GLOBAL."*

    And a port on every consumer is not the answer either. The same check settles the
    mechanism and gives the reason a walk is not a global: *"A declaration made by a
    NODE and found by walking upstream from the consumer is not a global: it has a node
    id, a receipt and a place in the graph, and the walk is a real dependency even where
    it is not an edge."* It names the precedent — `declaredKinds(workflow, nodeId)` and
    `upstreamKeyValues(n)` already walk upstream for what a ruleset declared about
    columns — states the trade-off plainly (*"an edge would say which design governs a
    computation, a walk has to decide"*), and resolves it: **"Walk upstream only, and
    refuse where two designs are upstream of one computation rather than picking"** —
    the same shape as `relateTable` refusing an ambiguous key.

    So items 1 to 11 cost neither a port each nor a workflow field. They cost **one
    upstream walk, written once, with an ambiguity refusal**.

    **And the walk is already built.** `designFor(w, nodeId)`
    (`src/study-design.ts:331`) is the settled mechanism, in full and with its reasons
    written beside it: a design wired by an edge wins outright *"because an edge is an
    explicit statement and the walk is an inference"*, and only where there is no edge
    does it fall back to `upstreamNodeIds` (`:314`), whose own comment records the
    upstream-only decision and cites `docs/directions.json`. The ambiguity refusal is
    there too, with the distinction the direction did not make: *"TWO NODES AGREEING IS
    NOT AMBIGUITY"* — two nodes declaring the same design resolve, and only two different
    answers return `{found:'ambiguous'}`. Nine assertions hold it in
    `tests/a-workflow-declares-its-study-design.test.mjs`.

    **One consumer uses it.** `countingDeclaredFor` (`:362`) reads `designFor` for
    `shape_table_as_network`'s counting question, and `src/run-tables.ts:368` calls it in
    a run. So the mechanism is not theoretical: it is in production, for one widget.

    **The other consumers do not.** `two_by_two` and `regression` read the port directly
    — `const connected = inputs.design` (`src/run-epidemiology.ts:112`) — so a design
    declared two steps upstream governs a network's counting and does not govern a
    two-by-two. `case_series` had neither a port nor a call, which is why `S4` reached it
    not at all; it now calls `designFor` through `latestPeriodDeclaredFor`, with no port
    added (2026-12-18, opportunity 2), so the walk has a second consumer in production
    and the first that reaches a widget with no `design` port of its own.

    *Corrected 2026-12-18, hours after the paragraph above was written: this section
    first said "There is no walk" and that the walk "was never built", and offered
    `src/map-communication.ts:278` as a traversal to copy. All three were wrong, found on
    starting the implementation. `shape_table_as_network` did need a port added, but that
    was for its own `design` input, not because nothing could walk.*

    **This item is closed as a question, and most of the answer is already code.** What
    remains is calling `designFor` from the consumers that still read the port directly,
    and from the ones that read nothing — which is a change per consumer, not a mechanism
    to design.

## 5. Which design classes are within purview

Judged against the 65 computing widgets that exist, not against the reference's
taxonomy. The reference is
[docs/research/fieldwork-study-designs-v1.1.md](../research/fieldwork-study-designs-v1.1.md),
which lists 22 designs and is a reading list whose citations were never checked.

**Served now (7):** the closed set.

**Reachable with widgets that already exist, and not declared:**

| Candidate | What already computes it | What is missing |
| --- | --- | --- |
| **Systematic review / meta-analysis** | `pool_estimates` — study, events, total, group, a choice of estimator, fixed or random model, Hartung-Knapp | Only the declaration. This is the strongest candidate on the list: a whole evidence-synthesis widget exists and no design licenses it, which is the inverse of the usual gap. It also pairs with the bibliometric design and with the practitioner's *literature as data* direction |
| **Surveillance** | `case_series`, `rate`, `detect_unusual_counts`, `space_time_scan` | A design of its own. Today surveillance is **eleven questions and no design**: `S1`–`S11` are asked under other designs, following the 2026-11-01 decision that surveillance is a data source and not a design. That decision is recorded in the glossary and stands; this audit only notes that it leaves the eleven most operationally consequential answers belonging to no design |
| **Repeated cross-sectional** | `rate` over periods, `regression` | A declaration, and a way to say that the periods are separate samples rather than one followed group. The distinction is the whole design |

**Reachable only with new computation:**

| Candidate | Nearest thing we have | The gap |
| --- | --- | --- |
| Interrupted time series | `regression` (linear, poisson), `case_series` | Segmented regression with level and slope change, and autocorrelation diagnostics. None of it exists |
| Nested case-control, case-cohort | `two_by_two`, `regression` (logistic) | Risk-set sampling and weighting. The odds ratio would be right by accident and read wrongly |
| Case-crossover, self-controlled case series | `regression` (logistic) | Conditional (within-person) likelihood. `regression` is unconditional |
| Prospective cohort with time-to-event | `two_by_two`, `rate` with person-time | Kaplan–Meier, Cox, censoring. `denominatorUnit` already knows person-time, which is the vocabulary but not the method |
| Difference-in-differences, regression discontinuity, instrumental variables | — | Each needs its own estimator and its own diagnostics |

**Refused by design, and not a gap:**

- **Trials — individually randomized, cluster, stepped-wedge.** The declaration
  already stops: `investigatorAllocated` writes `fw:designStopped` and the measures
  halt. A1 asks who decided which units were exposed, and an investigator's answer ends
  the declaration. That is a deliberate boundary, not an omission.
- **Compartmental and agent-based models.** These are
  [220](../experiments/220-a-disease-model-configured-from-its-evidence.md)'s subject —
  a disease model declared as data and run by the kernel — and a model structure, a
  parameter set and a response scenario are its vocabulary. A study design is not the
  right record for a simulation, and the glossary already keeps the three apart.

## 6. What this audit does not establish

- **That any of section 4 should be built.** It is an inventory of where a recorded
  answer could act and does not. Which of the twelve are worth the ports they imply is
  the practitioner's call, and item 12 may change the cost of all of them.
- **That a practitioner would answer 53 questions.** The same doubt experiment 147 and
  the October audit both recorded is untouched: nothing here observes a practitioner
  using the dialog, and a declaration nobody completes licenses nothing. The one
  measurement this audit does carry is that **5 of 21 worked examples declare a design
  at all** — and those were built by us.
- **That the three computational consumers are too few.** Three is a count, not a
  verdict. `DESIGN_LICENCES` reaching only the measure steps may be exactly right: the
  measures are where a design's refusal prevents a wrong number, and a declaration that
  reached into every widget would be the straitjacket `AGENTS.md` warns about.
- **That meta-analysis is admissible.** `pool_estimates` computing pooled effects is
  not the same as a design being right for this application, and an eighth design
  needs the semantic admission review like any other.
- **Anything about the reference taxonomy's correctness.** Unverified, as the October
  pass also said, and the reference says so itself.
- **Anything measured in a browser.** Every count here was read from source and from
  `widgets/*.json`. No workflow was run for this audit.
