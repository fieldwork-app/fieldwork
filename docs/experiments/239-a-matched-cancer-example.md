# 239 · A matched cancer example: endometrial cancer in Los Angeles

_Created 2026-12-02 · Updated 2026-12-02_

**Status:** asked. Two of the three undescribed columns settled from Breslow and Day's Appendix III (2026-12-02); the
conjugated oestrogen dose's codes wait on the monograph's page I.178, in a chapter not yet read.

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
| `dur` | duration of conjugated oestrogen therapy, levels 0 to 4 | **from the data, not the book**: in `bdendo`, level 0 is 0 months, 1 is 1 to 11, 2 is 12 to 46, 3 is 48 to 92, 4 is 96 |
| `non` | use of non-oestrogen drugs | yes |
| `duration` | months of oestrogen therapy | **yes**: Appendix III prints *96+*, so 96 means 96 months or more |
| `age`, `agegrp`, `age3` | age, in years and in two groupings | yes |
| `cest` | conjugated oestrogen dose, levels 0 to 3 | **no**: Appendix III heads it *DOSE (SEE CODE)*; the code is on page I.178 (the book's index), not in the appendices. In `bdendo`, every non-user is 0, and 23 users are 0 too, which reads as users of another oestrogen. Empty in 4 rows of `bdendo11` |

Undescribed columns are a finding, not a gap to fill by guessing: the example's data dictionary carries the package's
words, and the monograph's where it settles a column, each with its source.

## What it shows, computed here once (2026-12-02, R 4, `Epi` 2.63, `survival`)

Of the 63 pairs, 27 both used oestrogen (`est` Yes), 4 neither, 29 only the case and 3 only the control. The matched
odds ratio is 29/3 = 9.67; R's conditional logistic regression gives 9.67 (2.94 to 31.73). Fieldwork's own figures,
with its exact interval and McNemar's test, are what the example will compute and the lab check 58 pattern compares.

## The steps

1. **Settle the three columns** from Breslow and Day, IARC Scientific Publications No. 32 (1980), which IARC offers
   free at publications.iarc.who.int. The appendices chapter (`SP32_vol1-8.pdf`, 1.6 MB) was downloaded on 2026-12-02
   with the practitioner's agreement and read: `est` and `duration` settled. `cest`'s code is on page I.178, in another
   chapter: a second download, asked first. The book's terms of reuse were not read, so no page of it goes into a
   repository.
2. **An example repository**, `example-1976-los-angeles-endometrial`, holding `bdendo11` as the package gives it, its
   licence (GPL-2, share-alike, kept apart from other licences) and a data dictionary.
3. **The workflow:** Table input, Two-by-two with `est` as exposure and `set` as the matched-set column, a study design
   of matched case-control; strata by `age3` as a second table.
4. **A lab check**, before the example claims its figures: the matched odds ratio and McNemar against R's `clogit` and
   `mcnemar.test`, with the discordant pairs counted from the rows.

## What it is not

- **Not the original study.** Mack TM and others, *Estrogens and endometrial cancer in a retirement community*, New
  England Journal of Medicine 1976;294:1262-1267, is cited as closed; the example rests on Breslow and Day's
  published data, not on the paper.
- **Not the 1:4 design.** Conditional logistic regression is a separate piece.
