# 256 · Science and art, both done well: in Fieldwork, its processes and its outputs

_Created 2026-12-14 · Updated 2026-12-21_

**Status:** asked 2026-12-14. A review of an outside draft, written before anything is built. Committed in 0.230 at the
practitioner's word (*"Yes to commit 256 in this batch"*). **Scheduled 2026-12-14:** steps 2 to 5 and the
practitioner observation lead 0.231 (*"Let's prioritize 256 in 0.231"*); step 1 was done by keeping the draft as
written with a dated note pointing here. **Updated 2026-12-14:** steps 1, 3, 4 and 5 are done (Map 0.64.0); step 2 was
measured and did not pass, so A1 stays open; the practitioner observation has not been run.
Follows [244](244-a-gallery-of-a-projects-figures.md) and [the chart gallery inventory](../audits/chart-gallery-inventory.md).

## The question

The practitioner, 2026-12-14: *"Let's validate and review it for recommendations to improve science and art in
fieldwork. Perhaps that can be experiment 256 - can we do both well, in fieldwork and its processes and outputs?"*

"It" is `docs/audits/public-health-cartography-and-viz-art-and-science.md`, written by another AI model (Gemini). It was
written untracked on branch `docs/cartography-viz-art-science-audit`, at `d772e959` (0.229.0), and is committed with
this record in 0.230 as written, with one dated line at its top pointing here:
[the document](../audits/public-health-cartography-and-viz-art-and-science.md).

Two questions follow. Is what the draft says about Fieldwork true? Which of its recommendations would make Fieldwork's
figures both harder to misread (the science) and easier to read (the art)?

**The science, as the practitioner names it** (2026-12-14): *"For the science part of Experiment 256 that would
include epidemiology, GIS, health informatics, open science, learning and education,"* and then *"science also
includes public health"*, and *"and data science."* The review below took the
science to be the figures' only (harder to misread), as the draft does; see *What this does not establish*.

**The art, as the practitioner explored it** (2026-12-14), recorded as said: *"Wouldn't art also include how it's
presented?"*; *"I think when art and science are mentioned together, art is construed to mean something else. But when
art is by itself, it has a different meaning"*; *"There's a bit of creativity too in art of art and science"*; *"Or a way
to make something stand out when it not be otherwise obvious, like highlighting inequality."* Read together: paired with
science, art is the craft of each field (skill, judgement, creativity, presentation), not art on its own. Making
something stand out has to be true as well: the science checks the emphasis.

## Already settled

These are not re-opened here:

- **Chart's gaps are closed family by family, in an agreed order** (the practitioner, 2026-12-07, in
  [TODO](../../TODO.md)): labels, annotation and layering; area; error bars and box plots; histograms and density;
  advanced calculations; small multiples; variants; circular. *"Prioritized by public-health value on existing
  evidence."* The draft's S4 and its section 6 propose another order.
- **Two of the draft's science items were found before.** From Nigeria, 2026-11-02 ([162](162-polygons-are-records.md),
  in TODO): *"Uncertainty does not reach a map or a rule"* (the draft's S2) and *"A change map wants a diverging
  scale at zero"* (S3).
- **The caption is the practitioner's.** Chart and Map write a note of what the figure is made of; the caption is
  theirs (`docs/widgets/chart_output.md`, *It states its own shape in the write-up*). Fieldwork writes no curatorial
  prose.
- **Gaps and widget changes are recorded in the widget's manual History**, not each as an experiment.

## Method

Each statement the draft makes about Fieldwork was checked against the code and documents at `fieldwork-batch`
(`next-batch-0.230`, from `d772e959`), the `example-charts` repository at `80b00666`, and the worked examples' READMEs.
Each outside source it relies on was looked for as an open copy. Web pages were read; no file was downloaded.

## Findings

### 1. What the draft says about Fieldwork

Of about 60 checkable statements: **44 hold, 10 hold in part, 5 are wrong, 2 could not be checked.**

The wrong ones:

| The draft says | What is there |
| --- | --- |
| A3: *Basemap: None* leaves the study area on blank white; a quiet offline land, water and border ground is needed | It exists. **Natural Earth 1:110m · bundled**: land, lakes, countries and provinces in muted greys, drawn in the figure's own projection, offline, public domain (`src/natural-earth.ts`:1–33; `src/basemaps.ts`:20, :104). OpenFreeMap Positron is also offered (`src/basemaps.ts`:20). *Corrected 2026-12-14 (Gemini's review of PR #51): Natural Earth is offered on static figures only, and only where the map spans 50 km or more (`src/basemaps.ts`:55–64), so not on an interactive map or a city-scale one such as Snow's, Oswego's or Manila's; Positron is an online vector style, not offline. The draft is right for those maps.* |
| A1: half-width Chart figures in drafts still read small | Chart 0.32.2 (2026-12-12) fits a draft's chart to its column, *"so its text reads at 14 px"* (`docs/widgets/chart_output.md`:349, after Chart 0.32.3's entry was added above it). Printed, a tall chart is still smaller. Whether gallery half-width figures now meet 14 px has not been re-measured; examples.json's `notYet` for the charts example still says small |
| Section 1: polygon colour ramps (Map 0.57.0) arrived after the charts example was built | Map 0.57.0 is in 0.223 (CHANGELOG), the version the charts example was built with (`example-charts/provenance.json`) |
| Section 1: *lines over rasters* (Map 0.63.3) shipped in 0.224–0.229 | Map 0.63.3 is in 0.230, in development (`widgets/registry.json` at `d772e959` reads 0.63.2) |
| S5: the static map has no projection note and Web Mercator inflates its areas | The static plot is equirectangular with one cosine, not Web Mercator (`src/basemap-tiles.ts`:70). Map conformance already traces north and scale to Buckley on projections (`src/map-conformance.ts`:109–113). The gap that remains is narrower: no equal-area choice for a continental or world figure |

In part:

- **A5, focus and context.** Chart's **Pick out** fades all but the chosen subject on its point forms
  (`src/chart-points.ts`:238–276); **Colour the bars above the line** marks bars past a threshold. What is missing is a
  focus on bars, series and Map polygons.
- **S4(5), a threshold that changes by week.** Drawn today as a column with **Series together**, dashed
  (`docs/widgets/chart_output.md`, *A line across the chart*). Not missing; not a computed line.
- **S4(3), distributions.** **Range of each** draws each subject's values as ticks, ordered by median. Box plots and
  jittered dots are still gaps (inventory).
- **S2, small denominators.** Rate already withholds a rate below a stated minimum, and gives exact or Wilson 95%
  intervals (`docs/widgets/rate.md`:50–58). Spatial autocorrelation adjusts rates for size (Assunção and Reis). What is
  true: the map shades every value alike and shows no interval.
- **S1, classes.** Polygons are classed by quantile only, as the draft says (`src/presentation.ts`:551). But
  `classifyValues` already has an equal-interval method (`src/presentation.ts`:422–437). *Corrected 2026-12-14
  (Gemini's review of PR #51): it was said to be used for catchments; no caller passes it. `src/catchment-output.ts`:304–306
  only words the key for it.* Exposing it on polygons is still smaller work than the draft implies.
- The *"~3.8× inflation"* is one example's result (HIVDR workflow 3: PI 0.7% to 2.7%), not a property of Fieldwork.
- The enforcement labels the draft attaches (*out-of-scope decision*, *hard stop*, *run-time check*) are its own. The
  manual says *"not offered"* and *"refused, naming how many"*; it does not classify them.
- *"Each item requires its own experiment record"* (citing AGENTS.md): AGENTS.md asks for one before a new
  primitive. Most of these items are changes to Map and Chart.
- Map 0.63.0 moved a story map's journey into Configure…; leg playback is older.

Could not be checked: that `point_invalid_color` is now fillable from the Ebola or HIVDR tables (no table was found
that has two number columns and a third with blanks); and that the 8 proposed plates run together in one project.

Holds, among others: the charts example's 46 workflows (37 charts, 6 maps, 2 networks, 1 pyramids) from nine worked
examples and census-tables, built 2026-12-09 at 0.223, with no notes written; the README's sentence on form, quoted
exactly; the Nigeria choropleth has no `mapTitle`; Size by (area ∝ value), Colour by (quantile classes, highest on
top); grey for no value (Map 0.55.3); lines broken at gaps (Chart 0.28.2); six Okabe-Ito colours and six marks; one
generation palette in the transmission tree and Map's lines; GDAL hillshade from 315°, 45° (`src/relief.ts`:3–15);
brown contours, every fifth thicker and labelled (Map 0.58.0); Moran's I curve under its map (Map 0.59.0); the two
insets; up to four ground sheets; the basemap limitation written into Methods; click-to-enlarge in the story map
(`src/story-map-view.ts`:190–213); 20 worked examples.

**What the draft leaves out.** Map conformance (`src/map-conformance.ts`) already checks text and mark contrast against
WCAG, a colour-blind-safe palette, that no value is a hue, a title, a key for every mark, a source, orientation, scale
and basemap credit, and writes each into the receipt. It is the place a new rule such as S5(b) would go.

### 2. The outside evidence

The draft cites no paper directly. Its agency sources come from the inventory and are open:

| Source | Open copy |
| --- | --- |
| CDC, *Principles of Epidemiology* (SS1978), Lesson 4 §3 | https://archive.cdc.gov/www_cdc_gov/csels/dsepd/ss1978/lesson4/section3.html (read: one square per case, Fig 4.7b; cumulative and survival curves) |
| CDC *Field Epidemiology Manual*, ch. 6 | https://www.cdc.gov/field-epi-manual/php/chapters/describing-epi-data.html (read: avoid pie and stacked bars; box plots among the best) |
| IDSR 2010; Uganda IDSR 3rd ed. 2021 | WHO AFRO PDFs, linked in the inventory; read there 2026-12-07 with the practitioner's approval; not re-read |
| *The Epidemiologist R Handbook* | https://epirhandbook.com (CC BY-NC-SA) |
| WHO 2017, response to pretreatment HIV drug resistance (the 10% line) | https://www.who.int/publications/i/item/9789241550055 |
| Okabe and Ito, Color Universal Design | https://jfly.uni-koeln.de/color/ |
| PRISMA 2020 (Page and others, BMJ 2021) | https://www.bmj.com/content/372/bmj.n71 |

Open copies found, 2026-12-14, both author copies kept by the Internet Archive (the live pages no longer answer), each
read for its title page:

- Wilkinson, *Dot plots*, The American Statistician 53(3), 1999, doi:10.1080/00031305.1999.10474474:
  http://web.archive.org/web/20241226071138/https://www.cs.uic.edu/~wilkinson/Publications/dotplots.pdf
- Harrower and Brewer, *ColorBrewer.org: an online tool for selecting colour schemes for maps*, The Cartographic
  Journal 40(1), 2003, doi:10.1179/000870403235002042:
  http://web.archive.org/web/20170222054209/http://www.albany.edu:80/faculty/fboscoe/papers/harrower2003.pdf
  The tool, https://colorbrewer2.org, is open too.

Claims with no source: *"Readers comprehend annotated figures faster"* (A2) and *"dramatically elevates figure-ground
contrast"* (A3). These are stated as findings and are not.

One source cuts against S1. Brewer and Pickle 2002 (*Annals AAG* 92:662–681, doi:10.1111/1467-8306.00310; no open copy
found) compared seven classing methods on mortality map series: quantiles did best for general reading, and matched
keys across a series raised comparison accuracy. That supports Fieldwork's default and its one key across panels. It
does not argue against offering a threshold break where a policy line exists.

No citation looks made up.

### 3. The recommendations, sorted

**Already done** (the draft proposes or assumes missing):

| Item | Evidence |
| --- | --- |
| A3, quiet offline ground | Natural Earth 1:110m, bundled, on static figures spanning 50 km or more; not for interactive or city-scale maps (corrected 2026-12-14) |
| A1, column-width text | Chart 0.32.2, Map 0.63.2, on screen; re-measured 2026-12-14 (step 2): the gallery 0 of 46 figures at 14 px, the publication 38 of 46; still open |
| S4(5), weekly threshold | a column, Series together, dashed |
| A5, focus on points | Pick out |

**Sound and not done**, smallest first:

| Item | What it changes | Where | Cost |
| --- | --- | --- | --- |
| S1, a break at a stated value; equal intervals | **Classes** on Map's polygons: quantiles, equal steps, or at values given | `src/map-ui.ts` (Polygons), `classifyValues` | Small: the method exists. One choice in Configure…, the key line, the receipt, a test, manual History |
| S3, diverging ramp at zero | a colour-blind-safe diverging ramp, centred on a stated value | `SEQUENTIAL_RAMPS` neighbour in `src/presentation.ts`; Map Polygons | Small to medium: classes must split at the centre |
| S5(b), a count shaded on areas | a data issue on the step when a polygon value is a count, never a refusal | a design rule in `src/map-conformance.ts` | Small. Salmonella's own Länder map shades case counts, so it would fire on a worked example: a finding, not a fault in the example |
| S2, reliability on a choropleth | mark areas below a stated denominator, or carry Rate's interval to the map | Map, from Rate's table | Medium. Found 2026-11-02 and still open |
| A2, dated arrows on an epidemic curve | Marked dates with an arrow and words, as IDSR asks | Chart | Within the agreed first family, labels and annotation |
| S4(1–4) | Wilkinson dot curve, histogram, box plot, step and cumulative curves, 100% bars | Chart | Each a family in the agreed order; not reordered here |
| A4, sections in a gallery | headings the practitioner writes | `src/publication.ts` gallery layout | Medium. The headings are theirs |
| Re-measure 244's small print | the same table, at the current release | the charts example | An hour; it tells whether A1 is closed |

**Unsound, or in conflict with how Fieldwork is run:**

- **Curatorial notes and lead-ins written by Fieldwork** (finding 2, A4): humans write the notes and product text. A
  place for the practitioner's words is fine; the words are not Fieldwork's to write.
- **A new curated worked example of 8 plates** (section 5), with a title that teaches design: a story map that explains
  *why* a figure is honest is commentary, and its prose would be written for the practitioner. If wanted, it is theirs
  to write, and it is a teaching material, not an evaluation instrument.
- **Section 6's order**: it replaces an order the practitioner agreed on 2026-12-07.
- **An experiment for each of the ten items**: widget changes go in the manual's History.
- **"Turns cartographic best practice into a gentle run-time check"** (S5): a warning is fine; nothing may stop the
  map or refuse the data.
- **"Dramatically elevates", "effortless visual coherence"**: the language of a pitch, not of a finding.

## Proposed, small and testable

Each is a step for the practitioner to take or leave. *Scheduled 2026-12-14: steps 2 to 5 lead 0.231.*

1. **Correct the draft** before it is committed, or leave it uncommitted: the five wrong statements above, and its
   status as an AI draft reviewed here. *Done 2026-12-14: committed as written, with a dated note pointing here.*
2. **Re-measure 244's smallest print** on the charts example at the current release, full and half width, on screen and printed.
   Passes if every figure's smallest text is 14 px or more on screen; the printed result is recorded either way.
   *Measured 2026-12-14 at 0.231 (196705c1), Chromium: **not passed**, so A1 stays open.* Each figure's smallest text,
   its font size times its scale on the page, on the charts example's draft (46 figures: 38 charts, 6 maps and 2
   networks, at the example's pinned commit 80b0066), with the window 1,400 px wide on screen and 794 px
   wide with print styles for an A4 page:

   | View | Figure width | Figures at 14 px or more | Smallest of the smallest | Median of the smallest |
   | --- | --- | --- | --- | --- |
   | Gallery, screen | 314 px | 0 of 46 | 2.2 px | 6.7 px |
   | Gallery, printed | 389 px | 0 of 46 | 2.8 px | 8.4 px |
   | Publication, screen | 640 px | 38 of 46 | 4.7 px | 14.0 px |
   | Publication, printed | 794 px | 39 of 46 | 5.6 px | 17.5 px |

   The smallest text everywhere is the north arrow, *N ↑*, on two of the six maps (4.7 and 5.6 px in the publication). Below
   14 px in the publication on screen also: the side-by-side pyramids' age labels (11 px), Argmax's and the
   difference-from-average axes (11.2, 11.7 px), the trellis bars (12.5 px) and both networks' node labels (12.7 px).
   Printed, Aggregate Bar Chart (Sorted) falls to 7.9 px. In the gallery the figures are drawn for a wider column and
   shrunk to 314 px, so every label shrinks with them. NOT established: WebKit; other examples' drafts; whether a
   label at 12 px reads for the practitioner.
   *2026-12-20: re-measured by a test, `tests/gallery-figures-are-readable.browser.mjs`, 0 of 52 in the gallery; the
   remedy decided and planned in TODO item 43.*
   *2026-12-21: remedied and re-measured by the same test -- **52 of 52 read, in both places**, the smallest text
   exactly 14 px. Every gallery figure is now drawn at the width it is shown (`5a0bf6f5`) rather than drawn for a wider
   column and shrunk, which is what put every label under the floor. Measured in the notes panel at 671 px and in
   draft between 549 and 1,120 px; Chromium. NOT established: WebKit, and whether 14 px reads for the practitioner --
   the floor is a standard, not an observation of them reading it.*
3. **Classes on polygons.** A test that fails today: a polygon layer with **Classes: at 10** draws two classes split at
   10, and its key says so. Then equal steps. Tried on HIVDR's provincial map, where WHO's 10% line is the question. *Done 2026-12-14 (Map 0.64.0), `tests/polygon-classes.test.mjs`.*
4. **A count shaded on areas is flagged.** A test that fails today: a Map shading a column the table declares a count
   raises a data issue on the step, and the figure is still drawn. *Done 2026-12-14 (Map 0.64.0): Group table's
   count, Cases by period, and a sum of counts carried through Relate and the join mark the column a count;
   `tests/a-count-shaded-on-areas-is-flagged.test.mjs` failed before. Raised in the Map's run, not in
   `src/map-conformance.ts`, because the Map's own step is where it is said. Fires on Salmonella's Länder map and on the
   open-access example's countries.*
5. **A diverging ramp at a stated centre.** A test that fails today: values from −3 to +5 centred at 0 put 0 at the
   neutral class. *Done 2026-12-14 (Map 0.64.0), `tests/polygon-classes.test.mjs`.*

The practitioner observation, written before any is tried: given the HIVDR map in quantiles and the same map split at
10%, does a practitioner name the provinces above WHO's line faster, and do they read the quantile map as saying more
than it does?

## What this does not establish

- That any proposed change helps a practitioner read a figure. Nothing was shown to anyone.
- That the 44 statements that hold are all there are: the check covered what the draft says, not all of Fieldwork's
  figures.
- WebKit: nothing was run. No test was run for the review itself; the evidence is code and documents. *Updated
  2026-12-14:* steps 2 to 5 were since run, on Chromium only: step 2's measurement and the tests named in steps 3 to 5.
- The IDSR PDFs were not re-read, and no paper behind a paywall was read.
- The science in the practitioner's wider sense (2026-12-14): public health, epidemiology, GIS, health informatics,
  data science, open science, learning and education. The review checked the draft's statements about figures. Some of
  them touch epidemiology (S2, small denominators) and GIS (S1 and S3, classes and ramps). None was checked for public
  health beyond its figures, health informatics, data science, open science, or learning and education.
- Whether "science and art, both done well" can be measured as one thing. This review treats them as two lists.
