# Compare point sets, from its parts

_Created 2026-11-29 · Updated 2026-11-29_

**Result:** retirement recommended, not done. Two of the three things `compare_point_sets` 0.3.0 computes come from
Mean center and Measure distance as they stand. The third, how far each point moved, does not, and belongs with the step
that moved them.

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

## Not established

That a practitioner reads the mask's effect from three distance tables and the donut step's band as well as from one
table. That the displacement band belongs in the donut step's result rather than only its receipt; that is decided when
it is moved.

## Checked

`tests/compare-by-parts.test.mjs`, 2026-11-28: on `snow-geoprivacy`, Measure distance agrees with Compare point sets to
the tenth of a metre on the centre shift and both nearest pumps, with the same pump named; and nearest-point distance
from the original to the moved points has a median of 12.3 m against the paired 88.3 m. Unit tests, Node.
