# Appraise works

_Created 2026-11-30 · Updated 2026-11-30_

## What it does

You read each work a search found and decide whether it stays, in the two stages a PRISMA 2020 review has: first on
its title and abstract, then, if you kept it, on its full text. Each decision names the review's criteria the work met
or failed, with your own words beside them, and is kept with your name and the time.

It is a step that **takes a table** of works (`works`), as **Find literature for each term** gives, and **gives a
table**: the same works, each with its decision at each stage and where it stands. It sits under **Semantic
reasoning**, after **Find literature for each term**. **Table of appraised works**, after it, makes its other tables:
the works' authors, their countries, works by journal and year, and every decision.

A work stands in one of six places: not screened, excluded at title and abstract, awaiting its full text, its full text
not retrieved, excluded at full text, or included. A work you have not decided is counted as not screened, never as excluded.

## How to use it

1. Connect **Find literature for each term** to **Appraise works**, and run the workflow once so it can read the works.
2. Open your identity: a decision is recorded as yours, and refused without one.
3. Press **Configure…**. It fills the window. The works are on the left; **Show** lists them by where they stand, and
   **Find by title or DOI** finds one.
4. Choose a work. On the right are its title, authors, journal, year and open-access status, a link to open it at its
   DOI, and its abstract where the search kept one.
5. Under **Title and abstract**, tick the criteria it meets (to include) or fails (to exclude), write anything else in
   **In your own words**, and press **Include** or **Exclude**. A reason is optional at this stage.
6. A work you included can then be read in full, at its DOI. Under **Full text**, decide the same way. To exclude a
   work here, name a criterion it fails or write the reason: PRISMA counts reports excluded at full text by reason. If
   you cannot get the full text, press **Not retrieved**: it is counted as PRISMA counts it, a report sought and not
   retrieved, and neither assessed nor excluded.
7. Changed your mind? Decide again. The new decision is the one in force, and the earlier one stays, listed under the
   stage.
8. **Give the included works only** makes the table hold only the included works. Press **Apply**, then run.

The Result says how many works were screened, excluded at each stage and included, how many reports were sought in full
and how many of those were not retrieved, the reasons for exclusion at full
text, and how many are not yet decided. A work excluded for two reasons is counted under both.

The criteria are a starting list, to be rewritten for a review: the domain (the disease or pathogen), population,
exposure or intervention, comparison, outcome, timing (the years), setting, genre (the kind of article), and a
duplicate not caught by DOI. A full text you could not get is not one of them: it is **Not retrieved**.

## What it will not do

- It does not read the full text for you, or fetch it: you open the work at its DOI.
- It does not decide anything itself. Every decision is a person's.
- It does not yet write notes about a work, or quote a passage from it.
- It does not check that a DOI leads to the work it names.

## History

### 2026-12-01 · Not retrieved, apart from excluded (0.1.0)

"Full text not available" was an exclusion criterion, so a report never read was counted as assessed and excluded: one
included, one excluded on reading and one not had counted three assessed and two excluded. PRISMA 2020 counts it as a
report sought and not retrieved. It now has its own button and its own count, and a decision saved with that criterion
alone reads as not retrieved. Found in a review of the release.

### 2026-11-30 · Added (0.1.0)

Added, with **Table of appraised works** after it for its other tables.
