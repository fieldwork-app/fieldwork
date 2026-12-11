# Widget registry

_Created 2026-10-06 · Updated 2026-12-11_

The [catalog](registry.json) tracks all 39 current node identities (including legacy import identities). Each widget has a stable `urn:fieldwork:widget:<nodeType>` identity, an independent current version, and a history of release files under `releases/<nodeType>/<version>.json`. The first `0.1.0` releases record the existing prototype on October 6, 2026; they do not reconstruct historical versions or claim a new implementation.

This is a development registry, not an executable plugin loader. Workflow nodes still use the existing `fieldwork/workflow/1` format without widget version pins. Runtime version selection, general migrations and per-version implementation archives remain future work; the heat-source adapter is explicitly implemented. A historical release file describes a contract; it does not retain executable historical code. Use Git revisions to recover historical implementations.

## Adding a widget

Pass the **primitive design audit** (D1–D9) in
[the semantic admission procedure](../docs/audits/ontology-audit.md) *before* writing code. D1
places the candidate on two axes — whether a distinction survives decomposition, and
whether a practitioner would ask for the operation by name — and the placement decides
where it lives. A composite a practitioner *would* ask for keeps its palette entry under
its intent name and is implemented over shared primitives; only a composite nobody would
ask for becomes a worked example or template. The unit of reuse is not the unit of use. Record the audit answers in the experiment record that proposes it, and
write that record before the implementation, as experiments 48, 58 and 61 did.

Then the mechanics, in order. Nothing here is generated for you except the last item.

| Step | File | What it needs |
| --- | --- | --- |
| 1 | `src/types.ts` | The `NodeType` member and its params interface. A new `PortType` member only if D4 says a wrong-producer condition needs a hard stop — the union is closed and compiled in, so adding to it is a base-contract change |
| 2 | `src/core.ts` | The `TYPES` entry: `title`, `group`, `icon`, `color`, `description`, `inputs` as `[port, type]` pairs, `output`. Any validation rule goes in `validateWorkflow` rather than inside the operation |
| 2a | `src/run-<family>.ts`, `src/step-runners.ts` | The function that runs the step, taking a `StepContext` and returning its value, in the module for its family (inputs, spatial, raster, tables, ruleset, epidemiology, sea level, outputs), and its entry in `STEP_RUNNERS`. `tests/step-runners.test.mjs` fails if a step that can be added has none |
| 3 | `src/<operation>.ts` | The operation and its receipt builder. Keep the receipt's `method` sentence truthful about what was not represented |
| 4 | `src/app.ts` | The add-node default params in the palette chain, the Inspector panel, and a `describe()` case if the subtitle or detail should say more than the description |
| 4a | `src/palette.ts` | **Add the node type to `ALWAYS_ADDABLE`, or it is unreachable.** The palette filters by this set, so a widget can build, validate, register and pass its own tests while nobody can add it. If a new group heading was introduced, add it to `PALETTE_GROUPS` too — a group missing there sorts to the front. `tests/palette.test.mjs` fails on both |
| 5 | `ontology/fieldwork.ttl` | The class and property terms, with each distinction stated in the term's own `rdfs:comment` so a reader meets the limit where they meet the term |
| 6 | `ontology/shapes/` | The shapes that make a distinction a validation rule rather than prose, with **both** a passing and a failing fixture |
| 7 | `widgets/releases/<nodeType>/<version>.json` | The release contract. `validate:widgets` checks identity, version, parameter binding, ontology mapping status against declared mappings, migration declarations, change history and certification claims — it rejects a status that contradicts its own mappings |
| 8 | `widgets/registry.json` | The `urn:fieldwork:widget:<nodeType>` identity and current version. Hand-maintained |
| 9 | `tests/<name>.test.mjs`, `tests/<name>.browser.mjs` | Positive and negative cases per D8, including real data from both sources where the operation joins two independently sourced quantities |
| 10 | `docs/experiments/NN-*.md`, `CHANGELOG.md` | The dated record and the user-visible change |
| — | `widgets/classification.json` | **Derived — never hand-edit.** `build.mjs` regenerates it and `validate:widgets` fails if it is stale |

**Terminology, because these are counted separately.** A **widget** is the versioned
contract this registry lists; a **step** is one widget placed in one workflow (a **node**
where the graph is the subject); a **run of a step** is one execution of it. Usage asks
whether any example places a widget; firing asks how many runs of steps there were. They
differ, because a step that several branches draw on runs once, not once per branch.

**Widget usage.** `npm run usage:widgets` counts nodes per widget across the shipped
examples and the frozen fixtures, and lists the widgets no example instantiates. A widget
at zero has never been shown composing with the rest — the one thing a worked example
establishes that a unit test cannot — so either an example should exercise it or the
record should say why not. The script reports a floor rather than a total when an example
module fails to load, and says which.

**A widget nobody can add still passes everything else.** `usage:widgets` counts worked
examples, the registry checks paperwork, and the unit tests check the operation — none of
them looks at whether the palette offers it. That is why step 4a has its own check.

Gates before claiming it works: `npm run typecheck`, `npm test`, `npm run validate:ontology`,
`npm run validate:widgets`, `npm run validate:docs`, and `npm run test:browser` for anything
reaching the canvas. `npm run check` runs the sequence. A passing suite establishes structure
and determinism only; it is not evidence that the operation is scientifically suitable, and the
release file's `evidence` field should say which.

Two cautions the record has earned. `classification.json` marks a widget `standard`, meaning
"ships with the application", from its vocabulary namespace — this does **not** mean it applies
to any domain, and several example-specific nodes are currently labelled that way
([experiment 60](../docs/experiments/60-from-gis-studio-to-public-health-studio.md)). And a
widget's `description` and Inspector notices are **limitations**: they prevent nothing. If a
condition must not be violated, it belongs in a port type, a shape or a validation rule
([the five enforcement levels](../docs/audits/ontology-audit.md)).

## Contents of a release

| Field | Purpose |
| --- | --- |
| `id`, `version`, `nodeType` | Stable identity, independent semantic version and current implementation binding |
| `implementationStatus`, `standardization` | Separate implemented/proposed/retired status from shared/example-specific design |
| `configuration` | TypeScript parameter contract, plan-class alignment and explicit SHACL gaps |
| `ports` | Base input/output types and dynamic point-layer limits |
| `ontology` | Role-qualified class mappings, declaration files and mapping completeness |
| `implementation` | Repository source files and definition location |
| `compatibility` | Workflow schema, migration status and optional replacement candidate |
| `changes`, `evidence` | Release rationale and the limits of validation claims |

Existing mapped classes include StudyArea, AreaComputation, SpatialCoverageCheck, MapView, TableView, ChartView and CategoricalCount. GenericInputConfiguration is a proposed alignment for Input data; registration does not assert that runtime receipts already emit it. Other widgets explicitly report a mapping gap. All configurations align conceptually with `prov:Plan`; this does not change their serialization. Full semantic port contracts and widget-specific SHACL shapes are still required. Existing application port strings are preserved without claiming ontology equivalence.

Chart `0.3.0` adds an optional bundled Vega-Lite presentation for existing categorical counts and maps its bounded `fw:ChartSpecification` to a SHACL-checked `prov:Plan`. Its release metadata still reports application-only widget-configuration validation; the runtime chart-spec shape does not validate the whole widget or scientific result. See the [chart spike](../docs/experiments/37-vega-lite-chart-spike.md).

Neighborhoods and Cooling centers now normalize to Input data through the specific adapter recorded in the current releases. New heat canvases instantiate Input data directly. Historical releases retain their earlier replacement-candidate descriptions. Old Naledi now splits its registry into Input data and Select nearby facilities (`1.0.0`); its downstream evidence and access contracts remain specialized. See the [first standardization slice](../docs/experiments/18-shared-input-standardization.md).

## Version and change policy

Version widgets independently of the application, registry format and workflow schema. A change to one widget does not require bumping unrelated widgets.

- Patch: compatible fixes that preserve accepted configuration, port meanings and result semantics. Document any corrected numerical behavior.
- Minor: additive, backward-compatible settings or capabilities with explicit defaults.
- Major: incompatible configuration, port, unit, identity, rule or result semantics. Use a major bump even during this initial experimental series when an existing saved workflow would change meaning.

Once committed as a release, retain its file unchanged. Add a new file, append its reference to the catalog and update `currentVersion`. Record what changed, compatibility impact, evidence and the associated implementation revision in the change description. Each change carries a `kind` from `widgets/release-change-kinds.json` (initial, added, changed, fixed, removed, retired); a release already on main keeps the word it was written with, read through that file's legacy list. An unchanged registry format is not evidence of unchanged widget semantics. File digests detect accidental edits but are not signatures or protection against someone rewriting both file and catalog. `npm run validate:widgets` refuses a release file that differs from the one `origin/main` holds at its path, so a release may be amended only while it is still on its batch branch; where `origin/main` is not available it says so and does not check. The one exception is `widgets/release-amendments.json`: a rewording the practitioner decided for a release already on main, each passing only with the digest recorded there (first used 2026-12-11, to stop sixteen early releases naming another product).

To register an improvement:

1. Copy the current release into a new version file in the same widget directory.
2. Update the version, date, contract and change description. Retain old releases and stable widget identity.
3. Calculate SHA-256 over the exact UTF-8 file bytes. On PowerShell, use `Get-FileHash -Algorithm SHA256 <release-path>` and lowercase the digest for the catalog.
4. Append `{version, path, sha256}` to that widget's `releases` array and set `currentVersion`.
5. Run `npm run validate:widgets` and the relevant functional checks; review any changed configuration or semantic behavior explicitly.

The validator permits application-only validation and the explicit heat-source, facility-source and map/table/chart-output adapters. It checks the shared outputs' reasoning-mode connector as well as their direct inputs. General registry-driven migrations and widget SHACL remain unsupported; extend the validator and negative tests when adding them rather than marking them implemented only in JSON.

## Validation

Run `npm run validate:widgets`. It bundles current TypeScript definitions in memory, checks complete widget coverage and current port alignment, verifies release digests and identities, resolves mapped ontology class declarations, and checks current source paths. It does not execute workflows or certify numerical behavior. Definition symbol names are navigation hints; file existence is checked, not every symbol reference.

The four test groups in `tests/widget-registry.test.mjs` are automatically discovered by the existing unit gate. They test catalog coverage and reject missing widgets, duplicate versions, digest changes, port drift and undeclared ontology classes. Semantic changes without a port change still require review and appropriate behavioral tests.

Before runtime pinning is added, define how unversioned saved workflows resolve, how unsupported versions are reported, and how explicit migrations preserve the original configuration and evidence. Never interpret an old saved workflow as the latest version merely because this catalog's `currentVersion` changed.

The [shared visualization design](../docs/experiments/16-semantic-visualization-design.md) describes the planned relationship between specifications, activities and artifacts. This registry is the starting inventory for applying that ontology discipline across all widgets.

Raster input and Clip raster are shared widgets at 0.1.0. Map 0.3.0 adds an explicit raster input mode. The catalog now tracks 27 widget identities and 53 releases; the validator checks raster-mode ports as well as reasoning and point-layer ports. The raster computation reuses `fw:RasterClipping`, with GeoSPARQL cutlines and PROV source links. See [the raster experiment](../docs/experiments/25-raster-input-and-clipping.md).

Map 0.4.0 exposes the alternative raster port on ordinary spatial Maps and switches modes on connection. The unused raster port does not become a required point-map dependency. Historical release files remain unchanged.

Raster input and Clip raster 0.2.0 preserve author-entered source metadata separately from extracted file metadata, including N3 and GeoTIFF export. See [source provenance](../docs/experiments/26-raster-source-provenance.md).

The proposed [workflow learning framework](../docs/experiments/27-workflow-learning-and-gamification.md) adds companion learning profiles that map widget identities and supported versions to competencies and assessment evidence. Profiles and scoring policies would be independently versioned; they are not current registry fields and do not change scientific port contracts.

Clip raster 0.3.0 adds [preview and parameter adjustment](../docs/experiments/28-raster-preview-and-adjustment.md) using the shared Study area editor. Boundary edits change the connected Study area explicitly; opacity is display-only. Computational ports and cell-center semantics are unchanged.

Clip raster 0.4.0 supersedes the shared-boundary editing behavior of 0.3.0: the operation owns an independent cutline initially copied from Study area. Map 0.4.1 removes the gray rectangle outside the clipped polygon. Computational resolution and cell-center inclusion remain unchanged.

Clip raster 0.5.0 adds all-touched inclusion and a 0-1 native pixel margin. Map 0.5.0 hides pixel portions outside that footprint; Raster input 0.3.0 can acquire one extra pixel of source coverage. Saved center-based workflows retain their method. See [edge inclusion and display masking](../docs/experiments/29-raster-edge-inclusion.md).

Experiment 32 adds six shared primitives (27 identities / 51 releases): Voronoi catchments, Street network, Network isochrone, Clip polygons, Summarize points in polygons, and Buffer study area. Map 0.6.0, Table 0.3.0 and Chart 0.2.0 accept explicit polygon mode. Study area 0.2.0 adds sized boxes. See [design record](../docs/experiments/32-john-snow-primitives.md).

Map 0.7.0 adds polygon plot/interactive views and a context point connector. Network isochrone 0.2.0 adds cumulative thresholds and explicit infill. See experiment 33.

Map 0.8.0 adds a bounded communication specification (title, subtitle, key,
source note and local SVG export) plus an interactive basemap selector with
offline, OSM streets and OpenTopoMap terrain choices. Its runtime N3 uses
`fw:MapSpecification` with SHACL checks; the registry validator still labels
release configuration as application-only because it has no per-release SHACL
dispatch. See [experiment 38](../docs/experiments/38-standalone-map-communication.md).
