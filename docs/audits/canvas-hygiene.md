# Canvas hygiene: when a canvas is hard to read

_Created 2026-12-12 · Updated 2026-12-12_

**Status:** first measurement. The practitioner, 2026-12-12: *"The canvas reading should generally go left to right from
input to process then outputs so scanning the canvas has that mental model in mind. We should also perhaps at this point
begin to practice canvas hygiene. Ask - when is a canvas cognitively overwhelming? Perhaps there is research on this
already."*

## What the research says

Read from open copies where they exist; a gap is named where only a closed copy was found.

| Finding | Kind | Source |
| --- | --- | --- |
| Edge crossings are the drawing property that most affects reading a graph | Empirical, lab | Purchase 1997; closed copy only ([doi](https://doi.org/10.1007/3-540-63938-1_67)), abstract read |
| Crossings on the path being followed matter, more than the total; so do path length and how straight a path runs through each node | Empirical, lab | Ware, Purchase, Colpoys and McGill 2002 ([abstract](https://research.monash.edu/en/publications/cognitive-measurements-of-graph-aesthetics/)) |
| Crossings at small angles slow following a path; near 90° they do little harm | Empirical, 16 people, preliminary | Huang ([arXiv 0810.4431](https://arxiv.org/abs/0810.4431)) |
| More than half the answers were wrong or unsure past 50 nodes at 6 edges a node, 75 at 4, 100 at 2 | Empirical, 22 people, one task, static drawings | Yoghourdjian et al. 2020 ([arXiv 2008.07944](https://arxiv.org/abs/2008.07944)) |
| The often-quoted limits (about 200 nodes; the "Deutsch limit" of about 50 on a screen) were never tested | Survey of 152 studies; folklore | Yoghourdjian et al. 2018 ([arXiv 1809.00270](https://arxiv.org/abs/1809.00270)) |
| Working-memory limits (7±2, about 4 chunks) are real, but nobody has shown they set a number of steps per canvas | Folklore when applied to diagrams | [Miller](http://psychclassics.yorku.ca/Miller/), [Cowan](https://pmc.ncbi.nlm.nih.gov/articles/PMC2864034/) |
| Box-and-wire notations take space (diffuseness); collapsing steps into groups hides connections (hidden dependencies); placement carries meaning experts read and novices misread | Framework, not measurement | Green and Blackwell's Cognitive Dimensions ([tutorial](https://www.cl.cam.ac.uk/~afb21/CognitiveDimensions/CDtutorial.pdf)) |
| A consistent direction matters more than which direction; no tested reason for left to right specifically | Empirical, 44 students, weak | Figl and Strembeck 2015 ([GI](https://dl.gi.de/items/5cd2a94f-a6c5-4a14-ab85-779e2ecada3e/full)) |
| Signals flow left to right, feedback right to left, parallel blocks stacked; checked automatically | Industry guideline | MathWorks MAB db_0141 ([page](https://ch.mathworks.com/help/simulink/mdl_gd/maab/db_0141signalflowinsimulinkmodels.html)) |

Moody's *Physics of Notations* (2009, complexity management and cognitive integration) is closed
([IEEE](https://ieeexplore.ieee.org/document/5353439)); only summaries were read, so nothing here rests on it.

A layered layout (Sugiyama's method) puts steps in left-to-right columns and orders each column to reduce crossings. React
Flow leaves layout to libraries and names dagre (MIT) and elkjs (EPL-2.0) among them
([its page](https://reactflow.dev/learn/layouting/layouting)).

## Fieldwork's workflows, measured

The worked examples' 137 workflows, from their project files, positions as authored and as **Tidy** lays them out
(`columnOf` and `tidyLayout` in `src/layout.ts`). Median 6 steps, largest 42 (sea-level rise in the Philippines).

| Measure | As authored | Tidied, before 2026-12-12 | Tidied, outputs on the right | And crossings reduced |
| --- | --- | --- | --- | --- |
| Connections running right to left | 55, in 55 workflows | 0 | 0 | 0 |
| Outputs left of a processing step | 107 of 248, in 71 | 54, in 19 | 0 | 0 |
| Inputs right of a processing step | 5, in 5 | 0 | 0 | 0 |
| Connection crossings | 431, in 48 | 360, in 39 | 473, in 37 | 249, in 23 |

Putting outputs on the right made the reading direction hold everywhere and **raised crossings by 113**: an output fed
early now has a long wire across the steps between. **Crossing reduction, the same day** (the practitioner: *"Yes to
crossing reduction"*): each column ordered by the mean height of the steps it connects to, sweeping right and left (the
barycentre method of layered layout), then neighbours swapped where that crosses less; the order with fewest crossings
kept, and the arrangement already made where nothing is gained (`fewerCrossings` in `src/layout.ts`). 473 to 249. The
largest workflows still carry most: 105 on the sea-level workflow of 42 steps, 42 on each population-model workflow of
35. Its time, Node, the same Mac, made-up workflows of two connections a step: 42 steps 60 ms, 100 steps 0.8 s, 200
steps 2.9 s. Eight passes a restart gave the same 249 at five times the time; two are kept.

**The practitioner's observation, 2026-12-12:** *"We should also probably separate Manila and Surigao in that large
workflow as two workflows. Too many widgets can be cognitive overload."* Done the same day in the example (0c0005e): one
workflow for each city, the shift to the AR6 baseline entered as the fourth workflow's number rather than worked out again.
Tidied, the 42 steps, 59 connections and 89 crossings became two workflows of 22 steps, 28 connections and 8 crossings
each (measured with `tidyLayout` and `crossings`, Node, on both bundles). The largest worked-example workflow is now 35
steps, the population models'. A person reading one canvas is the evidence here; the studies give no size at which it fails.

By Yoghourdjian's figures no worked example is near where reading broke down (42 steps at 1.4 connections a step), but
those figures come from static drawings and one task, so they say little about a canvas a person can zoom and click.

## Candidate checks

Recorded and reported, never used to refuse a workflow.

| Check | Evidence |
| --- | --- |
| Connection crossings, and those at small angles | Moderate |
| Connections running right to left | Guideline; the practitioner's reading order |
| Outputs left of a processing step | The practitioner's reading order |
| Wires passing under a step; steps on top of one another | Plain failure (piles laid out on opening, 0.228) |
| Steps and connections per view at a readable zoom (text at 14 px) | Weak; a count, not a limit |
| Connections per step | Moderate, as it lowers the size at which reading fails |

## What this does not establish

- That any of these measures predicts how a practitioner reads a Fieldwork canvas: the studies are of students and
  computer scientists, static drawings and single tasks. Not observed here.
- Crossings are counted between straight lines centre to centre, not the drawn curves from port to port.
- The workflows people build themselves are not measured; only the worked examples.
