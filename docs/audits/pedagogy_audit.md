# Pedagogical audit of Fieldwork and approach for the first spike of Dive Deeper notebooks

_Created 2026-12-18 · Updated 2026-12-18_

**Status:** an audit and spike blueprint, not a disposition. Nothing is built, gated, renamed, or scheduled by this
document. Every teaching surface, walkthrough inventory, playback mechanism, notebook ledger, and validator script cited
below was inspected directly in `src/`, `widgets/`, `scripts/`, `docs/`, and `../dive-deeper/` on 2026-12-18.

The practitioner, 2026-12-18: *"Let's do the same for pedagogy. And if we were to include our first spike of dive deeper
notebooks how should we approach it?"* and *"Yes to write it up."*

---

## 1. Scope of the pedagogical and notebook surface audited

Fieldwork serves two intertwined audiences at once — **field epidemiologists and analysts answering an operational
question under time pressure** and **trainees (such as FETP residents and public-health students) learning how data
cleaning, spatial operations, and epidemiological inference actually work**. Across Fieldwork and its sibling notebook
repositories, teaching and verification are currently distributed across seven distinct surfaces:

| Surface | Primary files & ledgers | Current coverage (2026-12-18) | Primary reader & pedagogical role |
| --- | --- | --- | --- |
| **Widget & surface manuals** | `src/manual.ts`, `widgets/manual-pages.json`, `docs/widgets/*.md`, `docs/surfaces/*.md` | All `65` live widgets + surface guides (`utm-zone`, `credentials`, project setup) | Practitioner at work: how to operate controls, what inputs/outputs mean, and when a step stops |
| **Step-by-step walkthroughs (`Show me how it works`)** | `src/table-walkthrough.ts`, `src/table-walkthroughs.ts`, `src/relate-walkthrough.ts`, `src/spatial-walkthroughs.ts` | **`18` of `65` widgets:** `4` table steps (`append_rows`, `select_rows`, `group_table`, `relate_table`), `13` spatial/raster/geoprivacy steps, and **`1` of `10`** epi/stats steps (`detect_unusual_counts`) | Visual & screen-reader learner: step-by-step execution on a small `"Made-up example"`, with synchronized SQL clause highlighting on table steps |
| **Live SQL equivalence (`As SQL` + `Run it`)** | `src/sql-equivalent.ts`, `src/sql-run-tab.ts`, `src/sql-colours.ts` | `5` core table-shaping steps (`select_rows`, `group_table`, `relate_table`, `append_rows`, `apply_ruleset` where SQL-expressible) + `query_tables` | Relational bridge: translates visual configuration into colour/weight-cued SQL and executes it in-dialog against the step's output |
| **Worked examples, manuals & `Play back the build`** | `widgets/examples.json`, `src/reveal-playback.ts`, `src/app.ts:431-468, 7360-7420` | `21` worked examples (`148+` workflows across historical and modern outbreaks, genomics, literature, environmental health) | Guided practice: non-destructive build replay (`#playback-bar`) and Playwright-verified build manuals |
| **Epistemic & reporting guardrails** | `src/study-design.ts`, `src/study-design-questions.ts`, `src/diagnostic-accuracy.ts`, `src/notes-ui.ts`, `src/note-plain-language.ts` | `7` declared study designs (`235` bias/limitation prompts), human-authored `Notes`, plain-language cue, `Story map` & `Publication` | Scientific reasoning: estimand licensing, structured validity reflection, and accountable plain-language writing |
| **Challenge & heuristic reflection designs** | `docs/experiments/226-table-operations-as-challenges.md`, `src/lab-evaluation-ui.ts` | `Lab evaluation` shipped in footer; `Experiment 226` (`Walk me through` vs. `Solve it` challenges) **`asked`, unbuilt** | Active retrieval & critique: diagnosing broken data workflows and evaluating screens against heuristics |
| **Sibling Python notebooks (`Dive Deeper`, `Exp 217`, `Validation Lab`)** | `src/dive-deeper.ts`, `widgets/dive-deeper.json`, `scripts/validate-lab-notebooks.mjs`, `../dive-deeper/`, `docs/experiments/94-where-explanation-belongs.md`, `docs/experiments/217-worked-examples-as-python-notebooks.md` | `Validation Lab`: `72` parity notebooks (`78` checks); **`Dive Deeper`: `2` seed notebooks** (`mean-center.ipynb`, `street-network.ipynb`, Oct 2026); `Exp 217`: **`asked`, unbuilt** | Deep conceptual transfer: naming the disciplinary method, running transparent Python on real data, and measuring what assumptions cost |

---

## 2. Six pedagogical strengths rarely seen in analytical software

Evaluated against learning-sciences principles — Cognitive Load Theory (Sweller), Multiple External Representations
(Ainsworth's *DeFT* framework), Productive Failure (Kapur), and Situated Apprentice Learning — Fieldwork does six things
far better than RStudio, Stata, SAS, Excel, QGIS, or KNIME:

1. **Deliberate four-way separation of explanation, operation, and verification ([94-where-explanation-belongs.md](../experiments/94-where-explanation-belongs.md), `widgets/dive-deeper.json`):**
   Most educational tools overload the working canvas with tutorial popups, while professional tools give cryptic docstrings.
   Fieldwork separates *operating a control* (`Manual`), *watching a transformation move rows or geometry* (`Show me how
   it works`), *checking numerical agreement against independent libraries* (`Validation Lab`), and *studying the
   underlying disciplinary method and its assumptions* (`Dive Deeper`). Each surface has its own reader and failure mode,
   preventing extraneous cognitive load during daily field work while keeping conceptual depth one click away in
   `learnBlock()` (`src/dive-deeper.ts:53-66`).
2. **"Productive refusal" as just-in-time methodological feedback (`src/study-design.ts`, `src/diagnostic-accuracy.ts`, `src/rate.ts`):**
   Standard statistical packages compute any syntactically valid command — silently printing a Risk Ratio on a quota
   case-control table, `PPV`/`NPV` under two-gate sampling (`DA1.2`), or a crude rate whose numerator and census
   denominator sit a decade apart. Fieldwork refuses or withholds non-identifiable quantities and states the disciplinary
   reason in plain sentences at the exact moment of configuration, turning methodological guardrails into immediate
   formative feedback.
3. **Coordinated triple representations (`Visual step` ↔ `Row-by-row walkthrough` ↔ `Live SQL`) (`src/table-walkthrough.ts:58-135`, `src/sql-run-tab.ts`):**
   On table transformations, learners step forward and backward (`Back`, `Step`, `Play` — never auto-playing) while rows
   are marked by shape and word (`›`, `✓`, `✕`, `+`, `≡`, `■` — never colour alone) and the exact corresponding SQL lines
   light up below (`.walk-sql-line.is-now`). Even subtle relational semantics such as `willStop` (*matching proceeds row by
   row, yet duplicate keys mean no table will be emitted at the end*, `src/table-walkthrough.ts:110-132`) are made visible,
   and `Run it` executes the generated SQL directly against the step's table.
4. **Authentic public-health corpus with drift-proof manuals (`widgets/examples.json`, `src/app.ts:431-468`):**
   Rather than teaching on contrived 10-row `foo/bar` tables, Fieldwork situates learning inside `21` real investigations
   (1854 Soho & 1855 South London cholera, 1861 Hagelloch measles, 1940 Oswego supper, 2015 Korea MERS, Sierra Leone
   measles, DRC Ebola/measles, Brazil dengue, NYC asthma, HIVDR, Western Cape TB), backed by Playwright-executed build
   manuals that fail CI whenever UI labels or behaviours change.
5. **End-to-end scientific reasoning scaffold, with human authorship preserved (`src/study-design-questions.ts`, `src/notes-ui.ts`, `src/note-plain-language.ts`):**
   By connecting declared study design -> structured limitation prompts -> step-recorded methods facts -> human-written
   interpretation notes (checked locally for plain-language readability and signed by `.fwid` identity, never ghost-written
   by an LLM) -> `Story map` / `Publication`, Fieldwork trains the complete epidemiological argument rather than isolated
   button-pressing.
6. **Accessible-by-design pedagogy (`styles.css:310-363, 2233`, `src/table-walkthrough.ts:70-105, 146`):**
   Every learning surface enforces `>= 14`–`16 px` typography, screen-reader `aria-live="polite"` step narration,
   `.visually-hidden` SQL line markers (`"This step: "`), keyboard focus return, High Contrast theme support, and
   `prefers-reduced-motion: reduce` still-frame stepping.

---

## 3. Eight pedagogical and instructional-design weaknesses (`ped-1` to `ped-8`)

### `ped-1` — The "worked-example ceiling": abundant passive demonstration without faded practice, prediction, or scored troubleshooting
- **Evidence:** Learners can open a completed worked example, watch `#playback-start` (`Play back the build`), read a
  click-by-click `Manual`, or step through `Show me how it works`, or else start from `#blank-canvas`. Meanwhile
  [226-table-operations-as-challenges.md](../experiments/226-table-operations-as-challenges.md) (`Walk me through` vs.
  `Solve it` broken workflows checked against `challenge.json` goals) remains `asked` and unbuilt.
- **Pedagogical impact:** In instructional-design research (Renkl & Atkinson's *worked-example-to-problem-solving fading*;
  Roediger & Karpicke's *retrieval practice*), learners who only inspect finished workflows or follow explicit recipes
  experience an **illusion of competence**: they understand each step while watching, then stall when confronted with a
  messy line list whose keys fail to join or whose dates carry mixed formats.
- **Recommendation:**
  1. Ship **Experiment 226 (`example-table-operations`)** with dual entry modes (`Walk me through` vs. `Solve it`) and
     declarative `challenge.json` goal checking on run receipts.
  2. Add **faded completion workflows** to existing worked examples (e.g., *"Oswego: data loaded and cleaned — complete
     the two-by-two exposure comparison and interpret confounding"*), where the last 1–2 steps are unplaced or unconfigured.
  3. Add optional **"Predict before running"** micro-prompts in `Dive Deeper` notebooks (and challenge mode) before
     revealing how an assumption change shifts a rate or risk ratio.

### `ped-2` — `Show me how it works` stops at data plumbing and geometry, leaving 9 of 10 epidemiological and statistical steps without walkthroughs
- **Evidence:** `openWalkthrough` (`src/table-walkthrough.ts:139`) is wired into `17` widgets: `4` table transforms
  (`append`, `select`, `group`, `relate`), `12` spatial/metric/raster/geoprivacy steps (`bufferPoint`, `measureArea`,
  `clipPolygons`, `joinTable`, `sampleRaster`, `clipPoints`, `summarizePoints`, `hull`, `voronoi`, `isochrone`,
  `meanCenter`, `donut`), and **`1`** surveillance detector (`detect_unusual_counts` in `src/detect-ui.ts:196`).
  (Counted 2026-12-18 by a second reader: `18` and `13` were one too many each — there are 17 exported `*Walkthrough`
  builders, 12 of them in `src/spatial-walkthroughs.ts`. The gap the finding names is unaffected.)
  Zero walkthroughs exist for **`Study design`**, **`Two-by-two table`** (crude vs. Mantel–Haenszel strata vs. McNemar
  matched pairs), **`Rate with a denominator`**, **`Cases by period`**, **`Descriptive statistics`**, **`Regression`**
  (IRLS / absorbed strata / HAC), **`Pool estimates`** (random-effects `τ²` / `I²`), **`Spatial autocorrelation`** (Global
  Moran's *I* vs. LISA permutations), or **`Space-time scan`** (Kulldorff cylinders + Monte Carlo ranking).
- **Pedagogical impact:** Trainees get rich step-by-step visual scaffolding for `Append rows` and `Voronoi`, yet face raw
  parameter dropdowns with no dynamic conceptual walkthrough on the exact biostatistical concepts (Simpson's paradox /
  Mantel–Haenszel pooling, discordant matched pairs in McNemar's test, person-time vs. cumulative incidence, LISA
  permutation reference distributions) that cause the highest conceptual error rates in field epidemiology.
- **Recommendation:** Extend `Walkthrough` (`src/table-walkthrough.ts:58`) to the core epidemiological steps, starting
  with:
  1. **`Two-by-two table`**: a 6-step walk showing how `a, b, c, d` cells form risk/odds ratios, how stratifying splits
     one confounded table into stratum tables weighted by Mantel–Haenszel weights, and why McNemar's matched walk counts
     only discordant pairs (`b` vs. `c`).
  2. **`Rate with a denominator`**: numerator aggregation -> denominator matching -> multiplier scaling (`per 10,000`) ->
     exact/Wilson interval bounds.
  3. **`Spatial autocorrelation` / `Space-time scan`**: observed local statistic -> shuffling values across neighbours ->
     ranking the observed cluster against simulated draws.

### `ped-3` — Transfer gap between `"Made-up example"` walkthroughs and what just happened on the learner's own data
- **Evidence:** Every `Walkthrough` renders `<p class="walk-made-up">Made-up example</p>` (`src/table-walkthrough.ts:80,120,133`)
  built from static 3–5 row fixtures (`Alpha`, `St. Ann`, etc.), even when the practitioner's step is already wired to a
  live table that just failed or dropped rows.
- **Pedagogical impact:** A learner sees *in principle* how duplicate right-hand keys stop `Relate a column`, yet still
  struggles to connect that toy example to row `147` and row `312` of their own `1,800`-row clinic register.
- **Recommendation:** Keep `"Made-up example"` as the default (zero PII risk, always available before data is wired), and
  add a second toggle inside `openWalkthrough` when live input tables are connected: **`Show on 5 rows from this step`**,
  deterministically sampling 3–5 illustrative rows from the connected inputs (prioritizing matched + unmatched + colliding
  keys when a refusal or drop occurred).

### `ped-4` — `Play back the build` narrates *port mechanics* rather than *investigative reasoning*
- **Evidence:** `#playback-reason` (`src/app.ts:458`, powered by `revealReason` in `src/reveal-playback.ts`) auto-generates
  topological port explanations (which output kind unlocked the next step), rather than why the analyst chose that step to
  answer the epidemiological question.
- **Pedagogical impact:** Learners see *how* the graph was wired syntactically, missing the *scientific rationale* (e.g.,
  *"Why did Snow switch from Voronoi pump territories on Euclidean distance to walking distance along Soho's street
  network?"* or *"Why filter to confirmed + probable cases before computing the epidemic curve?"*).
- **Recommendation:** Allow worked examples (or their accompanying manual metadata) to attach an optional one-sentence
  author's **`why`** annotation per step in playback, displayed alongside the port-unlock mechanic in `#playback-bar`.

### `ped-5` — Flat `21`-example gallery with no curriculum ladder, prerequisites, or FETP competency tags
- **Evidence:** `Project -> Worked examples` (`index.html:42`, `widgets/examples.json`) lists `21` worked examples as a
  flat catalog without difficulty tiers, estimated completion time, domain tracks, or prerequisite relationships.
- **Pedagogical impact:** A first-day FETP Frontline trainee can open `NYC asthma conditional Poisson + 14-lag HAC` or
  `Western Cape TB genomic transmission` before `1940 Oswego church supper`, hitting steep domain and statistical complexity
  before mastering basic line-list filtering, epi curves, and 2×2 tables.
- **Recommendation:** Add lightweight structured metadata to `widgets/examples.json` — **`tier`** (`Foundational`,
  `Intermediate`, `Advanced`), **`track`** (`Outbreak investigation`, `Surveillance & rates`, `Spatial access & environment`,
  `Evidence synthesis`, `Genomic epidemiology`), **`durationMinutes`**, and **`competencies`** — and allow grouping or
  filtering the Worked Examples tab by learning track.

### `ped-6` — Four maintenance debts in the deferred *Dive Deeper* layer (Pages never enabled, markdown serialized without newlines, unpinned commit check, no browser-kernel CI)
- **The two lessons are not a shortfall.** *Dive Deeper* is **deliberately deferred**, not stalled: the practitioner took
  it out of the lab on 2026-11-26 because *"it is pedagogy, in its own repository, and waits until the widgets are mature
  enough to teach from"* — stated in `widgets/dive-deeper.json`'s own `legacyNote`, and repeated by
  `validate-lab-notebooks.mjs`, which prints its count as "deferred lesson(s)". `2` lessons against `65` widgets is the
  recorded decision, so it is not a finding and nothing here asks for more lessons. *(Reframed 2026-12-18 by a second
  reader; the first draft read the state without the reason and called the layer "stalled and drifting".)* What follows
  are four debts that will cost something whenever the layer is picked up, and that can be cleared without authoring a
  single lesson.
- **Evidence:**
  1. **The lesson link is broken — but not because of the organisation.** `widgets/dive-deeper.json`'s
     `repository.site` (`https://digital-twin-ph.github.io/dive-deeper/lab/index.html?path=`) returns **404**, so a
     practitioner following a lesson link today reaches nothing. The cause is that **GitHub Pages was never enabled** for
     the repository: it has no Pages site (`GET repos/digital-twin-ph/dive-deeper/pages` → 404), and the only two Pages
     workflow runs, both on 2026-10-20, **failed at the deploy step** with *"Ensure GitHub Pages has been enabled"*. The
     notebooks built and the artifact was produced; only the deployment failed. Enabling Pages in the repository's
     settings and re-running the workflow is the whole fix, and it is the practitioner's to make, not a code change.
     - *Corrected 2026-12-18 by a second reader.* The first draft called the address "stale since Fieldwork moved to
       `fieldwork-app` on 2026-11-27" and asked for both fields to be repointed. **That would have broken a correct
       link.** `digital-twin-ph/dive-deeper` exists and is **not archived**; `fieldwork-app/dive-deeper` does not exist
       at all. Only Fieldwork itself and `validation-lab` moved to `fieldwork-app` — `dive-deeper`,
       `fieldwork-ontology`, `census-tables`, `boundaries` and the `example-*` repositories are siblings and stay where
       they are. `repository.url` is right as written; do not change it.
  2. Every Markdown line in **both** notebooks is serialized without a trailing `\n`, collapsing headings and bulleted
     learning objectives into one unformatted paragraph in JupyterLite: `112` of `112` non-final markdown lines in
     `mean-center.ipynb`, and `12` of the `13` lines of `street-network.ipynb`'s first cell. *(The first draft named only
     `street-network.ipynb`; measured across both on 2026-12-18.)* `street-network.ipynb`'s prose also predates
     `network_input` `0.16+` chain simplification and carries no widget version stamp.
  3. `scripts/validate-lab-notebooks.mjs:113-133` checks `existsSync('../dive-deeper/content/...')` on the local working
     tree rather than verifying `widgets/dive-deeper.json`'s `repository.commit` via `git cat-file` (unlike `parity.json`
     at lines `55-90`), and rejects any `.ipynb` not mapped to a widget (blocking a `00-start-here.ipynb` syllabus index).
  4. `../dive-deeper/.github/workflows/pages.yml` runs `scripts/run_notebooks.py` under CPython `3.12` (`requirements-checks.txt`
     holds only `nbformat`, `nbclient`, `ipykernel`, `numpy`, `pyproj`) without testing execution inside the built
     JupyterLite/Pyodide browser bundle (`_output`), despite `run_notebooks.py:16-19` noting that passing CPython is
     *"necessary and not sufficient"*.
- **Recommendation:** Remediate all four debts in **Step 0 of the first Dive Deeper spike** (detailed in Section 4 below)
  before authoring new notebooks. Debt 1 is worth clearing now, independently of the spike, but in the repository's
  settings rather than in this one: enable Pages for `digital-twin-ph/dive-deeper` and re-run its workflow. Nothing in
  `widgets/dive-deeper.json` needs editing. On debt 3, verify the pin — read `repository.commit` with `git cat-file` as
  `parity.json` does — but **report the lesson's age rather than failing on it**: a check that goes red because a notebook
  has not been touched in *n* days would gate emergence on dates, which this project does not do.

### `ped-7` — "Silent legal traps" succeed with `✓ Done` without prompting novice reflection
- **Evidence:** Fieldwork's refusals catch *illegal* operations (duplicate right-hand join keys in `Relate`, missing CRS,
  unlicensed `RR` on case-control designs). However, *syntactically valid* epidemiological traps — an area join that
  silently leaves `31.8%` of population unmatched, multi-exposure `Two-by-two` / `fitEachExposure` screening across `15`
  items at unadjusted `p < 0.05`, or filtering `lab_status = 'POS'` while silently treating `'PEND'` and blank cells as
  uninfected — complete with `✓ Done`.
- **Recommendation:** Surface non-blocking **methodological reflection cues** (distinct from error alerts) in the Inspector
  and `Notes` methods outline whenever high-drop joins (`> 10%` unmatched rows/population), multi-exposure screens (`>= 5`
  tests), or unmapped third-state codes (`PEND`/`UNK`) occur, linking directly to the relevant `Dive Deeper` lesson.

### `ped-8` — Missing offline trainer / cohort workshop packaging
- **Evidence:** Fieldwork runs 100% offline in the browser and includes `Lab evaluation` (`src/lab-evaluation-ui.ts`), yet
  an FETP instructor running a 30-trainee classroom without reliable Wi-Fi has no built-in way to hand out a locked
  **exercise project** (starter data + partial/broken canvas + briefing questions in `Notes` + local self-check goals) or
  pre-bundle offline *Dive Deeper* HTML/JupyterLite lessons alongside Fieldwork.
- **Recommendation:** Allow `challenge.json` (Experiment 226) to travel inside standard `.json.gz` project backups so any
  instructor can author and distribute offline exercise packs without writing TypeScript, and publish a downloadable
  offline ZIP artifact from `dive-deeper`'s GitHub Pages build (`jupyterlite-offline.zip`) that instructors can serve from
  a local USB stick or LAN laptop (`python3 -m http.server`).

---

## 4. How to approach the first spike of *Dive Deeper* notebooks (`dd-1` to `dd-5`)

Now that Fieldwork's core table, epidemiological, and spatial widgets have stabilized (and `As SQL` + `Study design`
guardrails are in place), Fieldwork is ready for its **first deliberate spike of *Dive Deeper* notebooks**. The spike
should prove the authoring workflow, validator gates, and pedagogical effectiveness on **three high-leverage lessons**
before scaling to a larger curriculum.

### `dd-1` — Hold the boundary between the three notebook genres
Every notebook in the Fieldwork ecosystem must answer to exactly one contract:

| Repository / location | Reader | Question answered | Must NEVER contain |
| --- | --- | --- | --- |
| **`fieldwork-app/validation-lab`** | Technical reviewer / CI | *Does widget `X` at version `V` agree with R / SciPy / statsmodels within tolerance `ε`?* | Pedagogical tutorials or unpinned prose that invalidates release digests when edited |
| **`example-*/notebooks/`** ([Exp 217](../experiments/217-worked-examples-as-python-notebooks.md)) | Case-study learner | *How does one complete outbreak investigation unfold end-to-end in Python, matching the worked example's conclusions?* | Generic cross-example widget documentation |
| **`digital-twin-ph/dive-deeper`** (`widgets/dive-deeper.json`) | Method learner / FETP trainee | *What is this widget's method called in the discipline, how does it work in ~15 lines of Python on real data, and **what does varying its inherited assumption cost as a number**?* | Fieldwork UI button tutorials (that is `Manual`'s job) or claims that Fieldwork itself is verified (that is the Lab's job) |

### `dd-2` — Step 0 ("Day 0" hygiene before writing new lessons, 1 small PR per repo)
1. **Publish the site:** enable GitHub Pages for `digital-twin-ph/dive-deeper` and re-run its `Pages` workflow, so that
   `widgets/dive-deeper.json`'s `repository.site` resolves instead of returning 404. *(Revised 2026-12-18: this step
   first read "move or mirror to `fieldwork-app/dive-deeper`, updating `widgets/dive-deeper.json`". Whether to move the
   repository is a separate question for the practitioner and is not needed to fix the link; the address recorded today
   is correct, and `fieldwork-app/dive-deeper` does not exist.)*
2. **Repair both existing seed notebooks:**
   - Fix the missing `\n` line breaks in **both** `mean-center.ipynb` (`112` of `112` non-final markdown lines) and
     `street-network.ipynb`, and update the latter's prose to match `network_input` `0.16+` chain collapsing and
     road-source options.
   - Add a uniform metadata header (`Widget(s)`, `Widget release`, `Dataset & licence`, `FETP competency`, `Estimated time`)
     to both `mean-center.ipynb` and `street-network.ipynb`.
3. **Harden `validate:lab-notebooks` (`scripts/validate-lab-notebooks.mjs`) and `dive-deeper` CI:**
   - Verify every notebook in `widgets/dive-deeper.json` at `repository.commit` via `git cat-file -e` (matching `parity.json`),
     support **many-to-many widget links** (so one lesson on relational joins can appear in `learnBlock()` on both
     `relate_table` and `join_table_to_area`), and allow an optional `pathways` array in `widgets/dive-deeper.json` for a
     `00-fetp-informatics-path.ipynb` syllabus index.
   - Add `scripts/validate_lessons.py` in `dive-deeper` enforcing the six obligations from `dive-deeper/README.md:21-36`
     (stated single-verb objectives, disciplinary terms, executed code on real data, varied assumption producing a numeric
     delta, outward disciplinary citations, and *"What this does not establish"*), checking collapsed single-line Markdown
     cells, and verifying that every file in `content/data/` has a matching `NOTICE*.txt`.
   - Add a lightweight **Playwright Pyodide smoke step** against `_output` in `dive-deeper/.github/workflows/pages.yml`
     alongside `run_notebooks.py` (CPython), plus publish `_output` as a downloadable offline workshop artifact.
4. **Keep JupyterLite `0.8.6` (Pyodide) for Spike 1:** It is already deployed in `dive-deeper`, runs 100% client-side with
   zero server telemetry, caches in the browser for intermittent field connectivity, and allows learners to upload a local
   CSV exported from Fieldwork into the in-browser virtual filesystem without transmitting PII.

### `dd-3` — Build a 3-notebook vertical slice on mature widgets and 100% redistributable datasets
Drawing directly on the FETP informatics queue ([fetp-informatics-training-2026-12-01.md](../research/fetp-informatics-training-2026-12-01.md#L49-L63))
while selecting **fully redistributable public-domain / CC0 datasets** already in Fieldwork's worked examples (avoiding
unredistributed external fetches in Spike 1), the first spike should ship **three connected lessons** spanning time,
relational linkage/denominators, and confounding:

| Spike 1 Notebook | Linked Mature Widget(s) | Redistributable Dataset (`content/data/` + `NOTICE.txt`) | Inherited Assumption Varied → Cost Shown as a Number | FETP Competency |
| --- | --- | --- | --- | --- |
| **1. `missing-dates-and-epi-curve.ipynb`** | `case_series` (`Cases by period`) | **1940 Oswego church supper** (`46` ill, `2` missing onset times) + **1861 Hagelloch measles** (`188` cases) | Drop missing onset vs. substitute report/notification date vs. change bin width (`1 h` vs. `3 h`; `1 d` vs. `7 d`) → shift in epidemic peak timing, completeness, and median incubation | Surveillance data quality, missingness & epidemic curves (`u03-n07`, `u08`) |
| **2. `joins-and-denominators.ipynb`** | `relate_table`, `join_table_to_area`, `rate` | **1855 South London cholera** sub-districts (`experiment 146`) | Inner vs. left join, duplicate keys (`1→N` row inflation), and unmatched boundary names → kept population drops to **`68.2%`** and cholera mortality rate shifts **`3.109 → 2.787` per 1,000** | Relational linkage, SQL join semantics & denominator bias (`u04`, `u10`, `u12`, `u13`) |
| **3. `confounding-and-stratified-2x2.ipynb`** | `two_by_two`, `study_design` | **1940 Oswego church supper** (vanilla × chocolate ice cream) | Crude RR (`5.57`) vs. Mantel–Haenszel stratified RR & Woolf test; full cohort RR vs. simulated 1:1 case-control quota sample (showing numerically why `Study design` withholds RR and keeps OR) | Analytical outbreak epidemiology, confounding & estimand identifiability |

### `dd-4` — Authoring process (Markdown-first human review) and 8-part lesson anatomy
Following `Experiment 217` (`docs/experiments/217-worked-examples-as-python-notebooks.md:36-41`) and repository process
rules:
1. **Prose drafted as Markdown first, reviewed by the practitioner:** Draft each lesson's prose, equations, prediction
   prompts, and judgement checks in a reviewable `.md` draft before assembling `.ipynb` JSON cells.
2. **Consistent 8-part notebook spine (~12–15 minutes per notebook, low-vision accessible):**
   - **Part 1 · Header & single-verb learning objectives:** Widget(s) + version stamp, dataset licence line, and 2–3
     single-verb objectives (*Diagnose*, *Compare*, *Justify*).
   - **Part 2 · The operation in the discipline's terms:** Name the concept as epidemiology, relational algebra, or
     spatial statistics names it (citing Rothman, Greenland, Szklo & Nieto, Codd, or Groseclose), never Fieldwork's own UI
     vocabulary alone.
   - **Part 3 · Predict before running:** A 2-sentence conceptual prediction question before the sensitivity code runs.
   - **Part 4 · Baseline calculation in ~15 lines of transparent Python:** Clean `pandas` / `numpy` / `scipy` code (with
     `pyodide_js` package pre-load cell) reproducing the exact baseline number Fieldwork's worked example produces.
   - **Part 5 · Vary the assumption & show the cost as a number:** Re-run with the altered assumption (substitution,
     unmatched drop, unstratified pooling, case-control quota), print a crisp comparison table, and plot a `>= 14 px`-labelled,
     colourblind-safe matplotlib figure with direct text annotations.
   - **Part 6 · Pause & Judge (FETP sitrep check):** Present a 2-sentence draft outbreak briefing claim; ask the learner
     what the data do and do not support, verified by an explicit cell whose expected values are computed dynamically from
     the data (never hardcoded magic strings).
   - **Part 7 · What this does not establish + "Try it on your own CSV":** Explicit methodological boundaries, followed by
     an optional cell reading a user-dropped CSV exported from Fieldwork (`Table -> Download CSV`) inside Pyodide's local
     browser filesystem (zero network upload).
   - **Part 8 · Outward references & Fieldwork bridge:** Peer-reviewed citations, connected *Dive Deeper* lessons, and a
     direct link back to the matching Fieldwork worked example.

### `dd-5` — How to evaluate Spike 1 before scaling to Phase 2
Per `Experiment 94` (*"that a notebook teaches is not established until observed"*), treat Spike 1 as an empirical test
before writing lessons 4–12:
- **Pass criteria for Spike 1:**
  1. All 5 notebooks (`2` repaired seeds + `3` new FETP lessons) pass `validate_lessons.py`, CPython `run_notebooks.py`,
     Playwright Pyodide browser execution, and Fieldwork's `validate:lab-notebooks` at the pinned commit.
  2. **Learner observation:** A practitioner or FETP trainee who runs the matching Fieldwork workflow (`Oswego` or `South
     London`) and then clicks `⚗ Dive deeper` from the Inspector can: (a) state in their own words what assumption the
     widget made, (b) cite the numerical shift when that assumption changed, and (c) complete the notebook in `<= 15`
     minutes without getting lost between JupyterLite and Fieldwork.

---

## 5. Prioritized pedagogical roadmap

| Priority & ID | Layer | Pedagogical gap | Concrete action | Verification / learning check |
| --- | --- | --- | --- | --- |
| **1 · `ped-6` & `dd-2`** | `dive-deeper` & Fieldwork gate | Pages never enabled, so every lesson link 404s; markdown serialized without newlines in both notebooks; disk-only validator; CPython-only CI | Enable Pages on `digital-twin-ph/dive-deeper`; fix the newlines in both notebooks; add `git cat-file` pin check + multi-widget links to `validate-lab-notebooks.mjs`; add `validate_lessons.py` + Playwright Pyodide CI smoke check | `validate:lab-notebooks` + `dive-deeper` CI green in both CPython & Pyodide |
| **2 · `dd-3`, `dd-4`, `dd-5`** | `dive-deeper` Spike 1 | Zero FETP epidemiology/table lessons in `Dive Deeper` | Draft prose in Markdown for human review, then ship 3 Spike 1 notebooks (`missing-dates-and-epi-curve`, `joins-and-denominators`, `confounding-and-stratified-2x2`) + offline ZIP artifact | All 8 spine sections verified; `<= 15 min` learner observation pass |
| **3 · `ped-2`** | Fieldwork `Configure…` | `9` of `10` epi/biostatistics widgets lack `Show me how it works` walkthroughs | Build interactive walkthroughs for `Two-by-two table` (crude, MH strata, McNemar pairs), `Rate`, and `Spatial autocorrelation` / `Space-time scan` | Screen-reader & visual walkthrough browser tests (`>= 14 px`, non-colour cues) |
| **4 · `ped-1` & `ped-8`** | Fieldwork Challenges | Passive worked-example viewing ceiling; no offline cohort exercise packs | Build Experiment 226 (`example-table-operations` with `Walk me through` vs. `Solve it` & portable `challenge.json` goal checker) + faded completion workflows | Dual CI gate: unfixed workflow meets `0` goals; manual play meets `100%` |
| **5 · `ped-5` & `ped-4`** | Worked Examples & Playback | Flat `21`-example list; `#playback-reason` states port types only | Add `tier`, `track`, `durationMinutes`, and `competencies` metadata to `widgets/examples.json`; support per-step epidemiological `why` lines in `#playback-bar` | Track/tier filtering on `Project -> Worked examples` |
| **6 · `ped-3` & `ped-7`** | Walkthroughs & Inspector | Toy-only walkthrough tables; silent legal traps (`>10%` join drop, `15`-exposure screen, `PEND` lab codes) pass quietly | Add optional `"Show on 5 rows from this step"` slice in `openWalkthrough`; surface non-blocking methodological reflection cues linking to `Dive Deeper` | Unit + browser tests on high-drop joins and multi-exposure screens |
