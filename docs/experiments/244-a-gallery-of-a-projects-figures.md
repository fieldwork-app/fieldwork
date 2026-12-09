# 244 · A gallery of a project's figures

_Created 2026-12-06 · Updated 2026-12-09_

**Status:** tried. A new product of the record in [202](202-one-record-several-products.md), built in 0.218. It was tried
on South London, and then on all 16 worked examples in one tab (2026-12-06). Visual inputs were added and tested. Which
time a timeline orders by was measured, not decided. Tried on the charts worked example: 13 workflows and 19 figures, published with 14 workflows; three
note defects repaired, small print at half width open.

## The question

The practitioner, 2026-12-06, in order, after the Chart widget was compared with Vega-Lite's gallery
([the chart gallery audit](../audits/chart-gallery-inventory.md)):

- *"Perhaps we can have another type of output so we can show visual products - a gallery!"*
- *"So publication, report, summary, gallery..."*
- *"Story map was another render we planned"*
- Asked which comes first: *"Gallery 0.218, story map later"*, and *"Summary - refers to surveillance summary"*.
- *"Another render is Timeline, like TimelineJS from Knight Labs"*

So the question is whether a project's figures can be shown as a product of their own, laid out from the same record
that the publication and the report formats are, and never copied from it. The figures would be shown without the
narrative, each with its caption and the workflow it came from.

## Where it sits

[202](202-one-record-several-products.md) designed products as configurations of one record: the paper, a field
report, a story map, a poster, a dashboard. Today's **Draft as** offers the publication and five formats declared in
`widgets/report-formats.json`, the surveillance summary (`surveillance-mmwr`) among them. Each format maps its own
headings onto roles, and every role is text, written or from notes.

A gallery has no headings and no roles, so it is not a format in that file. It is its own entry in `PRODUCT_KINDS`
(`src/publication.ts`), as the publication is, with its own layout.

The other renders asked for stay open as products of the same record, each to be written as an experiment before it is
built: the story map (202, [141](141-organising-snows-notes.md)) and the timeline. For the timeline,
[232](232-terms-looked-up-and-appraised.md) already noted three things about TimelineJS: it tells a story one slide at a
time, it fits a write-up rather than the analysis, and it loads from Knight Lab's servers by default.

## The design

**What it takes from the record.** Every note that `figureOf` draws as a chart or a map, in the Notes tab's order:

- A note drawn as a table or a two-by-two is left out. A gallery is of visual products.
- A source's derived note is left out, as it is from the publication's body.
- The same figure from two workflows is shown once, naming both. This is the publication's merge rule.

**What each figure carries.**

- **The figure.** It is the same markup the Notes tab draws, so a figure looks the same in every product.
- **Its caption.** The figure's note is its caption, as in the publication (202's rule 3), formatted and never
  rewritten.
- **A number.** Figures are numbered 1, 2, 3, … in the order they are drawn.
- **Its workflow**, named under the caption, so a reader can go from a figure to the steps that made it.

**What the person writes.** Only a title, which defaults to the project's name as every product does. Authors and the
date are taken as the publication takes them. The gallery writes nothing for them.

**Layout.** The figures go in a grid. Each figure's width (full, half, a third) and whether it is left out are set in
the gallery the way the publication sets them, kept under `layoutKey('gallery', note)`. A width set here does not move
the figure in the publication.

- **The default width is half.** That is a starting point to try on the charts example, not a decision.
- "Side by side" and "text runs round it" do not apply, since there is no text to run round.

**Print and export.** The gallery prints and saves as HTML the way the other products do, with the same one-time object
URLs for embedded scans (0.218 item 1). It needs no annex file, because it holds no equations and no tables.

## What it is tried on

1. **The charts worked example (0.218 item 6).** One chart per kind the audit proposes, drawn from Fieldwork's own data.
   It is the gallery's first use, and the one it is shown through.
2. **A project with maps beside charts.** The street networks example is one: its maps are wide, and a scan can be
   large.
3. **A project with no figures.** The gallery should say that the project has none, and should not show an empty grid.

## Questions found by trying

- Does a caption written for a paragraph of the publication read alone, under a figure with no text around it?
- Should figures be grouped under their workflow's name, or should they stay in the Notes tab's order with the workflow
  named under each?
- Are the publication's three widths enough for a grid of maps and charts?
- Should a figure the person has left out of the publication be in the gallery? Today, each product keeps its own
  layout.

## Tried on South London, 2026-12-06

Six figures: two charts and four maps. Trying it found four things. Each was repaired from a test that failed first.

1. **The open workflow's figures named no workflow.** The draft names a note's workflow only when it is not the one
   open, as the Notes tab does. A gallery is read without the canvas beside it, so it now names every one
   (`workflowOf`), without the run date.
2. **A width set in the gallery was gone after switching kinds.** A project kept a kind's choices only for the
   publication and the declared formats, so reading the project back dropped the gallery's. The kinds a project keeps
   are now one list, and a test holds it to the kinds Draft as offers.
3. **A map drawn after the draft opened stayed "Drawing the map…"** until the kind was changed. This was in every kind,
   not only the gallery. It was not seen before because the browser tests answer map tiles at once. An open draft now
   redraws when a figure arrives, unless a part is being written.
4. **A workflow named as a question** ended in "?.".

What it showed: the default half width puts the ranked bars, 32 rows tall, beside a map a third its height, leaving a
gap under the map. Whether a row should take the height of its taller figure, or figures should flow into columns, is
the layout question above. It is not decided.

## Each render a focus, 2026-12-06

The practitioner, thinking out loud about the underlying logic, recorded as said:

- *"Essentially each type of render focus on an aspect of fieldwork. The rendered output is adjusted according to
  purpose (publication, surveillance summary, sit rep) but the outputs could also focus on specific aspect of workflow -
  for gallery it would be non-tabular outputs, and certain visual inputs (georeferenced images, etc.). It could also
  focus on outputs and story sequence (story map) or outputs and time stamp (timeline)."*
- *"Is it better to harvest outputs from projects and worked examples for a gallery rather than generate the outputs
  independently?"*

**Read as:** each render chooses three things from one record. It chooses what it shows: all notes by purpose (the
publication and the formats), the outputs that are not tables (the gallery), or views (the story map). It chooses an
order: by section, by the build or story sequence, or by time. And it chooses a layout.

**Harvested, not generated (answered the same day):** a harvested figure traces to its workflow, its data and its run,
and has passed the same checks as the rest of the run. A figure made for the gallery would trace to nothing, and would
be a fixture in the wrong place. A kind Fieldwork cannot draw from real data is absent from the gallery, and that
absence is the finding the [chart gallery audit](../audits/chart-gallery-inventory.md) marks as a gap. The charts
worked example is harvested like any project: real workflows on Fieldwork's own data.

**Open from it, each then tested and recorded below:** visual inputs; a gallery across worked examples; which time a
timeline orders by.

## Visual inputs, tried 2026-12-06

**Found.** The gallery took a figure only from a note drawn as a chart or a map. Two kinds of picture were missing:

- **A picture somebody put in their note** (experiment 196) is drawn without a figure kind, so the gallery dropped it.
- **A placed map image** has no note at all. Its input records `source` (a title and a licence), not `provenance`, so
  no source note is made for it. Snow's Map 2 reached the gallery only through the maps that draw it.

**Changed, each from a failing test** (`tests/publication.test.mjs`, `tests/a-gallery-of-figures.browser.mjs`):

1. A picture in a note is a gallery figure.
2. Each placed map image is a gallery figure of its own. It comes before the outputs, as a reader meets a source before
   what was made from it. Its caption is what its input states, in this order: its label, its source, its size, and how
   it was placed. On South London the caption reads: *Snow's Map 2, 1855. John Snow, Map 2, 1855. Scan: UCLA Department
   of Epidemiology, John Snow website (R. R. Frerichs). 12,828 × 10,097 pixels, placed by its world file.*
3. The same picture held by two workflows is one figure, merged by the image's digest and naming both workflows. On
   South London it had been shown twice.
4. A licence that is the vocabulary's own word, `none-applies` or `unstated`, is not printed. The map's credit already
   followed that rule (`namedLicence`, shared now). The first caption had read *none-applies.*

The scan is shown from an object URL, not written into the page. The draft for South London was 891,203 characters
with the scan included, and the gallery drew in 305 ms.

**Not taken: a raster input.** A population raster is data drawn on a map, not a picture, and it reaches the gallery
through its map.

## A gallery across the worked examples, measured 2026-12-06

**What was run.** Each of the 16 worked examples was opened and run in turn in one Chromium tab, on a laptop, and its
gallery was laid out:

- Each example's pinned files were served from its repository beside this one.
- Map tiles were answered with a blank tile.
- Anything else an example asked the network for was refused, not fetched, and counted.

The script is `.roads-q.mjs` in the scratch area, not in the repository.

| Example | Run, s | Figures in its gallery | Gallery, characters | Heap after, MB |
| --- | --- | --- | --- | --- |
| South London | 5.7 | 1 image, 2 charts, 4 maps | 889,356 | 626 |
| Oswego | 0.5 | 1 chart, 1 map | 150,856 | 652 |
| Nigeria immunization | 6.4 | 6 maps | 49,168,233 | 1,624 |
| Salmonella | 1.3 | 1 map | 1,031,641 | 309 |
| NYC ozone | 0.3, nothing ran: its counts are fetched first | 1 picture in a note | 2,580 | 304 |
| Brazil dengue | 5.8, stopped: its rasters are read from planetarycomputer.microsoft.com (18 refused) | none | 378 | 293 |
| Rules on synthetic data | 1.0, 1 of 7 ran: the others' tables are fetched first | 1 map | 8,338 | 310 |
| Sierra Leone measles | 0.8, nothing ran: its tables are fetched first | no draft: Draft was not there to press | — | 270 |
| Manila sea level | 0.6, 1 of 3 ran | 1 picture in a note, 1 map | 81,501 | 325 |
| MERS | 2.1 | 4 charts, 1 map | 477,973 | 363 |
| Population models | 35.0 | 4 charts, 3 maps | 29,644,343 | 726 |
| Syndromic surveillance | 13.1 | 7 charts | 485,570 | 892 |
| Open-access journals | 11.7 | 1 chart, 1 map | 4,023,362 | 1,780 |
| Ebola, DR Congo | 0.5 | 1 chart | 11,723 | 1,831 |
| Los Angeles | 0.3 | none: its one output is a two-by-two | 373 | 1,832 |
| Street networks | 88.4, 7 of 9 ran: two download a network first | 7 maps | 5,798,922 | 2,742 |

**Totals.** All 16 together took 268 seconds. The heap rose from 21 MB to 2,742 MB by the end, in one tab.

**What it shows.**

- **Harvesting across examples by running them works for most examples.** Without the network, 10 of 16 ran in full
  and 3 in part (rules, Manila, street networks). Five need data fetched first, which is a download and was not done:
  four fetch their tables (NYC, rules, Sierra Leone, Manila) and one reads rasters from the Planetary Computer (Brazil).
- **The cost is memory and markup, not time.** The run took four and a half minutes. But the heap reached 2.7 GB, and
  two galleries are tens of megabytes of markup: Nigeria's six maps are 49 MB and Population models' 30 MB, because a
  map is drawn as SVG with every feature in it. A tab holding all of it is past what an ordinary laptop should be asked
  for.
- **Keeping each drawn figure in its example's repository** is the other way. The sizes above are what that would
  store: under a megabyte for most examples, and 30 to 50 MB for the two with detailed maps. No figure was stored, so
  that cost is estimated from the markup, not measured.

**Not decided:** whether a gallery across examples is wanted. If it is, it would be laid out from figures kept with each
example, or as a map simplified for the gallery. Running every example in one tab, as measured, is not the way.

## The charts worked example, run 2026-12-06

**What was run.** A project of 13 workflows, built from the worked examples' own data:

- **Ten harvested** as they are: two from South London, Oswego's epidemic curve, four from MERS, two from syndromic
  surveillance and the Ebola literature search's works each year.
- **Three built** for the forms no runnable example draws, each on a copy of an example's own table with its provenance:
  - a population pyramid of the syndromic surveillance visits;
  - every value through time, the range of each, and a heat map of the same visits by facility and day;
  - two numbers against each other: Nigeria's DTP1 coverage, 2005 against 2024, by LGA.

It was imported into a blank Fieldwork in Chromium, run, and laid out as **Gallery**. The script is `.roads-s.mjs` in the
scratch area, and the project and the script that builds it are kept beside this repository in `charts-example-draft/`,
not published. Map tiles were answered with a blank tile and every other request outside the page was refused: none was
made.

| Measure | Result |
| --- | --- |
| Workflows run | 13 of 13, in 3.8 s |
| Figures in the gallery | 19, every one a chart |
| Requests refused | 0 |
| Page errors | 0 |

**Defects it found, each repaired from a failing test (Chart 0.28.2):**

- The four forms that draw every row reached Notes, every draft and the gallery as the table behind the chart, and their
  note counted "0 bars" (`tests/chart-points.browser.mjs`, `tests/artifact-notes.test.mjs`).
- Every series-together chart and every panel chart was described as bars: "1,050 bars, one per period", and that a
  withheld value and a measured zero are drawn the same way, which a gap no longer is
  (`tests/a-line-is-not-counted-as-bars.test.mjs`).
- A population pyramid's note began its count with a small letter (`tests/artifact-notes.test.mjs`).

**Published 2026-12-06** (the practitioner: *"Let's create the public repo"*) as
[example-charts](https://github.com/digital-twin-ph/example-charts), pinned in `widgets/examples.json`. Its
`scripts/build_project.mjs` takes each workflow from the examples at the commits it names and runs all of them before
writing, in place of the scratch script. Two changes from the run above: Sierra Leone's own heat map (added to that
example the same day) replaces the heat map built on the syndromic visits, so 14 workflows draw the 19 charts; and South
London's comparison chart is labelled by its title, in South London itself. Seen as a gallery in Chromium, Fieldwork
70eaf101: 14 of 14 ran, 19 figures, no page error and no request outside the page, Sierra Leone's line list answered from
its repository at the pinned commit.

**Open, not repaired:**

- ~~**South London's comparison chart is titled "Chart."**~~ Repaired in the example 2026-12-06: it is labelled by its
  title, *Cholera deaths fell where Lambeth moved its intake*.
- **The print in a half-width chart is small.** Each figure's smallest text was measured on screen, as the height of its
  box:

  | Width | Smallest text |
  | --- | --- |
  | Half, 314 px | 3.7 to 7 px in every figure |
  | Full, 640 px | 15 to 16 px in 14 of 19; 12 px in the range of each and the heat map; 10 px in the ranked bars; 7.8 px in the offspring distribution; 7.2 px in the transmission tree |

  A rotated label's box is taller than its print, so the smallest is the measure that counts. Half width is the gallery's
  default. Whether a chart is drawn larger, or laid out full width by default, is the practitioner's decision.

## The gallery reproduced, 2026-12-06

The practitioner, on seeing the charts example: *"It does not look like a gallery. Looks like a publication. And the
charts are repeating."* Then: *"We are supposed to reproduce as much of the Vega-lite gallery and if we can use our
worked example data well and good"*, and *"I did not click draft"*. Chosen with it: all the gallery examples Chart draws
now, the gaps after; the gallery shown on the Notes tab; in 0.218.

**What was built:**

- **[example-charts](https://github.com/digital-twin-ph/example-charts) rebuilt** as one workflow per gallery example,
  named after it: 27 workflows. Each copies a worked example's steps at a pinned commit up to the table the chart needs,
  and adds a step where that table is not yet the gallery example's shape. `sources.json` names the gallery example, the
  worked example, the commit and the steps added. Every workflow ran in the build: 27 of 27.
- **The gallery on the Notes tab.** A project whose one target is Gallery opens Notes on the gallery, with Gallery and
  Notes to switch (`tests/a-gallery-on-the-notes-tab.browser.mjs`, Chromium and WebKit).
- **Import keeps what a project writes towards.** Importing a project file dropped its targets, its publication's parts
  and its plan, so a fetched gallery project opened as a publication. Repaired from a failing test
  (`tests/an-imported-project-keeps-what-it-writes-towards.browser.mjs`). This is the likely cause of what the
  practitioner saw on a fetched example; the exact steps were not reproduced.

**Found:** five gallery examples the inventory marked as drawn after a step need a step Fieldwork does not have (a
group's mean beside each row, a residual, the first *n* by a value, the largest in each group). They are now gaps in the
[inventory](../audits/chart-gallery-inventory.md). Of the 29 left, two are not reproduced for want of data.
Closed in 0.222 (2026-12-09) by Total within groups, which can keep every row with its group's value beside it, and
Select rows, which can keep the first rows by a value: the five are numbers 33 to 37 of example-charts, 45 workflows in
all, every one run in the build. The steps' own records are their manual pages' History.

**Seen** in Chromium, served locally: the project imported, 27 workflows ran, Notes showed Figures 1 to 27, each
captioned with its gallery example's title. Not seen in WebKit or on the published site. Three captions (Figures 6, 8 and
26) read *"one panel for each of its columns"* where a single chart is drawn; repaired in 0.219 from a failing test
(`tests/chart-wide.test.mjs`): one column left of a wide file is drawn as bars, named by that column.

**Each figure named, with its type** (the practitioner, of the gallery on Notes: *"It lacks the name and type of
chart"*). Over each figure, its step's name and the form it is drawn as, as Draw names it (Chart 0.28.4,
`tests/chart-proposals.test.mjs`, `tests/publication.test.mjs`). Naming the 27 found that a form drawing every row drawn
from a case series (the Lasagna Plot's heat map) was named an epidemic curve: the run draws the heat map, and the name
now follows the run. The Inspector's Draw for a chart on a case series listed only the curve, the stacked curve and
series together, so it showed *Epidemic curve* while a heat map was drawn, and applying the dialog unchanged made the
chart a curve again; repaired in 0.219 from a failing test (`tests/draw-names-the-form-drawn.browser.mjs`).

## Marked for the gallery, and picked in it, 2026-12-06

The practitioner, 2026-12-06: *"we can add the gallery option, and when it's checked, marks inputs and outputs that can
be harvested for galleries"*. Then *"That marking of assets should work for both cross-project and within project
gallery"*, and *"During the render for gallery, we should then be able to pick which artifacts we want included,
default is all."* Chosen with it: the marks are shown on the canvas and in the Inspector, and the gallery follows the
write-up, so a figure left out of the write-up is not marked.

**What was built:**

- **Gallery under Writing towards.** It has no parts to fill, so it adds nothing to the outline.
- **The marks.** Each time a workflow runs, the steps whose figure the gallery takes are worked out and kept in the
  project, by workflow (`gallery` in the project file). Taken: a step with a note in the write-up whose figure is a
  chart or a map, and a placed image an input brings in. Nothing is drawn to decide. `figureKindFor` answers from the
  run what `figureFor` would draw, and `tests/gallery-marks.test.mjs` holds the two to the same answer for classic bars,
  a chart drawn as on screen, a map, a table, a two-by-two and a step that published nothing.
- **On the canvas and in the Inspector**, while Gallery is chosen. The Inspector says what is taken, or why not: left
  out of the write-up, or not a chart or a map.
- **Include** on each figure and picture of a gallery draft, all ticked to start. It is kept where a figure's place was
  kept, on its line or left out, so a draft kept before means what it did.

**Tried on South London** (`tests/a-gallery-of-figures.browser.mjs`): no mark before Gallery is chosen; after it, one
mark on the open workflow's canvas for each figure the gallery shows from that workflow, and the marks kept in the
project. A figure unticked is left out and stays out when the draft is drawn again.

**Across projects: not built.** A project's marks now say which of its steps a gallery takes, without running it. A
gallery across projects still needs the figures themselves. Running every example in one tab was measured above at
2.7 GB, so they would be kept with each project or example, which has not been measured.

## Which time a timeline orders by, measured 2026-12-06

There are three kinds of time in the record:

- **When a workflow ran.** Every run's write-up entry has `runAt` (held by `tests/write-up.test.mjs`). It is not in an
  example's bundle, because it is made by running.
- **The period a source represents.** `provenance.represents`, as the person stated it.
- **When events happened.** The dates in the data.

Each example’s bundle was read from its repository: 16 of 16, and the charts example, 17 of 17, when it was pinned, and again when it was rebuilt as the gallery. `tests/kinds-of-time-in-the-examples.test.mjs` holds the
table below to the bundles, so a change in an example fails the test until this table is updated with it.

| Example | Event dates in its bundle | Period represented | Works with a publication date |
| --- | --- | --- | --- |
| MERS-CoV, South Korea, 2015 | 9 columns as ISO dates: `dt_onset`, `dt_report`, `dt_diag`, `dt_death` and five more | 2015 | — |
| Syndromic surveillance, 2026 | `date`, `diagnosis_received` | — | — |
| Oswego, 1940 | `Date of onset` as month/day with no year (*4/18*); `Time of onset` and `Time of meal` on a 12-hour clock | — | — |
| South London, 1854 | none | 1849 and 1854; 1849–1854; 1854; 1855 | — |
| Population models beside a census | not in the bundle: its tables are fetched | 2022 | — |
| Open-access field epidemiology; Ebola in DR Congo | none | — | fetched by the literature search when it runs |
| NYC ozone, Brazil dengue, rulesets, Sierra Leone measles, Manila sea level | not in the bundle: every table is fetched when it runs | — | — |
| Nigeria, Salmonella, Los Angeles, street networks | none | — | — |
| Charts from the worked examples (pinned later the same day) | `dt_onset`, `date` and `diagnosis_received`, from the workflows it takes from MERS and syndromic surveillance; Oswego's `Date of onset` as month/day | 2015 | fetched by the DR Congo Ebola search when it runs |

**What it shows.**

- Run time is the one kind every project has, but it says when the analysis was done, not when anything happened.
- Event dates as ISO dates are carried by only two examples' bundles.
- Oswego's are written the way its 1940 form wrote them, so a timeline by event time would need the year supplied from
  what the data represents. That supplying is the practitioner's step, not Fieldwork's.
- Publication dates exist only after a literature search runs.

**Not decided:** which time a timeline orders by. The table says what each would have to work with. Five examples'
event dates are unknown until their tables are fetched. They were not fetched, because fetching them would be a
download, and none was asked for.

## Two galleries, 2026-12-07

**The purpose is to fill Chart's gaps.** The practitioner, on the count of 27: *"But that is the purpose of this gallery
exercise, to fill Chart output gaps."* The gaps had been set out as a plan beside the gallery; they are its main line.
Closing one is widget evolution, recorded in Chart's manual page History; this experiment records what the gallery
shows of it.

**Two galleries as a Venn diagram.** The practitioner: *"Think of Vega Lite and Fieldwork galleries as like a Venn
diagram - there will be items common to both, there will be fieldwork only and the ones from Vega Lite we do not have in
fieldwork."* Three regions, counted from [the inventory](../audits/chart-gallery-inventory.md) as of 0.219's opening:

| Region | What is in it | Count |
| --- | --- | --- |
| In both | a Vega-Lite example Fieldwork reproduces | 27 reproduced; 2 more Chart draws, waiting for data; the map examples Map draws, once their workflows are built |
| Fieldwork only | Fieldwork's figures the Vega-Lite gallery has no example of | not yet counted |
| Vega-Lite only | the gaps | 112, one by choice (a second axis); 33 interactive examples are counted apart |

A gap closed moves an example from Vega-Lite only to in both, which is how progress is counted. Fieldwork only is not a
gap: it is what public-health work draws that a general chart gallery does not show.

**Maps and networks join the gallery** (the practitioner: *"And let's include some of our maps from worked examples"*;
*"We should also include Network outputs"*). Map draws most of the gallery's map examples, which belong in both once
built from a worked example's map. Network draws on an interactive canvas and has no still figure for the Notes, a
draft or a gallery; it gains one drawn from its two tables, and a gallery mark beside chart, map and picture. The
Vega-Lite gallery has no network example, so Network's figures are Fieldwork only.

**Gaps ranked by evidence.** The practitioner: *"For those in Vega Lite not in Fieldwork we can prioritize which gaps to
add, those that have clearly public health value based on existing evidence."* This replaces an order proposed the same
day by surveillance use, which was a judgement, not evidence. Each Vega-Lite-only example is to carry its evidence, open
and cited, or *none found*; examples with clear evidence are built first, and the rest stay recorded. The evidence,
read the same day from CDC's *Principles of Epidemiology* (Lesson 4), the CDC Field Epidemiology Manual, *The
Epidemiologist R Handbook* and open papers, is in [the inventory](../audits/chart-gallery-inventory.md). About 45 of the
gaps have clear evidence; the strongest is an alert threshold on an epidemic curve. Found with it: the two CDC sources
disagree on pie, grouped and stacked bars, which the Field Epidemiology Manual advises against, and Chart already draws a
stacked epidemic curve. WHO's and ECDC's own guidance was not read: it is in PDFs, each a download not yet asked for.

**First family, in 0.219**, as the evidence leaves it: a line at a stated value or at the mean, with the bars past it
marked (`layer_bar_annotations`, `layer_precipitation_mean`); labelled shaded periods behind any time axis
(`layer_falkensee`); and a moving average and a trend line under the values (`layer_line_rolling_mean_point_raw`,
`layer_line_mean_point_raw`), named in the same Field Epidemiology Manual list as the reference lines. Proposed before
the evidence and set aside by it: each bar's value written on it (`layer_bar_fruit`, none found) and a row's two ends
joined (`layer_ranged_dot`, none found).

**IDSR read, later on 2026-12-07.** The practitioner approved the three downloads; what they add is in
[the inventory](../audits/chart-gallery-inventory.md#idsr-guidance-read-2026-12-07). WHO AFRO's training course asks
for the alert and epidemic thresholds drawn as horizontal lines on the weekly graph, so the first family's line is
taught directly. It also adds a need the CDC sources did not raise: a threshold can change by week (malaria: the median
and third quartile of the past five years), so the line must be able to follow a column, not only a stated value.
Significant events are marked with arrows on the epidemic curve, as dated points rather than periods.

**First family built, 2026-12-07** (Chart 0.29.0, not yet released): a line across the chart at a value, the mean or
the median, the bars above it coloured; labelled periods shaded behind any dated chart; a moving average or the mean
of each week, month or year through the values. Five gallery examples now draw, each a workflow in the charts example
on a worked example's own data: `layer_bar_annotations` and `layer_line_rolling_mean_point_raw` on MERS,
`layer_precipitation_mean` and `layer_falkensee` on the syndromic surveillance example (its seeded outbreak and measles
cluster as the periods), `layer_line_mean_point_raw` on MERS onsets. Found on the way: a layer over a chart whose
labels do not sort as its dates re-sorted the bars (latent; Fieldwork's own labels sort correctly), and a series
legend cut *gastrointestinal* short; both repaired from failing tests. Not built: a threshold that changes by week on
a single chart, which series together already draw as a dashed series.

**More than 100 bars, 2026-12-07.** The practitioner: *"Increase bar limit."* The cap went, and the time to draw was
measured instead: Vega in Node, median of three, daily bars with and without a 7-day moving average. 100 bars took
13 ms; 183 (six months) 9 ms; 365, 14 ms; 1,000, 24 ms; 2,000, 31 ms; 5,000, the most Cases by period makes, 83 ms
(90 ms with the average). Removing the cap uncovered a second one: past about 1,000 bars Vega-Lite overflowed the
stack, because the bars' order was passed as a sort list, which it compiles into one expression as long as the list.
The order now comes from the scale's domain; repaired from a failing test. Not measured: the browser's own drawing
and the page's response with several such charts; and at 5,000 bars in a 560-pixel chart each bar is a tenth of a
pixel wide, which draws but cannot be read bar by bar. Also found on the way, and repaired: under a weekly curve
every label was cut to *Week beginning …*, so the dates could not be read. The date now goes under the bar and
*week beginning* into the axis title once; the tooltip and the table keep the whole label.

**Maps in the gallery, 2026-12-07.** Six of Vega-Lite's map examples are in the charts example as figures 33 to 38,
each a worked example's own map, drawn by Map and not changed: `geo_choropleth` (Nigeria's DTP1 coverage),
`geo_circle` (the MERS hospitals), `geo_layer` (Oswego's church), `geo_rule` (landings across Lake Albert),
`geo_repeat` (Bunia's streets by source) and `geo_line` (the Albert Nile). Run from the Notes tab in Chromium, all 38
workflows ran and the gallery showed 38 figures. Found on the way: **Run workflows** skipped a network built from a
line layer, taking it to be waiting for a download (repaired from a failing test); the census example's Rwanda map,
first choice for `geo_repeat`, cannot be built outside a browser because its raster windows live in the browser's
storage; and at half width a map's legend and source lines print smaller still than a chart's. Bunia's figure also
carries two legends, swatches under its panels and a key of pale dots that do not match them, which is Map's and is
open. Closed in 0.220 (Map 0.55.2, 2026-12-07): the second key was the one every map's figure is given, drawn for a map
of travel times on one frame, with see-through bands, observations and sites; with panels it now gives none, and the
panels' own key no longer names observations, which no panel draws.

**Networks in the gallery, 2026-12-07.** The open-access example's two networks are figures 39 and 40 of the charts
example, Fieldwork's only, as Vega-Lite's gallery has no network: the countries whose authors publish together (195
nodes, 5,130 links) and who writes together in Eurosurveillance (2,472 nodes, 26,007 links). Run from the Notes tab in
Chromium, all 40 workflows ran and the gallery showed 40 figures. Two things stood in the way. Network wrote no note,
so the Notes held nothing for it; it now writes one in Results, as a transmission tree does. And its canvas could not
be printed; it is now also drawn as an SVG from the same two tables, nodes sized by degree as on the canvas, names at
14 px most linked first where one fits (46 of 195 countries, 53 of 2,472 authors). Both repaired from failing tests.
Found on the way: the charts example carried the open-access literature search, 63 MB as text, once for each network,
because its build wrote workflows without the digests Fieldwork gives a held payload when it saves; written through
Fieldwork's own project export with those digests, the search is kept once and the file is 16.5 MB, not 33.1 MB. Not
established: whether a picture of 2,472 nodes at half width says anything a reader can use (its names print smaller
than 14 px there, as a map's do), and the co-authors' picture is 1.5 MB of SVG. Network's Configure…, built the same day at
the practitioner's word (*"Build the configure dialog for network"*), chooses where its note goes, previewed with the
picture.

**A network as a Vega specification, 2026-12-07.** The practitioner: *"Is it possible for network visualization to be
configured like Vega lite with declarative JSON?"*, then, of the answer, *"0.219"*. Vega, not Vega-Lite: Vega-Lite has
no link path and no label placement. Network's figure in the Notes, a draft and a gallery is now drawn from a Vega
specification, which its receipt records with the data named and not copied; the SVG built by hand earlier the same day
is gone, so one specification draws it. With it, two forms Cytoscape does not draw: an adjacency matrix and an arc
diagram, both ordered by connected group, then degree, then name, and both needing no positions. Results keeps
Cytoscape's canvas for nodes and links and draws the other two from the specification. Measured in Chromium, median of
three: the countries (195 nodes, 5,130 links) in 51 ms as nodes and links, 52 ms as a matrix, 68 ms as arcs; the
co-authors (2,472 nodes, 26,007 links) in 208, 171 and 295 ms; their SVGs are 0.9 and 5.0 MB as nodes and links. Vega
places names most linked first where they fit: 47 of 195 countries and 24 of 2,472 authors. Found on the way: Vega's
label placement measures text on a canvas, so outside a browser it places none and prints every name; Vega's own arc
shape bent some links below the line, so each arc is drawn as a half-circle; a name map written into the matrix's
axis expression would have grown with the nodes, so names come from a scale; and Results shrank the figure to its box,
printing 14 px names at about 9, so it now keeps its size and scrolls. Not established: arcs carry no arrow, so a
directed network's direction is read from the matrix or the canvas; two names in the arc diagram can touch.
Both closed in 0.220 (Network 0.2.1, 2026-12-07): each arc ends in an arrow on its target, and the names read downward
under their dots, drawn most linked first where each keeps 4 px from the next. Turning them was the fix because a name
along the line stays at its dot and Vega's label placement only hides one; it let two sit 0.74 px apart at 12 nodes. The co-authors' 5.0 MB was its links, each its own element; drawn as one
path, a network of their size is 1.4 MB, measured on a synthetic network of 2,472 nodes and 26,007 links. The cost:
links that cross no longer darken where they overlap.

## What would close it

**Validated** when three things hold. First, Draft as offers **Gallery** and lays out the charts worked example's
figures, numbered, captioned and each naming its workflow. Second, a browser test fails before that and passes after.
Third, the two other projects above have been laid out and what they showed has been recorded here, with each question
answered or moved to a decision. **Retired** if the practitioner decides, on seeing it, that a gallery is not the
product they meant.

## What this does not establish

That the gallery is the product the practitioner meant. It also does not establish
that static figures are enough. The Notes tab's figures are static, so an interactive chart or map in a gallery would be
a further question, closer to the dashboard and the story map. The story map and the timeline are named here only, not
designed.
