# TODO, finished and declined

_Created 2026-11-19 · Updated 2026-12-11_

This file holds the work moved out of [TODO.md](../TODO.md) on 2026-11-19 because it was done or decided against.
Each item is word for word as it stood there, under the section it stood in, oldest first within each section.
Links are adjusted to work from this folder; nothing else is changed.

## The order of work, as the practitioner set it (2026-11-08)

1. **Done 2026-11-08 (Table input 0.7.0).** ~~**Table input on the standard Inspector and dialog**~~ ([186](experiments/186-one-standard-inspector.md)). With
   it, *Fetch the table*: in the dark theme it sits inline in the orange notice and does not read as a button.

2. **Done 2026-11-08 (0.59.0).** ~~The built-in rulesets example moves to example-workflows-rulesets~~, then is removed: rules all of one category
   (run by the reasoner), rules over points with a map, and counts written as text repaired in Data quality. The seven
   tests that open it move with it. **The built-in coverage exercise is removed**; its four points stay as a test
   fixture, and Keep points inside the area is recorded as having no worked example.

5. **Done 2026-11-09 (0.68.0): Manila coastal exposure moved to example-2026-sea-level-rise-philippines**, the built-in
   one removed, and the example now reports the rise at each facility's gauge
   ([195](experiments/195-the-sea-level-example-reports-a-sea-level.md)). The terrain note is in its README.
   **Images in Notes: done 2026-11-09 (0.69.0, [196](experiments/196-a-picture-in-a-note.md)).** As asked: (the practitioner, 2026-11-08): an authored note can carry an image, kept by
   its digest, with required alt text and a caption, shown on the Notes board and in the write-up; an SVG is shown as
   an image, never inlined. Its first use is the datum diagram, docs/images/vertical-datums.svg, as a note of the
   example.

13. **Colour by generation, in the transmission tree and on the map's lines** (built 2026-11-10, 0.79.0: one magma ramp,
   each step at least 3:1; shape now says what a case is) (the practitioner, 2026-11-10: *"One
   thing we can do for the transmission chain is to color key the generation both in the tree and the map links."*).
   One ordered ramp, one key, shared by Chart's tree and Map's lines between records, so generation 3 is the same colour
   in both; an ordered ramp because generations have an order. To settle: the generation of a line is its case's; a
   case whose chain has no root drawn keeps the tree's own marking; how many steps before the ramp stops being
   readable (Hagelloch runs to 6).

22. **QR codes from a product to its digital form** (first use built 2026-11-10, 0.80.0; lab check 47) ([203](experiments/203-qr-codes-from-a-product-to-its-digital-form.md)):
   first, a note for a worked example with two codes, Fieldwork with the example opened and the example's repository at
   its pinned commit; needs `?example=` to open a repository example through the catalog. Ask before installing an
   encoder.

6. **Done 2026-11-11, differently: Old Naledi retired** (the practitioner: *"What we will do instead is retire old
   Naledi as an example along with its bespoke widgets"*; docs/audits/old-naledi-audit.md, with the heat example, four
   rulesets, Travel time and decisions). As first planned: **Old Naledi**: `facilities` and `facility_audit` replaced by standard widgets (Keep points inside the area; Apply
   ruleset and Table output), checked to give the same results, then moved to a repository.
   **Keep points inside the area is decided here** (the practitioner, 2026-11-08, asking whether it can be retired): if
   neither this nor Sierra Leone uses it, it is retired, and the Check spatial coverage migration that leads to it
   becomes a refusal by name.

**The order from here, as the practitioner set it on 2026-11-13:** *"After that let's finish MERS. Then table edit #12.
Then Sierra Leone. Then ABM spike."* So 8, then 12, then 3, then 29. The numbering below is kept as written.

9. **Done 2026-11-13, checked against what is built** (the practitioner: *"I think #9 is finished. You can check."*): the transmission tree in Chart, each case at its date joined to its infector, in Hagelloch's built-in *Who infected whom*; lab checks 43, 44 and 45. ~~**Who infected whom, on Hagelloch: operational epidemiology's first slice to build**~~ ([200](experiments/200-operational-epidemiology.md);
   the practitioner, 2026-11-09: *"Should we proceed first with contact tracing in Hagelloch"*, and *"After DTU"*).
   Before MERS (8), whose data terms are open. In order: Relate the cases to themselves on `infector` (check a table
   may be related to itself); **days between two dates** in Apply ruleset (a `date` kind; `minus` of two dates gives
   days) for the serial interval; Total within groups for secondary cases per case (built 2026-11-09: counted, related
   back, and the 126 children nobody names kept as 0, a number the practitioner types); **a links layer on Map** (built
   2026-11-10 in Map 0.22.0: 94 lines drawn, 90 links inside one house counted, not drawn); **a transmission tree over time in Chart** (each case at its onset,
   joined to its infector). No chart or map draws a network today. Each by hand on an empty canvas, each widget to
   the standard Inspector, with its manual page and lab notebook.

**Added 2026-11-14:** build the map inset and the Locator ([Map's manual, History](widgets/map_output.md#history)) (MERS
hospitals, Oswego) (**done 0.119.0 and 0.120.0**: MERS's inset over Pyeongtaek, Oswego's locator in New York State);
and revisit Oswego, one of the first examples (the practitioner: *"It has very few workflows, and
being one of the first examples, we can probably revisit this to enhance"*), with four workflows chosen that day: the
epidemic curve by hour of onset, the incubation period in hours from the meal (needs hours between two date-times in
Apply ruleset), attack rates by age band and sex, and vanilla ice cream as its own two-by-two with the ill who did not
eat it listed. Found 2026-11-15, before building: the line list writes onset as `4/19` and `12:30 AM` and the meal as
`8:00 PM`, no year and no ISO form; Cases by period has no hour; Apply ruleset subtracts days, not hours. **A widget
gap, closed in 0.120.0** (the practitioner, 2026-11-15: *"Date time arithmetic is important"*), and the four Oswego
workflows built on it: Apply ruleset writes a
date and time from a date column in a declared form, a year given as a setting and a time column on a declared clock,
never guessing a value that does not fit; a difference of two date-times names its unit, days, hours or minutes; Cases
by period gains an hour.

**Added 2026-11-14:** revisit Salmonella the same way (the practitioner: *"Same with Salmonella example, we need to
revisit"*), with four workflows chosen that day: who the cases were (age group and sex beside the classical controls),
every food ranked in one two-by-two, where they shopped (organic shop, organic produce, market), and cases by federal
state mapped over Germany's 16 Länder. The file has no onset dates, so no epidemic curve.
**Built 2026-11-15** (0.121.0), with three departures, each found in the file. (1) **Where they shopped is counted, not
compared**: `bioladen` and `markt` were filled in for cases only, and `bio` joins two questions (an organic shop for
cases, organic food for controls), which would show 23 of 30 cases never against 0 of 108 controls; the practitioner
chose cases only. (2) **Every food is not ranked**: the Two-by-two keeps exposures in the order chosen, by design
([161](experiments/161-the-epi-kernel-one-table-many-exposures.md)), so the 34 items are in the questionnaire's
order. (3) **`bula`, `kreis`, `bioladen` and `markt` are not in the codebook**; `bula` is read as the official state
code because `kreis` begins with it in all 110 classical controls. Found on the way and fixed: the map's key printed an
empty "0.00 to 0.00" class when edges tied (Map 0.31.4), and Total within groups refused to hand on a column when
every row was its own group (0.5.0).

**2026-11-15: Hagelloch's replay in Notes is a chart, not six maps.** Six static panels were built and withdrawn before
release ([Map's manual, History](widgets/map_output.md#history)): the maps repeated their captions, and
the two flags are what 78 unadjusted daily looks give by chance. The practitioner chose each evening's p-value with the
0.05 line, beside the cases known. With it, the 1824 cadastral sheet under *Clusters over the village* (the practitioner,
the same day: "Yes, the 1824 sheet").

**Next, in this order, set 2026-11-15:** (1) the Notes maps below; (2) **the draft document configurable**
([202](experiments/202-one-record-several-products.md), dated section; the practitioner: *"I would do this before ABM
spike"*, and *"The above can partly close the render experiment"*): notes' text and images resizable, so figures sit side
by side or inserted beside text as in Word; the draft shown as the publication looks; one example each of a publication,
a surveillance report and a sit rep, and then **formats as mappings onto section roles**, so the presentation format is
flexible (202, dated section of the same day: the practitioner, *"perhaps we can do interformat mapping"*), designed
from the check of open sit rep and surveillance report templates; (3) **the twelve model gaps found 2026-11-15** ([202](experiments/202-one-record-several-products.md), *Gaps
in the model*): an outline per product first (gap 7), then narrative paragraphs citing their evidence (1), short forms
of step notes (3) and authored captions (9), designed from a real model paper, the South London publication written
first as a mock-up; (4) the ABM spike.

**Done 2026-11-15 (Map 0.33.2):** compared on Salmonella, South London and MERS, the Notes figure had lost the key's line
under a shaded map's ramp and listed its classes again in two loose columns; both fixed in the figure Notes and the SVG
download share. **Found 2026-11-14:** each static map in Results is more complete and professional than the same map in
Notes (the practitioner: "still needs improvement"); compare the two renderers and make Notes draw what Results draws.
**Done 2026-11-15 (0.125.1):** NYC's diagram of how ground-station and satellite measurements relate, as an authored
note in the Introduction (the practitioner's request, same day).

## Urgent

**AR6 as a ruleset — and this was settled on 2026-10-15, not today.**
[115](experiments/115-decomposing-the-projection-extract.md) reads `slr_extract_import`
operation by operation, finds that **none of its five operations is about sea level** — four
are assertions about a table and one is a derivation over a column — and records the
practitioner's decisions the same day: P1, the contract is the ruleset's own declaration via
`inputContract.expects`, so no new widget and no ruleset power to stop a run; P2, provenance is
an alert rather than a blocker; P3, the distinct values are a knob on the input widget. The
blocker ledger had already reached the verdict too: *"`slr_` names a pack, not an operation.
Becoming a ruleset makes that correct rather than needing a fix."* **The build has not started**,
and 115 still reads `asked`.

On 2026-10-25 the practitioner said *"AR6 as a ruleset"* and Claude re-derived the same
conclusion from the ruleset format as though it were new, which is the relitigating this
section is about. The practitioner: *"I remember the AR6 ruleset work as it was a significant
amount of time."* They were right. What follows is a field mapping that supports 115's P1 and
does not replace it; the decisions above are the ones to build.

Checked against `fieldwork/ruleset/1` on 2026-10-25, the format has a slot for every constant:

| In `src/sea-level.ts` today | Ruleset field it belongs in |
| --- | --- |
| `PROJECTION_KEYS` — the six key columns an extract must carry | `inputContract.expects`, which already lists what a fact generator requires |
| `VALUE_UNITS` metre / millimetre, with `UNIT_IRIS` holding `qudt:M` and `qudt:MilliM` | `parameters[].unit`, which is already a QUDT IRI in every shipped ruleset |
| `BASIS_KINDS` — `workflow` / `confidence-pbox` | an enumerated vocabulary, as `outputVocabulary.predicates[].values` already is |
| the vertical-land-motion family pair | `parameters`, with `meaning` carrying what each names |
| baseline period and the three obliged citations | `basis.evidence` and `basis.unresolvedCitations` |

The field that makes the case is `mustNotBeReadAs`. `src/sea-level.ts` carries this as a code
comment: *"wf_1e is one workflow, 'medium' is a p-box over several, and a p-box bound is not a
quantile of one distribution."* That is a distinction in the glossary's sense, it is the most
valuable thing the widget holds, and it is sitting where no reader of the application will ever
meet it. `mustNotBeReadAs` is the declared, versioned, citable place for exactly that sentence,
and `access-review 1.0.0` already uses it.

One adaptation to settle before the work: a ruleset today carries N3 `rules` applied by the
reasoner, and AR6's domain content is **refusals rather than inferences** — a missing key column,
an uninterpretable unit, an undeclared basis kind. Either those become N3 rules, which would make
each refusal declared and explainable rather than a `throw` in TypeScript, or the format admits a
ruleset that is a contract with no rules. The first is the more interesting answer and is what
"semantic reasoning" would mean here; neither is chosen yet.

The disposition of `widgets/packs.json`, `validate:packs`, `src/pack-catalog.ts` and
`src/catalog-ui.ts` is a separate question and is not answered here — it is governance for a
mechanism no longer used, which is a different thing from the domain knowledge it was meant to
carry.

**DONE 2026-10-24 — the refusal says what actually happened.** `change()` returns false while
`busy` without attempting a save, so `lastSaveFailure` stayed null and `saveFailureMessage` fell
through to the caller's storage sentence: "Study area could not be saved. Retry Apply.", over a
workspace holding 169 KB, where retrying would fail identically until the run ended. Fixed in
`saveFailureMessage` rather than at each caller, so every refusal routed through it gets the true
reason. Third sighting of the same family: the first swallowed a New project click in silence, the
second disabled the controls that open with the guard, and this one misdirected, which is worse.

**A table still cannot colour the boundaries it is keyed on.** study_area 0.5.0 brings polygons in
and keeps `units[i]` naming part i, so the South London example's 32 sub-districts can now reach a
canvas. Joining the 32 mortality rates to them cannot: nothing takes a table and an area and
returns the area with a value per part. That join is the choropleth, and it is the figure the
example has been arguing in prose since 2026-10-24.

**DONE 2026-10-24 — a polygon comes in through the study area.** This entry said no widget took a
polygon and that the first of its two gaps was a `polygon_input` beside `table_input`. The
practitioner settled it differently and better: *"a study area is actually a polygon input."* Of
the five port types only `polygons` lacked a source, and `polygons` is a catchment result
carrying sites and a method, so a new source emitting it would have made imported boundaries
masquerade as a computation nobody ran. study_area 0.5.0 takes a GeoJSON polygon file and holds
units that share a border. The second gap is still open and is its own entry below.

**A table cannot be joined to another table, and no widget does arithmetic on columns.** Found
2026-10-26, building South London's contingency table. The 2x2 of people by supply and outcome is
derived from two published tables -- Table XII declares each sub-district's water supply, Table
VIII gives its population and deaths -- and needs two operations the application does not have:
a **table-to-table join** on the sub-district name, and a **derived column**, survivors being
population minus deaths.

`join_table_to_area` joins a table to a BOUNDARY, which is the same matching problem against a
different second operand; nothing joins two plain tables. And nothing computes a column from
other columns at all: `rate` divides two declared measures and emits a rate, which is the only
arithmetic over columns in the application.

So the workflow carries prepared data with its provenance stated, as the other inputs do. That
is honest and it is not the same as the example demonstrating the operation -- a practitioner
with the same two published tables cannot reproduce the step in Fieldwork, which is what
[the glossary](glossary.md) says a worked example is for: the only artifact that demonstrates
composition rather than declaring it.

Neither operation is epidemiological. A join of two tables on a shared key and a column derived
from others are the two most ordinary things in tabular work, and their absence is why the one
genuinely checkable epidemiological table in this project had to be computed outside it.

### ~~A country at ADM0 can be refused, and the dialog draws nothing (found on Pages, 2026-11-05)~~

**DONE 2026-11-05, in 0.30.0.** Acquired outlines are kept in IndexedDB under `areaRef`, both budgets are removed, every
part is carried and a refusal is said in the status line. The real Uganda ADM0 applies with all 48 parts in Chromium.
Recorded in [experiment 121](experiments/121-storage-beyond-local-storage.md), "The geometry moved". As found:

The practitioner picked Uganda, ADM0, in the Study area dialog: *"nothing showed up on the dialog map."* Reproduced
outside the browser against geoBoundaries' current UGA ADM0 file (1.6 MB, one unit, a MultiPolygon of 48 parts,
43,116 vertices):

- **Refused by the extent budget.** The largest part alone is 37,760 vertices, 1,215 KB; `GEOMETRY_BYTE_BUDGET` is
  1,024 KB (`src/study-area.ts`), so `validateDrawnGeometry` throws: *"Choose a smaller area or a coarser
  administrative level."* At ADM0 there is no coarser level, so the advice leads nowhere.
- **The refusal is easy to miss.** It is written to `#area-boundary-terms`, a muted line under the unit list. The map
  has already moved to Uganda (`lookAt` moves the camera only) and draws no outline, which reads as "nothing happened".
- **A single unit keeps only its largest part.** `publishedRings` drops the other 47 parts (Lake Victoria's islands,
  among them the Ssese Islands) with the note *"one outline is what a study area holds"*. That stopped being true
  when several units became several parts of a MultiPolygon; one unit with several parts should be carried the same
  way.

Open: the 1 MB budget was set against the 5 MB localStorage quota. Node data has since moved to IndexedDB by digest;
whether a study area's geometry still lives in the workflow document, and so whether this budget still binds, is
the first thing to establish, by measuring. Until then, at minimum: draw the refused outline as a preview, say the
refusal where the practitioner is looking, and drop the "coarser level" advice at ADM0. Not yet fixed.

**Revisit the Manila sea-level example, which reports no sea level.** **Done 2026-11-09:** its second workflow
reports 1,124 mm at gauge 145 by 2100 (SSP2-4.5, with vertical land motion, middle quantile), in its own repository
([195](experiments/195-the-sea-level-example-reports-a-sea-level.md)). As raised:
_Raised 2026-10-26 by the practitioner: **"that is a useless worked example if titled sea level
rise."** Checked, and the criticism holds._ `assignSites` reads the AR6 extract **only to narrow
which gauges are usable** — `usable` is the set of sites whose `site_id` appears in the extract —
so the 288 projected values are imported, contract-checked, carried through a ruleset with three
obligatory AR6 citations, and never read. The output is facility → gauge → distance. As a
sea-level example it delivers no sea level, and its title claims the one thing it does not do.
This is the D7 overclaim failure applied to a worked example rather than to a widget.

Refusing to model inundation stays right, and the answer given on 2026-10-26
dressed the gap up as that virtue, which it is not: not claiming inundation and never computing
a projection are different omissions.

**What it should report**, and can report honestly: the projected change at each facility's
assigned gauge, with scenario, year, quantile and vertical-land-motion family named in the
output — "+X mm by 2100 under SSP2-4.5, median, with VLM". Real, uses the data it ships, and
still not an inundation model.

**What blocks it is one named limit.** The extract is keyed `site_id, scenario, basis, family,
year, quantile`; the assignment is keyed `point_id, projection_site`. Carrying the value across
is a join of two tables on a shared column, which the 0.12.0 release notes already record as
missing. Slicing the extract to one scenario, year, quantile and family is `select_rows`. The
example stops exactly where the application stops.

Until it reports a value, the note should say the projections are validated but not reported —
today it says what it will not claim and is silent about what it never computed.

**Done 2026-11-09 (0.70.0, [197](experiments/197-the-sea-level-widgets-retire.md)): both retired**, Assign
projection site into Measure distance and Relate, Compare level to elevation into a published ruleset. As raised:
**Check the two remaining sea-level widgets in the same pass**, which the practitioner has
flagged to review: `slr_site_assignment` is listed in the Duplicates row as a one-off of
nearest-neighbour-with-distance, and `slr_threshold_comparison` this file has called *"genuinely
domain-bound"*, which under the domain-agnostic direction is a question rather than a settled
exemption. Both are still classified `domain` in `widgets/classification.json`.

### ~~The Tabular data dialog stalls at 250,000 rows (found 2026-11-19)~~

**Resolved the same day (Tabular data 0.11.1, Table 0.13.1):** grouping repeated keys copied each group at every row,
and the table under the dialog drew every row (325,971 elements at 25,000 rows). A tick now takes 0.4 to 0.6 s at
250,000 rows. The note as found:

Measuring maps of many points, a 250,000-row CSV of five columns was read and previewed in 0.6 s, and then ticking
four key columns took over an hour (the test's limit): each tick redraws the dialog. Experiment 175 imported 250,000
rows with no such stall, choosing fewer keys. To measure: the time of one tick at 25,000, 100,000 and 250,000 rows.

### ~~What crashes the interactive map at 150,000 marks (found 2026-11-19)~~

**Resolved the same day (Map 0.37.0):** MapLibre's source prepared the points to zoom 18 (now 12), and its layout of an icon
per mark never finished past about 100,000. Circles are now a circle layer: 150,000 in 13 s, 250,000 in 24 s. Other
shapes stay icons to 100,000 and are circles past that, said on the map. The note as found:

Map 0.37.0 draws a large layer on the graphics card: 100,000 marks in 11 s; at 150,000 and 200,000 the tab crashed,
the first time before any mark's image was even made. `INTERACTIVE_MARKS_LIMIT` stops there and says so. First
suspect: the GeoJSON source's tiling at every zoom. Find it, then measure again.

## Deferred — decided to do later, which is not a decision to do it

### Reconstitute `xpert`

Not a blocker and not a bug to patch: `xpert` is one sound operation welded to one example at
every joint, and the disposition is to dissolve it rather than fix it. The name-keyed facility
match **was** a defect and is fixed (id-keyed, with two tests), but that is interim protection
for the current shape, not the destination.

What reconstitution means, from [65](experiments/65-ruleset-as-data.md) and the bottom-up
derivation below:

- The operation is **rule application with a declared ruleset** — the general primitive. There
  is no `xpert` afterwards, only that widget plus a ruleset named for what it is.
- The NB06 hierarchy becomes a **declared ruleset**: its seven rules, its citations (Baik 2019,
  Mokomane 2024, Dickinson 2017 — from source notebook `06-Gaborone-Health-Facilities.ipynb`,
  not a published standard), and its declared output vocabulary of four evidence levels and
  four service categories.
- The named-evidence claims become **an attribute on the facility records**, bound to a declared
  role. The interim `NB06_NAMED_EVIDENCE` table in `src/old-naledi.ts` disappears with them.
- Input becomes the general features carrier with declared roles — ownership, facility kind,
  named-evidence status — replacing the private `facilities` port.
- Output becomes the general `decisions` carrier with the ruleset's declared vocabulary, which
  **retires `gradedFacilities`**, one of the six producer-named port types.
- Zero parameters becomes the ruleset's own declared knobs, bound per
  [66](experiments/66-ports-as-schema-binding.md).

This needs the typed field schema that [61](experiments/61-input-dimensions.md),
[65](experiments/65-ruleset-as-data.md) and
[66](experiments/66-ports-as-schema-binding.md) all converge on, so it follows that work
rather than leading it.

### Seven widgets could not be added from the palette

Found 2026-10-09 by clicking Find healthsites facilities and watching nothing happen. The cause
is the one [experiment 48](experiments/48-tabular-input.md) already recorded: **an
unconfigured node must be a valid draft.** `validateWorkflow` runs on every edit, so a validator
that demands a node's full contract makes that node impossible to add — `change()` rolls the
workflow back, and the canvas appears to ignore the click.

**Fixed:** `healthsites_discovery`, `buffer_point` and `sample_raster`, all added this session and
all repeating the recorded mistake. Each now has draft validation — what is wrong whenever it is
present — separated from a `requireRunnable…` check called at execution.

**Also fixed:** the add handler announced "*X* added" regardless of whether the add succeeded, so a
rollback looked like success. It now returns early when `change()` reports failure, leaving the
rollback's own message visible.

**Still broken, and pre-existing:** `slr_extract_import`, `slr_threshold_comparison`, `rate` and
`case_series`. They are reachable only from a template that already contains them, which is why
nobody noticed. Two of them I made worse today by adding required parameters — `basisKind` and
`elevationReference` — to validators that already ran on every edit. Each needs the same split.

`tests/palette-add.browser.mjs` now clicks every palette entry on a blank canvas and pins that
set, so it can shrink but never grow.

### Let practitioners compose their own routine primitives

Four experiments: [78](experiments/78-trying-compositions-on-isochrone.md) is the trial, on the isochrone case, where a control exists. Three admission reviews behind it: [75](experiments/75-compositions-as-nodes.md) proposes the mechanism, [76](experiments/76-composition-governance.md) the governance, and [77](experiments/77-composition-drift-detection.md) drift detection. The notes below are what they were built from.

Proposed 2026-10-10. The project ships **core primitives**; a practitioner wires
the sequence they keep repeating and saves it as a reusable node of their own —
a routine primitive. A composite stays expandable, so opening it shows the steps.

Already specified twice and never built:

- [31](experiments/31-facility-access-primitives.md): "Common tasks may be
  presented as a reusable subworkflow with an expandable internal graph, rather
  than requiring a beginner to configure every step."
- [prior art](research/prior-art.md), on the QGIS Model Designer: "Future
  reusable subworkflows should expose a small public parameter set and retain the
  internal graph."

What is new in this proposal is **who composes**. The prior art reads as though
the project ships the subworkflows. If practitioners make them, the project can
stop guessing which composites are worth shipping — and the audit's nine example
nodes, which bake one demonstration's specifics into a palette entry, are the
case for it. Those should have been somebody's saved composition.

It also dissolves the teaching tension above without a tier scheme: one node for
whoever wants the answer, an open graph for whoever wants to learn.

### Governance is inherited, because a composition is closed over the registry

A composition may contain **only widgets in the registry**. That single rule
makes most of the governance free rather than new.

The application already enforces it. `core.ts` rejects any node whose type is not
in `TYPES`, so every workflow is already closed over the registry and a
composition built as a workflow fragment inherits the check without new code.

What that closure buys:

| Property | Where it comes from |
| --- | --- |
| Every member is versioned and digested | the widget registry |
| Every member passed the design audit | D1–D10, at admission |
| Every member emits a receipt | the execution contract |
| Every edge type-checks | `validateWorkflow` already does this |

So a composition needs no audit of its parts. What is genuinely new to govern is
small: its **name**, its **public parameter set**, and its **claim** — what it
says it does, which is where D7 applies and where a composition can mislead.

### Levels of governance, which already exist at both ends

A **widget** has a registry entry, a version, a digest, a release file and an
audit. A **pack** has a repository, a commit SHA, an admission status, named
reviews and a curated owner. A composition sits between them and can move up:

1. **Private.** Saved in one browser. Governed by nothing, which is correct —
   nobody else is relying on it.
2. **Shared.** Exported and sent to a colleague. Needs a name that does not claim
   more than it does, and the versions it was built against.
3. **Published.** In a composition repository. Pack-shaped: owner, commit, review
   state, admission.

The naming convention for compositions is the one piece with no prior art. The
widget convention governs node types the project controls. A practitioner naming
their own routine primitive is not bound by it, and should not be while the
composition is private — but a published one read as equivalent to a reviewed
widget is exactly the `xpert` problem with more authors.

### Widget use tracking

Proposed by the practitioner during the widget audit, raised again on 2026-10-10,
and not recorded until now — which is itself the kind of lapse experiment 73
describes.

`npm run usage:widgets` counts nodes across shipped examples and frozen fixtures.
It cannot see a widget a practitioner adds to a blank canvas, so a widget in daily
use and a widget nobody has ever added look identical to it. That is the evidence
missing when asking whether a widget earns its place.

What would need deciding first:

- **What is counted.** Adding a node is not using it; a node that never runs is
  not evidence. The existing vocabulary already separates these — a **widget** is
  the contract, a **node** an instance, a **workflow step** one execution — so
  the count should say which it means.
- **Where it is kept.** Workflows are in browser `localStorage` and nothing is
  sent anywhere. Any count stays local, and should be readable by the practitioner
  rather than only by the project.
- **What it must not become.** A usage count is not a quality measure. The least
  used widget may be the one that carries the hardest-won distinction, and a
  number that invites pruning by popularity would delete exactly those.

Not started.

### Proposed: a data quality widget, with an editable table

Asked for 2026-10-10. One widget that reports on the quality of whatever is connected to it —
duplicates, missing values, and the rest — and an editable table beside it where a row can be
inspected and corrected.

Why it fits now rather than being a nice extra: every input this application has gained lately
hands over data whose faults are real and currently invisible. The facility sources drop records
and count them by reason, but what survives still holds duplicate facilities under slightly
different names, missing kinds, and coordinates that are precise and wrong. A practitioner can see
the drop counts and has nothing to act on them with.

What it would need to settle first, because these are the decisions that make or break it:

- **What it reports, per carrier kind.** Duplicates mean something different for a point layer
  (same facility, two records) than for a table (repeated key tuple, which `table_input` already
  refuses). The report has to adapt to the input the way the ruleset widget was argued to in
  [65](experiments/65-ruleset-as-data.md), and that argument should be reused rather than
  redone.
- **Whether editing is an edit or a correction.** A changed value is a new claim about the world,
  and the provenance has to say who changed what and why, or the output is a dataset nobody can
  defend. The evidence and receipt machinery already exists for this; what is missing is the
  decision that an edit is recorded rather than applied silently.
- **Whether it is one widget or two.** Reporting is a check and belongs with the comparisons and
  checks group; editing produces a derived layer and is an operation on data. The naming convention
  says the name states the operation, and "data quality" names a category, not an operation — the
  same defect the audit found in `policy` and `access`. Likely `check_data_quality` plus
  `correct_records`, or a single `review_records` if the two cannot usefully be separated.
- **Where the editable table lives.** There is already a table editor for `table_input` and a pushpin
  editor for points; a third editing surface would be the third place the same decisions about
  validation and attribute schemas could drift apart.

Not started. Recorded in full because the question "what should it report" is the design, and
answering it in passing while building something else is how a category noun becomes a widget.

## Known and recorded, not yet scheduled

**The South London example carries no workflow bundle.** The widget gap is closed — `rate` reads
the five rows directly — so what remains is the workflow document, its export into the example
repository and the digest re-pin. The example is pinned at a commit that carries data and
provenance only.

**The documented gate is Chromium only, and so is CI.** ~~Done 2026-10-13.~~ The default in
`playwright.config.mjs` is now `chromium,webkit` and the Pages workflow installs both. It was
changed after measuring that all 102 browser checks pass under WebKit unmodified, so the gate
began at parity rather than with exemptions. This was the precondition
[70](experiments/70-webkit-parity.md) set for any desktop packaging decision, raised again when
the practitioner asked whether the application could be compiled to Tauri -- which runs WKWebView
on macOS. Firefox remains opt-in.

**Nine of the ten published maps cannot show a basemap, and the tenth ships with it off.**
Raised by the practitioner on 2026-10-14: *"Our map_output layers do not even have a basemap!"*
Measured the same day — the control is rendered only when the input is `polygons` **and** the
presentation is `interactive` (`src/app.ts:94`), because tiles are Leaflet's and `interactive`
is the only presentation that mounts Leaflet. Every other map is a local SVG, which cannot hold
a tile without fetching and embedding one. So a reader of any worked example sees geometry on
blank ground. Recorded, not fixed: the basemap in use is now layer 0 in the receipt
(`fw:BasemapLayer`, `fw:layerTileProvider`) instead of a property of the specification, and
OpenTopoMap's CC-BY-SA style is credited separately from OSM's ODbL data. The two ways to close
it are not equivalent and the choice is the practitioner's — a static tile composite embedded in
the plot SVG (self-contained figure, one request per render, an embedded raster in every export)
or more maps made interactive (cheap, but an interactive view has no scale bar and exports
without its ground). Both in [the Map widget page](widget-specs/map_output.md).

**Three of six rule applications carry their rules outside a declared ruleset.** Moved here from
the blocker ledger on 2026-10-15 for the same reason. `coverage_check` holds six N3 rules in a
template literal; `facility_audit` and `slr_threshold_comparison` classify with a TypeScript
ternary and call no reasoner at all. The standardization ratchet sees none of the latter two kinds.
What makes it worth doing is not tidiness: `coverage_check`'s policy is stated in a code comment —
*"Boundary points are included by policy"* — and two of its rules map **different** relations to
the **same** decision, Outside→Review and MissingLocation→Review, so the policy collapses
outside-ness and unknown-ness where a declared ruleset would have to say which it meant. Hosting
it also needs a form extension the authored ruleset shape lacks: one of its rules concludes about
the **activity** rather than a subject, and `slr_threshold_comparison` compares field to field.
**Lifts when** all six resolve a declared ruleset with a basis and an output vocabulary including
an unknown value, with byte-identical conclusions on the frozen fixtures.

**Worked examples as repositories, starting with Snow's South London water supply study.** The
practitioner, 2026-10-20: *"We also have the potential to set up a downloadable worked example from
a repo - the water provider study by John Snow in South London"*, and *"worked examples do not have
to occupy space in the downloaded app, we can set them up as repos read from a curated manifest."*

Recorded in [experiment 127](experiments/127-examples-as-repositories.md) with the measurement and
the rule analysis. Three things are known and are the reason it is here rather than in progress:

- **The rule already permits it.** Experiment 49 records that preparation may download *resources*,
  never widget *definitions*; an example declares no node type, so `runtimeFetching: "none"` does
  not reach it. No admission rule has to change, and nobody should propose amending one.
- **The saving is 9% today.** 1.0 MB of an 11.25 MB precache is example data, 640 KB of it a single
  GraphML. The case rests on the examples not yet written — the cross-border archetype's would carry
  ten countries of boundaries, rasters and routes.
- **The cheapest first step is a read, not a build.** `examples/snow-gboh/provenance.json` pins
  `snow.zip` at a digest and its documentation names **8 datasets**, of which 2 were extracted. If
  the sub-district table is among them, the licence analysis and the NOTICE already exist. This has
  not been checked, and it needs network this environment does not have.

The example would be the first in the project to divide by a population: `rate` has zero example
uses, and it already refuses to compute without `numeratorPeriod` and `denominatorVintage`. The
geographic frame — 1851 registration sub-districts — is the piece most likely to carry
non-commercial terms, which is the GADM problem again.

**Worked examples as repositories, starting with Snow's South London water supply study.** The
practitioner, 2026-10-20: *"We also have the potential to set up a downloadable worked example from
a repo - the water provider study by John Snow in South London"*, and *"worked examples do not have
to occupy space in the downloaded app, we can set them up as repos read from a curated manifest."*

Recorded in [experiment 127](experiments/127-examples-as-repositories.md) with the measurement and
the rule analysis. Three things are known and are the reason it is here rather than in progress:

- **The rule already permits it.** Experiment 49 records that preparation may download *resources*,
  never widget *definitions*; an example declares no node type, so `runtimeFetching: "none"` does
  not reach it. No admission rule has to change, and nobody should propose amending one.
- **The saving is 9% today.** 1.0 MB of an 11.25 MB precache is example data, 640 KB of it a single
  GraphML. The case rests on the examples not yet written — the cross-border archetype's would carry
  ten countries of boundaries, rasters and routes.
- **The cheapest first step is a read, not a build.** `examples/snow-gboh/provenance.json` pins
  `snow.zip` at a digest and its documentation names **8 datasets**, of which 2 were extracted. If
  the sub-district table is among them, the licence analysis and the NOTICE already exist. This has
  not been checked, and it needs network this environment does not have.

The example would be the first in the project to divide by a population: `rate` has zero example
uses, and it already refuses to compute without `numeratorPeriod` and `denominatorVintage`. The
geographic frame — 1851 registration sub-districts — is the piece most likely to carry
non-commercial terms, which is the GADM problem again.

**A deduplication primitive, after the data says how to match.** The practitioner, 2026-10-20,
with an OpenStreetMap search and an Overture Places search on one map: *"The other primitive we
would need is a deduplication widget. For example, health facilities can be deduplicated by name
and point location. By name can be algorithmic match or exact match, but we can study the OSM and
Overture Places data sets before we decide what would work."*

The need is visible already: two sources over one study area draw the same hospital twice, and a
count of facilities is wrong by however many of those there are. What is NOT yet known is the rule,
and that is the point of recording it here rather than building it:

- **Name.** Exact match is cheap and will miss "Hôpital Général de Référence de Goma" against
  "HGR Goma". A token or edit-distance match will join things that are not the same clinic. Which
  errs where is a property of these two datasets, not of the algorithm.
- **Location.** Two records of one facility sit metres or hundreds of metres apart depending on
  whether a source digitised the building, the compound or the signpost. The threshold is a
  measurement, not a default.
- **What the study would produce:** on one real area — North Kivu is already loaded — how many
  pairs match exactly by name, how many within an edit distance, the distance distribution between
  candidate pairs, and how many are in one source only. That is the evidence a matching rule can be
  argued from.

Asked up front, because the project keeps finding the same defect: `compare_point_sets` already
pairs two point layers and `nearest-neighbour` already measures proximity. A deduplication widget
either uses those or duplicates them, and D2 should settle which before a third implementation
exists.

**One widget cannot be added from the palette as a draft: `slr_threshold_comparison`.**
It validates its full contract on every edit, so `change()` rolls back and the
canvas appears to ignore the click. Recorded in
`tests/palette-add.browser.mjs`, which fails if the set grows. Four once:
`slr_extract_import` retired on 2026-10-26, and `rate` and `case_series` were
fixed on 2026-11-06 (0.33.0) when the Brazil dengue example needed Rate
(experiment 180).

**Done 2026-11-11: Retire worked example 01 Heat outreach** (docs/audits/old-naledi-audit.md; its real-data successor is
TODO 30). The practitioner, 2026-10-17: *"we can get rid of
that example as we generate better ruleset examples. That one was for starters and has outlived
its usefulness."* It is the oldest example and the one that gave `outreach-criteria` its only
use outside the teaching example. Retiring it needs the workspace key, the example template, the
tests that load `?example=heat`, and `apply_ruleset`'s evidence rung all checked — the widget
loses an example use and may drop a rung.

## Done

**The lab check coverage ratchet exists, and thirteen of the 26 are done.** Done
2026-10-11. The classification could not be derived — `implementation.definition` names
`src/core.ts#TYPES` for 39 of 51 widgets, so the registry does not record where most
widgets are implemented — so it is declared and reviewed instead, and the validator
enforces completeness and the ratchet rather than the judgement. Verified by breaking it
four ways. Thirteen widgets now have checks, all agreeing. Three recompute the
John Snow Voronoi example, which is independently verified end to end, and the four primitives
of the isochrone decomposition are now all checked. (An earlier version of this entry said
`isochrone` could therefore be compared against its own decomposition. That is wrong and
[41](experiments/41-validation-lab.md) forbids it — both sides would be Fieldwork. What is
cheaper is that the reference code in checks 07 and 08 composes into a reference for the
monolith.) Three checks failed on their first run and in every case the
criterion was wrong, not the widget — most instructively `22-case-series`, whose own docstring
named the week as the dangerous rule before the code got that rule wrong. Awaiting fell
26 → 13.

**Notebook CI is complete, in both environments.** Done 2026-10-11.
`scripts/run_notebooks.py` executes every notebook under CPython -- 20 of them as of
2026-10-11, in 14 s -- and
`node/check_09_notebooks_browser.mjs` executes them in the browser kernel in
58 s; both fail on any error cell and **both block publication**. The browser
half was the open item, blocked on `02-clip-vs-rasterio` not completing in
twelve minutes. Cause: requesting `pyproj` alongside `rasterio` makes
`rasterio.open` kill the kernel outright, and a fatal kernel error produces no
error cell, so the runner waited for an execution count that could never arrive.
Each notebook now requests what it imports, and the runner races cell completion
against kernel death. Record: [97](experiments/97-the-browser-kernel-gate.md).

Two things that followed and are **not** resolved: the Pyodide distribution is
loaded from a CDN pinned by nothing in the lab, so an upgrade would be found out
by the gate failing; and the crash is an unexplained upstream defect with a
two-package reproduction that has not been filed.

**The experiment document is standardised.** Done 2026-10-11:
[docs/experiments/README.md](experiments/README.md) states the form,
`validate:experiments` gates the two parts a machine can honestly read, and it
runs inside `npm run check` and so in CI. The five questions are deliberately
**not** enforced — they are a reading test, and a validator demanding
`## What happened` would have produced 96 conforming documents and no better
reading. 9 of 96 conform; 87 are recorded in
[standard-debt.json](experiments/standard-debt.json) and the list only shrinks.
Record: [96](experiments/96-the-experiment-document.md).

The new **what changed our minds** element is in place on four documents and
counted in every run. It is not required, because not every document had its
mind changed; it is counted so that it does not quietly become a rule nobody
follows. If the count sits still for a month, that is the finding.

**Old Naledi is an incomplete example that was never revisited**, and a slice of the Gaborone TB
ABM notebooks is the way to raise it. The practitioner's point, 2026-10-12. Not scheduled.

Measured the same day, per worked example, from `widgets/evidence.json`:

| Example | Widgets | Lab-checked | Check owed |
| --- | --- | --- | --- |
| snow-voronoi, snow-geoprivacy, snow-epidemic-curve | 10 each | **4** each | 0 |
| snow-isochrone | 12 | **4** | 1 (`isochrone`) |
| **old-naledi** | 10 | **1** | 3 — `access`, `facilities`, `samples` |
| sea-level | 8 | **0** | 3 |
| heat | 6 | 1 | 1 |

So the claim holds and is sharper than "incomplete". The four snow examples carry four
independently checked widgets each; Old Naledi carries one of ten. Sea-level is weaker still and
its weakness is **owned** — all pack work is deliberately postponed and the record says so. Old
Naledi's was not owned by anything until now.

Three things follow, and the first is a correction to today's own work:

- **It was being used as an oracle.** The blocker `ruleset-as-declared-data` named "every frozen
  fixture and Old Naledi classification replays identically" as its liftTest, and that test passed,
  and the lift is recorded. But an incomplete example's frozen expectations are weaker evidence
  than that liftTest implied. The merge is not thereby wrong — 356 unit and 97 browser tests pass,
  and check 23 verifies the rulesets exhaustively and independently — but the Old Naledi half of
  that argument should be read for what it is.
- **It is where the example-bound widgets live.** Of the widgets still declaring themselves
  example-specific, `access`, `facilities` and `alert` are Old Naledi's or the heat demo's, and
  `facility_audit` is Old Naledi's presentation widget with a decision rule hidden in a ternary.
  An example nobody revisited is where widgets accumulate that nobody generalised.
- **A real slice beats a synthetic one.** Its sample locations are a generated grid with
  Old Naledi's spacing, and `NB06_NAMED_EVIDENCE` carries two facilities keyed by registry id
  after a name-string match was found and fixed. A slice from the Gaborone TB ABM notebooks would
  replace generated demonstration points with real structure, which is also what would let
  `samples`, `access` and `facilities` be checked against something.

What would settle the size of the slice: the smallest one that exercises the same four stages the
example claims to teach — a boundary, a facility registry, an access proxy, and a classification
with its basis — without needing a widget that does not exist.

**The ruleset widget stopped being pinned.** Done 2026-10-15, in two halves on the
practitioner's reports. First *"this is not the design we discussed, the rules are pinned not
very flexible"*: experiment [106](experiments/106-rule-builder-ui.md) had specified the authored
form on 2026-10-12 and none of it was built, so a practitioner met a dropdown of four bundled
rulesets whose text was fixed. The compiler and B1 followed — all three shipped rulesets rebuilt
in the authored form reach identical conclusions under the real engine. Then *"I see the ruleset
widget but it's not editable"*, and *"perhaps the rule editor should be a modal dialog so there
is enough space"*: `src/rule-editor.ts`. **Still open:** two comparators are offered that have
never been executed against the real engine (B2), and conclusions are free text, so two rules
can disagree and only a run catches it.

**A measurement states its unit.** Done 2026-10-15. Numeric fields and settings declare a QUDT
unit, a comparison whose sides disagree is refused by name rather than converted, and the check
runs while a rule is written as well as when it runs. What no rule can catch — a bare literal
takes the field's unit — is met by showing that unit beside the box. Closes A7, the second of
106's three debts; the example and its tests exercise all three.

**A map has layers, not modes.** Done 2026-10-15, a day after the direction was settled and
written into the docs without the code changing — which is what
[docs/directions.json](directions.json) now exists to catch. Every layer port is always
declared, the renderer is read from the connections, and the node carries the layers it draws
plus one configurable port. Basemaps became reachable on every map as a consequence: the
interactive renderer had required polygons, which is why nine of the ten shipped maps could not
have one.

**A practitioner is told when the version they are running is not the current one**, and a stale
cached build can be cleared without developer tools. Done 2026-10-15. The service worker served
a cached build forever and the page could not say so; navigations are network-first with a cache
fallback, the header names a cached version, and `?reset-cache=1` clears it from an embedded
browser. Ruleset versions declare what they changed and whether moving is a drop-in.

**The manual is for the person using the widget.** Done 2026-10-15. Four pages rewritten to one
shape — what kind of widget, what it does, what to connect, how to use it, which examples
exercise it, what it will not do — with the design records moved to `docs/widget-specs/` and the
split enforced from both sides.

**A practitioner is now told when the version they are running is not the current one.**
Done 2026-10-15, on the practitioner's instruction of 2026-10-14: *"We should not offer up old
widget versions in the palette, only updated versions. When new versions appear, and a workflow
is run that requires an old version, we have to alert the user that there is a newer version. The
widget manual should explain what was changed in the current version, and to warn of deprecated
or incompatible functionality."* The palette half shipped that day. The other two halves shipped
now, and both were **available in the data already and read by nothing**: widget releases have
carried `changes` since the registry existed — 148 descriptions across 147 release files — and
the ruleset layer has carried them since 2026-10-12. Computed, published, and inert, for the
sixth and seventh time.

What is built:

- **A superseded ruleset pin says so, in the Inspector and at the run.** `supersession()` reads
  the change notes of every version between the pin and the newest, so a pin two versions behind
  is told about both, and styles the notice as a danger when any of them declares an
  incompatibility — because then the choice is not "update when convenient" but "rewire or stay".
  The run names every superseded pin it just used, since that is the moment a result is produced
  by rules the practitioner may not know are superseded.
- **Every newer version now declares what it changed and what moving costs.** `incompatibility`
  and `deprecates` are typed and required: `scripts/validate-rulesets.mjs` fails a version that
  supersedes another and declares no changes, and fails a version that moves a port and states no
  incompatibility. Verified by removing one and watching the gate fail.
- **The Inspector says what the offered version of a widget changed**, folded for an ordinary
  release and open for a breaking one, from `widgets/release-notes.json` — generated by
  `scripts/release-notes.mjs` from each widget's current release, checked by
  `npm run validate:release-notes`. All 53 current releases say what they changed; 4 are breaking.

Two findings fell out of doing it, both recorded above under what is not scheduled: a widget
version labels code that only ships one version at a time, which is why the alert is a ruleset
mechanism and not a widget one, and the release change vocabulary has ten values.

**DONE 2026-10-25 — a static figure carries its own ground.** A raster basemap is fetched
once and baked into the figure as `data:` URIs, cached in the payload store so a later visit
redraws it offline, and credited in the figure because ODbL attaches to the copy. Each tile is
placed by its own corners, since tiles are Web Mercator and this plot is equirectangular.
[Experiment 137](experiments/137-a-static-figure-can-carry-its-ground.md). **Written without
reading the prior art, which is the finding worth keeping**: [52](experiments/52-cacheable-basemaps.md)
had already concluded "PMTiles for interactive navigation, Natural Earth for static figures" and
measured 215 kB for Natural Earth context, and [53](experiments/53-reproducible-maps.md) had
already recorded that a live tile basemap cannot be reproduced at all. **Still open:** reconcile
137 with 49, 51, 52 and 53; Natural Earth for static figures is the recorded answer and is
unbuilt; the OpenFreeMap styles are vector and still cannot be baked.

**DONE 2026-10-25 — the figure defects the practitioner found by looking at figures.** A raster
was a mode that threw away every other wired layer; `oldMap` and the isochrone plot each drew
colours and marks their own keys contradicted; the orphan prune discarded any output whose node
id ended `-map` or `-table`, which would have thrown away the whole geoprivacy run on any node
delete; `deleteWorkflow` asked whether a key had a slash rather than whether the application
ships the example; the Hagelloch curve drew 87 overlapping labels under an axis titled
"Category", sourced to a run UUID. Each is in its own commit with what it does not establish.

**DONE 2026-10-25 — Snow's own map, and mark size as a setting.** Both John Snow workspaces drew
a catchment map and neither drew the figure the outbreak is remembered for. Mark radius is now
per layer, because eight pumps across a parish and 250 addresses in four streets are one figure
and no single default serves both.

**DONE 2026-10-25 — the interface stopped assuming a travel mode.** Six runtime messages said
"the walk" whatever mode was declared, including the note that travels into a published figure.

**DONE 2026-10-25 — gates run in a worktree.** `scripts/gate.sh` gates a commit in
`../fieldwork-gate` on port 4184, so the main tree stays usable for the 25 minutes and what is
validated is what would be pushed. [CONTRIBUTING.md](../CONTRIBUTING.md) carries the pipeline and
the merge policy for human developers; AGENTS.md carries the same for agents.

**DONE 2026-11-28 — an edit applied during a run is no longer dropped** (0.204.7). Found 2026-11-27 fixing PR 10's
review: Table's Presentation, set while Snow's geoprivacy example ran its first pass, was lost in 2 of 3 tries. The
dialog already said the workflow was running (since 0.171.0) but did not apply when the run was done. The practitioner
chose to keep the dialog open and say to wait; Apply now waits for the run and then applies, and Cancel while it waits
applies nothing. `tests/config-apply-during-run.browser.mjs`.

**DONE 2026-11-28 — widgets added from the library land clear of one another** (0.205.0). Found 2026-11-27 writing the
blank-port test: three added in a row overlapped, each placed 80 px from the last. `freeSpot` in `src/layout.ts` places a
new widget where it touches no node as drawn. `tests/added-widgets-clear.browser.mjs`. The notice that covered the third
one's port was not looked at separately. **Checked 2026-11-28, not reproduced:** three widgets added in a row
(Point data twice, then Measure distance) at 1050 × 766 px in Chromium; after each add, every notice on screen was
measured against every port, and none covered one, and each new widget ended wholly in view. The 0.205.0 placement
puts a new widget in the visible part of the canvas, away from the bottom edge where the notice sits.

**DONE 2026-11-28 — the write-up's and the export's tables to the table standard** (0.205.0, Table 0.16.0), with the
standard's open items: decimal places, unit and note per column, small counts hidden, a count and its percentage in one
cell.

## Moved 2026-12-11, after a checked sweep

Each item below was checked against the code, releases, experiments and audits before it moved; the verdict and its evidence, item by item, are in [the sweep](audits/todo-sweep-2026-12-11.md). Word for word as it stood in TODO.md at 02e2303b, under the section it stood in; links adjusted to work from this folder, and the term withdrawn on 2026-12-11 named as "the withdrawn term" where the decision withdrawing it is recorded, so the vocabulary check does not count the record of its own withdrawal.

### From: The batches from 0.211 (the practitioner, 2026-12-01: *"Let's plan to distribute these in batches"*)

- **0.211, built 2026-12-01:** Copilot's sixth review of PR #15 (done: Measure area 0.4.1); the tests inside Two-by-two, as
  the practitioner asked, not in a widget of their own (chi-square, Yates, Fisher, mid-P; stratified Mantel-Haenszel;
  matched pairs with McNemar), the arithmetic already in the kernel; Chart 0.28.0, a colour ramp and an edge for shaded
  points (*"like in Python seaborn or matplotlib … or be able to give it a dark border"*); the audit of planned
  epidemiology enhancements in docs/audits/, closing the 18 records that read as open but are done and joining the
  duplicates; lab checks for Rate and Transmission chains; small fixes (Two-by-two's wording for an empty column; age
  groups in age order in Total within groups).

  00. **Done 2026-12-02.** An outside review of the 0.203–0.210 modules (pasted by the practitioner, 2026-12-02), each
     finding checked against the code before it was accepted; all nine held, one minor. Each fixed with a test that
     failed first (CHANGELOG 0.212.0):
     - Appraise works: `validateWorkflow` refuses a "not-retrieved" decision (core.ts, the decisions check), so a session
       holding one is rolled back on Apply and a saved workflow with one does not reopen; the decision's own line looks
       its reasons up in the current criteria only and throws on the retired "full-text-not-available".
     - Find literature for terms: a saved search's items are not validated; a source's `received`, `reported` and
       `pages` reach Configure's markup through `toLocaleString`, which passes a string through (stored XSS), and the
       receipt's N3 unquoted (injection).
     - Identity: Lock leaves the passphrase in `unsealed` while the dialog is open, so adding a sealing key afterwards
       reopens the identity without it.
     - Supabase: a secret key with leading whitespace passes the `sb_secret_` test, and the secret is saved untrimmed.
     - Credentials' Check sends GitHub, OpenAlex, Esri and CARTO keys to those services whatever origin the entry names
       (minor: a key filed under another origin is never spent there).
     - Compare point sets' migration makes connector IDs from two IDs joined, past validation's 80 characters.
     - Join a table to areas guesses the key column from the whole melted table, so a wide file of several columns is
       refused as finer than the study area unless the column is named.
     - Saving stringifies and hashes every kept payload on every edit (a literature search of 85 MB), and a step whose
       data is not inline loses its reference (`delete params.dataRef`, `areaRef`, `searchRef`, `appraisalRef`).
     The review also says its earlier (v0.202) P0 and P1 findings in the kernel, the service worker, sealing, the binary
     parsers and the workers are still live. **Unverified:** the list is in no file of the repository and in none of the
     three Claude Code sessions on this machine (searched 2026-12-02; the one code review on record,
     docs/audits/code-review-2026-11-23.md, is Fieldwork's own and its items were acted on at 0.200.0). It was made in the
     reviewer's own session; the practitioner to paste it, with file and line, before any is taken.

  01. An independent review of five areas ([the audit](audits/independent-review-2026-12-02.md); the practitioner,
     2026-12-02: *"So that should be verified independently."*). Taken here, each with a failing test first: a recipient
     added through project.json (encryption-1); the street network's cache deleted on every release (service-worker-2);
     a Stata file read with invented rows (parser-6); a GeoTIFF loop bounded by the file (parser-3); decompression
     bounded only afterwards (parser-1, parser-2, parser-7); satellite lanes that do not stop (worker-2); key-derivation
     rounds from the file (encryption-3, parser-4); the service worker's update (service-worker-1, service-worker-4); a
     satellite read with no timeout (worker-3); the kernel's panic handler (kernel-1). **Done 2026-12-02**, all ten,
     each test seen failing first (parser-1's after its fix, with the old path run alone beside it); the audit's Fixed
     section says how. **encryption-2**, an opened identity kept through a reload: decided and done 2026-12-02 (kept by
     default, said plainly; This computer is shared keeps nothing). The rest stay in the audit for a later batch.

  1. **Done 2026-12-02** (Two-by-two 0.9.1; experiment 237 quotes STROBE and ICMJE; the ASA statement not read, its
     page refused). Two-by-two's tests folded under a closed "Statistical tests", intervals first; when the smallest expected count is
     under 5 the summary says Fisher's exact test applies; no p value above the estimates, a recorded departure from an
     earlier engine of the practitioner's own. Wording settled first from STROBE (item 16), ICMJE and the ASA statement
     on p values, quoted exactly.

  2. **Done 2026-12-02** (experiment 239; example-1976-los-angeles-endometrial, pinned; lab check 59 merged and
     pinned in widgets/parity.json the same day). The Los
     Angeles endometrial cancer example (below), an experiment first.

  3. **Done 2026-12-02** (Raster input 0.17.0). WorldPop's list moved to R2025A (item 6 below): the totals were already
     there (2026-11-11); added, age and sex and the 1 km files.

  4. **Done 2026-12-02** (Detect unusual counts 0.4.0; experiment 228's section of that date). Farrington flexible, then
     historical limits, in Detect unusual counts, checked against R's `surveillance`. The same day, every method moved into
     the Rust kernel (`kernel/src/surveillance.rs`).

  5–10. **Moved to 0.213, 2026-12-02** (the practitioner: *"finish up 0.212 so we can publish"*, choosing to publish
     what is done), with gis-kernel-5 from item 00.

  1a. **0.213: the census example carries its windows** (the practitioner, 2026-12-03: *"include the windows in the
     example"*; [experiment 209](experiments/209-three-population-rasters-and-the-census.md)). Measure each of the six
     windows compressed; then the windows as files of the example repository, pinned by digest, unless a measurement
     says a file is too large for the repository, which comes back as a question. **Done 2026-12-03**: 87 MB in six
     files, the largest 46 MB; fetched the first time a workflow needs them (the practitioner's choice that day), and
     the open says so. The first run also found the example's Relate step broken since 0.209; repaired in the example.
     Botswana's run from fetched windows is not tested.

- **Shaping data as networks** ([experiment 241](experiments/241-shaping-data-as-networks.md); the
  practitioner, 2026-12-02: *"author networks, institution networks, country networks, citation networks"*, then *"The
  experiment should be generic to describe how fieldwork can shape data as networks for visualization in
  vega-lite."*). Any link or membership table into a nodes table and a links table; drawn by a network output widget
  with Cytoscape.js (decided 2026-12-03), positions kept in the nodes table; exported as CSV and GraphML. The
  literature's author, institution, country and citation networks first. **In 0.215** (moved 2026-12-04).

### From: Queued for the batch after 0.210 (the practitioner, 2026-12-01)

2. **Spatial autocorrelation** (*"can spatial autocorrelation be applied to these types of data?"*, then *"Yes to
   autocorrelation queueing"*): global Moran's I and local clusters over polygons, with the neighbours' rule stated. The
   worked case is Rio de Janeiro's: whether ground temperature, once height is accounted for, is still clustered along
   the coast; and dengue per 100,000, smoothed first. Settle first, as "Gap: spatial statistics" below asks, the question it
   answers in a practitioner's words and what it must not be read as. Checked against PySAL in the lab.

3. **Farrington for syndromic surveillance** (*"A few things we also have not finished - Farrington for syndromic
   surveillance"*): Farrington flexible (Noufaily 2013) in Detect unusual counts, proposed 2026-11-21 and not decided
   (below, under "Threads from 0.154.0 and 0.155.0"); checked against R's `surveillance`.

6. **WorldPop's list moved to R2025A, for 0.212** (the practitioner, 2026-12-01: *"For WorldPop list yes, add to TODO and
   include in one upcoming batch."*). **Done 2026-12-02:** the 100 m totals had been offered since 2026-11-11, so this
   line's "2000–2020 only" was out of date; added, age and sex at 100 m and 1 km and the 1 km totals, each with its
   own DOI (Raster input 0.17.0). As first written: `widgets/worldpop-catalogue.json` (taken 2026-10-22) offers the
   2000–2020 series only; WorldPop's Global2 R2025A covers 2015 to 2030, counts and age-and-sex structures by country at 100 m and 1 km
   (REST aliases `G2_CN_POP_R25A_100m`, `G2_CN_Age_R25A_100m` and their 1 km forms). Age and sex by district is what
   experiment 220's population asks for. FuturePop's SSP projections to 2100 are not this item: totals only, global
   zips of 3.8 GB ([the reading](research/worldpop-future-population-2026-12-01.md)).

### From: Next, in order (2026-11-20; each item's status checked against the releases 2026-11-26)

1. **Done in 0.153.0 to 0.155.0.** Tabular data's sources as tabs: Your file, From an address, Census tables, Tide gauges with its map of every gauge, and DHIS2; the census and tide-gauge manual sections; the study area picker reading the boundaries repository.

1a. **Done in 0.167.0 and 0.168.0** (`tests/table-stress.test.mjs`, 13 tests): six made-up tables, each around one trap, through every step that takes a table, and the steps that read one through other ports (Cases by period, Rate, Space-time scan through Point data, Deduplicate records), a wide read, and 250,000 rows through Select, Total and Relate (each under 2 s in Node). Fixed: a refused run names its step; Total within groups says blank keys and near-identical names; Relate counts an empty cell; Cases by period refuses a blank count and counts what it leaves out; Rate gives no rate on a zero denominator; Deduplicate records does not merge two blanks. **Not stressed here:** Apply ruleset (its rules have their own tests, `rule-evaluation` and the rulesets example) and the three sea-level steps, whose tables have a fixed contract.

2. **Done in 0.154.0.** Raster streaming for GHS-POP over DR Congo: [GHS-POP over DR Congo is refused](#ghs-pop-over-dr-congo-is-refused-8-byte-cells-found-2026-11-19-streaming-decided-the-same-day).

5. **In place by 0.170.1** (the conditional-gating replay below says so; verification nightly on WebKit since 0.192.0). The gate: recorded copies of live services, from-scratch tests on several workers, and a live-service check on GitHub ([gating audit](audits/gating-audit.md), Decided 2026-11-19).

6. **Done in 0.163.0:** Sample a raster, Keep points inside the area and Summarize points to polygons have theirs, and a test steps through all seven. ~~Show-me-how walkthroughs for spatial steps~~ (0.154.0 gave Area around a point, Buffer study area, Calculate area and Clip polygons theirs): batch 1, Join a table to the study area and Sample a raster; then batch 2, Keep points inside the area and Summarize points to polygons ([Comprehensibility](#comprehensibility-five-known-problems-actionable-now-2026-11-07)).

### From: Threads from 2026-11-25 and 2026-11-26

- **WebKit's offline reload: answered in 0.204.0.** The reasoning worker loads from the offline cache in WebKit: the run
  after the offline reload completed in 5 of 5 local runs. What failed `tests/outputs.browser.mjs` (2 of 5) was
  WebKit reporting OpenStreetMap tiles cut off by the offline reload as page errors. The test now sets aside only
  cross-origin tile requests made while it holds the browser offline: 5 of 5 in WebKit, locally. Earlier local failures
  named `build/reasoning-worker.js`; that did not recur in five runs, and the service worker's refusal of it in other
  WebKit tests (below) is still open.

- **Table presented to a standard** (the practitioner, 2026-11-27: *"Since table outputs are render facing, we should be
  able to style them according to established table presentation standards"*; *"really look pretty but also vision
  impaired friendly"*. A widget enhancement; [the research](research/table-presentation-standards-2026-11-27.md)).
  **Built in Table 0.15.0:** the agreed rules on every table in Results and in Configure…'s preview, and a Presentation
  section (title, decimal places, separators, absent values, shaded rows, notes, source). **Built in Table 0.16.0
  (0.205.0):** decimal places, unit and a numbered note per column; small counts hidden by a declared threshold; a
  count and its percentage in one cell for a table of rows; the write-up's and the draft's tables to the same rules.
  **Left:** a count and its percentage in one cell for tables of points and of polygon summaries; whether rounded
  parts that do not add to their total are said so. Measure: tables with a title, columns of numbers not
  right-aligned, columns mixing decimal places.

- **0.209, agreed 2026-11-29** (the practitioner: *"Let's add all except the Build appraise works widget"*), gated in
  parts, each pushed when green: (1) **long-table leftovers first**, the practitioner's priority of 2026-11-29 (*"make
  sure there are no left overs"*), which slipped from 0.208: Data quality and Quick look read wide, search and counts,
  the pickers from one reading of the wide columns, Append rows' wide preview; (2) **literature sources**: Semantic
  Scholar removed (*"It's not very reliable"*: 4 of 12 keyed requests answered, measured), PubMed Central added, medRxiv
  preprints through Europe PMC, a Cochrane-reviews-only option, SciELO, LILACS and the Cochrane Library as hand-search
  links, a work added by DOI through Crossref, BIREME's terms for a BVS key researched; (3) **literature as data**, the
  gaps of [234](experiments/234-journal-requirements-as-a-fetch.md)'s spike: past the first page, journals by
  ISSN, every author with ORCID, institutions and countries, counts said as works in Total within groups and Chart, and
  the receipt naming its works in standard terms; (4) the repository `example-2026-open-access-epi-journals`; (5) **done
  2026-11-30, on PR #14** (the practitioner chose these two of the carried items): Compare point sets retired
  ([its audit](audits/compare-point-sets-retirement.md)), and the `webkit-time-and-workers` branch folded in.
  Items (3) and (4) are carried to 0.210. The [ontology audit](audits/ontology-gaps-and-drift-2026-11-29.md)'s
  fixes moved to 0.210 (the practitioner, 2026-11-30: *"Let's add the ontology fixes to next batch"*). Added the same
  day, first: a test-reliance audit, false successes and false failures, after a test passed on a release note.

- **After the open-access example is solid** (the practitioner, 2026-11-29: *"For our DRC ebola worked example we can
  include the find literature workflow as a test of the widgets. We can do this after our open science worked example
  is rock solid."*): the DRC Ebola worked example gains a Find literature workflow on the Ebola, bats and mining
  question, the search the literature browser test already answers from recordings.
  **Done 2026-12-06** (0.217): the search on the test's terms (the practitioner, 2026-12-05: *"The test's terms"*), 1,283
  works, and the project's first workflow, pinned at 33ef8a3; the mining sites and bats are not in it yet.

- **Carried from 0.209 to 0.210 (2026-11-30, when PR #14 was made ready to merge):** literature as data (each source's
  results past its first page, journals by ISSN, every author with ORCID, institutions and countries, counts said as
  works, the receipt naming its works in standard terms); the repository `example-2026-open-access-epi-journals`.
  Compare point sets retired and the `webkit-time-and-workers` branch folded in went out in 0.209 after all (PR #14,
  merged 2026-11-30, the practitioner's choice of the carried items).

- **Done 2026-12-06: in Safari, a detached manual does not scroll by the wheel while a dialog is open** (found 2026-12-01, fixing
  Credentials beside its manual). While a modal is open the panel is moved inside it (`placeManualFloat`, app.ts); in
  WebKit the wheel over it then scrolls nothing, where Chromium scrolls it. With no dialog open it scrolls in both.
  Measured in Playwright's WebKit, not yet in Safari itself.
  **Already fixed** by showing the panel as a popover above the dialog (2026-12-02). `tests/a-detached-manual-scrolls-over-a-dialog.browser.mjs`
  holds it: it passes on both engines, and fails on WebKit alone with the popover taken away, as the defect was found.
  Not checked in Safari itself.

- **Done 2026-12-04 in 0.214. A project file holds each workflow's payloads inline** (found 2026-11-30, building `example-2026-open-access-epi-journals`):
  three workflows reading one 60 MB literature search would carry it three times, and the world's countries likewise.
  The example is one workflow with three branches for now. Measure what a shared payload by digest in the project
  file would take; the payload store on the device already shares by digest.

- **An audit of what Overture Maps could add to Fieldwork's widgets** (the practitioner, 2026-11-30: *"let's conduct an
  exhaustive audit for how Overture Maps can enhance various FW widgets"*), in `docs/audits/`: each Overture theme
  (places, buildings, transportation, divisions, addresses, base) against each widget it could serve, starting from
  Find health facilities' Overture source (`src/overture-places.ts`); coverage in the worked examples' countries, each
  theme's licence, how it is read in a browser, and what it would replace or add, measured on one study area before
  anything is proposed. Asks before downloading any file, with its name and size. **In 0.215** (2026-12-03).

- **0.202.0, from the practitioner's UI order of 2026-11-26** (high-contrast theme first): the theme, and Show me how
  ending on Map's scale for Summarize points to polygons and Aggregate points to H3 cells, with labels kept inside the
  drawing and Voronoi's catchments in one fill; and the last three inline Inspectors (Chart, Point data, Measure
  distance) out of `app.ts`; and the commentary sweep's first pass (below, Comprehensibility 1). **0.203.0:** the sweep's
  second pass, measured. **0.204.0:** buttons by role, ports by
  one blank port with kinds as symbols, WebKit's offline reload, and experiment 233's first spike (Supabase).

### From: Threads from 2026-11-22

- **Study design's dialog** on the standard draft-until-Apply dialog: done in 0.167.0 (Study design 0.8.0).

- **Conditional gating, replayed again after the Inspector move: done 2026-11-22** (docs/audits/gating-audit.md,
  "Replayed 2026-11-22"). Over 24 releases a rule by changed file saves about 25 s of a 14-minute gate and would have
  missed nothing; not worth adopting. Item 5 is in place. **Open:** two workers in CI's verify, which would need an edit
  to `pages.yml` (asked); Brazil's from-scratch test, 8.8 minutes, the gate's floor.

- **206 closed into 228** (2026-11-22): its five questions and the syndromic methods not yet offered are 228's open items.

### From: Threads from 0.154.0 and 0.155.0 (2026-11-20), not yet ordered

- **Done 2026-11-26** (Fieldwork 0.201.0, the example at 3e99e67, lab check 54; [228](experiments/228-detect-unusual-counts.md)): the four definitions transcribed from NSSP's published queries, with ICD-10, ICD-11 (Fieldwork's translation, checked against WHO's 2026-01 release) and SNOMED CT (the GPS), the visits given discharge diagnoses, Apply ruleset's "has an item starting with" and quoted words, and a lab check agreeing visit for visit. ~~**The syndromic example on NSSP's definitions** (the practitioner, 2026-11-21: re-scoped to NSSP's, *"Both ICD-10,
  ICD-11, with free text"*, and SNOMED CT from the Global Patient Set). Syndromes ILI (ILI CCDD v1), broad acute
  respiratory (CDC Broad Acute Respiratory DD v1), norovirus (Norovirus v1, the seeded outbreak) and measles (CDC Measles
  CCDD v1); injury dropped, since NSSP has no general one. Each visit gains a discharge diagnosis in ICD-10, ICD-11 and
  SNOMED CT (GPS, CC BY-ND 4.0: terms quoted unaltered, exact codes only, SNOMED's attribution and the release in
  provenance); some missing or late. Apply ruleset gains *starts with*. Credited to CDC/NSSP with CDC's non-endorsement
  disclaimer. Before building: each NSSP query transcribed from its page, and every ICD-11 code checked in the current
  release.~~

- **206** closed into 228 on 2026-11-22; its questions are 228's open items.

- **Done in 0.155.0.** Table leftovers from the DR Congo workflow: After shows the rows as stored, then the crosstab; a long read names its value; the `measure` column a wide read makes is said as made by the read wherever it is offered.

- **Done in 0.172.0. The rest of the Inspector move** (the practitioner, 2026-11-22: *"rest of the Inspector move for app.ts"*), in five
  batches, one release each. **A, done in 0.164.0:** Cases by period, Rate, Select rows, Total within groups, Two-by-two,
  Regression. **B, done in 0.165.0:** Transmission chains, Space-time scan, Study design (now on the standard Inspector;
  its dialog the standard one since 0.167.0). **D done in 0.169.0** (Table output, Polygon layer, Georeferenced map image, Find satellite products, satellite files). **Done in 0.169.0 too:** Mean center, Donut and H3 geomasking, with Convex hull, Voronoi catchments and Network isochrone. **Done in 0.172.0:** from C, Find health facilities (Deduplicate records done
  in 0.168.0); Street network and Reachable junctions off the old catchment panel, which is gone; Show me how for the
  six steps of 0.169.0. Project to UTM retired into Table output in 0.169.0; E dropped, its three sea-level steps being retired.

- **Done in 0.155.0.** Boundary levels as published: Check this level says the level's own name where geoBoundaries
  states one (not "Unknown"), and its units beside each level of the country's census in Census tables, saying where
  no level, or two together, has as many.

- **Done in 0.173.0. GHS-POP read again from a local copy** (Raster input 0.15.0), measured on both countries'
  windows; experiment 209 records it.

- **Done in 0.175.0.** Polygons from study areas drawn as context where points are over them, with the choice in
  Configure…; a study area's country outline for context; Point data reads Excel.

- **Done as a worked example**, `example-2026-drc-ebola` ("Ebola in DR Congo: mining sites and fruit bats"): the African Bat Database's occurrence records and the mining sites, the Kibali mine hand-pinned because the database does not hold it. **The bat roosts and the Kibali mine** (the practitioner, 2026-11-23): a small table of species joined to the African
  Bat Database through Relate, inner join, to filter it. After the population rasters. The database is CC BY 4.0,
  18,409 records of 312 species; its `Roost` column is "Yes" on 90 records, so it says where bats were recorded, not
  where they roost.

### From: Urgent

**A WebKit service-worker error failed one gate, once.** `ruleset-example.browser.mjs` failed in
the 2026-10-24 gate on a page error reading `/127.0.0.1:4174/sw.js due to access control checks.`
-- not on its own assertions, which all passed -- and then passed 5 of 5 in isolation. The
signature matches the two messages already in `BROWSER_OWN`: suite pressure, not a defect.

**It is deliberately not filtered yet.** `tests/page-errors.mjs` filters by exact message and
documents the evidence for each, and one sighting is not evidence. Filtering this one is also
riskier than the other two: a service worker that fails to register means offline support is
silently gone, which is the application's central promise, and the string carries the test port so
an exact match would be brittle across `FIELDWORK_TEST_PORT`. Watch for a second sighting before
deciding; if it recurs, the question is whether registration is actually failing under load or
whether WebKit reports a cancelled fetch this way.

**~~And Phase 2's first task is not retiring anything.~~ DONE, and this line was still being
read as a reason not to start.** It said `implementationStatus: 'retired'` was a valid value no
release used and **no file in `src/` read**, so the state was declarable and inert and honouring
it came first. That was true when written. It is false now: `src/palette.ts` derives
`RETIRED_FROM_PALETTE` from the declared status, its own comment records that this is what makes
a retirement take effect *"everywhere at once — palette, node search, the catalogue and its
counts"*, and **eight widgets are retired through it today**.

So the prerequisite is met and the only thing between this plan and a smaller palette is the
decision to remove. Corrected 2026-10-25, on the practitioner's: *"we keep on relitigating what
we have solved already by putting up blockers for why we cannot remove them. I think it's about
time we remove with impunity."* This paragraph is the instance they are describing. The
remaining caution in this section was weighted for external owners that [64](experiments/64-widget-streamlining.md)
itself later found do not exist — *"there are no external owners, only the seven shipped examples
and the frozen fixtures this project owns"* — so the adapters protect work this project can fix
in the same commit.

What is retirable without contradicting D1:

| | |
| --- | --- |
| **Duplicates** | `nearest`, `access`, `slr_site_assignment` are three implementations of nearest-neighbour-with-distance. **2026-11-09: `slr_site_assignment` retired into Measure distance (`nearest`) and Relate, after a table port learned to read a distances result ([197](experiments/197-the-sea-level-widgets-retire.md)).** **`nearest` is the general one and the other two merge into it** ([103](experiments/103-duplicates-should-merge.md)), but it must be made general first — its ports are named `places` and `centers` after the heat demo, and the three emit three different port types, so this is port work ([66](experiments/66-ports-as-schema-binding.md)) and not a rename. `output` is a generic display against three typed ones. `summarize_points_to_polygon`, `aggregate_points_to_h3_cell`, `case_series` are one group-and-aggregate over three keys, but each is asked for by name, so that is code factoring and not a palette retirement |
| **Example-bound** | `places`, `centers`, `alert`, `facilities`, `samples`, `xpert`, `policy`, `access_policy`, `comparison_map`. `places` and `centers` already migrate into `observations`, so seven remain |

Roughly ten palette retirements, taking 51 to about 41, plus code-level factoring that changes
no palette entry.

**Utilisation is runs, not appearances. BUILT 2026-10-26; what remains is below.** The
practitioner, defining the term: *"use is defined as widget connected to another and run in a
workflow, that's a use instance, regardless of whether it's in a worked example, a user developed
one or an imported one."*

That is a different measure from the one this project has. `npm run usage:widgets` counts **node
types appearing in example templates** — an appearance in something shipped — and AGENTS.md names
it as the instrument for D10. Under the definition above it answers a narrower question, and the
two should not be confused: a widget can appear in five examples nobody runs, or be run daily in
workflows nobody shipped.

**The data already exists and is discarded.** `WorkflowRun.trace` is
`{nodeId, type, milliseconds}[]`, produced by every run, so each execution already records which
widget types ran, connected, in a real workflow. `src/app.ts` reads it for a one-line summary and
drops it. The smallest honest implementation is to accumulate it: a local tally of type → count
and last-run date, written where the app already writes, surfaced in the widget catalogue beside
each entry.

**What was built**, the same day: `src/widget-usage.ts` accumulates a tally from every run's
`trace`, `src/app.ts` records it when a run completes, and the widget catalogue carries a **Runs
here** column with the limit stated beside it. A run counts once per widget TYPE, not once per
node — a workflow with three map outputs is one use of `map_output`, because counting nodes would
make a habit of duplicating a step look like evidence of its worth. A node placed and abandoned
never counts: the tally is written from what executed.

**What remains:**

- **Nothing reads the tally but a human.** It informs no ratchet. The obvious use is the
  retirement argument — a widget at zero runs is a candidate — but a count from one browser is
  thin evidence for a decision affecting everyone, so what it may be used FOR needs deciding
  before it is wired to anything.
- **Two measures now have similar names.** `usage:widgets` counts appearances in shipped
  examples and AGENTS.md names it as the D10 instrument; this counts runs here. They should be
  named apart before somebody cites the wrong one.
- **No way to clear it on request.** `forgetRuns()` exists and nothing calls it, so a
  practitioner who wants the count gone must clear all site data and lose their workflows with it.
- **Untested in the browser.** No test asserts that running a workflow increments the column.

**The limit, in the practitioner's own words**, 2026-10-26: *"since the app is browser based and
does not include what other browsers do, the use stats is only good for that one specific browser
for that one specific user."* Not that person's use — a second browser keeps its own tally — and
certainly not the field's.

**Strictly local, and that is not a limitation to apologise for.** This application sends nothing
and can work offline once planned for; a utilisation count that phoned home would contradict the premise
([the directions register](directions.json)'s `fieldwork-bounds-what-it-controls`). What it buys
is still real: a practitioner can see which widgets they actually use, and this project can see
which of the 47 earn their place on the evidence of runs rather than on the evidence of being
mentioned in a template. That is the measure
`streamlining-measures-confusion-and-duplication` says does not exist, arriving from the one
direction that needs no new instrumentation at all.

**A third category, and the one that changes the count: a declaration wearing a node type.**
Added 2026-10-25, when the practitioner looked at the palette and asked *"why do we still have
the heat alert as a widget under inputs?"*, then *"that looks to me like a ruleset widget
function"*, then *"so that sea-level projection extract sounds about the same"*. All three are
the same observation, and the table above splits them across two rows that hide it.

A declaration is not an operation. `alert` declares `{active, date}`, takes no input, emits a
bespoke port type consumed by exactly one widget, and contributes two facts — `fw:alertKnown`
and `fw:heatAlert` — asserted inside the rule application's own fact generator. The *other*
declared value that same ruleset needs, the distance threshold, is already a parameter on
`policy` carried by `bindParameters`. So the mechanism exists and is in use, and `alert` is the
one declared value that was given a node type instead of a knob.

`slr_extract_import` is the same shape: it computes nothing, hands its input table back with a
provenance bag attached — `projectionTable` is `{...extract.table, projection:{…}}` — and every
knob is a declaration. It is the harder case, because its domain content is in TypeScript rather
than in data: `PROJECTION_KEYS`, `BASIS_KINDS` (`workflow` / `confidence-pbox`), `VALUE_UNITS`
(metre / millimetre) and the vertical-land-motion family pair. The generic operation underneath
is domain-agnostic and worth having — *declare an imported table as an extract of a published
dataset, with its citations, baseline, units and key columns, and refuse to proceed until that
is stated* — and it would serve WorldPop, a census or a ministry's facility register equally.
Those four constants are what make it sea-level-specific, and they are data. The precedent for
moving exactly this kind of thing out of code is `rulesets/outreach-criteria/1.0.0.json`, which
is what the `ruleset-as-declared-data` blocker was lifted for.

**4 · There is no user manual.**
[docs/usage.md](usage.md) is a reference for what the application does, written
when the practitioner detail moved out of the README. It is not a manual that
teaches a method, and two things have now been found to need one:

- **Composing micro-workflows as problem decomposition.** The skill is in
  building one, not reading one ([94](experiments/94-where-explanation-belongs.md)),
  so it needs instruction and an exercise rather than a feature description. The
  exercise should start away from the canvas: understanding the problem is where
  the time pays, and a manual that opens by placing nodes teaches the opposite
  ([93](experiments/93-gamification-spike.md)).
- **What a widget actually does**, at the level a practitioner needs before
  choosing it. The Dive Deeper notebooks carry the depth; a manual has to carry
  the route to them.

Not urgent against the items above, and recorded now because it has been
implied twice in two days and never written down.

**The input-stage palette looks like a palette that failed to load.** _Found 2026-10-26, by the
practitioner misreading it twice in ten minutes on the live build — first as missing widgets,
then as "the Pages palette is truncated to only around 6 widgets"._ An empty canvas offers four
widgets: `network_input`, `table_input`, `study_area`, `point_input`, plus any saved
micro-workflows. That is the input-stage gate and it is right — *"there is no sensible process
step before there is something to process"* — but **nothing on the screen says more will
appear**. The panel reads "Click to add. Connect matching ports." and then shows four things,
which is indistinguishable from a broken load, and worst on a fresh tab where a reader has no
prior to compare against.

The person who wrote the rule misread the screen twice, which is the strongest available
evidence that a practitioner will. The fix is a sentence, not a redesign: say that the rest of
the palette appears once something is on the canvas. Costs one line in `renderLibrary` and a
build; the demo on 2026-10-30 is the deadline that makes it worth doing before the larger items
above.

**A table figure cannot carry its own source, where a map can.** Recorded as a 0.12.0
validation limit and raised again 2026-10-26 by the margins review: a map output states a title,
a subtitle and a source note; `table_output` states a label and nothing else, so a table that
leaves the application carries no provenance at all. The three fields exist on `map_output`
already (`mapTitle`, `mapSubtitle`, `mapSourceNote`), so this is symmetry rather than design.

It is the nearer half of the notes problem above: the 1851-against-1854 vintage mismatch belongs
on the figure that shows it, where it travels with the figure, while the narrative around the
investigation waits for notes to be built. Small, and it would put a source line under the 2x2
before the demo.

### The manual is for using the interface (2026-12-05; in 0.217, the practitioner: *"Manual sweep can go in 0.217"*)

The practitioner, 2026-12-05: *"In general we should avoid commentaries that relate to our findings, those types of
content are best written in audit, research, experiment notes not a manual. A manual is user facing has to be concerned
only with enabling the user to use the interface effectively, not create cognitive overload from non-relevant
content."* Street network's page was cleared that day. The rest of `docs/widgets/` still carries measurements, timings
and accounts of defects found, Map's most of all (its timing table and the Pyeongtaek and Kibali accounts), Find health
facilities' request counts, and Study area's load times. Each moves to the audit, experiment or research note it came
from, or goes, and the page keeps what a control does and how to use it.
In the same sweep, the word offline (the practitioner, 2026-12-05: *"we have to be careful not to promise 'offline'
features as we now know fieldwork needs a certain flow for things to work in offline mode. Plan for and pre-cache,
download assets when connectivity is available, then go offline. Reserve collaborative activities or those that require
API services for when connectivity is available."*): where a page says something "works offline", it says instead what
to download or cache while connected. Seen: Map's PMTiles line and its basemap notes, Raster input's reader, Find
literature for terms. The README already states it as a flow.



The practitioner, 2026-12-05, recorded as said: *"I am usually conscientious about emptying storage of stale assets. For
browser based applications, we can remind users to think ahead instead and download and store assets in their local
computer filesystem so they would not need that heavy download for a project, if they have big files. This reminder
could be during startup or first load, and could be a bunch of reminders - regular saves, encrypt stored data if with
PII, etc."* Found that day: a 165.9 MB walking network over four border provinces could not be kept in a browser profile
with a small storage quota. Thoughts offered, none decided:
- At the moment it applies as well as at first load: on reading a large file, on a project not backed up for a while
  (the header already says "Not backed up"), on a layer whose columns are described as personal data. A reminder only
  at startup is dismissed by habit.
- Files kept on the computer can be remembered rather than stored again: `src/file-handles.ts` already keeps a handle to
  a chosen file in Chrome and Edge, and a large derived network could point back to its extract and recipe.
- A storage view: what is held, its size, which workflows use it, when it was last used, and a way to remove what is
  stale, for the habit the practitioner already has.
- The wording is the practitioner's to write (humans-write-the-notes); at 14 px or more, plain and short.

### From: 3. Sierra Leone

### 4. Table output on the standard

4. **Table output on the standard** (186).

### From: 17. Faster space-time scans

### 18. The history rewrite: what is left

18. **Done 2026-11-11: the Claude co-author line removed from the workspace's history, with the practitioner.** Every
   repository rewritten (messages only; files identical) and force-pushed at the practitioner's yes; Fieldwork re-pinned,
   old ids mapped in docs/history-rewrite-2026-11-11.tsv; verified with no line on any branch on GitHub or locally.
   **Left, the practitioner's call:** Fieldwork pull request #1's twelve commits stay under GitHub's read-only
   refs/pull/1/head, which only GitHub Support can remove (its description's line was removed). Originally:
   **Remove the Claude co-author line from the workspace's history, with the practitioner. NEXT, before anything else**
   (the practitioner, 2026-11-11: *"Let's move up 18 before anything else after this last task is done"*: after 0.94.0
   and 0.95.0 are published, ahead of the census comparison and MERS; it was set for the weekend of 2026-11-14/15)
   (2026-11-10: *"For repositories related to CDC work we cannot have agents as coauthors"*). Every repo
   in the digitaltwin-ph workspace: fieldwork, validation-lab, the ten example repos, widget-pack-sea-level-rise and
   fieldwork-ontology, about 1,190 commits. Mirror backups first; the lab and the siblings before Fieldwork, with a map
   of old to new commit ids applied to Fieldwork's pins and messages; every branch force-pushed. Nothing under
   digitaltwin-aas. New commits already carry no such line.

### From: 31. Syndromic surveillance: an aberration in a count over time

### The high-contrast theme in the order

The high-contrast theme comes after Sierra Leone, as set on 2026-11-07; where it falls among 4 to 6 is not set.

### From: DHIS2 as a table source, with a test server in Docker (asked 2026-11-19, widened 2026-11-20)

- **Whether a browser page on another origin can call its Web API at all.** DHIS2 answers another origin only where
  the server lists it (CORS); a demonstration server may not list Fieldwork's. If not, the question is a proxy, which
  this project avoids, or a file exported from DHIS2.

2. **A DHIS2 test server in Docker, on this Mac.** DHIS2's official image (`dhis2/core`) with PostgreSQL and PostGIS,
   loaded with DHIS2's Sierra Leone demonstration database. On `localhost` its CORS whitelist can list Fieldwork's
   local address, so the connection can be built and tried against a real DHIS2 that resets only when we reset it,
   without asking anyone. Docker 28.3.2 is installed. Before anything is pulled: the image tags, the database dump's
   source and size, and the memory DHIS2 asks for, each stated and asked, since the image and the dump are downloads.
   DHIS2 is not Fieldwork's own application, so setting its administrator password, adding the whitelist entry and
   making a personal access token are the practitioner's steps, written out for them; the assistant does not type
   that password. The gate never depends on Docker: it answers from recorded copies of the server's replies, as for
   geoBoundaries.

### From: From Nigeria, 2026-11-02 ([162](docs/experiments/162-polygons-are-records.md))

- **Declare `MAX_TABLE_ROWS` and `MAX_LAYER_VERTICES` in `widgets/caps.json`**, with measured evidence.

### From: Found building Oswego, 2026-11-02 ([160](docs/experiments/160-a-line-list-reaches-a-two-by-two.md))

- **Built 2026-11-03** as `example-2021-salmonella-germany`, three workflows. Relate as a merge (suffixes, indicator) is designed in experiment 166 and not built.

- **An open case-control line list: Luczynska et al., Germany 2021**, because attack rates cannot be
  read from a case-control study. Zenodo 10.5281/zenodo.7333295, CC-BY 4.0: 32 cases and two control
  groups, 298 rows and 82 columns, German variable names, codebook in xlsx. Codebook and paper not
  read yet. Three groups in one file is a test in itself.

### From: Comprehensibility: five known problems, actionable now (2026-11-07)

0. **Done in 0.45.0** (every word 14 px or more, AA contrast; figures in 0.20.1 of Chart and 0.27.2 of Map). **Text too small and too faint to read — first, because it is every word.** The practitioner: *"much of the text
   especially those that look like fine print I hardly read because I have poor eyesight … too verbose and unreadable,
   often in technical prose not plain language."* Then: *"no need to wait for evaluation for things that are staring at
   us in the face."* Measured 2026-11-07 with `tests/text-audit.browser.mjs` (`TEXT_AUDIT=1`, Chromium): words below
   14 px were 311 of 323 on the Workflow tab, 1,623 of 1,639 on the Notes tab, 1,132 of 1,148 with the note dialog
   open, down to 8 px; words under WCAG's 4.5:1 contrast were 215, 505 and 427. Floor 14 px, body 16 px, WCAG AA
   contrast, no meaning carried only in small grey text, sizes that follow the browser's zoom. Measure: the same audit,
   after.

0a. **Done in 0.202.0** (2026-11-26): High contrast in the theme menu, and Match device takes it on a light device
   asking for more contrast. Measured with the text audit: words under 7:1 on the Workflow tab, the Notes tab and the
   note dialog, 138, 412 and 342 in Light, none in High contrast; axe's 7:1 rule passes on every view, the main
   dialogs, and the Snow isochrone example's Inspectors and their dialogs. **A high-contrast theme.** The practitioner, 2026-11-07: *"We should also have a high contrast theme - add this
   to TODO. I actually switch themes depending on the job to be done."* A third choice beside Light and Dark in the
   theme menu, kept per device like the others: near-black on white (or the reverse), no tinted surfaces behind text,
   borders and focus rings strong enough to find every control, and colour never the only signal. Aim at WCAG AAA
   contrast (7:1) for text. Respect the operating system's increased-contrast setting (`prefers-contrast: more`) when
   the theme is Match device. Measure: the text audit in each theme, with AAA as the bar for this one.
   **Ordered after the Sierra Leone review**, 2026-11-07: *"High contrast after Sierra Leone"*.

2. **Controls without a pattern.** Inventory every button on each surface: label, style, position. One style per role
   (primary action, secondary, link-like, label), one place for a step's primary action. The note card's "open" chip is
   the first instance. Measure: buttons whose style does not match their role.
   **Done in 0.204.0** ([audit](audits/buttons-and-ports-audit.md)): four roles applied; `npm run measure:buttons`
   and a unit test hold labels in more than one role, and Primary buttons that do not commit, at zero.

4. **Input ports.** Four port models today (fixed list, inferred from the wiring, switched by a setting, counted); the
   Map's eight always-drawn ports are the clutter case. Choose one model, or two with a stated rule, and draw only the
   ports a step can use. Measure: ports drawn and ports connected, per widget, in the worked examples.
   **Settled 2026-10-15** (Map's one configurable port; [116](experiments/116-model-builder-sideways.md): bind
   when one port fits, ask when more than one does, extend to every widget), restated 2026-11-27; left to build is in
   the [audit](audits/buttons-and-ports-audit.md). **Built in 0.204.0:** one blank port on every
   widget, kinds as symbols, and the canvas asks when more than one input fits.

### From: From Claude Design, 2026-11-26: the palette, the Inspector, the canvas and the outputs

2. **Order within a group is the order the code was written in.** `renderLibrary` sorts by group only, so `TYPES`'
   order decides the rest. Study area is 9th of 10 in Sources and Point data last; Spatial operations opens with Mean
   center and Compare point sets; Epidemiology opens with Regression and ends with Cases by period. *Done 2026-12-07
   (0.220), the practitioner: "alphabetical". By group, then by title; the Widgets view in the same order.*

6. **Three words for one item.** "Node library" and "Find a node…" (`index.html`), "Selected primitive"
   (`study-area.css`), "Widget catalog". AGENTS.md: a widget is the contract, a node one instance of it; the palette
   lists widgets. A naming finding, so it waits on the naming review ([rule audit](audits/rule-audit.md): nine
   findings, no renames, on purpose). *"Node library" and "Find a node" were renamed in 0.204.1; "Selected primitive"
   is "Selected widget" since 2026-12-07 (0.220), the word AGENTS.md gives the palette's entries.*

1. **The subtitle shows an internal id.** `title()` prints the group and `n.id`, and a node added from the palette is
   given `` `${type}-${Date.now()}` ``, so the panel reads "Epidemiology / rate-1764150000000".

3. **Standard panels leave out the line saying what the step does.** `renderInspector`'s comment says every panel opens
   with the title, one line on what the step does, then the way in for a learner; for a standard step the description
   and learn block are skipped there, and the Manual link moves to Learn and record at the bottom. *Done 2026-12-07
   (0.220), the practitioner: "make sure the code meets required functionality, and that the comment agrees". 186 asks
   for six sections and nothing else, what the step does being the Settings sentence: the code met it, and the comment
   now says so.*
4. **Study design is not in `STANDARD_INSPECTOR`.** The Inspector move (under [Urgent](#urgent)) says it moved to the
   standard Inspector in 0.165.0. Read from the code, it therefore also gets the older description and learning links
   at the top and the older evidence and version blocks at the bottom. Not seen in the app; check there first.
   *Done 2026-12-07 (0.220): Study design and Polygon layer are both in it, each in a release (0.8.2, 0.8.4).*
5. **One field, three names.** Section "Name", field "Name", button "Apply label" (`labelForm`); on Chart, Map and Table
   the same field is "Results tab name". *Done 2026-12-07 (0.220), the practitioner: "use Apply label". Section
   **Label**, field **Label**, button **Apply label**, on every panel, Study area's "Study area label" too; 186's table
   says Label.*

### From: Next after Brazil: `example-2019-sierra-leone-measles` (asked 2026-11-06)

- **Can the facility names be geocoded?** The practitioner, the same day: *"It has an organizational unit column which
  are facility names and I am wondering if those could be geocoded."* Look first at matching the names against
  published facility lists rather than a geocoding service: Find health facilities already fetches named facility
  points (OpenStreetMap, healthsites), and Deduplicate records already matches names allowing for spelling. Questions
  for the review: what the names look like (a type prefix such as CHC or MCHP, a chiefdom or district beside them);
  whether an open, citable Sierra Leone facility list exists with coordinates; how many names match, how many are
  ambiguous, how many have none, each reported rather than guessed; and whether a facility point is even needed, or
  the analysis is by chiefdom or district.
- **The design to evaluate first: Find health facilities takes a list and geocodes it.** The practitioner, the same
  day: *"What if Find health facilities is a list and the widget can geocode?"* A table input with the facility name
  column (and a district or chiefdom column where there is one); the widget fetches the country's facilities as it
  does now and matches each row's name to one, handing on one point per row. To settle in the admission review:
  reuse Deduplicate records' name matching (Jaro-Winkler with a review band, lab check 26) rather than a second
  matcher; every row marked matched exactly, matched allowing for spelling, ambiguous (candidates listed for the
  practitioner to choose) or not found, with the counts on the result, and no row dropped or silently guessed; and
  each point carrying its source and how it was matched, since OpenStreetMap and healthsites positions are
  volunteered.
- **Measured 2026-11-08** ([190](experiments/190-find-health-facilities-from-a-list.md)): GRID3 places 247 of
  333 names exactly; OpenStreetMap after it adds one. healthsites not measured.

### From: Deferred — decided to do later, which is not a decision to do it

### Widget, node and step: one meaning each in the interface and the manual (raised 2026-12-11, after 0.225)

**Done 2026-12-11, for 0.226.** The practitioner agreed the rows that day: widget (the palette), step (a widget placed
in a workflow), node (the same, where the graph is the subject), run of a step (one execution); "the withdrawn term"
withdrawn, held at a ceiling of 9 dated uses in docs/withdrawn-vocabulary.json, and `fw:WorkflowStep` relabelled "Run
of a step" with its identifier kept. 23 interface strings and 9 manual lines reworded; `validate:step-word` fails on a
new one, seen finding 32 places on the tree before the sweep. Not swept: comments and code, which may say node, and
History sections, which are dated records.

The practitioner, 2026-12-11: *"I think we are introducing a potential drift in our fieldwork language, step, vs widget
vs node. We have to disambiguate."* Then, on where the words come from: *"Widgets are the artifacts we see on the
palette. Node comes from nodes and edges, which a workflow is. And steps because nodes in a workflow constitute
steps."* And: *"I think we can stop at this stage and release after the conformance audit and Pause."*

Found that day: the glossary's counting section defines a **the withdrawn term** as one *execution* of a node, "not
interchangeable with a node"; the manual pages say "step" about 390 times for the placed node, as the practitioner
does, and "node" 61 times; experiment 253 and its glossary row for **Chapter** say "step" for the placed node. To
settle after the release: the glossary's three rows (perhaps "a run of a step" for an execution), the withdrawn
vocabulary, a sweep of the interface and manual, and a check that keeps the outcome. Nothing is renamed before then.

### A street network's largest part is the one with the most junctions (decided 2026-12-11, for the batch after 0.225)

PR #42's review found the kernel's largest part (`kernel/src/street_parts.rs`, `m[5]`, its street length) taken as the
part with the longest streets, as the earlier TypeScript did, while `largestPart` takes the part with the most
junctions, as OSMnx does. The practitioner, 2026-12-11: *"For streets I think it's number of junctions."* To do: the
kernel's largest part chosen by junctions, so its street length and share follow it; a test with two parts where the
one with more junctions has the shorter streets, seen failing first; the lab's OSMnx check re-run; Street network's
release, manual History and CHANGELOG. **Built 2026-12-11** in 0.226 (Street network 0.18.1; the kernel's test failed
first). No lab check covers a street network's measures, so there was no OSMnx check to re-run: one is open work.

### From: 1. Wire up the data already in the repository

### 2. South London, as its own repository, imported as a bundle

Snow's other 1854 investigation — Southwark & Vauxhall against Lambeth, two companies whose mains
ran down the same streets, one drawing from the sewage-laden tidal Thames and one from Thames
Ditton after the Metropolis Water Act of 1852. Roughly 315 deaths per 10,000 houses against 37, a
risk ratio near 8.5, with exposure assigned by a chloride test because residents often did not know
their supplier. It is the study with the denominator, and the ancestor of the cohort design.

It is **not** in this repository, and adding it as a worked example is the expensive route: example
data is imported at build time, and a new `exampleId` touches the closed union in `types.ts`, the
`template()` dispatch, `NAMED_WORKSPACES` twice, the static picker options in `index.html`, the
deep-link allowlist and `loadExample`'s per-example selection — the *"examples are the default
world"* problem in the one place it is least visible.

So: a separate repository, imported as a `fieldwork/bundle/1` workflow into the **1854 Cholera
Outbreak in London** project ([122](experiments/122-a-project-holds-many-workflows.md)). A
project holding imported workflows is the practitioner's own request from the same day — *"create
project, import workflows into project"* — and a South London table is kilobytes against a 500 MB
bundle ceiling (20 MB when this was written; raised 2026-10-22 and again 2026-10-23). The separate repository earns its keep on licensing rather than architecture: it
isolates third-party data and lets a derived copy carry the source's own licence without touching
Fieldwork's.

**Settled 2026-10-23: it does.** `geodacenter.github.io` answers `access-control-allow-origin: *`
for HTML and for a `.zip` asset, `pages.github.com` the same, and `raw.githubusercontent.com` the
same on GET. So runtime loading from another repository does not hit the DHIS2 and geoBoundaries
wall and vendoring is not forced. One trap recorded with it: **HEAD on `raw.githubusercontent.com`
returns no such header and GET does**, so a HEAD-only probe would have sent this the other way.

**A caution worth keeping in view.** The South London study's power is not spatial — it is a 2x2
contrast of two intermingled populations. A worked example in a semantic GIS studio whose central
computation is a table with no map is defensible, and it is a departure. Mapping it needs 1850s
sub-district boundaries, which is the hard acquisition; the table is the easy part.

**Neither started.** Step 1 needs no acquisition, no new repository and no licence manoeuvre — only
a workflow — which is why it comes first.

### A workflow keeps being called the example it started as

The practitioner, 2026-10-23, looking at a canvas holding a study area, a WorldPop raster, a
clipped raster, a street network, health facilities and a map, under a caption instructing them to
draw and run a rule:

> *"The text 'Experiment 01 · draw → inspect facts → run the rule' before the Reset Layout button
> seems to be stale content."*

It is, and not in one place. `exampleKey` resolves to `blank` and the `blank` branch of `render`
sets **four** captions unconditionally: `#example-note` ("Experiment 01 · draw → inspect facts →
run the rule"), `#canvas-example` ("STUDY AREA · EXPERIMENT 01"), `#project-description` and
`#footer-context`. All four are pinned to the example IDENTITY and none to the content.

**There is no divergence check anywhere.** The application knows a worked example ships and stays,
and offers Reset example to discard edits to it, and nothing compares a canvas to the template it
came from. So the one workspace designed to be built in is the one that goes on describing itself
as a scripted exercise.

It compounds through the project level: `exampleKey` returns `blank` for ANY workflow carrying a
`projectId`, so a workflow inherits Experiment 01's captions the moment it joins a project --
which is the thing [131](experiments/131-project-and-workflow-lifecycles.md) is encouraging.

**What it would take.** `template(key)` already exists and is what Reset example restores, so
divergence is computable by comparing the canvas against it. When they differ the note stops
asserting a recipe and the eyebrow stops claiming EXPERIMENT 01. The test is a canvas built on the
blank workspace that is no longer called Experiment 01.

**Where it belongs.** With 131 rather than beside it. "No longer the example it started as" is a
lifecycle fact about a workflow, and Draft, Run, Stale and Refused have no word for it. Whether it
needs one, or whether the captions should simply fall silent, is the design question -- and by the
rule this project already has, the word goes in the glossary before it goes in a panel.

### From: The shape notes should take, specified by the practitioner 2026-10-26

- **A note widget is not an operation.** Every other palette entry takes ports and computes
  something; this one would take nothing and compute nothing. It costs a palette entry and takes
  the budget from 49 to 50, against a target of 41 — which is the cost this project keeps
  paying and has twice refused to pay for lesser reasons. Whether context belongs on the canvas
  or in the Workflow tab beside the name is the first question, not a detail.

- **Markdown needs a runtime renderer, and there is none.** `scripts/widget-manual.mjs` converts
  markdown at BUILD time with a hand-rolled escape-then-regex pass and no dependency. A note is
  typed by a person, saved in a workflow, and **shared** — so it renders in someone else's
  browser from text this project did not write. Escape-first is the right order and already the
  precedent; one converter with two callers beats a second implementation.

### From: What is actually blocked

1. ~~**No widget can put a raster value onto a point.**~~ **Lifted.** `sample_raster` 0.1.0 is
   registered, implemented and executable — points + raster → points — and has been since
   2026-10-12. This entry still read "Designed in
   [67](experiments/67-sample-raster-at-points.md); not built" while `docs/todo.md` had
   already noted "now done" in the middle of a paragraph about something else, so the project
   held the stale claim and its refutation at the same time.

### From: Discussions as the governance surface, and two chart items the demo needs

- **A bar chart should be able to order its bars.** Largest to smallest, smallest to largest, or
  by category name, which is what it does today. **The node in South London is labelled "Deaths
  per 1,000 people, ranked" and the bars are alphabetical** — Battersea, Borough Road, Brixton,
  Camberwell — so the label already claims the capability that does not exist, which is the
  sharpest argument for adding it.

  ~~Noticed in the same figure: the printed values do not look proportional to the bars.~~
  **CHECKED 2026-10-31 AND THERE IS NO DEFECT.** Measured in the running application over all 32
  rows: Battersea prints 5.114 at 77.33% of the track, Brixton 0.616 at 9.32%, and every row
  agrees with its bar to the precision the number is printed at. Dulwich prints 0 at width 0%
  because Dulwich recorded no deaths, which is the documented behaviour — a row with no value is
  kept and drawn zero-length rather than dropped.
  **The screenshot was cropped mid-number**: "5.114" lost its decimals at the right edge and read
  as "5". Recorded rather than deleted, because a suspicion raised off a screenshot and then
  measured is worth more than one quietly withdrawn — and because the measuring took ten minutes
  against the hours a redesign of `barNumber` would have cost.

- **Snow's natural experiment is loaded and not shown.** The practitioner: *"how did John Snow
  demonstrate change in mortality from the Lambeth Company moving their water intake beyond the
  tidal limit. How are we visually demonstrating the difference?"* **We are not.** The workflow
  `Cholera in 1849 compared with 1854` is two nodes — a `table_input` of Table XII and a
  `table_output` — so the data carrying his strongest argument is loaded and printed as a grid.

  Lambeth moved its intake to Thames Ditton, above the tidal limit, in **1852**, between the two
  epidemics. So 1849 is before and 1854 is after, the sub-districts Lambeth supplied should fall
  while Southwark and Vauxhall's should not, and the company that did not move is the control. A
  before-and-after with a comparison group, in data this repository already holds.

  **The two chart items are one piece of work.** The figure that demonstrates it is a paired
  comparison per sub-district — two bars or a slope — coloured by supplying company and **ordered
  by the change, largest fall first**. The chart widget today draws one value per category in the
  order the keys arrive, so it can express neither half.

- **MERGE: two tables that share a key cannot be brought into one.** Found 2026-10-31 by re-running
  the by-hand test that [157](experiments/157-summarize-is-the-command-group-table-is-part-of.md)
  was opened for. SUMMARIZE closed the gap it was built for and the chain now breaks one step
  earlier.

  `relate_table` brings a column of the right table's KEYS across — a category — and Table VIII's
  population is a VALUE. Checked in the running application: with Table VIII as the related table
  the Inspector's "bring" list is **empty**, because `sub_district` is the join key and `measure`
  already exists on the left. So Snow's deaths and his populations cannot meet in one table, and
  the rate a sensitivity bound is read from cannot be computed on the canvas at all.

  The obvious substitute is wrong and the reason is recorded in 157: Table VIII can produce a rate
  from its own deaths, but those cover seven weeks to 26 August against Table XII's 21 October,
  and using them understates the worst case threefold. **A rate must come from the same table as
  the count it is applied to.**

  an earlier engine of the practitioner's own has the operation: `COMMAND_SET.md` lists `RELATE` and `MERGE` as separate Data
  commands, MERGE as a "reviewed current-project upsert". What Fieldwork needs is narrower than a
  general upsert — two long tables with the same key columns, appended, so their measures sit in
  one `measure` column — and that narrowness should be designed deliberately rather than inherited.

### From: Known defects, not blocking

~~**Rate ratio belongs in the Two-by-two widget, not a widget of its own.**~~ **DONE 2026-11-05, in 0.25.0.** The
practitioner: *"It should be in the Epi kernel 2x2 widget I think that's what we decided"*. Two-by-two 0.7.0 reads
events and units at risk; `rate_ratio` is retired; South London's 8.40 is unchanged to the bit and lab check 27 agrees
from the new path. Left open: no rate difference, and the study design dialog's tick list does not offer the rate
ratio ([161](experiments/161-the-epi-kernel-one-table-many-exposures.md), step 6).

- ~~**A caught fetch still raises a page error offline, and nothing explains how.**~~ **FIXED
  2026-10-31, and the explanation was in the service worker rather than the page.** A rejected
  promise handed to `FetchEvent.respondWith` is an error the WORKER raises, and WebKit surfaces it
  on the controlled page -- so the page's own `.catch()` was never going to help, because the page
  was not the thing erroring. Offline, anything not precached missed the cache and `sw.ts:41`
  passed `fetch`'s rejection straight to `respondWith`.

  `build/asset-manifest.json` found it only because it is deliberately NOT precached -- it reports
  the build on disk rather than the one the worker serves -- so it was the request guaranteed to
  miss. The defect was never about that file: **every uncached request offline raised this**, and
  the twelve failing tests were simply the twelve that go offline.

  Two wrong fixes on the way, both recorded in `src/sw.ts`: making the page's fetch lazy would have
  hidden it without explaining it, and `Response.error()` traded two page errors for one, because
  WebKit raises on a network-error response from a worker just as it does on a rejection. The
  answer is a 504 -- offline with nothing cached IS a gateway failure, and it says so in the one
  vocabulary every caller already branches on.

  **The sibling branch of the same handler already knew.** Its comment records the same symptom,
  "three 'Load failed' page errors in CI WebKit", and the repair went to one of the two branches
  that needed it.

- **`slr_threshold_comparison` compares a projected change to an elevation on an unchecked
  datum.** Valid only when the elevation is referenced to the projection's baseline sea
  surface; the field is free text checked for non-emptiness, and the unit fixtures satisfy
  the condition implicitly so the suite cannot see a mismatch.
  [62](experiments/62-workflow-traversal.md) ·
  [58](experiments/58-sea-level-widgets.md)

- **Postponed, deliberately: all sea-level pack work.** The exercise's major gap is that no
  widget can put a raster value onto a point, so the worked example cannot be completed with
  real facility elevations however good the extraction script is. The script's *interface* is
  also wrong, not only its internals — it is shaped around the 38 GB sample store rather than
  the summary files, and takes one `--site` where it should resolve a site set from a study area
  against the Philippine index the pack already ships
  ([62](experiments/62-workflow-traversal.md)). Patching it in place would cost a pack
  version bump and a catalog re-pin to ship a patched version of something due for rebuild, which
  is lesson 13. **Build the sampling primitive first** — now done.

  **Measured from the real data, 2026-10-09.** The first AR6 file this project has ever read:
  `total_ssp245_medium_confidence_values.nc`, pulled from the Zenodo archive by range request
  without downloading the 9.24 GB zip.

  | Fact | Value |
  | --- | --- |
  | `sea_level_change` units | **`mm`** — so `value_m`, the provenance's `unit: metre` and the host's throw-unless-metre are wrong by 1000× |
  | Dimensions | `(quantiles: 107, years: 14, locations: 66190)`; years 2020–2150 by decade; the 66,190 locations match what 47 records |
  | Quantiles 0.17 / 0.5 / 0.83 | Present as **exact** float64 matches, so selecting on them directly is sound |
  | Manila, location 145 | Present at 14.58 N, 120.97 E, matching the bundled site index |
  | Manila ssp245 2100 | 963 / **1124** / 1366 mm at q0.17 / q0.5 / q0.83 — a median change of 1.124 m |
  | Baseline period | **No global attribute carries it.** The script's warn-and-refuse-to-assume fallback is correct and is vindicated |
  | `source` attribute | `pboxes/pb_1f/ssp245/total-workflow.nc` and `pb_1e` — the medium-confidence file is a **p-box across workflows 1e and 1f**, not a single-workflow output |

  **A real extract now exists.** `validation-lab/content/results/ar6-philippines-gauges-extract.csv`
  — 288 rows, 0 missing, keyed `site_id, scenario, confidence, family, year, quantile, value_mm`
  over the 8 published Philippine tide gauges, three scenarios, 2050 and 2100, the median and the
  likely range, both dataset families. Produced by `validation-lab/scripts/extract_ar6_philippines.py`
  from 447 MB of archive members fetched by HTTP range rather than 18 GB of zips.

  **The two dataset families differ by up to 87%, and in both directions.** ssp245, 2100, median,
  in millimetres:

  | Gauge | with VLM | without | difference | ratio |
  | --- | --- | --- | --- | --- |
  | **MANILA** | **1124** | **602** | **+522** | **1.87** |
  | SAN_JOSE | 857 | 604 | +253 | 1.42 |
  | LEGASPI | 778 | 612 | +166 | 1.27 |
  | DAVAO | 605 | 598 | +7 | 1.01 |
  | TACLOBAN | 603 | 614 | −11 | 0.98 |
  | CEBU | 578 | 608 | −30 | 0.95 |
  | SURIGAO | 586 | 614 | −28 | 0.95 |
  | JOLO | 542 | 600 | −58 | 0.90 |

  Without vertical land motion every gauge clusters at 598–614 mm, because the ocean and ice
  contribution is near-uniform across the archipelago: **all of the spatial variation is land
  motion.** Manila is subsiding hard enough to double its projection, while Jolo's land is rising
  enough to reduce it. A practitioner who did not know which family they held would be wrong by
  half a metre in Manila and wrong in the *opposite direction* in Jolo.

  **The land-motion term is linear in time, measured from the data.** The ratio of the
  with-minus-without difference at 2100 to the same at 2050 is 2.10–2.11 at every gauge carrying
  a meaningful signal, against 2.11 for a term strictly linear from the baseline midpoint of
  2005; the implied rate is constant to two decimals (Manila 5.51 mm/yr at 2050, 5.49 at 2100).
  Gauges whose difference is only 4–11 mm scatter, which is integer-millimetre rounding at that
  magnitude.

  That matters for how the example must describe the number. A linear term **extrapolates an
  observed trend** and represents no future change in groundwater policy, so it can show neither
  a crackdown on extraction nor an acceleration. And Manila's implied 5.5 mm/yr is roughly
  **half** the ≈10.1 mm/yr subsidence measured at the Port of Manila from tide-gauge and
  satellite records, with Bulacan extraction hotspots reaching 109–124 mm/yr. The with-VLM
  figure is therefore likely to **understate** Manila's subsidence rather than overstate it —
  the opposite of what a reader might assume about the "higher" family.

  [Experiment 47](experiments/47-sea-level-pack.md) predicted exactly this — "where land is
  subsiding appreciably, the two answers can differ enough that a reader who did not know which
  they were looking at would reach a different conclusion" — before anyone had opened a file. It
  is now measured.

  The known defects, now including one only the real data could reveal:

  - **The `workflow` label is wrong for these files.** The script defaults `--workflow wf_1e`
    and records it as the workflow. The medium-confidence file is a p-box combining `pb_1e` and
    `pb_1f`, so labelling it `wf_1e` asserts a single workflow the data is not — and the pack's
    own vocabulary says *a quantile is not a p-box bound*. The extract must carry the p-box
    identity, not a workflow id, or carry a workflow id only for files that have one.
  - **The unit must be read, not assumed.** `units: 'mm'` is in the file. Read it, and either
    convert explicitly with the conversion recorded in provenance, or refuse when it is not the
    expected unit. Do not keep a column named `value_m` fed by millimetres. `scripts/extract-projection.py` in the
  pack repository loops over scenarios but never selects on scenario, so one file yields
  identical values under three scenario labels; `workflow` and `family` are likewise
  unverified CLI labels; the output column is `value_m` and the provenance asserts
  `unit: metre` while AR6 publishes millimetres and nothing reads the file's `units`
  attribute; and the input is hashed with a whole-file read despite the stated 38 GB
  source sizes.

- **`check-pack.py` fails before any check runs.** Retiring `contents.widgets` to
  `retiredWidgets` left the validator reading a key that no longer exists, so pack CI is
  red. The validator is part of the contract.

- The three sea-level widget release files still say `implementationStatus: blocked` /
  `proposed`, `definition: "not implemented"` and "No implementation exists", with no
  retirement marker pointing at the host widgets that now implement them.

### From: Primitives and ports

- **A primitive that samples a raster at a point.** Nothing in the application can put a
  raster value onto a point, so the elevation attribute `slr_threshold_comparison` requires
  cannot be produced here at all. Generic: serves population density, rainfall, temperature
  at a location. [62](experiments/62-workflow-traversal.md)

- **Move the vertical reference from the comparison node to the input.** The enforcement is
  done — `slr_threshold_comparison` now refuses an undeclared or non-baseline reference instead
  of silently comparing incommensurable numbers, with three tests — but the declaration sits on
  the comparison node as a parameter, and this item and
  [62](experiments/62-workflow-traversal.md) both say it belongs **on the input**, so the
  elevation-bearing layer declares its reference once and every consumer reads it. The
  behaviour is durable; the location is interim and moves with the typed field schema.

- **A vertical reference as an enumerated declaration on the input**, following
  [61](experiments/61-input-dimensions.md)'s pattern, with the comparison refusing when
  the elevation's reference and the projection's baseline cannot be related.

- **Narrow the port types for the four wrong-producer run-time checks** — `assignments`,
  `series`, `projection-extract` — so a plain table cannot be connected where a specific
  producer is required. Makes those checks unreachable. The other eight `Connect …` checks
  are presence, arity or graph-shape conditions and belong in `validateWorkflow`, not in
  port types. [62](experiments/62-workflow-traversal.md)

- Move the example-specific nodes off the palette into templates. Reduces what a
  practitioner must scan and stops `xpert`, `facilities` and `alert` reading as general
  tools.

### From: The study area is Botswana-shaped

- **Fixed.** Every Study area node described itself as "Old Naledi · Gaborone" regardless of its
  parameters, because `describe()` hardcoded that string for the type. A newly added node is
  `source:'drawn'` with no geometry, so the label was simply untrue. It now reports what the node
  holds: a drawn box or polygon, the dataset name, or "No boundary selected yet".

- **No point-and-radius option.** `AreaParams` admits a drawn bbox or polygon, or a named dataset
  — nothing else. `buffer_point` exists but takes a `points` input, so on a blank canvas a scope
  around a place needs a point layer imported first, which is a lot of work for "five kilometres
  around here". Either the Study area node gains a point-and-radius mode, or `buffer_point` gains
  a way to name a coordinate without a layer. The second keeps one scope-making operation; the
  first puts it where a practitioner looks.

### From: Three widgets built 2026-10-09, none in a worked example

- **`sample_raster`** has no consumer anywhere. It was called "real blocker #1"
  for reading elevation at facilities, and elevation is increment 2 of the
  sea-level example, which is not built. It should be demonstrated there or not
  kept.

- **`find_health_facilities`** was listed here too, with the claim that a
  retrieval widget *cannot* be demonstrated by a bundled example because such an
  example must run offline. **That was wrong and is fixed.** A bundled example can
  hold a network-dependent widget carrying what it retrieved, which is exactly the
  state a workflow is in after one online retrieval. What it cannot do is reach
  the network when it runs. The Manila example now holds the widget with 194
  facilities and its own retrieval record, fetched through the widget's retrieval
  path so the provenance is real, and `npm run usage:widgets` no longer lists it.

  The mistake was reaching for an absolute instead of looking at the online-to-
  offline model already implemented and already covered by a passing test named
  "a stored retrieval replays with the network off, and asks no source for
  anything".

### From: "Junction" counts every point in the graph, not every intersection

### Demonstrate Fieldwork importing from DHIS2

Requested by the practitioner, 2026-10-19: *"Spin up a DHIS2 instance with data and demonstrate
FW connecting to DHIS2 and importing data into a workflow."*

Three pieces, and the order matters because the second is the one that can fail on grounds nothing
in this repository controls:

1. **An instance with data.** DHIS2 publishes a demo database and a containerised stack, so this is
   a setup task rather than a research one. It has to hold organisation units with coordinates and
   at least one aggregate or event dataset, or there is nothing a spatial workflow can do with it.
2. **Reaching it from a browser.** Fieldwork runs entirely in the page and acquires over `fetch`,
   so a DHIS2 import depends on that instance sending CORS headers and on an authentication method
   a browser can use without storing a password in a workflow — the Web API supports personal
   access tokens, which is the shape that fits how credentials are already handled here. This is
   the same wall the geoBoundaries acquisition hit, and the resolution there was to rewrite the URL
   rather than proxy, **because a proxy would put this project between a practitioner and their
   source.** A DHIS2 server holding real programme data makes that principle sharper, not softer.
3. **An import that records where it came from.** `## Input — getting the data` in the glossary is
   explicit that **an import is not an acquisition**: an acquisition replays from its request, an
   import can only be trusted if it records where it came from. So a DHIS2 import needs the server,
   the API version, the org-unit level, the dataset and period, and the time of retrieval — not
   just the rows.

**What it would establish, and what it would not.** It would establish that Fieldwork can take
data from the system most national health programmes actually keep theirs in, which is a claim
about reach that no worked example currently supports: every example ships its data in the repository.
It would not establish anything about *analysis* — the widgets downstream are unchanged — and a demo
instance is not evidence that a ministry's production instance will permit a browser to read it,
which is the question that decides whether this is useful or a demonstration. Worth recording as a
separate field question when it gets that far.

**Not started.** No experiment record yet; this is the note that precedes one.

**Asked again 2026-11-15** (*"Since we have Docker on this machine can we demonstrate FW connecting to DHIS2 and
retrieving surveillance data from it?"*); the downloads were offered and the practitioner chose *"Not now"*. What was
found, by metadata only: Docker 28.3.2 runs here; `dhis2/core:2.43.2` is about 468 MB compressed (Docker Hub, updated
2026-10-28), `postgis/postgis:16-3.4-alpine` about 162 MB, and DHIS2's Sierra Leone demo database for 2.43,
`databases.dhis2.org/sierra-leone/2.43/dhis2-db-sierra-leone.sql.gz`, 90,059,621 bytes. The demo database is Sierra
Leone's, fictional, the same country as the measles example, so its organisation units could sit beside GRID3's. DHIS2
needs 2 to 4 GB of memory while running: stop it during gates. Still to establish first: CORS and a personal access
token from a browser.

### From: GIS workflows 101: is there a teaching tier in the palette?

### Three primitives the cholera notebooks ask for

Derived 2026-10-10 by reading eleven notebooks across the Basic, Advanced-1 and
Advanced-2 case studies and mapping each operation to the palette. Full table in
[cholera-notebooks-to-primitives.md](research/cholera-notebooks-to-primitives.md),
method in [74](experiments/74-notebook-first-worked-examples.md).

These are wanted because an analysis performs them, not because they seemed like
good ideas.

- **Weighted mean centre.** **Built:** `mean_center` takes a weight field (audit, 2026-12-01). It recorded its method as "Unweighted
  arithmetic". Snow's data is 250 locations carrying 489 deaths; the centre of
  the locations is not the centre of the deaths, and one of this project's own
  practitioner questions is whether a reader can tell those apart. `case_series`
  already takes a weight field, so the concept exists and this widget lacks it.
  Smallest of the three, and it sharpens a distinction already being taught.
- **Convex hull.** Both Advanced studies derive a boundary from the data rather
  than drawing one. Already recorded in `docs/research/john-snow-voronoi.md` —
  hull and buffer "should not be hidden inside Voronoi" — and still hidden.
- **Routing between two points.** Advanced-1 NB02 computes a shortest path.
  `isochrone` answers what is reachable within a time, which is a different
  question from how to get from here to there and how far it is.

Before building any of them, write the notebook in the lab. That is the point of
the method: the notebook is the evidence the primitive is needed, and three
widgets were built this week without one.

### From: A mark's size should be able to carry a count, and a map should be able to carry time

#### 1. The number of marks is never the number of cases

It misses in a different direction in every dataset here. Measured 2026-10-31:

| dataset | rows | a row is | marks drawn | cases |
|---|---|---|---|---|
| South London | 32 | a sub-district | 32 polygons | aggregate only |
| `examples/john-snow/cholera_deaths.csv` | 250 | an address, with a count | 250 | **489** deaths |
| `examples/snow-gboh/deaths_nd_by_house.csv` | 1,852 | a house, 1,483 with no deaths | 1,852 | **706** deaths |
| `examples/hagelloch-1861/cases.json` | 188 | **a person** | **56** | 188 cases |

250 marks understate 489 deaths by half. 1,852 marks overstate 706 deaths by 2.6×, because four
houses in five had none. And Hagelloch is the case that matters most, because it is the line list:
188 person records collapse onto **56 household locations**, 3.4 cases per mark. Person-level
records, household-level places. **Having person records does not get a map out of this** — the
map is only ever as fine as the place column, and a line list's place is usually a dwelling, a
village or a ward rather than a person.

So: **mark radius from a nominated count field, as a declared per-layer choice**, beside colour,
shape and size in `resolveLayerSymbol`. Nominated and never inferred, the rule `labelField` and
`pinClassField` already keep. Three things make it cheap rather than new:

- **It has been built once already.** [33](experiments/33-isochrone-plot-and-interactive-map.md)
  scales a death marker by DEATHS with a 2–20 pixel cap. It was never made a setting, so no
  practitioner can reach it.
- **The place to put it exists.** `MARK_RADIUS_DEFAULT/MIN/MAX` is a per-layer setting from the
  practitioner's 2026-10-25 observation that 250 addresses *"merge like a blob"*. A count field
  is the same control taking its value from the data instead of a slider.
- **`case_series` already takes a `weightField`** — so a weighted count exists in the time
  dimension and not in the spatial one. The same asymmetry the *weighted mean centre* item above
  records for `mean_center`. Three widgets now want the same missing idea.

### From: Gap: spatial statistics

### Closed: health facilities come from sources a browser can read

**Resolved 2026-10-09.** This section previously argued about whether to split healthsites
discovery from acquisition, then recorded the decision to combine them. Both arguments are moot:
`healthsites_discovery` is gone. Kept as a short note because the sequence is instructive.

The widget was built against healthsites.io, which needs an API key and — measured in
[69](experiments/69-healthsites-acquisition.md) — sends no cross-origin header, so the
application could not read its response at all. Acquisition therefore required the practitioner to
download a file themselves and hand it back. Two alternatives were then measured and both answer
with `access-control-allow-origin: *`, with no account: Overpass, and the Humanitarian
OpenStreetMap Team country export on HDX. Both are OpenStreetMap-derived, as healthsites.io itself
is, and both are ODbL. `find_health_facilities` 0.1.0 uses them, always requires a study area, and
is recorded in [71](experiments/71-health-facility-sources.md).

The uncomfortable part is worth keeping: **the project had been downloading from Overpass since
the street-network widget**, with pacing, provenance and a licence record already in place. A
credentialed source was reached for before the open one already wired into the application was
checked. The general lesson is to measure what the application can actually reach before designing
around a source, not after.

What survived: the licence treatment, which was the good part. ODbL is share-alike, so the licence
travels in the ontology as a resolvable IRI attached to the data rather than only to the request,
the attribution travels with it, and the links are shown before anything is downloaded.

Done 2026-10-10: **Overture Maps Places** is the third source, at `find_health_facilities` 0.2.0.
Independent of OpenStreetMap, CDLA Permissive 2.0 rather than share-alike, and it states a
confidence per place. A Manila study area reads 55,649 of 81,455,423 rows — 3 row groups of 1 of 16
parts — in about 1.5 s. The important finding is that it **counts differently**: 1,120 health
places unfiltered against 47 from OpenStreetMap, because it catalogues commercial places including
individual practitioners and wellness businesses. Hence a 0.70 confidence default and a
deliberately conservative category mapping that leaves the generic buckets unmapped. Numbers in
[71](experiments/71-health-facility-sources.md).

Still open and unblocked: a **general licence gate**, since those terms, links and the acceptance
step are not source-specific and any licensed source needs the same. It is a refactor of one
dialog, not a port change.

### A licence declaration on imported data

Prompted by the proposal for a healthsites.io input widget. Three measurements shape it.

**A person can download it in a browser; the application cannot fetch it.** Two different
things, measured 2026-10-09 and worth keeping apart.

- `/api/v3/shapefile/Philippines` with a key returns **200, `application/zip`, 52.5 MB,
  `content-disposition: attachment`** — so pasting that URL into a browser downloads the file.
  Without a key it is 403. CORS does not apply to a user-initiated download, because no script
  reads the response.
- The same API returns **no `access-control-allow-origin` header**, so the Fieldwork page cannot
  `fetch()` it and read the result. That is the WorldPop finding of
  [39](experiments/39-stac-discovery-and-remote-acquisition.md) again, and a proxy is out by
  precedent: [32](experiments/32-john-snow-primitives.md) records that "no proxy or browser
  security bypass was introduced".

So the practitioner path is the one the project already uses everywhere: **download outside,
import bounded, record provenance.** What is built is an import of a prepared extract, not an
acquisition, and must not be named as one ([47](experiments/47-sea-level-pack.md)'s naming
rule). The API key is a credential and belongs to
[experiment 30](experiments/30-local-credential-files.md)'s subject, not inside a widget.

**The licence obligation is general, not healthsites-specific.** An imported layer needs to carry
its source, licence, attribution and share-alike status whatever the source is: ODbL for
healthsites, CC BY 4.0 for geoBoundaries and the AR6 extract, open for OCHA COD-AB, and
redistribution-prohibited for GADM, which is why the pack excludes it. So the capability belongs
on `observations` as a **declaration from an enumerated set of licences**, each carrying its
obligations — not as free text, which would let someone type "open" and lose a share-alike
requirement, and not as a source-specific widget, which would need rebuilding per source.

**The filters are a missing general primitive.** Selecting records by an attribute predicate —
`healthcare in (hospital, clinic)`, `completeness >= n` — is one of the six primitives the
bottom-up NB06 derivation named. Baking a healthcare-kind filter into a healthsites widget would
be a thick domain layer over a primitive that does not exist, which is
[59](experiments/59-pattern-for-engineered-knowledge.md)'s engine firing for the fourth time
this session. Filtering should be visible and adjustable in the workflow rather than fixed in a
script or a source-specific node.

So: an enumerated licence declaration on imported data, plus select-by-attribute, rather than a
healthsites widget. What is genuinely source-specific — the osm_type/osm_id identity and the
recorded selection — travels as provenance in the extract, which
`validation-lab/scripts/fetch_healthsites.py` already writes.

### From: Worked examples

- **A service-coverage rate example.** `rate` and `reproject` are in the registry and in no
  worked example (`npm run usage:widgets`). The rate example is also the second-domain test
  that [59](experiments/59-pattern-for-engineered-knowledge.md) and
  [60](experiments/60-from-gis-studio-to-public-health-studio.md) both propose, and it
  forces the vintage-bearing denominator [51](experiments/51-dataset-profiles.md)
  identified as the most common serious error.

- **Runbooks: a guided tour of a worked example from the `?` button.** Designed in
  [63](experiments/63-worked-example-runbooks.md); deferred. Two decisions must be
  settled in that record before code: how a step names its node, and what a tour does on a
  modified workflow.

- Complete the sea-level worked example with a real extract. Needs the AR6 summary files,
  not the 38 GB sample store, and site-id resolution from the Philippine site index the pack
  already ships.

### From: Records and vocabulary

- **Done 2026-10-10**, and the answer was not the one this item expected. The pack manifest's
  two `excluded` stages were to be split into a decision and a capability limit. Measuring the
  capability limit showed there wasn't one: Zenodo sends `access-control-allow-origin: *`,
  honours Range, and one AR6 summary file is 71.7 MB inside the 9.24 GB archive. Both stages are
  decisions, and acquisition is now recorded as `out-of-scope` with the measurement attached.
  The general lesson is cheap and was skipped: this item asked for a *category* to be applied to
  a claim nobody had tested. Measure first, then classify.

- The same conflation sat in the glossary, where "we cannot read 38 GB of data in a browser" was
  the worked example of a capability limit. A store's size is not the bytes a reader transfers.
  Corrected in place rather than deleted, because a rule that failed on its own illustration is
  worth keeping visible.

- Rename the node types that the [naming convention](audits/ontology-audit.md) would not
  choose, each riding with the work that touches that widget rather than as a renaming pass:
  `xpert` (names a diagnostic product; the operation classifies facility evidence), `policy`,
  `access_policy`, `access`, `nearest`, and `output`. Renaming is a migration and uses the
  experiment 18 adapter. Listed in
  [the widget audit](audits/widget_audit.md).

### From: Browser coverage

- **Decide whether WebKit joins the gate.** The stated condition — "add WebKit once the reload
  fault is resolved, so a red run means the application rather than the harness" — is now met,
  and the engine has already paid for itself once. Against it: the run costs about four minutes
  and `FIELDWORK_BROWSERS` already makes it one command. The honest argument for adding it is
  that Chromium-only was green throughout the entire period in which Safari could not store a
  single PDF.

### From: Next worked example: NYC child asthma and ozone (practitioner, 2026-11-03)

### After NYC: London ozone and deaths, 2002–2006 (Bhaskaran et al. 2013)

- **Why:** the open paper publishes three rate ratios per 10 µg/m³ ozone, a ready check that shows confounding step by step: 0.991 (0.987–0.994) crude, 1.007 (1.003–1.010) adjusted for season and trend, 1.003 (0.999–1.006) also adjusted for temperature. Int J Epidemiol 2013;42(4):1187, doi:10.1093/ije/dyt092, CC BY-NC 3.0.
- **Data:** `londondataset2002_2006.dta` (34,540 bytes) in `gasparrini/2013_bhaskaran_IJE_codedata`, also the journal's supplement. Stata format, so it needs converting to CSV, and the conversion recorded.
- **Terms, our reading:** the paper names no data source and states no data terms. It says the code is published "to reproduce our analyses, along with the dataset itself". The practitioner, 2026-11-03: *"this means to me they are fine with reproducing the results."* Ship it non-commercially with citation, quoting that sentence in NOTICE as the basis, and say it is our reading, not a stated licence. The GitHub repo carries no licence.
- The app could not fit the adjusted models then; Regression fits adjusted models since experiment 185 (audit,
  2026-12-01). London's own models are in 0.216.

### From: Worked example manuals (practitioner, 2026-11-04)

- **Play back the build from the manual**: each step in a dialog with Previous, Next and Close, the canvas holding the nodes added so far.

- The library heading reads "Node library" and its search "Find a node…"; by the glossary, what it lists are widgets. Not renamed yet.

### From: Regression (practitioner, 2026-11-04)

- **Laboratory check**: refit the NYC and Salmonella models independently (statsmodels or R) for parity. **Done:**
  lab check 33 (audit, 2026-12-01).

- **London** (Bhaskaran et al. 2013): its seasonal and temperature terms, then the published 0.991, 1.007 and 1.003.

### From: Known and recorded, not yet scheduled

- **Routes and flows drawn on a map, as pushpins are placed** (2026-11-24). The practitioner: *"we should add a
  feature like pushpins to point data. Users should be able to draw flows and routes on a map as they observe events
  on the ground"*, and, settling the shape of it: *"Pushpins are points, Routes and flows are lines."* A third
  `inputMethod` on **Line layer** — file, border, **drawn** — not a new widget and not an experiment: widget
  evolution, so the dated record belongs in the widget's History.

  **The symmetry is the specification.** Everything the pushpin editor already does is reused rather than rebuilt:
  the Leaflet map, the basemap choice, Find a place, a pin at my location, full screen, the magnifier, undo, delete,
  the id strategy, and the per-feature form fields and attribute rules. What is new is the drawing — click to add a
  vertex, finish a line, move or insert one — and nothing else needs inventing:

  - **Direction comes free.** A LineString is an ordered sequence, so the order of clicking IS the direction. A flow
    drawn A→B must not be indistinguishable from B→A, so the editor shows the direction and offers to reverse it.
    This is the one thing `map-links.ts` gets for nothing — infector to case is implied by the data — and a
    hand-drawn line has no data to imply it.
  - **A magnitude is a form field**, as household size is on a pin. Nothing special is added for "how many moved
    along this".

  **Not the same as the links a map already draws.** `map-links.ts` runs a line from each record to the record it
  names, derived from two columns of an existing point layer. Here the geometry IS the observation and there is no
  table behind it. That is the gap.

- **R1 · 11 nodes carry data and declare no source**, across `heat` (2), `coverage` (1),
  `snow-voronoi` (1), `snow-isochrone` (2), `sea-level` (2), `snow-extent` (1), `rulesets` (2).
  Each needs a `sourceInfo`/`provenance` block or a published file beside the example, the way
  `geo/water-intakes.geojson` was written that day. Until then it is a payload a rebuild must
  copy rather than fetch. *Closed 2026-12-07 (0.220): Snow's dates table and context pumps name their sources, and
  the audit reads the 1824 sheet's offered file and credit as one. tests/examples-name-their-sources.test.mjs.*

- **R7 · 4 widgets are attached to one example**: `facilities` and `facility_audit`
  (`old-naledi`), `comparison_map` (`snow-geoprivacy`), `slr_site_assignment` (`sea-level`).
  Each is already in `widgets/standardization.json` with the record that would remove it.

**The practitioner's disposition for the shipped examples, 2026-10-29:**

> Old Naledi, sea level rise (incomplete), heat, raster (need to be folded in more robust ones),
> coverage (need to be folded in to others).

Five of the eleven, and the audit's own numbers agree with the reading: `sea-level` meets none of
the four conditions, `heat` and `coverage` one each, `raster` two of four on a four-node canvas,
and `old-naledi` carries two of the four widgets attached to a single example (`facilities`,
`facility_audit`). Folding in is not deletion — each poses a question some widget answers, and the
widgets they are the sole evidence for would lose it if the example simply went away. What each
fold has to preserve is recorded against the widget, not the example:

- `old-naledi` is the sole evidence for 4 widgets, `sea-level` for 2, `heat` for none it does not
  share with `old-naledi`, `raster` for 2, `coverage` for 1.
- `facilities`, `facility_audit` and `slr_site_assignment` are already in
  `widgets/standardization.json` with the record that would remove them, so a fold is the occasion
  to act on that rather than a separate decision.

**And track what crosses examples.** The practitioner, the same day: *"We should also track which
widgets are used across examples, those are genuinely emerging as useful widgets."* The audit now
names them rather than only counting them — 12 of 54, led by `map_output` (12 examples),
`point_input` (11), `study_area` (10), `table_output` (10), then `chart_output` and `table_input`
(6), `apply_ruleset` (5) and `case_series` (4). With one caution the table states: `clip_polygons`,
`reproject` and `summarize_points_to_polygon` each reach exactly two examples and both are Soho
Snow examples, so they have crossed an example boundary without crossing a problem.

**Closed:** Cases by period's dialog offers points, a table of counts, or a row per case (audit, 2026-12-01).

**Correct the geoBoundaries licence claim, in two places.** Experiment 47's table records
geoBoundaries as *"CC BY 4.0 … attribution obligation only"*, and the glossary's **Out of
scope** entry says *"geoBoundaries is used instead"*. Testing the service
([probe](research/geoboundaries-probe-2026-10-17.md)) found **six distinct licences across
eleven country-levels**, including **ODbL, which is share-alike** — and the three ODbL levels
are the DRC and Uganda ones. The glossary sentence also reads as a capability: nothing in
`src/` references geoBoundaries, and there is no polygon ingestion path for it to use. Both
statements are mine to flag and the practitioner's to correct. *The capability sentence corrected 2026-12-07 (0.220),
for the practitioner's review: geoBoundaries is read by Study area and Values on the study area. The licence part was
already corrected.*

**The two buffers, and what the edge decides.** `buffer_point` imports `validateBuffer`
from `area-buffer.ts`, so the distance knob and its 0–50,000 m range are already one thing.
What differs is the Turf step count — 8 against 32 — justified in `buffer-point.ts` by
*"8 … is ample when expanding an existing boundary; here the edge decides membership, so
the finer setting is used"*. **The cross-border case breaks that premise.** Expanding a
district to catch Ebola cases that crossed from the DRC into Uganda is an expansion whose
edge decides membership: whether a case falls inside it decides whether it is counted. So
8 steps is justified by an assumption that use violates, and `fw:AreaBuffer` records no
equivalent of `fw:circleAreaFraction`, so the under-coverage is not even a number. Fix the
approximation reporting before deciding whether the two widgets merge — a merge that
carried the wrong step count into the cross-border case would be worse than two widgets.

**The study area as a declared resource, not an edge.** Twelve active widgets take an
`area` port and only three are ingest, so a picker inside ingest widgets removes a quarter
of the wiring. [120](experiments/120-the-study-area-as-a-declared-resource.md) measures it,
records the practitioner's lean — *"there's pros and cons to doing this but I am for
decreasing unnecessary friction"* — and names the three things a change must not lose: the
deliberate difference between an acquisition bound and an analytical extent, pinning and
drift on a reused area, and the `prov:used` assertion the edge currently provides for free.

**Cluster detection.** Named by the practitioner on 2026-10-17 as a future widget, with a source
of example data attached: *"When we get into cluster detection (a future widget) SatScan.org has
example data sets as well."* Surveyed in
[research/data-sources.md](research/data-sources.md#satscan--for-a-cluster-detection-widget-that-does-not-exist-yet)
— nine sets, including two **benchmarks** whose right answer is known, which is what a new
detector needs before it is pointed at anything real. It would be the first widget here to need
cases, denominators and places at once; the three port types exist, and `rate` already insists a
denominator declare what it counts. Terms are "educational as well as research purposes", which
is enough to use and not enough to ship.

**One limit, recorded so its absence is not misread.** Equivalence and disjointness need a
counterpart of the same kind, property against property or class against class. The distinction most
worth asserting here is that `fw:MeanCenterResult` is **not** a centroid — `mean_center` is the mean
of point coordinates, and the names invite the confusion — but GeoSPARQL exposes centroid as a
*function*, so there is no class to be disjoint with. That one stays in an `rdfs:comment`, and the
missing axiom does not mean the question went unasked.

### From: The proposed shape: a **Field guide**, running an OODA loop

1. **Ask which role when more than one port fits.** Dropping a layer on a tool there opens a
   menu — *Input Features*, *Extent*, *Precondition*. Our Map binds by type silently, which
   already needed a workaround: `context` is points-typed and means *drawn beside polygons*, so
   it had to be excluded from automatic binding to stop it taking a role nobody chose. Binding
   silently when one port fits and **asking when more than one does** is the honest rule, and it
   extends the configurable port from the Map to every widget.

**OpenFreeMap tiles and themes for the Map widget.** Asked for by the practitioner on
2026-10-15. Today the only basemaps are OpenStreetMap's raster tiles and OpenTopoMap, both
third-party services that see the viewed extent of every pan. [OpenFreeMap](https://openfreemap.org)
serves **vector** tiles free and without an API key, with several styles, and can be
self-hosted — which is the part that matters here, because it is the first basemap option that
could remove the disclosure objection rather than trade against it. Vector tiles also mean themes:
a light, dark or minimal ground chosen to sit under the data rather than compete with it, which
raster tiles cannot offer. **What would decide it:** whether a vector renderer is worth the
dependency. Leaflet draws raster tiles with no help; vector tiles need MapLibre GL or an
equivalent, which is a substantial addition to a project that currently ships one mapping library.
Related: the three basemap options recorded in [the Map specification](widget-specs/map_output.md),
where PMTiles is the other offline-capable candidate.

**Nine widgets bake in one demonstration's specifics, and two of them are already fixed.**
The kind/placement distinction behind this was corrected on 2026-10-12: there are two kinds of
widget, primitive and composite, and being example-bound is a placement problem rather than a
kind. D1 and the audit's table both said four kinds and now say two.
Found by [the widget design audit](audits/widget_audit.md) on 2026-10-09 and restated by the
practitioner on 2026-10-12: `places`, `centers`, `alert`, `facilities`, `samples`, `xpert`
(a product name — GeneXpert), `policy`, `access_policy`, `comparison_map`. `places` and
`centers` already carry `migrationFrom` adapters into `observations`, so the principle and the
mechanism are both established; seven remain. None of the nine has parity evidence and none is
pinned by a composition, so renaming them costs only the adapters — which makes them the
cheapest group to do first. The sea-level three are a separate decision: pack work is postponed
([67](experiments/67-sample-raster-at-points.md)), `slr_site_assignment` is a one-off of
nearest-neighbour-with-distance, and `slr_threshold_comparison` is genuinely domain-bound.
Scope not chosen, because "a name so general it says nothing" is a worse failure than the
present one.

**The zone guard is still a zone too wide.** Fixed 2026-10-11: the palette default is now
derived from the workflow's own data, and a disagreeing zone is reported in the Inspector with
its measured cost and a button that applies the suggestion
([100](experiments/100-choosing-the-metric-crs.md)). What remains is the guard itself —
`metric()` allows ±6° from the central meridian where a zone spans ±3°, so an off-by-one zone
still passes, costing +0.17% at London's latitude and **+0.47% at 15°N**, which is where the
Philippines is. Tightening it to ±3° is one character and would start refusing workflows that
run today, so it needs checking against the shipped examples first. *Decided 2026-12-07, the practitioner: "keep
current zone guard". Closed; not to be re-raised.*

**The Validation Lab had no execution gate.** Fixed 2026-10-11:
`scripts/run_notebooks.py` executes every notebook and fails on any error cell,
and the Pages workflow runs it before building the site, so a broken notebook
blocks publishing. CPython only; the browser kernel is still unchecked, which is
the remaining half of item 1.

An earlier version of this entry said `_output` was "a committed artifact that
nothing checks". That was wrong — it is gitignored, and CI builds the site fresh
from `content/` on every push, so the published site was never stale. What was
three notebooks behind was a local build directory, which matters to nobody.

**A source should be able to declare the CRS of its output port.** Proposed
2026-10-13, from the pandas/geopandas analogy the project already follows: a
`GeoDataFrame` carries its CRS and `to_crs` is a method on it, so acquiring data
in UTM and wanting it in WGS84 is one call, not two objects. Today `reproject`
is the second node, and it is filed under Sources because it imports its own
data — which is why the naming ratchet flags it twice
(`widgets/naming.json`). Giving each geospatial source an output-CRS knob saves
that step for the common case.

The knob is honest by the test experiment 107 derived — the contract does not
move with it. The output port type stays `points`; what changes is the
`spatialReference` travelling on the value. That is the precedent `nearest`
already set with its distance unit: *the unit travels on the output, because a
distance without its unit is not interpretable*. Coordinates without their CRS
are not interpretable either, and `SpatialReference` is currently frozen to
WGS84/EPSG:4326 in `src/types.ts`, so this makes a field that pretends to be
constant actually vary — which `checkRange` and the UTM advice already assume it
does.

`reproject` is still needed, and not as a leftover: a practitioner may want a
mid-workflow translation, or two versions of the same data in different CRSs
side by side, which a knob on the source cannot express because it has only one
output. So this is a split, not a replacement — the source gains a knob and
`reproject` becomes a true `points → points` transform under Spatial
operations. Renaming it is a migration under the
[experiment 18](experiments/18-shared-input-standardization.md) adapter, and the
two naming entries say so.

### From: Found 2026-11-03, building NYC

- **A wide file is slow to set up.** NYC's daily table has about 100 columns, mostly ready-made lags, all ticked as keys by default, and each untick rebuilds the preview of 3,653 rows: seconds a column. A "select none" for key columns, or a preview of the first rows only, would fix it.

- **Picking many values in Select rows was not frictionless** (practitioner, 2026-11-03). Done: a range of dates or numbers, and search over a long list. Experiment 171, lab check 32.
