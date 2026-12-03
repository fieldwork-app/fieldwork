# 239 · A matched cancer example: endometrial cancer in Los Angeles

_Created 2026-12-02 · Updated 2026-12-02_

**Status:** tried. The three columns the package leaves undescribed are settled from Breslow and Day (2026-12-02):
Appendix III and Chapter 5's table of risk factors.

## The question

Can a worked example of a cancer show Two-by-two's matched pairs on a published case-control study, so that a trainee
reads the discordant pairs, the matched odds ratio and McNemar's test where the matching is real rather than written?

The practitioner, 2026-12-01: *"We do not have a cancer worked example yet"*, then *"0.212"*. Two-by-two gained matched
pairs in 0.9.0 (experiment 237, step 3) and no example uses them.

## The data

Breslow and Day's Los Angeles endometrial cancer study, as the R package `Epi` carries it (version 2.63, GPL-2,
installed from CRAN on 2026-12-02 with the practitioner agreeing to downloads from CRAN). `bdendo11` is the 1:1 matched
subset: 126 rows, 63 sets of one case and one control, matched by date of birth within a year, marital status and
residence (the package's own description). `bdendo`, 315 rows, is the 1:4 design and waits for conditional logistic
regression, which Fieldwork does not have.

Columns, as the package spells and describes them:

| Column | The package says | Settled? |
| --- | --- | --- |
| `set` | case-control set | yes |
| `d` | 1 case, 0 control | yes |
| `gall`, `hyp`, `ob` | gall bladder disease, hypertension, obesity: No, Yes | yes; `ob` is empty in 19 rows |
| `est` | No, Yes, with no description | **yes**: Appendix III heads it *ESTROGEN (ANY) USE* |
| `dur` | duration of conjugated oestrogen therapy, levels 0 to 4 | **yes**: Chapter 5's table gives the months as none, 1-11, 12-47, 48-95 and 96+; in `bdendo` the months fall inside them (0; 1 to 11; 12 to 46; 48 to 92; 96) |
| `non` | use of non-oestrogen drugs | yes |
| `duration` | months of oestrogen therapy | **yes**: Appendix III prints *96+*, so 96 means 96 months or more |
| `age`, `agegrp`, `age3` | age, in years and in two groupings | yes |
| `cest` | conjugated oestrogen dose, levels 0 to 3 | **yes**: Chapter 5 gives the amount in mg a day as none, 0.1-0.299, 0.3-0.625 and 0.626+. In `bdendo` 23 users of any oestrogen have 0, users of another kind. Empty in 4 rows of `bdendo11` |

Undescribed columns are a finding, not a gap to fill by guessing: the example's data dictionary carries the package's
words, and the monograph's where it settles a column, each with its source.

## What it shows, computed here once (2026-12-02, R 4, `Epi` 2.63, `survival`)

Of the 63 pairs, 27 both used oestrogen (`est` Yes), 4 neither, 29 only the case and 3 only the control. The matched
odds ratio is 29/3 = 9.67; R's conditional logistic regression gives 9.67 (2.94 to 31.73). Fieldwork's own figures,
with its exact interval and McNemar's test, are what the example will compute and the lab check 58 pattern compares.

## The steps

1. **Settle the three columns** from Breslow and Day, IARC Scientific Publications No. 32 (1980), which IARC offers
   free at publications.iarc.who.int. Two chapters were downloaded on 2026-12-02 with the practitioner's agreement and
   read: the appendices (`SP32_vol1-8.pdf`, 1.6 MB) and Chapter 5 (`SP32_vol1-5.pdf`, 0.9 MB). Done. The book's terms of
   reuse were not read, so no page of it goes into a repository; the data dictionary cites it.
2. **An example repository**, `example-1976-los-angeles-endometrial`, holding `bdendo11` as the package gives it, its
   licence (GPL-2, share-alike, kept apart from other licences) and a data dictionary. Done 2026-12-02, created on the
   practitioner's *"Yes to repo"*:
   [digital-twin-ph/example-1976-los-angeles-endometrial](https://github.com/digital-twin-ph/example-1976-los-angeles-endometrial),
   from `Epi` 2.66's source (identical to 2.63's data), with each column's source in the dictionary. Empty cells: `ob`
   19, `dur` 7, `duration` 7, `cest` 4.
3. **The workflow:** Table input, Two-by-two with `est` as exposure and `set` as the matched-set column, a study design
   of matched case-control; strata by `age3` as a second table. Done 2026-12-02, built in Fieldwork 0.212.0 in
   development, the table imported through Table input with its data dictionary (the dictionary's descriptions carried
   unconfirmed, for a person to confirm), its provenance declared, and pinned in `widgets/examples.json`. Two-by-two
   gives 27, 29, 3 and 4 pairs; the matched odds ratio 9.67, exact interval 3.00 to 49.59, which R's `binom.test` on 29
   of 32 gives too; McNemar's p 9.9e-6 corrected and 4.3e-6 uncorrected in R. Strata by `age3` are not drawn: a matched
   table takes no stratum column, and a crude table stratified by age is a separate question left for later.
4. **A lab check**, before the example claims its figures: the matched odds ratio and McNemar against R's `clogit` and
   `mcnemar.test`, with the discordant pairs counted from the rows. Written 2026-12-02 as lab check 59, against scipy
   and statsmodels rather than R, with the pairs counted from the rows, and with **Breslow and Day's own worked answer
   for these 63 pairs** (pages 167-168) as a third reading: 29/3 = 9.67, exact limits 3.0 and 49.6, p = 0.000005, the
   last being the continuity-corrected statistic's one-tailed p, half of Fieldwork's two-tailed 9.9e-6. It carries
   two deliberate breaks, each rejected, and a third after Copilot's review (an exact test exported with a statistic).
   Agrees. Merged by the practitioner as the lab's
   [pull request #2](https://github.com/digital-twin-ph/validation-lab/pull/2) and pinned in `widgets/parity.json`
   at the lab's 746f39e, 2026-12-02. Fixture: `two-by-two-endometrial-001`, from `scripts/export-validation-fixture.mjs`.

## What it is not

- **Not the original study.** Mack TM and others, *Estrogens and endometrial cancer in a retirement community*, New
  England Journal of Medicine 1976;294:1262-1267, is cited as closed; the example rests on Breslow and Day's
  published data, not on the paper.
- **Not the 1:4 design.** Conditional logistic regression is a separate piece.
