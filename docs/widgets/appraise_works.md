# Appraise works

_Created 2026-11-30 · Updated 2026-12-10_

## What it does

You read each work a search found and decide whether it stays, in the two stages a PRISMA 2020 review has: first on
its title and abstract, then, if you kept it, on its full text. Each decision names the review's criteria the work met
or failed, with your own words beside them, and is kept with your name and the time.

It is a step that **takes a table** of works (`works`), as **Find literature for each term** gives, and **gives a
table**: the same works, each with its decision at each stage and where it stands. It can also take a table of your
own classes (`classes`), and then gives each work's classes too. It sits under **Semantic
reasoning**, after **Find literature for each term**. **Appraisal summaries**, after it, makes its other tables:
the works' authors, their countries, works by journal and year, and every decision.

A work stands in one of six places: not screened, excluded at title and abstract, awaiting its full text, its full text
not retrieved, excluded at full text, or included. A work you have not decided is counted as not screened, never as excluded.

## How to use it

1. Connect **Find literature for each term** to **Appraise works**, and search for the works there. Appraise works reads
   them from that search, so the workflow need not have run.
2. Open your identity: a decision is recorded as yours, and refused without one.
3. Press **Configure…**. It fills the window. At the top is the flow so far: each stage, and how many left it. The works are on the left; **Show** lists them by where they stand, and
   **Find by title or DOI** finds one.
4. Choose a work. On the right are its title, authors, journal, year and open-access status, a link to open it at its
   DOI, and its abstract where the search kept one.
5. Under **Title and abstract**, tick the criteria it meets (to include) or fails (to exclude), write anything else in
   **In your own words**, and press **Include** or **Exclude**. A reason is optional at this stage.
6. A work you included can then be read in full, at its DOI. Under **Full text**, decide the same way. To exclude a
   work here, name a criterion it fails or write the reason: PRISMA counts reports excluded at full text by reason. If
   you cannot get the full text, press **Not retrieved**: it is counted as PRISMA counts it, a report sought and not
   retrieved, and neither assessed nor excluded.
7. **Read the full text in Fieldwork**, for an open-access article Europe PMC holds: under the decisions, press
   **Read the full text from Europe PMC**. Nothing is fetched until you press it. The article comes by section, with
   its licence. Each table and figure comes as a part of its own after the section that holds it: its caption and
   notes as paragraphs, a table's cells as rows. A figure's image is not fetched; its part links to the article at
   Europe PMC. Select words in one paragraph and press **Keep as a quote**: the passage is kept with its section, the
   licence, your name and the time, and marked in the text. Under each kept passage, write your own note from it, a
   précis, a paraphrase or a comment, and press **Keep the note**. When the text is read again, each passage says
   whether it was found again in that copy. If Europe PMC cannot be reached just then, Fieldwork says so; try again in
   a few minutes. After a run, each kept passage is on the Notes board as a quote, and your note from it beside it,
   both under Introduction and both citing the work, which is then in References.
8. Changed your mind? Decide again. The new decision is the one in force, and the earlier one stays, listed under the
   stage.
9. **Give the included works only** makes the table hold only the included works.
10. **Classify the works**, if you wish. Make a table of your classes with the columns `class_id`, `class_name` and
    `class_description`, and connect it to the `classes` input. Under **Each work is given**, choose **Any number of
    classes** or **One class**. For each work, tick its classes under **Classes**, each shown with its description; with
    **One class**, choose it from the **Class** list, and its description shows under the list. Then press **Keep the
    classes**. They are kept with your name and the time; a changed choice is added after the earlier,
    which stays. The table this step gives then has two more columns: `classes`, by their names, and `class_ids`.
11. Each decision, class, passage and note is kept as you make it, and closing the dialog loses none of them. The steps after
    this one are given the decisions and classes made up to the last **Apply**: press **Apply**, then run. Until then the panel says
    how many decisions are not yet applied.

The Result says how many works were screened, excluded at each stage and included, how many reports were sought in full
and how many of those were not retrieved, the reasons for exclusion at full
text, and how many are not yet decided. A work excluded for two reasons is counted under both.

The criteria are a starting list, to be rewritten for a review: the domain (the disease or pathogen), population,
exposure or intervention, comparison, outcome, timing (the years), setting, genre (the kind of article), and a
duplicate not caught by DOI. A full text you could not get is not one of them: it is **Not retrieved**.

## What it will not do

- It does not fetch a full text you have not asked for, or keep any of it but the passages you keep.
- It reads full text only for open-access articles Europe PMC holds. Any other work you open at its DOI: a browser does
  not let one site read another site's page.
- It does not decide anything itself. Every decision is a person's.
- It writes no note for you: the note from a kept passage is in your words.
- It does not check that a DOI leads to the work it names.
- It does not classify a work itself, or suggest a class.

## History

### 2026-12-10 · The flow so far (0.7.0)

The dialog shows each stage and how many left it, in PRISMA 2020's words, including reports sought and not retrieved.
For the diagram, use **Appraisal summaries** and **Chart**.

**Fixed (PR #42 review, 2026-12-11):** The decisions travel with any table of works, not only one from Find literature,
so Appraisal summaries' flow counts them; and it counts every work appraised, not only those Give the included works
only passes on.

### 2026-12-05 · Tables and figures in the full text (0.6.0)

A paper's tables and figures are read with its text, each a part of its own, its caption and notes paragraphs a
passage can be kept from, a table's cells drawn as rows.

### 2026-12-05 · No title named so, and one class chosen from a list (0.5.1)

A work with no title is listed as **No title given**, with its key.

With **One class**, the classes are a list to choose from, with the chosen class's description under it.

### 2026-12-04 · Classes from a table of your own (0.5.0)

Connect a table of classes (`class_id`, `class_name`, `class_description`) and give each work one class or several in
**Configure…**. The table this step gives gains `classes` and `class_ids`.

### 2026-12-04 · Kept passages and their notes reach the Notes and References (0.4.0)

After a run, each passage kept from a full text is a quote on the Notes board, and the note you wrote from it is your
note about that quote. Both are placed under Introduction and both cite the work, which is listed in References.

### 2026-12-04 · A decision is kept as it is made; Apply gives the decisions to the steps after (0.3.0)

Each decision, kept passage and note is kept when it is made, not when **Apply** is pressed, so closing the dialog
loses none of them. **Apply** gives the decisions made so far to the steps after this one, and the panel says how many
are not yet applied. The reminder to back up comes when the dialog closes.

### 2026-12-04 · A decision keeps its reasons ticked, a tag on each decided work, and a reminder to back up (0.2.1)

After **Include** or **Exclude**, the reasons and words of the decision in force stay ticked and written, and are there
again on coming back to the work; they had been cleared, as though the reason had not been kept. When **Apply** keeps
new decisions in a project with no copy outside this browser, a message says so, with **Back up**.
Each decided work's row in the list carries a tag saying where it stands, such as *✓ Included on title and abstract*
or *✕ Excluded at full text*; a work not yet screened has none.

**Run and view this table** is the first thing under Result, the same place on every step that makes a table.

### 2026-12-02 · Reading the full text, and keeping passages from it (0.2.0)

An open-access article Europe PMC holds can be read by section inside the dialog. A passage selected in it is kept as
a quote with where it came from, and a note written from it in your words (experiment 240).

The same day: Configure… reads the works from the connected search, so a workflow that ends here, and so cannot run,
is appraised all the same. It had asked for a run that could not be made.

### 2026-12-01 · Not retrieved, apart from excluded (0.1.0)

"Full text not available" was an exclusion criterion, so a report never read was counted as assessed and excluded: one
included, one excluded on reading and one not had counted three assessed and two excluded. PRISMA 2020 counts it as a
report sought and not retrieved. It now has its own button and its own count, and a decision saved with that criterion
alone reads as not retrieved.

### 2026-11-30 · Added (0.1.0)

Added, with **Table of appraised works** (now **Appraisal summaries**) after it for its other tables.
