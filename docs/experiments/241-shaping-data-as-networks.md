# 241 · Shaping data as networks

_Created 2026-12-02 · Updated 2026-12-04_

**Status:** asked. Written before any code. The first figure decided 2026-12-03 (a network output widget, with
Cytoscape.js). The three choices once left to the practitioner are options of the step, each stated where it is
used (2026-12-04). In 0.215 (moved from 0.217 on 2026-12-04).

## The question

How can Fieldwork shape any table as a network, its nodes and its links, so that the network is a pair of tables
every other step can count, select, join and chart, and a figure Vega-Lite draws?

The practitioner, 2026-12-02, asked how to extract a network graph from a table, named *"author networks, institution
networks, country networks, citation networks"*, then: *"The experiment should be generic to describe how fieldwork
can shape data as networks for visualization in vega-lite."* The literature is the first use, below; contacts between
cases, referrals between facilities, movements of animals or people, and trade between places are the same shapes.

## What exists (inventory, by input and output)

| What | Holds | As a network |
| --- | --- | --- |
| Transmission chains | one row per case naming its source, followed back into chains | the only step that reads links from a table; its meaning is an outbreak's (generations, offspring), not a network's |
| Transmission tree (Chart output) | a drawing of those chains | a tree with its own layout, by generation |
| Street network | a graph from OpenStreetMap, routed over by Reachable junctions and the isochrone | not from a table; spatial |
| Appraisal summaries, "One row per author of a work" | work, author, orcid, institutions, ror, countries | a membership table: the raw shape of co-authorship, institution and country networks |
| Chart output (`src/chart-vega.ts`) | Vega-Lite 6.4.3 over Vega 6.4.0 | draws marks from tables; no network figure |
| Cytoscape.js (MIT), in the ontology site through OntoInk ([108](108-reactodia-and-the-receipt.md)) | network drawing: layouts, pan and zoom, selecting a node and its neighbours, graph measures | not in Fieldwork |

Nothing gives a network's nodes, links, degrees or connected groups from a table, or draws one.

## What Vega-Lite can and cannot do with a network (read 2026-12-02)

Vega-Lite has no network layout: Vega's force transform, which places nodes by simulated forces, is Vega's alone and
not reachable from a Vega-Lite specification. So in Vega-Lite a network is drawn from tables that already carry what
the marks need:

- **A node-link figure**: a layer of `point` marks from a nodes table with x and y, and a layer of `rule` marks from a
  links table with x, y, x2 and y2 (each end's position joined onto the link). The positions are Fieldwork's to compute.
- **An adjacency matrix**: a `rect` mark with the two ends of each link on the two axes and its weight as the colour.
  It needs no positions, does not tangle at hundreds of nodes, and reads exactly; ordered by connected group or degree
  it shows clusters.
- **A map**, where nodes are places (countries, facilities, districts): nodes at their coordinates and links as lines,
  which is Fieldwork's own map rather than a chart.
- **Arc diagrams and charts of the measures** (degree, strength, group size) are ordinary Vega-Lite over the nodes table.

So the layout, where one is wanted, is computed by Fieldwork, in the Rust kernel, as the kernel owns every other
deterministic computation (docs/audits/kernel-coverage-audit.md): seeded, so the same network gives the same figure,
and its positions kept in the table, so a figure can be checked and redrawn. A force layout's positions mean nothing a
reader can measure, and the figure must say so; a matrix carries no such caveat.

## The shapes a table comes in, and the two tables they become

1. **A link table**: one row per link, a "from" column and a "to" column, with a weight or a date where the table has
   one. Contacts, referrals, citations (a work and a work it cites), movements. Directed or not is declared.
2. **A membership table**: one row per member of a group, a member column and a group column. Two members are linked
   when they share a group, weighted by how many they share: co-authorship (author and work), institutions and
   countries working together, terms appearing in the same paper, people at the same event.

Either becomes the same two tables:

- **links**: one row per pair, its weight, and (from a membership table) how many groups join them;
- **nodes**: one row per node, with its number of groups, its degree, its links' total weight (its strength), its
  connected group and that group's size; and, where a layout is asked for, its x and y.

They are tables, so Total within groups, Select rows, a join to The world's countries for a map, charts and the Notes
use them as they are, and the figure is one more reader of them.

## How a membership table is counted, a choice to state

A group of ten members makes 45 pairs. **Full counting** gives each pair 1 for that group; **fractional counting**
gives each pair a share, so one large group weighs no more than one of two. The two order a network's strongest links
differently, and in bibliometrics the choice is a known one (Perianes-Rodriguez, Waltman and van Eck, Journal of
Informetrics 2016, to be read in an open copy before it is cited, not read yet). The step states which it used.

## How a node is one node

A node is whatever its column holds, compared as text, and the step says how it compared them. For the literature:

- **An author** by ORCID where the source gives one, otherwise by the name as written; the step says how many it joined
  each way, so the network is not read as more exact than it is.
- **An institution** by its ROR identifier, else its name, said the same way; **a country** by its ISO code.

**Counted on the practitioner's own search, 2026-12-02** (bats, mines and miners, 1,380 works, OpenAlex, Europe PMC
and PubMed Central): 1,318 works carry their authors, 4,937 author rows in all. 2,835 (57%) have an ORCID; 3,398
(69%) have an institution with a ROR identifier and a country; 1,539 (31%) have neither. So 43% of author rows would
be joined by name only, and nearly a third of authors would fall out of the institution and country networks: each
network must say how many it left out.

**Citations** need `referenced_works`, which Find literature does not ask OpenAlex for today
(`OPENALEX_SELECT` in `src/literature-query.ts`): the search would keep it, and Appraisal summaries would give a
citations link table, between the review's works or also to the works they cite outside it.

## A shape for it, proposed, not decided

1. **One step that makes a network from any table**: Configure… names the shape (links or membership), the columns, the
   direction, the counting and, where asked, a layout. It gives the nodes or the links, chosen as Appraisal summaries
   chooses its table, or both through two steps. It is general on purpose: the literature, contacts, referrals and
   movements all come through it.
2. **The literature's tables come from what exists**: the authors summary is already a membership table; Appraisal
   summaries gains a citations link table once the search keeps references.
3. **A network output widget**, beside Map output and Chart output, drawn with Cytoscape.js (decided 2026-12-03,
   below): the nodes and links tables as they are, a node's position taken from the nodes table (Cytoscape's preset
   layout), so the same table draws the same figure; pan, zoom, and a node selected with its neighbours; what the
   positions mean stated on it. The nodes and links export as CSV and GraphML, for Cytoscape desktop or Gephi. An
   adjacency matrix in Chart output (Vega-Lite) stays possible later.
4. Whether Transmission chains becomes a reading of the same link table or stays apart, its meaning being an
   outbreak's, is for the admission review.

## Admission review, to be done before any of it is built

The network output widget is admitted against Chart output and Map output (what it does that neither can), and
Cytoscape.js against the checks any library meets: its licence, maintenance, size, keyboard and screen-reader access,
and dark mode. D1 (do practitioners ask for it by name: "network", "contact network", "co-authorship network", "collaboration
network", "citation network"), D2 (what already exists: Transmission chains and the summaries), D11 (what it does that
nothing else does), and the distinctions it carries:

| Distinction | How it would be held |
| --- | --- |
| A link from a shared group is co-appearance, not working together | **limitation**, stated: authors on one paper did not necessarily work together; people at one event did not necessarily meet |
| Two spellings may be one node, one name two people | **run-time check**: how nodes were compared, and how many by each identifier, said |
| Full and fractional counting give different networks | **validation rule**: the counting is a declared setting, never implied |
| A force layout's positions carry no measurable meaning | **limitation**, stated on the figure |
| Cytoscape's layouts start from random positions | **validation rule**: positions computed once, seeded, kept in the nodes table, and drawn as kept |
| A citation network of a review leaves out what it cites outside it | **limitation**, with how many references fell outside |

## Validation it would commit to

The links and node measures against networkx (BSD) in the lab, full and fractional counting both, on a contact table
and on the epidemiology literature example's authors; bibliometrix (R, GPL-3) as a second implementation for the
co-authorship and country networks; a layout checked for being the same on a second run with the same seed. Any
measure the widget shows (degree, connected groups) is computed in the kernel and held to networkx, never taken from
Cytoscape unchecked.

## Options, not decisions

The practitioner, 2026-12-04, of the three choices this section had left to them: *"these could be options."* Each is
a setting of the step that makes the network, chosen by whoever runs it, said in the step's sentence and its receipt,
and never implied:

1. Counting: full or fractional, both offered.
2. Nodes with no identifier (authors without ORCID, institutions without ROR): kept by name and counted apart, or left
   out.
3. Citations: only between the review's works, or also to the works they cite outside it, with how many fell outside.

What each starts as is the step's default, written in its manual, and changes no result unless chosen: still to be
proposed when the step is built.

**Decided:**

- ~~The first figure~~ **Decided 2026-12-03:** *"Yes, to Cytoscape so a network visualization widget will be another
   output one."* Asked first what Vega-Lite and full Vega differ in (Vega has a force layout, Vega-Lite none), then
   *"What about Cytoscape"*.

**The practitioner observation, written before any result:** does a trainee read a country collaboration network of
their topic as a finding about who studies it, and not about where the disease is; and do they read a node-link
drawing's distances as meaning something?

## What this does not establish

That OpenAlex's affiliations and country codes are right for a given work; that ORCID, ROR and country coverage on one
search says much about another; anything about how a layout reads to a trainee, or about networks larger than a few
thousand nodes in a browser tab.
