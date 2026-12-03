# Efficiency and effectiveness gains

_Created 2026-12-03 · Updated 2026-12-03_

A running record of what each change made faster, lighter on the network or on memory, or more right. The
practitioner, 2026-12-03, re-batching the TODO: *"Let's prioritize foundational updates, e.g. kernel, etc."*, then
*"Priority is also more of efficiency (speed, less calls, less memory) and effectiveness."*, then *"let's create a
running audit of efficiency and effectiveness gains."* And on why: *"Speed on the browser, and on a browser-based
app, and the breadth of things we can do with it, convinces people of the worth of our project."* And: *"Effectiveness
and efficiency is also increasing fieldwork's ability to take on bigger datasets without having indigestion, it's about
pushing the limits."* Add a row whenever an item is done, and move a queued row up
when it is.

**Kinds:** **speed** (time to a result), **calls** (requests to a service), **memory** (held in the tab), **capacity** (the
largest input taken before the tab slows past use, runs out of memory, hangs or crashes: the brink, found by pushing,
and kept in [`widgets/caps.json`](../../widgets/caps.json)), and
**effectiveness** (a wrong result, a hang or a crash removed). The kinds are weighed together (the practitioner,
2026-12-03: *"So balance limits with efficiency and effectiveness."*): a capacity row records time, memory and
rightness at the sizes on the way to the brink, and a gain in one kind that costs another at the everyday size records
both. A gain is recorded only as measured, before and after,
on the machine and data stated in its source; a figure from a test's machine is not a figure for every laptop.

## Recorded

| Date | Item | Kind | Before | After | Measured on | Source |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-02 | gis-kernel-1: travel time over ground in the kernel | speed | 5.7 s, 0.36 µs a cell | 2.7 s, 0.17 µs a cell | 16 million cells | [231](../experiments/231-travel-time-over-ground.md), [kernel audit](kernel-coverage-audit.md) |
| 2026-12-02 | gis-kernel-1 | effectiveness | 8.6e-4 from an independent search | 1e-5 | the test's surface | [kernel audit](kernel-coverage-audit.md) |
| 2026-12-02 | gis-kernel-2: a raster's median over areas in the kernel | speed | 134 ms | 84 ms | 16 million cells, ten areas | [kernel audit](kernel-coverage-audit.md) |
| 2026-12-02 | gis-kernel-2: cell runs within an outline | speed | 14 ms | 11 ms | 50,000 vertices over 14,000 rows | [kernel audit](kernel-coverage-audit.md) |
| 2026-12-02 | gis-kernel-3: point in polygon, asked once | speed | 258 ms (turf) | 242 ms | 2,000 points, a 50,000-vertex outline | [kernel audit](kernel-coverage-audit.md) |
| 2026-12-02 | gis-kernel-3 | effectiveness | a point on a grid's line had no answer | counted inside | `point-grid` | [kernel audit](kernel-coverage-audit.md) |
| 2026-12-02 | gis-kernel-4: network shortest paths with a heap | speed | 16.9 s; 0.8 s | 26 ms; 8 ms | grids of 40,000; 10,000 junctions | [kernel audit](kernel-coverage-audit.md) |
| 2026-12-02 | gis-kernel-6: one Earth, WGS84, geodesics | effectiveness | five sizes of a degree and a sphere's areas and distances, up to about 0.6% apart | WGS84, within 3.7e-9 m of GeographicLib | 19,504 inverses, 574 rings | [kernel audit](kernel-coverage-audit.md) |
| 2026-12-02 | parser-1: decompression bounded as it runs | memory | 2,097 MB held before a limit could be checked | cancelled past the limit | an endless stream | [review](independent-review-2026-12-02.md) |
| 2026-12-02 | parser-2, parser-7: zip imports bounded | memory | a 196 KB workbook held 2 GB; `ZZZZZ1` made 12 million columns | refused past 500 MB; a cell past XFD refused | crafted files | [review](independent-review-2026-12-02.md) |
| 2026-12-02 | parser-3: GeoKey loop bounded | effectiveness | still reading after 3 s | 0 keys, at once | a crafted .tif | [review](independent-review-2026-12-02.md) |
| 2026-12-02 | parser-6: Stata counts that do not fit refused | effectiveness | 3,000,000 invented rows from a 362-byte file | refused | a crafted .dta | [review](independent-review-2026-12-02.md) |
| 2026-12-02 | worker-2: satellite lanes stop on a failure | calls | 20 of 20 files started | 3 | a 20-file run, one failing | [review](independent-review-2026-12-02.md) |
| 2026-12-02 | worker-3: a satellite read times out | effectiveness | still busy after 2 s, no end | stopped and named at 120 s | a stalled read | [review](independent-review-2026-12-02.md) |
| 2026-12-02 | encryption-3, parser-4: derivation rounds capped | effectiveness | still deriving after 2 s | refused at once | a crafted count | [review](independent-review-2026-12-02.md) |
| 2026-12-02 | service-worker-2: the street network's cache kept | calls | every release discarded the kept Overpass downloads | kept | the built `sw.js` | [review](independent-review-2026-12-02.md) |
| 2026-12-02 | kernel-1: a kernel panic traps | effectiveness | the calling thread spun, still after 3 s | a `RuntimeError` | a 65,536-square density grid | [review](independent-review-2026-12-02.md) |
| 2026-12-03 | kernel-5: the scan's memory is its own | effectiveness | 3,000 of 3,000 of another module's values written over | 0 | a 100,000-case scan prepared after density | [review](independent-review-2026-12-02.md) |
| 2026-12-03 | kernel-2: the stratified exact odds ratio in logarithms | effectiveness | 9.86e-305 (the search's bound) for the estimate and both limits | 3.947e-5 (9.89e-6 to 1.244e-4), within 1e-9 of exact integer coefficients | strata 1, 999, 999, 1 and 5, 10, 10, 5 | [review](independent-review-2026-12-02.md) |
| 2026-12-03 | kernel-2: its cost | speed | 32.6 ms; 0.9 ms | 43.9 ms; 0.7 ms | the estimate and both limits: two strata of width 1,400 (the work limit); three strata of tens. The coefficients are now computed once for the three; Node, this laptop, another run sharing the CPU | [review](independent-review-2026-12-02.md) |
| 2026-12-03 | kernel-4: an action's start in 64 bits | effectiveness | an action set to start 3e9 days on started at notification (45 never infected where 59 were without it) | never starts; the run is the run without it | measles over 60 people, seed 5 | [review](independent-review-2026-12-02.md) |
| 2026-12-03 | kernel-3: the kernel's exact tests bounded at 2^53 | effectiveness | still counting after 3 s, without end | no value, at once; 2^53 - 10 still computed | (1e16, 1, 1, 1), the compiled kernel | [review](independent-review-2026-12-02.md) |
| 2026-12-03 | kernel-6: every prepare refuses a size past 4 GiB | effectiveness | 11 of 11 prepares said yes to a size that wrapped to a few bytes, then ran past it | 11 of 11 refuse; shapes that fit still taken | the compiled kernel, one shape just over 2^32 bytes per prepare | [review](independent-review-2026-12-02.md) |
| 2026-12-03 | kernel-7: a bandwidth with no finite surface refused | effectiveness | an all-zero surface, every point counted as added | refused, and the message says why | bandwidths of infinity and 1e200 | [review](independent-review-2026-12-02.md) |
| 2026-12-03 | kernel-8: the Poisson log-likelihood for outcomes that are not whole | effectiveness | log(2.5!) taken as log 2!, and anything under 2 as 0 | log Γ(y + 1); -6.020761822331922 as R's fitted means give | outcomes 2.5, 0.5, 1.5, 3.5 over two groups | [review](independent-review-2026-12-02.md) |

## Queued, with the measure each will record

| Batch | Item | Kind | Measure, before and after |
| --- | --- | --- | --- |
| 0.213 | how fast each worked example loads (the baseline) | speed, calls, memory | per example, Chromium and WebKit, cold and warm: time to a usable page, to the example open, to its run finished; each step's time; requests and bytes by host; memory at the end |
| 0.213 | each kind of input pushed to the brink | capacity | table rows, layer vertices, raster cells, network junctions, satellite files, works in a search, caps lifted for the trial: the size at which the tab slows past use, runs out of memory, hangs or crashes, and what gave |
| 0.213 | gis-kernel-5: overlap geometry | speed | time on the overlap tests' largest outlines |
| 0.213 | bilinear sampling, convex hull, donut displacement | speed | time per point or per cell |
| 0.213 | epi-kernel-1: one model fit | effectiveness | Farrington and regression agree with R on the same fit |
| 0.214 | satellite files per period | calls, speed | files opened and time, a 48-file run (experiment 182) |
| 0.214 | CARTO vector tiles | calls | requests for one scripted pan and zoom, raster against vector |
| 0.214 | worker-1: NetCDF window | memory | 343 MB and 2.4 s at 20 million cells |
| 0.214 | worker-5 to 7 | memory | 416 MB extra while an extract is read; workers left running |
| 0.214 | parser-5: OSM blocks | memory | held while an extract block inflates |
| 0.214 | payloads shared by digest in project files | memory | a project file holding one 60 MB search read by three workflows |
| 0.215 | the review's remaining findings | effectiveness | each as the review states it |

## What this does not establish

That a gain measured on one machine, one dataset or one test holds on another; or that the items not yet measured
have the gains their rows expect.
