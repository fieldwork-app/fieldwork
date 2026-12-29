# Study design

_Created 2026-10-31 · Updated 2026-12-27_

**A workflow declares HOW as well as WHERE.** `study_area` says where a study is; nothing said what
kind of study it is. This declares the design and the study period, and states which measures that
design can actually support.

## What it does

It declares one of seven designs and the period the study covers, and the
computations downstream find it by walking upstream from themselves.

| Design | What one row counts | What a two-by-two may estimate under it |
| --- | --- | --- |
| **cohort** | a person | risk, risk ratio, risk difference, odds ratio |
| **case-control** | a person | **the odds ratio only** |
| **cross-sectional** | a person | prevalence, prevalence ratio, prevalence odds ratio |
| **ecological** | **a group** | the same measures, as group-level quantities |
| **case-series** | a person | counts and intervals — no comparison group, so no ratio |
| **diagnostic-accuracy** | a person | sensitivity, specificity, and the positive and negative predictive values |
| **bibliometric** | **a published work** | nothing — a work is not a person at risk, so there is no ratio to form |

It also works out **how many to study**, from what you type, when the design has a calculation.

## Why case-control is the one that matters

In a cohort you sample people and follow them, so the row totals `a+b` and `c+d` are populations
at risk and `a/(a+b)` is a risk.

**In a case-control study you choose how many cases and how many controls to sample.** The row
totals are then artefacts of that choice — sample twice as many controls and `a+b` doubles while
nothing about the disease changes. So `a/(a+b)` is not a risk, and the risk ratio and risk
difference built from it are not estimable at all. The odds ratio survives because the
cross-product `ad/bc` does not depend on how many of each group were sampled.

Without a declared design, a case-control table is offered all three. The arithmetic is right and
two of the three answers mean nothing.

**What the odds ratio then means depends on how the controls were sampled** — and this widget
does not ask. Under incidence-density (risk-set) sampling an odds ratio estimates an incidence
rate ratio without needing the outcome to be rare; under cumulative sampling it does not. So
declaring `case-control` is enough to rule the risk measures out, and not enough to say which
ratio the surviving one is. Record how you sampled controls in the note field until there is a
field for it.

**Cross-sectional is the quieter failure.** There the arithmetic keeps its value and loses its
name: `a/(a+b)` is a prevalence, not a risk, and a prevalence ratio printed as `Risk Ratio (RR)`
is correct to three decimals and wrong about what it measures.

**Ecological is the inference, not the arithmetic.** The rows count groups. South London's
`contingency` workflow attaches a water company to each of 32 sub-districts, so every measure
over it is a statement about sub-districts — and a relation between group-level measures need not
hold between individuals.

## The study period

Declared here because it belongs to the **study**, not to a computation.

Written as it should read: `1854`, or `July–September 1854`.

## How a computation finds it

By walking **upstream** from itself. A design wired by an edge wins outright, because an edge is
an explicit statement; otherwise the walk looks back through the graph.

Three consequences worth knowing:

- **Upstream only.** A design declared downstream of a computation did not govern it, and a design
  on a parallel branch governs that branch and not this one.
- **Two different designs are refused, never resolved.** Which study you are running is not a tie
  this application may break. Two steps *agreeing* on one design is fine — what cannot be resolved
  is two answers to one question.
- **`relate_table`, `group_table`, `derive_value` and `select_rows` carry nothing.** The walk
  passes through them, so a declaration does not have to be threaded along a chain.

## How to use it

1. **Add it before the computations it governs.** It takes no input, so it sits at the start of a
   branch the way a study area does.
2. **Press Configure…, and choose the design and its measures.** The dialog shows what each design licenses before you choose it. What it cannot estimate has no box; untick anything it can estimate that the write-up should not carry.
3. **Write the study period**, on the dialog's first page, as it should read in a title: `1854`.
4. **Say what one row counts**, on the same page, if it is not a person. An ecological study counts groups —
   sub-districts, wards, districts — and this is where that is said once instead of in every
   caption.
5. **Connect it, or leave it upstream.** Wiring it to an epi widget's `design` port states which
   declaration governs that computation. Where there is no edge, anything downstream of it finds
   it by walking back through the graph.

If you are not sure which design you have, leave it out. Everything computes as it did before, and
a guessed declaration is worse than none.

## A test against its reference standard

Choose **diagnostic-accuracy** when the study reads a test against a reference standard. In the two-by-two, the rows
are the test's result, positive then negative, and the columns the reference standard's, present then absent. Name
the two-by-two's groups that way: the positive result as the first group, *present* as the case.

| Measure | What it is | From |
| --- | --- | --- |
| **Sensitivity** | Of those with the condition, the share the test finds | a/(a+c) |
| **Specificity** | Of those without it, the share the test clears | d/(b+d) |
| **Positive predictive value** | Of those testing positive, the share who have it | a/(a+b) |
| **Negative predictive value** | Of those testing negative, the share who do not | d/(c+d) |

**The predictive values depend on how common the condition is**, so the dialog asks *How did people come into the
study?*

- **As they came, consecutively or at random:** the table's prevalence is that of the people tested, and all four
  are reported.
- **Chosen by their reference result**, a number with the condition and a number without: the prevalence is the
  study's choice, so only sensitivity and specificity are reported.
- **Not sure or not stated:** only sensitivity and specificity are reported, until you say.

## How many to study

**How many to study**, on the dialog's first page, works out a sample size from what you type. The calculation
offered follows the design:

| Design | Calculation |
| --- | --- |
| cohort | Two groups compared: the exposed and the unexposed |
| case-control | Cases and controls |
| cross-sectional | A survey's proportion, or two groups compared |
| ecological, case-series, diagnostic-accuracy | None, and the fold says why |

1. Open **How many to study** and choose the **Calculation**.
2. Type what the study assumes. Confidence starts at 95%, power at 80% and the groups at one for one. The population,
   the expected frequency, the baseline and the effect are left for you.
3. The answer appears as you type, with the sentence the Methods note will carry. For two groups it gives three
   methods, as published: Kelsey et al., Fleiss, and Fleiss with a continuity correction. Every size is rounded up,
   so the study is never one short.

For a survey, the answer to **How was the sample drawn?** sets two inputs:

| Sampling | Design effect | Clusters |
| --- | --- | --- |
| Simple random or systematic | 1, not asked | 1, not asked |
| Stratified | You type it; it can be below 1 | 1, not asked |
| Cluster or multistage | You type it, usually above 1 | You type it |
| Convenience, or not answered yet | You type it | You type it |

A note above the inputs says which applies. Numbers you typed are kept, so changing the answer brings them back.
4. Press **Apply**. The sentence goes into Methods and every input into the receipt.

A sample size is only as sound as what was typed. The sentence says each input, so a reader can see what it rests on.

## What is asked after you select a design

**Surveillance is not on the list.** It says where data came from, and a study of any design can use
such data. It is an answer to the source question below. A workflow that only describes surveillance
counts declares no design.

For a cohort or an ecological study, the first page after the design is **the table**: you name the groups and the outcome and say what exposure is known for. The dialog draws the 2×2 in those words and marks the totals the study fixed. Select a cell to say what it counts and where it comes from, or that it was worked out from other cells. There are no numbers on this page: they come with the data, so it works for a study not yet begun. The other designs do not have this page yet.

The dialog runs one page at a time with **Next** and **Back**. Your answers are kept as a draft until **Apply**, which writes them all to the step; **Cancel**, × or Escape leave the step as it was, and ask first when something was answered. Selecting a design sets its questions. Where the table already says where each cell comes from, the first asks only whether any of it comes from a surveillance system. A blank for the group is filled from the table page, and you can change it. For a case-control
study that means how cases arose, when controls were sampled, whether they were matched, and where
they came from. Each answer writes a sentence into **Methods**, and most carry a caveat, shown beside the option while you choose it.
What the write-up prints is a second sentence, written for somebody reading the report rather than the dialog; where
an answer clears a concern rather than raising one, the report prints nothing for it. Answer
*not sure / not stated* when that is the truth: nothing stops, and the note says what is unknown. A
blank you leave stays visible in the sentence as `‹blank›`.

Answers stay stored if you change design, so trying another one loses nothing. Three questions come with every design: who or what decided who was exposed, how time is structured,
and whether the outcome can spread or cluster. If exposure was decided outside the investigators, two
more follow: what supports that claim, and whether to call this a natural experiment. That term has
more than one definition, so the note always names which one it means, and it never licenses causal
language.

**How was the sample drawn?** is asked of a cross-sectional study, and of any study whose data came from a survey:
simple random, systematic, stratified, cluster, multistage, convenience, or not sure. After a stratified, cluster or
multistage sample, **Does the analysis account for the sampling design?** follows.

That answer is read against the steps the design is connected to. Where a Two-by-two table or Regression reads a
table with a weight, stratum or cluster declared in **Describe columns…**, Methods says its estimates account for the
design, and how, unless you wrote the method yourself. Where you answered yes and a step's intervals are not adjusted,
Discussion names that step and why. Where a step estimates under the design, an answer of no or not sure is not
printed.

## The checklist

The last page of the dialog reads your workflow against your design, and the Inspector gives the counts.

**Read from this workflow** is checked against the canvas and changes as you build: whether a
two-by-two reads the design, whether data are connected, whether each input says where it came from,
whether the result reaches an output. It says the workflow holds these things, not that they are
right.

**Declared by you** is what you stated. Fieldwork records it and cannot check it.

The checklist reports and does not grade. Nothing on it stops a run. *Open* means no answer yet, and
*stated as unknown* means you answered that you do not know, which is a different fact. *Differs* means your words and the computation's do not match: they may still be one group, and that is for you to judge.

## More than one exposure

Most investigations of a shared meal compare a whole menu. **How were the exposures chosen?** records
whether they were named in advance or all compared as a screen. A screen raises a question and needs
other evidence to answer it. With several exposures, describe the table's groups in general, such as
*ate* and *did not eat*, because the same description applies to each. The checklist then says how many
were compared, and does not compare each with the declared groups.

## What it will not do

- **It will not work out your design from your data.** Four counts look identical whether they
  came from a cohort, a case-control study or a survey. Only you know which you ran.
- **It will not choose between two declarations.** A computation has one design port, and it
  takes one connection. Connect each design to its own computation: a workflow may hold two, on
  separate branches.
- **A bibliometric study is asked about its corpus, and nothing else.** Its six questions ask which
  indexes were searched and when, whether a work is credited whole or shared among its authors,
  what counts as impact, how records were matched, whether a country means an affiliation or the
  place the research was about, and whether retractions were checked. It is not asked who allocated
  exposure or whether the outcome can spread, because a published work has neither.
- **It will not hide an answer that contradicts the design.** Answering that the investigators
  allocated exposure, or that a case series has an internal comparator, does not stop the report.
  The design is declared as you chose it, and the report says first, in Methods and in Discussion,
  that the design does not fit. The step is flagged on the canvas until the design or the answer
  changes.
- **It will not check that your period is consistent with your data.** The period is text for a
  reader and a title. Whether a denominator covers the numerator's period is not checked.
- **It will not travel to another workflow.** A design governs the workflow it is in. A project of
  six workflows may have six different designs, or none.

## What it does not do yet

**It governs the two-by-two only.** A connected design decides what `two_by_two` reports: case-control keeps the odds ratio and drops the word risk, cross-sectional reports prevalence measures, a case series reports no comparison measure, and diagnostic accuracy reports the test's measures. `rate_ratio` carries the design and is not changed by it.

**An undeclared design is reported, not punished.** With no design connected, every measure is still computed, under a name for its arithmetic: ratio of row proportions, cross-product ratio, difference of row proportions. A line says no design is connected. The numbers are the same as before; only the names differ, because `a/(a+b)` is a risk only under some designs.

**It does not make a result correct.** It makes a wrong measure refusable. Whether the groups are
comparable, and whether a denominator's period covers its numerator's, are untouched.

## History

### 2026-12-27 · The checklist reads the sampling design answer as the run does (0.15.1)

**Fixed:** answered yes to *Does the analysis account for the sampling design?*, the checklist no longer asks you to
fill in the method where the run writes it. Where a step estimates under the declared design, the item is done and
says the run writes the method. Where no step does, it is to compare, and says what the run writes instead.

### 2026-12-27 · The sampling design answer is read against the data (0.15.0)

**Changed:** **Does the analysis account for the sampling design?** is read against the steps the design is connected
to. Where a Two-by-two table or Regression reads a table with a weight, stratum or cluster declared in **Describe
columns…**, Methods says its estimates account for the design by Taylor linearization and names the columns, unless
the method was written in. Where the answer is yes and a step's intervals are not adjusted, Discussion names the step
and why. Where a step estimates under the design, an answer of no or not sure, whose sentence and limitation would be
false, is not printed. Before, the answer changed only the words, never the numbers.

### 2026-12-26 · Survival curves are Time to event (0.14.1)

**Membership fixed, follow-up varies** now names **Time to event** for survival curves and the risk at a named day. It
said they had to be run elsewhere.

### 2026-12-25 · Where each analysis runs (0.14.0)

Three options now say where their analysis is done. **Membership fixed, follow-up varies**: a rate by person-time is
**Rate with a denominator**; survival curves are not computed here and have to be run elsewhere. **Controls
matched**, adjusted or not: **Two-by-two** with its matched sets, or **Regression**, logistic, with its matched sets,
which is conditional logistic regression.

### 2026-12-21 · The basis you type is printed (0.13.2)

An answer that says the investigators assigned exposure, but not by randomisation, asks on what basis. The report said
the declared design does not fit and stopped there, so what you typed went nowhere. It is printed now, once, in the
design's sentence and in the checklist item.

### 2026-12-21 · A contradicted design writes a receipt that parses (0.13.1)

Answering that exposure was assigned by the investigators, or that a case series has an internal comparator,
contradicts the design named above it, and the receipt records which answer did so. That record was written with a
separator on the wrong side, so the receipt could not be parsed at all. The receipt says exactly what it said before;
it can now be read.

### 2026-12-19 · A design its answers contradict is said, not stopped (0.13.0)

**Changed:** three answers say the declared design does not fit: the investigators allocated exposure, by
randomisation or otherwise, and a case series has an internal comparator. The first two used to stop the declaration:
no design, later questions not asked, no limitation printed, and the sentences written for them never reached a
report. Now all three behave alike. The design is declared and governs the steps it is connected to; the report says
the contradiction first, in Methods and in Discussion; the step is flagged on the canvas; and the receipt records
`fw:designContradictedBy`, in place of `fw:designStopped`.

### 2026-12-17 · The limitation a report prints is written for its reader (0.12.0)

**Changed:** what the write-up prints for each answer. Until now it printed the caveat shown beside the option, which is
written to somebody mid-decision, with the question and the other choices in front of them — so a report's limitations
could read *"Brings the surveillance questions below"*, *"As above"*, *"State it"* or *"No alignment caveat"*, which say
nothing to somebody reading the study. Every answer now has a sentence of its own for the report: 194 are written out,
and 41 print nothing, because an answer that clears a concern is not a limitation. The
caveats beside the options are unchanged. Two small things were settled with it: *not sure or not stated* on how people
came into a diagnostic accuracy study now says so, where it alone said nothing; and two surveillance answers that cited
*"the same source"* name it, since a report's reader cannot see the question above.

### 2026-12-17 · What an answer costs, written into the write-up (0.11.0)

**Added:** every answer that names what it costs now says so in the write-up. Choosing *before and after, no
comparison group* has always shown "Any concurrent change is confounded with the exposure change" while you chose it;
that sentence went no further. The run now writes it into **Discussion**, as a limitation, beside the Methods
sentence that says what was done. An unanswered question adds nothing: an open question is not a caveat.

### 2026-12-16 · A design that licenses nothing, and questions that say what they need (0.10.0)

**Added:** a seventh design, **bibliometric**, a study of published works. It is the first design here that licenses
no comparison measure at all, and that is the point of declaring it: a published work is not a person at risk and a
publication share is not a disease burden, so a risk, odds or rate ratio under it is refused by name rather than
computed and mislabelled. Both regression families and the rate layout stop, saying what to count instead — works,
authors, countries and citations, and a growth curve over publication years.

**Added:** its six questions — which indexes were searched and when, whether a work is credited whole or shared
among its authors, what counts as impact, how records and entities were matched, whether a country means an
affiliation or the place the research was about, and whether retractions and preprints were checked.

**Changed:** a question that used to be asked of every design is now asked only where the design can answer it. A
bibliometric study is not asked who allocated exposure, how time is structured, how the exposures were chosen,
whether the outcome can spread, or how the sample was drawn: a published work has no exposure and no risk window,
and a corpus retrieved by a query has no sampling frame. The six designs that were here before are asked exactly
what they were asked before.

### 2026-12-15 · A test against its reference, and how many to study (0.9.0)

**Added:** a sixth design, **diagnostic-accuracy**, which has the two-by-two report sensitivity, specificity and,
where people were enrolled as they came, the positive and negative predictive values. Its question, *How did people
come into the study?*, decides the predictive values.

**Added:** **How many to study**: a survey's proportion, two groups compared, or cases and controls, offered by the
design, its sentence carried into Methods and every input into the receipt. **How was the sample drawn?** names systematic, stratified, cluster and
multistage sampling, is asked whenever the data came from a survey, and sets a survey's design effect and clusters;
**Does the analysis account for the sampling design?** follows a stratified, cluster or multistage sample.

### 2026-12-07 · On the standard Inspector (0.8.2)

On the standard Inspector, as recorded since 0.165.0 while the code did not do it: the panel opens with its **Label**, and ends with **Learn and record**.

### 2026-12-04 · No empty Inputs heading (0.8.1)

A step that takes no input shows no Inputs heading.

### 2026-11-22 · Answers kept until Apply (0.8.0)

The dialog wrote each answer to the step as it was made, with Close and no Save. It is now the standard dialog: the
answers are a draft until Apply, and Cancel, × or Escape ask before discarding them. The checklist on the last page
reads the draft, so it shows what has just been answered.

### 2026-11-22 · On the standard Inspector (0.7.0)

The Inspector became the standard one: name, inputs, one sentence of the design, what it reports, its period and its
unit, then **Configure…**, and the checklist under Result. The period, the unit of analysis and the note moved from the
Inspector into the dialog's first page, beside the design.
