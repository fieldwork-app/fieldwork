# Network

_Created 2026-12-04 · Updated 2026-12-07_

## What it does

Draws a network from two tables: a **nodes** table with `id`, `x` and `y`, and a **links** table with `source` and
`target`, as **Shape as a network** gives them. Each node is drawn where the nodes table places it and sized by its
degree; each link is drawn between the two nodes it names, with an arrow when the network is directed.

Beside the drawing is a list of the nodes, most linked first. Choosing a node, in the list or the drawing, shows it with
the nodes it is linked to and names them. The list works by keyboard and screen reader; the drawing does not.

The nodes and the links download as CSV, and both together as GraphML, which Cytoscape desktop, Gephi and networkx
read. The CSVs hold every row. The GraphML holds what is drawn: each node once, and no link to a node the nodes table
does not hold.

In the **Notes**, a draft and a gallery, the network is a still picture of the same drawing: each node where the
nodes table places it, sized by its degree, and each link. Names are printed most linked first, wherever one fits
without covering another; a line under the picture says how many are named. Its note says how many nodes and links
were drawn, and goes in the write-up under **Results** unless **Configure…** puts it elsewhere or leaves it out.

It is an output: it **takes two tables** (`nodes` and `links`) and draws them in **Results**. It sits under
**Outputs**.

## How to use it

1. Add two **Shape as a network** steps on the same table, one giving the nodes and one the links.
2. Connect the nodes to the `nodes` port of **Network**, and the links to its `links` port.
3. Run the workflow and open the network in **Results**. Pan by dragging, zoom with the wheel or a pinch.
4. To file its note under another part of the write-up, or leave it out, choose **Configure…** in the Inspector. The
   picture the Notes will show is previewed there.

## What it will not do

- It computes nothing. Degree, connected groups and positions are the nodes table's, as Shape as a network computed
  them.
- A link naming a node the nodes table does not hold is not drawn, and the Result counts it.
- Where a node sits, and how far apart two sit, mean nothing a reader can measure.

## History

### 2026-12-07 · In the Notes and a gallery (0.2.0)

A network wrote no note and had no still picture, so it reached neither the Notes nor a draft nor a gallery. It now
writes its note, in Results unless **Configure…** files it elsewhere, and is drawn as a picture there (experiment 244).
**Configure…** is new with it.

### 2026-12-04 · Added (0.1.0)

Added with **Shape as a network** (experiment 241), drawn with Cytoscape.js.
