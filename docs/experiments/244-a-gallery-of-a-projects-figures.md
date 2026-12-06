# 244 · A gallery of a project's figures

_Created 2026-12-06 · Updated 2026-12-06_

**Status:** asked. A design for a new product of the record in [202](202-one-record-several-products.md), not yet built.
Planned for 0.218, with the charts worked example shown through it.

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
