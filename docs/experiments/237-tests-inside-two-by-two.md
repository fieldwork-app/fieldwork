# 237 · Tests inside Two-by-two

_Created 2026-12-01 · Updated 2026-12-01_

**Status:** tried. Steps 1 to 3 built in 0.211.0 (Two-by-two 0.9.0); all three compared in the Validation Lab (checks 55
and 58).

## The question

Can Two-by-two say how far its contrast could be chance, by the tests a field epidemiologist is taught to read beside
the table, without becoming a second widget?

Two-by-two has computed the risk ratio, the odds ratio and the risk difference, each with a named interval, since
experiment 161. Its manual page says *"It will not test a hypothesis. Chi-square, Mantel-Haenszel, Yates, Fisher exact
and mid-P are not built. They are a larger piece and were not started to meet a date."* The audit of planned
epidemiology enhancements (2026-12-01) found the arithmetic for all of them, for stratified tables and for matched pairs
in the kernel, with no caller. The practitioner, 2026-12-01, planning 0.211: the tests sit within Two-by-two, as in the
analysis package FETP trainees are taught on, not in a widget of their own. Recorded as said.

## What is settled

- **Inside Two-by-two.** No new widget; the widget count is not argued from.
- **The kernel's arithmetic, not new arithmetic.** The tests, the conditional odds ratio, the stratified Mantel-Haenszel
  estimates and the matched-pairs estimates are already in `kernel/src/lib.rs`, synthesized from the original package's
  public code (TODO, "Which source is authoritative for what", 2026-10-26). Checked here by hand on one table: for
  [[3,1],[1,3]] Pearson's chi-square is 2 (p 0.157), Fisher's two-tailed p 0.4857, the conditional odds ratio 6.408.
- **Each figure names its method,** as the estimates do, and its conventional label is said to be read from a results
  panel, never verified against the original program.
- **A lab check before a claim** (TODO, 2026-10-26: *"each with a lab check against an independent implementation
  before it is claimed"*): scipy and statsmodels in the Validation Lab.

## The steps

1. **One table's tests.** Pearson's chi-square (uncorrected), the Mantel-Haenszel chi-square and Yates' corrected
   chi-square, each with its p value; Fisher's exact test, one- and two-tailed; the mid-P exact test, one-tailed; the
   conditional maximum-likelihood odds ratio with its Fisher and mid-P exact intervals; the expected count of each cell,
   with a warning where one is under 5 that the chi-square approximations are doing most of the work. Counts only: the
   rate layout has none of these.
2. **Strata.** A stratum column, declared, gives one table per value: Mantel-Haenszel odds and risk ratios with their
   intervals, the Mantel-Haenszel chi-square, and Breslow-Day for whether the strata agree. Snow's sub-districts
   supplied by both companies are the worked case.
3. **Matched pairs.** A column naming each matched set, one case and one control: the discordant pairs, the matched odds
   ratio with its exact interval, McNemar's test, uncorrected and corrected, and the exact and mid-P p values. Sets that
   are not one case and one control are counted and left out, by reason.

## Validation, 2026-12-01

| What | Against | Result |
| --- | --- | --- |
| Step 1: three chi-squares, mid-P, Fisher; conditional MLE with Fisher and mid-P intervals, on Snow's people and eight small tables | scipy 1.18.1, statsmodels 0.15.0, a mid-P interval solved in the check | Lab check 55: agrees. The first run diverged on a zero in b, the infinite MLE's lower bound given only in words; now carried as a number |
| Step 2: Mantel-Haenszel odds and risk ratios and their intervals, the Mantel-Haenszel chi-squares, Breslow-Day and Tarone, on Oswego within sex, MERS within age class, Salmonella within sex and three written strata | statsmodels' `StratifiedTable`; Greenland and Robins' formula written in the check; epiR 2.0.91 | Lab check 58: agrees. The risk ratio's interval agrees three ways. The first run found Breslow-Day with no value over MERS's age classes, three of eight holding no comparison; those strata are now set aside for Breslow-Day. Copilot's review of PR #16 then found a stratum where everyone is a case set aside from the risk ratio too (2 for 62/51), which the check had also missed; both corrected, the case in the fixture |
| Step 3: matched odds ratio and its exact interval, McNemar uncorrected and corrected, exact and mid-P p values, on 15 and 5 discordant pairs | statsmodels' `mcnemar`, scipy's `beta` and `binom` | Lab check 58: agrees |

All on Chromium and WebKit in their browser tests (`tests/two-by-two-strata.browser.mjs`, `tests/study-design-dialog.browser.mjs`).

## What it is not

- **Not a verdict.** A p value is reported beside the estimate, never in place of it, and no surface says
  "significant".
- **Not adjustment by default.** A stratified result is offered only where a stratum column is named.
- **Not a parity claim.** Agreement with another program is claimed only for figures a lab check has compared.

## What this does not establish

- Which tests a reader expects on screen first, and in what order; the order here is the results panel's.
- Whether the one-tailed p values invite more misreading than they serve.
- Matched pairs on a worked example's own data: none has one case matched to one control (Los Angeles endometrial
  cancer, queued for 0.212, would).
- Strata in a worked example's own workflow: Oswego, MERS and Salmonella are checked in the lab, not yet as workflows.
