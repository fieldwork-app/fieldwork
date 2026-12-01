# Ontology: gaps and drift

_Created 2026-11-29 · Updated 2026-12-01_

Asked by the practitioner, 2026-11-29: *"It's probably about time to actually conduct an ontology audit for gaps,
drifts, etc."* Raised while designing the literature steps' terms ([232](../experiments/232-terms-looked-up-and-appraised.md)),
which found the search's 12 terms aligned to no standard.

**Result:** the checks in the build gate all pass, and they do not cover most of what is wrong. Of the 54 live widgets,
none records its ontology mapping as complete. A third of what the vocabulary declares is never said by any receipt,
and 88 terms are referenced by nothing at all. The record of how the vocabulary stands against standards was last
measured on 2026-10-13, when the vocabulary was half its present size.

## What the gate already checks, run 2026-11-29

| Check | Result |
| --- | --- |
| `validate:ontology`, SHACL over the ontology | conforms, no results |
| `validate:ontology-coupling`, every `fw:` term in `src/` declared | 767 asserted, 0 undeclared |
| `validate:widgets` | passes; parity recorded for 39 of 77 widgets, 3 behind their current release |
| `validate:port-contracts` | 3 ports reachable and undeclared (ceiling 12): `case_series.cases`, `compare_point_sets.movedCenter`, `compare_point_sets.originalCenter` |
| `validate:naming` | 77 node types, 0 violations |
| `validate:vocabulary`, withdrawn glossary terms | 128 occurrences of 1 term (ceiling 131) |

Each answers one direction: **everything the code says is declared.** None asks the other direction, whether what is
declared is said, or whether what is said is aligned, labelled, shaped and current.

## Findings

### 1. No live widget's ontology mapping is complete

Each release records `ontology.status`. Across the 54 live widgets (77 less the 23 retired), the latest releases:

| Status | Widgets |
| --- | --- |
| mapped | **0** |
| partial | 38 |
| gap | 16: `append_rows`, `apply_ruleset`, `detect_unusual_counts`, `group_table`, `line_input`, `map_image_input`, `measure_distance`, `polygon_input`, `regression`, `relate_table`, `select_rows`, `space_time_scan`, `study_design`, `table_input`, `transmission_chains`, `two_by_two` |

Seven of the sixteen emit `fw:` terms of their own (`space_time_scan` 37, `two_by_two` 30, `relate_table` 29,
`regression` 28, `map_image_input` 11, `study_design` 8, `transmission_chains` 8, `polygon_input` 7), so *gap* there
means the terms exist and are not mapped to anything outside the project, not that the receipt is empty.
**Cost:** a reader of a receipt cannot follow most of it into any vocabulary but this one.

### 2. Declared and never said

Of 1,014 declared `fw:` classes and properties, 227 appear in no `src/*.ts`. Searching all code (`src/`, `scripts/`,
the N3 rules) and counting a bare quoted name as use leaves **168 that no code says**. Of those, 38 are referenced only
by shapes or examples, and **88 are referenced by nothing**, not even another ontology statement:

| Where declared | Referenced by nothing | What they are |
| --- | --- | --- |
| `ontology/fieldwork.ttl` | 50 | among them the Find health facilities match (`matchOutcome`, `matchedRegister`, `registerFacilityName`, `registerFacilityId`, `nameMatchScore`), the remote request budget (`maximumTransferBytes` and six more), the micro-workflow's properties (`compositionId`, `compositionVersion`, `compositionStage`, `memberNode`, `compositionParameter`, `parameterName`, `parameterValue`), `noteRelatesTo`, `wroteNote`, `contributorRole` |
| `ontology/response-timeliness.ttl` | 23 | the 7-1-7 module of [200](../experiments/200-operational-epidemiology.md): milestones, intervals, bottlenecks; no widget asserts it yet |
| `ontology/runtime.ttl` | 7 | |
| `ontology/examples/old-naledi.ttl` | 6 | example only |
| `ontology/jurisdictions.ttl` | 2 | |

Three carry `fw:implementationStatus "implemented"` and are said by no code. Spot-checked by word in `src/`: none of
`matchOutcome`, `registerFacilityName`, `nameMatchScore`, `maximumTransferBytes`, `compositionId`, `wroteNote`,
`daysToDetect`, `coverageDecision`, `noteRelatesTo`, `drawOrder` appears, so these are not hidden by receipts that
build a term's name at run time (`fw:${…}`, which `src/catchments.ts`, `src/geoprivacy.ts` and others do for classes).

**Two kinds of drift inside this:**
- **A retirement left half done.** `fw:MicroWorkflow` is retired (2026-11-07) with the standard trio; its seven
  properties carry no status at all and still read as current.
- **A module with no status.** `response-timeliness.ttl` declares a domain no widget has reached. Its terms are
  neither *proposed* nor *implemented*; only 2 of its statements carry a status.

**Cost:** a declared term reads as something Fieldwork says. A reader, or a person writing a SPARQL query against a
receipt, will look for terms that never appear.

### 3. Status is mostly unstated, and wrong once

921 of the 1,014 terms carry no `fw:implementationStatus`; 61 are *implemented*, 26 *proposed*, 6 *retired*. One is
wrong: `fw:portType` is *proposed* and the code asserts it.

### 4. Alignment to standards, and its record, are stale

`ontology/vocabulary-basis.json` was measured on 2026-10-12 (462 terms, 76 aligned) and re-measured on 2026-10-13 (515
terms), and not since. Today, counting a term as aligned when it carries an equivalence, a SKOS match, `rdfs:seeAlso`,
or a sub-class or sub-property of a term outside the project: **118 of 1,014**, about one in nine. The two counts are
not of the same thing (the file's method is its own, and the sub-class reading here is broader), so the rise from 76
to 118 is not a measured improvement. What is plain: the vocabulary has doubled since its alignment was last
recorded, and the literature search's 12 terms, added 2026-11-28, align to nothing.

### 5. Unlabelled terms

431 of the 1,014 have no `rdfs:label`: the Compare point sets results (`centerShift`, `displacementMedian` and the
rest), the geomask parameters (`innerRadius`, `outerRadius`, `randomSeed`), and many counts. 7 classes have no
`rdfs:comment`. A receipt shown in the Inspector can only name such a term by its identifier.

### 6. Classes said without a shape

Of 106 classes the code asserts, **61** are the target of no SHACL shape (`sh:targetClass`). Their receipts conform
because nothing is checked. Shapes reached by other targets (`sh:targetSubjectsOf` and the like) were not counted, so
61 is an upper bound.

### 7. One namespace, two prefixes

Receipts in `src/` bind `http://purl.org/dc/terms/` as both `dcterms:` and `dct:`. In the ontology's examples, `ex:`
is bound to two different IRIs (`urn:fieldwork:example:gadm:` and `urn:fieldwork:example:stac:`), and
`urn:fieldwork:example:gadm:` is also `sample:`. Valid RDF; a reader comparing two receipts sees different words for
one thing.

## What this proposes, in order

1. **Add the missing direction to the gate**, recorded as a ceiling, not a refusal, as `validate:vocabulary` does:
   terms declared and said by no code; terms referenced by nothing; *implemented* terms no code says; *proposed*
   terms the code says. The 88 and the 168 become the ceilings, and each can only fall.
2. **Finish the half-done retirements**: the micro-workflow's seven properties retired with the standard trio, as
   their class is.
3. **Give `response-timeliness.ttl` its status**, *proposed*, since [200](../experiments/200-operational-epidemiology.md)
   designed it and no widget asserts it.
4. **The 50 orphans in `fieldwork.ttl`**, one by one: retire those whose widget changed under them (the facility
   match terms are the first to read against `src/facility-*.ts`), and keep those a design still needs, marked
   *proposed*.
5. **Re-measure `vocabulary-basis.json`** with its own method, and record the literature terms' alignment as part of
   the literature work ([232](../experiments/232-terms-looked-up-and-appraised.md)).
6. **Labels, shapes and the one prefix** as each widget is next touched, under the standing rule that a widget
   changed is brought to standard in the same pass, not as a sweep.
7. **`fw:portType`** to *implemented*.

## Done, 2026-12-01

- **(1) The check.** `npm run validate:ontology-usage`, in `check` and `check:fast`, counts terms declared and said by no
  code (170), referenced by nothing (91), *implemented* and said by no code (9), *proposed* and said by code (7), each a
  ceiling in `ontology/usage-ceilings.json` that can only fall. A term counts as said where code writes `fw:Name`,
  `urn:fieldwork:Name` or the name quoted, as this audit counted; the counts differ from the audit's by method and by the
  terms declared since (1,028). Four of the nine *implemented* are port classes named at run time
  (`src/evidence.ts`), which the check cannot see.
- **(2) The micro-workflow's properties retired**, eleven of them, with the standard trio, replaced as their class is.
- **(3) `response-timeliness.ttl`**: its 43 terms *proposed*.
- **(7) `fw:portType`** *implemented*; and `fw:Jurisdiction`, asserted for every country by `country-names.ttl`.
- **(4) The five *implemented* terms named nowhere**: four are the classes of retired widgets and are retired with them,
  replaced as their widgets were: `SpatialCoverageCheck` and `NearbyFacilitySelection` by `fw:PointInPolygonClip`
  (Keep points inside the area), `TravelTimeEstimate` by `fw:Ruleset` (Apply ruleset) and `PolygonCollection` by
  `fw:MapView` (Map). `RemoteAssetRequest` was declared on 2026-10-10 with Find health facilities and no code ever
  said it; retired, pointing to `fw:SatelliteCatalogSearch`, the nearest thing Fieldwork does. Their unsaid properties
  went with them (`checkedRecord`, `searchRadiusKm`, `bandedPolygonCount`, `drawOrder`); `layerCount`, which Map says,
  lost its domain instead.
- **The check, corrected twice.** It now builds the four port classes' names as `portTypeTerm` does, from the
  `PortType` union, so they count as said. It reads the pinned rulesets for `fw:` names, and only those: every JSON
  string is quoted, and the 7-1-7 ruleset's column label "Detection" is not `fw:Detection`. That made 10 of the 43
  timeliness terms *implemented*, which (3) had marked *proposed* that morning. `tests/ontology-usage.test.mjs` fails on
  the check before either correction.
- **Counts now**: unsaid 148, orphaned 72, *implemented* and unsaid 0, *proposed* and said 6. The six are accurate: five are named only by
  `ontology/rules/processing-routing.n3` and `jurisdiction-selection.n3`, which run in tests and not in the app, and
  `Port` matches a word in a comment.
- **Left:** (4) the remaining 148 unsaid terms, one by one; (5) the alignment re-measured; (6) labels, shapes and one
  prefix as each widget is touched; N3 for Append rows and Measure distance.

## Not established

- Whether any of the 88 is used by a workflow file saved outside this repository; none is known, and nothing outside
  the project uses Fieldwork yet.
- That the 38 *partial* widgets are partial for the reasons their releases give; each release's note was not read.
- How the shapes not reached by `sh:targetClass` change the 61.
- That labels would make receipts read better to a practitioner; that is a claim about readers, untested.

## Method

Measured 2026-11-29 on `next-batch-0.207` at `6189156b`, by a script outside the tree reading the 23 `.ttl` files in
`ontology/` with N3.js and reusing `scripts/ontology-coupling.mjs` for what `src/` asserts. A term is *declared* when an
`fw:` subject is typed as a class or property; *said by code* when `fw:Term` or `urn:fieldwork:Term` appears in
`src/` or `scripts/` (TypeScript and JavaScript) or in `ontology/rules/*.n3`, or the bare name appears in quotes;
*referenced* when it is the predicate or object of any ontology statement other than its own. Widget status is each
live widget's latest release, retired widgets taken from `widgets/classification.json`.
