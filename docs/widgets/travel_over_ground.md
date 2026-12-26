# Travel time over ground

_Created 2026-11-24 · Updated 2026-12-05_

**A spatial operation.** It takes a friction surface, the places a walk starts from and the places you want an answer
for, and writes onto each of those places the time to the nearest starting point.

## What it does

A **friction surface** is a raster whose value in each cell is the cost of crossing one metre of that cell — minutes
per metre. The Malaria Atlas Project publishes one for walking, worldwide, at about a kilometre.

The step starts at every starting point at once and spreads outwards across the cells, always continuing from the
cheapest cell reached so far. A step between two neighbouring cells costs the metres between their centres times the
average of the two cells' friction. Because every starting point is seeded together, the time a cell settles at is
the time from the **nearest** of them, and you do not have to ask which one that was.

Then it reads the settled time at each place you asked about and writes it into a column you name.

Use this instead of **Reachable junctions** where the walk is mostly not on a mapped road. Use Reachable junctions
instead where the streets are how people move and the network is published.

## What you connect

| Port | What goes there |
| --- | --- |
| **Friction surface** | a raster of cost per metre, from **Raster input** or **Clip raster** |
| **Start from** | the points a walk begins at: health facilities, vaccination posts, a team's base |
| **Places** | the points you want an answer for: settlements, schools, households |

All three are needed. A street network cannot be connected here — that is a different operation.

## How to use it

1. Read the friction surface with **Raster input**, and clip it to your area with **Clip raster** if it is large.
2. Connect it, the starting points and the places.
3. In **Configure…**, name the column the minutes go into, and set a ceiling if you only care up to an hour.
4. Run. The Result says how many places were reached and how many were not.

## What it will not do

- **It does not give a route.** Nobody walks the line this grid implies. The walk steps between cell centres in eight
  directions; it is a model of crossing ground, and the minutes are what the surface says the ground costs.
- **It does not tell two places in one cell apart.** The cell is the finest distinction the answer can make.
- **It does not drop a place it cannot reach.** That place keeps its row, with nothing in the time column and
  `_why` beside it saying whether it fell outside the surface or no path reached it.
- **It does not choose a speed.** The surface states the cost of the ground, which is the reason for using one.
- **It does not give back a surface.** The answer is at the places you asked about, not as a new raster.
- **It does not cross more than 16,000,000 cells in one pass.** Past that it refuses and says the figure. Clip the
  surface, or read a coarser one.

## History

### 2026-12-25 · A friction surface in UTM (0.3.0)

**Added:** a friction surface in WGS84 UTM is walked in its own zone. The origins and places are taken into it, and each
cell is as wide and as tall as the grid states, in metres, on every row. The receipt gives the cell's size as the grid
states it.

### 2026-12-02 · Computed by the kernel (0.2.0)

The walk runs in Fieldwork's Rust kernel. A diagonal step now takes the mean
width of its two rows, so a walk costs the same in either direction.

### 2026-11-24 · First release (0.1.0)

Added for campaign microplanning, where most of the walk to a settlement is not on a mapped road
([experiment 231](../experiments/231-travel-time-over-ground.md)).
