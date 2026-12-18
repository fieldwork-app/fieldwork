# Draft: what each study-design answer should say in a report's Discussion

_Created 2026-12-17 · Updated 2026-12-17_

**Drafted 2026-12-17, read and approved the same day, and in the code since.** Study design 0.12.0.

**Revised 2026-12-17 after a second reading**, which the practitioner passed on and which was checked claim by claim
against the code before anything was taken. What changed, and why, is noted beside each answer below; the three
substantive classes were a sentence that told a reader what the report contains when the answer cannot know it
(`X4.4`, `C3.4`, `E7.2`), an instruction to the author left standing (`X3.2`, `CC6.2`), and five more clearances that
only restate what Methods has already printed (`X3.1`, `X6.1`, `S9.1`, `S10.1`, `BIB2.3`). Two cuts reverse part of
what was approved and are flagged as such: the Knol prevalence counts in `CC1.3`, `CC2.3` and `CC3.5`, and the note in
`CC3.1` that a paper this project could not read is closed.

Written for: the practitioner, reading prose and judging whether each sentence belongs
in a published report's Discussion.

## What this is

`src/study-design-questions.ts` holds 53 questions and 235 options. **221 of those options
carry a `caveat`**, and that one string is used in two places:

- `src/study-design-dialog.ts:79` — under the chosen option in the declaration dialog,
  as `<p class="description design-caveat">`, written **to the person answering**.
- `src/run-epidemiology.ts:94` — into the report's **Discussion**, written **to the reader
  of the report**.

The caveats never reach the N3 receipt (`src/study-design.ts` does not read `caveat`), so
changing what a report prints breaks no evidence claim.

The proposal is **not to rewrite the 221 caveats**. The caveat stays exactly as it is in all
221 cases, because the dialog is its correct audience. The code change adds an optional
second string, `limitation?: string`, read only by the report. Where an option has none, the
report falls back to the caveat as today; where it has `limitation: ''`, the report prints
nothing.

## How to read a line here

Each option is one block: the first line gives its id, its label, and **the caveat exactly as the code holds it**, in
italics; the line after the arrow is what a report would print. The caveats are quoted and never edited here, including
their shorthand citations -- a draft that tidied them would be a draft of itself rather than of the code.

## Marks used below

- **nothing** — the report should print nothing. The caveat is a clearance ("no alignment
  caveat"), dialog navigation ("brings the surveillance questions below"), or a justification
  for a choice rather than a limitation on it. Precedent: the 14 options that already carry
  no caveat at all are exactly the answers with nothing to warn about.
- **split** — the caveat mixes a clearance with a real limitation; the report gets the
  limitation limb only.
- **rewritten** — the caveat is a telegraphic note to the answerer ("Recall bias",
  "State it", "As above"). The report gets a sentence that stands on its own, names the
  study's own circumstance, and does not instruct the author.
- **unchanged** — the caveat already reads as Discussion prose. (It turns out none do
  without at least a subject added; see "What this exercise found" at the end.)

---

## SRC [any] Where did the data come from?

**SRC.1** A surveillance system — *Brings the surveillance questions below*
→ **nothing**. Dialog navigation.

**SRC.2** A survey — *Brings the question of how the sample was drawn*
→ **nothing**. Dialog navigation; X4 and X6 carry the limitation.

**SRC.3** A registry — *Say what the registry covers and how complete it is*
→ **rewritten**. The data come from a registry. What that registry covers, and how
complete it is, bears on every figure here and is not established by these data.

**SRC.4** Vital records — *Coding and coverage of registration apply*
→ **rewritten**. The data come from vital records, so how causes were coded and how
completely events were registered both limit what these counts can show.

**SRC.5** Records kept for another purpose — *They were not made for this question*
→ **rewritten**. The records were kept for another purpose. The variables were not defined
for this question, and what is missing was never collected rather than lost.

**SRC.6** Collected for this study — (no caveat)
→ **nothing** (already).

**SRC.7** Constructed for teaching — *These are not real observations*
→ **rewritten**. The data were constructed for teaching. Nothing here is an observation of
real people or places, and no figure in this report is a finding about the world.

**SRC.8** Not sure / not stated — *No claim about the source*
→ **rewritten**. Where the data came from is not stated, so nothing in this report rests on
a known source.

## A1 [any] Who or what decided which units were exposed?

**A1.1** Investigators, by randomisation — *Stop, under decision 3: this is outside the five observational designs, so the design above should not be declared*
→ **rewritten**. Exposure was assigned by the investigators, by randomisation. That is a
trial, and not a study of the kind this report describes, so the design named above does not fit
it.
*(Flag: this and A1.2 are the only caveats that tell the answerer to stop. If a report can be
produced at all from this answer, the sentence above is what it should carry — but it is worth
deciding whether the declaration should be refused instead.)*

**A1.2** Investigators, not by randomisation — *Stop, under decision 3. The basis must be named*
→ **rewritten**. Exposure was assigned by the investigators, but not by randomisation. That
is not a study of the kind this report describes, and the basis on which exposure was assigned is
not named here.

**A1.3** Outside the investigators, by a true chance mechanism — *Being selected may affect the outcome by another route (DiNardo)*
→ **rewritten**. Exposure was set outside the investigators by a true chance mechanism. Being
selected may itself affect the outcome by a route other than the exposure (DiNardo).

**A1.4** Outside the investigators, by an explicit rule or boundary — *Units may manipulate their position, and a score alone is not enough (DiNardo; Craig 2017)*
→ **rewritten**. Exposure followed an explicit rule or boundary. Units may be able to
manipulate their position with respect to it, and the score alone is not enough to rule that
out (DiNardo; Craig 2017).

**A1.5** Outside the investigators, argued as-if random — *Outside control is not as-if random. Balance on measured variables cannot show balance on unmeasured ones*
→ **rewritten**. Exposure is argued to be as-if random because it was outside the
investigators' control. Outside control is not itself as-if random, and balance on the measured
variables cannot show balance on the unmeasured ones.

**A1.6** Outside the investigators, selective — *Selection is the norm (Craig 2012). Name the selection and the method for it*
→ **rewritten**. Exposure was set outside the investigators and selectively, which is the norm
(Craig 2012). The selection, and the method chosen to address it, are not named here.

**A1.7** Subjects' own choice or habit — *An ordinary observational comparison*
→ **nothing**. A clearance. This is one of the five sentences that read oddly in the Discussion
of a plain cohort declaration today.

**A1.8** No exposure compared — *Typical of case series*
→ **nothing**. Descriptive, not a limitation.

**A1.9** Not sure / not stated — *The design stands; causal wording is withheld*
→ **rewritten**. Who decided which units were exposed is not stated, so no causal wording is
used anywhere in this report.

## A2 [any] What supports the allocation claim? Choose all that apply.

**A2.1** Assignment process documented — *Qualitative, and it does the main work*
→ **rewritten**. The support for the allocation claim is a documented assignment process.
That evidence is qualitative, and it carries the main weight of the claim.

**A2.2** Groups compared before exposure — *Measured variables only*
→ **rewritten**. The groups were compared before exposure. Such a comparison covers the
measured variables only.

**A2.3** Negative control or placebo date or place — *A pass does not prove validity, and a signal does not give the bias's form or size*
→ **rewritten**. A negative control was used. Passing it does not prove validity, and a signal
does not give either the form or the size of the bias.

**A2.4** None — *The claim stands as asserted*
→ **rewritten**. No support is offered for the allocation claim, so the claim stands as
asserted.

**A2.5** Not sure / not stated — *No support is recorded*
→ **rewritten**. No support for the allocation claim is recorded.

## A3 [any] Should this be called a natural experiment?

**A3.1** Do not use the term — (no caveat)
→ **nothing** (already).

**A3.2** Yes, in the broad sense — *Broad means exposure was outside the investigators' control. It does not license causal language*
→ **rewritten**. The study is called a natural experiment in the broad sense, meaning only
that exposure was outside the investigators' control. That does not license causal language.

**A3.3** Yes, in the narrow sense — *Narrow means random or as-if random assignment, and the argument must be stated*
→ **rewritten**. The study is called a natural experiment in the narrow sense, which means
random or as-if random assignment. The whole claim rests on the argument given for that.

**A3.4** Not sure / not stated — *The term is not printed*
→ **nothing**. A statement about the report's own wording, not about the study.

## T1 [any] How is time structured?

**T1.1** One period — (no caveat)
→ **nothing** (already).

**T1.2** Before and after, no comparison group — *Any concurrent change is confounded with the exposure change*
→ **rewritten**. Time is structured as before and after with no comparison group, so anything
else that changed at the same time is confounded with the change in exposure.

**T1.3** Before and after, with a comparison group — *Name why trends would have run parallel. Passing a pre-trend test does not show it*
→ **rewritten**. A comparison group is used. Why the two trends would have run parallel in the
absence of the exposure is not established here, and passing a pre-trend test does not show it.

**T1.4** Repeated series, at least three points before and after — *Assumes the pre-trend continues; vulnerable to co-interventions and population change*
→ **rewritten**. The series has at least three points before and after. The estimate assumes
the pre-exposure trend would have continued, and is vulnerable to co-interventions and to
change in the population.

**T1.5** Not sure / not stated — *No change is attributed to the event*
→ **rewritten**. How time is structured is not stated, so no change here is attributed to the
event.

## EX1 [any] How were the exposures chosen?

**EX1.1** One exposure, named in advance — (no caveat) → **nothing** (already).
**EX1.2** A few, each named in advance — (no caveat) → **nothing** (already).

**EX1.3** Everything available was compared — *A result from a screen raises a question, and needs other evidence to answer it*
→ **rewritten**. Every available exposure was compared. A result from such a screen raises a
question; answering it needs evidence from outside this study.

**EX1.4** Not sure / not stated — *Read every result as a screen*
→ **rewritten**. How the exposures were chosen is not stated, so every result here is read as
one from a screen.

## C1 [cohort] Do eligibility, exposure assignment and start of follow-up share one date?

**C1.1** All coincide — *No alignment caveat*
→ **nothing**. A clearance.

**C1.2** Follow-up starts after assignment — *Left truncation*
→ **rewritten**. Follow-up starts after exposure was assigned, so the cohort is left-truncated:
anyone who had the outcome between the two dates is not in it.

**C1.3** Exposure defined by events after follow-up starts, time counted as exposed or excluded — *Immortal time: rate or hazard ratio is biased, and is not offered as an effect*
→ **rewritten**. Exposure is defined by events after follow-up began, with that time counted as
exposed or excluded. The immortal time this creates biases the rate or hazard ratio, which is
not offered here as an effect.

**C1.4** Same, with person-time split by actual exposure — *A time-dependent ratio is reportable. It avoids immortal time but rests on a constant hazard ratio and does not align eligibility and assignment (Hernán et al. 2025)*
→ **split**. Person-time is split by actual exposure, which avoids immortal time. The
time-dependent ratio still rests on a constant hazard ratio, and eligibility and assignment are
still not aligned (Hernán et al. 2025).
*(This is the mixed case that makes a crude pattern match unsafe: the first sentence is a
clearance, the rest is a limitation.)*

**C1.5** Not sure / not stated — *Causal reading withheld*
→ **rewritten**. Whether eligibility, exposure assignment and the start of follow-up share one
date is not stated, so a causal reading is withheld.

## C2 [cohort] Is every subject observed for the full risk window?

**C2.1** Yes, fixed horizon, fixed membership — *Risk, risk ratio and risk difference at that horizon*
→ **nothing**. Names what may be reported; a clearance.

**C2.2** No, membership fixed but follow-up varies — *Person-time or survival methods; give risk at a named horizon*
→ **rewritten**. Membership is fixed but follow-up varies, so these figures rest on person-time
or survival methods, and any risk is read only at the horizon named with it.

**C2.3** No, people enter and leave — *Rates only, no risk*
→ **rewritten**. People enter and leave the population, so these figures are rates; a risk
cannot be read from them.

**C2.4** Not sure / not stated — *Risk not named*
→ **rewritten**. Whether every subject was observed for the full risk window is not stated, so
no risk is named here.

## C3 [cohort] How many were lost, by exposure group, and why?

**C3.1** None or almost none — *Horizon risk reportable*
→ **nothing**. A clearance.

**C3.2** Lost, reasons explained by measured factors — *Assumption cannot be proven over MNAR*
→ **rewritten**. Subjects were lost to follow-up, and the reasons are taken to be explained by
the measured factors. That assumption cannot be proven against the alternative that the loss
was missing not at random.

**C3.3** Lost, related to unmeasured risk — *Sensitivity bounds needed*
→ **rewritten**. Loss to follow-up is related to unmeasured risk, so these estimates need
sensitivity bounds and are not read as point answers.

**C3.4** Not sure / not stated — *Report counts if any; treat as MNAR at planning*
→ **rewritten**. How many were lost to follow-up, by exposure group, is not stated, so loss
that fell differently on the exposed and the unexposed cannot be ruled out; it is treated here as
missing not at random.

## C4 [cohort] Were subjects already exposed when follow-up began?

**C4.1** No, exposure began when follow-up began — *This estimates the effect of starting exposure*
→ **nothing**. Names what is estimated; a clearance.

**C4.2** Yes, and the question is about continuing or stopping — *Valid for that contrast only*
→ **rewritten**. Subjects were already exposed when follow-up began, and the question asked is
about continuing or stopping. The estimate is valid for that contrast only.

**C4.3** Yes, and the question is what starting exposure does, assuming its effect is constant — *Assumption must be stated*
→ **rewritten**. Subjects were already exposed when follow-up began, and the estimate is read
as the effect of starting exposure. That reading assumes the effect of exposure does not change
over time.

**C4.4** Yes, and the question is what starting exposure does, though its effect may change over time — *Result describes survivors*
→ **rewritten**. Subjects were already exposed when follow-up began and the effect may change
over time, so this result describes those who survived to the start of follow-up.

**C4.5** Not sure / not stated — *The effect of starting exposure is not named*
→ **rewritten**. Whether subjects were already exposed when follow-up began is not stated, so
the effect of starting exposure is not named here.

## CC1 [case-control] Were cases new or existing?

**CC1.1** New — (no caveat) → **nothing** (already).

**CC1.2** Existing — *Prevalence odds ratio; reads as a rate ratio only if duration does not depend on exposure*
→ **rewritten**. Cases were existing, so this is a prevalence odds ratio. It reads as a rate
ratio only if how long someone stays a case does not depend on exposure.

**CC1.3** Not sure / not stated — *13 of 150 unclear in Knol*
→ **rewritten**. Whether cases were new or existing is not stated, so which odds ratio this is
cannot be said.

## CC2 [case-control] Did cases arise from a fixed group or a population with people entering and leaving?

**CC2.1** Fixed — (no caveat) → **nothing** (already).
**CC2.2** Entering and leaving — (no caveat) → **nothing** (already).

**CC2.3** Not sure / not stated — *2 of 102 dynamic studies unclear*
→ **rewritten**. Whether the cases arose from a fixed group or from a population with people
entering and leaving is not stated, so whether the target is a risk ratio or a rate ratio cannot
be said.

## CC3 [case-control] When were controls sampled?

**CC3.1** Survivors at end of follow-up (fixed) — *Cohort odds ratio; rarity question follows. Censoring must also be unrelated to exposure (Knol 2008, p. 1074). Any further condition in Greenland and Thomas 1982, a closed paper, is a gap*
→ **rewritten**. Controls were the survivors at the end of follow-up in a fixed population, so
this is a cohort odds ratio and reads as a risk ratio only if the outcome is rare. Censoring
must also have been unrelated to exposure (Knol 2008, p. 1074).

**CC3.2** Everyone at baseline, case-cohort (fixed) — *Risk ratio; censoring unrelated to exposure (Knol); overlap needs special formulas (Kerr). Cox-type analysis not covered*
→ **rewritten**. Controls were sampled from everyone at baseline, a case-cohort design, so this
estimates a risk ratio provided censoring was unrelated to exposure (Knol 2008). Overlap between the
cases and the subcohort needs the special variance formulas (Kerr 2023), and a Cox-type analysis is
not covered here.

**CC3.3** From those at risk at each case's time, analysed with time matching — *Rate ratio. Constant hazard ratio per Kerr, none further per Knol*
→ **rewritten**. Controls were sampled from those at risk at each case's time and analysed with
time matching, so this estimates a rate ratio. Kerr's account of it assumes a constant hazard
ratio; Knol sets no further condition.

**CC3.4** Over the same period, not time matched (dynamic) — *Rate ratio given stable exposure distribution. Violation biases toward the null*
→ **rewritten**. Controls were sampled over the same period without time matching, so this
estimates a rate ratio provided the distribution of exposure was stable over that period. Where
it was not, the estimate is biased toward the null.

**CC3.5** Not sure / not stated — *32 of 102 dynamic studies in Knol*
→ **rewritten**. When controls were sampled is not stated, so which ratio this is cannot be
said.

## CC4 [case-control] Were controls matched, and on what?

**CC4.1** No — (no caveat) → **nothing** (already).

**CC4.2** Yes, on ‹factors›, adjusted by any valid method — *[long; see source]*
→ **rewritten**. Controls were matched on the factors named above, and the analysis adjusted
for them. Matching does not itself remove confounding. Pearce (2016) holds that adjustment by
any valid method suffices; the CDC's field text is firmer, holding that matched data typically
require a matched analysis such as conditional logistic regression (Jackson and Griffin, Field
Epidemiology Manual, ch. 7), with ch. 8 saying the analysis must account for the matching. Both
agree that matching alone does not remove confounding, and a two-by-two table, being a crude
table, performs neither.

**CC4.3** Yes, not adjusted — *Crude odds ratio is usually biased toward unity (Pearce: true 2.00, crude 1.68). Controls cannot estimate a population attributable fraction (STROBE, Box 2)*
→ **rewritten**. Controls were matched and the analysis was not adjusted for the matching. A
crude odds ratio from matched data is usually biased toward unity — Pearce's worked example
moves a true 2.00 to a crude 1.68 — and controls cannot be used to estimate a population
attributable fraction (STROBE, Box 2).

**CC4.4** Not sure / not stated — *Adjustment status unknown*
→ **rewritten**. Whether the analysis was adjusted for the matching is not stated.

## CC5 [case-control] Was exposure measured the same way and period for cases and controls?

**CC5.1** Yes, from records made before onset — *Lower recall concern*
→ **nothing**. A clearance.

**CC5.2** Yes, by report after the outcome — *Recall bias*
→ **rewritten**. Exposure was reported after the outcome was known, so recall bias is possible
in both groups and may differ between them.

**CC5.3** No — *Differential measurement*
→ **rewritten**. Exposure was not measured in the same way or over the same period for cases
and controls, so the measurement itself differs between the two groups being compared.

**CC5.4** Not sure / not stated — *Comparability unknown*
→ **rewritten**. Whether exposure was measured alike for cases and controls is not stated, so
their comparability is unknown.

## CC6 [case-control] Where did controls come from?

**CC6.1** Random sample of the source population — *In theory best, hard to enrol (SS1978 L6 §2, Step 8)*
→ **nothing**. A clearance with a practical note.

**CC6.2** Neighbours, same practice or hospital, or friends — *Common alternatives, which may be less representative (same source). Controls must not have the disease*
→ **rewritten**. Controls were neighbours, patients of the same practice or hospital, or
friends. These are common alternatives to a random sample and may be less representative of the
source population (CDC, Principles of Epidemiology in Public Health Practice, Lesson 6). An
undiagnosed case among the controls biases the odds ratio towards 1.

**CC6.3** Not sure / not stated — *Representativeness unknown*
→ **rewritten**. Where the controls came from is not stated, so how well they represent the
source population is unknown.

## X1 [cross-sectional] Could the outcome have changed the exposure as measured?

**X1.1** No, exposure fixed before disease — *Time order secure* → **nothing**.
**X1.2** Exposure dated from records — *Time order assessable; partly cohort-like in information* → **nothing**.

**X1.3** Yes, current exposure the outcome could alter — *Association only*
→ **rewritten**. Exposure was measured as it is now and the outcome could have altered it, so
these figures describe an association and not an effect.

**X1.4** Not sure / not stated — *Treated as association*
→ **rewritten**. Whether the outcome could have changed the exposure as measured is not stated,
so these figures are read as an association only.

## X2 [cross-sectional] Could exposure change how long someone stays a case?

**X2.1** No — *Discussion against incidence possible, assumption stated*
→ **rewritten**. Exposure is taken not to change how long someone stays a case. That assumption
is what allows the prevalence here to be discussed against incidence.

**X2.2** Yes — *Prevalence reflects incidence and duration together; direction is an inference*
→ **rewritten**. Exposure can change how long someone stays a case, so prevalence here reflects
incidence and duration together, and any statement about direction is an inference.

**X2.3** Not sure / not stated — *No statement about incidence*
→ **rewritten**. Whether exposure changes how long someone stays a case is not stated, so no
statement is made here about incidence.

## X3 [cross-sectional] Is the outcome common among the unexposed, and which ratio is wanted?

**X3.1** Rare — *Ratios nearly agree; say which*
→ **nothing**. A clearance: the ratios agree, and Methods already names which is reported.

**X3.2** Common, prevalence ratio chosen — *Check convergence where modelled. Not an incidence measure, and it can cross 1 under differential exit (Thompson)*
→ **rewritten**. The outcome is common and the prevalence ratio is reported. A prevalence ratio is not an incidence measure, and it
can cross 1 under differential exit (Thompson 1998).

**X3.3** Common, prevalence odds ratio kept — *Do not read as a prevalence ratio or a risk*
→ **rewritten**. The outcome is common and the prevalence odds ratio is kept, so it may not be
read as a prevalence ratio or as a risk.

**X3.4** Common, prevalence odds ratio read as an incidence rate ratio — *Needs stationarity and equal disease duration in exposed and unexposed (Strömberg), which Axelson and Thompson doubt. The basis must be named*
→ **rewritten**. The outcome is common and the prevalence odds ratio is read as an incidence
rate ratio. That reading needs stationarity and equal disease duration in the exposed and the
unexposed (Strömberg 1994), which Axelson and Thompson doubt; it holds only on the basis named with
it above.

**X3.5** Not sure / not stated — *Both shown, neither favoured*
→ **rewritten**. Whether the outcome is common among the unexposed is not stated, so both
ratios are shown and neither is favoured.

## X4 [sampling] How was the sample drawn?

**X4.1** Simple random — *Binomial interval; no design effect* → **nothing**.

**X4.2** Systematic: every kth from a list — *Read as simple random unless the list repeats a pattern every k*
→ **rewritten**. The sample was systematic, every kth from a list. It is read as a simple random
sample, which holds unless the list repeats a pattern every k.

**X4.3** Stratified — *Strata sampled separately; the design effect can be below 1; weights are needed where strata were sampled at different rates*
→ **rewritten**. The sample was stratified, each stratum sampled separately. The design effect
can be below 1, and weights are needed where strata were sampled at different rates.

**X4.4** Cluster — *Groups sampled, then people in them; the design effect is usually above 1*
→ **rewritten**. The sample was a cluster sample: groups were sampled, then people within them.
The design effect is usually above 1, so the true sampling variability is larger than a simple
random sample's, and an interval computed as though the sample were simple random is too narrow.

**X4.5** Multistage: clusters, then people within them — *Often within strata; the design effect is usually above 1*
→ **rewritten**. The sample was multistage: clusters, then people within them, often within
strata. The design effect is usually above 1.

**X4.6** Convenience — *Describes the sample only*
→ **rewritten**. The sample was a convenience sample, so these figures describe the sample and
no population beyond it.

**X4.7** Not sure / not stated — *No population inference*
→ **rewritten**. How the sample was drawn is not stated, so no inference is made to any
population.

## X6 [sampling-design] Does the analysis account for the sampling design?

**X6.1** Yes: the weights, strata and clusters are in the data — *Design-based interval and design effect; for associations state whether weighted*
→ **nothing**. Both limbs are clearances: the design variables are present, and whether an
estimate is weighted is said with it rather than being a limit on it.

**X6.2** No: the design variables are absent — *Point prevalence may not represent the population; interval unadjusted*
→ **rewritten**. The design variables are absent from the data, so the point prevalence may not
represent the population and the interval is unadjusted for the design.

**X6.3** Not sure / not stated — *Interval unadjusted*
→ **rewritten**. Whether the analysis accounts for the sampling design is not stated; the
interval here is unadjusted for it.

## X5 [cross-sectional] On which ratio are differences between strata judged?

**X5.1** Prevalence ratio — *Modification on one ratio does not imply it on the other (Strömberg 1995; Thompson Tables 4-5)*
→ **rewritten**. Differences between strata are judged on the prevalence ratio. Modification on
one ratio does not imply modification on the other (Strömberg 1995; Thompson 1998, Tables 4-5).

**X5.2** Prevalence odds ratio — *As above*
→ **rewritten**. Differences between strata are judged on the prevalence odds ratio.
Modification on one ratio does not imply modification on the other (Strömberg 1995; Thompson,
Tables 4-5).
*(The caveat's "As above" is a back-reference to the sibling option, which the report's reader
cannot see.)*

**X5.3** Both shown — *Conflict stated, if any*
→ **nothing**. A clearance; where the two conflict, the figures say so.

**X5.4** Not sure / not stated — *No claim of modification or confounding*
→ **rewritten**. On which ratio differences between strata are judged is not stated, so no claim
of modification or confounding is made.

## E1 [ecological] What is the claim about?

**E1.1** The effect of a population intervention, the causal link being established elsewhere — *The ecological fallacy is moot only on that condition, and group analysis is then preferred (Morgenstern 1982, p. 1342). Confounding between groups and time trends remain*
→ **rewritten**. The claim is about the effect of a population intervention, with the causal
link established elsewhere. The ecological fallacy is moot only on that condition, and group
analysis is then preferred to individual analysis (Morgenstern 1982, p. 1342). Confounding
between groups, and time trends, remain.

**E1.2** Group rates, with cause not established — *The target is the group, but the data do not establish cause. This option is constructed from Morgenstern's condition*
→ **split**. The claim is about group rates. The target of inference is the group, and these
data do not establish cause.
*(The second sentence is provenance of the option itself, for the answerer, not the reader.)*

**E1.3** Individual risk — *Hypothesis-generating; no individual ratio. Schwartz limits this to cases where the group variable is an aggregate (E8)*
→ **rewritten**. The claim is about individual risk, so this study is hypothesis-generating and
no individual ratio is offered. Schwartz limits even that reading to the case where the group
variable is an aggregate of individual attributes.

**E1.4** Individual risk, exposure not normally measurable per person — *WHO's first exception. The fallacy still applies; no individual ratio*
→ **rewritten**. The claim is about individual risk for an exposure that cannot normally be
measured per person, which is WHO's first exception. The ecological fallacy still applies, and
no individual ratio is offered.

**E1.5** Size of an effect already established at individual level — *WHO's second exception. Establishment rests on the named source and not on these data*
→ **rewritten**. The claim is the size of an effect already established at individual level,
which is WHO's second exception. That the effect exists rests on the source named with it and
not on these data.

**E1.6** Individual risk, group variable argued as an instrument — *Four conditions (Loney and Nagelkerke). Geographic comparisons are harder to justify*
→ **rewritten**. The group variable is argued as an instrument for individual risk. Four
conditions must hold for that (Loney and Nagelkerke 2014), and geographic comparisons are harder to
justify than other instruments.

**E1.7** Not sure / not stated — *Treated as individual*
→ **rewritten**. What the claim is about is not stated, so it is treated as a claim about
individual risk, which carries the ecological fallacy in full.

## E2 [ecological] Is the within-group exposure distribution known?

**E2.1** Known, narrow — *Group mean may stand as a stated proxy*
→ **rewritten**. The within-group exposure distribution is known and narrow, so the group mean
stands here as a proxy for individual exposure, and is stated as one.

**E2.2** Known, wide — *Report the distribution; consider a hybrid design*
→ **rewritten**. The within-group exposure distribution is known and wide. The distribution is
reported with the figures, and a hybrid design would answer the question better than this one.

**E2.3** Not known — *Exposure is area-level only; no conversion of a group slope to an individual ratio*
→ **rewritten**. The within-group exposure distribution is not known, so exposure here is
area-level only and a group slope cannot be converted to an individual ratio.

**E2.4** Not sure / not stated — *As above*
→ **rewritten**. Whether the within-group exposure distribution is known is not stated, so
exposure here is area-level only and a group slope cannot be converted to an individual ratio.
*(Another "As above" back-reference.)*

## E3 [ecological] Were group-level confounders measured at the same level and period?

**E3.1** Measured and adjusted — *Ecologic adjustment does not guarantee individual-level control: a confounder at one level may not be one at the other (Morgenstern 1982, p. 1340)*
→ **rewritten**. Group-level confounders were measured and adjusted for. Ecologic adjustment
does not guarantee individual-level control: a confounder at one level may not be a confounder
at the other (Morgenstern 1982, p. 1340).

**E3.2** Measured, not adjusted — *"Adjusted" not available as a label*
→ **rewritten**. Group-level confounders were measured but not adjusted for, so nothing in this
report is adjusted.
*(The caveat is an instruction about the report's own labels, which the reader cannot act on.)*

**E3.3** Not measured — *Confounding by group open*
→ **rewritten**. Group-level confounders were not measured, so confounding by group remains
open.

**E3.4** Not sure / not stated — *No adjustment claimed*
→ **rewritten**. Whether group-level confounders were measured is not stated, so nothing here
is claimed as adjusted.

## E4 [ecological] Does the group match the exposure, with a stable population?

**E4.1** Yes — *State the proxy*
→ **rewritten**. The group matches the exposure and the population is stable. The group is
still a proxy for individual exposure, and is stated as one.

**E4.2** Partly, mixed strata — *Report or exclude the mixed stratum, and say which*
→ **rewritten**. The group matches the exposure only partly: some strata are mixed. The mixed
stratum is either reported or excluded above, and which was done is said there.

**E4.3** No — *Proxy; migration and lag concerns*
→ **rewritten**. The group does not match the exposure, so it is a proxy for it, and both
migration between groups and the lag between exposure and outcome bear on the result.

**E4.4** Not sure / not stated — *Proxy assumed*
→ **rewritten**. Whether the group matches the exposure is not stated, so the group is assumed
to be a proxy for it.

## E5 [ecological] Is an individual-level result available?

**E5.1** Agrees — *Triangulation* → **nothing**. A clearance.

**E5.2** Contradicts — *Fallacy confirmed under Idrovo's proposal*
→ **rewritten**. An individual-level result contradicts this one, which confirms the ecological
fallacy under Idrovo's proposal.

**E5.3** None — *Fallacy possible*
→ **rewritten**. No individual-level result is available, so the ecological fallacy remains
possible here.

**E5.4** Not sure / not stated — *Possible*
→ **rewritten**. Whether an individual-level result is available is not stated, so the
ecological fallacy remains possible here.

## E6 [ecological] Was the outcome counted alike across groups?

**E6.1** Yes, same definition and recording system — *Differences in diagnosis may remain*
→ **rewritten**. The outcome was counted with the same definition and recording system across
groups, though differences in how it was diagnosed may remain.

**E6.2** Known differences — *Group contrast may reflect recording*
→ **rewritten**. The outcome was counted differently across groups in known ways, so the
contrast between groups may reflect recording rather than occurrence.

**E6.3** Not sure / not stated — *No claim that recording was alike*
→ **rewritten**. Whether the outcome was counted alike across groups is not stated, so no claim
is made that recording was alike.

## E7 [ecological] How were the groups formed?

**E7.1** Existing areas or units, unrelated to the outcome — *Grouping may still follow an unmeasured risk factor*
→ **rewritten**. The groups are existing areas or units, formed without reference to the
outcome, though the grouping may still follow an unmeasured risk factor.

**E7.2** By exposure or a correlate of it — *Correlation is inflated; report a regression, not a correlation (Morgenstern 1982, p. 1342)*
→ **rewritten**. The groups were formed by exposure or by a correlate of it, which inflates the
correlation between group means. A regression slope is less sensitive to that grouping than a
correlation is (Morgenstern 1982, p. 1342).

**E7.3** By the outcome or a correlate of it — *Group estimates are more biased than individual ones (same source)*
→ **rewritten**. The groups were formed by the outcome or by a correlate of it, which makes the
group estimates more biased than individual ones would be (Morgenstern 1982, p. 1342).
*(Resolves "same source".)*

**E7.4** Not sure / not stated — *Grouping process unknown*
→ **rewritten**. How the groups were formed is not stated.

## E8 [ecological] What does the group variable measure?

**E8.1** An average of an individual attribute — *The ecological fallacy is live*
→ **rewritten**. The group variable is an average of an individual attribute standing in for
individuals, so the ecological fallacy is live here.

**E8.2** An integral variable — *Not a substitute for an individual study, and individual analysis may be impossible (Susser 1994, p. 826). It may be a cause in its own right (Schwartz 1994, pp. 820-821)*
→ **rewritten**. The group variable is an integral variable: it affects virtually all members
and varies between groups but not within them. It is not a substitute for an individual study,
and an individual analysis may be impossible (Susser 1994, p. 826). It may also be a cause in
its own right (Schwartz 1994, pp. 820-821).

**E8.3** A derived variable taken as a group property — *A proportion can be more than an average, as herd immunity shows (Susser 1994, p. 826). It has an individual effect only over and above the member's own attribute*
→ **rewritten**. The group variable is a derived variable taken as a group property: built from
members' attributes, but acting on each member through the group. A proportion can be more than
an average, as herd immunity shows (Susser 1994, p. 826), and it has an individual effect only
over and above the member's own attribute.

**E8.4** A group measure of a physical or chemical exposure — *Usually a proxy for individual exposure, not a group property (Diez-Roux 1998, p. 218). Treat it as standing in for individuals*
→ **rewritten**. The group variable is a group measure of a physical or chemical exposure, which
is usually a proxy for individual exposure rather than a group property (Diez-Roux 1998,
p. 218). It stands in for individuals here.

**E8.5** Testing that context acts on individuals — *Needs both levels; group data alone cannot show it*
→ **rewritten**. The study tests whether context acts on individuals, which needs data at both
levels; group data alone cannot show it.

**E8.6** Not sure / not stated — *Treated as standing in for individuals*
→ **rewritten**. What the group variable measures is not stated, so it is treated as standing in
for individuals.

## CS1 [case-series] Is there a written case definition applied alike to all?

**CS1.1** Yes — (no caveat) → **nothing** (already).

**CS1.2** No — *Frequency may reflect the definition*
→ **rewritten**. There is no written case definition applied alike to all, so the frequencies
here may reflect how cases were picked rather than the cases themselves.

**CS1.3** Not applicable — *Say why*
→ **rewritten**. No written case definition applied alike to all of these cases, so the
frequencies across them are not on one footing. Methods carries the reason given.

**CS1.4** Unclear / not sure / not stated — *As No*
→ **rewritten**. Whether a written case definition was applied alike to all is unclear, which is
read here as no: the frequencies may reflect how cases were picked.
*(Another back-reference, "As No", to a sibling option.)*

## CS2 [case-series] Were cases consecutive and complete across dated limits?

**CS2.1** Yes — *Proportions apply to that site and period*
→ **rewritten**. Cases were consecutive and complete across the dated limits, so the proportions
apply to that site and that period and not beyond them.

**CS2.2** No — *Selected cases; no pooled proportion*
→ **rewritten**. Cases were not consecutive or complete, so these are selected cases and no
proportion may be pooled from them.

**CS2.3** Not applicable — *Say why*
→ **rewritten**. Cases were not ascertained consecutively and completely across dated limits,
so what is counted here is not every case that arose. Methods carries the reason given.

**CS2.4** Unclear / not sure / not stated — *Treated as selected*
→ **rewritten**. Whether cases were consecutive and complete is unclear, so they are treated as
selected.

## CS3 [case-series] Is there a denominator or comparator?

**CS3.1** Internal — *The study is comparative, so reconsider the design*
→ **rewritten**. There is an internal denominator or comparator, which makes this study
comparative; a case series is not then the design it is.
*(Flag: the caveat instructs the answerer to go back and change the declaration. Whether a
report should be produced at all from this answer is worth deciding.)*

**CS3.2** External or historical — *Informal comparison; confounding*
→ **rewritten**. The comparator is external or historical, so any comparison made with it is
informal and open to confounding.

**CS3.3** None — *No relative wording, no "increased risk"*
→ **rewritten**. There is no denominator or comparator, so nothing here is stated in relative
terms and no increased risk is claimed.

**CS3.4** Not sure / not stated — *No rate*
→ **rewritten**. Whether there is a denominator is not stated, so no rate is given.

## CS4 [case-series] What claim is made?

**CS4.1** A signal or hypothesis — *Legitimate use: Herrick, AIDS, thalidomide* → **nothing**.
**CS4.2** Descriptive — *None beyond CS2* → **nothing**. A back-reference to a clearance.

**CS4.3** An effect — *Requires Murad's causal items; expect very low certainty*
→ **rewritten**. The claim made is an effect, which requires the causal items set out in Murad et al. 2018; certainty
from a case series is expected to be very low.

**CS4.4** Not sure / not stated — *Descriptive assumed*
→ **rewritten**. What claim is made is not stated, so this series is read as descriptive.

## S1 [surveillance] Did the case definition, test, reporter set or reporting system change in the period?

**S1.1** No — (no caveat) → **nothing** (already).

**S1.2** Yes, dated and quantified — *Split or adjust*
→ **rewritten**. The case definition, test, reporter set or reporting system changed within the
period, and the change is dated and quantified, so the series is split at it or adjusted for it.

**S1.3** Yes, not quantified — *Segments; no pooled trend*
→ **rewritten**. One of these changed within the period and the change was not quantified, so
the series is read in segments and no trend is pooled across the change.

**S1.4** Not sure / not stated — *Counts "as reported"*
→ **rewritten**. Whether the case definition, test, reporter set or reporting system changed in
the period is not stated, so these counts are read as reported.

## S2 [surveillance] Is completeness known?

**S2.1** Estimated externally, for this disease and place — *Show raw and adjusted. Capture-recapture does not address cases never ascertained*
→ **rewritten**. Completeness was estimated externally for this disease and place, and raw and
adjusted figures are both shown. Capture-recapture does not address cases that were never
ascertained by any source.

**S2.2** Borrowed from another disease or country — *Advised against (Gibbons); illustrative only*
→ **rewritten**. The completeness estimate was borrowed from another disease or country, which
is advised against (Gibbons 2014), so any adjusted figure here is illustrative only.

**S2.3** Blanks only — *Internal measure only*
→ **rewritten**. Completeness rests on blanks in the returns, which measures the system's own
records and says nothing about cases it never saw.

**S2.4** Not sure / not stated — *Minimum count, no incidence claim*
→ **rewritten**. Completeness is not known, so these are minimum counts and no incidence is
claimed from them.

## S3 [surveillance] Is a comparable denominator available?

**S3.1** Comparable with the counts across strata and period — *Rate. The source may be a separate system (German, D.2.g)*
→ **split**. The denominator may come from a system separate from the one that counted the
cases (German et al. 2001).

**S3.2** Comparable only in part, or its source changed in the period — *Approximate; no comparison across the affected strata and no trend across the change*
→ **rewritten**. The denominator is comparable only in part, or its source changed within the
period, so these rates are approximate: no comparison is made across the affected strata, and no
trend across the change.

**S3.3** None — *Counts only*
→ **rewritten**. No comparable denominator is available, so these are counts and not rates.

**S3.4** Not sure / not stated — *Counts only*
→ **rewritten**. Whether a comparable denominator is available is not stated, so these are
counts and not rates.

## S4 [surveillance] Is the latest period complete, given reporting delay?

**S4.1** Complete — (no caveat) → **nothing** (already).

**S4.2** Incomplete, delay known — *Nowcast with uncertainty, or censor bins*
→ **rewritten**. The latest period is incomplete and the reporting delay is known, so it is
either nowcast with its uncertainty shown or censored out of the series.

**S4.3** Not sure / not stated — *No "decline" claim*
→ **rewritten**. Whether the latest period is complete is not stated, so no decline is claimed
at the end of the series.

## S5 [surveillance] Has a signal been checked against data and process?

**S5.1** Checked, none found — *"Unexplained increase", still not "outbreak"*
→ **rewritten**. The signal was checked against the data and the process and nothing was found,
so it is reported as an unexplained increase and not as an outbreak.

**S5.2** Artefact found — *Report the artefact: publicity, batch reporting, duplicates, misdiagnosis, laboratory error, population change or another named cause*
→ **rewritten**. An artefact was found behind the signal and is named with it: publicity, batch
reporting, duplicates, misdiagnosis, laboratory error, population change or another cause.

**S5.3** Response begun, checks pending — *Acting as if real is not asserting a real rise (CDC, L5 §5)*
→ **rewritten**. A response has begun while the checks are still pending. Acting as if the rise
is real is not an assertion that it is (CDC, Principles of Epidemiology in Public Health Practice, Lesson 5).

**S5.4** No cases reported — *Absence is more likely real if testing went on, though how much testing is enough stays open*
→ **rewritten**. No cases were reported. An absence is more likely to be real if testing went on
through the period, though how much testing is enough remains open (Groseclose and Buckeridge
2017, Table 2, rubella).

**S5.5** No signal claimed — *Not applicable* → **nothing**.

**S5.6** Not sure / not stated — *No claim*
→ **rewritten**. Whether a signal was checked against the data and the process is not stated, so
no claim is made about one.

## S6 [surveillance] What date orders the curve?

**S6.1** Onset, interval justified — *Shape is suggestive only. For an epidemic curve, half an incubation or latency period or less (Manual ch. 6)*
→ **rewritten**. The curve is ordered by date of onset, with the interval justified. Its shape is
suggestive only; for an epidemic curve the interval should be half an incubation or latency
period or less (CDC Field Epidemiology Manual, ch. 6).

**S6.2** Report date — *Shows reporting*
→ **rewritten**. The curve is ordered by report date, so it shows the pattern of reporting and
not the pattern of occurrence.

**S6.3** Mixed — *Separate curves*
→ **rewritten**. The curve mixes kinds of date, so its shape cannot be read until the dates are
drawn as separate curves.

**S6.4** Not sure / not stated — *Date kind unknown*
→ **rewritten**. Which date orders the curve is not stated.

## S7 [surveillance] What was the period compared against?

**S7.1** Same season in past years — *For seasonal diseases (L5 §5); the same period a year earlier (Manual ch. 3)* → **nothing**. A justification for the choice.
**S7.2** Earlier weeks, months or years — *For diseases without a seasonal pattern (L5 §5); the period just before (Manual ch. 3)* → **nothing**. Likewise.

**S7.3** A neighbouring area — *Area recording may differ*
→ **rewritten**. The comparison is with a neighbouring area, where recording may differ from
this one.

**S7.4** None — *No rise can be stated*
→ **rewritten**. No period was compared against, so no rise can be stated.

**S7.5** Not sure / not stated — *No rise or fall stated*
→ **rewritten**. What period was compared against is not stated, so no rise or fall is stated.

## S8 [surveillance] What is this system for?

**S8.1** Immediate action on cases — *Timeliness matters most; complete data may not*
→ **rewritten**. The system exists for immediate action on cases, where timeliness matters most
and the data may be incomplete by design.

**S8.2** Measuring burden and trends — *Stable sensitivity matters most*
→ **rewritten**. The system exists to measure burden and trends, where stable sensitivity
matters most: a change in sensitivity would appear here as a change in burden.

**S8.3** Early detection of outbreaks — *Timeliness and sensitivity; expect false alerts*
→ **rewritten**. The system exists for early detection of outbreaks, which favours timeliness
and sensitivity, so false alerts are expected.

**S8.4** Evaluating a programme or policy — *Needs a comparison (T1)*
→ **rewritten**. The system exists to evaluate a programme or policy, which needs a comparison;
how time is structured here is stated above.

**S8.5** A basis for research — *Records were kept for another purpose (D1)*
→ **rewritten**. The system is used here as a basis for research, so the records were kept for
another purpose than this question.

**S8.6** Not sure / not stated — *Fitness for this use not claimed*
→ **rewritten**. What the system is for is not stated, so its fitness for this use is not
claimed.

## S9 [surveillance] Does the system represent the population under surveillance?

**S9.1** Known, by place, person and clinical form — *State coverage*
→ **nothing**. A clearance. Methods already prints `Coverage was ‹coverage›`.

**S9.2** Known gaps — *Groups can be undercounted through misclassification: American Indian race was underreported in linked studies (same source, p. 72)*
→ **rewritten**. There are known gaps in what the system represents. Groups can also be
undercounted through misclassification: American Indian race was underreported in linked studies
(‹source›, p. 72).
*(Flag: "same source" needs the citation spelled out. I have not resolved which source S9.2 and
S10.2 both point back to — they need checking against the question's own reference before this
sentence can be printed.)*

**S9.3** Not sure / not stated — *No claim about groups or places missing*
→ **rewritten**. Whether the system represents the population under surveillance is not stated,
so no claim is made about which groups or places are missing.

## S10 [surveillance] Are locations accurate enough for this map?

**S10.1** Checked, with error rate — *State it*
→ **nothing**. A clearance. Methods already prints the error rate.

**S10.2** Not checked — *In Montreal 10% of addresses had errors and 5% were missing, and correction moved cases a median 1.1 km (same source, p. 72)*
→ **rewritten**. Location accuracy was not checked. In Montreal 10% of addresses held errors and
5% were missing, and correcting them moved cases a median of 1.1 km (‹source›, p. 72).
*(Same citation flag as S9.2.)*

**S10.3** Not sure / not stated — *No claim at fine scale*
→ **rewritten**. Whether locations are accurate enough for this map is not stated, so nothing is
claimed at fine scale.

## S11 [surveillance] How did cases reach the system?

**S11.1** Passive: providers report routinely — *Easy, cheap and sustainable, but cases are missed (MOPECE 4, 3rd ed., PDF p. 22)*
→ **split**. Cases reach the system passively, as providers report routinely, so cases are
missed (PAHO, MOPECE Module 4, 3rd ed., p. 22).

**S11.2** Active: staff searched the sources — *A fuller count, best where every case matters* → **nothing**. A clearance.

**S11.3** Sentinel: selected reporting units — *Shows trends in a chosen sample, not totals*
→ **rewritten**. Cases reach the system through selected sentinel reporting units, which show
trends in a chosen sample and not totals.

**S11.4** Syndromic: pre-diagnostic data — *Fast alerting; not confirmed cases*
→ **rewritten**. The system is syndromic, built on pre-diagnostic data, so it alerts quickly and
its cases are not confirmed.

**S11.5** Not sure / not stated — *Completeness not claimed*
→ **rewritten**. How cases reached the system is not stated, so completeness is not claimed.

## DA1 [diagnostic-accuracy] How did people come into the study?

**DA1.1** As they came: consecutively, or at random — *The table's prevalence is that of the people tested, so the predictive values are reported*
→ **rewritten**. People came into the study as they came, consecutively or at random, so the
prevalence in the table is that of the people tested and the predictive values apply to them and
to settings with the same prevalence.

**DA1.2** Chosen by their reference result — *The prevalence is the study's choice: sensitivity and specificity stand, the predictive values are not estimable*
→ **rewritten**. People were chosen by their reference result, so the prevalence in the table is
the study's own choice: sensitivity and specificity stand, and the predictive values are not
estimable from it.

**DA1.3** Not sure or not stated — (no caveat)
→ **nothing** (already), **but flagged**. Every other "not sure / not stated" option in the 53
questions carries a caveat — 52 of them. This one looks like an omission rather than a decision.
If you agree, it should get: *How people came into the study is not stated, so whether the
predictive values are estimable cannot be said.*

## G1 [any] Can the outcome spread from person to person, or cluster within groups?

**G1.1** No — (no caveat) → **nothing** (already).

**G1.2** Yes — *An individual measure may change with prevalence, so it may not carry to another setting or time*
→ **rewritten**. The outcome can spread from person to person, so an individual measure of it
may change with prevalence and may not carry to another setting or time.

**G1.3** Yes, but the exposure studied is a common source — *Secondary spread can still add cases*
→ **rewritten**. The outcome can spread, though the exposure studied is a common source;
secondary spread can still add cases beyond those the exposure explains.

**G1.4** No spread, but outcomes cluster within ‹group› — *Intervals assuming independence are too narrow*
→ **rewritten**. Outcomes cluster within the group named above, so intervals that assume
independence are too narrow.

**G1.5** Not sure / not stated — *No claim of independence*
→ **rewritten**. Whether the outcome can spread or cluster is not stated, so no claim of
independence is made.

## BIB1 [bibliometric] Which indexes were searched, and when?

**BIB1.1** OpenAlex — *Coverage is uneven by language, discipline and region, and it changes between snapshots*
→ **rewritten**. OpenAlex was searched. Its coverage is uneven by language, discipline and
region, and it changes between snapshots.

**BIB1.2** PubMed or Europe PMC — *Biomedical coverage, so research outside that scope is missing by construction*
→ **rewritten**. PubMed or Europe PMC was searched. Those indexes are biomedical, so work
outside that scope is missing unless another index searched here covers it.

**BIB1.3** Crossref — *A registration agency, so what is here is what a member deposited*
→ **rewritten**. Crossref was searched. It is a registration agency, so what is in it is what a
member deposited.

**BIB1.4** A list assembled by hand — *Say how it was assembled: it cannot be reproduced from a query*
→ **rewritten**. Part of the corpus is a list assembled by hand. How it was assembled is stated
above; it cannot be reproduced from a query.

**BIB1.5** Limited by language or document type — *A language limit is a coverage decision and is reported as one*
→ **rewritten**. The search was limited by language or document type. A language limit is a
coverage decision, and it is reported here as one.

**BIB1.6** Not sure / not stated — *No claim about what the corpus covers*
→ **rewritten**. Which indexes were searched is not stated, so no claim is made about what this
corpus covers.

## BIB2 [bibliometric] How is a work credited to an author or a country?

**BIB2.1** Full counting — *Entity totals add to more than the number of works, and large consortia dominate*
→ **rewritten**. Works are credited by full counting, each entity getting a whole work, so the
entity totals add to more than the number of works and large consortia dominate them.

**BIB2.2** Fractional counting — *Shares are decimals and add back to the corpus size, which reads as an error unless it is said*
→ **rewritten**. Works are credited fractionally, a work shared 1/k. The shares are decimals and
add back to the size of the corpus, which reads as an error unless it is said.

**BIB2.3** Both, reported side by side — *Say which one each figure uses*
→ **nothing**. A clearance. Methods already prints both counts side by side.

**BIB2.4** Not sure / not stated — *A total cannot be read as a count of works*
→ **rewritten**. How a work is credited is not stated, so no total here can be read as a count
of works.

## BIB3 [bibliometric] What is counted as impact?

**BIB3.1** Publication counts only, no citations — *The cleanest answer, and it says nothing about uptake*
→ **split**. Only publication counts are reported, with no citations, so nothing here speaks to
uptake.

**BIB3.2** Citations from one source, in a fixed window — *Recent years are right-censored: a work has had less time to be cited*
→ **rewritten**. Citations come from one source within a fixed window, so the recent years are
right-censored: a work published late in the window has had less time to be cited.

**BIB3.3** Citations from one source, age-normalised — *Normalising needs the reference set named*
→ **rewritten**. Citations come from one source and are age-normalised, which holds only against
the reference set named with them.

**BIB3.4** Cumulative raw citations — *Older works are advantaged by their age alone*
→ **rewritten**. Cumulative raw citations are counted across every year together, so older works
are advantaged by their age alone.

**BIB3.5** Not sure / not stated — *No claim about uptake*
→ **rewritten**. What is counted as impact is not stated, so no claim is made about uptake.

## BIB4 [bibliometric] How were records and entities resolved?

**BIB4.1** Persistent identifiers: DOI, ORCID, ROR — *The strongest, and works without one are left out of the matched set*
→ **split**. Records and entities were resolved on persistent identifiers, so works without one
are left out of the matched set.

**BIB4.2** DOI plus the index's own identifiers — *An index identifier is not stable across snapshots*
→ **rewritten**. Records were resolved on DOIs together with the index's own identifiers. An
index identifier is not stable across snapshots.

**BIB4.3** Names, where no identifier was available — *Name matching merges different people and splits one person*
→ **rewritten**. Records were resolved on names where no identifier was available. Name matching
merges different people into one and splits one person across rows.

**BIB4.4** Not sure / not stated — *No claim that two rows are the same work or person*
→ **rewritten**. How records and entities were resolved is not stated, so no claim is made that
two rows are the same work or the same person.

## BIB5 [bibliometric] What does a country mean in this study?

**BIB5.1** Where the authors are affiliated — *An affiliation is not where the research was done*
→ **rewritten**. A country here means where the authors are affiliated, which is not where the
research was done.

**BIB5.2** Where the research was done — *Say how the setting was determined: it is rarely in the record*
→ **rewritten**. A country here means where the research was done. How the setting was
determined is stated above: it is rarely in the record itself.

**BIB5.3** Both, kept apart — *The two side by side are what an equity reading needs* → **nothing**. A clearance.

**BIB5.4** Not sure / not stated — *A country map carries no claim about where the research was done*
→ **rewritten**. What a country means in this study is not stated, so a country map here carries
no claim about where the research was done.

## BIB6 [bibliometric] Were retractions and preprints checked?

**BIB6.1** Checked, and retracted works excluded — *Say the date: a work can be retracted after the search*
→ **rewritten**. Retractions were checked and retracted works excluded, as of the date given
with the search: a work can be retracted after it.

**BIB6.2** Checked, and kept with a flag — *A retracted work keeps its DOI and keeps being cited*
→ **rewritten**. Retracted works were checked and kept with a flag. A retracted work keeps its
DOI and keeps being cited.

**BIB6.3** Not checked — *Retracted work may be counted as current evidence*
→ **rewritten**. Retractions and preprints were not checked, so retracted work or an
unrefereed preprint may be counted here alongside peer-reviewed evidence.

**BIB6.4** Not sure / not stated — *No claim that the corpus is current evidence*
→ **rewritten**. Whether retractions and preprints were checked is not stated, so no claim is
made that this corpus is current evidence.

---

## Tally

235 options. **37 print nothing** (14 of which already carry no caveat), **7 are split**, **191 are rewritten**, **0 unchanged**.

## What this exercise found

1. **No caveat survives the move unchanged.** I expected a large "unchanged" group and found
   none. Every caveat is written to someone who has just read the question and clicked the
   option, so it omits the subject: "Recall bias", "Left truncation", "As above", "State it".
   A report's reader has neither the question nor the option in front of them. So the code
   change is not a handful of exceptions — it is a `limitation` for most of the 221.

2. **The "emits nothing" group is larger than the five we saw in the cohort case.** By this
   pass, **23 of the 221** should print nothing: clearances (A1.7, A1.8, C1.1, C2.1, C3.1,
   C4.1, CC5.1, CC6.1, X1.1, X1.2, X4.1, X5.3, E5.1, CS4.1, CS4.2, S5.5, S11.2, BIB5.3),
   dialog navigation (SRC.1, SRC.2), a statement about the report's own wording (A3.4), and
   justifications for a choice rather than limits on it (S7.1, S7.2). Add the 14 options that
   already carry no caveat and **37 of 235 answers print nothing**, leaving 198 that print
   something.

3. **Seven caveats mix a clearance with a limitation** and need splitting, not deleting:
   C1.4, X6.1, E1.2, S3.1, S11.1, BIB3.1, BIB4.1. In four of them the clearance is a whole
   sentence ("A time-dependent ratio is reportable", "The cleanest answer", "The strongest",
   "Easy, cheap and sustainable"); in the rest it is a phrase. A pattern match over the strings
   would get these wrong in both directions, which is why this was read rather than scripted.

4. **Three caveats instruct the answerer to go back and change the declaration** — A1.1, A1.2
   and CS3.1. A report produced from those answers is reporting a design the answers
   contradict. Worth deciding whether the declaration should be refused instead of annotated.

5. **Two caveats cite "same source"** — S9.2 and S10.2 — and one cites "As above" (X5.2,
   E2.4). The back-references work in the dialog and not in a report. S9.2 and S10.2 need their
   citation resolved before the sentence can be printed; I have marked both `‹source›` rather
   than guess.

6. **DA1.3 has no caveat where the other 52 "not sure" options do.** This reads as an
   omission, not a decision. A proposed sentence is in its entry above.

7. **Two caveats print a prevalence figure from the literature** (CC1.3: 13 of 150; CC2.3: 2 of
   102; CC3.5: 32 of 102). Those are about how often other studies leave this unclear, which
   is interesting to the answerer and odd in a report about this study. I have kept them, as a
   second sentence, because they support the point rather than replace it — but they are a
   reasonable thing to cut.
