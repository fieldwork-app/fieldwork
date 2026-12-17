# 108 — Reactodia, and the thing we have never drawn

_Created 2026-10-13 · Updated 2026-12-17_

**Status:** asked

Asked by the practitioner on 2026-10-13, after settling that the VOWL notation
they wanted was already a dropdown in our own ontology site (see the OntoInk
finding below). The question was whether [Reactodia](https://github.com/reactodia/reactodia-workspace)
should be explored too.

## What it is, measured rather than described

| | |
| --- | --- |
| Version | 0.35.2, published 2026-08-08; repository pushed 2026-10-07, not archived |
| Licence | **LGPL-2.1-or-later** |
| Shape | A **React library**, not an application. `npm install @reactodia/workspace`; you build the UI |
| Peer dependencies | React 17, 18 or 19 |
| Dependencies | `n3`, `d3-color`, `clsx`, `file-saver`, `@reactodia/worker-proxy` |
| Backend | **None required.** It parses a local Turtle file in the browser with N3.js; SPARQL is one pluggable data provider among others |
| Scope | Both schema and instance graphs. Expand-on-demand diagramming, which is its distinguishing behaviour |
| Not included | No VOWL notation. No SHACL validation. No OWL reasoning |
| Reach | 36 stars, effectively one maintainer |

## Where it does not fit, and why that is now settled

**Not the ontology site.** `fieldwork-ontology` is MkDocs, and OntoInk — already in
`requirements.txt`, MIT, already configured — renders interactive Cytoscape.js
diagrams with **VOWL, Chowlk and Graffoo style presets**, SHACL validation,
OWL-RL reasoning and inline Turtle editing. All sixteen diagram fences across six
pages already carry the style dropdown; the default is `ontoink` because
`fence.py` hardcodes `selected` and reads no `style` key. So for that job
Reactodia would mean adding a React build pipeline to a Python docs site in order
to get **less** than we already ship — no VOWL, no shapes, no reasoning.

A correction worth recording, because it was the whole reason this question came
up: the argument for adopting WebVOWL rested on our not having VOWL. We did have
it. Nobody had opened the dropdown.

## Where it might fit — the receipt

The run receipt is this project's central artefact. It is what the ontology, the
rulesets, the port types and the provenance work all exist to produce. And it is
presented as **a wall of Turtle in a `<pre>`** — `app.ts:206` sets
`$('#n3-preview').textContent=runEvidenceText()`, and `app.ts:831` concatenates
`result.receipts.map(receiptText)`. Nothing draws it.

That is the gap, and it is the one place the fit is good:

- OntoInk draws the **vocabulary** — the classes and properties, the TBox. A
  receipt is **instance** data, the ABox: this run, these activities, these
  entities, these port types. Reactodia is an instance-graph explorer, which is
  the other half.
- **React is already here.** This was my own wrong assumption earlier in the
  session: Fieldwork declares `react@^19.3.0` and `@xyflow/react`, and
  `src/canvas.tsx` is the node canvas, mounted from `app.ts:40` via
  `mountCanvas`. I had grepped `build/app.js` for "react", found nothing, and
  nearly concluded the dependency was inert — code splitting had put React in a
  shared chunk. So the integration cost is a component, not a framework.
- `n3` is already a devDependency and `rdf-validate-shacl` with it, so parsing a
  receipt client-side needs nothing new.

## What this does not establish

_Two of these were overtaken on 2026-12-17, in the sections at the end: the first
paragraph's framing of graph against text is withdrawn by the practitioner, and
the licence question no longer needs answering. Both are kept as written._

That a graph is the right view of a receipt. A receipt is read to answer "what
produced this number and under which rule", which is a path question, and a
force-directed diagram is not obviously better than text at answering it — our
own `#n3-preview` is at least searchable and copyable. This document records a
fit between a tool and a gap; it does not show that the gap hurts anyone. No
practitioner has yet asked to see a receipt drawn.

It also does not establish that the licence is acceptable. **LGPL-2.1 and
Apache-2.0 are incompatible** in the FSF's reading, because of the Apache patent
clause against the GPLv2 family. The `-or-later` matters: it permits taking the
library under LGPL-3.0, which *is* Apache-2.0 compatible, so the combination is
workable — but that is a deliberate licensing decision about an Apache-2.0
project, not a detail. LGPL §6's relinking obligation also wants the library
separable rather than fused into one bundle, which our esbuild code splitting
happens to give us already.

And it does not establish that a 36-star, single-maintainer library belongs in a
studio that vendors its reasoner and pins most dependencies to exact versions.

## What would close it

_Narrowed on 2026-12-17, in the section below: Reactodia and its licence question
are out of it, because the drawing engine arrived by another road. The paragraph
below is kept as written._

A spike behind a flag: one run of the Old Naledi example, its receipt loaded into
a Reactodia workspace from the same N3 the `<pre>` shows, put in front of a
practitioner beside the text. Close it `validated` if a question they actually
ask is answered faster on the diagram than in the text; close it `retired` if the
text wins, and record that the receipt view is a text problem — in which case
folding, filtering and search in `#n3-preview` is the cheaper answer and should
be the next experiment instead.

Either way the licence question is answered **before** the spike ships, not
after, because an Apache-2.0 project taking an LGPL dependency is a decision the
practitioner makes and not one a spike makes by accident.

## The drawing engine arrived by another road, 2026-12-17

Asked by the practitioner, who wanted to know what had become of this. Nothing
had: the receipt is still a `<pre>`. `src/app.ts` sets `#n3-preview` by
`textContent` in four places — the canvas plans at 2083, `runEvidenceText()` at
2084, the empty-canvas prompt at 2085, and the concatenated receipts at 3583.
There is no `reactodia` in `src/` or in `package.json`. The spike this document
asked for was never run, and the question was never withdrawn either; it simply
sat.

What did happen is that **the engine was acquired for a different reason**.
[241](241-shaping-data-as-networks.md) admitted a network output widget on
2026-12-04 with **Cytoscape.js 3.35.0 (MIT) as a direct dependency**, drawn by
`src/network-figure.ts`. 241's own inventory, written 2026-12-02, listed
Cytoscape as reaching Fieldwork only through the ontology site and "**not in
Fieldwork**" — and cited this experiment for it. Two days later that row was
false. Node-link layout, pan and zoom, selecting a node and its neighbours: all
of it is in the application now, under a licence that needs no decision.

So the Reactodia case has mostly dissolved, and it is worth being exact about
what dissolved and what did not. The case for Reactodia was never that it drew
graphs especially well; it was that we had no way to draw an instance graph at
all. That premise is gone. Everything this document recorded against it — LGPL-2.1
against an Apache-2.0 project, the `-or-later` relicensing move, LGPL §6's
relinking obligation, 36 stars and one maintainer — was the price of acquiring a
drawing engine, and we are not in that market any more. **The licence question
that this document insisted be answered before any spike no longer needs
answering**, which is a cheaper outcome than answering it.

What did not dissolve is the harder half, and it is now the whole of the
question:

- **Parsing a receipt into nodes and links is real work.** `n3` is still a
  **devDependency only** (2.13.8), so nothing in the shipped bundle reads Turtle.
  Reactodia brought its own parse; Cytoscape does not. A receipt reaches a figure
  only through code we would write, turning subjects, predicates and objects into
  the nodes and edges `network-figure.ts` already accepts.
- **A graph may still be the wrong view.** This document's own doubt stands
  untouched: a receipt is read to answer *what produced this number and under
  which rule*, which is a path question, and the `<pre>` is at least searchable
  and copyable. Nothing since 2026-10-13 has shown a practitioner asking to see a
  receipt drawn. **Withdrawn the same day — see below. The doubt was built on a
  contest that the practitioner says is not there.**

**The closing condition is narrowed, not met.** Draw one run's receipt with the
Cytoscape already in the dependency tree, behind a flag, and put it beside the
text. Close `validated` if a question the practitioner actually asks is answered
faster on the figure; close `retired` if the text wins, and record that the
receipt view is a **text** problem — in which case folding, filtering and search
in `#n3-preview` is the cheaper answer and becomes the next experiment. Reactodia
is out of the condition. The status stays **asked** because neither has been
done, and no date is put on it — *"emergence is the object of study here"*
([AGENTS.md](../../AGENTS.md)).

## Two views, each with a purpose, 2026-12-17

The practitioner, on reading the narrowing above: *"A graph and N3 are two
different views of the same thing each with a purpose. The graph view is to help
user understand the shape of the graph that represents the receipt."*

That corrects the framing of this whole document, and the correction is worth
more than the Cytoscape finding above it. **Both views stay, and neither is on
trial.** The N3 is the receipt itself — exact, searchable, copyable, the thing a
reader cites and a reviewer recomputes from. The graph view is not a faster route
to the same answer; it answers a different question, which is **what shape this
receipt has**: how many activities, how deep the chain, where it fans out, what
is attached to what, whether anything is unexpectedly isolated.

So the doubt recorded above is withdrawn. It read "a receipt is read to answer
*what produced this number and under which rule*, which is a path question" — and
then treated that as the whole of what a receipt is read for, which is what made
the graph look like a worse text. Shape is not a path question, and the `<pre>`
is bad at it: a wall of Turtle shows nothing about depth, breadth or isolation
until a person holds the whole of it in their head, which is precisely the labour
a drawing removes.

**The contest is off, and so is the test built on it.** "Close `retired` if the
text wins" was the wrong test, because the text cannot win a comparison it is not
in. Nothing here says the text view needs folding, filtering or search either;
that was proposed as the consolation prize for a loss that cannot happen. If it
is wanted, it is wanted on its own merits.

### What would close it, restated

Draw one run's receipt as a graph with the Cytoscape already in the dependency
tree, beside the N3 rather than instead of it, and put it in front of the
practitioner. Close `validated` if the drawing lets a person see the receipt's
shape — its activities, its depth, where it branches, what stands alone — that
they could not see in the text. Close `retired` only if the drawing turns out not
to show shape either; the text's qualities are not evidence against it.

Still `asked`: nothing is drawn yet. What changed today is the test, not the
state.

## Updates

_Appended, never rewritten. Rows before this table existed are seeded from the commits that
changed this file; a date stamp sweep is not an update._

| Date | What happened |
| --- | --- |
| 2026-10-13 | Record experiment 108: Reactodia, and the thing we have never drawn |
| 2026-12-17 | The drawing engine arrived by another road: Cytoscape.js is a direct dependency since 241, so the closing condition drops Reactodia and its licence question, and narrows to drawing one receipt behind a flag. Still asked |
| 2026-12-17 | The practitioner withdraws the contest between the two views: the N3 is the receipt, the graph view is for seeing its **shape**, and each has its own purpose. The test changes with it — close `validated` if the drawing shows shape the text cannot, not if it answers a question faster. Still asked |
