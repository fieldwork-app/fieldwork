# Compare point sets, from its parts

_Created 2026-11-29 · Updated 2026-11-29_

**Result:** retired 2026-11-30 (`compare_point_sets` 1.0.0). Two of the three things it computed come from Mean center and
Measure distance as they stand. The third, how far each point moved, is now stated by the step that moved them,
`donut_geomask` 0.6.0.

Recommended 2026-11-29; the record below is as written then, with what the retirement did under **Done**.

## Why

The practitioner, 2026-11-28: *"Can't compare point sets be addressed by two mean center widgets plus measure distance
widget?"* The [widget audit](widget_audit.md) had already classed it a **composite**, no residual distinction, its parts
arranged; it is one of the twelve widgets still owing a Validation Lab check; and one example uses it, *John Snow: can the
locations be shared safely?* (`snow-geoprivacy`).

## What it computes, and what does it from parts

Measured on that example: two Mean centers, and Measure distance fed them as points (`tests/compare-by-parts.test.mjs`).

| Compare point sets reports | From parts | Agreement |
| --- | --- | --- |
| How far the mean centre moved: 4.5 m | Measure distance, the original centre against the moved centre | 4.47 m |
| The original centre's nearest pump: Broadwick Street, 19.4 m | Measure distance, the original centre against the pumps | Broadwick Street, 19.35 m |
| The moved centre's nearest pump: Broadwick Street, 14.9 m | Measure distance, the moved centre against the pumps | Broadwick Street, 14.89 m |
| How far a point moved, least, median, most: 50.8, 88.3, 125.2 m | **None.** Measure distance from each original point to the nearest moved point gives a median of **12.3 m** | understated about sevenfold |

**Mean center needed no change.** A step taking points already takes a Mean center as one point named by its step
(`src/core.ts`, the inputs of a step; `portAccepts`), since Comparison map was retired into Map on 2026-11-20
([comparison-map-retired.md](comparison-map-retired.md)). Measure distance reached it through the same path.

**The paired displacement is the residual.** It pairs each moved point with its own original, by position, because the
moved layer deliberately carries nothing that points back. Only the masking step knows both. Measure distance answers a
different question, the nearest other point, and for a masked layer that answer is reassuringly wrong: a person moved
88 m reads as moved 12 m.

## What retiring it would change

| | Now | After |
| --- | --- | --- |
| The centre shift and the nearest pumps | Compare point sets | three Measure distance nodes |
| How far each point moved | Compare point sets | **Move points in a donut**, which moved them, states the band in its own result and receipt |
| Nodes for the comparison in `snow-geoprivacy` | 3 (two Mean centers, Compare) | 5 (two Mean centers, three Measure distance) |
| Widgets owing a Validation Lab check | 12 | 11 |

**The cost is D9's** ([ontology audit](ontology-audit.md)): the comparison takes two more nodes on the canvas, and D9 fails
a change that lengthens a worked example. Against it: three Measure distance nodes each say what they measure, where
Compare point sets said six things under one name that a reader had to open to learn; the displacement moves to where it
is computed; and a widget that a reader could mistake for a privacy check is gone. A saved workflow holding Compare
point sets would open with it replaced by the same five, as Comparison map's did.

## Regime

No deprecation period: nobody outside this project uses it (AGENTS.md, *Retiring a widget*).

## Done, 2026-11-30

The practitioner chose it for PR #14, with the WebKit branch, of the items carried from 0.209.

| | What changed |
| --- | --- |
| The example | Three Measure distance steps on the two Mean centers, stacked by Append rows (three tables) into the table the Map stood beside: 4.5, 19.4 and 14.9 m, as before. Six nodes for the comparison, where the plan above said five: the stack keeps one table. |
| How far each point moved | Move points in a donut states least, median and most in its Result and its receipt (`fw:displacementMinimum`, `fw:displacementMedian`, `fw:displacementMaximum`), measured on the sphere it draws on, so the band lies inside the radii asked for. On Snow's deaths the median is within a metre of the 88.3 m measured in UTM. |
| A saved workflow | Opens with the step rewritten as its parts: the Append rows under its id and label, so what read its table reads theirs; Mean centers made from its point layers where it was given none. |
| The ontology | `fw:PointSetComparison` and `fw:PointComparisonResult` deprecated, with their replacements named. |
| Comparison map | 1.0.1, still retired: 1.0.0 named `src/point-comparison.ts`, which is gone. |

**What was lost, until the ontology fixes of 0.210:** Compare point sets asserted the centre shift and the nearest pumps
as N3 facts. Append rows and Measure distance state no facts (gap 16 of the [ontology audit](ontology-gaps-and-drift-2026-11-29.md)),
so the run's N3 holds the band and the mean centres but not the three distances. The runtime N3 audit now reads a
receipt with no facts as empty rather than failing to parse it; `tests/geoprivacy.test.mjs` asserts the absence.

## Not established

That a practitioner reads the mask's effect from three distance tables and the donut step's band as well as from one
table. That the displacement band belongs in the donut step's result rather than only its receipt; that is decided when
it is moved.

## Checked

`tests/compare-by-parts.test.mjs`, 2026-11-28: on `snow-geoprivacy`, Measure distance agrees with Compare point sets to
the tenth of a metre on the centre shift and both nearest pumps, with the same pump named; and nearest-point distance
from the original to the moved points has a median of 12.3 m against the paired 88.3 m. Unit tests, Node.
