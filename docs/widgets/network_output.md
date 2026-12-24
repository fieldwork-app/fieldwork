# Network

_Created 2026-12-04 · Updated 2026-12-20_

## What it does

Draws a network from two tables: a **nodes** table with `id`, `x` and `y`, and a **links** table with `source` and
`target`, as **Shape as a network** gives them. Each node is drawn where the nodes table places it and sized by its
degree; each link is drawn between the two nodes it names, with an arrow when the network is directed.

Beside the drawing is a list of the nodes, most linked first. Choosing a node, in the list or the drawing, shows it with
the nodes it is linked to and names them. The list works by keyboard and screen reader; the drawing does not.

The nodes and the links download as CSV, and both together as GraphML, which Cytoscape desktop, Gephi and networkx
read. The CSVs hold every row. The GraphML holds what is drawn: each node once, and no link to a node the nodes table
does not hold.

In **Configure…** it is drawn as one of three forms:

- **Nodes and links**, each node where the nodes table places it, sized by its degree, with an arrow on a directed link.
  This is the form drawn on the canvas in Results.
- **An adjacency matrix**, a cell for each link, its source on the row and its target in the column, shaded by weight
  where the weights differ. It needs no positions and does not tangle.
- **An arc diagram**, the nodes along a line and each link a half-circle above it.

In the matrix and the arc diagram the nodes are ordered by connected group, largest first, then by degree, then by
name, and the nodes table needs no `x` or `y`. Both are drawn in Results in place of the canvas, beside the same list
and downloads. Their note says how the nodes are ordered rather than where they sit. A nodes table without `x` and `y`
cannot be drawn as nodes and links: **Configure…** says so in place of the preview, and a run stops with the same words.
A gallery names the form drawn.

In the **Notes**, a draft and a gallery, the network is drawn in the chosen form from a Vega specification, and the
receipt records that specification, its data named rather than copied. Names are printed at 14 px, most linked first,
wherever one fits without covering a node or another name. Its note says how many nodes and links were drawn, and goes
in the write-up under **Results** unless **Configure…** puts it elsewhere or leaves it out.

It is an output: it **takes two tables** (`nodes` and `links`) and draws them in **Results**. It sits under
**Outputs**.

## How to use it

1. Add two **Shape as a network** steps on the same table, one giving the nodes and one the links.
2. Connect the nodes to the `nodes` port of **Network**, and the links to its `links` port.
3. Run the workflow and open the network in **Results**. Pan by dragging, zoom with the wheel or a pinch.
4. To draw it as a matrix or an arc diagram, or to file its note under another part of the write-up or leave it out,
   choose **Configure…** in the Inspector. The figure the Notes will show is previewed there.

## What it will not do

- It computes nothing. Degree, connected groups and positions are the nodes table's, as Shape as a network computed
  them.
- A link naming a node the nodes table does not hold is not drawn, and the Result counts it.
- Where a node sits, and how far apart two sit, mean nothing a reader can measure.

## History

### 2026-12-23 · A long title wraps (0.3.1)

**Fixed:** a title wider than the figure is broken onto as many lines as it needs, every word kept. It was kept on one
line, which made the whole figure wider than its place, so it was shown smaller and its names were too small to read.

### 2026-12-20 · Names that read, at the width shown (0.3.0)

A network is drawn for the width it is shown at, and its names keep a little space between them.

### 2026-12-12 · The preview named for a screen reader (0.2.2)

**Fixed:** the network's picture, in **Configure…**, in Results and in a note, is one image, named by the step's label
(*Network* in Results). Each of its marks had been an image without a name, which a screen reader announced one by
one.

### 2026-12-07 · Arrows and names in the arc diagram, a smaller picture (0.2.1)

An arc diagram of a directed network had no arrows, so which way a link ran could be read only from the matrix or the
canvas. Each arc now ends in an arrow on its target. Its names ran along the line and two could touch; they now read
downward under their dots, the most linked first, each at least 4 px from the next. Nodes and links draws all its
links as one path, so a network with 26,007 links is a picture of 1.4 MB where it was 5.2; links that cross no longer
darken where they overlap.

### 2026-12-07 · In the Notes and a gallery (0.2.0)

A network wrote no note and had no still picture, so it reached neither the Notes nor a draft nor a gallery. It now
writes its note, in Results unless **Configure…** files it elsewhere, and is drawn there from a Vega specification
the receipt records (experiment 244). **Configure…** is new with it, and with it two more forms: an adjacency matrix and
an arc diagram. In review before release, the matrix and the arc diagram were found to describe their nodes as placed
and sized by degree; they now say how they order them, and the receipt records the form.

### 2026-12-04 · Added (0.1.0)

Added with **Shape as a network** (experiment 241), drawn with Cytoscape.js.
