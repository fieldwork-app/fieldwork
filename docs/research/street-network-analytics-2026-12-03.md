# Street network analytics: the methods available for Fieldwork

_Created 2026-12-04 · Updated 2026-12-04_

**Standing of this note.** A survey asked for by the practitioner on 2026-12-03: *"We can include this under
docs/research "street network analytics" - what are the current methods available to us for fieldwork use."*, then
*"We can use OSMNx as a guide to analytics"*. It followed two new sources of street networks (Overture Maps
Transportation and Microsoft's road detections, TODO 0.215) and the finding that Fieldwork has no way to compare two
networks. Nothing is built. Read from open copies only; every arXiv reference below was checked to exist with the title
given. Where a source was not read, or a statement is this note's own reasoning, it says so.

**The finding.** OSMnx (2.2.0) defines the measures of one network, and Fieldwork can reproduce nearly all of them in a
browser tab: they are linear in the size of the graph. Its two cleaning steps, simplification and the merging of nearby
junctions, decide what is counted, and a comparison between sources means nothing unless all of them pass through the
same steps at the same recorded tolerance. OSMnx has nothing for comparing two networks; for that the remote-sensing
literature has buffer completeness and correctness, APLS and TOPO, all feasible at study-area scale. No peer-reviewed
study was found that compares two road datasets by their effect on travel time to care, which is what a Fieldwork worked
example would do.

## What Fieldwork has today

| What | Where |
| --- | --- |
| A directed graph: junctions with longitude and latitude, streets with length in metres | `src/catchments.ts` (`Network`) |
| Shortest paths within a budget, nearest reachable junction | `kernel/src/network.rs` |
| Nearest junction to each point | `nearestNetworkNode`, Snap to street network |
| Isochrones, reachable junctions, the reachable corridor | Network isochrone, Reachable junctions, Reachable corridor |
| Travel time over ground on a friction raster | `kernel/src/travel_time.rs` |
| How much of the study area a network covers | `networkCoverage`, Street network's preview |

None of the measures below is computed. Nothing takes two networks.

## 1. One network, as OSMnx measures it

OSMnx 2.2.0, User Reference (https://osmnx.readthedocs.io/en/stable/user-reference.html) and `stats.py`, `bearing.py`;
Boeing's papers: OSMnx 2017 ([arXiv 1611.01890](https://arxiv.org/abs/1611.01890)), *Urban Spatial Order* 2019
([arXiv 1808.00600](https://arxiv.org/abs/1808.00600)), *Street Network Models and Indicators for Every Urban Area in the
World* 2021 ([arXiv 2009.09106](https://arxiv.org/abs/2009.09106)), *Topological Graph Simplification Solutions to the
Street Intersection Miscount Problem* 2025 ([arXiv 2407.00258](https://arxiv.org/abs/2407.00258)), *Modeling and
Analyzing Urban Networks and Amenities with OSMnx* 2025 ([arXiv 2505.00736](https://arxiv.org/abs/2505.00736)).

**Before anything is counted.**

- **A street is an undirected edge.** OSMnx counts the streets at a junction on an undirected view of the graph. Fieldwork
  holds directed streets, so a two-way street must be counted once. Linear in the edges.
- **Simplification** (`simplify_graph`) removes the points along a street that are not junctions, keeping the curve.
  A point stays where a street ends, where more than two streets meet, or where a one-way meets a two-way. One pass over
  chains of degree two; suited to the kernel.
- **Merging nearby junctions** (`consolidate_intersections`, with a `tolerance` that is a radius). A dual carriageway's
  crossing or a roundabout drawn as several points becomes one junction. Its topological mode keeps a bridge from merging
  with the street beneath it. Without it, the median urban area's intersections are over-counted by 14% (Boeing 2025,
  2407.00258), and the paper recommends no single tolerance. A spatial index, a union of buffers and a union-find; feasible.
  The tolerance used must be recorded with every count.
- **Counting before cutting.** OSMnx counts each junction's streets before the graph is cut to an area, so a junction on
  the edge is not mistaken for a dead end. Fieldwork downloads a margin around the study area and would have to do the same.

| OSMnx function | What it measures | How | Browser |
| --- | --- | --- | --- |
| `stats.basic_stats` | Junctions, streets, total and mean street length, streets per junction, intersections, self-loops, circuity, densities | The functions below together; densities per km² of the area given (length densities in metres per km²) | Yes, linear |
| `stats.intersection_count(min_streets=2)` | Junctions that are not dead ends | From the streets counted at each junction | Yes. The default counts every junction that is not a dead end, not only three-way and larger |
| clean intersection count | Intersections after merging nearby junctions | `consolidate_intersections` at a tolerance | Yes, with the tolerance recorded |
| streets per junction | Dead ends (1), three-way, four-way: the shares | Undirected counts | Yes |
| `stats.circuity_avg` | How much longer streets are than straight lines | Total street length over total straight-line length (a ratio of totals) | Yes, linear. A route's circuity needs origin and destination pairs |
| `bearing.orientation_entropy` | How ordered the street grid is | Bearings in 36 bins of 10°, both directions of each street, Shannon entropy (natural log, at most ln 36 ≈ 3.58) | Yes, linear. Short stubs weigh as much as long streets unless weighted by length |
| `distance.nearest_nodes`, `nearest_edges` | Snapping | Spatial index | Fieldwork has the first |
| `routing.shortest_path`, `add_edge_speeds`, `add_edge_travel_times` | Routes and travel times | Dijkstra; speeds imputed by road class | Fieldwork has Dijkstra; imputed speeds are an assumption to state |
| `truncate.largest_component` | Keeps the largest connected part | Weakly connected by default | Yes, linear |

**Not in OSMnx, and cheap.** The share of length in the largest connected part (union-find, linear): the first sign
of a layer whose lines were never joined at junctions. The classic connectivity indices (β = streets ÷ junctions; α and
γ against a planar graph's maximum), described at
https://transportgeography.org/contents/methods/graph-theory-measures-indices/ (Kansky 1963 itself: no open copy found).

**Not in OSMnx, and costly.** Betweenness and closeness: the 2025 paper sends readers to NetworkX. Exact betweenness by
Brandes' algorithm grows with junctions times streets; above about 100,000 junctions in a tab it is out of reach (this
note's reasoning), and an estimate from sampled sources would be the way. City blocks as faces of the plane graph
(Louf and Barthelemy, *A typology of street patterns*, [arXiv 1410.2094](https://arxiv.org/abs/1410.2094)): feasible,
but bridges break the faces.

## Elevation: should a street network carry it?

Asked by the practitioner, 2026-12-03: *"Also worth noting is do we need to capture the road elevations as part of
street network data"*.

**What OSMnx does** (`osmnx/elevation.py`, read on GitHub main): `add_node_elevations_raster` gives each junction the
height of the DEM cell under it; `add_edge_grades` gives each street its grade, the rise over the run between its two
ends (and `grade_abs`). The grade is taken from the ends alone, so a street over a ridge between two junctions at one
height has a grade of zero.

**What the sources carry.** OpenStreetMap streets carry no height. Overture's segments carry `level_rules`, a stacking
order where 0 is the ground's level, not a height, and road flags `is_bridge` and `is_tunnel` (schema v1.18.0,
`reference/transportation/segment.md` and `types/road_flag.md` in OvertureMaps/docs, read 2026-12-03). Microsoft's lines
carry only a width. So a height would come from a terrain model for all three alike, which keeps a comparison between
them fair.

**What Fieldwork has.** Copernicus DEM read as a timeless surface (experiment 235), the raster engine, and Sample a
raster at points; walking time today assumes a flat 75 metres a minute (`src/network-input-ui.ts`, `src/street-engine.ts`).

**What it would change** (this note's reasoning):

- **Walking time on slopes.** On hilly ground (the Kivu and Ituri highlands) a flat speed makes uphill walks too short
  and downhill ones too long; a slope rule such as Tobler's hiking function would make a street's time depend on its
  direction. The graph is already directed, so each direction can carry its own time.
- **Access cut by water.** A street below a flood or sea level is cut: the sea-level example's question asked of
  roads rather than facilities.
- **Not an attribute to store with the source.** Taken from a terrain model at run time, with that model's name, release
  and vertical datum recorded, as [the terrain note](terrain-models-vertical-datum-2026-11-07.md) asks of every height.

**Pitfalls.** A DEM gives the ground, not the deck: a bridge or a tunnel gets the valley's or the hill's height and a
false grade, so streets tagged as bridges or tunnels (OpenStreetMap's `bridge` and `tunnel` tags, Overture's `is_bridge` and `is_tunnel`) need
their grade taken from their ends' approaches or left out. Copernicus DEM is a surface model, with buildings and trees
in it, so in towns a street's height is partly roofs. A 30 m cell is longer than many town streets, so short streets'
grades are noise.

## 2. Two networks of the same place

OSMnx has no function for this; its 2025 paper compares cities by eye, with orientation roses. Each measure below is
asymmetric and is run both ways, A against B and B against A.

| Method | What it measures | Inputs | Browser | Pitfalls | Open reference |
| --- | --- | --- | --- | --- | --- |
| Buffer completeness and correctness | Share of A's length within a distance of B; of B's within a distance of A; a combined quality | A buffer width | Yes: points along each street every few metres, nearest street from a spatial index | Very sensitive to the width; blind to a broken connection; a dual carriageway against one centre line distorts both | Heipke, Mayer and Wiedemann 1997, [ISPRS](https://www.unibw.de/visual-computing/publikationen-vortraege/publikationen-1/pdf-dateien-publikationen/isprs-1997-xxxii-part3-4w2.pdf/@@download/file/ISPRS-1997-XXXII-part3-4W2.pdf); Wiedemann 2003, [PIA03](https://www.pia.tum.de/isprs/pia03/pub/pia03_s4p2.pdf); Wiedemann and Ebner 2000 (detour factor and connectivity added), [ISPRS](https://www.isprs.org/proceedings/XXXIII/congress/part3/979_XXXIII-part3.pdf). None of the three read for this note: the definitions here are as the survey reported them, to be checked against the papers before use |
| Length by grid cell | Coverage against a reference, cell by cell | A grid | Yes | A length ratio hides misplacement | Neis, Zielstra and Zipf 2012, Germany, [doi:10.3390/fi4010001](https://doi.org/10.3390/fi4010001). Haklay 2010 (London): no open copy found |
| APLS | Whether routes survive: path lengths between matched points compared | Points every 50 m and at junctions, snapped within 4 m; both directions, harmonic mean | All pairs only on small tiles; sampled pairs at study-area scale (this note's reasoning) | Depends on the tile and the spacing. Microsoft's 87.5% and 79.3% are on their test tiles, not on any study area | Van Etten, Lindenbaum and Bacastow, *SpaceNet: A Remote Sensing Dataset and Challenge Series*, [arXiv 1807.01232](https://arxiv.org/abs/1807.01232) |
| TOPO, holes and marbles | Local geometry and connection, as precision and recall | Seeds, a radius, a spacing, a match distance | Yes, bounded searches | Parameter-sensitive | Ahmed, Karagiorgou, Pfoser and Wenk, *A Comparison and Evaluation of Map Construction Algorithms*, [arXiv 1402.5138](https://arxiv.org/abs/1402.5138) |
| Junction matching | Which junctions correspond, how far apart, which have none | A radius, degree and bearing tolerances | Yes | Unmerged dual junctions; Microsoft's lines have no junctions until joined | Lei and Lei 2024, [doi:10.3390/ijgi13010015](https://doi.org/10.3390/ijgi13010015); Hacar and Gökgöz 2019, [IJGI 8(2):81](https://www.mdpi.com/2220-9964/8/2/81/html) (neither read here) |
| Map matching | Which of B's streets lie on A's | Hidden Markov matching of B's lines, densified | Yes, per line | Built for GPS traces | Newson and Krumm 2009, [Microsoft Research](https://microsoft.com/en-us/research/wp-content/uploads/2016/12/map-matching-ACM-GIS-camera-ready.pdf) |
| Graph edit and spectral distances | Abstract structural difference | — | Edit distance is out of reach; spectra on small graphs only | They ignore where the streets are | Wills and Meyer 2020, [doi:10.1371/journal.pone.0228728](https://doi.org/10.1371/journal.pone.0228728) |

**Each source, before it can be compared** (this note's reasoning, from each source's own description): Microsoft's
lines must be joined where they meet, within a tolerance, before components, APLS or routing mean anything; Overture's
segments list their connectors and form a graph as published; OpenStreetMap's ways are split at shared nodes, as
Street network already does.

## 3. What the networks do

| Method | What it measures | Browser | Pitfalls | Open reference |
| --- | --- | --- | --- | --- |
| Isochrones from the same origins | Overlap of the areas reached on each network | Fieldwork has isochrones | The polygon method changes the area | — |
| Population within reach | People within a time of each facility, on each network | Isochrones and Sample a raster over areas | Assumed speeds can outweigh the network's differences | Emilsson 2026 (OpenStreetMap routing, GHS-POP 2025), *Global maps of travel time to emergency and tertiary hospitals*, [arXiv 2609.12696](https://arxiv.org/abs/2609.12696) |
| Travel time to the nearest facility | Per origin, time on A minus time on B; origins reached on one and not the other | One search from all facilities at once, per network | The snap distance to the nearest street matters most where streets are few | — |
| Network against a friction surface | How much the modelling choice moves the answer | Fieldwork has both | A friction surface assumes walking off the road | Weiss et al. 2018, [ORA](https://ora.ox.ac.uk/objects/uuid:e4584ac4-b89c-488a-9f88-57b2fffc1aa8); Ouma et al. 2018, [Southampton ePrints](https://eprints.soton.ac.uk/418052/); Weiss et al. 2020: no open copy found |
| Loss of access when streets are cut | Which streets matter for reaching care | Yes | — | Petricola et al. 2022, Mozambique, [doi:10.1186/s12942-022-00315-2](https://doi.org/10.1186/s12942-022-00315-2) |

The health papers found vary the speeds or the flooded area, not the network. A worked example comparing networks by
their effect on access would be filling a gap, not repeating a study. Related open tooling: the World Bank's GOSTnets
(https://worldbank.github.io/GOSTnets/).

## 4. Analytics on a network for health geography

| Method | What it does | Browser | Open reference |
| --- | --- | --- | --- |
| Two-step floating catchment (2SFCA) | Supply per person within reach of each facility, then summed for each place | Yes: one bounded search per facility | Luo and Wang 2003, [PMC8238135](https://pmc.ncbi.nlm.nih.gov/articles/PMC8238135) |
| Enhanced 2SFCA | The same with weights falling with travel time | Yes | Luo and Qi 2009: no open copy found |
| Closest facility | Nearest facility and its time for every junction | Yes: one search from all facilities | — |
| Location-allocation | Where k new facilities would serve most | Heuristics on hundreds of candidate sites (this note's reasoning) | Not checked |
| Kernel density along streets | Cases per metre of street | Yes; the equal-split continuous kernel is costly where streets branch densely | spatstat.linnet, [densityEqualSplit](https://rdrr.io/cran/spatstat.linnet/man/densityEqualSplit.html); spNetwork, [NKDE vignette](https://archive.linux.duke.edu/cran/web/packages/spNetwork/vignettes/NKDE.html); [arXiv 2309.09303](https://arxiv.org/abs/2309.09303) |
| K-function on a network | Whether cases cluster at a street distance | Thousands of events; 99 simulations still a laptop's work (this note's reasoning) | Baddeley et al. 2021 and Okabe and Yamada 2001: no open copy found |

## For a worked example comparing OpenStreetMap, Overture and Microsoft

This note's judgement, for the practitioner to decide:

1. **The same cleaning for all three:** simplification, then junctions merged at one recorded tolerance. Otherwise the
   comparison partly measures how each source draws a junction.
2. **Each network's measures, OSMnx's, with the share in the largest connected part and the share of dead ends.** Cheap,
   and checkable against OSMnx itself in the validation lab on the same graph.
3. **Buffer completeness and correctness, both ways, at two widths,** so the sensitivity to the width is shown, not hidden.
4. **APLS on sampled pairs,** the measure Microsoft quotes, so the example can test their figures on a study area.
5. **Junctions matched,** to map where the networks differ.
6. **Travel time to the nearest facility and population within reach, on each,** which is the epidemiologist's question.
7. **Orientation entropy and circuity side by side,** as cheap checks.

Left out: graph edit and spectral distances, which ignore where streets are.

## Not established

- The bytes and time to read a study area's Overture segments and connectors (to be measured as Places was).
- Whether Microsoft's lines meet at shared points or must be joined.
- Which tolerance and buffer widths suit the study areas chosen: the papers recommend none in general.
- The orientation-order formula in Boeing 2019 (to be checked in the paper before use).
- The buffer measures' definitions, against Heipke, Mayer and Wiedemann 1997 and Wiedemann 2003 (open, not yet read).
- Whether slope changes walking times enough to matter in a study area, and which slope rule; Tobler 1993 not yet sourced
  as an open copy.
- Brandes 2001, Biagioni and Eriksson 2012 (the original TOPO), Haklay 2010: no open copy verified.
