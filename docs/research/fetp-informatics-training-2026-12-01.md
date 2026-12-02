# An FETP informatics training, read for what Fieldwork can adapt

_Created 2026-12-01 · Updated 2026-12-01_

**Standing of this note.** A reading of the JupyterLite training at
[adaptive-learning-network/jupyterlite-prototype](https://github.com/adaptive-learning-network/jupyterlite-prototype),
asked for by the practitioner on 2026-12-01: *"Please do an assessment of topics in the training that can be adapted for
fieldwork, especially in the dive deeper notebooks and worked examples."* Nothing is built. Read through GitHub's API,
nothing downloaded and nothing written to the repository. Paths below are in that repository unless they say otherwise.

**The finding.** It is an informatics course, not a methods course: handling, quality, linkage, access and release of
data. Almost all its data are a few invented rows typed into the notebooks. What Fieldwork can use is the traps those rows
are built around and some of its teaching patterns, not its data. Its case is set in Sierra Leone (measles, Kukuna Health
Center, Kambia and Port Loko; `content/readings/ucsf/u02-n04-case-study.ipynb`), the setting of Fieldwork's Sierra Leone
measles example, which is the natural bridge between the two.

## What it is

- **Licence:** Apache-2.0 (`LICENSE`), with nothing said separately about content or data.
- **Source:** adapts readings from UCSF's course book, the repository `UCSF-IGHS/FETP` (`docs/design/units04-08.md` names
  the commit). GitHub shows no licence on that repository.
- **Tools:** JupyterLite with the Pyodide kernel; pandas, ipywidgets 8.1.7, anywidget 0.11.0, missingno 0.5.2, seaborn
  0.13.2 with matplotlib; a TypeScript adaptive-learning engine that records attempts and suggests the next notebook
  (`README.md`, `lite/requirements.txt`).
- **Exercises:** 23 notebooks in `content/exercises/python/`, units 0 to 14; 20 optional UCSF readings in
  `content/readings/ucsf/`, one of them with a 12-row CSV and dictionary (`assets/laila-case-register.csv`).

| Unit | Topic | Fieldwork today |
| --- | --- | --- |
| u01 | Change between weeks by district; a cautious action | Covered: Cases by period, Detect unusual counts |
| u02 | Reporting pathways, source to ministry | Not a workflow topic |
| u03-n01, n06 | Data or information; case-based or aggregate | Partly: wide and long reads, measurement scale (experiment 211) |
| u03-n02 | Explore a register | Covered: column profile, Data quality |
| u03-n03 | Filter on four conditions together | Partly: Select rows by value takes one column; Apply ruleset |
| u03-n04 | Coverage: distinct children over the under-5 population | Partly: Rate; no register example, and Total within groups has no distinct count (sum, minimum, maximum, count, mean, median) |
| u03-n05 | Machine-readable cells | Partly: Tabular data flags and refuses nothing (experiment 164) |
| u03-n07 | A DHIS2-shaped request; missing onset dates (missingno) | Partly: Fieldwork's DHIS2 tab reads aggregate analytics, not case events; no missingness picture |
| u04 | Source inventory; a case–lab join keeping unmatched cases | Covered: Relate a column, Join to area, join findings |
| u05 | Fewest fields; withhold public counts below 3 (the course's own rule) | Partly: geomasking, encrypted exports; Table withholds small counts (0.205.0), at its own threshold |
| u06, u14 | Review an AI-assisted draft; mark unsupported claims | Not covered |
| u07 | Form design and validation | Not covered |
| u08 | Quality audit and repair with a correction log | Covered (Data quality, edits recorded with undo, Deduplicate records), except timeliness as an audit item |
| u09 | Dictionary and code map: `P`, `NEG`, `PEND`, an unmapped `X`, ID `0012` | Partly: value codings not built (experiment 172) |
| u10 | Keys | Covered (experiment 164) |
| u11 | Recode into age groups, none lost | Covered: Apply ruleset |
| u12 | Link before exchange: 4 cases become 5 rows; a conflict; an orphan | Mostly: Relate's walkthrough; experiment 146 open |
| u13 | Person, place, time; shares versus rates; what the data cannot support | Covered: Total within groups with shares, Rate, Chart, Map |

## For Dive Deeper, a queue

Dive Deeper waits until widgets mature, so these are a queue and not a plan. Each fits its rule: a method on real data,
an assumption varied, its effect a number.

1. **Missing onset dates and the epidemic curve** (u03-n07, u08): leave a missing onset out, or use the report date, and
   watch the curve move. Data Quality, Cases by period; the Sierra Leone measles line list.
2. **What a join does to row counts** (u12): keep or drop unmatched rows; a key matching twice. Relate, Join to area;
   South London, where experiment 146 measured 68.2% of the population kept and the rate moving from 3.109 to 2.787 per
   1,000.
3. **Count, share, rate** (u03-n04, u13, u14): the denominator varied. Total within groups, Rate; Sierra Leone measles
   over its census.
4. **Where a category boundary falls** (u11): whether the boundary age is in, where missing ages go. Apply ruleset.
5. **A timeliness threshold** (u08): the threshold varied, its verdict counts shown. Apply ruleset; the MERS example.

## For worked examples

1. **Experiment 226's challenges, already written as traps:** two conflicting lab results for one case; an orphan with an
   unmapped code; an ID whose leading zeros must survive; a duplicate, a missing district, an impossible age; *pending is
   not negative*, *no match is not a negative test*. They exercise Tabular data, Data quality, Relate, Deduplicate, Append
   rows, Select rows, Apply ruleset and Map terms. Apache-2.0 would need attribution; experiment 226 plans its own CC0
   tables, so the ideas would be borrowed and the rows written anew.
2. **The Sierra Leone measles example, with the course's briefing questions:** how many records, what onset period, how
   complete the onsets are, and a briefing of finding, evidence, limits and action (u03-n07, u13).
3. **Withholding small counts** (u05): Table withholds small counts (0.205.0); a worked example could set the
   course's 3 beside it. The course's 3 is its own rule.
4. **Coverage from an immunization register** (u03-n02 to n04): would need a distinct count, and a register Fieldwork
   writes itself; the course's 35 rows are too few to teach with.
5. **DHIS2 case events** (u03-n07): Fieldwork reads aggregate analytics only; a demonstration server would need checking.
6. **Critiquing an AI-assisted draft** (u06, u14): fits Fieldwork's stance, since no model runs and the trainee's judgement
   is trained, but it is not a workflow.

**Not worth adapting:** reporting pathways (its UCSF diagram has no stated licence), sorting data from information, form
design, and the adaptive engine (experiment 27 left a recommendation engine out of the first slice).

**Licence:** the UCSF-derived images, slide PDFs, previews and reading text (`content/readings/ucsf/assets/*.png`, the
slides) have no stated licence and are not to be reused; rewrite instead. The invented fixtures were written in the
repository and fall under its Apache-2.0.

## What Dive Deeper could borrow

| Pattern | Where |
| --- | --- |
| One verb as the objective, stated first | `docs/design/units04-08.md` |
| A widget for judgement, code for calculation; a widget never silently does the work | `docs/design/notebook-widget-interactions.md`, rule 1 |
| Running is not submitting: an explicit Submit records an attempt | `docs/design/unified-course.md` |
| Expected answers computed from the data, never typed | `docs/design/units04-08.md` |
| Up to two hints count; a third is recorded and excluded; a wrong attempt is not negative evidence (a precedent for experiment 226's open question on hints) | `README.md` |
| A "different case" retry without hints, for 226's Solve it | `docs/design/classification-reassessment-pilot.md` |
| A boundary example kept apart from the real records | u11 |
| A display copy for plots, the source untouched | u03-n07 |
| A list of what the data cannot support | u13 |
| Python packages bundled with checksums, nothing from a CDN, for working offline | `scripts/prepare_pyodide.py`, `scripts/prepare_widget_wheels.py` |
| A build that fails without a notebook's References | `scripts/add_course_references.py --check` |
| Browser tests per notebook: incomplete, wrong, correct, retry | `ui-tests/units04-08.spec.ts`, `ui-tests/units09-14.spec.ts` |

One difference matters: the course teaches on tiny invented data, and Dive Deeper's rule is real data with the cost of an
assumption shown as a number. Its structure is worth borrowing, not its data.

## Not read or not established

- **Not fetched, being files to download:** the slide PDFs (`unit-1-version-2-slides.pdf`, 1,190,444 bytes;
  `unit-2-version-2-slides.pdf`, 991,797 bytes; `docs/presentations/field-demo.pdf` and `field-demo-revised.pdf`, about
  0.5 MB each), two `.pptx` decks (about 2.1 MB each), and every image.
- **Read in part:** units 4 to 14, their text read and their setup code skimmed; `test/fixtures/*.json`, the
  `scripts/make_*.py` generators, `catalog/*.trig` and 14 of the 20 readings not read.
- **Not read:** the sibling repositories `adaptive-learning-ontology` and `fetp-phi-course`, and the UCSF source.
- **Not established:** the UCSF material's licence; whether Fieldwork keeps an ID's leading zeros through every step.
- Neither the training site nor Fieldwork was run for this note.
