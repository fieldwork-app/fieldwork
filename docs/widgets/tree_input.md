# Phylogenetic tree

_Created 2026-12-15 · Updated 2026-12-21_

## What it does

It reads an externally inferred phylogenetic tree in **Newick** or **Nextstrain Auspice v2 JSON** format, extracts a tip-level table for downstream analysis, and renders a publication-grade scale-barred SVG phylogram:

- Validates syntax, terminating semicolons, unique tip names, and non-negative branch lengths.
- Distinguishes **rooted** from **unrooted** trees (trifurcations at the root) and **phylograms** (with branch lengths) from **cladograms** (topology only).
- Emits a tip table carrying `tip_id`, `depth` and `parent_support`, with `root_to_tip` as its value, and any tip attributes carried by an Auspice v2 JSON file (such as `num_date`, `country`, or `clade_membership`). These are the columns a step downstream is offered before the first run, so a binding made then is a binding that arrives.
- Draws an accessible vector SVG phylogram with an explicit scale bar and declared branch-length unit, color-blind-safe Okabe-Ito tip coloring when a trait is chosen, and automatic label-density guards for large trees.

It is a source step that **takes no inputs** and **gives a table** (`table`). It sits under **Sources**.

## How to use it

1. Add **Phylogenetic tree** to the canvas and press **Configure…**.
2. Choose a Newick (`.nwk`, `.tree`) or Nextstrain Auspice v2 JSON (`.json`) file, or paste tree text.
3. Declare the branch-length unit (`Substitutions per site`, `Mutations`, or `Years`) and tick **Require a rooted tree** if root-to-tip distances will feed a molecular-clock regression.
4. Optionally choose a tip trait under **Color tips by trait** to color the SVG phylogram.
5. Press **Apply**. Press **Describe source…** to say where the tree came from: its note in the notes and a draft is written from it.
6. Run the workflow.
7. A large tree is shown summarised in its own tab in Results, the notes, the gallery and a draft. Each wedge is a clade: its colours are its tips' groups, in proportion, and the number beside it is its tips.
8. Press **Open the whole tree**, under the summary or in the Inspector's **Result**, to see every tip. Press a small square to collapse its clade, and a wedge to open it.
9. Read a branch's length off the axis above and below the tree. A tree in years whose tips carry dates (`num_date`) is drawn against the calendar.
10. Use **Download tree (SVG)** in the Inspector to save the vector figure, or connect the output table to **Relate a column from another table**, **Regression** (root-to-tip molecular clock), **Chart**, or **Table**.

## What it will not do

- It does not infer maximum-likelihood or Bayesian phylogenetic trees in the browser. Tree reconstruction belongs in dedicated phylogenetics tools (IQ-TREE, FastTree, Augur, BEAST), whose outputs this step imports and audits.
- It does not silently root an unrooted tree or fabricate branch lengths on a cladogram.
- It does not equate branch lengths with direct transmission events; branch lengths measure sequence divergence or modeled time along sampled lineages.

## History

### 2026-12-22 · The summary, and the whole tree on a page of its own (0.2.0)

A large tree is summarised in the notes, the gallery and a draft, its clades collapsed into wedges, and **Open the whole tree** shows every tip in the full window, where clades can be collapsed and opened. An axis gives a branch's length, on the calendar where the tips are dated. The Inspector opens the whole tree instead of drawing it in its column, and **Download tree (SVG)** saves the whole tree. **Configure…** previews a large tree whole. The tree has a tab of its own in **Results**, and, once its source is described, its figure in the notes and a draft; **Describe source…** is new.

### 2026-12-15 · Added (0.1.0)

Reads Newick and Nextstrain Auspice v2 JSON trees into a tip DataTable and renders a scale-barred SVG phylogram with SVG export.
