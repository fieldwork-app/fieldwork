# Audit — do the notes Fieldwork writes read to the audience they are printed for?

_Created 2026-12-17 · Updated 2026-12-17_

Asked by the practitioner on 2026-12-17, after the study-design caveats were read option by option: *"So do we need
an audit of the notes both machines and authored? Because I suspect that the notes are also unreadable by target
audience."*

**Scope, as agreed.** Not readability in general — `docs/audits/target-outputs-audit.md` already read three printed
drafts page by page against their model papers, and its definition of a defect already covers "the notes the steps
write". This audit tests the narrower, structural thing the caveats failed: **one string reaching two audiences.**
A string written for someone sitting in front of the Inspector, printed verbatim to someone reading a finished
product, who has none of the surrounding context the string assumes.

**What was done.** A static read of `src/`: the path by which a step's `method` becomes a note in a product, the
step types that reach it, and every `method:` string literal in the source. No run. The notes were not printed from
the worked examples, which is the next pass and is named at the end.

**The four questions**, the same ones that caught the caveats: does the string name its own subject, or borrow it
from what sits beside it; does it instruct the author or inform the reader; does it back-reference something the
reader cannot see; is it a clearance that should print nothing at all.

## notes-1 — A receipt's method line is republished into Methods, as written

`src/core.ts:1996`. Every step that is not a result step and not a source step, and that machined no Methods note of
its own, gets one made from its receipt's `method` string:

```ts
(machined[node.id]??=[]).push({kind:'machined',id:`${node.id}:method`,section:'Methods',fn:'method',nodeId:node.id,
  text:said.method.trim()});
```

The comment above it dates the change to 2026-11-14 and gives the practitioner's reason: MERS's eight workflows put
1 Methods note in for 13 Total within groups steps and none for its rules. That was a real coverage gap and this
closed it. But the fix takes a string written for the run record and prints it, unchanged, into a Methods section.

**Measured reach.** `TYPES` declares **80 node types**. `RESULT_STEPS` holds 5 and `SOURCE_STEPS` 9, so **67 step
types** can have their receipt's `method` become a product's Methods note verbatim.

That is the same defect as the study-design caveats, reached by a different route: there, one string served the
declaration dialog and the Discussion; here, one string serves the receipt and the Methods section. The caveats
were the case where it was noticed.

## notes-2 — The register is mixed, and the mixture is measurable

Every `method:` string literal in `src/*.ts` was extracted: **58 sites**, of which 6 are enum values or role labels
rather than note text (`MethodReference`, `Method or processing step`, `equal-interval`, `Wald unpooled`,
`bounding-window`, and the notes-UI gloss), leaving **52 note-bearing strings**. Mechanical proxies over those 52:

| Proxy for register | Count of 52 |
| --- | --- |
| Ends in a full stop — written as at least one complete sentence | 13 |
| Contains a semicolon, the shape of a settings recap | 17 |
| Opens as a noun phrase plus preposition, with no finite verb | 18 |
| Appends a `notes` array to itself | 7 |

The two ends of the range, both printed into Methods today:

> `Dijkstra ${params.direction}; ${params.minutes} min; ${params.speedMPerMin} m/min; partial edges; D1+D2+D3`
> `buffered, final leg up to ${params.bufferM} m`

— `src/catchments.ts:781`. No subject, no verb, and `D1+D2+D3` names a decomposition only this codebase uses. A
Methods section that says this has not said what was done.

> `Convex hull of 412 located points, computed in EPSG:32630 and returned as longitude and latitude. Encloses`
> `1402331.4 m² across 2180 m at its widest. A hull far longer than it is wide is a line the projection did not`
> `quite flatten, and should be read as one. A hull is convex. A distribution that is not — cases along a river,`
> `facilities along a coast — is filled in, so the hull asserts area where nothing was observed. It is an outline`
> `of what was observed, not a service area, a catchment or a boundary anyone agreed to.`

— `src/convex-hull.ts:80-85`, as it reaches a receipt through `${value.method}. ${notes.slice(1).join(' ')}`. This
names its subject, gives the limit in the reader's terms, and refuses the readings the shape invites. It is better
Methods prose than any of the 221 caveats managed.

**So the practitioner's suspicion holds in part and fails in part, and the part it fails is the useful finding.**
Some of these notes were written for the reader from the start. `machinedNotes` at `src/relate-table.ts:861` is the
clearest case: full Methods sentences, and its comments record being checked the right way — *"Found 2026-10-28 by
printing the note on the real data"*, after a reader could not tell where one key ended because `St. Saviour,
Southwark` in a comma-joined list reads as two. The defect is not that Fieldwork cannot write for a reader. It is
that only some of these strings were written knowing they would be read by one.

## notes-3 — The caveats a map carries are instructions to the person building the workflow

`src/catchments.ts:544` gives the Voronoi step this note:

> `Finite envelope only; connect Clip polygons for the exact study boundary. Cells model proximity, not actual pump`
> `use.`

and `src/catchments.ts:794`:

> `Boundary: ${params.boundary}. All memberships retained; ${multiple} locations have multiple memberships. Do not`
> `add overlapping catchment counts as a unique …`

*"connect Clip polygons"* is an instruction to someone with a canvas in front of them. *"Do not add overlapping
catchment counts"* is an instruction to whoever does the next sum. Neither is a statement about the study.

**Where they land, precisely.** Not in the Methods note: `src/catchments.ts:822` returns `method:operationMethod`,
and the notes go to `fw:caveats` in the receipt's facts at `src/catchments.ts:816`. So this is narrower than
notes-1 — these strings reach the N3 receipt and the map note (`src/app.ts:3580`, `p.method+' / '+p.notes.join(' ')`)
rather than a product's Methods. But a provenance field named `fw:caveats` holding *"connect Clip polygons"* is
still a string in the wrong register for where it sits, and the slash-joined map note reads as a caption rather than
as either.

Three other steps do append their notes into `method`, and so into Methods: `src/combined-area.ts:82`,
`src/convex-hull.ts:118`, `src/fill-interior-gaps.ts:91`. For the convex hull that is the best prose in the set; the
pattern is not wrong, it is unguarded.

## notes-4 — The machine's register is the draft a person inherits

`forkMachinedNote` at `src/notes.ts:642` turns a machined note into an authored one when a person edits it. So the
machine's wording is where a practitioner's own note starts, and a parameter recap is a poor thing to start from.
This is the one place the authored notes come into scope: Fieldwork still never writes a practitioner's notes, and
this audit does not read their prose. It reads what Fieldwork hands them.

## Hit rate, and what it says about sizing the rest

Of the 52 note-bearing method strings, **18 open with no finite verb and 17 carry a settings-recap semicolon**
(the two overlap), against **13 written as complete sentences**. On the mechanical proxies, then, roughly half the
strings that can be printed into a Methods section are in the receipt's register rather than the reader's. That is
a high enough rate to justify the rest of the pass and low enough to say the problem is uneven rather than
universal.

## What this does not establish

- **Nothing was printed.** This is a static read of the source. The relate note's own history shows why that is not
  enough: the comma-in-a-key defect was invisible in the code and obvious the moment the note was printed on real
  data. The counts above describe strings, not what a reader meets.
- **Nothing about the epidemiology.** Whether these notes say true things about the computation is not in scope and
  was not checked.
- **Nothing about the products overall.** `docs/audits/target-outputs-audit.md` owns that, and findings here feed it
  rather than duplicate it.
- **Nothing about the Inspector surfaces.** The `*SettingsSentence` family in `*-ui.ts` appears to serve one audience
  only. That was assumed from where it is called, not confirmed, and confirming it is part of the next pass.

## Next pass

1. Print every Methods note from the worked examples, the way the relate note was checked, and read what a reader
   actually meets rather than what the source suggests.
2. Judge each of the 52 against the four questions, per string, and mark it as the caveats were marked.
3. Confirm that the `*SettingsSentence` family reaches only the Inspector.
