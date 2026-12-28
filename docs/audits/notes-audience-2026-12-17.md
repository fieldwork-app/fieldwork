# Audit — do the notes Fieldwork writes read to the audience they are printed for?

_Created 2026-12-17 · Updated 2026-12-27_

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

## notes-5 — Plain language: the notes are short, and shortness is not what makes them readable

Added to the scope by the practitioner on 2026-12-17: *"Also plain language."* Audience and plain language are two
axes, not one — a string can name its subject correctly and still be unreadable — so they were measured separately.
Measured over both corpora, with template holes counted as one word each:

| | receipt `method` strings | study-design caveats |
| --- | --- | --- |
| Sentences | 84 | 254 |
| Words | 744 | 1,878 |
| Words per sentence, mean | 8.9 | 7.4 |
| Words per sentence, median | 7 | 6 |
| Longest sentence | 29 words | 24 words |
| Sentences over 25 words | 2 (2%) | 0 |
| Words of three or more syllables | 20% | 20% |
| SMOG grade, approximate | 10.8 | 10.0 |

**The result inverts the usual advice, and that is the finding.** Plain-language guidance mostly asks for shorter
sentences. These are already short — a median of six or seven words, and almost nothing long enough to be flagged
by any readability rule. The shortness is the defect, not the remedy: a six-word fragment is unreadable here
because it leaves out the subject, not because it is too long. **Writing these for a reader will make them longer,
and that is the right direction.** A rule that rewarded brevity would have scored the caveats as excellent prose.

The SMOG figures are given as approximate on purpose: the index assumes running prose and these are fragments, so
the grade is a comparison between the two corpora rather than a claim about either. What it does say is that the
difficulty sits in the vocabulary, where a fifth of all words run to three syllables or more, and not in the
sentence length.

**Specialist vocabulary, counted with word boundaries.** The receipt strings use **34 specialist terms, 21
distinct**; the caveats **42 uses, 22 distinct**. (An earlier count said `ROR (3)` in the receipt strings. That was
a false positive: "ERROR" contains "ROR". The figures here are from matching on word boundaries, and the term list
is deliberately conservative — ambiguous words such as "sensitivity", "stratified" and "intersection" were left out
rather than counted in their technical sense.)

Most of what it finds is **standard**: `Dijkstra`, `Voronoi`, `WGS84`, `CRS84`, `UTM`, `geodesic`, `ellipsoid`,
`Karney` and `GeographicLib`, `Moran` and `Anselin`, `empirical Bayes`, `H3`, `OSMnx`. In a publication's Methods
section, read by a peer, those are the right words and defining them would be condescending. In the Inspector, read
by a trainee, several are not. **So plain language cuts differently per surface, and a single standard across both
would be wrong in one of them.** That is an argument for the same split notes-1 and item 7 already need — one
string per audience — rather than for a vocabulary rule.

What is **not** standard anywhere is the house shorthand, and that fails on both surfaces at once:

| Shorthand | Where |
| --- | --- |
| `D1+D2+D3 buffered`, `partial edges` | `src/catchments.ts:781` |
| `finite reporting envelope` | `src/catchments.ts:544` |
| `minimum occupancy` | `src/geoprivacy.ts:37` |
| `blocking columns` | `src/deduplicate-points.ts:303` |

These are the plain-language defects proper: not jargon a reader could look up, but terms that exist only in this
codebase and cannot be looked up at all.

## notes-6 — What was built from notes-2 and notes-5, the same day

The practitioner, 2026-12-17: *"Build it (note metrics) as a subtle cue under text field"*. `src/note-plain-language.ts`
measures a note while it is written, and the cue prints under the writing box in the note dialog. It counts two things,
both findings above, and scores neither:

- **Sentences in which no subject was found** (notes-2), quoted back as the author wrote them.
- **House shorthand** (notes-5), matched against the fixed list of six terms this audit named, each carrying the source
  line that writes it.

**No length is measured, and that is the point of notes-5.** A sentence-length meter would have scored all 221 caveats
excellent and rewarded the thing that makes them unreadable. Specialist terms are not counted either: that half turns
on who the Inspector's reader is, which is still open below.

**The detector was checked against this audit's own two corpora.** Over the 221 caveats it reports a subjectless
sentence in **85**, 87 of 254 sentences; over the 63 extracted method strings, **18**, and house shorthand in **4** —
the same four source sites notes-5 found. The 18 is the figure to read: the audit's own hand count of strings opening
with no finite verb was 18 of 52, and the mechanical test lands on the same number from a wider extraction.

**It reports less than this audit's reading did, by design.** Finding a finite verb without a part-of-speech tagger
needs morphology, and a plural noun in `-s` supplies one that is not there: *"Partial edges."* is a fragment and is
not reported as one. A bare-stem verb the word list does not hold misses the other way and flags a sentence that is
sound. Both are stated in the module and tested as known misses, because the cue sits under the words themselves,
where a wrong flag costs more than a missed one. So 85 of 221 is a floor on the caveats, not a measurement of them;
the hand read remains the audit's finding.

**What it cannot do:** refuse a save, set a threshold, score a note, or rewrite a word — `tests/a-note-is-measured-while-it-is-written.browser.mjs`
holds the save open with the cue showing.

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
- **Nothing about who the Inspector's reader is.** Plain language was judged against two assumed audiences — a peer
  for a product's Methods, a trainee for the Inspector. Those are assumptions from where each surface is used, not
  anything the practitioner has settled, and the vocabulary finding in notes-5 turns on them.
- **No external standard was applied.** The plain-language measures above are stated rules, not a named standard.
  Whether Fieldwork should be held to a published one, and which, is open; the practitioner's own "plain and short"
  is what was used.
- **Nothing about the Inspector surfaces.** The `*SettingsSentence` family in `*-ui.ts` appears to serve one audience
  only. That was assumed from where it is called, not confirmed, and confirming it is part of the next pass.

## notes-7 — The caveats were split the same day, and what that cost is worth recording

The defect this audit was commissioned off the back of — one string serving a radio button and a report's
Discussion — was closed on 2026-12-17 with a second field, `limitation?:`, beside `sentence?:` and `caveat?:`
(Study design 0.12.0). Two numbers from doing it are evidence for sizing the rest of the pass, where notes-1's
52 method strings have the same shape:

- **None of the 221 caveats survived the move unchanged.** The first plan was to carry the serviceable ones across
  and write only the rest; every one of the 235 options was then read, and not one caveat stood as Discussion prose.
  A caveat omits its subject because the question supplies it. So a mechanical rule for deciding which strings need
  rewriting would have returned nearly all of them, and the honest estimate for notes-1 is the same: assume each of
  the 52 needs writing, not triage.
- **41 of the 235 should print nothing**, and finding them was the part no rule could do. A clearance reads as a
  limitation only because it is in the limitations list; nothing in the string itself says so. `C1.1`'s *"No
  alignment caveat"* and `X1.1`'s *"Time order secure"* are the clearest, and 6 more mixed a clearance and a
  limitation in one string and had to be split by hand. **Five of the 41 were found by a second reader rather than the
  first**, each a restatement of what Methods already prints (`X3.1`, `X6.1`, `S9.1`, `S10.1`, `BIB2.3`), which is the
  strongest argument here for reading such a corpus twice: the misses were not carelessness but the same blind spot
  twice over -- a sentence that says something true about the study still prints nothing when the study's own Methods
  has just said it.

What it does not establish: that notes-1's strings divide in the same proportions. The caveats are one corpus,
written by one hand for one surface, and the method strings are 52 strings in 52 files.

## notes-8 — The census of 52 strings is not the corpus, and the string it misses is the worst one

Second pass, 2026-12-18. Before printing anything, the first pass's extraction was repeated independently, with its
own regular expression, to see whether it had the right corpus. It does not, and the gap matters more than the count.

A second read of `src/*.ts(x)` finds **81 `method:` string-literal sites**, of which **50 are note-bearing** once HTTP
verbs, enum values, type fields, role labels and empty fixture placeholders are set aside. That is within two of
notes-2's 52, and the two reads agree on about 49 members — but the agreement is partly coincidence. This read
wrongly caught `src/equations.ts:261` (a ternary, not a key) and `src/raster-workflow.ts:224` (the N3 predicate
`fw:rasterMaskMethod`), and it counts `src/catchments.ts:805`, which the first pass placed outside the note. So
**the count was reproduced and the membership was not**, and a count two passes agree on by different routes is worth
less than it looks.

**What both reads missed is the finding.** A regular expression anchored on `method:` followed by a quote cannot see a
string the code reaches any other way, and three routes carry note text past it:

| Route | Sites | What the census sees |
| --- | --- | --- |
| `method: '…'` or `` method: `…` `` | 81, of which ~50 note-bearing | all of it |
| `method:` a ternary whose limbs are strings | 12 | nothing |
| `method:` a variable, a field or a sentence builder | 44 (7 built by a function, 6 named constants, 31 passed through) | nothing |

The worst string in the whole corpus is in the second row. **`src/run-tables.ts:318`**, Select rows by value:

> `` `kept ${node.params.values.join(', ')} of ${node.params.keyColumn}` ``

printed in the Oswego example, twice in one workflow, as a Methods note reading in full:

> kept Y of Ill

Four words, no subject, no finite verb, a lower-case opening, no full stop, and both of its nouns are raw — `Y` is a
cell value and `Ill` a column name, neither glossed. A reader of a Methods section meets "kept Y of Ill" and has been
told nothing. Its two siblings on lines 316 and 317 are the same shape (`left out …`, `kept … both ends included`).
None of the three is in notes-2's 52, because line 316 opens with `method:range?` and the quote arrives after the
ternary.

The third row is the structurally interesting one. `method:` is taken from a sentence builder or a passed-through
value at 44 sites, including `regressionSentence(…)`, `studyDesignSentence(…)`, `appendSentence(…)`,
`autocorrelationSentence(…)`, `tablePointsSentence(…)` — and, four times in `src/run-ruleset.ts`, from
**`authored.title`**: a ruleset's title, written to label a rule in a dialog, printed into a product's Methods as the
account of what was done. `src/run-outputs.ts:87` and `:117` take it from **`chart.caption`**. Each of those is
notes-1's shape again — one string for two audiences — reached by a route the census was never going to show.

**So the corpus for the rest of this pass is not 52 strings.** It is the literals, plus the ternary limbs, plus
whatever the sentence builders produce, and the only way to see the third group is to print it from a run. That was
the next pass's first item on its own merits; it is now the only way to know what the corpus is.

## notes-9 — What the cue was calling a defect, measured against prose a practitioner writes

Second pass, 2026-12-18, from Gemini's review of the batch that built it. `namesItsSubject` read any sentence opening
with a word in `FINITE` or `STEMS` as an imperative, and `sentencesOf` split after any full stop followed by a space
and a capital. Ten sentences an epidemiologist writes without thinking were reported as naming no subject:

| Flagged, wrongly | Why |
| --- | --- |
| *Mean age was 34 years.* | `mean` is in `STEMS` |
| *Sample size was 240.* | `sample` is in `STEMS` |
| *Spread between households was common.* | `spread` is in `FINITE`, as an irregular past |
| *Report dates lagged onset by four days.* | `report` is in `STEMS` |
| *Cluster sampling was used for the second round.* | `cluster` |
| *Model fit was checked against the recorded curve.* | `model` |
| *Weight was recorded for every child.* | `weight` |
| *Did the case definition change?* | a question puts its verb first |
| *St. Ann had 12 cases.* | split after `St.`, leaving `"St."` as a sentence |
| *We followed Smith et al. (2020) for the threshold.* | split after `al.` |

**This is the error that costs, and notes-6 said so before it happened**: the cue is drawn under the practitioner's
own writing box, so a sentence it wrongly flags tells somebody their correct sentence is wrong, where a fragment it
misses costs nothing. The published rule was that the measure "errs towards silence"; on this corpus it did not.

What separates the two readings is what follows the first word. A command takes its object straight away — *Report THE
denominator*, *Split IT by stratum*, *Say WHICH source*, *Do NOT nowcast* — where a noun phrase runs on into its own
finite verb: *Mean age WAS 34 years*. The leading word alone cannot tell them apart, and the pass that wrote this
measure checked it against the two corpora the audit already held, both of which are written in the register being
tested. **Neither corpus contained a single sentence of the kind that fails here**, which is why the defect survived
being checked against them: an audit's own corpora are the worst place to look for the cases it does not cover.

## notes-10 — The probe read the wrong example, and a Notes view is mostly the project's

Two findings from writing the next pass's instrument, `scripts/print-example-notes.mjs`, on 2026-12-18. Both are about
method; neither changes a judgement about a note.

**The probe was reading the wrong example's workflows.** `--all-workflows` took the workspace bar's list as soon as
`html[data-ready]` was set. That mark is not the example being open: every example in `widgets/examples.json` is a
repository example, fetched and digest-checked by `openCuratedExample`, which `?example=` starts with
`setTimeout(…, 0)` and nothing awaits. So at `data-ready` the bar still showed whatever a fresh profile opens on — the
built-in Hagelloch project — and under MERS's heading the probe listed Hagelloch's five workflows and then timed out
on each, because the key it asked for had left the select by the time `selectOption` ran. Anything read that way was
Hagelloch's.

The repair waits for a project to be selected that was **not** in the list at `data-ready`. The first attempt matched
the catalogue title instead and was also wrong: a project is named by the example repository's own project document,
so `brazil-dengue-rj-2024`, titled *"Dengue in Rio de Janeiro state, Brazil, 2024"*, opens a project called *"Dengue
in Rio de Janeiro state, 2024"*. Comparing ids needs neither name.

**A Notes view is largely the project's, not the workflow's, which decides how the sweep is run.** Measured on MERS,
ten workflows: 88 distinct note texts in all, of which **76 appear in every one of the ten**, and the workflow the
example opens on carries **82 of the 88**. The probe presses `[data-run-pending]`, which runs the project's other
workflows, so one workflow's view already assembles most of the write-up. So `--all-workflows` costs roughly ten times
as much and adds six notes of 88. The sweep for task 1 is therefore one workflow an example across all 21, with
`--all-workflows` kept for a named example where the tail matters.

What this does not establish: that the six MERS notes the cheap pass misses are unimportant. They were not read; they
were counted.

## notes-11 — The corpus a run prints, measured: 195 strings, and `kept Y of Ill` is a step type, not a string

Task 1 of the next pass, run 2026-12-18 with `scripts/print-example-notes.mjs` over every example in
`widgets/examples.json`, one workflow each (see `notes-10` for why one workflow is enough and why the probe had to be
repaired first).

**What was read.** 21 examples attempted, **15 read**, 20 workflows, **758 notes**. Of those, **236 are
`Methods / machined / method`** — the string `src/core.ts` republishes — and they are **195 distinct texts from 14
examples**, median 44 words.

**Six examples were not read, and that is a gap in this measurement, not a result about them.** Five timed out while
running at 300 s — `nyc-asthma-ozone-2016-2025`, `london-ozone-2002-2006`, `brazil-dengue-rj-2024`,
`workflows-rulesets`, `sierra-leone-measles` — and `charts-from-the-worked-examples` did not open in that time. Four
of the five are the raster and long-series examples, whose runs are network-bound. So 195 is a floor, and the step
types those examples exercise (raster sampling above all) are under-represented below.

**195 against 52.** `notes-2` counted 52 note-bearing `method:` literals in the source and `notes-8` showed that
census was not the corpus. This is how far apart they are: the run prints **195 distinct Methods method strings from
14 examples**, nearly four times the census, because 12 sites take `method:` from a ternary and 44 from a variable,
a field or a sentence builder. Judging "the 52" would have been judging a third of what a reader meets.

**The mechanical half of the four questions**, over the 195 — these are counts, not judgements, and the detector is
the application's own (`src/note-plain-language.ts`, built for `notes-6`):

| Reading | Of 195 |
| --- | --- |
| Opens lower case | 34 |
| No full stop at the end | 58 |
| A sentence in which no subject was found | 50 |
| House shorthand (`notes-6`'s six terms) | 2 |
| Back-reference words (*as above*, *the same*, *none beyond*) | 24 |
| Opens with an imperative to the author | **0** |
| Clean on all six | **80** |

**Two of those are findings in themselves.** No method string instructs the author — the question that caught
`S10.1` (*"State it"*) and `BIB2.3` among the caveats finds nothing here, because a receipt is written about what
happened rather than to whoever is answering. So the two corpora fail differently, and a judgement carried over from
the caveats would have looked for the wrong thing. And the house shorthand the cue was built to catch appears in
**2 of 195**: `notes-6` found it at four source sites, and what a run prints is almost free of it.

**`kept Y of Ill` is a step type, not a string.** `notes-8` singled it out as the worst string in the corpus, from
`src/run-tables.ts:318`. The run shows it is systematic: **28 distinct `kept …` / `left out …` strings, printed 43
times, across 9 of the 14 examples read** — `kept 1 of fall`, `kept Y of Ill`, `kept Eurosurveillance of journal`,
`kept NNRTI of drug_class`, `kept difference_from_census of statistic`. The longest is 11 words. Every one is four to
eleven words, lower case, no full stop, no subject, with a raw cell value and a raw column name and no gloss of
either. **Select rows by value is the single largest contributor to the 115** that fail at least one reading, with
33, ahead of Apply ruleset (23), Total within groups (22) and Rate with a denominator (18).

**What this does not establish.** Nothing here is the per-string judgement task 2 asks for: whether a given string
informs the reader it is printed for is a read, and by `agents-draft-notes-humans-review` my read is a draft the
practitioner reviews. The 80 "clean on all six" are clean of six mechanical readings, which is not the same as being
good Methods prose — `notes-5` already showed that a length meter would have called all 221 caveats excellent. And
the six unread examples may hold shapes none of the 195 shows.

## notes-12 — The corpus re-printed after Select rows: 272 strings, 80 to read, two sentence builders two-thirds of them

Run 2026-12-27 on batch 0.237 (`f7a9b7e8`), with `scripts/print-example-notes.mjs` as in `notes-11`: every example in
`widgets/examples.json`, the workflow each opens on, 300 s each. Counted with `scripts/count-methods-readings.mjs`.
The marked corpus is [notes-audience-corpus-2026-12-27.md](notes-audience-corpus-2026-12-27.md).

**What was read.** 17 examples, 17 workflows, 1,086 notes; 366 are `Methods / machined / method`, **272 distinct
texts from 16 examples**, median 41 words. The same six were not read: five timed out running
(`nyc-asthma-ozone-2016-2025`, `london-ozone-2002-2006`, `brazil-dengue-rj-2024`, `workflows-rulesets`,
`sierra-leone-measles`) and `drc-street-networks` did not open. The corpus grew from 195 because more examples were
read, `drc-ebola-2026` among them, not because steps write more.

| Reading | Of 272 |
| --- | --- |
| Opens lower case | 6 |
| No full stop at the end | 35 |
| A sentence in which no subject was found | 37 |
| House shorthand | 2 |
| Opens with an imperative to the author | 0 |
| Clean on all five | **192** |
| **To read** | **80** |

**Select rows by value is clear.** Its 54 strings, rewritten in 0.11.0, carry no mark; in `notes-11` it was 33 of 115.

**The back-reference reading is dropped, and that is a finding about the instrument.** Its 28 hits on 2026-12-27
were all false: *"looks the same"*, *"the same one the map uses"*, *"the same chance of the event"*. A phrase match
cannot tell a back-reference from a comparison. Every one of Rate with a denominator's 20 marks came from this
reading, so `notes-11`'s 18 for that widget were most likely the same false hits.

**The counter was rebuilt, not rerun.** The 2026-12-18 counter was not kept; this one follows the readings'
definitions in `notes-11`. Its counts are not strictly comparable with that table, and the corpus that table was
counted on was not kept either.

**Two widgets are two-thirds of what is left, each one sentence builder:**

| Widget | To read | Shape |
| --- | --- | --- |
| Apply ruleset | 30 | *"Rules evaluated directly over 3 records, because a rule computes a value. Rule 1: 3. …"* A count per rule, numbered rather than named; record IDs listed; the new column's lack of a unit. Three openings, one builder. |
| Total within groups | 25 | *"90 rows totalled into 3 groups within source and statistic, each of its 1 columns on its own, dropping name and census_share"*. No full stop, column names unglossed, the dropped columns listed in full (19 in one). |
| Cases by period | 9 | |
| Sample a raster at points or over areas | 6 | |
| Study design | 5 | |
| Five others | 5 | |

As with Select rows, each builder is rewritten once rather than its strings judged one by one. `workflows-rulesets`,
the example built around Apply ruleset, is one of the six not read.

**Seen, not yet checked:** in the probe's reading, a Rate with a denominator note's equation comes out either as its
rendered characters run together (*"rate=deathspopulation×1,000Each group"*) or as its TeX source
(`$$\text{rate} = …$$`). This is the probe's text of the Notes card; whether a reader of the product sees either is
not established.

**What this does not establish.** As in `notes-11`: the 192 are clean of five mechanical readings, not good Methods
prose, and the read is the practitioner's. The six unread examples may hold shapes this corpus does not.

## Next pass

1. Print every Methods note from the worked examples, the way the relate note was checked, and read what a reader
   actually meets rather than what the source suggests.
2. Judge the corpus against the four questions, per string, and mark it as the caveats were marked. **Sized
   2026-12-18 and not yet done:** it is **195 strings, not 52** (`notes-11`), of which 80 are clean on the six
   mechanical readings and **115 need a human read**. The imperative question does not apply to this corpus at all,
   and the largest single piece of work is **Select rows by value**, whose 28 `kept …` strings are one shape repeated
   across nine examples and could be rewritten once rather than judged 28 times. Scheduled rather than rushed.
3. ~~Confirm that the `*SettingsSentence` family reaches only the Inspector.~~ **Done 2026-12-18: it does.** Eleven
   members, every one declared in a `*-ui.ts` panel module and named by no other module, so none is on the path
   `src/core.ts` republishes into a product's Methods. Held by `tests/a-settings-sentence-is-for-the-panel.test.mjs`,
   which reads the family out of the source rather than from behaviour — the defect it guards against is a call added
   in a module not yet written, which nothing a run produces today would show — and which was confirmed to fail while
   a reference stood in `src/run-tables.ts`.
4. ~~Decide whether a published plain-language standard applies, and to which surface.~~ **Started 2026-12-18 with
   story maps**, on the practitioner's *"For plain language let's start with story maps"*:
   [`plain-language-story-maps-2026-12-18.md`](plain-language-story-maps-2026-12-18.md). ISO 24495-1 is out as
   paywalled; the CDC Clear Communication Index is the open candidate, as a reviewer's instrument and not a gate.
   The measurement there bears on this audit twice: the authored story map text runs to **21.3 words a sentence**
   against this corpus's 6 to 7, so the two surfaces fail in opposite directions and cannot share a remedy; and the
   cue built for `notes-6` flags **42 of 593 story map sentences, none of them a defect** — 13 are imperatives,
   which were a defect here and are correct there. On every other surface "plain and short" is still the rule, with
   notes-5's warning attached: short is already satisfied, and chasing it further makes these worse.
