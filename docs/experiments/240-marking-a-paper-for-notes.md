# 240 · Marking a paper's text for notes

_Created 2026-12-02 · Updated 2026-12-04_

**Status:** tried. Steps 1 to 3 built in Appraise works 0.2.0 and tried on one paper on 2026-12-02; step 4, kept
passages reaching the Notes, built in Appraise works 0.4.0 on 2026-12-04. The practitioner's own observation is still to come.

## The question

While appraising a work, can a person read its full text inside Fieldwork, mark a passage, and keep it as a quoted note
that says exactly where it came from, so that the précis, paraphrase or quote they write from it carries its source?

The practitioner, 2026-11-29 (experiment 232): *"One idea for one publication to many notes is to highlight the text
source from any publication section and produce the authored note from it (precis, paraphrase, quote)."* Then on
2026-12-02, from the epidemiology literature worked example's Appraise works dialog: *"I am wondering if there is a
library that allows opening a URL being to browse the content and mark text for extraction into notes in FW."* And,
told what can and cannot be done in a browser: *"Yes to annotation experiment."*

## What a browser allows, found 2026-12-02

- **Any web address, no.** A page from another site cannot be read or marked from Fieldwork's page: the browser keeps
  the two apart, and most publishers also refuse to be shown inside another page. Nothing in Fieldwork can change that.
  The desktop app could, through its own web view; that is not tried here.
- **An open-access paper's full text, yes, from Europe PMC.** Its REST service returns the full text of an open-access
  article as JATS XML (sections, paragraphs, figures, tables, references) and answers a browser from any site:
  `access-control-allow-origin: *` on `/PMC{id}/fullTextXML`, read from the headers on 2026-12-02 without the body.
  The first two requests that day answered 503, unavailable, and the same address answered 200 minutes later: the
  step must say when the text cannot be had at that moment, and not read it as "no full text".
- The paper on the practitioner's screen, Koyie and others 2024 (Frontiers in Public Health, DOI
  10.3389/fpubh.2024.1490125), is open access under CC BY, PMC11688247 in Europe PMC.
- **A PDF**, where a work has no structured full text: PDF.js (Mozilla, Apache-2.0) draws a page with a selectable text
  layer. Not part of the first trial.

## What exists (inventory, by input and output)

| What | Holds | Lacks |
| --- | --- | --- |
| Appraise works (`src/appraise-works.ts`, `appraise-ui.ts`) | each work's DOI, open-access status from OpenAlex, Europe PMC and PubMed Central; decisions by stage with reasons and the person's own words | the text of the work; any note tied to a work |
| `QuotedNote` (`src/notes.ts`) | a quote, its write-up section, what it does there, the claim it supports, the notes it stands with | **where the quote came from**: no work, no place in it, no licence |
| `AuthoredNote` | text, its author, `about` (the note or node it annotates), what it was forked from | nothing missing for this: a précis or paraphrase is an authored note `about` a quoted one |
| `CitedWork` (`src/notes.ts`) | a citation the References build from | is attached to machined notes only |
| Find literature for terms (`literature-search.ts`) | Europe PMC is already one of its sources, through the same REST service | — |

So no new widget: Appraise works gains a reading pane, and `QuotedNote` gains its source. A précis or paraphrase is
the person's authored note about that quoted note, as the notes model already allows; the words of the note stay theirs.

## What is proposed

1. **Read.** In Appraise works, for a work Europe PMC holds open access, a "Read the full text" control fetches
   `fullTextXML` on the person's asking, never on its own, and draws it in the dialog by section, from the JATS
   (`<sec>`, `<title>`, `<p>`), with the licence the XML states (`<license>`) above it. Nothing is kept but what is marked.
2. **Mark.** Selecting text in the pane offers "Keep as a quote". The quote is kept as a `QuotedNote` with a new
   `source`: the work's DOI and PMCID, the section's title, the licence, when it was read, and the selection as the
   W3C Web Annotation Data Model's TextQuoteSelector (the exact words, with a few words before and after), so the
   passage can be found again in a later copy of the text and checked.
3. **Write from it.** Beside a kept quote, "Write a note from this" opens an authored note `about` it, for the person's
   précis, paraphrase or comment. Fieldwork writes none of those words.
4. **Where it goes.** The quotes and notes ride with the work's appraisal and reach the Notes, so the write-up's
   References cite the work through `CitedWork`.

Each mark and each note is a run-time record with its author and time, as decisions already are.

## Admission review, in brief

Not a primitive: an extension of Appraise works and of `QuotedNote`. The distinctions it carries:

| Distinction | How it is held |
| --- | --- |
| A quote is the source's words, not the person's | **validation rule**: a `QuotedNote` takes no author; its words must be found in the text at its selector when the text is read again |
| A paraphrase is the person's words, not the source's | **hard stop**: Fieldwork generates no note text (experiment 149; "humans write the notes") |
| Full text not reached now is not "no full text" | **run-time check**: a 503 or a timeout is said as unavailable now, apart from a work Europe PMC does not hold |
| Quoting is within the work's licence | **limitation**, stated: the licence is shown and kept with each quote; Fieldwork does not judge fair use |

## The trial, when agreed

One paper, PMC11688247: fetch its JATS once (a download, asked before it is made), draw it, mark three passages from
different sections, keep them, write one authored note from one of them, reload the project, and find each quote again
at its selector. Then the same on a second open-access paper with tables and figures in it.

**The practitioner observation, written before the result:** does marking a passage and writing from it feel like
reading the paper, or like filling a form? Does the reader, coming back to a quote, know at once which paper and which
section it came from, without opening anything?

## Tried, 2026-12-02

The practitioner agreed to download the paper's full text (92,074 bytes of JATS, to the scratchpad only). Built:
`src/full-text.ts` (the selector, finding it again, the licence's name, the fetch with not held and unavailable said
apart), `src/full-text-jats.ts` (the JATS read by section, apart so a worker's type check does not need the page's
DOM), the reading section in `appraise-config.ts`, and `keepMark`, `noteOnMark` and `noteInForce` in
`appraise-works.ts`, with the load check refusing a kept passage it cannot read.

**On the paper, in the running application against Europe PMC:** read in 1.9 s the first time and 9.5 s the second;
its CC BY licence and 18 sections drawn, nested sections titled under their parents ("Results: FETP graduates' roles
and career paths: In Africa"). Three passages kept from the Introduction, the Results and the Discussion, a note
written from the second; after Apply and reopening, the note was there and all three passages were found again in a
fresh copy of the text. No page errors.

**What the trial changed, before anyone used it:**

- The licence's whole statement, 70 words, stood under every kept passage. Each passage now names it (CC BY), from the
  statement or its address, and the statement is kept with the passage and shown once, folded.
- The full text sat between the abstract and the decisions, so 18 sections pushed both decisions out of sight. It now
  comes after them.
- The note box was set in a fixed-width font; it now takes the page's.

**Tests:** `tests/full-text.test.mjs` (the selector's 32 characters either side, found again at the second of two
places the words occur and in a copy with a word changed before them; not held, 503, 404 and no connection; a kept
passage and two notes kept with who and when, and a decision keeping them) and `tests/full-text-marking.browser.mjs`
(Europe PMC stubbed with a made-up article: nothing fetched until asked, a 503 said and tried again, a selection kept,
marked, a note kept, both back after Apply). Chromium only. Two of the unit test's expected values were wrong as first
typed, the suffix and a position in the changed copy; the code was right.

**Not yet:** tables and figures, which the reading leaves out with their captions; the kept passages reaching the
Notes and the write-up's References (step 4); a PDF; and the practitioner's own observation written above.

**Tables and figures, tried 2026-12-05** (Appraise works 0.6.0). Each `table-wrap` and `fig` is read as a part of its
own, after the section that holds it, directly or inside one of its paragraphs; one in the `floats-group` at the end
comes last. Its title is its label and caption title; its paragraphs, which a passage can be kept from as from any
other, are its caption's and its table notes'; a table's cells are drawn as rows, the first row as its head. Found on
the way: a paragraph holding a table took the table's caption and cells into its own words, so a passage kept there
quoted cells as if they were prose; the paragraph now keeps its own words only. A figure's image is not fetched; the
part links to the article at Europe PMC. Tested on a made-up article (`tests/full-text-tables-and-figures.browser.mjs`),
Chromium. Not established: a real article's tables, merged or spanning cells (drawn here one cell per `th` or `td`,
spans ignored), and keeping a passage from a table's cells, which this step does not offer.

## What this does not establish

That every work in a review can be read this way: only open-access articles Europe PMC holds, which in the epidemiology
literature example is some of the 25,634 works, a share not yet counted. That a quote found again in a later copy is
the version the person read: JATS versions are not dated in the selector. Anything about PDFs, publisher pages, or the
desktop app's web view.

## Step 4, built 2026-12-04

A run turns each kept passage into a quoted note citing its work, and the note in force on it into an authored note
`about` that quote, under its writer's name, citing the same work (`keptPassageNotes`, `src/notes-derived.ts`). The
citation is read from what the search said of the work: its authors split at the last space, its title, journal, year
and DOI, with the Europe PMC address and the day the text was read. The run carries them; the write-up store keeps them
beside the sources; References lists the work, and a quoted note now carries its work as an authored one does.
`tests/kept-passages-reach-notes.browser.mjs` failed first (Chromium).

Chosen here, for the practitioner to change: both are placed under Introduction; an author written as one string is
split at its last space, which is wrong for a family name of two words; a passage whose work the table no longer
carries is left out, having nothing to cite. Not yet
right: the board's save looks only among the notes the project stores, so an edit to such a note there is not kept; it
is changed in Appraise works, under its passage.
