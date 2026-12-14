# 255 · Rulesets curated and read from a repository

_Created 2026-12-14 · Updated 2026-12-14_

**Status:** asked 2026-12-13: a design for TODO 0.229 item 4, written before anything is built. The four questions
at the end were decided the same day (below); D3 is built in 0.229 (below), the repository after.

## The question

The practitioner, 2026-12-12: *"We also planned before for rulesets to be reusable but never really made this
concrete, except for a few hard coded rulesets that show up as drop downs. We should have the ability to curate them
and read them off a repo but somehow we never really designed this part well."*

How does a ruleset get from someone who wrote it to someone else's step, with a check that the rules run are the rules
reviewed?

## Already settled

These are not re-opened here:

- **A ruleset is versioned data with an identity**
  ([65](65-ruleset-as-data.md), 2026-10-12). It has an id (`urn:fieldwork:ruleset:…`), a version, a basis that cites
  its authority, and rules written in the authored form. A step pins it by id and version, and its receipt cites it.
- **Rulesets are particular, widgets are general** (`rulesets/ledger.json`). Knowledge about a place, a disease or a
  published hierarchy is what a ruleset is for. What a ruleset can be wrong about is its authority, so the ledger
  counts rulesets with no cited basis.
- **The authored form is the source** (`scripts/validate-ruleset-sources.mjs`). A ruleset's N3 must be exactly what
  its authored rules compile to. A hand-edited N3 fails the build.
- **A new version is offered, and an old pin keeps running.** The chooser offers each ruleset's newest version only.
  A step pinned to an older one keeps it, and its Inspector says a newer one exists (`supersededBy`).
- **What a curated ruleset holds** was left unanswered by 0.229 item 3
  ([254](254-the-projection-contract-made-general.md)). Its answer, decided 2026-12-13: the user identifies the
  required columns and provenance. A table outside the contract is diagnosed, never refused. Provenance requirements
  are checked as alerts.
- **Worked examples are read from sibling repositories at a pinned commit, checked by sha256**
  (`widgets/examples.json`, `validate:examples`). This is the one pattern for outside content Fieldwork already runs,
  and it has held since 2026-11.
- **The blocker `ruleset-pin-has-no-digest`** (recorded 2026-10-14, standing). A pin names a version and no digest,
  so a receipt cannot prove which text it applied. Its lift test: *"A receipt carries a digest of the ruleset document
  it applied, and resolving a pin checks it, so a changed ruleset at an unchanged version fails rather than runs."*

## What exists, 2026-12-13

- Three rulesets, five versions, in `rulesets/`, bundled into the build (`src/rulesets.ts`, `BUNDLED`). They are the
  only ones the chooser offers.
- Rules written on a step download and upload as JSON in the rule editor. Nothing publishes a ruleset for others.
  Nothing reads one from outside the build.
- `scripts/validate-rulesets.mjs` and `schemas/authored-ruleset.schema.json` check a ruleset file, and
  `validate:ruleset-sources` checks its N3 against its source. All three run on this repository's files only.
- A pin is `{id, version, title, inputs, output}`. A citation is `{id, version, title, basis}`. Neither has a digest.

## The design, proposed

**D1. One curated repository, a sibling of Fieldwork.** `fieldwork-app/rulesets` holds
`rulesets/<id>/<version>.json`, its ledger and its schema. Its CI runs Fieldwork's three ruleset checks. Main
takes pull requests only, as the Validation Lab's does. *Curated* means reviewed through a pull request and passing
the checks, and nothing more. Fieldwork's three bundled rulesets move there, and the build keeps a copy for offline use.

**D2. Read at a pinned commit, checked by digest.** Fieldwork's list of ruleset sources names the repository, a
commit and, for each version it offers, a sha256 over the file's canonical JSON. This is the form `widgets/examples.json`
uses for examples. Fieldwork reads a file over the network at that commit and refuses a digest that does not match.
A new ruleset reaches users when the pin moves: push, then pin, then build, as for examples.

**D3. The digest on the pin and on the receipt.** Every pin and every citation carries the ruleset's sha256, bundled
rulesets included. Resolving a pin checks it, so a changed ruleset at an unchanged version fails rather than runs.
This lifts `ruleset-pin-has-no-digest` and can be built first, before any repository exists.

**D4. Offline as a planned flow.** A ruleset read once is kept on the device by digest, as payloads are. Nothing is
fetched mid-run. A workflow whose pinned ruleset is neither bundled nor kept says so and names what to fetch while
connected.

**D5. Contributing is a pull request, not a button.** A ruleset written on a step is downloaded as JSON, as today,
and proposed to the repository by a pull request. Fieldwork gets no publishing feature. Review stays where the
repository's checks and a human reviewer are.

**D6. Other repositories, later and only by decision.** Reading a ruleset from any repository by URL, a ministry's own
for example, is a trust question. It waits for its own decision. The chooser then names each ruleset's source.

## The distinctions this carries

| Distinction | Enforced as |
| --- | --- |
| A ruleset offered is not a ruleset reviewed: only the pinned repository's files at the pinned commit are offered | validation rule (the digest at read) |
| The text a receipt names is the text that ran | run-time check (D3) |
| A ruleset kept on the device is not a newer one: the pin decides, not what was fetched last | run-time check |
| Fieldwork does not review a ruleset's authority, the repository's reviewers do | limitation, stated in the chooser |

## Open, for the practitioner

1. **Who curates.** The practitioner alone, the practitioner and JLT, or an editorial group as for the lab's checks?
2. **One repository or several.** One for Fieldwork's curated rulesets now, with D6 deferred? Or a repository per
   topic or per author from the start?
3. **The bundled three.** Move to the repository and stay bundled as copies (proposed)? Or stay here as the
   built-in set, with the repository for everything else?
4. **D3 first.** Build the digest on pins and receipts in 0.229, ahead of the rest, to lift the standing blocker?

## Decided, 2026-12-13

Asked as four questions, answered the same day:

| Question | Answer |
| --- | --- |
| Who curates | *"You alone, for now"*: the practitioner reviews and merges; others propose by pull request |
| One repository or several | *"One now, others later"*: `fieldwork-app/rulesets`; D6 waits for its own decision |
| The bundled three | *"Move, keep copies"*: the repository holds them, the build keeps a copy of each pinned version |
| D3 first | *"Yes, in 0.229"*: the digest on pins and receipts, ahead of the repository |

## Built, 2026-12-13

D3, in 0.229 (Apply ruleset 0.24.0). A step's pin records `sha256`, the digest of the ruleset's canonical JSON
(sorted keys; `rulesetDigest` in `src/rulesets.ts`), and the receipt's citation repeats it. Resolving a pin whose
digest differs at the same id and version refuses the run: *"…has changed since this workflow pinned it…"*.
`tests/a-ruleset-pin-carries-its-digest.test.mjs` (3) failed before the code. The blocker `ruleset-pin-has-no-digest`
is lifted.

Not built: a pin saved before 0.229 has no digest and still resolves by id and version alone. D1, D2, D4 and D5, the
repository itself, wait for a later batch.

## What would close this

Each of D1 to D5 decided or refused by the practitioner. Then, for the ones decided:

- a ruleset read from the repository at a pinned commit and applied by a step;
- its receipt carrying the digest;
- the same version with one rule changed and the digest kept, failing at resolve;
- the workflow run offline from the kept copy.

All on Chromium, and in a worked example.

## What this does not establish

- That anyone outside this project will write or review a ruleset. The design makes it possible, not likely.
- That a pull request is the right contribution path for a public-health practitioner without GitHub. It is the
  path this project uses itself. Whether it suits others is a field question.
- That a digest proves a ruleset right. It proves only that the text is the text pinned.
