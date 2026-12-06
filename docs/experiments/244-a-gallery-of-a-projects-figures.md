# 244 · A gallery of a project's figures

_Created 2026-12-06 · Updated 2026-12-06_

**Status:** tried. A new product of the record in [202](202-one-record-several-products.md), built in 0.218 and tried on
South London (2026-12-06). Not yet tried on the charts worked example or on a project with no figures.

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

**Open from it:**

- **Visual inputs.** The gallery takes a figure only from a note drawn as a chart or a map, so a georeferenced scan
  appears only through a map that shows it. Taking an image input directly is a change to what the gallery selects.
- **A gallery across worked examples** is a different product from a project's gallery. Its figures are drawn from
  runs, so it would mean running every example in one tab, or keeping each drawn figure with its digest in the example's
  repository. Neither is measured, and whether it is wanted is not asked.
- **Which time a timeline orders by:** when a workflow ran, when the events in the data happened, or when a work was
  published. [232](232-terms-looked-up-and-appraised.md) already noted that a publication date is a report date, not an
  onset.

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
