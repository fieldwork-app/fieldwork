# 264 · Ceilings for reading FHIR in a browser, researched and pushed

_Created 2026-12-19 · Updated 2026-12-19_

**Status:** tried, on one computer. The three ceilings the FHIR research note proposed were researched and then pushed
in Chromium and WebKit against a local HAPI server. None of them survives as written. What replaces them is a rule
that adapts to the server and the browser, not a number. No Fieldwork code reads FHIR yet, so nothing here is built.

## What was asked

TODO item 6 of 0.235 named three proposals from
[the FHIR research note](../research/fhir-field-collection-and-resource-optimization-2026-12-17.md): a default page
size of `_count=500..1000`, per-tier record ceilings (*100,000 streamed records* on a 4 GB laptop), and a **25 MB**
peak of extra browser memory. The practitioner, 2026-12-19: *"We should research those targets and how the ceiling
adapts to a browser based setting. Any ceiling is researched and tested not assumed."*

## What governs each ceiling (desk research, 2026-12-19)

Read from the specifications, vendor documents and browser source; each is listed under [Sources](#sources). Source
code was read on its main branch that day, so it says what that code did then.

- **The page size belongs to the server, not the client.** FHIR R4 and R5 call `_count` an instruction the server
  must not exceed and may lower. Documented defaults and largest pages:

  | Server | Default | Largest | Above the largest |
  | --- | ---: | ---: | --- |
  | HAPI FHIR core | 10 | 50 | lowered without a word |
  | HAPI JPA starter (the image used here) | 20 | none unless set | lowered without a word |
  | Firely Server | 10 | 50 | lowered |
  | AWS HealthLake | not stated | 100 | **refused** as invalid |
  | Smile CDR | 50 | 250 | lowered |
  | Azure Health Data Services | 10 | 1,000 | lowered, with a warning in the bundle |
  | Google Cloud Healthcare | 100 | 1,000 | may return fewer |
  | Medplum | 20 | 1,000 | not stated |

  So a fixed `_count` of 500 to 1,000 is lowered on half of these servers and refused on one. A reader has to count
  the records each page actually holds.
- **A tab's memory limit depends on the browser and the device.**
  - Chromium sizes the JS heap from the machine's memory: about half of it on a desktop and a quarter on Android, up to
    4 GB. That is about 2 GB on a 4 GB laptop and about 1 GB on a 4 GB Android tablet. These are worked out from V8's
    source, not measured.
  - WebKit's limit on iPads is not published. A comment on WebKit bug 277848 gives about 1.5 GB for iPhones, lower on
    iPhones with less memory.
- **What a page can learn at run time differs by browser.**
  - Chromium gives `performance.memory.jsHeapSizeLimit` and `navigator.deviceMemory`.
  - Safari, and so every iPad, gives no memory figure at all. An adaptive rule there can only use what it measures
    itself: the time and bytes of each page.
- **No published FHIR client adapts its page size.** The closest pattern is Apache Beam's `BatchElements`, which times
  each batch and fits a fixed cost plus a cost per element.
- **Field hardware.** DHIS2's device guide recommends 3 GB or more for tablets and 4 to 8 GB for Chromebooks. No
  survey of health-programme hardware across countries was found.

## The trial

`scripts/memory_trial.mjs` and `scripts/memory_matrix.sh` in `../fhir-local-servers` (local only, no remote), with
every run's line in `trials/`.

- **The data:** all 98,139 Observations on the local HAPI 9.0.0 server, about 128 MB of JSON.
- **Two ways of reading:**
  - **hold:** keep every parsed page, flatten at the end;
  - **stream:** flatten each page into six columns as it arrives, then let the page go.
- **The check on the result:** a SHA-256 over the flattened rows, sorted by id.
- **Memory:** the page process's resident memory in both engines, and the JS heap in Chromium only (WebKit has no
  call for it). Each is reported as growth over the page's starting figure.
- **The computer:** Apple M3 Max, 36 GB; Chromium 156 and WebKit 27.2 under Playwright.

### Validation record, 2026-12-19

**52 runs** read all 98,139 records: page sizes 20 (once), 200, 1,000, 5,000 and 10,000 (three times each), both
methods, both engines. **Every run produced the same table**, digest `be5d9f7f1e47467b`.

| Page size | Time | JS heap, hold | JS heap, stream | Process, hold | Process, stream |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 20 | 169–184 s | 121 MB | 14 MB | 309–358 MB | 197–211 MB |
| 200 | 29–32 s | 118 MB | 19 MB | 306–339 MB | 178–192 MB |
| 1,000 | 18–20 s | 116–117 MB | 19–28 MB | 337–393 MB | 189–215 MB |
| 5,000 | 21–22 s | 113 MB | 36–42 MB | 350–414 MB | 224–312 MB |
| 10,000 | 27–28 s | 107–139 MB | 48–60 MB | 356–465 MB | 290–415 MB |

The JS heap columns are Chromium's; the process columns cover both engines. The slowest single page took 0.6 s at
200, 0.75 s at 1,000, 2 s at 5,000 and 4 s at 10,000.

**Pushed: Chromium with its heap limit lowered**, page size 1,000, one run at each limit:

| Heap limit | hold | stream |
| ---: | --- | --- |
| 256, 160, 128 MB | reads all; heap peak 117–126 MB | reads all; heap peak 19–20 MB |
| 112, 96, 64, 48, 32, 24 MB | **the page crashed**, its heap at the limit | reads all, same table; heap peak 16–20 MB |

## What the measurement found

1. **Holding the pages has a ceiling; streaming did not reach one.**
   - Holding needed about 120 MB of heap for these records and crashed under any limit below that.
   - Streaming read everything under a 24 MB limit. What it keeps is the flattened rows, about 14 MB for 98,139 rows,
     or roughly 150 bytes a row.
   - So under streaming the ceiling is set by the rows a step keeps, not by the pages read.
2. **The "25 MB" target holds for the heap and not for the page.**
   - Streaming at 1,000 kept Chromium's heap near 20 MB.
   - The page process still grew by about 190 MB in both engines, whatever the heap limit.
   - That growth is outside the JS heap. What it is (network buffers, memory not handed back, the renderer's own
     caches) is not established.
3. **The page size has a best value, and it is not a constant.**
   - 1,000 was fastest and lightest here. Below it, round trips dominate (20 a page took nine times as long). Above
     it, each page costs more heap and more time.
   - Where the best value lies depends on the server's round trip and its limit, so it differs by server and network.
4. **Past its limit the page crashed, every time it was pushed there.**
   - An earlier run at 96 MB looked hung for eight minutes. That was this trial's own sampler, waiting for an answer
     from a page that had already crashed. It was fixed, and the rerun crashed cleanly.
   - That one run, stopped by hand, is kept apart in `trials/memory-heapcap-interrupted.jsonl`.

## What this suggests, for the practitioner to decide

None of it is a ceiling. Decided 2026-12-19: adaptive (see Updates).

- **Stream, never hold.** Flatten each page as it arrives. This is the note's own proposal, now measured.
- **Let the page size follow what each page shows.**
  - Ask for a size, and read what the server actually returned.
  - Grow the size while a page stays quick, and shrink it when a page is slow or refused.
  - This works in every browser, Safari included, because it uses only time and bytes.
- **Find the memory ceiling at run time where the browser says it.**
  - In Chromium, the heap limit the page reads from `jsHeapSizeLimit` sets how many rows a step may keep.
  - In WebKit nothing is said, so the brink has to be found on the devices themselves.

## What would close it

- The same matrix on a 4 GB Windows laptop in Edge or Chromium, and on a real iPad: the two devices the note's tiers
  name. Neither was available.
- Over a network rather than one computer, where the round trip changes the best page size.
- Records of other types, and with `_elements` to slim them.
- What the page process's growth outside the heap is made of.

## What this does not establish

- That a 4 GB laptop or an iPad behaves like this Mac. Lowering V8's heap limit imitates a smaller heap, not a smaller
  machine: the operating system, other tabs and swap are not in it.
- That a WebKit page survives any given size. WebKit's limit was never reached here, and it can't be lowered from
  outside.
- Encryption, which Fieldwork requires for FHIR data: nothing here encrypts, and sealing each page will cost memory
  and time of its own.
- Anything about a server other than this HAPI, or about 98,139 records being a large or a small read.

## Updates

- **2026-12-19, decided: adaptive.** The practitioner, on the rule suggested above: *"Yes adaptive"*. Recorded as the
  direction `fhir-reading-adapts-to-server-and-browser` in `docs/directions.json`, and written into TODO's FHIR server
  item. Nothing is built: Fieldwork has no FHIR reader yet, and the constants the rule needs are to be measured.

## Sources

Read 2026-12-19, web pages only; no file was downloaded.

- FHIR search, [R4](https://hl7.org/fhir/R4/search.html) and [R5](https://hl7.org/fhir/R5/search.html).
- HAPI FHIR: [paging](https://hapifhir.io/hapi-fhir/docs/server_plain/paging.html),
  [BasePagingProvider.java](https://github.com/hapifhir/hapi-fhir/blob/master/hapi-fhir-server/src/main/java/ca/uhn/fhir/rest/server/BasePagingProvider.java),
  the JPA starter's [AppProperties.java](https://github.com/hapifhir/hapi-fhir-jpaserver-starter/blob/master/src/main/java/ca/uhn/fhir/jpa/starter/AppProperties.java)
  and [application.yaml](https://github.com/hapifhir/hapi-fhir-jpaserver-starter/blob/master/src/main/resources/application.yaml).
- [Azure Health Data Services search](https://learn.microsoft.com/en-us/azure/healthcare-apis/fhir/overview-of-search);
  Google Cloud Healthcare [fhir.search](https://docs.cloud.google.com/healthcare-api/docs/reference/rest/v1/projects.locations.datasets.fhirStores.fhir/search)
  and [search best practices](https://docs.cloud.google.com/healthcare-api/docs/how-tos/best-practices-fhir-search);
  [AWS HealthLake search parameters](https://docs.aws.amazon.com/healthlake/latest/devguide/reference-fhir-search-parameters.html);
  [Medplum paginated search](https://www.medplum.com/docs/search/paginated-search);
  [Firely Server settings](https://docs.simplifier.net/projects/Firely-Server/en/latest/setting_up_firely_server/appsettings_reference.html);
  [Smile CDR search settings](https://smilecdr.com/docs/configuration_categories/fhir_search.html).
- V8's heap sizing, [heap.cc](https://github.com/v8/v8/blob/main/src/heap/heap.cc) and
  [heap.h](https://github.com/v8/v8/blob/main/src/heap/heap.h); [pointer compression](https://v8.dev/blog/pointer-compression);
  [browser memory limits](https://textslashplain.com/2020/09/15/browser-memory-limits/) (Eric Lawrence, updated
  2023-11-29); Chromium's [out-of-memory notes](https://chromium.googlesource.com/chromium/src/+/main/docs/memory/oom.md).
- WebKit: [MemoryPressureHandler.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WTF/wtf/MemoryPressureHandler.cpp);
  [bug 277848](https://bugs.webkit.org/show_bug.cgi?id=277848).
- What a page can read: [MDN browser-compat-data](https://github.com/mdn/browser-compat-data);
  Chromium's [device memory rounding](https://github.com/chromium/chromium/blob/main/third_party/blink/common/device_memory/approximated_device_memory.cc)
  and [memory_info.cc](https://github.com/chromium/chromium/blob/main/third_party/blink/renderer/core/timing/memory_info.cc);
  the [Device Memory draft](https://www.w3.org/TR/device-memory/), discontinued 2026-10-20.
- [Apache Beam BatchElements](https://beam.apache.org/releases/pydoc/current/apache_beam.transforms.util.html).
- [DHIS2 mobile device specifications](https://docs.dhis2.org/en/implement/android-implementation/mobile-device-specifications.html),
  revised 2025-07-15.
