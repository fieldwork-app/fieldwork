# Measure distance

_Created 2026-11-09 · Updated 2026-12-21_

**For each point, the nearest of a set of candidates, and how far it is**: in a straight line, or along the streets of
a connected street network. Each facility's nearest tide gauge; each sampled location's nearest clinic; the route from a
point in Juba to a point in Bunia.

## What it does

It measures the straight-line distance from every point to every candidate and keeps the nearest, as a geodesic on the
WGS84 ellipsoid. It gives one row per point: the point, its nearest candidate, and the distance.

With **Every candidate** chosen in **Which candidate**, it keeps them all: one row for each point and candidate, in the
order the layers list them, with columns **point**, **candidate** and the distance. The result is then a table, and
grows as points times candidates; the Preview says how many rows before it runs. A table holds at most 250,000 rows, so
past that the step stops and says how many pairs there would be. Connect the original points and the
points **Move points in a donut** moved, and a **Chart** heat map of it is a displacement matrix.

With a street network connected, the distance follows the streets in three legs, the
[route distance legs](../glossary.md#route-distance-legs):

| Leg | From | To |
| --- | --- | --- |
| **D1** | the point | its nearest junction, in a straight line |
| **D2** | that junction | the candidate's nearest junction, along the streets, the shortest way |
| **D3** | that junction | the candidate, in a straight line |

The nearest candidate is the one with the least D1 + D2 + D3. Each row keeps its route, which a **Map** draws as a
thick line over the street network.

## What you connect

- **Points to measure from**: any point layer.
- **Candidates, the nearest of which is found**: any point layer.
- **Street network**, optional: a **Street network** step. Connected, the distance is along its streets.

Its result can go to a **Map**'s lines input: the routes along the streets, or a straight line from each point to its
nearest candidate.

A step that reads a table, such as **Relate**, **Select rows** or **Table**, reads the result as a table with these
columns, one row for each point:

| Column | Holds |
| --- | --- |
| `point_id` | The point |
| `nearest_id` | Its nearest candidate |
| `nearest_<attribute>` | Each of that candidate's own attributes: `nearest_name`, `nearest_site_id` |
| `distance` | The distance, in the unit chosen |
| `d1`, `d2`, `d3` | With a street network: the three legs, in the unit chosen |
| `minutes` | With a street network and a speed: the distance at that speed. In a straight line with a stated time: that time, or the distance at the stated speed |
| `minutes_low`, `minutes_high` | With a stated time that has a low and a high: the minutes at each |
| `d2_minutes` | With a street network read from an extract for driving: the time along the streets, at each road's speed |
| `d2_at_posted_speed` | With `d2_minutes`: how much of `d2` was timed at a speed posted on the road, in the unit chosen |

So **Relate** can bring a value that belongs to the candidate onto each point: the sea-level example matches
`nearest_site_id` to the projections' `site_id`.

## How to use it

The step's panel holds its **Label**, its two inputs, one sentence saying what it measures, and **Configure…**:

| Setting | What it decides |
| --- | --- |
| **Distances in** | kilometres or metres |
| **Speed, km an hour** | With a street network: one speed for the whole route, for the minutes. Empty gives distances only |
| **Speeds for D2’s time** | Along a driving network read from an extract: **The street engine’s speeds**, or **Speeds set here, by road class**, one box a class, filled with the engine's speed. A road with a speed posted on it keeps that speed |
| **Time for each line** | In a straight line: **No time**, **At a stated speed** (km an hour) or **A stated time** (minutes), each with a **Central** figure, an optional **Low** and **High**, and **Where the figure comes from** |
| **Eligible candidates** | Conditions on a candidate's own attribute: its value is, or is not, one of those you list. A candidate without the attribute does not match |
| **Which candidate** | **The nearest**, or **The one each point names**: a column of the points (**The point names it in**) matched to a column of the candidates (**The candidate’s name is in**) |

**Measuring each point to the candidate it names.** Pins for journeys carry a `pair` and a `role`; **Select rows**
splits them into origins and destinations; choose **The one each point names**, with `pair` in both columns, and each
origin is measured to its own destination, in a straight line or along the streets. A point whose column is empty, or
names a value no candidate has, keeps its row with no distance and the reason. A point naming two or more candidates is
measured to the nearer, and the method says how many points did.

**Timing a flight or a crossing by boat.** A leg with no streets has no road to time. Choose **A stated time** or **At
a stated speed**, give the central figure, the low and the high where your sources give a range, and where the figure
comes from. The step's sentence and the run's method name the figures and the source.

**Changing the speeds a road is driven at.** Along a driving network, `d2_minutes` uses the speed posted on each road
where OpenStreetMap has one, otherwise the street engine's speed for its class. To use your own, choose **Speeds set
here, by road class** and change the classes you know better. The Result lists the speeds used, each one you set marked
*(set here)*. Traffic signals add 2 seconds each. Private roads, rest areas and service areas are driven.

## What it will not do

- **Without a street network it will not follow roads or water.** A straight-line distance is not a travel distance.
- **It will not time the straight legs by road.** `d2_minutes` covers `d2` only; `d1` and `d3` have no road. The
  `minutes` are the whole distance at the one speed you set.
- **It will not time a network that has no times.** A walking network, a downloaded one, or one saved before
  2026-12-13 gives no `d2_minutes`: read the network again from its extract, for driving.
- **It will not draw a street's bends where the network has none.** A route is drawn from junction to junction. A network
  read with the chains between junctions collapsed keeps only the junctions, so a long rural road is drawn straight.
- **It will not say a point belongs to its nearest candidate.** Nearest is a fact about distance; what it means is yours
  to state.
- **A point with no location keeps its row**, with no nearest candidate and no distance, so it is counted.

## Where it is used

The sea-level example (each facility's nearest tide gauge).

**Street networks: three sources, and routes across a border**: the distance and time by road from Bunia's general hospital to Goma's, and from Juba's teaching
hospital across the border to Bunia's.

## History

### 2026-12-22 · A name the layer already numbered keeps it (0.15.3)

A repeated name is numbered after its first bearer, and the number was chosen by how often the raw name had been seen,
which says nothing about what was already written out: a layer holding "Clinic", "Clinic" and "Clinic (2)" gave
"Clinic (2)" to two of them, which is the same refusal the numbering was added to prevent. The names the layer gives
are claimed first, all of them, and only the repeats are numbered into what is left, so the feature actually called
"Clinic (2)" keeps that name.

### 2026-12-21 · Each pair on its own row (0.15.2)

Every point to every candidate names each row for its point and each column for its candidate. Two points called the
same thing are numbered after the first -- `Health Post`, `Health Post (2)` -- and a point with no name is its position,
`Point 3`. Before this, two points of the same name, or two with no name at all, keyed the same row twice and Chart
refused the table.

### 2026-12-21 · Named by the shared form (0.15.1)

**Changed:** the panel's **Label** is the shared form with its **Apply label** button. It had been a plain field of
this widget's own that took the name when the field lost focus and had no button at all. An empty name is now
refused in the same words as everywhere else, and typing a name still saves it without pressing the button.

### 2026-12-20 · Every candidate holds at most 250,000 rows (0.15.0)

Past the table limit, **Every candidate** stops before measuring and says how many pairs there would be.

### 2026-12-20 · Every candidate, one row a pair (0.14.0)

**Which candidate** offers **Every candidate**: each point measured to all of them, in a straight line, as a table.

### 2026-12-14 · Stated times and speeds are checked (0.13.0)

**Fixed:** a stated time out of order, at 0 or infinite, and a speed set that is not a speed above 0, are said before
the step runs. On a network with no driving times, a point and its candidate at one junction get no `d2_minutes`.

### 2026-12-13 · The time along the streets, and a stated time (0.13.0)

**Added:** in a straight line, **Time for each line** takes a stated speed or time, with a range and its source, and
gives `minutes`, with `minutes_low` and `minutes_high` for a range.

**Added:** along a street network read from an extract for driving, `d2_minutes` is the time along the streets. Each
road is timed at the speed for its class, or at the speed posted on it where OpenStreetMap has one, on the same roads
`d2` is measured along. `d2_at_posted_speed` says how much of `d2` used a posted speed. The step's panel names the
speeds.

**Fixed:** each traffic signal on the route adds 2 seconds to `d2_minutes`, as the step's panel says. Before, signals
added nothing.

**Added:** **Speeds for D2's time** in Configure…, along a driving network: the street engine's speeds first, or a
speed you set for each road class. A road with a speed posted on it keeps that speed either way. The Result names the
speeds used and marks the ones you set.

### 2026-12-11 · The nearest is found in the kernel (0.12.2)

The nearest candidate is found by the kernel, about thirteen times faster for thousands of points. The candidate and the distance are the same.

**Fixed:** a candidate whose position is not a number is never the nearest; it had been, at NaN km, when it came first.

### 2026-12-11 · Snapped locations named as such (0.12.1)

**Fixed:** locations that Snap to network moved are called *locations moved to the network* in the result's count
and the map's note, not *input locations*.

### 2026-12-10 · Each line carries its point's attributes (0.12.0)

**Added:** each line, along the streets or straight, carries the attributes of the point it starts from, named as its
table names them: `point_pair`, `point_by`. A Map's line layer and a story map can then order the lines and say what
each one is. The line's own name, `point_id`, `nearest_id` and distance are kept as they were.

**Fixed (PR #42 review, 2026-12-11):** Within one run, work on a street network is kept while the run turns to another
network and back, as the DRC example's three street sources do; it was done again each time.

### 2026-12-05 · Each point to the candidate it names (0.11.0)

**Which candidate** in **Configure…**: the nearest, or the one each point names, a column of the points matched to a
column of the candidates, in a straight line and along the streets.

Its table is one row for each point, keyed by `point_id`.

### 2026-12-05 · Along the streets, points join the largest part (0.10.0)

Along the streets, each point and each candidate joins the nearest junction on the street network's largest
connected part, as OSMnx does, so a point beside a cut-off stub is routed over the streets that go on.

### 2026-12-04 · Along the streets, with the route (0.9.0)

A street network can be connected. The distance is then D1 + D2 + D3, the route is kept, and a Map draws it over the
network, with its distance and travel time. No UTM zone is chosen, so a route can cross zones as well as borders.

### 2026-11-28 · The Preview draws each point to its nearest candidate (0.8.0)

**Configure…**'s Preview draws a line from each point to the candidate it would be measured to, the candidates the
conditions keep strong and the others faint, so a condition is seen moving the lines. It had given only the counts
and distances.

### 2026-11-26 · Its code out of app.ts (0.7.1)

The Inspector, its sentence and Configure… moved into `src/distance-ui.ts`. Nothing they show or do changed.

### 2026-11-25 · The Preview counts the candidates a condition keeps (0.7.0)

The Preview now runs this step's own search, so the eligible count moves as a condition is typed, beside the nearest, median and
furthest distance. Points left with no distance are counted: a condition that keeps nothing leaves every point without
one, which a table of distances shows only as a column of gaps.
