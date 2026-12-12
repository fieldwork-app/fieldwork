# Snap to network

_Created 2026-10-14 · Updated 2026-12-11_

**A process widget.** It finds the nearest junction of a street network to each of your sites,
so that steps which travel along streets have somewhere to start.

## What it does

A route has to begin on the street network. Your sites almost never sit exactly on a
junction — a pump is in a yard, a clinic is set back from the road — so this widget finds the
nearest junction to each one. Each site stays where it is and carries the junction it joins (`networkNodeId`). The
junction is on the network's **largest connected part**, the part with the most junctions, as OSMnx does: a site beside
a short piece of street that joins nothing else joins the streets that go on, and the notes say how far the nearer
junction was.

It also records **how far each site is from its junction** (`snapDistanceM`), which is the number to watch.

## What you connect

| Connect | What it needs |
| --- | --- |
| your sites | the points to join to the network |
| a street network | from the **Street network** widget |

Out come the same sites, where they were, each carrying its junction and the distance to it. Feed them to
**Reachable junctions**, which can also find the junctions itself.

## How to use it

1. **Add it** from the palette, under Catchments.
2. **Connect your sites and a street network.**
3. **Choose Configure…** and set the snap limit — how far a site may be from the network before the result says so —
   and the UTM zone it measures in. The Preview shows how far the sites are from their junctions.
4. **Run the workflow**, then read the snap distances in the output or the Inspector.

## Worked examples that use it

None. The John Snow walking catchments were listed here until 2026-12-12; they do not use this widget.

## What it will not do

- **It will not drop a site that is far from the network.** A site past the snap limit still
  joins its nearest junction and is **marked**: its first leg crosses ground no street
  covers. The widget glows red on the canvas and the Inspector lists each one with its
  distance. The limit decides whether the result says so, not whether the site is in it.
- **It will not tell you the distance to the junction is acceptable.** A site 200 m from its junction starts every
  route 200 m from the street. Reachable junctions charges that distance; a step that reads only the junction does
  not. Check the snap distance every time.

When sites are marked, you have three honest options: raise the limit, extend the street
network where it stops short, or accept the list and say so in what you publish.

## Checking it yourself

The lab's [snapping notebook](https://digital-twin-ph.github.io/validation-lab/lab/index.html?path=19-snap-vs-pyproj.ipynb)
checks the junction choice against pyproj and measures each displacement against a five-minute
walking budget.

## History

### 2026-12-12 · Sites stay where they are (0.4.0)

**Changed:** each site keeps its own position and carries the junction it joins, where it was moved onto the junction
before. `siteLongitude` and `siteLatitude`, which held the site's position on a moved point, are gone.

### 2026-12-11 · Moved points are marked as moved (0.3.1)

**Fixed:** points moved to junctions are marked as moved to the network. They were marked as the input points.

### 2026-12-05 · Sites join the largest part, on the standard Inspector (0.3.0)

Each site moves to the nearest junction on the street network's largest connected part, as OSMnx does. The notes name
any site that passed a nearer junction on a part cut off from it. The step has the standard Inspector: one sentence,
Configure… with the snap limit and the UTM zone, a Preview, and the run's counts.
