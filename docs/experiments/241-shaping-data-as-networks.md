# 241 · Shaping data as networks

_Created 2026-12-02 · Updated 2026-12-04_

**Status:** tried. Admitted 2026-12-04 (the review below); the step, the figure and the kernel's measures built that day on the 0.215 branch. Lab check 60 agrees with networkx on five Hagelloch networks; the literature example's authors still owed. Written before any code. The first figure decided 2026-12-03 (a network output widget, with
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

**OpenAlex's own IDs, 2026-12-04** (the practitioner: *"Can we assign a UUID also for authors and organizations so
those without ORCIDs and RORs can still be joined with other tables?"*). A UUID minted by Fieldwork would join only
inside Fieldwork, and could not say whether two authors of one name are one person: minted per name, it is the name.
OpenAlex already gives every author and institution it matched an ID of its own, which joins with OpenAlex, with
others' exports and with a later search, and Find literature was dropping it. Measured that day on OpenAlex with the
project's key, on a search broader than the practitioner's (*bats AND (mine OR mines OR miners OR mining)*, the first
5,000 of 33,346 works by relevance; the 1,380-work project was no longer to hand):

| | Rows | OpenAlex ID | ORCID or ROR | OpenAlex ID and no ORCID or ROR |
| --- | --- | --- | --- | --- |
| Authors | 21,989 | 21,125 (96%) | 15,469 ORCID (70%) | 5,726 (26%) |
| Institutions | 24,394 | 24,394 (100%) | 24,394 ROR (100%) | 0 |

So OpenAlex's ID moves about a quarter of author rows from their name to an identifier, and adds nothing for
institutions: every institution OpenAlex names has a ROR. The institution gap is elsewhere: 4,177 author rows (19%)
name no institution, 1,538 of them with an affiliation as written. Only matching that text to ROR would close it, a
separate question. OpenAlex's matching is a judgement, not a fact: 99 names there carry more than one ID.

Done that day: Find literature keeps OpenAlex's ID for each author and institution; Table of appraised works gives
them as `openalex_author` and `openalex_institutions`; the works as JSON lines name an author with no ORCID iD by
OpenAlex's IRI; and Shape as a network takes a second identifier, so an author is compared by ORCID, else by
OpenAlex's ID, else by name, each node saying which column it was compared by and the step how many went each way.
OpenAlex states an author's ORCID with its ID, so within its answers one author is not split between the two. Europe
PMC and PubMed Central give no such ID; their authors stay ORCID or name.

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

## Admission review, 2026-12-04

Written before any code, on the 0.215 branch. Two widgets are proposed; each is answered below.

| | The step | The figure |
| --- | --- | --- |
| Type, title | `shape_table_as_network`, **Shape as a network** | `network_output`, **Network** |
| Group | Summaries | Outputs |
| Inputs | `records:table` | `nodes:table`, `links:table` |
| Output | `table`: the nodes or the links, chosen in Configure…, as Appraisal summaries chooses its table | none |

**D1, what it is.** The step decomposes into a self-join on a group column (Relate a column from another table), a
count of pairs (Total within groups) and a union of rows (Append rows), and still leaves what none of them gives: the
pairs a group makes, their counting (full or fractional), a node's degree and strength, and its connected group. So
it is a **primitive**. The practitioner asks for it by name (2026-12-02: *"author networks, institution networks,
country networks, citation networks"*), so it is **on the palette**. The figure is a presentation: a node-link drawing
with a node selected beside its neighbours, which neither Chart output (no network layout in Vega-Lite, above) nor
Map output (places only) draws. It is a **primitive** presentation, **on the palette** (decided 2026-12-03).

**D2, does it exist under another name?**

| Near match | Why it differs in meaning |
| --- | --- |
| Transmission chains | reads a "from" column, but follows each case back to the case its chain starts with: generations and offspring, one source per case. A network allows many links per node, undirected links and weights, and has no root. Stays apart: its meaning is an outbreak's |
| Chart output's tree | draws one parent per node, by generation; not a network |
| Total within groups | counts rows per key, not pairs within a group |
| Relate a column from another table | joins rows to rows; does not make pairs or measure them |
| Appraisal summaries | gives the authors as a membership table; the step reads it, and does not duplicate it |
| Street network, and the `network` port type | a spatial graph from OpenStreetMap, routed over. **Not this**: the step's tables carry no geometry, and its ports are `table`, so the canvas refuses either in the other's place (D3, hard stop) |

**D3, the distinctions** are the table above, with one added: *a street network is not a network of records*, held as
a **hard stop** by port type. The figure's title, Network, sits in Outputs beside Map, Chart and Table; Street network
sits in Sources, so the two are not offered side by side.

**D4, conditions in their place.** The wrong kind of input is a hard stop (port types). The columns named in
Configure… must exist in the arriving table: a validation rule at the run request, as every column setting is. The
figure needs a nodes table with an `id` and a links table with `source` and `target`, which the step gives: a table
without them is refused at the run, naming the missing column.

**D5, qualifiers on the input.** The shape (links or membership), the columns, the direction, the counting, what to do
with an empty identifier and the layout's seed are declared settings with enumerated values, each said in the step's
sentence and receipt. None is free text.

**D6, the workflow end to end**, on Hagelloch (1861): the cases (present, Point data) → Shape as a network, links from
`case_ID` and `infector` (missing) → the same step giving the nodes (missing) → Network (missing) → the Notes, which
read the step's sentence like any other (present). A second trace, the literature: Find literature → Appraise works →
Appraisal summaries, one row per author of a work (present) → Shape as a network, membership by work (missing) →
Network (missing).

**D7, names.** "Shape as a network" says what is done in the practitioner's own word (*"shape data as networks"*), and
its port carries `records`, not a use. "Network" names the presentation, as Map and Chart do. The figure's ports are
`nodes` and `links`, what they carry.

**D8, evidence on real data.** Hagelloch's 188 cases hold three shapes in one table: `infector` (a link table),
`family_ID` and `class` (membership tables). The literature example's author rows are the second source. Both are
checked against networkx (below); no case is synthetic only.

**D8a, the port cases**, each with a test: a street network refused on `records` and on `nodes`; a table without the
named columns refused at the run; a links table without `source` refused by the figure; an empty identifier kept or
left out as declared, and counted either way.

**D9, effort.** Before: no number of nodes can give a degree, a connected group or a drawing of who is linked to whom.
After: three nodes on Hagelloch (the step twice, the figure once) answer a question that could not be asked.

**D10, an example instantiates it.** Hagelloch gains the network beside its tree; the literature example gains its
co-authorship network when it is next pinned.

**D11, a residual function.** Pairs from shared groups, their counting and the connected groups are done by nothing in
Fieldwork. Admitted.

### Cytoscape.js, against the checks a library meets

| Check | Found | Holds? |
| --- | --- | --- |
| Licence | MIT (npm, 2026-12-04) | yes |
| Maintenance | 3.35.0, published 2026-11-10; the cytoscape organisation on GitHub | yes |
| Size | measured 2026-12-04, installed with the practitioner's leave: 451 KB bundled and minified, 144 KB gzipped (5.8 MB unpacked over 207 files, sources included); its own TypeScript types | yes, loaded only when a Network figure is shown, as a chunk of its own |
| Keyboard and screen reader | draws on a canvas, so a node is not an element a keyboard or screen reader reaches | **no, by itself**: the figure gives a list of nodes beside it, each selectable by keyboard and selecting the same node in the drawing, and the two tables are its text version |
| Dark mode and low vision | colours and sizes come from a stylesheet, so they are Fieldwork's, read from the page's theme; labels at 14 px or more | yes, by Fieldwork's styles |
| Positions | its layouts start at random | positions come from the nodes table (its preset layout), never from Cytoscape's own layouts |

The measures (degree, strength, connected groups) and the layout are computed in the Rust kernel, seeded, as the
kernel owns every other deterministic computation; Cytoscape only draws.

## Validation it would commit to

The links and node measures against networkx (BSD) in the lab, full and fractional counting both, on a contact table
and on the epidemiology literature example's authors; bibliometrix (R, GPL-3) as a second implementation for the
co-authorship and country networks; a layout checked for being the same on a second run with the same seed. Any
measure the widget shows (degree, connected groups) is computed in the kernel and held to networkx, never taken from
Cytoscape unchecked.

## Validation record, 2026-12-04

Lab check 60 (validation-lab PR #3; networkx 3.6, CPython 3.13) rebuilt five networks from Hagelloch's 188 cases out of
the step's own input rows and compared them with the step's nodes and links:

| Network | Links | Connected groups | Largest |
| --- | --- | --- | --- |
| Who infected whom, directed | 184 | 4 | 173 |
| Households, full and fractional | 234 | 69 | 7 |
| Classes, full and fractional | 6,718 | 3 | 90 |

Every link and weight to 1e-9, every node's degree, links in and out, strength and number of groups, and the partition
into connected groups agree. Full counting is held to `bipartite.weighted_projected_graph`, fractional to
`bipartite.collaboration_weighted_projected_graph`. A copy of the fixture with one weight and one degree altered
diverges on both. The fixture's nodes are made with the layout set to none, so positions are not compared; the same
seed giving the same positions is held by tests/network-shape.test.mjs and kernel/src/graph.rs.

**Check 61, 2026-12-04** ([validation-lab PR #5](https://github.com/digital-twin-ph/validation-lab/pull/5)): the
literature example's co-authorship network, 191,818 authorships of 25,634 works, 130,969 authors and 1,253,577 links,
full and fractional, agrees with networkx by digests of every node line and every link line. The OpenAlex recording's
authors (34 by ORCID, 9 by OpenAlex's ID, 6 by name) and institutions (by ROR) agree line by line. It reaches what
Hagelloch could not: 102,134 pairs sharing more than one work, and an author listed twice in a work.

Still owed: bibliometrix as a second implementation.

## Options, not decisions

The practitioner, 2026-12-04, of the three choices this section had left to them: *"these could be options."* Each is
a setting of the step that makes the network, chosen by whoever runs it, said in the step's sentence and its receipt,
and never implied:

1. Counting: full or fractional, both offered.
2. Nodes with no identifier (authors without ORCID, institutions without ROR): kept by name and counted apart, or left
   out.
3. Citations: only between the review's works, or also to the works they cite outside it, with how many fell outside.

What each starts as is the step's default, written in its manual, and changes no result unless chosen. **Proposed and
chosen 2026-12-04** (the practitioner, choosing the proposed default each time): counting starts **full**; a row with
no identifier is **kept by name**, and how many were joined that way is said. The citations default waits until the
search keeps references.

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
