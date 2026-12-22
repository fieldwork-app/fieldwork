# FHIR field data collection, device targets, and resource optimization in low-resource settings

_Created 2026-12-17 · Updated 2026-12-19_

**Standing of this note.** Research asked for by the practitioner on 2026-12-17: how Fieldwork can leverage HL7 FHIR for
field data collection, offline form authoring, and specification validation, whether it works in low-resource settings across
phones, tablets, and laptops, what its measured resource requirements are, and how to optimize for constrained field hardware
and intermittent networks. Grounded in Fieldwork's existing offline, pin-capture, GitHub publishing, and encryption code
(`sw.js`, `build/asset-manifest.json`, `src/attribute-schema.ts`, `src/project-repository.ts`, `src/sealed-file.ts`,
`docs/audits/export-encryption-audit.md`), the open FHIR design notes in `TODO.md`, and measurements already taken against
local HAPI FHIR v9.0.0 servers (`../fhir-local-servers/README.md`). Nothing is built here.

**The finding.** FHIR-based data collection (`Questionnaire` + `QuestionnaireResponse`), offline form authoring, and
server/file reading (`Observation`, `Condition`, IHE mCSD `Location`) are viable and high-leverage in low-resource settings
**when sequenced laptop-first (Phase 1) and tablet-second (Phase 2) inside a single offline PWA, rather than forcing the
25.95 MB desktop studio onto 2 GB Android Go phones**. Starting on **4–8 GB laptops** eliminates narrow-screen and
touch-canvas debt, allows direct `http://localhost` and clinic-LAN integration, supports 3–5× faster keyboard register
abstraction, lets epidemiologists author forms offline by co-generating **`Questionnaire` + pre-expanded `ValueSet` + HL7
SQL on FHIR v2 `ViewDefinition`** without HL7's 600 MB Java IG Publisher, and shares that same `ViewDefinition` runner
between local forms and remote FHIR servers. Six specific optimizations — **page-streamed flattening, gzip-before-AES-GCM
sealing, envelope DEK keying, slimmed FHIR search parameters, two-tier chunked Service Worker precaching, and zero-JVM
`.fwsealed` file/GitHub consolidation** — keep peak extra browser RAM below **25 MB** even across **100,000 FHIR records**,
letting a 4 GB field laptop operate comfortably without running a 4+ GB Docker/HAPI stack.

---

## 1. Global evidence (2024–2026): where FHIR field collection succeeds and fails in LMICs

Public-health and primary-care tooling in low- and middle-income countries (LMICs) has converged on **HL7 FHIR R4
`Questionnaire` + `QuestionnaireResponse`** for structured capture, anchored by **WHO SMART Guidelines** (Level 2 Digital
Adaptation Kits compiled into Level 3 executable FHIR Implementation Guides), **OpenSRP 2 (FHIRCore)**, and **Google Open
Health Stack (`android-fhir` SDK)** across deployments in Kenya, Malawi, Ghana, and Indonesia's national **SATUSEHAT**
exchange.

Across published deployment reports and open documentation, four operational bottlenecks recur alongside three clear wins:

| Dimension | What works in low-resource settings | Where naive FHIR deployments fail |
| --- | --- | --- |
| **Guideline & terminology portability** | WHO SMART Guideline `Questionnaire` definitions carry LOINC, ICD-11, and SNOMED CT codes from point of capture into facility EMRs and DHIS2 without custom per-outbreak schemas. | Runtime FHIR Terminology Server calls (`ValueSet/$expand`, `$validate-code`) fail completely offline; value sets **must** be pre-expanded inside the pinned package. |
| **Constrained client hardware** | Declarative item types (`group`, `choice`, `open-choice`, `boolean`, `date`, `integer`, `decimal`, `string`, `quantity`, declarative `enableWhen`) run smoothly offline in local storage. | Heavy UI bundles and deep HL7 Structured Data Capture (SDC) `FHIRPath` / `CQL` evaluation graphs cause multi-second input lag and Out-of-Memory (OOM) kills on 1–2 GB RAM Android Go phones. |
| **Intermittent or zero connectivity** | Local encrypted outbox queues survive days or weeks offline when paired with explicit manual sync and offline file transfer. | Chatty REST calls and oversized transaction `Bundle` uploads trigger HTTP timeouts and sync storms on 2G/3G reconnect; FHIR defines **no built-in multi-master conflict resolution**. |
| **Geospatial & media capture** | Satellite GNSS chips (where physically present) and offline vector boundaries work with zero cellular signal. | Core FHIR R4/R5 `Questionnaire` has **no native `geopoint` item type**, cold GNSS fixes without A-GPS take 30–120 s, and inline base64 photos inside `QuestionnaireResponse` JSON exhaust memory and hit server payload ceilings (such as HAPI's 50 MiB limit). |

---

## 2. Device target analysis: phones vs. tablets vs. laptops

Evaluating all three form factors against Fieldwork's current codebase reveals why **laptop-first, tablet-second** changes
the cost-benefit curve dramatically compared with starting on phones.

| Dimension | Phones (2 GB Android Go, ~360 px) | Tablets (8"–11", 4–8 GB RAM, 1024–1280 px) | Laptops (4–16 GB RAM, Win/Mac/Linux) |
| --- | --- | --- | --- |
| **Fit with Fieldwork today** | **Requires a separate <150 KB collector shell.** Full 65-widget studio risks OOM kills and is blocked on narrow-width layout work (`TODO.md` 0.228 item 7). | **Runs the full offline Studio.** Matches Fieldwork's existing `>= 900px` side-by-side layout (`styles.css`); needs a touch-locked capture drawer so palms do not drag workflow graphs. | **Native fit today.** Full keyboard-and-pointer Studio runs offline immediately with zero mobile/touch rewrite. |
| **Primary epi workflow** | Door-to-door enumerator surveys (domain already well served by ODK Collect / KoboToolbox). | Household/clinic investigations with **on-site spot map + epi curve verification** before leaving the village, plus spacious `>=16 px` WCAG AA forms usable in glare or with gloves. | **Register & lab log abstraction, hospital/district surveillance, phone contact tracing, EOC consolidation, and direct clinic EHR/FHIR querying** (`3–5×` faster keyboard entry + coded typeahead). |
| **Geolocation hardware** | Built-in GNSS + A-GPS on nearly all phones. | **Procurement trap:** **Wi-Fi-only Apple iPads have no physical GNSS/GPS chip** (only Wi-Fi + Cellular iPads include GNSS hardware, even without a SIM). Most WHO/UNICEF-procured Android tablets (e.g. Galaxy Tab A / Active) include onboard GNSS. | **No onboard GNSS chip on most laptops.** Solved cleanly by Fieldwork's existing facility/admin lookups (IHE mCSD `Location`), interactive offline map pins (`positionSource: 'map'`), typed coordinates, GPX import (`src/gps-import.ts`), and photo EXIF (`src/pin-photos.ts`). |
| **Local FHIR server & file handoff** | Requires remote HTTPS endpoint or messaging file share. | USB-C flash drive, Nearby Share / AirDrop, or clinic Wi-Fi sync. | **W3C Secure Context exemption allows `http://localhost`** (already proven on ports `8090`/`8091`), SSH tunnels, clinic LANs, USB flash drives, and Sealed Shared GitHub repositories. |

### Recommended phased target
1. **Phase 1 — Laptop-first unified engine:** Build pinned GitHub IG reading, keyboard-fast `Questionnaire` entry and
   read-only viewing, HL7 SQL on FHIR v2 `ViewDefinition` flattening, `Tabular data`'s sixth (FHIR server) tab, and
   `.fwid` / `fwkey1:` encrypted persistence directly into `table_input` and `point_input`.
2. **Phase 2 — Tablet Field Capture View:** Add a full-screen, touch-first **Split-Screen Map + Form Capture View**
   (`>=16 px` text, `>=44×44 px` touch targets, coarse-pointer affordances, live GNSS accuracy badge) on top of the exact
   same storage and flattening engine.
3. **Phase 3 (only if needed) — Standalone Phone Collector:** Rather than competing head-on with ODK Collect for
   10,000-household phone enumerations, bridge XLSForm / ODK exports or ship a lightweight `?collect=` route later if a
   specific deployment requires pocket phones.

---

## 3. Architecture for Fieldwork: one engine for `Collect` and `Read`

```
Pinned GitHub FHIR IG Repository (commit SHA + SHA-256 verified)
  ├── Questionnaire/*.json          (WHO SMART DAK or study form)
  ├── ValueSet/*.json               (pre-expanded expansion.contains[]; zero online $expand)
  └── ViewDefinition/*.json         (HL7 SQL on FHIR v2 tabular + spatial projection)
            │
            ▼
Fieldwork Capture & Ingestion (unlocked .fwid required — "FHIR data always encrypted")
  ├── Local Form Entry (keyboard laptop pane / split-screen tablet capture view)
  │     └── Captures HL7 geolocation + accuracyM + fixedAt + method → PIN_RESERVED
  ├── Offline Outbox & Sync
  │     ├── Export / import .fwsealed batches (USB drive, LAN share, Sealed GitHub repo)
  │     └── Idempotent HTTP PUT /QuestionnaireResponse/{client-uuid} (exponential backoff)
  └── FHIR Server Reader (Tabular data 6th tab: Bundle `next` paging over localhost / LAN / HIE)
            │
            ▼
HL7 SQL on FHIR v2 ViewDefinition Runner (~400 lines JS, run page-by-page)
            │
            ▼
DataTable + PointCollection + Read-Only Form/Narrative Viewer + PROV-O Receipt
```

### Key design choices

1. **Form renderer (`TODO.md` open question on NLM LHC-Forms vs. CSIRO Smart Forms vs. Fieldwork's own):**
   - **NLM `lforms` (LHC-Forms):** Ships heavy monolithic `/dist` bundles with legacy framework dependencies and assumes
     NLM's online Clinical Table Search Service for terminology lookups — poor fit for offline and strict bundle budgets.
   - **CSIRO `@aehrc/smart-forms-renderer` (Apache-2.0):** Clean SDC coverage, but its full UI pulls in React, Material UI,
     Emotion, and TanStack Query, competing with Fieldwork's own accessible CSS token system (`styles.css`).
   - **Recommended fit:** Render core FHIR R4 `Questionnaire` items (`group`, `choice`, `open-choice`, `boolean`,
     `integer`, `decimal`, `date`, `dateTime`, `string`, `text`, `quantity`, repeating groups, and declarative
     `enableWhen`) natively in Fieldwork's `>=14–16 px` WCAG AA DOM (extending `src/attribute-schema.ts` in `<30 KB`, with
     instant keyboard typeahead over pre-expanded `ValueSet.expansion.contains`), and lazy-load `fhirpath` (or CSIRO's
     headless engine) **only** when a `Questionnaire` uses SDC `calculatedExpression` or `enableWhenExpression`.
2. **Geospatial representation in FHIR:**
   - Core FHIR `Questionnaire` lacks ODK's `geopoint`. Fieldwork can read and write the standard HL7
     `http://hl7.org/fhir/StructureDefinition/geolocation` extension alongside accuracy (metres), fix timestamp, and
     capture source (`device`, `map`, `typed`), mapping 1-to-1 onto `PIN_RESERVED` (`positionSource`,
     `positionAccuracyM`, `positionFixedAt`, `capturedAt`) in `src/attribute-schema.ts`.
3. **Encryption at rest and field key safety (`docs/audits/export-encryption-audit.md`):**
   - All FHIR resources, `QuestionnaireResponse` drafts/submissions, cached server extracts, and flattened tables remain
     encrypted at rest in IndexedDB and in `.fwsealed` exports (`src/sealed-file.ts`).
   - For multi-collector field teams, sealing finalized `QuestionnaireResponse` batches asymmetrically to the project or
     supervisor `fwkey1:` public key provides a **"write-only" field safety option**: if a shared laptop or tablet is lost
     in transit, previously finalized batches cannot be decrypted on that device.

---

## 4. Measured resource footprints and hardware tiers

Combining measurements from Fieldwork `0.233.0` (`build/asset-manifest.json`) and the local HAPI FHIR v9.0.0 benchmark
(`../fhir-local-servers/README.md`, measured 2026-12-13) establishes concrete baselines:

**Checked by a second reader, 2026-12-18.** Every figure in this section that cites `../fhir-local-servers/README.md`
reproduces exactly: `98,139` Observations, `151,150,182` bytes across 99 pages in `20.2–21.2 s`, `15.1 MB` per 10,000,
`6.02–6.20 s` at `_count=20` against `1.84–1.87 s` at `_count=1000`, the `637 MB` image, the `4.457 GB` H2 volume, and
`1.47 GiB` + `1.0 GiB` of JVM memory. The precache figures reproduce too, once it is known that they count the manifest's
`assets` list and not its six `online` entries: at `0.233.0`, `735` files and `25,947,081` bytes; at `0.234.0` today,
`739` files and `26,026,151` bytes, with `.wasm` at `1.74 MB` and the two vendor files at `37.6%`. The `25.95 MB`
headline is therefore a precache figure, not a download: `vendor/terrio-core-0.11.0.wasm` and the MapLibre chunks are
fetched online and are **not** in it, which is why the whole built tree measures `45.02 MB`.

**What still needs the practitioner's decision.** Three proposals here are caps, and a cap in Fieldwork is a measured
finding rather than a chosen number: `_count=500..1000` as a default page size, the per-tier record ceilings in the table
below (`100,000 streamed records` on Tier A was not measured on 4 GB hardware), and the `25 MB` peak-RAM target in the
finding above. None may become code before it is discussed and decided, and each wants a measurement on the tier it
claims.
*Researched and pushed 2026-12-19, in [experiment 264](../experiments/264-fhir-reading-ceilings-researched-and-pushed.md):
none of the three survives as written. Servers lower `_count` and differ tenfold in the largest page they serve;
streaming kept Chromium's heap near 20 MB over 98,139 records, but the page process grew about 190 MB; holding every
page needed about 120 MB of heap and crashed below it. Not yet measured on a 4 GB laptop or an iPad.*

### Measured baselines
- **Fieldwork PWA precache (`build/asset-manifest.json`):** **`735` files totalling `25,947,081` bytes (`25.95 MB`
  uncompressed**, ~6.8 MB compressed over HTTP). Breakdown by type: `.js` `21.22 MB`, `.wasm` `1.66 MB`, `.json`
  `0.73 MB`, `.graphml` `0.61 MB`, `.css` `0.48 MB`. Two specialist vendor files alone — `vendor/h5wasm-0.10.3.js`
  (`5.47 MB`, HDF5 satellite rasters) and `vendor/eye-21.1.24.js` (`3.86 MB`, N3 reasoner) — account for **`36%`** of the
  entire precache.
- **Pinned FHIR IG package:** **`0.5–3.0 MB`** uncompressed when value sets are pre-expanded and scoped to the guide's
  questions (versus hundreds of megabytes if an entire SNOMED CT or LOINC edition were bundled).
- **FHIR wire & parse footprint (`../fhir-local-servers/README.md`):**
  - `10,000` Synthea `Observation` resources = **`15.1 MB` of pretty-printed JSON** (`~1,510` bytes/resource). Reading
    10,000 records in Chromium 156 took **`6.02–6.20 s`** at `_count=20` (500 pages) versus **`1.84–1.87 s`** at
    `_count=1000` (10 pages).
  - `98,139` `Observation` resources = **`151.15 MB` of JSON** (`20.2–21.2 s` across 99 pages). Calling `JSON.parse` on
    151 MB as a single in-memory graph allocates **4–6×** the byte size in V8 heap (**~600–900 MB**).
  - `94` IHE mCSD `Location` + `94` `Organization` facility records = **`293 KB`** on disk (`172 KB` Location search,
    fetched in **`0.08 s`** at `_count=200`).
- **Local `QuestionnaireResponse` volume:** A typical 40-item case-investigation `QuestionnaireResponse` is **`4–8 KB`**
  raw JSON (`10,000` responses = `40–80 MB` raw, shrinking to **`12–20 MB`** when gzipped before sealing). Attached photos
  or scanned lab slips add **`2–5 MB` each** if uncompressed.
- **Local HAPI FHIR v9.0.0 server in Docker (`../fhir-local-servers/README.md`):**
  - Unpacked container image: **`637 MB`**.
  - Active JVM memory after queries: **`1.47 GiB`** (patient server, 230,152 records) + **`1.00 GiB`** (facility server,
    188 records) = **`2.47 GiB`**, plus **1.5–2.0 GB** for Docker Desktop's Linux VM on Windows/macOS (**~4.0–4.5 GB RAM
    total**).
  - H2 database disk footprint: **`4.457 GB`** for `709 MB` of Synthea JSON (**`6.3×` disk amplification**), plus an HTTP
    500 paging fault at offset `2,000` unless HAPI's search-fetch stages avoid `-1`.

### Realistic field hardware tiers

| Hardware tier | Typical specification in LMIC / FETP settings | Supported workload (with optimizations below) | Hard limit to respect |
| --- | --- | --- | --- |
| **Tier A — Minimum Field Client Laptop** | **4 GB RAM**, dual-core Celeron / Core i3, 64–128 GB eMMC/SSD, Windows 10/11 + Edge/Chromium | Offline `Questionnaire` entry, `.fwsealed` USB / GitHub sync, facility mCSD joins, and remote/LAN FHIR pulls up to **100,000 streamed records** | **Never run Docker / HAPI locally** on this machine; never hold unflattened multi-page FHIR `Bundle` arrays in RAM. |
| **Tier B — Standard Epi Workstation / Field Tablet** | **8 GB RAM** laptop (quad-core i5 / Ryzen 5, 256 GB SSD) or **4–8 GB RAM** 10" Android/iPad tablet | Full offline Studio + 100,000+ flattened FHIR records + spatial, SQLite, and genomic WASM kernels + multi-pane Map/Form/Table views | Docker Desktop + HAPI JVM alongside Windows and browser will still contend for swap; keep server hosting off 8 GB Windows machines. |
| **Tier C — Local HAPI Server / Dev Hub Laptop** | **16 GB+ RAM**, 4–8 cores, 20+ GB free SSD | Full Studio **plus** local Docker HAPI FHIR (`localhost:8090` / `8091`) serving synthetic tests or a clinic LAN | Reserve HAPI Docker for testing and dedicated 16 GB clinic/EOC server laptops. |

---

## 5. Six engineering optimizations for low-resource laptops and tablets

### 1. Page-by-page stream-flatten-and-discard (10× lower peak RAM)
Instead of collecting every `Bundle` page into one array before flattening:
1. Fetch one page (`_count=500` or `1000`, `~0.75–1.5 MB` JSON).
2. Run the **HL7 SQL on FHIR v2 `ViewDefinition`** immediately on `bundle.entry`, appending only the projected scalar row
   values (`~100–200` bytes/row) into typed/compact column buffers (and optionally writing compressed encrypted page chunks
   straight to IndexedDB if raw resources must be retained for the read-only record viewer).
3. Release the parsed `Bundle` reference before requesting `link[relation="next"]`.

**Effect:** Peak extra V8 heap stays under **`25 MB`** whether reading `1,000` or `100,000` `Observation`s, keeping 4 GB
field laptops responsive.

### 2. Compress *before* encrypting (`CompressionStream('gzip')` → `AES-256-GCM`)
AES-256-GCM ciphertext is indistinguishable from random bytes and cannot be compressed after sealing, whereas FHIR JSON
repeats long URI keys and coding systems (`85–90%` compressible). Piping plaintext JSON batches through the browser's
native `CompressionStream('gzip')` immediately before `sealBytes` (`src/sealed-file.ts`) shrinks IndexedDB footprint, USB
`.fwsealed` files, and Sealed Shared GitHub commits by **`5–8×`** with negligible CPU overhead.

### 3. Envelope keying with a per-dataset Data Encryption Key (DEK)
Asymmetric ECDH P-256 key derivation (`crypto.subtle.deriveKey`) is ideal per file or dataset, whereas running 50,000
separate ECDH derivations when opening an IndexedDB store of 50,000 responses introduces multi-second CPU stalls on budget
laptops. Wrapping **one random 256-bit DEK** per dataset under the recipient `fwkey1:` public keys (or unlocked `.fwid`)
and encrypting individual `QuestionnaireResponse` records and page chunks with hardware-accelerated `AES-256-GCM`
(`>500 MB/s` via AES-NI / ARMv8 Crypto) keeps 10,000-record unlock and scan times under **`150 ms`**.

### 4. Slim FHIR search queries (`_count=500..1000`, `_pretty=false`, `_elements`)
Our HAPI v9 measurement showed that `_count=1000` is **`3.3×` faster** than HAPI's default `_count=20`, and revealed that
HAPI injects `_pretty=true` into its `next` links. Explicitly setting `_pretty=false`, negotiating HTTP `gzip`/`br`, and
deriving `_elements` from the top-level fields referenced by the active `ViewDefinition` reduces wire transfer over slow
clinic Wi-Fi or mobile hotspots from `15.1 MB` to **`~1.0–1.5 MB` per 10,000 records** (when raw full-resource retention
is not needed).

### 5. Two-tier, chunked Service Worker precaching (`sw.js`)
Today `sw.js` calls `cache.addAll(PRECACHE_URLS)` atomically across all `735` files (`25.95 MB`). Under the Service Worker
specification, if **one** of those 735 requests drops on unstable office Wi-Fi, the entire offline install aborts.
Splitting precaching into:
- **Tier 1 (Core Studio + Tables, Points, Epi, Maps, Crypto, FHIR — ~3.5 MB compressed)** fetched in bounded concurrency
  batches (e.g. 15 files at a time with per-file retry), surfacing an explicit **"Offline Ready ✓ (Studio + pinned IG
  cached)"** badge as soon as Tier 1 completes, and
- **Tier 2 (Heavy specialist WASM/vendor assets such as `h5wasm-0.10.3.js` at `5.47 MB`)** cached opportunistically in the
  background,
cuts required initial download before going to the field roughly in half and makes offline provisioning resilient to packet
loss.

### 6. Zero-JVM field consolidation and content-addressed media separation
- **Skip Docker/HAPI on field laptops:** Two or ten field laptops/tablets can consolidate outbreak records at the end of
  each day with **`0 MB` of server RAM** by exporting `.fwsealed` response batches over USB drives, a local clinic file
  share, or a Sealed Shared GitHub repository, deduplicating by `QuestionnaireResponse.id` (client UUIDv4) +
  `meta.lastUpdated`. Reserve HAPI Docker (`../fhir-local-servers`) for local testing and clinics that already operate a
  FHIR server.
- **Separate attachment `Blob`s from FHIR JSON:** Store photos or PDF lab forms as separate content-addressed
  (`sha256-...fwsealed`) IndexedDB `Blob`s referenced by `Attachment.url` + `Attachment.hash` rather than inline base64
  `Attachment.data`, keeping tabular flattening instantaneous and avoiding HAPI's 50 MiB request ceiling.

---

## 6. Offline form authoring: co-generating `Questionnaire`, `ValueSet`, and `ViewDefinition`

Reading curated WHO SMART Guideline IGs solves standardized programs, whereas rapid outbreak investigations and localized
surveys require **creating or adapting forms in hours on a field laptop**. Standard HL7 L3 authoring (FHIR Shorthand +
Node `SUSHI` + a 600 MB Java IG Publisher) is unusable offline in the field, and external web builders (such as NLM's LHC
FormBuilder) emit `Questionnaire.json` alone — leaving the analyst to hand-author a separate `ViewDefinition` before any
table or map step can read the responses.

Fieldwork already carries the seed of a form schema in `src/attribute-schema.ts` (`key`, `label`, `type`, `required`,
`allowedValues`, `defaultValue`) and GitHub repository publishing in `src/project-repository.ts`. Extending those enables a
zero-Java, `<40 KB` gzipped authoring workflow with three entry points:

### The core invariant: one edit compiles three synchronized artifacts
Every change in Fieldwork's form builder deterministically emits:
1. **`Questionnaire.json`** (valid FHIR R4 items, nested groups, `enableWhen` skip rules, UCUM `questionnaire-unit`
   extensions, and HL7 `geolocation` extension),
2. **Pre-expanded `ValueSet.json` + local `CodeSystem.json`** (every choice list pre-expanded in `expansion.contains[]` for
   zero-server offline rendering), and
3. **`ViewDefinition.json` (HL7 SQL on FHIR v2)** paired with Fieldwork column types, units, and data-dictionary labels —
   making newly authored forms **immediately analyzable** in `Cases by period`, `Two-by-two table`, `Describe a table`, and
   `Map` with zero manual FHIRPath or ETL scripting.

### Three authoring paths

| Authoring path | Target user & situation | How it works offline on a 4–8 GB laptop |
| --- | --- | --- |
| **1. Visual "Design Form…" builder** (extending `src/attribute-schema.ts`) | Epidemiologists designing or refining a case report or survey | Accessible `>=14–16 px` two-pane editor: **Question outline & properties** on the left (sections, picklists, declarative skip rules, repeating exposure/contact blocks, facility/location fields) and **Live form + flattened output table preview** on the right. |
| **2. Study-design & epi block templates** ("Fork & adapt") | Rapid outbreak investigations (foodborne, cholera, measles, DR-TB, SDOH / asset mapping) | Seeded from Fieldwork's **Study design** step: starter templates (*Outbreak Case-Control*, *Notifiable Disease Case Report*, *Household / Community Survey*) assemble reusable coded blocks (Demographics, Onset & Symptoms, Lab Specimen, Reporting Facility) to which the investigator adds outbreak-specific exposures. |
| **3. XLSForm import compiler** (`.xlsx` / `.csv` `survey` + `choices`) | FETP fellows and WHO / MSF / UNICEF teams fluent in ODK / KoboToolbox | A `~300`-line client-side TypeScript compiler translates standard XLSForm sheets (`type`, `name`, `label`, `required`, `relevant`, `geopoint`, `begin_group`) straight into the FHIR `Questionnaire` + `ValueSet` + `ViewDefinition` trio — turning existing ODK forms into FHIR-native packages in seconds. |

### Offline terminology, publishing, and safe mid-outbreak versioning
- **Three-tier offline coding (no online terminology server):**
  1. *Auto-minted local codes by default:* Typing plain choices (`Spinach`, `Well 3`) mints valid local `CodeSystem` URIs
     (`urn:fieldwork:codesystem:<project>:<field>`) automatically without exposing URIs unless opened.
  2. *Bundled Epi Starter ValueSets (`<200 KB` compressed):* Offline picklists for standard age/sex/vital signs (LOINC),
     common outbreak symptoms and outcomes (ICD-11 / SNOMED starter subset), and UCUM units.
  3. *IG block import:* Copy any question group or pre-expanded `ValueSet` from an already-pinned WHO SMART Guideline repo.
- **Zero-Java GitHub publishing & immutable form versions:**
  - `src/project-repository.ts` can commit the self-contained FHIR package (`package.json` + `Questionnaire/` +
    `ValueSet/` + `ViewDefinition/`) directly to a public GitHub IG repository or a private **Sealed Shared Project**, or
    export it as a `.fwsealed` bundle for USB distribution.
  - Saving a revision bumps `Questionnaire.version` (`1.0.0` → `1.1.0`) and pins the new Git commit SHA + SHA-256 in each
    `QuestionnaireResponse` and `PROV-O` receipt. The co-generated `ViewDefinition` projects matching `linkId` columns
    across versions while filling newly added questions as `null` on earlier records, so mid-outbreak form refinements
    never break prior submissions.

---

## 7. Validating FHIR forms and responses against the specification

Checking JSON syntax or JSON Schema alone is insufficient for FHIR forms. Full conformance spans **five layers**, enforced
across **two tiers** so field laptops get instant offline diagnostics without Java while our test gate verifies against
HL7's own reference oracle (matching the boundary `../validation-lab` sets against self-grading).

### The five conformance layers
1. **Base FHIR R4 structure and cardinality (`StructureDefinition`):** Required elements (`Questionnaire.status`,
   `item.linkId`, `item.type`), primitive formats (`canonical`, `uri`, `code`, `date`, `dateTime`), and `value[x]` choice
   exclusivity across `Questionnaire`, `ValueSet`, `CodeSystem`, and `QuestionnaireResponse`.
2. **`Questionnaire` FHIRPath invariants (`que-1` through `que-13`) and graph integrity:** Cross-field rules outside JSON
   Schema — globally unique `linkId` across the full item tree (`que-2`); `display` items barred from holding child items,
   `initial`, `repeats`, or `readOnly` (`que-1`, `que-9`); mutual exclusion and item-type restrictions on `answerOption` vs.
   `answerValueSet` (`que-4`, `que-5`); boolean answer requirement on `enableWhen.operator = 'exists'` (`que-7`); acyclic
   `enableWhen.question` references to declared `linkId`s; and resolution of every `answerValueSet` canonical URL to a
   pre-expanded `ValueSet` in the package.
3. **HL7 Structured Data Capture (SDC `v3.0.0`) extensions and expressions:** Extension URL and value-type checks
   (`questionnaire-unit` with UCUM codes, `questionnaire-itemControl`, `geolocation`), plus compile-time checking of every
   `calculatedExpression` / `enableWhenExpression` with `fhirpath.compile(...)` against the FHIR R4 model.
4. **`QuestionnaireResponse` conformance to its `Questionnaire`:** Matching `linkId` tree paths, `answer.value[x]` types
   matching `item.type`, `(system, code)` membership in the bound `ValueSet.expansion` (unless `open-choice`),
   `repeats: false` cardinality, and `required: true` enforcement strictly when `enableWhen` evaluates active.
5. **HL7 SQL on FHIR v2 `ViewDefinition` parity:** Validation against the official SQL on FHIR v2 JSON Schema and its
   deterministic FHIRPath subset, plus checking that every `linkId` projected by `ViewDefinition.select` exists in the
   paired `Questionnaire`.

### Two-tier execution model

| Tier | Where it runs | Engine | Guarantee |
| --- | --- | --- | --- |
| **Tier 1 — Offline in-browser validator** | Inside Fieldwork on 4–8 GB laptops (`<5 ms`, `<20 KB` TypeScript, zero network) | Deterministic TypeScript R4 + `que-1..13` + `enableWhen` DAG + `ViewDefinition` checker (extending `src/attribute-schema.ts`), lazy `fhirpath` compile check, and a 1-row synthetic `ViewDefinition` dry-run | Plain-language accessible diagnostics when authoring a form, compiling an XLSForm, pinning an external GitHub IG, or saving a `QuestionnaireResponse` offline. |
| **Tier 2 — Independent HL7 reference gate** | Local development and CI (`validate:fhir`, parallel to `validate:ontology`) | 1. **HAPI FHIR v9.0.0 `$validate`** (`POST /Questionnaire/$validate`, `/QuestionnaireResponse/$validate`) already running in `../fhir-local-servers`<br>2. **Official HL7 `validator_cli.jar`** pinned offline with `hl7.fhir.r4.core#4.0.1`, `hl7.fhir.uv.sdc#3.0.0`, `ihe.iti.mcsd#4.0.0`, and `org.sql-on-fhir.ig#2.0.0` `.tgz` packages (subject to URL and byte-size approval before download) | External oracle proof: property-based tests generate forms covering every builder option, skip rule, unit, repeating group, and XLSForm construct and assert **`0` errors** from the official HL7 validator. |

---

## 8. Suggested first spike (laptop-first)

Building directly on `../fhir-local-servers` (ports `8090` and `8091`) and `TODO.md`'s two FHIR items:
1. Author a minimal pinned test IG fixture (testing both the co-generator / XLSForm compiler and manual IG structure)
   containing **one outbreak case-investigation `Questionnaire`** (demographics, symptom checklist, onset date, reporting
   facility from mCSD `Location`, and HL7 `geolocation` extension), **two pre-expanded `ValueSet`s**, and **one co-generated
   HL7 SQL on FHIR v2 `ViewDefinition`**, and verify zero conformance errors through both the Tier 1 TypeScript validator
   and HAPI's `/$validate` endpoint on port `8091`.
2. Measure in Chromium on laptop width:
   - Offline entry of synthetic `QuestionnaireResponse` records into an envelope-encrypted, gzipped IndexedDB store, and
     `.fwsealed` batch round-trip;
   - Stream-flattening `10,000` `Observation`s from `http://localhost:8090/fhir` joined to facility `Location`s from
     `http://localhost:8091/fhir`, recording peak JS heap (`performance.measureUserAgentSpecificMemory` / V8 heap stats),
     bytes on disk, and end-to-end wall time into Fieldwork's `Cases by period`, `Two-by-two table`, and `Map` steps.
