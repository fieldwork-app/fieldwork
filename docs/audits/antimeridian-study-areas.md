# Audit — study areas across 180°

_Created 2026-12-04 · Updated 2026-12-04_

_Created 2026-12-04_

Left open on 2026-12-01, when Study area began taking published outlines as published: *what a study area that crosses
the antimeridian does to the steps reading its extent (a box from −180 to 180)*. Five of geoBoundaries' countries
cross 180°: the United States, Russia, New Zealand, Kiribati and Fiji. A published outline that crosses 180° is cut
there into parts on either side. New Zealand's Chatham Islands lie at −176.9°, and its main islands reach 178.6°
(`boundaries/ALL/ADM0/units.csv`). Fiji's Taveuni is cut in two. So the least and the greatest longitude of the parts
make a box round the whole world.

## The extent, as RFC 7946 writes it

`geometryExtent` (`src/study-area.ts`) returns the narrowest arc of longitude that holds every part. It leaves out the
largest gap between the parts. Where that gap is not the one across 180°, the box crosses 180°, and its west is greater
than its east, as [RFC 7946 §5.2](https://www.rfc-editor.org/rfc/rfc7946#section-5.2) writes such a box. There are
three helpers:

- `extentBoxes` gives one ordinary box, or two either side of 180°;
- `extentCentre` gives the middle the short way round;
- `unwrapped` carries a longitude a whole turn on, for drawing.

For an area that does not cross 180°, `geometryBounds` and `geometryExtent` give the same box.

## Each step that reads the extent

Tests are in `tests/a-study-area-across-180.test.mjs`, on Taveuni and New Zealand outlines simplified to boxes.

| Step | Across 180° before | Now |
| --- | --- | --- |
| Street network, download | Asked Overpass for a band round the world, 360° wide | Two boxes, in one request, `(way…(box);way…(box););`. The request for an area not across 180° is the same text as before, so cached downloads still match |
| Street network, count before download | The same band | The same two boxes |
| Street network, tiles | A grid over the world, kept where it met the area | A grid over the extent; a tile across 180° is cut in two there |
| Buffer, the zone the buffers are dissolved in | The middle of −180 and 180: 0°, zone 31, the Gulf of Guinea | The middle of the extent: zone 60 or 1 |
| Buffer, the span in the scattered-buffers note | 360° | The area's own span |
| The UTM zone suggested for a workflow | The arithmetic mean of longitudes: about 0° | Longitudes averaged as directions |
| Metric projection (Voronoi, Isochrone) | A place 0.1° across 180° was refused as outside the zone | Taken the short way round |
| Voronoi envelope | The world's corners, then refused as over 50 km across | The extent's corners |
| Synthetic points | Made inside, by trying across the world's band. Taveuni is 0.3° of that 360° band, so about 1 try in 1,200 lands | Unchanged; still made inside |
| Street network from an extract | The world's box handed to the engine, so the ring decides every node | Unchanged: the result is right; only the box's quick rejection is lost |
| Extracts offered | None: no region's box holds the world's | Unchanged |

## Not established

- **Rasters near 180°.** A raster window across 180° covers the raster's whole width, which is correct for a file
  stored from −180 to 180. A country file stored past 180° (in 0° to 360°) was not available to check, and nothing
  was downloaded for it. A boundary at −179.9° would not meet such a file.
- **Maps.** The study-area map, the static map and the map outputs draw each part where its longitudes are. The two
  sides of an area across 180° are drawn at the two edges of the world, and a fit shows the whole world. Drawing them
  together needs each map's layers carried a turn on, which `unwrapped` provides and no map uses yet.
  **Since 2026-12-22 and 2026-12-25:** the static map (Map 0.66.0) and the interactive map (Map 0.67.1) draw the two
  sides together; the interactive map turns its coordinate system (`src/map-turn.ts`). Still not: the maps a geometry
  is drawn or edited on (Study area, Point data, Line layer, polygon review, georeferencing) and the raster map.
- **The Inspector's west and east.** These still show the least and greatest longitude.
