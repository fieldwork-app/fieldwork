# 252 · Street network work in the kernel, held by what the network is

_Created 2026-12-11 · Updated 2026-12-11_

**Status:** tried 2026-12-10: built and tested in Chromium. Written before anything was built; the result is under
**What was built** below. The practitioner, 2026-12-10: *"Can't we run the
street network steps in a worker?"*, then *"Can't we move street network analytics on the Rust kernel?"*

## The question

How much of a run over a large street network is the street network's own work, which of it can the Rust kernel do,
and which of it need not be done again when the network has not changed?

## Measured before building

The DRC street-networks example, workflow 7 (the two journeys into Uganda): one network of 433,802 junctions and
1,049,403 segments, 119 MB. A fresh Run, Chromium, Playwright's tracing off, sampled by the CPU profiler every 0.5 ms.
The whole run took 4.06 s.

| Work | ms | Where |
| --- | --- | --- |
| The network input copies the network | 586 | `structuredClone` in `runCatchmentSteps` |
| The largest connected part, streets keyed by text | 431 | `largestPart`, `unionStreets` |
| The network checked | 220 | `validateNetwork` |
| The network prepared for routing: adjacency and projection | 154 | `onStreets` |
| The route searches | 93 | already in the kernel (`network.rs`) |
| The nearest-junction grid | 38 | `junctionGrid` |

The rest of the 4.06 s is not street work: the map drawn (632), the one workflow check (787), the kept run (279) and
the N3 panel (242).

What the table shows: the routing that is already in the kernel is the smallest part. The largest single cost is a
copy that protects nothing, because the run already works on its own copy of the workflow. The largest part search is
slow because each street is keyed by a string built from two numbers and a length.

## What is settled

- **OSMnx defines the measures and the largest part** ([the research note](../research/street-network-analytics-2026-12-03.md);
  the practitioner, 2026-12-03 and 2026-12-05). The kernel computes the same definitions; it does not change them.
- **Simulations and analyses run on a laptop, in one tab.** Nothing here assumes more.
- **The kernel holds the routing** since 2026-12-02 (gis-kernel-4).

## The design

1. **The network input passes the run's copy on** instead of copying it again.
2. **The connected parts and the OSMnx counts in the kernel** (`kernel/src/street_parts.rs`): streets as undirected
   edges, one per pair of junctions and length to the millimetre, found by sorting rather than by text keys; each
   junction's street count; junctions with three or more streets; dead ends; the parts, by union-find; each junction's
   part size; the largest part, the one with the most junctions, ties to the part of the first junction listed; and
   the share of street length in the largest part. The TypeScript it replaces becomes the test's reference.
3. **Kept by what the network is.** A network's data carries its content key (`dataRef`), and an edit that changes the
   data drops it. The check, the prepared network and its parts are kept by that key, so a second run over the same
   network does none of them again. A network without a key, such as one built from a line layer during the run, is
   kept as it is today, for that object only.

## Validation

- A Rust test per definition: a loop counted twice, two directions of one street counted once, two streets of
  different lengths between the same junctions counted twice, ties between parts of equal size.
- The kernel against the TypeScript reference on random networks: every count, every junction's part size and
  membership of the largest part identical, for several hundred networks with loops, duplicates and isolated junctions.
- The network input's value is the run's own copy: a test seen failing first.
- A second run over the same network does not check or prepare it again: counted, seen failing first.
- Before and after on workflow 7, measured the same way, in the gains audit.

## What was built (2026-12-10)

- `kernel/src/street_parts.rs`: the parts and the counts, three Rust tests (a loop counted twice, two directions one
  street, two lengths two streets, ties to the first junction listed, a segment to a junction not there refused).
- `src/network-measures.ts` asks it; the TypeScript it replaced is the reference in `tests/street-parts-kernel.test.mjs`,
  and the kernel gives the same counts, the same largest part and the same part size for every junction on 400 random
  networks. Made to break ties to the last junction instead, the test failed at the thirteenth network.
- The network input passes the run's own copy on, and the check, the parts and the routing preparation are kept by the
  network's content key (`keptByNetwork`, the one network last asked about). `tests/a-network-is-prepared-once.test.mjs`
  counts them over two runs and an edited network; with the work kept by object alone, as before, it fails.
- Measured the same way before and after, on workflow 7: the first Run 4.07 s to 3.03 s, a second Run 3.70 s to 1.78 s.
  Recorded in [the gains audit](../audits/efficiency-and-effectiveness-gains.md).
- The 26 street network browser tests, the story map's included, pass in Chromium.

**The worker question, measured.** What still blocks the page on a first Run is the network's check (226 ms), the
nearest-junction search for each point (212 ms, most of it the projection and grid built once), and things that are not
street work: drawing the map (610 ms) and the one workflow check (776 ms). No street step now takes long enough alone
to justify moving the network into a worker, where it would have to be copied or transferred first. Not built.

## What this will not establish

- Agreement with OSMnx itself on a real network. The lab has not yet run OSMnx on any of these networks; agreeing with
  the TypeScript means the two implementations match, not that either matches OSMnx.
- Lengths that differ by less than a millimetre: the TypeScript rounded to a thousandth by `toFixed(3)` and the kernel
  rounds to the nearest millimetre. They differ only for a length within a rounding error of half a millimetre.
- Whether a worker is still needed. That is measured after this, on what still blocks the page.
- WebKit, until CI runs it.
