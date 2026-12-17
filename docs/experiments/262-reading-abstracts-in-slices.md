# 262 · Reading abstracts in slices, without overwhelming a tab

_Created 2026-12-17 · Updated 2026-12-17_

**Status:** tried. The design was written first, then the central question was
measured rather than argued, and the measurement moved the answer: for exact
place-name matching neither Rust nor slicing is needed. What the measurement
leaves open is fuzzy matching, which is where the cost actually lives.

## What was asked

The practitioner, 2026-12-17: *"Let's design an abstract processing batching
process that does not overwhelm a browser tab or web worker. Perhaps Rust?"* —
and then, when the design said to measure before choosing: *"Lets benchmark Rust
vs JS"*.

## The scale, before any design

A literature search of the size Fieldwork already runs holds about 21,000
abstracts at roughly 1.5 KB each: **about 32 MB of text**, against a place-name
table whose first three sources alone hold 277 demonyms and 26,000 populated
places. Two things can overwhelm a tab, and they are not the same thing:

1. **Holding it at once.** 32 MB of strings, decoded, with match results beside
   them.
2. **Blocking.** A single long task in a worker starves nothing visible, but it
   defers progress, defeats cancellation, and on the main thread it freezes the
   canvas.

The precedent said the second was the real risk and the first was manageable:
this application already shapes 1,253,577 links from 192,210 authorships inside
one tab. The measurement below says the risk was smaller again than that.

## What is already settled, and is reused rather than re-proposed

| Settled | Where | What it gives here |
| --- | --- | --- |
| A short-lived worker for each heavy job, as the cancellation boundary; benchmark start-up before choosing a pool; never claim memory is wiped | [Experiment 06](06-geoprocessing-memory-lifecycle.md), A25 | The worker lifetime, and the words for it |
| `postMessage({progress:[done,of]})`, and phase messages | `src/space-time-scan-worker.ts`, `src/street-engine-worker.ts` | The progress protocol, unchanged |
| The kernel loads inside a worker from `KERNEL_BASE64` | `src/kernel-handle.ts` | Rust is reachable from the worker if it is wanted |
| Payloads live in IndexedDB by digest, not in the workflow document | Storage, settled | Where 32 MB of abstracts belongs |

## The design, as written before the measurement

**1. Abstracts never enter the workflow document.** They are a payload in
IndexedDB, addressed by digest, as node data is. The step reads them back a slice
at a time. That alone answers the memory question: the corpus is in the store, a
slice is in memory, and what is kept is one row per match, not the text.

**2. A slice is a run of works, bounded by bytes as well as by count.** Abstract
length varies about tenfold, so a slice of 500 works is between 0.3 MB and 7 MB.
The rule is: take works until either the count or the byte budget is reached,
whichever comes first. **Neither bound is chosen in this document.** A cap is a
measured finding, not a number somebody liked.

**3. The matcher is compiled once per run, not once per slice.** Compiling the
place-name table into a matching automaton is the expensive part; matching is
linear in the text. So the automaton is built when the worker starts, reused for
every slice, and discarded when the worker is terminated. This is the whole
reason a slice would be cheap, and it is why the worker is per run and not per
slice. The measurement below confirms the premise and is the one part of this
design that survives intact.

**4. The output must not depend on the slice size.** Slicing is a pure
partition: matches are collected per work and ordered by work key, then by start
offset, then longest match first. **The test that makes batching safe is that two
different slice sizes give byte-identical output**, and it is worth writing before
the batching is.

**5. Progress and cancellation.** One `progress` message per slice, so the
existing run progress works untouched. Cancellation is terminating the worker,
per 06. Partial results are discarded rather than half-reported: a corpus half
read is a different corpus, and its counts would be wrong in a way nothing
downstream could detect.

**6. Where the place-name table lives.** Fetched and cached like boundaries and
census tables, pinned by commit and digest — **not** compiled into the bundle. It
is data, it is reviewed every six months, and it must be replaceable without a
release.

## Rust against JavaScript, measured, 2026-12-17

The design said to measure before choosing, because the kernel has a cost that is
easy to miss: **it ships inside the application**, embedded as base64
(`src/kernel-bytes.ts` is 567,216 bytes today), and is compiled `opt-level = "s"`
for exactly that reason. A text-matching engine would add bytes for everyone who
opens Fieldwork, including everyone who never reads a paper.

So both sides were built: the same Aho–Corasick over bytes, same ASCII case
folding, same word-boundary rule, flat typed-array tables in JavaScript and a flat
`alloc`/`build`/`scan` ABI in Rust compiled to `wasm32-unknown-unknown` under the
kernel's own release profile. **The two agree exactly** — 15,563 matches, the same
checksum over (pattern id, start offset), and 176,087 automaton nodes each —
before any time below was read. A benchmark whose sides disagree measures nothing.

Inputs: 32,930 patterns (284 country names from `countryTableRows()`, 271
Wikidata demonyms, 32,375 GeoNames cities of 15,000 or more), against the
open-access corpus's 25,696 titles, 2.94 MB; and the same bytes regrouped into
1,818 documents of 1,642 bytes to stand in for abstract-sized text. The corpus
holds no abstracts, so the long documents are **grouped titles and not
abstracts**: they price per-byte throughput against per-document overhead, and
nothing more.

| | JavaScript | Rust/wasm (`opt-level = "s"`) |
| --- | --- | --- |
| Build the automaton, once | **149 ms** | 169 ms |
| Scan 25,696 titles, 2.94 MB | 43.6 ms · 67.3 MB/s | **29.4 ms · 99.8 MB/s** |
| Scan 1,818 long documents, 2.98 MB | 40.1 ms · 74.5 MB/s | **28.4 ms · 105.2 MB/s** |

And the costs around matching, for one slice of the same 2.96 MB: `JSON.parse` of
the slice as fetched 7.5 ms, joining it into one buffer 1.5 ms, `TextEncoder`
2.1 ms, instantiating the wasm module 0.5 ms, copying the bytes into wasm memory
0.0 ms, `structuredClone` to a worker 0.2 ms.

**What that settles.**

- **Matching the whole corpus takes 44 ms in plain JavaScript.** Not a slice —
  all 25,696 titles. There is nothing here to batch. The design above was built
  for a problem that this measurement says does not exist at this scale.
- **Rust is 1.4–1.5× on the scan and slower on the build.** Over the whole corpus
  it saves about 15 ms, against adding a matching engine to the bytes every
  person downloads. On this evidence the kernel buys nothing for exact matching,
  which is step 2 of the sequence the design laid out, reached by measurement.
- **`opt-level = 3` is not worth it either**: 1.57× on short documents instead of
  1.48×, for 1.1 KB more wasm. The kernel's `"s"` stands.
- **The build dominates, and JavaScript wins it.** 149 ms to compile 32,930
  patterns against 29–44 ms to scan 3 MB. Design point 3 — compile once per
  worker, never per slice — is the one that matters, and it is now measured
  rather than asserted.

**What the measurement moved the question to.** The thing that nearly hung a tab
during this work was not exact matching; it was a Jaro-Winkler sweep over the same
25,696 titles, which ran about ten minutes before it was stopped — and it did
real damage while it ran, starving a gate into a false failure. Fuzzy matching is
three orders of magnitude off exact matching, and the practitioner's *"we may need
a fuzzy match to longest name rule"* points straight at it. If anything in this
area needs slicing, a worker boundary or Rust, it is the fuzzy pass. That has not
been measured and nothing here should be read as a finding about it.

## What would close it

A measurement of the fuzzy pass in the same shape as the one above: the same
patterns and the same documents, a stated candidate-generation rule so the work
is bounded, timed in JavaScript first, and only then against Rust if it dominates.
Close `validated` if a slicing scheme with a measured bound is needed and built;
close `retired` if the fuzzy pass turns out to be avoidable — for instance if
longest-name-first over exact matches, which already removes 104 wrong countries
in [261](261-bibliometric-study-design.md), answers enough of the question that no
fuzzy pass is run over the corpus at all.

## What this does not establish

- **Anything about fuzzy matching.** The measurement is exact matching only, and
  that is where the practitioner's own question was heading.
- **That these numbers hold in a browser.** They are Node v22.23.3 on the
  reference laptop, not a worker in Chromium or WebKit, and the wasm was
  instantiated without a service worker, a canvas or a render loop competing.
- **Any slice size.** Deliberately absent, and now probably unnecessary.
- **That abstracts are available at all.** The open-access corpus dropped 21,255
  of them; this whole design presumes a decision to keep them on a future search,
  and the long documents measured above are grouped titles standing in for text
  nobody has yet.
- **Anything about accuracy.** Whether the matches are *right* is the hand-read
  reference's question in [261](261-bibliometric-study-design.md), not this one.
  Two implementations agreeing means they are the same algorithm, not that the
  algorithm finds the right places.

## Updates

_Appended, never rewritten. Rows before this table existed are seeded from the commits that
changed this file; a date stamp sweep is not an update._

| Date | What happened |
| --- | --- |
| 2026-12-17 | Record experiment 262: the batching design, and the Rust-against-JavaScript measurement that says exact matching needs neither Rust nor slicing |
