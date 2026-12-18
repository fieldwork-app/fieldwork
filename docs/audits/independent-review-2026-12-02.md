# Audit — an independent review of five areas

_Created 2026-12-02 · Updated 2026-12-18_

An outside review pasted by the practitioner on 2026-12-02 said its earlier findings in five areas were "still live":
the kernel, the service worker, sealing, the binary parsers and the workers. That earlier list exists nowhere in the
repository or in this machine's sessions, and the practitioner had not used that reviewer before that day, so the claim
was not taken. The practitioner: *"So that should be verified independently."*

Five reviews were run, one per area, read-only, each given the area and the kinds of defect to look for and nothing of
the outside review's claims. Each finding had to name a file and line, what triggers it and how it was known. Read at
0.212.0 in development (commit 37470dfc).

**How each finding stands:**

- **Confirmed:** read in the code by the author of this audit after the review reported it.
- **Demonstrated:** the reviewer ran it, in Node against `build/*.js` or the compiled kernel, and gives the output.
- **Inferred:** the reviewer traced the code path but did not run it.

Nothing here was run in a browser.

Each finding is named by its area and a number in the order listed. Commits of 2026-12-02 use earlier short forms:
C for encryption, W for service-worker, P for parser, K for worker, R for kernel (C1 is encryption-1).

## Encryption, identity and sealing

| # | Severity | Finding | Where | Standing |
| --- | --- | --- | --- | --- |
| encryption-1 | security | A member entry in a shared repository's `project.json` adds its own key as a recipient: its signature is checked against the public key in the same entry, which binds nothing to the GitHub login, and a `givenKey` is taken unsigned. The next member to save seals every file for it again, and says nothing | `src/app.ts:7096-7105`, `src/shared-project.ts:186-190` | confirmed, demonstrated |
| encryption-2 | security | An identity or the Credentials kept through a reload are stored in IndexedDB beside the key that wraps them; a copy of the browser profile recovers them, and an expired record stays until Fieldwork is next opened. The code comment says the opposite | `src/session-keep.ts:7-47` | inferred; a decision for the practitioner |
| encryption-3 | minor | Key-derivation rounds are read from an identity or sealed file with no floor or ceiling: a one-round file stays one round through every update, and a huge count opens for minutes with no cancel | `src/identity-file.ts:176`, `src/sealed-file.ts:164` | demonstrated |
| encryption-4 | minor | Nothing proves which member wrote a sealed file, and its name is not checked against its path | `src/sealed-file.ts`, `src/repository-seal.ts:40-56` | inferred |
| encryption-5 | minor | A malformed member key stops every encrypted save for everyone | `src/sealed-file.ts:91`, `src/project-roles.ts:67` | inferred |

Sound: fresh IVs and salts on every encryption; the sealed file's header bound to its body; the Credentials' rounds
pinned; private keys re-imported non-extractable; note signatures checked; Lock clearing what it holds; no secret in a
URL, log or error.

## Service worker

| # | Severity | Finding | Where | Standing |
| --- | --- | --- | --- | --- |
| service-worker-1 | stale app | The network-first branch writes a new build's `index.html` and `app.js` into the controlling (old) worker's cache; an update interrupted before the new worker installs can leave an offline start that asks for chunks no cache holds | `src/sw.ts:83-84` | confirmed (the write); the offline failure inferred |
| service-worker-2 | data loss | Activation deletes every cache named `fieldwork-…` but its own, which includes the street network's `fieldwork-osm-v1`: every release discards the kept Overpass downloads and their retrieval dates | `src/sw.ts:10`, `src/street-network.ts:58` | confirmed |
| service-worker-3 | stale app | Install and the network-first branch go through the browser's HTTP cache, so on GitHub Pages a new worker can keep the previous build's files under its own name | `src/sw.ts:9`, `:83` | inferred; Pages' headers not checked |
| service-worker-4 | stale app | `skipWaiting` and `clients.claim` take over open pages and delete their cache before "Reload to use it" can be pressed | `src/sw.ts:9-10` | inferred |
| service-worker-5 to 7 | minor | A slow load can mix builds; the cache keeps one `index.html` per distinct address; lookups search every cache on the origin | `src/sw.ts:67-100` | inferred |

Sound: cross-origin requests, including CARTO and Esri tile addresses carrying keys, never pass through the worker;
nothing from another site is cached; error responses are not stored; the one message it answers carries nothing to
trust.

## Hand-written binary parsers

| # | Severity | Finding | Where | Standing |
| --- | --- | --- | --- | --- |
| parser-1 | crash | A compressed project or package is expanded whole before its size limit is checked: 1 MB of gzip became 1 GB, 3.1 GB of memory | `src/encrypted-package.ts:51-52,119-122`, `src/app.ts:3998-4010` | demonstrated |
| parser-2 | crash | Zip imports (Excel, KMZ, GPS, remote tables) bound no total: a 196 KB "workbook" held 2 GB | `src/xlsx.ts:21`, `src/gps-import.ts:56`, `src/line-layer.ts:60`, `src/remote-table.ts:75,87` | demonstrated |
| parser-3 | hang | A GeoTIFF's GeoKey count, read from the file, bounds a loop: a tiny crafted .tif freezes the tab | `src/tiff-header.ts:139` | confirmed, demonstrated |
| parser-4 | hang | A sealed file's key-derivation rounds come from the file (as encryption-3) | `src/sealed-file.ts:164` | demonstrated by timing |
| parser-5 | crash | OpenStreetMap extract blocks are inflated with no cap | `src/osm-areas.ts:129-152` | inferred |
| parser-6 | wrong data, silent | A Stata file whose observation count does not fit is read anyway: the start moves back, and a 362-byte file came in as 3,000,000 rows, all blank but one | `src/stata.ts:91-95,110,143` | confirmed, demonstrated |
| parser-7 | crash | An Excel cell address sets the table's width: `ZZZZZ1` made 12 million columns | `src/xlsx.ts:39-46` | demonstrated |
| parser-8 | minor | A damaged TIFF reports a DataView range error that names nothing | `src/tiff-header.ts:63-92` | demonstrated |
| parser-9 | minor | A georeferenced picture has no decode-size check, and a short palette draws black without saying so | `src/georeference-ui.ts:501-504` | inferred |

Sound: photo GPS (EXIF), WKB, GeoPackage points, sealed-file framing, the encrypted package's zip layer, the
OpenStreetMap protobuf walk, PDF evidence, N3 identifiers.

## Workers

| # | Severity | Finding | Where | Standing |
| --- | --- | --- | --- | --- |
| worker-1 | memory | A NetCDF window returns as a plain array of numbers and nulls, cloned twice: 343 MB and 2.4 s at 20 million cells, against a limit of 166 million | `src/netcdf-worker.ts:60`, `src/netcdf-raster.ts:51-56` | cost demonstrated, failure inferred |
| worker-2 | leak | After one satellite file fails, the other lanes go on reading every remaining file | `src/satellite-sample-reader.ts:80-82` | confirmed, demonstrated |
| worker-3 | hang | A satellite read has no timeout; a stalled server leaves the run busy | `src/satellite-sample-reader.ts:30-39` | inferred |
| worker-4 | misleading error | The isochrone's 4-second start check counts copying the network: 4.4 s at a million junctions, reported as a broken offline cache | `src/catchment-worker.ts:9`, `src/catchment-executor.ts:27` | measured in Node |
| worker-5 to 7 | memory, leak | An extract held twice while read (416 MB extra at the largest); a new isochrone Preview worker on every settings change; a replay's other workers left running after one fails | `src/street-engine.ts:103`, `src/osm-areas.ts:439`, `src/metric-steps-ui.ts:317`, `src/space-time-scan.ts:323` | inferred |
| worker-8 to 12 | minor | No `onmessageerror`; the reasoner's shared handler (unreachable today); a NetCDF axis with a missing value taken as regular; two wrappers throwing outside a worker; the satellite request count capped at 250 entries | various | inferred or demonstrated |

Sound: every worker is stopped on every path; no buffer is used after it is transferred; stale replies are dropped.

## Kernel

None of these is reachable from Fieldwork's present callers; each is stopped by a guard in TypeScript, sits in an
export nothing in `src/` calls, or needs inputs far past real ones. The kernel itself guards none.

| # | Severity | Finding | Where | Standing |
| --- | --- | --- | --- | --- |
| kernel-1 | hang | The panic handler is `loop {}`: any bounds check that fails spins the calling thread instead of trapping | `kernel/src/lib.rs:8-10` | demonstrated |
| kernel-2 | wrong number | The stratified exact odds ratio underflows in a stratum with large margins and returns 9.86e-305 for its estimate and limits; exported, called by nothing in `src/` | `kernel/src/lib.rs:1318-1480` | demonstrated |
| kernel-3 | hang | The exact tests loop forever past 2^53; guarded only by `beyondExactRange` in TypeScript | `kernel/src/lib.rs:1438-1597` | demonstrated |
| kernel-4 | wrong number | A declared model's action set to start after 2^31 days wraps negative and starts at notification | `kernel/src/declared.rs:358,376` | demonstrated |
| kernel-5 | corruption, latent | The scan grows its memory assuming its new pages follow its old ones; with the density module between, one run overwrote 80,060 of 100,000 place indices. The app runs the scan in its own instance, so this does not happen today | `kernel/src/scan.rs:73-89` | demonstrated |
| kernel-6 to 8 | minor | Size arithmetic overflowing on wasm32 in the `*_prepare` functions; an infinite density bandwidth giving an all-zero surface; the Poisson log-likelihood wrong for outcomes that are not whole numbers | various | demonstrated or inferred |

Sound: Mantel-Haenszel, Breslow-Day and matched-pairs arithmetic match their textbook forms; the GLM's shape checks,
Cholesky solve and conditional Poisson; bounds on staged inputs.

## What is taken, and when

Into 0.212, in this order, each with a test that fails first: encryption-1, service-worker-2, parser-6, parser-3, parser-1, parser-2, parser-7, worker-2, encryption-3 and parser-4 together,
service-worker-1, service-worker-4, worker-3, kernel-1. The rest are recorded in TODO for a later batch. encryption-2 was the practitioner's decision (taken, below): keep an opened
identity through a reload with the risk written plainly, or stop keeping it.

## Fixed

- **encryption-1** (2026-12-02): a key is sealed for only when the member's GitHub account publishes their signing key or the
  person saving confirmed its print on this device (`src/repository-recipients.ts`); the save names the rest, and
  People offers Seal for this key beside the print. A given key is never vouched for by GitHub. Tests:
  `a-recipient-is-confirmed-here.browser.mjs` (sealed for 3 keys before, 1 after), `repository-recipients.test.mjs`.
- **service-worker-2** (2026-12-02): activation deletes caches named `fieldwork-ts-…` (every build's, by `build.mjs`) other than its
  own, and nothing else. Test: `a-release-keeps-other-caches.test.mjs`, which runs the built `sw.js`.

- **parser-6** (2026-12-02): a count whose records do not fit is refused in both layouts. Where the expansion fields cannot
  be walked, the reader still takes the records from the end of the file, which a file without variable labels needs,
  but never from before the formats. Tests: two in `stata.test.mjs`.

- **parser-3** (2026-12-02): the GeoKey loop runs over the lesser of the directory's count and the keys its values hold.
  Test: `a-geokey-count-is-bounded.test.mjs`, in a worker (still reading after 3 s before; 0 keys after).

- **parser-1** (2026-12-02): `src/bounded-expand.ts` reads a decompression a piece at a time and cancels it past the limit;
  the project import (`readMaybeGzipped`, moved there from `app.ts`) and the encrypted package use it. Test:
  `expansion-stops-at-its-limit.test.mjs`. The fix was written before its test; the old path, run alone on the same
  endless stream, held 2,097 MB before any limit could be checked.

- **parser-2, parser-7** (2026-12-02): every fflate expansion goes through `src/zip-bounded.ts`, which sums the sizes the central
  directory gives, the sizes fflate allocates (checked: a file declared at 100 bytes came out at 100), and refuses past
  500 MB before expanding. A cell past XFD is refused. Test: `zip-imports-are-bounded.test.mjs`.

- **worker-2** (2026-12-02): a failed file stops the lanes from taking another. Test: in `satellite-sample.test.mjs`
  (started 20 files of 20 before, 3 after: the failed one and the two already in flight).

- **encryption-3, parser-4** (2026-12-02): a count above 600,000 is refused before deriving, in an identity file and in a sealed file's
  passphrase entry; every update of an identity seals at 600,000. No floor: Fieldwork has written 600,000 since the
  first identity file (2026-11-16), so a file with fewer was made elsewhere by someone holding its passphrase, and its
  next update raises it. Tests: in `identity-file.test.mjs` and `sealed-file.test.mjs` (still deriving after 2 s
  before; refused at once after).

- **service-worker-1, service-worker-4** (2026-12-02): the network-first branch writes nothing to the cache; install no longer calls `skipWaiting`,
  and the page's Reload (and Update now) asks the waiting worker to take over, then reloads on `controllerchange`. A
  page opened while a new worker waits is offered it too. A first install, with no worker to wait for, still activates
  at once. Not changed: once asked, the new worker claims every open tab, so another tab still running the old build
  loses its cache. Test: `an-update-waits-to-be-asked.test.mjs`, against the built `sw.js`.

  **Revised 2026-12-18 (0.234 item 19), by the practitioner's decision, and the "not changed" above is what gave way.**
  Waiting to be asked costs a click per release cycle, and their own loop refreshes a local server by script after
  every commit, so a page would have shown the previous build until the prompt was pressed. Asked to choose, they
  chose B: *"For item 19, B"* — a build whose modules have changed takes over at once. What makes that safe is that
  the DELETION moved rather than the takeover: earlier builds are swept only while no page is open, and a
  content-addressed chunk this build's cache lacks is looked for in theirs, so the tab left running the old build
  keeps its own chunks until it is reloaded. An entry output, whose name is the same in every build, is never answered
  from another cache — that is the mixing this item began with. Four assertions in
  `a-worker-serves-its-own-build.test.mjs` hold it; the W1 test is now
  `an-update-takes-over-at-once.test.mjs`. What this does not establish: a browser left open on the application for
  weeks, which holds one extra build's files for as long as it stays open.

- **worker-3** (2026-12-02): each file's worker is stopped after `READ_TIMEOUT_MS`, 120 s, about 25 times the mean of
  experiment 182, whose longest file was not recorded; the attempts that follow are as before. Test: in
  `satellite-sample.test.mjs` (still busy after 2 s before; stopped and named after).

- **kernel-1** (2026-12-02): on wasm32 the panic handler is `core::arch::wasm32::unreachable()`, a trap the caller sees as a
  `RuntimeError`. Test: `a-kernel-panic-traps.test.mjs`, reaching a panic through kernel-6 (a 65,536 by 65,536 density grid,
  whose size wraps to 0): still spinning after 3 s before, trapped after. kernel-6 itself is not fixed.

- **encryption-2** (2026-12-02, the practitioner's decision: *"the default would be 1 but say plainly and correct the
  comment. I would make number 2 a checkable option to be checked by user if the laptop or computer is shared."*):
  keeping through a reload stays the default; both dialogs say what it costs; **This computer is shared** keeps
  nothing and removes what was kept; expired copies are swept at start and each minute. The comment in
  `src/session-keep.ts` now says a copy of the profile can recover what is kept. That recovery is still traced, not
  demonstrated. Test: `a-shared-computer-keeps-nothing.browser.mjs`.

- **kernel-5** (2026-12-03): the scan extends its region only while it ends where memory ends; otherwise it takes a fresh
  region of the whole size, as every other module does (`kernel/src/scan.rs`). Test: `kernel-scan-memory.test.mjs`, on
  the compiled kernel (3,000 of 3,000 of density's values written over before, 0 after).

- **kernel-2** (2026-12-03): the conditional coefficients are held as logarithms through the convolution, each sum
  taken from its largest term, so a stratum with large margins no longer underflows to the search's bound
  (`kernel/src/lib.rs`). Kept until a table is set, so the estimate and its two limits compute them once. Test:
  `stratified_exact_holds_a_stratum_with_large_margins`, against exact integer coefficients (9.86e-305 before,
  3.947e-5 after); R's `mantelhaen.test` gives 0 for the same strata, underflowing too.

- **kernel-4** (2026-12-03): an action's start day is notified plus its start in 64 bits, and a notification day saturates
  rather than wraps (`kernel/src/declared.rs`); a start past the 32-bit day is recorded as the largest. Test:
  `an_action_starting_past_two_to_the_thirty_one_days_never_starts` (an overflow in a debug build, and the action
  taken at notification in a release one, before; the same table as no action, after).

- **kernel-3** (2026-12-03): the exact tests and the conditional odds ratio refuse a table whose total is past 2^53 - 1,
  in the kernel (`MAX_EXACT_COUNT`, `kernel/src/lib.rs`); TypeScript's `beyondExactRange` stays, to say why. Test:
  `kernel-exact-range.test.mjs`, in a worker (still counting after 3 s before; no value at once after).

- **kernel-6** (2026-12-03): each of the eleven `*_prepare` functions first bounds its bytes from above in 128 bits and
  refuses at 2^32 (`fits`, `kernel/src/lib.rs`). Test: `kernel-sizes-fit.test.mjs`, one shape per prepare just over
  2^32 bytes (11 of 11 said yes before, 11 of 11 refuse after). The kernel-1 test had reached its panic through this
  wrap; it now reaches one through `scan_ptr` asked past its sixteen arrays, and still fails with the old `loop {}`.

- **kernel-7** (2026-12-03): a density bandwidth whose square or scale is not a finite number above zero is refused
  (`kernel/src/density.rs`); Fieldwork's message says it must be a finite number above 0. Tests:
  `a_bandwidth_with_no_finite_surface_is_refused` (infinity and 1e200 drew an all-zero surface before) and
  `density.test.mjs`.

- **kernel-8** (2026-12-03): log(y!) in the Poisson log-likelihood is `lgamma(y + 1)` (`kernel/src/glm.rs`); the profile
  intervals, which take differences of it, are unchanged, and the log-likelihood reported is right for an outcome that is
  not whole. A negative outcome was already refused where the row is set. Test:
  `a_poisson_log_likelihood_holds_outcomes_that_are_not_whole`, against R's fitted means.

- **service-worker-3** (2026-12-04, 0.215): install asks for every file with `cache: 'reload'`, and the network-first
  branch with `cache: 'no-cache'`, so neither takes the browser's HTTP cache's copy of an earlier build. Test:
  `a-worker-serves-its-own-build.test.mjs`, against the built `sw.js` (every file installed through the HTTP cache
  before; none after).

- **service-worker-5** (2026-12-04, 0.215): a page whose navigation the cache answered is given the cache's `app.js`
  and stylesheet; a page the network answered waits for the network's, and falls back to the cache only when it fails.
  Test: in `a-worker-serves-its-own-build.test.mjs` (the slow page given the new `app.js`, and the fresh page the old,
  before). Not established: a worker the browser stops between a page and its files forgets which pages the cache
  answered.

- **service-worker-6**: settled by service-worker-1's fix. Nothing fetched is written to the cache, so it holds the
  installed `./` and `index.html` and no other address.

- **service-worker-7** (2026-12-04, 0.215): lookups open this worker's own cache rather than searching every cache on
  the origin. Test: in `a-worker-serves-its-own-build.test.mjs` (another build's cache answered before).

- **parser-8** (2026-12-04, 0.215): a directory, or a tag's value, past the end of the file is said to be damage, naming
  the tag, rather than a DataView range error. Test: `a-damaged-tiff-says-so.test.mjs` (3 of 3 range errors before).

- **parser-9** (2026-12-04, 0.215): the window's picture is held before decoding (`holdPicture`), and a part the browser
  cannot hold is said in pixels and megabytes, with what to do. No size is chosen: the browser's own refusal is what is
  said. Pixels past a short palette are counted and said beside the file's placement. Test:
  `a-picture-says-what-it-cannot-draw.test.mjs`. Found while writing it: Node on macOS reserved a 3 TB array without
  complaint, so the test uses a size past any typed array's length.

- **worker-4** (2026-12-04, 0.215): the isochrone worker says it has loaded before anything is copied to it, and the
  4-second start check ends there. Test: `an-isochrone-start-is-not-its-copy.test.mjs` (a 5-second copy reported as a
  worker that never started, before).

- **worker-8** (2026-12-04, 0.215): every place the page makes a worker handles `messageerror`. Not done: start checks
  for the street engine, polygon reader, NetCDF reader and digest, which would be timeouts that refuse, so they wait
  for the practitioner's decision. Test: `every-worker-hears-an-unreadable-reply.test.mjs`.

- **worker-9** (2026-12-04, 0.215): the reasoner's client moved out of `app.ts` into `src/reasoner-client.ts`: one
  handler, set once, routes each reply to its call by id; a stopped worker fails every call waiting. Test:
  `the-reasoner-answers-each-call.test.mjs`.

- **worker-10** (2026-12-04, 0.215): a NetCDF axis with a missing value, or one value throughout, is not a regular grid
  (`src/regular-axis.ts`). Test: `a-netcdf-axis-is-regular-only-when-it-is.test.mjs`.

- **worker-11** (2026-12-04, 0.215): where there is no Worker, the isochrone and the space-time scan reject rather than
  throw at the call. Test: `no-worker-still-rejects.test.mjs` (thrown at the call, before).

- **worker-12** (2026-12-04, 0.215): the satellite reader raises the resource-timing buffer at start, since a read is
  synchronous and the buffer cannot be emptied while it runs, and clears it after each file. Test:
  `a-satellite-read-counts-every-request.test.mjs` (600 requests counted as 250, before).

- **encryption-4, the path** (2026-12-04, 0.215): a sealed file whose name inside is not the path it lies at is refused,
  naming both. Test: `a-sealed-file-stays-at-its-path.test.mjs`. **Not done, a question for the practitioner:** who
  sealed a file is still not proven. The fix would have the saver sign each file's header with their identity's signing
  key, and the reader check it against the members' signing keys; files sealed before would read as unsigned.

- **encryption-5** (2026-12-04, 0.215): a member's key that is not a key is named at the save and left out; the save
  goes on for the rest. Test: in `repository-recipients.test.mjs`.

## What this does not establish

The reviews read the code and ran parts of it in Node; nothing was run in Chromium, WebKit or Safari, so every
"crash" is how Node failed and a browser tab's failure is inferred. Libraries (h5wasm, fflate, zip.js, terrio-js,
hyparquet, pmtiles, the street engine's WebAssembly) were not reviewed. A review that found nothing in a module is a
reading, not a proof that nothing is there.

## The gate on 0.212 so far, 2026-12-02

1,500 passed and 2 failed of 1,502, Chromium and WebKit, commit b685053e. Both failures are WebKit only.
`street-engine.browser.mjs` ("reads one into the workflow") failed also in the nightly run on `main` of 2026-12-02,
before any 0.212 change. `a-drawn-figure-matches-its-claim.browser.mjs` failed on a different case each run (smallest,
then largest) and passes on Chromium; no 0.212 change touches charts.
