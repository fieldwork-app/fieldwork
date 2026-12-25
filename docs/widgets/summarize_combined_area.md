# Combined area

_Created 2026-10-22 · Updated 2026-12-18_

Takes areas and gives back one area, or takes polygons and gives back one polygons result. It
combines whatever kind it is given, and hands back the same kind.

## What it does

**Given two study areas** — say two adjacent provinces — it carries both outlines through as the
parts of one study area. That area can then be given to everything a study area feeds: the street
network, the facility sources, the clip, the buffer.

**Given a polygons result** — catchments, hulls, buffers — it dissolves the ones that overlap or
touch into single polygons and leaves separate ones separate, in a metric projection you choose.

## What you connect

| port | what it takes |
|---|---|
| `polygons` | a polygons result, to dissolve |
| `area` and `area2` | two study areas, to combine |

Every port is always there. What the widget *yields* follows what you wire: connect areas and the
output is an area; connect polygons and it is a polygons result.

On the polygons path, **Configure…** sets the metric zone and hemisphere the dissolve is computed
in. On the area path there is nothing to set: the outlines are carried through unchanged and
nothing is measured, so the zone governs the polygons path only.

## How to use it

**To combine two study areas.** Add the widget, then connect one study area to `area` and the
other to `area2`. The output becomes an area the moment the first one is wired, so it can be given
to a Street network, a facility source, a clip or a buffer exactly as a single study area would be.
Name it if you want; unnamed, it takes the parts' names joined with a plus.

**To dissolve a polygons result.** Connect it to `polygons`, then open **Configure…** and set the
metric zone and hemisphere for the projection the dissolve is computed in. The preview draws the
one shape the step would leave, beside the settings, and says how many separate pieces it would
make from how many polygons; **Apply** keeps the settings and **Cancel** discards them. Overlapping
and touching polygons become one; separate ones stay separate. After a run, **Result** gives the
count of separate pieces — not a count of polygons, because what the step makes is a single shape
whose pieces are counted inside it.

## What it assumes

**That a touching border should not be dissolved when combining areas.** Two provinces that share
a border come through as two parts, not one welded outline.

**That dissolving IS right for polygons.** A catchment is this application's own construction, not
somebody's record of where a line is, so two that overlap are one reachable region and are merged.

**That the first area's spatial reference is the combination's.**

## What it will not do

- It will not dissolve areas, for the reason above.
- It will not combine an area with a polygons result. They are different kinds and the output
  would have to be one of them.
- It will not reproject. The metric projection on the polygons path is yours to set; the area path
  carries the first part's reference through unchanged.

## What the receipt says

On the area path: `fw:AreaCombination` as the activity, `prov:used` for each part, `fw:partCount`,
and `fw:ringCount` on the geometry — so a reader can see the parts were kept rather than merged.

On the polygons path: `fw:CombinedArea` as the activity, with `fw:partCount`,
`fw:combinedPieceCount`, `fw:partsAreaSquareMetres` and `fw:combinedAreaSquareMetres` — so the
overlap a reader cares about is the difference between two recorded numbers rather than inferred.

## History

### 2026-12-25 · Area follows the outline’s straight edges (0.4.0)

**Changed:** The parts’ area and the combined area are measured on the WGS84 ellipsoid with each edge straight in longitude and latitude, as GeoJSON defines an outline and as the map draws it. Until now each edge was taken as the shortest path over the Earth. On administrative boundaries the two differ by 0.2% or less; on a drawn box several degrees wide, by up to about 1%.

### 2026-12-18 · On the standard Inspector (0.3.0)

**Added:** the standard Inspector — Name, Inputs, Settings, Result, Learn and record — with a
preview of the shape the step would leave drawn beside its settings in a full-window dialog,
applied or cancelled as a draft. The computation is unchanged.

**Fixed:** Result said "Not run yet" of a step that had run, because it read the run's output steps,
which hold Map, Table, Chart and Network alone. It now counts the separate pieces the step made, and
the preview reads the polygon layer on its port rather than those same output steps, so it draws
before a run and when wired straight to a loaded polygon layer. The Settings sentence no longer says
the area path is measured in a UTM zone: that path projects nothing.

### 2026-12-11 · Parts combined in the kernel (0.2.1)

**Changed:** the parts are combined in the kernel, all at once, by the union Buffer point uses.

**Fixed:** a polygon with a coordinate that is not a number is refused by name, where it stopped the kernel; a hole
whose outer ring is too small to be one is dropped with it.

