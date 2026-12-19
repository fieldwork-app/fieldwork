# Audit — plain language in a story map

_Created 2026-12-18 · Updated 2026-12-18_

Asked by the practitioner on 2026-12-18, when the notes audit's open question — *whether a published plain-language
standard applies and to which surface* — was put back to them: *"For plain language let's start with story maps."*

**Scope.** One surface, the story map, and two questions about it: which published standard Fieldwork can be read
against, and what the story maps that exist actually read like. Not the machined notes, which
[`notes-audience-2026-12-17`](notes-audience-2026-12-17.md) measures and whose task 2 is still open; not the
Inspector; not readability in general.

**What was done.** A static read of the three writing boxes a story map's text comes out of, and a measurement of
every authored string in the five worked examples that carry a story map, using the application's own
`readPlainLanguage` from `build/note-plain-language.js` — 138 pieces, 12,642 words, 593 sentences. No run, and no
human read of the prose; the 42 strings the measurement flags are classified below by hand, which is a draft for the
practitioner, not a finding about the writing.

## standard-1 — ISO 24495-1 cannot be used

ISO 24495-1:2023 *Plain language — Part 1: Governing principles and guidelines* is sold by ISO at CHF 135; only a
preview of the first pages is readable without buying it. By `open-evidence-only` a standard Fieldwork's users cannot
read is a standard Fieldwork cannot be held to: a trainee in a low-resource setting cannot check the claim, and an
audit that cites it is citing something its reader cannot open. **Ruled out**, and not as a judgement of its content.

## standard-2 — The CDC Clear Communication Index is the open candidate

[The Index's user guide](https://www.cdc.gov/ccindex/tool/index.html) and
[How to Use the Index](https://cdc.gov/ccindex/tool/how-to-use.html) are on CDC's open site, with a PDF guide and
both score sheets offered as free downloads and a 2014 edition deposited in CDC STACKS
([stacks.cdc.gov/view/cdc/28042](https://stacks.cdc.gov/view/cdc/28042)). Read from those two pages:

- **20 scored items**, which "build on and expand plain language techniques described in the Federal Plain Language
  Guidelines"; CDC says the Index is not a substitute for those Guidelines, which are themselves open.
- Four described parts — **A** (one main message, where it sits, its visual cues, call to action, active voice,
  common words, lists, chunks and headings, information summarised, what we know and don't know), **B** (behavioural
  recommendations), **C** (numbers), **D** (risk) — plus two appendices. The pages number Part A's items #1 to #11
  and do not number B, C or D; an 11/3/3/3 split reaching 20 is an inference from the sub-page listing, not
  something either page states.
- A **Full Index Score Sheet** and a **Modified Index Score Sheet**, both 7 pages. Neither page says what the
  modified sheet leaves out, so the earlier description of it as a 13-item sheet for short-form material is
  withdrawn until a sheet is read.
- Scoring: mark "yes" for each item completed; CDC's OADC "recommends a final Index score of 90 or higher on a 100
  point scale", and says at least two independent reviewers must agree on a final score.

Two independent reviewers and a 90-of-100 recommendation make this a **review instrument for a person**, not a rule
a program can enforce. Parts B, C and D also assume a product that recommends a behaviour or states a risk, which a
story map may or may not do. Nothing here is proposed as a gate.

## surface-1 — Where a story map's words are written

Three boxes, and only one of them measures anything:

| Text | Written in | Measured today |
| --- | --- | --- |
| Title, subtitle, Introduction, Conclusion, About the data and methods, Sources and credits | the written-part editor, `src/app.ts:6532` (`.pub-editor`), prompts in `src/publication.ts:173` | a word count only |
| Chapter title, Story note | the Story chapters dialog, `src/story-map-inspector.ts:52` | nothing |
| Explore notes | the note dialog, as authored notes | the plain-language cue, `src/notes-ui.ts:613` |

So the one box that already reports a reading is the one a story map borrows from the Notes board, and the two
written for the story map report nothing. Every one of these strings is **authored by the practitioner**: by
`humans-write-the-notes` and `no-commentary-in-the-ui` the application may measure and report, and must never
rewrite or score them.

## measure-1 — The authored text is long, not short, which is the opposite of the machined notes

| Story map | Pieces | Words | Sentences | Words a sentence |
| --- | ---: | ---: | ---: | ---: |
| 2018 Western Cape DR-TB | 27 | 2,670 | 104 | 25.7 |
| 2025 Africa HIV drug resistance | 30 | 2,755 | 114 | 24.2 |
| 2014 West Africa Ebola genomics | 31 | 3,283 | 140 | 23.5 |
| 2026 DRC street networks | 25 | 1,399 | 79 | 17.7 |
| 2026 sea level rise Philippines | 25 | 2,535 | 156 | 16.3 |
| **All five** | **138** | **12,642** | **593** | **21.3** |

The machined notes measured in `notes-audience-2026-12-17` run to a median of 6 to 7 words a sentence. The authored
story map text runs to 21.3. The two surfaces fail in opposite directions and cannot share a remedy: shortness is
the machined note's defect, and length is the only thing in the story map a plain-language standard would question.
**No limit is proposed here** — by `no-limits-without-decision` a sentence length is the practitioner's to set, if
they want one at all, and three of the five sit where the Federal Plain Language Guidelines would put them anyway.

## measure-2 — The note cue, pointed at a story map, is wrong 42 times out of 42

`readPlainLanguage` flags 42 of the 593 sentences as naming no subject. Read by hand, not one is a sentence a reader
would stumble on:

| What it flagged | Count | Example |
| --- | ---: | --- |
| A chapter title | 7 | "Case one: by road, Nebbi to Arua" |
| A reference in Sources and credits | 7 | "Nature 2017;544:309–315. doi:10.1038/nature22040." |
| A heading or label written as a noun phrase | 11 | "Auditable execution.", "Heights on a low coast." |
| An imperative addressed to the reader | 13 | "Read the ruler from the bottom up." |
| A statistics line | 3 | "NRTI ADR: 75.8% (95% CI 67.1–82.8%, I² = 88%, k = 24)." |
| A misread — it does name its subject | 1 | "Liberia and Sierra Leone sit tightly against 100%." |

The 13 imperatives are the finding. In an Inspector note an imperative was a **defect**: it instructs the author of
the workflow while printing to a reader who cannot act on it. In a story map the reader **is** the person addressed,
and "Read the ruler from the bottom up" is the sentence doing its job. The same measurement, unchanged, means the
opposite thing on the two surfaces. The other 29 are categories the reading was never built for: a title, a
citation and a heading have no finite verb because they are not sentences.

So the cue must not simply be added to the story map's two boxes. Either the reading learns which kinds of string
it is looking at — a title is not measured, a credits line is not measured, an imperative is reported as ordinary on
a product surface — or the story map gets a reading of its own.

## measure-3 — House shorthand does not reach a story map

Zero of the six house shorthand terms (`notes-5`) appear in the 12,642 words. The terms are written by step
runners, and a story map's authored parts are written by a person who does not use them. This is the one plain-
language defect the notes audit found that the story map does not have, and it is evidence that the two surfaces
need separating rather than one shared rule.

## gap-1 — What the Index asks that nothing here can answer

Of the four parts, only Part A's language items (active voice, common words, lists, chunks and headings) are
measurable at all from the text. One main message, where it sits, its visual cues, whether the visuals support it,
and the call to action are about a story map's **arrangement**, which `docs/audits/story-map-wcag-audit.md` reads
but this measurement does not touch. Parts B, C and D need a human to say whether the product recommends a
behaviour or states a risk. The count above is therefore evidence on one item and a half out of twenty, and should
not be read as an Index score.

## Disposition

Measure, report, never rewrite. The open standard to read Fieldwork against is the **CDC Clear Communication
Index** with the Federal Plain Language Guidelines under it, as a reviewer's instrument and not a gate;
ISO 24495-1 is out while it is paywalled. Before a cue is put under the story map's two writing boxes, the reading
has to know what kind of string it is looking at, because today it would be wrong every time it spoke. Left for the
practitioner: whether a sentence length matters to them, and whether a full Index review of one finished story map
is worth a person's afternoon.

Taken up in: nothing yet. This audit records the decision asked for on 2026-12-18 and the measurement behind it.
