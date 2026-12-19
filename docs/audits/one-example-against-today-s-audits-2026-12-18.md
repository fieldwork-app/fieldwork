# Audit — an accounting of 2026-12-18's audits, and the one worked example that would exercise most of them

_Created 2026-12-18 · Updated 2026-12-18_

The practitioner, 2026-12-18: *"If we do an accounting of all the audits today and if we were to develop a new worked
example what would it be that will address some or most of audit concerns? I think this may need a matrix."*

**Status:** an accounting and a recommendation. Nothing is built or scheduled by this document; the batch lists in
[TODO.md](../../TODO.md) remain the schedule.

## 1. The accounting

**Updated the same day: nine audits, 106 findings.** A ninth arrived after this page was first written -- the
[data science and data engineering audit](data_science_audit.md), `ds-1`...`ds-10`, on the practitioner's
*"Pretend you are a data science expert."* Its row is in both tables below, and what it does to the
recommendation is at the end of section 2. Six of its ten findings were re-read at their cited locations before
admission and all six hold; the counts here therefore rest on a thinner validation than the other eight.

Nine audits were created or admitted on 2026-12-18, carrying **106 numbered findings**:

| Audit | Findings | Ids |
| --- | ---: | --- |
| [Field epidemiology](field_epidemiology_audit.md) | 10 | `fepi-1`…`fepi-10` |
| [GIS, geodesy, cartography](gis_audit.md) | 10 | `gis-1`…`gis-10` |
| [Biostatistics and the lab](statistical_rigor_audit.md) | 16 | `stat-1`…`stat-10`, `lab-1`…`lab-6` |
| [UI/UX and low vision](ui_ux_audit.md) | 19 | `ui-1`…`ui-9`, `cfg-1`…`cfg-6`, `id-1`…`id-4` |
| [Pedagogy](pedagogy_audit.md) | 13 | `ped-1`…`ped-8`, `dd-1`…`dd-5` |
| [Data types](data_types_audit.md) | 7 | `data-1`…`data-7` |
| [Three widgets outside the standard](three-widgets-outside-the-standard-2026-12-18.md) | 7 | `keep-1`, `keep-2`, `gap-1`, `gap-2`, `code-1`, `code-2`, `docs-1` |
| [Plain language in a story map](plain-language-story-maps-2026-12-18.md) | 7 | `standard-1`…`gap-1` |
| [Data science and data engineering](data_science_audit.md) | 10 | `ds-1`…`ds-10` |

## 2. What a worked example can reach, and what it cannot

Before any matrix: **a worked example is not a remedy for most of these.** Sorting the 106 by whether an example could
exercise the finding at all —

| Class | Count | Can an example reach it? |
| --- | ---: | --- |
| Interface and configuration (`ui-*`, `cfg-*`, `id-*`) | 19 | **No.** Contrast, port-handle size, dialog typography and a lock warning behind a backdrop are conformance findings about surfaces, measured by [the 508 audit](section-508-audit.md) and an axe sweep. No example moves them |
| Lab and process (`lab-1`…`lab-6`, `ped-5`…`ped-8`, `dd-1`…`dd-5`) | 15 | **No.** R in CI, parity currency, Pages never enabled and workshop packaging are process; `process-reviews-are-audits` governs them |
| Already answered, needing no example (`keep-1`, `keep-2`, `code-1`, `code-2`, `docs-1`, `standard-1`…`measure-3`) | 11 | **No**, or already done |
| Architecture and performance (`ds-1`, `ds-2`), and deferred by decision (`ds-10`) | 3 | **No.** A melted object-per-cell frame and whole-DAG re-execution are measured, not exampled -- `efficiency-and-effectiveness-first` and `gains-audit-is-running` want a before-and-after, which an example does not supply. `ds-10`'s notebook export is `dive-deeper-is-separate-and-deferred` |
| **Reachable by a worked example** | **58** | the rest: `fepi-1`…`fepi-10`, `gis-1`…`gis-10`, `stat-1`…`stat-10`, `data-1`…`data-7`, `ped-1`…`ped-4`, `gap-1`/`gap-2` (three widgets), `gap-1` (plain language), `ds-3`…`ds-9` |

So the honest ceiling for one example is **58 findings**, and no single example approaches it. The matrix below is
about which subset of 58 a given example would exercise, with
[section 8 of the field epidemiology audit](field_epidemiology_audit.md#8-can-a-filled-gap-be-exercised-validly-and-if-not-what-example-is-needed)
as the method: open the data, and ask whether the result means what its label says.

**What the ninth audit does to the recommendation: it strengthens A, and for a reason worth stating.** The seven
reachable `ds` findings are *capability* gaps, not data-shape gaps -- an example does not close them, it earns
them -- so they do not change which findings a built capability would exercise. But three fall out of a
surveillance cycle without contrivance, which is the `widgets-not-configured-for-examples` test: weekly counts
spread across columns by district is `long -> wide` (`ds-4`'s `Pivot`), a line list's age and delay distributions
are histograms and a boxplot (`ds-6`), and a fitted model of reporting delay wants its own diagnostics (`ds-7`,
which already overlaps `stat-*`). **One of them must not be contrived.** `ds-3`'s semicolon-delimited file is
realistic for a ministry exporting from a French- or Portuguese-locale Excel, and unrealistic as a choice made to
exercise a parser; it belongs in the example only if the example's stated provenance is such an export. Shipping
one to tick `ds-3` is the contrivance the direction forbids.

**And one `ds` finding is a repair this page cannot carry at all.** `ds-4`'s `One row per value` share column is
a live defect ([section 6 of that audit](data_science_audit.md#6-the-validation-pass-2026-12-18)), needing a
failing test and no example whatever. It is listed among the 58 only because `ds-4` is one numbered finding;
counted by work, it is not example work.

## 3. The matrix

Four candidates. A cell names the findings the example would exercise **once the capability exists** — an example
cannot exercise a step Fieldwork does not have, so every count below is conditional on the matching work landing.

| | **A. A district's year**<br>IDSR surveillance → outbreak → SitRep, synthetic | **B. One outbreak, fully analysed**<br>vehicle, dose, impact | **C. A matched study, properly matched**<br>the 1:4 form | **D. Not new: extend Sierra Leone measles** |
| --- | --- | --- | --- | --- |
| Field epi | `fepi-1` (week numbers, raw date formats), `fepi-3` (resolved `CFR`), **`fepi-4`** (completeness, zero vs unreported, onset-to-report lag), `fepi-5` (contact roster, serial intervals), `fepi-8` (SitRep delta), `fepi-9` (`7-1-7` legs), `fepi-10` (Table 1) — **7** | `fepi-2` whole (impact measures, dose-response, stratified screen) — **1 of 10, but the deepest** | `fepi-6` (`1:M`, conditional logistic) — **1** | `fepi-1`, `fepi-2` (doses), `fepi-3`, `fepi-4`, `fepi-6` (rollup), `fepi-10` — **6** |
| Biostatistics | `stat-7` (nowcasting), `stat-9` (age standardization), `stat-2` (small counts) | `stat-3` (multiplicity on a 14-exposure screen), `stat-4` (Table 2 fallacy), `stat-8` | `stat-4`, `stat-8` | `stat-9`, `stat-2` |
| Data types | `data-1` (episodes), `data-7` (EBS alerts) | — | `data-1` (if follow-up) | `data-3` (a long LIMS register, if added) |
| GIS | `gis-9`'s `S5(b)` (a district count choropleth is the case that should warn), `gis-5` (dissolve by district, point-in-polygon join) | — | — | `gis-4` (zonal over WorldPop), `gis-5` |
| Three widgets | `gap-1` and `gap-2`: a district grid is **`Point grid`**, an outbreak zone is **`Combined area`**, administrative polygons with slivers are **`Fill interior gaps`** — the three widgets no example instantiates | — | — | `gap-1` partly |
| Pedagogy | `ped-1`…`ped-4` if built with faded practice and prediction prompts | `ped-2`, `ped-3` (`Two-by-two` is the walkthrough most owed) | `ped-3` | `ped-2` |
| Plain language | `gap-1`: a SitRep is the product whose text the Index would be read against | — | — | — |
| Data science | `ds-4` (weekly counts spread by district is `long -> wide`), `ds-6` (age and delay distributions), `ds-7` (a reporting-delay model wants its own diagnostics) | `ds-6`, `ds-7` | `ds-7` | `ds-6` |
| **Findings exercised** | **~20** | **~8** | **~5** | **~12** |
| **Data in hand?** | No — but synthetic by necessity (below) | No — needs a published outbreak with a graded exposure | **Yes.** `Epi` 2.66's `bdendo`, in the example's own `source/` | **Yes**, plus two additions |
| **Cost** | Largest | Medium | **Smallest** | Small |

**On the Data science row.** These are capability gaps, so the example earns them rather than closing them, and
`ds-3` is deliberately absent from every column: a semicolon-delimited file is realistic for a ministry exporting
from a French- or Portuguese-locale Excel and a contrivance if chosen to exercise a parser, so it belongs in an
example only where the stated provenance is such an export. The counts moved from ~17/~6/~4/~11 when this row was
added, which is the ninth audit's whole effect on the recommendation: it does not change the ranking.

## 4. The recommendation

**Build A, "A district's year": one synthetic district, one year, from routine weekly reporting through an outbreak to
a situation report.** Three reasons, in order of weight.

**First, the most consequential finding on the whole list can only be exercised synthetically.** `fepi-4` — a weekly
count that falls because facilities stopped reporting, read as outbreak control — requires a dataset that documents
its own reporting collapse. No published surveillance dataset does; a ministry does not publish the week its
telecoms failed alongside the counts that fell. Synthetic is not a shortcut here, it is the only valid vehicle, and
`syndromic-surveillance-2026` already proves the pattern works: it enumerates its facilities and ships a `truth.csv`
against which a detector is checked. This example extends that method from one detector to a reporting cycle.

**Second, it is the only candidate that reaches four audits at once**, and it reaches them because a surveillance
cycle naturally contains their subjects: a denominator (`stat-9`), a count on a map (`gis-9`'s `S5(b)`), a district
grid and a dissolve (the three unexercised widgets), and a written product (plain language `gap-1`).

**Third, it closes a D10 debt that no other work will.** `Point grid`, `Combined area` and `Fill interior gaps` are
instantiated by none of the 21 examples; that audit's disposition was *keep all three*, which leaves them kept and
unexercised. A district analysis uses all three without contrivance — which is the test `widgets-not-configured-for-examples`
sets, and it is the reason not to invent an example around them directly.

**A constraint on the grid, found while checking that claim.** `Point grid` refuses outright above **10,000 cells** —
`src/point-grid.ts:41`, `if(Math.ceil((x1-x0)/dx)*Math.ceil((y1-y0)/dy)>10000) throw`, worded to the practitioner as
*"This study area needs too many grid cells. Reduce its extent or increase sample spacing."* The spacing is converted
to degrees at the extent's mid-latitude, so the cap binds on extent in metres divided by spacing: at the widget's
250 m default, 10,000 cells is about **25 km × 25 km**. A district-scale grid therefore fits at the default and a
province-scale one does not, so "a district grid is `Point grid`" holds for A as scoped, but the example must state
its extent and spacing together rather than leave the grid step to a default. Three things follow, none of them
settled by this page:

* The number is **chosen, not measured** — there is no experiment behind 10,000 — which puts it under
  `no-limits-without-decision` and `limits-are-discovered` alongside `Voronoi catchments`' 50 km
  (`src/catchments.ts:541`, `if(dist(corners[0],corners[2])>50000) throw`).
* **Neither cap is declared in `widgets/caps.json`.** Its 41 entries carry no `point_grid` and no Voronoi extent.
* **The ledger's validator cannot see either.** `scripts/validate-caps.mjs` matches
  `/^export const ([A-Z][A-Z0-9_]*)\s*=\s*([0-9][0-9_.]*)\s*;/gm` across `watchedFiles`; both caps are bare literals
  inside a function body, so they escape it by construction — and `src/catchments.ts` **is** a watched file, so being
  watched is not enough. `src/point-grid.ts` is not watched at all. This is a gap in the mechanism, not two
  oversights: any cap written at its point of use rather than as an exported constant is invisible to the thing built
  to enumerate caps, and the ledger's "every magnitude constant in a watched file must be declared" promise is true
  only of the ones spelled that way.

Scheduled in 0.235; the matrix's claim stands as qualified above.

**What it must carry**, each piece answering a named finding: a facility register with expected reporting units;
weekly counts with a seeded collapse and a `truth.csv`; a line list keyed by epidemiological week **and** a raw
register whose dates are `DD/MM/YYYY`; onset, report and outcome dates, with outcomes genuinely unresolved for recent
cases; a long specimen register, several rows per patient; an age-structured population; contact pairs; and the same
register on two consecutive days.

**What it cannot do, stated plainly.** It cannot be evidence about the world, and it cannot be checked against a
published result — so every statistic it exercises still needs its Validation Lab check against Python or R on the
same fixture, which is where `agrees-is-not-correct` applies. It also adds a **third** synthetic example to a
catalogue of 21, and `robust-worked-examples-over-more-widgets` is a standing preference for depth over count: that
is the argument against it, and it is why D below is listed rather than dismissed.

**Do C first, whatever is decided about A.** The `1:4` matched form is four findings for almost no cost: the data is
in `example-1976-los-angeles-endometrial/source/` already, from the same publication and package, and that example's
own README names the `1:1` subset as its limit. It is the cheapest finding-per-day on this page and it needs no
decision from anybody.
