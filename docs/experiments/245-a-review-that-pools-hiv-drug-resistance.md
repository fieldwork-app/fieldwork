# 245 · A review that pools HIV drug resistance

_Created 2026-12-07 · Updated 2026-12-10_

**Status:** tried 2026-12-08: the pooling step was admitted by the review below and built the same day on the 0.221
branch as **Pool estimates across studies** 0.1.0, the logit model first (the practitioner, 2026-12-08: *"Pooling start
with logit then binomial-normal"*). The binomial-normal model was built on 2026-12-09 (0.2.0, below), with lab check 65.
Lab check 62 covers the logit. The reproduced review is still to come. It maps a systematic review with pooled estimates onto Fieldwork's steps, names what is there and what is missing,
and plans the missing parts. Not a worked example (the practitioner, 2026-12-07).
Closes when the pooling step below passes its admission review, a lab check agrees with it, and a published open review's
pooled estimates are reproduced from its own study table.

## The question

Can Fieldwork's workflows carry a systematic review that answers an HIV program scientist's questions, with pooled
estimates? The practitioner relayed them on 2026-12-07:

1. What is the prevalence and burden of HIV drug resistance in a multi-country study?
2. Does resistance differ by subtype, population, geography or regimen?
3. What does drug resistance mean for treatment policy, PrEP, surveillance or program effectiveness?
4. How has the resistance landscape changed with changes in treatment policy across the different therapeutic areas?

And then: *"It will need to identify opportunities and gaps within Fieldwork to answer the questions and if there are
gaps to plan for how to address them. It is a systematic review that for example come up with pooled estimates and
findings, e.g., pooled prevalence."*

Searched `docs/` for meta-analysis, pooled, systematic review, heterogeneity, forest plot, HIV, antiretroviral and drug
resistance. Meta-analysis is named and left out of scope in
[the study-designs audit](../audits/study-designs-and-our-computations.md), and
[the study-designs reference](../research/fieldwork-study-designs-v1.1.md) lists what it computes (inverse-variance
pooling, tau², I², prediction intervals). [232](232-terms-looked-up-and-appraised.md) built the search and the
appraisal. Nothing prior on HIV. No existing code pools estimates across studies; the only pooling in reach is
Mantel-Haenszel across the strata of one two-by-two.

## What each question needs

| Question | What answers it | Kind |
| --- | --- | --- |
| 1. Prevalence and burden | a pooled prevalence of resistance, by drug class (NNRTI, NRTI, PI, INSTI), with its interval, tau², I² and a prediction interval; burden as that prevalence times the people on or starting treatment | computation |
| 2. Differences | the same pooled by subgroup (subtype, population, region, regimen) with a test between subgroups; meta-regression where the moderator is a number | computation |
| 3. What it means | each pooled estimate set against a stated threshold, such as the level of pretreatment NNRTI resistance at which a first-line regimen should change; the rest is the reviewers' argument in the write-up | rule, then judgment |
| 4. Change over time | meta-regression on the year of sampling, and on the treatment-policy period a study's sample falls in, for each drug class | computation |

Question 3 is mostly a reading, not a computation. Fieldwork's part is to put each estimate beside the threshold it is
read against, with the rule written down, and to hold the reviewers' notes next to the figures.

## The review, step by step, against what exists

| Stage (PRISMA 2020) | The review needs | Fieldwork today | Gap |
| --- | --- | --- | --- |
| Protocol | question, eligibility, outcomes, planned analyses | **Appraise works** holds the review's criteria (domain, population, PICOTS, genre); **Study design** declares a design for a two-by-two | no protocol record, no registration; Study design has no review design |
| Search | several databases, the strategy as run, its date | **Find literature for each term**: OpenAlex, Europe PMC, PubMed Central and more, with who searched and when | no Embase or Web of Science (closed); Global Index Medicus not searched itself; grey literature such as agency reports is entered by hand; no import of a database's own export (RIS, BibTeX, PubMed's format), which is how a reviewer with access to a closed database would bring its results in |
| Duplicates | one record per report across sources | **Deduplicate records**, on rows of one table such as the works | none found |
| Screening | title and abstract, then full text, by two reviewers independently, with their disagreements resolved | **Appraise works**: both stages, each decision with its criteria, a person's name and the time; open full text read with its tables and kept passages ([240](240-marking-a-paper-for-notes.md)) | one reviewer's decision per work; no second independent decision, no agreement measure, no resolution step. Several authors in one project repository ([150](150-can-several-authors-collaborate-in-a-project-repository.md)) is where a second reviewer would come from |
| Flow | the PRISMA flow diagram | **Appraisal summaries**, "Every decision", holds the counts by stage and reason | the diagram is not drawn |
| Extraction | one row per estimate: study, country, sampling years, population, subtype, regimen, drug class, number genotyped, number with resistance, method and interpretation algorithm | kept passages and notes from open full text in **Appraise works**; a spreadsheet read by **Tabular data** | no extraction form tied to the included works; nothing links an extracted row to the passage it came from |
| Risk of bias | a tool for prevalence studies, domain by domain | the criteria and words in **Appraise works** | no risk-of-bias step |
| Study estimates | each study's proportion with an exact interval | **Rate with a denominator** gives the proportion | no interval |
| Pooling | random-effects meta-analysis of proportions, tau², I², prediction interval | none | **the new primitive** |
| Subgroups, meta-regression | pooled by group with a test between groups; a moderator's slope | **Regression** fits logistic and Poisson models to records | no study weights, no between-study variance, no grouped events-over-trials outcome |
| Policy periods | each study's sampling years set against the treatment policy in force in its country | **Relate a column from another table**, **Match a date within a period** | a study whose sampling spans a policy change (2017 to 2020, across the move to dolutegravir) matches no single period; it relates a date, not a span |
| Figures | forest plot; pooled estimates by country on a map; trend over years | **Chart** draws an estimate with its interval, and a line across the chart at a value (0.219) on bars and curves; **Map** with **Join a table to the study area**; Chart's series | no pooled diamond, weights or prediction interval in Chart; the line at a value is not offered on an estimate with its interval, where a 10% threshold would sit; a map shades the estimate only, not how many studies or how wide its interval |
| Burden | pooled prevalence times the people starting or on treatment, with its interval | **Derive a value** multiplies two values | the interval is not carried through |
| Policy reading | estimate against a threshold | **Apply ruleset** classifies rows by declared rules | none found |
| Certainty | GRADE, by outcome | the write-up in the Notes | no record of a certainty judgment |
| Report | PRISMA checklist, figures, notes | the Notes and a draft, in the formats of `widgets/report-formats.json` | no systematic-review format; the checklist is not tracked |

## A plan for the gaps

### The new primitive: pooling estimates across studies

A step that takes a table of study estimates (events and totals for a proportion; later an estimate and its standard
error for a ratio) and gives the pooled estimate, its interval, tau², I², Q and a prediction interval, by group when a
group column is named, with each study's weight. It is new: nothing in Fieldwork does it. It gets an admission review
before any code, as [241](241-shaping-data-as-networks.md) did.

The choices it must state rather than make silently:

- **The scale.** For proportions, logit, or the Freeman-Tukey double arcsine. The double arcsine's back-transformation
  is known to mislead when studies differ in size, which favours the logit or a binomial-normal (generalised linear
  mixed) model. To be read and cited before choosing.
- **The between-study variance estimator** (REML, DerSimonian-Laird, Paule-Mandel) and whether the interval uses the
  Hartung-Knapp adjustment.
- **Dependent estimates.** One study reporting several drug classes, or several surveys in one country, are not
  independent. The step pools within one outcome at a time and says when a study appears twice.
- **Studies with zero or all events**, which the logit cannot take without a correction or a different model. Integrase
  resistance is often zero in a study, so this decides question 4's newest period. The receipt says which was done.
- **What it will not call pooled.** Totalling events over totals across studies (**Total within groups**, then **Rate
  with a denominator**) gives a crude proportion with no between-study variance. The step's result says which it is,
  as **Two-by-two table** names the measure a design allows.
- **Which estimates may be pooled together.** Pretreatment, acquired and transmitted resistance, and each drug class,
  are different quantities. The step pools what it is given; the receipt names the columns that set them apart.
- **Funnel plots.** For proportions they are reported to mislead, since a study's size and its prevalence are related for
  reasons other than publication. To be read and cited before one is offered.

Whether **Study design** gains a review design, and what it would govern, is for the same review.

Meta-regression (questions 2 and 4) is the same model with moderators. Whether it is an option of the pooling step or of
**Regression** is a question for the admission review.

### Widget gaps, recorded where the widget is

These are gaps in existing widgets, not experiments. Each goes in TODO.md and, once closed, in the widget's manual page
History:

- **Rate with a denominator**: an exact (Clopper-Pearson) or Wilson interval for a proportion.
- **Appraise works**: a second reviewer's independent decisions, their agreement, and how a disagreement was resolved.
- **Appraisal summaries**: the PRISMA 2020 flow diagram, drawn from "Every decision". *Built 2026-12-10 (0.225): Appraisal
  summaries gives **The PRISMA 2020 flow**, one row per box, and Chart draws it; the identification boxes come from the
  search, so it is drawn from more than "Every decision". Recorded in the widgets' manual pages.*
- **Chart**: a forest plot, with each study's weight, the pooled estimate as a diamond and the prediction interval.
  The practitioner, 2026-12-08, pointed to Dettori, Norvell and Chapman, [How to Interpret a Meta-Analysis Forest
  Plot](https://pmc.ncbi.nlm.nih.gov/articles/PMC8119923/) (Global Spine J 2021;11(4):614–616, CC BY-NC-ND 4.0) as a
  guide to what the plot must show: one row per study with its counts, its weight and its estimate; a square sized by
  weight on its interval; the pooled diamond; the line of no effect (1 for a ratio, 0 for a difference); the test of the
  overall effect; heterogeneity as Q's P value and I², read against the Cochrane Handbook's bands. It reads ratios and
  differences only. It does not cover a pooled proportion, the logit scale, τ², the prediction interval or ordering,
  which this review needs, so those still need an open source.
- **Find literature for each term**: reading a database's own export (RIS, BibTeX, PubMed's format), with the
  database, the query and the export date.
- **Chart**: the line at a value on an estimate with its interval.
- **Relate a column from another table**: a span matched to the periods it overlaps, saying when it overlaps two.
- **Derive a value**: an interval carried through a product.
- **Map**: how many studies and how wide the interval, beside the estimate.
- A systematic-review format in `widgets/report-formats.json`, with the flow diagram and a summary of findings.
- **Appraise works** or a new step: an extraction form whose rows belong to the included works, each value linked to the
  passage it came from, and a risk-of-bias assessment by domain. Which of the two is for the admission review.

### Left to people

Screening, extraction, risk of bias and certainty are the reviewers' judgments. No AI screens, extracts or grades.
A step may record a judgment and count it, never make it.

### Out of scope

Reading resistance from sequences: calling mutations, scoring them with an interpretation algorithm, or assigning a
subtype. Those are done by dedicated tools before a review, and the review extracts what the studies report.
Individual-participant data meta-analysis is also left out.

## Data that would carry it

Open reviews, each read on its open full-text page on 2026-12-07 (nothing downloaded). Each is a candidate to reproduce,
and each pools differently, which is itself a finding for the admission review:

| Review | Question | Pooling as stated | Study-level table |
| --- | --- | --- | --- |
| Gupta et al., [Lancet Infect Dis 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC5835664/), CC BY 4.0. Pretreatment resistance, 63 countries, 2001–2016 | 1, 4 | logistic model with a study random effect; meta-regression on sampling year (Stata 14.1); no study-quality assessment | appendix (mmc1.pdf, read 2026-12-07 through Europe PMC): each study's country, mid-point year and number genotyped, but not how many had resistance, except a few studies in its Table S11. Its regional and period estimates (Table S10) can be compared with, not recomputed |
| Macdonald et al., [J Int AIDS Soc 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7758978/), CC BY 4.0. Key populations, 332 datasets | 2 | Freeman-Tukey double arcsine, DerSimonian-Laird, zero events set to 1/(4n) (Stata metaprop); adapted Hoy tool | supplement (read 2026-12-07 through Europe PMC): each dataset's risk of bias on the ten items of the Hoy tool (Table 4), a worked example of the judgements a risk-of-bias step would hold; prevalence only as medians and ranges by region, no counts per dataset |
| Ngoufack Jagni Semengue et al., [PLOS Glob Public Health 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC10021461/), CC BY. Integrase resistance, 8 countries, search to May 2021 | 1, 4 | random effects with prediction intervals (R meta, metafor); scale and estimator not stated | in the article (Tables 1 and 3): the most direct first target |
| Rachman et al., [AIDS Res Ther 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11155065/), CC BY 4.0. Oral PrEP | 3 | Stata metaprop; fixed or random chosen by a heterogeneity test; RoB 2 | resistance counts in a supplement DOCX, not fetched |

A one-country review, Henerico et al., [Viruses 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12390731/) (Tanzania,
REML, JBI checklist, subtype columns in its Table 1), is a smaller target for subtype.

No open pooled review was found for acquired resistance across countries, for dolutegravir resistance after the move to
tenofovir, lamivudine and dolutegravir, or for cabotegravir PrEP. The integrase review above ends before that move, so
question 4's most recent period has no pooled source: a review run through Fieldwork would be adding one.

For question 3, WHO's [guidelines on pretreatment drug resistance](https://www.who.int/publications/i/item/9789241550055)
(2017) set the level at which a first-line regimen should change: pretreatment NNRTI resistance of 10% or more. That is
known from search summaries only, not yet read in the document. WHO's latest report is the
[HIV drug resistance brief report 2024](https://www.who.int/publications/i/item/9789240086319) (CC BY-NC-SA 3.0 IGO);
whether it holds country tables is not known.

Sequence databases (Stanford HIVDB, Los Alamos) hold the sequences behind such studies. Neither states a licence that was
found; both are out of scope with the sequence work above.

Columns an extraction must hold, because each is a known source of difference between studies: the drug-resistance
mutation list or algorithm and its version, the sequencing method and, for next-generation sequencing, its detection
threshold, whether the sample was before treatment, on treatment with viral failure, or after PrEP, and the sampling
years rather than the publication year.

## A trial without a worked example

The steps can be exercised on a small open corpus rather than a full review: ten to fifteen open-access surveys in
Europe PMC, from at least four countries, two subtypes and two drug classes (an NNRTI with high heterogeneity, and
integrase with studies of zero), sampled on both sides of the move to dolutegravir, with a table of each country's policy
periods. Every question can be run through it, and its numbers checked against the lab. It stays a trial, not an
example.

## A second reading

The practitioner shared a second draft of this experiment, written by Gemini, on 2026-12-07. What it added and was
found true in the code is in the tables above: Deduplicate records, 240 and 150, the import of a database's export,
burden and its interval, the map's uncertainty, the line at a value on an interval chart, a review format, guarding
against pooling unlike quantities, and the trial corpus. Three of its readings were corrected against the code:
Relate already matches a date within a period (the gap is a span, not a range join); Chart already draws a line at a
value (0.219), but not on an interval chart; and the lab cannot check against R's meta or metafor, since it runs
Python. Its funnel plot with Egger's test is held back for the reason given above.

## Admission review of the pooling step, 2026-12-08

Written before any code. One widget is proposed. The sources were read on their open pages on 2026-12-08, through
Europe PMC, and nothing was downloaded.

| | |
| --- | --- |
| Type, title | `pool_estimates`, **Pool estimates across studies** (name pending the practitioner's review) |
| Group | Epidemiology |
| Inputs | `studies:table`: one row per study, with the events and total of a proportion |
| Output | `table`: one row per study with its estimate, interval and weight, and a pooled row for each group, with its interval, its prediction interval, tau², I² and Q. The interval is declared, as Rate's is, so Chart can draw it |

**D1, what it is.** A computation over studies: each study's proportion, weighted by its precision and by how far the
studies differ, gives one estimate. So it is a **primitive**. It is asked for by name in the question above, so it is
**on the palette**.

**D2, does it exist under another name?**

| Near match | Why it differs in meaning |
| --- | --- |
| **Total within groups**, then **Rate with a denominator** with its interval | totals events over totals: a crude proportion, as if every study were one sample. No between-study variance, so its interval is too narrow whenever the studies differ |
| **Two-by-two table**, Mantel-Haenszel across strata | the strata of one study, for an odds or risk ratio, with fixed weights. Not studies, not a proportion, no between-study variance |
| **Regression** | fits records, one row per person or count. It knows no study's own variance, so it cannot weight studies by their precision |

**D3, the distinctions.**

| Distinction | How it is held |
| --- | --- |
| A pooled estimate and a crude total are different numbers | **output naming**: the result says "pooled, random effects" and names its scale, its estimator and its interval method, as **Two-by-two table** names its measure |
| Pretreatment, acquired and transmitted resistance, and each drug class, are different quantities | **validation rule**: an outcome column is declared, and the step pools one outcome at a time or one per group. It never pools across the outcome column |
| One study reporting twice in one outcome is not two studies | **run-time check**: the study column is declared, and a study appearing twice in one pool is named in the result and on the Data quality tab. It is not dropped |
| A study with no events, or all events, cannot be put on the logit scale as it stands | **run-time check**: 0.5 is added to its events and non-events, and the result counts the studies corrected. Lin and Chu (below) is the reason to prefer a model that needs no correction |
| A study whose events exceed its total, or whose total is 0, has no proportion | **run-time check**: flagged on the step and on the Data quality tab, left out of the pool, and counted. The upload is never refused |
| With five or fewer studies of very unequal size, even the better interval is unreliable | **limitation**, stated in the result when it applies (IntHout and colleagues, below) |
| A prediction interval needs at least three studies | **run-time check**: not given below three, and the result says why |

**D4, conditions in their place.** The wrong kind of input is a hard stop (port type `table`). The events, total,
study and outcome columns must be columns of the arriving table, and events and total must be numbers: validation
rules at the run request.

**D5, qualifiers on the input.** The scale, the between-study variance estimator, the interval method and the zero-event
correction are declared settings, said in the step's sentence and its receipt. Nothing is chosen silently.

**D6, the workflow end to end.** Find literature (present) → Appraise works (present) → an extraction table, read by
Tabular data (present; the extraction form is missing) → Select rows to one outcome (present) → **Pool estimates
across studies** (missing) → Table output (present), Chart as a forest plot (missing), Map by country (present; the
number of studies and the interval's width are missing). For question 3, Apply ruleset reads the pooled NNRTI
prevalence against WHO's 10% (present, once the threshold is read in the document).

**D11, the residual function.** Weighting studies by their own variance and by the variance between them, and saying
how much they disagree. No existing step does it.

### What the sources say, and the choices they lead to

- **The double arcsine is not offered.** Schwarzer, Chemaitelly, Abu-Raddad and Rücker,
  [Res Synth Methods 2019;10(3):476–483](https://pmc.ncbi.nlm.nih.gov/articles/PMC6767151/) (CC BY), show that its
  back-transformation can be seriously misleading, and name generalised linear mixed models as the alternative.
- **The binomial-normal model is the better model.** Lin and Chu,
  [Epidemiology 2020;31(5):713–717](https://pmc.ncbi.nlm.nih.gov/articles/PMC7398826/) (NIH author manuscript, no
  licence stated), found smaller bias and better coverage than transforming first, and no need for a correction at zero.
- **Paule-Mandel for tau², DerSimonian-Laird as an option.** Veroniki and colleagues,
  [Res Synth Methods 2016;7(1):55–79](https://pmc.ncbi.nlm.nih.gov/articles/PMC4950030/) (CC BY), recommend
  Paule-Mandel for dichotomous data over DerSimonian-Laird. DerSimonian-Laird stays an option, because published
  reviews used it and reproducing one needs it.
- **The Hartung-Knapp interval by default.** IntHout, Ioannidis and Borm,
  [BMC Med Res Methodol 2014;14:25](https://pmc.ncbi.nlm.nih.gov/articles/PMC4015721/) (CC BY), found its error rates
  more adequate than DerSimonian-Laird's, most of all with few studies.
- **No funnel plot.** Hunter and colleagues, J Clin Epidemiol 2014;67(8):897–903, report that funnel plots are
  inaccurate for proportions. No open copy was found: the reason stands on a closed paper, a gap stated here.
- **The prediction interval** is reported with the pooled estimate. The usual citation, Riley, Higgins and Deeks, BMJ
  2011;342:d549, has no open copy that was found. An open source for it is still to be found.

### A decision for the practitioner: which model first

Two ways to start, and the open reviews above pool in neither the same way:

1. **Logit, inverse variance, Paule-Mandel, Hartung-Knapp** first. The lab can check it now: statsmodels 0.15.0's
   `combine_effects` gives Paule-Mandel (`iterated`) and DerSimonian-Laird (`chi2`), I², and a weighted least squares
   random-effects row, which should be its Hartung-Knapp form (to be confirmed in check 62). It needs the 0.5
   correction at zero, which matters for integrase.
2. **The binomial-normal model** first, as the sources prefer. Neither Fieldwork nor the lab has a reference for it:
   statsmodels fits no frequentist mixed binomial model, and the lab does not run R, where metafor is the usual
   reference. Admitting it means finding a reference by other authors first.

The recommendation is 1 now and 2 next, with the result naming its model. Gupta and colleagues pooled with a logistic
random-effects model, which is 2, so reproducing their review waits for 2. Macdonald and colleagues used the double
arcsine, which is not offered, so theirs is not a reproduction target.

### Left to later reviews

- **Meta-regression** (questions 2 and 4): an option of this step, using the same weights and tau², not of
  **Regression**, which does not weight studies by their variance. Its own review, after this step is checked.
- **The extraction form and risk of bias**: whether they go in **Appraise works** or a new step. Their own review.
- **Ratios** (an estimate and its standard error) as a second input form.

## The binomial-normal model, built 2026-12-09

**What was built.** A second model in Pool estimates across studies (0.2.0):
- each study's events are binomial on its own logit;
- the logits are normal about the pooled one;
- the fit is by maximum likelihood, with no correction at zero.

Each study's integral uses 25-node Gauss-Hermite quadrature, centred and scaled at that study's mode. The pooled logit
comes from Newton's method at each tau; tau comes from a golden-section search on that profile. The standard error
comes from the Hessian in the pooled logit and tau², by central differences at steps of 1e-3.

The other figures follow metafor's `rma.glmm`:
- I² uses the typical within-study variance.
- Heterogeneity is the likelihood ratio test of each study's own proportion against one for all.
- The intervals are on the normal, or on t with k − 1 degrees of freedom.

The step now also lists a study it left out, or one named twice in a pool, in the result's Data quality (D3 above).
That report had said every table result had no attributes, which is fixed in the same release.

**The references.** Both are by other authors.
- metafor 4.8.0 with lme4 2.0.1 (R 4.4.1), installed from CRAN with the practitioner's approval. Its figures are
  recorded by `check_65_metafor.R`, because the lab runs Python.
- scipy's `quad` at 1e-13 relative, with `optimize`, which needs no choice of quadrature nodes.

**What was found.**

| Case | Finding |
| --- | --- |
| Five studies, one with no events | All three agree. The pooled logit is −2.0214005 here and in scipy; metafor's is −2.0213968, at a log likelihood 1.1e-10 lower. metafor's standard error is 4e-5 below scipy's; this step's is within 1e-5 of scipy's |
| West, five studies, one with 60 of 60, tau² ≈ 12 | metafor's 7-node quadrature stops 4e-5 short of the maximum in log likelihood (tau² 12.078 against 12.167). Before the fix, this step's standard error was 0.1% off, because it was taken from the quadrature's moments rather than from the likelihood's own curvature |
| Four studies, two with no events | tau² is 0, and the pool is the common proportion, here and in metafor |
| Four identical studies | metafor cannot fit (*"Cannot fit ML model"*). This step and scipy give tau² = 0 |

**What this does not establish.** Agreement shows the three give the same numbers. It does not show the interval
covers at its stated rate, which needs a simulation. It does not show the model suits a review: that is the
reviewer's judgement.

## Validation it would commit to

- **Lab check 62**: the pooling step against an implementation by other authors on the same study table. The lab runs
  Python and holds statsmodels 0.15.0, whose meta-analysis module gives DerSimonian-Laird and Paule-Mandel with the
  Hartung-Knapp option. A binomial-normal model needs another reference; R's metafor is the usual one and the lab does
  not run R. That is for the admission review.
- **A published review reproduced**: its pooled estimates and heterogeneity, recomputed from its own study table,
  agreeing within its reported precision, or each difference explained.
- A test that fails when the pooling is reverted, as any repair needs.

## What would close it

- The pooling step's admission review, written before the code.
- Lab check 62 agreeing with the step.
- One open review's pooled prevalence reproduced from its study table.

## What this does not establish

- That a review run through Fieldwork would be complete: the closed databases are not searched, and the open indexes
  are themselves unequal across regions and languages, so an absence in the search is partly a finding about indexes.
- That any of the four questions has been answered. No study has been searched, screened or pooled here.
- Which scale or estimator is right for these data. That is chosen in the admission review, with its sources.
- That the gaps listed are all of them. They are what a reading of the manuals found, not what a review run through
  the steps would find.

## Addendum 2026-12-13 · Resistance scoring as an Apply ruleset step (Phase B)

The practitioner asked on 2026-12-13 whether Phase B's mutation-to-resistance scoring step can live in **Apply ruleset**
rather than a bespoke resistance-scoring widget.

**Yes, when sequence alignment is separated from clinical/surveillance interpretation:**

1. **Sequence → mutation table (small bioinformatics step, Phase B domain pack):** Reading nucleotide FASTA (`pol`
   PR/RT/IN), aligning against HXB2, handling indels/frameshifts and IUPAC mixed bases, and emitting canonical
   amino-acid substitutions (`pr_mutations`, `rt_mutations`, `in_mutations`, plus QC flags) belongs in a dedicated
   sequence-calling widget — not in the ruleset reasoner.
2. **Mutation table → resistance call (`Apply ruleset`):** Once mutations are tabular, resistance classification *is* a
   versioned ruleset, gaining `Apply ruleset`'s existing version pins, `mustNotBeReadAs` warnings,
   `requiredDeclarations` (gene region, subtype, sequencing assay/threshold), and auditable receipts without hardcoding
   HIV logic in the engine:
   - **WHO 2009 SDRM surveillance list** (Bennett et al., *PLOS ONE* 2009, CC BY 4.0) is pure presence/absence by drug
     class and fits a published data-only `fieldFrom` ruleset directly, once `Apply ruleset` adds a **token-aware
     comparator** (`containsToken` on delimited mutation lists) so unanchored substring matching cannot collide (e.g.,
     `M41L` vs. `M141L`).
   - **ANRS and Rega** clinical algorithms are boolean `any`/`all` combinations that need only a **`countMatches`**
     helper for threshold rules (such as *"≥ 2 thymidine-analogue mutations"*).
   - **Stanford HIVdb (ASI XML)** assigns additive integer penalty scores per mutation plus combination bonuses (e.g.,
     `K103N + P225H`) mapped to five susceptibility tiers (`0–9` Susceptible through `≥ 60` High-Level). Adding
     **additive point-sum scoring** to `Apply ruleset` unlocks Stanford ASI HIVDR rulesets *and* general clinical/epi
     scores (qSOFA, CURB-65, Wells) in the same engine.

For the *systematic review* workflow in this experiment, calling mutations from raw sequences remains out of scope when
extracting published study counts; the `call_mutations → Apply ruleset` split defines the boundary for Phase B when raw
public sequences (such as Steegen et al.'s 277 South African GenBank `pol` records `KT892975–KT893251`) are scored
directly inside Fieldwork.

**Source verification update (2026-12-13):** Live inspection of Europe PMC JATS XML showed that Ngoufack Jagni Semengue
et al. (`PMC10021461`, Table 1 and Table 3) lacks per-study integer resistance counts in its XML tables, whereas
Steegen et al. (`PMC5132262`, South Africa PDR, 9 provinces, exact integer counts + 25 mutation profiles) and Henerico
et al. (`PMC12390731`, Tanzania ADR & subtypes, 25 cohorts, back-calculated from rounded Table 1 percentages with
upstream anomalies flagged) supplied open tables exercised in the local Phase A worked example
(`example-2025-africa-hiv-drug-resistance`), where `Pool estimates across studies` (`binomial-normal` vs. `logit + 0.5`)
demonstrated the 3.8× zero-event inflation on South Africa PI PDR (`0.72%` vs. `2.73%`, 7/9 provinces at zero) and
Tanzania's post-2019 dolutegravir-era INSTI ADR (`5.5%`, *k* = 4).
