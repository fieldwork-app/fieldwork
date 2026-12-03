# Audit — how the lab's checks are hardened

_Created 2026-12-02 · Updated 2026-12-02_

Lab check 58 agreed with a wrong Mantel-Haenszel risk ratio. It set aside the strata Fieldwork set aside, and gave
those same strata to its third opinion, epiR, so all three agreed. Copilot found the error reading Fieldwork's code
(PR #16), not the check. TODO 0.212 item 0 asks how every check stands on six questions:

1. **Exclusions:** whatever a check sets aside, is it the reference method's own rule, or Fieldwork's?
2. **Able to fail:** has the check ever been seen to fail, by a deliberate break or a real defect?
3. **Small inputs swept:** are small inputs enumerated, or only a few chosen?
4. **A third anchor:** a published worked answer, or a second independent implementation, beside the reference?
5. **Shared with Fieldwork:** what the check takes from Fieldwork beyond declared parameters and input, and is it said?
6. **Lab changes through pull requests.**

Read at the lab's commit 2ebc715 and Fieldwork 0.212.0 in development (commit f359d332). The 55 Python
checks, 01 to 58 (there is no Python 03, 04 or 09), and the Node checks 03 and 04. Three read-only readers each took a
range; their claims named a file and line. The author of this audit then read the most serious ones in the code.

**How each finding stands:**

- **Confirmed:** read in the code, fixture or result by the author of this audit.
- **Read:** the reader read it in the code; not re-read here.
- **Inferred:** reasoned, not read or run.

No check was run for this audit. Run once each: epiR on check 58's case of a stratum where everyone is a case, and
R's `gnm` on check 37's first case.

## The answer in short

- **Exclusions.** Most checks that set something aside do it by Fieldwork's declared rule, and most say so. That is
  sound only where the rule is also the reference's; where it is a choice (which strata count, which rows are
  dropped), agreement shows Fieldwork follows its own rule, not that the rule is right. Check 58 still applies its own
  stratum rules before calling statsmodels and epiR, with no reference cited for either rule.
- **Able to fail.** No check has a deliberate break kept in the repository. Checks 51 and 54 describe mutation runs
  in their notebooks and commits; the code for them is not kept. Real Fieldwork defects caught: 27 (a fixed z), 35
  (a chunk edge), 46 (circles counted twice over rounded places), 49 (two Relate defects). Checks 02 and 26 record
  standing disagreements. For most checks there is no evidence they can fail.
- **Small inputs swept.** None. Fixtures hold 1 to 14 chosen cases or one real dataset. Check 23 calls itself
  exhaustive; its cells are the ones Fieldwork's fixture lists, and the label is prose, not computed.
- **A third anchor.** Few. Asserted: check 33 (the authors' archived R coefficient for London ozone), check 17 (a
  closed form), check 26 (jellyfish), check 47 (segno), check 58 (epiR, where it runs). Many others report a second
  figure without judging it; published answers sit unasserted in fixture notes (check 33's Salmonella and NYC
  estimates, check 22's 616 deaths).
- **Shared with Fieldwork.** Usually said. Not said where it matters most: check 05's reference formula is Fieldwork's
  library's formula rearranged; check 27 takes its counts from Fieldwork's output.
- **Pull requests.** Required from 2026-12-02 (below). The four commits before the review rule, checks 55 to 58 on
  the evening of 2026-12-01, were never read by anyone else.

## Findings

Named by area and number, as the practitioner asked on 2026-12-02.

### Checks that can agree with a wrong Fieldwork result

| # | Check | Finding | Standing |
| --- | --- | --- | --- |
| hardening-1 | 58 two-by-two strata | epiR, the third opinion, gives no figure for the two cases where the stratum rule matters: the stratum where everyone is a case, and MERS. epiR's own interval for a single stratum stops (`zRRkoopman → uniroot`, NaN) on a stratum with no non-cases, and the check's `except Exception: return None` (`check_58_two_by_two_strata.py:91-92`) turns that into "not available". The notebook's cell 3 says MERS agrees three ways; the result records epiR as not available for MERS | confirmed; the epiR failure run here |
| hardening-2 | 58 | Both stratum rules (`:150-151`) are applied before statsmodels and epiR, and neither cites a reference. For the Mantel-Haenszel figures a stratum with an empty group adds nothing, so the rule is harmless there (inferred). The Breslow-Day rule changes its degrees of freedom; it came from this check, and Fieldwork then adopted it (a42424f), so the two agree by construction | read; a42424f confirmed |
| hardening-3 | 05 area | The reference, Σ(λ₂−λ₁)(2+sin φ₁+sin φ₂)R²/2 (`check_05_area.py:43-47`), is the formula Fieldwork's library uses: the 2 sums to nothing round a closed ring, and the rest regroups to the running-triple form. The docstring (`:38-40`) says it is a different expression. The geodesic area beside it is reported and never judged | confirmed (the algebra checked here) |
| hardening-4 | 27 rate ratio | Events and person-time are taken from Fieldwork's output (`check_27_rate_ratio.py:79-80`), not from the input tables its fixture holds; a wrong sum in Fieldwork would be compared with itself. Its z criterion compares scipy with the literal 1.96 (`:120-121`), not with Fieldwork; check 30 does the same (`check_30_two_by_two.py:179-180`) | confirmed (27); read (30) |
| hardening-5 | 42 sea-level heights | Walks Fieldwork's facility list (`check_42_sea_level_heights.py:104`) and never compares it with the input's 194; a dropped facility passes. The value compared is Fieldwork's; the lab's own AR6 extract, which holds the right figure, is not read. One of eight sites is inside the window, so "nearest site" is always the same | confirmed |
| hardening-6 | 37, 38 regression strata, lag models | Strata with no case are dropped before fitting, following Fieldwork (`check_37_regression_strata.py:63-65`, `check_38_lag_models.py:79-80`). Run in R's `gnm` 1.1.5 (`eliminate`, quasi-Poisson) on check 37's first case: the slope is the same either way (0.0375289257); keeping the 16 strata with no case, as `gnm` does by default, gives dispersion 5.249 on 1,231 degrees of freedom and a standard error of 0.006556, against 5.467, 1,182 and 0.006690 without them, which is Fieldwork's. Fieldwork's is the larger interval, and defensible: those strata hold no information, and counting their rows narrows the interval. But it is a convention, copied by the check, stated in neither | run (2026-12-02) |
| hardening-7 | 47 QR links | "segno agrees on size" cannot fail: segno is given Fieldwork's version (`check_47_qr_links.py:81,84`). Whether Fieldwork picks the smallest version is not checked | read |
| hardening-8 | 53 detect unusual counts | Where R's surveillance package disagrees (C3), the anchor is not judged (`check_53:225`). The defaults are copied by hand from Fieldwork (`:57-58`) | read |
| hardening-9 | 31 area join | Its unit rule was changed to Fieldwork's after it disagreed at 0.200.0 (4eb4cb0). Rates are Fieldwork's output, so `minimumDenominator` is never checked | read |
| hardening-10 | 46 space-time scan | Replay p values are checked only on days where Fieldwork's own p is at most 0.1 (`check_46:245`): Fieldwork chooses what is tested | read |
| hardening-11 | 01 reproject | Builds the transform from Fieldwork's proj4 string (`check_01_reproject.py:35`) and never compares it with the declared EPSG:32735, as check 24 does (`check_24:54`). A wrong zone would agree | read |

### Claims a check makes and does not keep

| # | Check | Finding | Standing |
| --- | --- | --- | --- |
| hardening-12 | 23 rulesets | The recorded result (2026-10-12) has keys `run()` does not produce (`twoClaims`, `exhaustive`) and has not been written since, though the lab's README says every check ran again at 0.200.0. "Exhaustive" is prose. The fixture is read without its digest check (`check_23_rulesets.py:163`) | confirmed |
| hardening-13 | 50 population districts | Recorded 2026-11-13, before the 0.200.0 rerun; returns `agrees: None` without the rasters | read |
| hardening-14 | 57 rate | The refusal of a numerator above its denominator is stated (`check_57:11`) and not implemented; the fixture withholds nothing and sums nothing (92 rows, 92 groups) | read |
| hardening-15 | 15 voronoi | "Asserted below rather than assumed" (`check_15_voronoi.py:43`): no assertion follows | read |
| hardening-16 | 08 corridor | Says it rebuilds the corridor from the declared parameters (`:42-43`); it starts from Fieldwork's reachability result (`:103`), which is the step's input and is checked by 07, so this is a wording fault. Its window is 85% to 100.5% of the area | confirmed |
| hardening-17 | Node 03, 04 | Neither gives a verdict or an exit code; both results date from 2026-10-08. 04 says it compares with the documented status and does not (`check_04_competency.mjs:57`); its P3 query joins two unrelated triples (`questions.mjs:24`) | read |
| hardening-18 | 13, 14, 16, 19, 21, 22, 25 | A rule each declares is never reached by its fixture: an empty clip, a point on a boundary, a tie, a site past the limit, an unlocated point, an undated row | read |

## What to do, in the lab, through pull requests

Each as a branch and a PR, with Copilot's review, merged by the practitioner. In order:

1. **Check 58:** say why epiR gave nothing, never swallow it; find a third opinion that answers for a stratum with no
   non-cases (or state that none does); cite the source of each stratum rule, or apply none before the reference
   libraries and compare what they give; correct notebook cell 3.
2. **Check 05:** judge against the geodesic area, or say plainly that the formula is the library's.
3. **Checks 27 and 42:** recompute from the fixture's input (27's tables; 42's facility count and the lab's AR6
   extract). Drop the two z criteria that compare a library with a constant (27, 30).
4. **A deliberate break for every check**, kept in the repository: one change to the fixture's Fieldwork output that
   the check must reject, run by `scripts/run_notebooks.py` beside the check. A check that accepts its break fails.
5. **Small tables swept** where the input is a few counts (two-by-two, its tests, strata, rate): every table up to a
   small total, against the reference, beside the chosen cases.
6. **Published answers asserted** where the fixture already holds them (33, 22).
7. **Stale and unkept claims:** run 23 and 50 again or say why not; give the Node checks a verdict and an exit code;
   implement or remove 57's refusal and 15's assertion; reword 08.
8. **Checks 37 and 38:** state the convention in the check and in Fieldwork's method text, and assert `gnm`'s
   figures for both conventions, so a change to either is seen (`gnm` installed 2026-12-02, the practitioner agreeing
   to downloads from CRAN).

## Lab changes through pull requests

Copilot review on the lab's pull requests was switched on at 22:11 on 2026-12-01 (ruleset 28535973). It asked for a
review only; a push to `main` still went through, and `main` had no protection. On 2026-12-02 the practitioner asked:
*"Make validation lab require a pull request"*. The ruleset now also requires a pull request on `main`, with no
approval count (the practitioner is the only maintainer, and an author cannot approve their own) and no one allowed to
bypass it. GitHub lists both rules as applying to `main`.

## What this does not establish

The readers read code; checks were not run, so a "read" finding is the reader's reading. A check with nothing found
against it here was read, not proven. Whether a Fieldwork result is wrong is a separate question: these are ways a
check could miss a wrong result, and none here shows one, apart from check 58's, already corrected in Fieldwork.
