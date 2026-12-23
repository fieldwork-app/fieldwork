# Data science & data engineering audit of Fieldwork: tabular architecture, DAG execution, EDA, modeling, and interoperability

_Created 2026-12-18 · Updated 2026-12-23_

**Status:** an audit, not a disposition. Nothing is built, gated, renamed, or scheduled by this document. Every tabular
structure, file parser, storage adapter, DAG executor, SQL runtime, feature-engineering compiler, chart encoding, graph
measure, and regression kernel cited below was inspected directly in `src/`, `kernel/src/`, `index.html`, and existing
audits on 2026-12-18. Any numeric threshold, row or byte ceiling, or parameter default mentioned in a recommendation
requires a practitioner decision and an empirical measurement before adoption.

The practitioner, 2026-12-18: *"Pretend you are a data science expert. Can you do the same audit and write it up under
docs/audit?"*

---

## 1. Scope: evaluating Fieldwork across the 10-stage data science and data engineering lifecycle

Where [statistical_rigor_audit.md](statistical_rigor_audit.md) audited inferential variance formulas and Validation Lab
oracles, [gis_audit.md](gis_audit.md) audited geodesy and spatial topology, and
[field_epidemiology_audit.md](field_epidemiology_audit.md) audited outbreak response and IDSR surveillance workflows, a
**data scientist and data engineer** evaluates an analytical workbench on a different set of axes: **in-memory columnar vs.
row-object representation, DAG memoization and off-thread concurrency, ingestion/export format coverage, relational and
reshaping algebra, feature-engineering expressiveness, exploratory distribution and correlation diagnostics, supervised
model validation and out-of-sample scoring, unsupervised learning and graph/temporal analytics, and code/notebook
interoperability**.

| Data-science lifecycle stage | Primary Fieldwork steps & modules inspected | Runtime substrate |
| --- | --- | --- |
| **1. Data ingestion, formats & connectors** | `Tabular data` (`src/data-table-ui.ts`, `src/input-data.ts`, `src/xlsx.ts`, `src/stata.ts`, `src/psmsl-records.ts`, `src/remote-table.ts`, `src/dhis2-source.ts`) | Main-thread TypeScript binary/text readers + `fflate` |
| **2. In-memory frame, schema & semantics** | `DataTable` (`src/data-table.ts`), `src/column-metadata.ts`, `src/reference-period.ts` | Melted row-object array (`rows: {key, value}[]`) |
| **3. Data profiling, quality & record editing** | `Data quality` (`src/column-profile.ts`, `src/data-quality-ui.ts`), `Edit records` (`src/edit-records-ui.ts`, `src/cell-edits.ts`) | Main-thread single-column profiler + cell-edit log |
| **4. Relational wrangling, reshaping & linkage** | `Select rows by value` (`src/select-rows.ts`), `Total within groups` (`src/group-table.ts`), `Relate a column` (`src/relate-table.ts`), `Append rows` (`src/append-rows.ts`), `One row per value` (`src/one-row-per-value.ts`), `Query tables with SQL` (`src/query-tables.ts`), `Deduplicate records` (`src/deduplicate-table.ts`) | TypeScript + `sql.js 1.14.1` (SQLite WASM) |
| **5. Feature engineering, rules & text/NLP** | `Apply ruleset` (`src/authored-rules.ts`, `src/authored-application.ts`), `Map a column’s terms to a vocabulary` (`src/vocabulary-map.ts`), `Find literature` / `Appraise works` | Direct TypeScript evaluator + `EYE-JS` N3 worker |
| **6. DAG execution, caching & persistence** | `executeWorkflow` & `planOf` (`src/core.ts`), `src/step-runners.ts`, `src/payload-store.ts`, `src/kept-runs.ts` | Topological main-thread runner + IndexedDB stores |
| **7. Exploratory Data Analysis (EDA) & visuals** | `Descriptive statistics` (`src/descriptive-statistics.ts`), `Chart` (`src/chart-output.ts`, `src/chart-vega.ts`, `src/chart-points.ts`) | TypeScript summaries + Vega-Lite / HTML renderers |
| **8. Supervised modeling, diagnostics & scoring** | `Regression` (`src/regression.ts`, `src/regression-sample.ts`, `kernel/src/glm.rs`), `Study design` (`src/study-design.ts`) | Rust WebAssembly IRLS (`linear`, `logistic`, `poisson`) |
| **9. Unsupervised, graph & temporal analytics** | `Shape as a network` (`src/network-shape.ts`, `kernel/src/graph.rs`), `Street network` (`src/network-measures.ts`), `Detect unusual counts` (`src/aberration.ts`, `kernel/src/surveillance.rs`), `Genetic distance` (`kernel/src/genetic_distance.rs`) | Rust WebAssembly graph, aberration & sequence kernels |
| **10. Lineage (`PROV-O`), export & code handoff** | `Table` (`src/table-output.ts`, `src/table-output-ui.ts`), `Publication` (`src/publication.ts`), `As SQL` (`src/sql-equivalent.ts`), `Dive Deeper` (`src/dive-deeper.ts`), `src/figure-export.ts` | RDF/N3 receipts, SVG/PNG figure export, annex ZIP |

---

## 2. Eight data-science and engineering strengths that surpass typical data-frame notebooks

A data scientist accustomed to `pandas`, `polars`, R `tidyverse`, DuckDB, KNIME, or Observable would immediately notice
eight engineering choices where Fieldwork eliminates silent data bugs that plague notebook pipelines:

1. **First-class semantic metadata on data frames — units, reference periods, record nouns, and missing-vs-empty separation (`src/data-table.ts:44-120, 127-183`, `src/column-profile.ts:25-35`):**
   Standard data frames drop measurement units, temporal coverage periods, and entity nouns (`record: { one, many }`), and
   collapse absent fields (`undefined`) and blank cells (`''` / `null`) into a single `NaN`/`NA`. `DataTable` carries
   `unit`, `period`/`periods`, `numericKeys` (each mapped to its confirmed unit, refusing silent cross-unit coercion such
   as `"3 hours"` in a `"days"` column, `src/data-table.ts:127-145, 171-183`), `columns` provenance (`'practitioner' |
   'dictionary' | 'file'`), and distinct `missing` vs. `empty` counts (`src/column-profile.ts:28-34`).
2. **Non-coercive, digest-addressed binary and text ingestion (`src/data-table.ts:26-43, 276-286`, `src/xlsx.ts:57-90`, `src/stata.ts:27-65`, `src/remote-table.ts:10-20, 95-105`):**
   Instead of refusing dirty files at upload or silently coercing unparseable cells to `0`/`NaN`, Fieldwork loads the table
   and emits structured row-indexed `TableFinding` records (`repeated-key`, `missing-key`, `unreadable-value`,
   `trimmed-value`, `named-column`, `not-utf8`). Its zero-dependency `.xlsx` reader handles 1900/1904 epochs (including
   Excel's non-existent 29 Feb 1900 serial `60`, `src/xlsx.ts:55-64`) and `[h]:mm` durations (`lines 33-50`); its Stata
   `.dta` reader parses formats `113`–`115` and `117`–`119` including `strL` long strings and `.a`–`.z` extended missings
   (`src/stata.ts:21-65, 137-152`); and `RemoteTableSource` stores SHA-256 specs rather than redistributing restricted data,
   caching verified bytes once per device (`src/remote-table.ts:10-20, 95-105`).
3. **Null-honest group aggregation and explicit join-loss accounting (`src/group-table.ts:48-53, 76-105`, `src/relate-table.ts:25-32, 73-104`):**
   In `pandas`, `df.groupby("g")["x"].sum()` silently returns `0.0` for all-`NaN` groups and treats partial missingness as
   zero contribution; in SQL/notebooks, a `JOIN` silently drops unmatched left rows or duplicates rows when a right-hand
   key is unexpectedly non-unique. `Total within groups` returns `null` for any group containing an empty cell unless
   `excludeMissing: true` is explicitly declared and recorded in caveats (`src/group-table.ts:76-105`), while `Relate`
   refuses ambiguous right-hand keys unless `several: 'each'` is chosen (`src/relate-table.ts:73-76`), supports shifted
   date-to-period interval joins (`within` + `shiftDays`, `lines 89-95, 123-140`), and accounts for unmatched left keys by
   name.
4. **Human-in-the-loop entity resolution and offline-deterministic vocabulary linking (`src/deduplicate-table.ts:41-120`, `src/vocabulary-map.ts:1-120`):**
   `Deduplicate records` combines blocking (exact or case/punctuation-folded) with Jaro–Winkler similarity while refusing
   to treat blank-on-both-sides as agreement (`src/deduplicate-table.ts:83-112`). `Map a column’s terms to a vocabulary`
   resolves Wikidata QIDs and NLM MeSH descriptors (`P486`) interactively inside `Configure…` and pins the human decision
   with `decidedAt` and `ofCandidates`, so workflow runs execute deterministically offline without live API calls or silent
   top-hit mislinks (`src/vocabulary-map.ts:3-18, 86-120`).
5. **Polyglot zero-install browser compute stack (`kernel/src/glm.rs`, `kernel/src/graph.rs`, `src/query-tables.ts:75-119`, `src/authored-rules.ts:13-64`):**
   Fieldwork combines TypeScript relational transforms, a custom `no_std`-friendly Rust WebAssembly numerical/spatial/graph
   kernel (`27` modules in `kernel/src/`), transactional read-only SQLite in WASM (`sql.js 1.14.1` with `PRAGMA query_only
   = ON` and single-transaction bulk loading measured at `27 ms` for `50,000` rows, `src/query-tables.ts:22, 82-96`), and
   DNF-compiled N3 rulesets (`EYE-JS`).
6. **R-exact design matrices (`model.matrix` + Cox–de Boor `bs()` splines) and batch lag/exposure sweeps (`src/regression.ts:85-113, 453-521`, `kernel/src/glm.rs:11-28`):**
   `Regression` matches R's treatment coding and Type-7 quantile B-spline knots (`splines::bs`), absorbs high-dimensional
   Poisson fixed-effect strata via conditional likelihood (`250,000` rows in `~2 s`, `kernel/src/glm.rs:11-21`), detects
   separated categorical levels instead of printing $10^8$ ratios (`src/regression.ts:54-56`), and sweeps multi-column/lag
   exposures into tidy interval tables (`fitEachExposureStepwise`, `lines 460-521`).
7. **Row-level interactive EDA marks with colour-blind-safe palettes and 300-DPI export (`src/chart-points.ts:1-75`, `src/figure-export.ts:17-63`):**
   Alongside aggregated bar, line, pyramid, stacked, small-multiple panel, and forest/lag charts (`src/chart-vega.ts:126-138`),
   `Chart` renders up to `250,000` row marks across `dots`, median-ordered `strip`, `heatmap` (`oneAtATime` slicer), `xy`
   (paired measures or numeric columns), and percentile `band` ribbons using ColorBrewer / Viridis-family ramps.
8. **Cryptographic W3C `PROV-O` / `DCAT` receipts and reference-deduplicated IndexedDB run snapshots (`src/data-table.ts:459-510`, `src/kept-runs.ts:38-120`, `src/payload-store.ts:55-64, 118-140`):**
   Every step records machine-verifiable provenance (`fw:sourceDigest`, `fw:readAs`, `fw:measureRenaming`, `receipt.query`),
   waits on `IDBTransaction.oncomplete` rather than `IDBRequest.onsuccess` to catch quota rollbacks (`src/payload-store.ts:55-64`),
   and splits large `WorkflowRun` graphs across IndexedDB parts (`splitRun`, `src/kept-runs.ts:43-69`) to avoid Chromium's
   `133 MB` single-value structured-clone ceiling.

---

## 3. Ten data-science and data-engineering gaps and vulnerabilities (`ds-1` to `ds-10`)

### `ds-1` — Melted object-per-cell `DataTable` memory representation: $N \times K$ heap explosion, repeated un-melting, and premature refusal of wide feature tables
- **Evidence:**
  - `DataTable` (`src/data-table.ts:118`) stores every table physically as an array of JavaScript objects:
    `rows: { key: Record<string, string>; value: number | null }[]`.
  - When `wideDataTable` (`src/data-table.ts:332-424`) reads a wide table of $N$ subject records and $K$ numeric columns, it
    **melts** it into $N \times K$ row objects (`lines 389-415`), cloning the subject's `key: Record<string, string>` map
    $K$ times and enforcing `melted > MAX_TABLE_ROWS` (`250,000`, `src/data-table.ts:16, 389-393`).
  - Because most analytical steps actually operate on one record per subject, downstream modules — `wideRecords()`
    (`src/data-table.ts:538-558`), `sqlRowsOf` (`src/query-tables.ts:85`), `deduplicateTable`
    (`src/deduplicate-table.ts:47-54`), `describeTable` (`src/descriptive-statistics.ts:80-85`), `authoredSubjects`
    (`src/authored-application.ts:47`), and `rowsWithResiduals` (`src/regression.ts:574-597`) — repeatedly **un-melt**
    `rows` back into `WideRecord[]` maps and **re-melt** them on output.
- **Data-science impact:** A modest `25,000`-record × `15`-numeric-feature dataset (`375,000` melted values) is **refused
  at import** (`"25,000 rows across 15 value columns is 375,000 values, and tabular input supports at most 250,000"`,
  `src/data-table.ts:390-392`), even though `25,000 × 15` `Float64Array` values occupy `3.0 MB` in columnar memory. Near
  the `250,000`-row boundary, allocating hundreds of thousands of short-lived JS objects per step drives garbage-collection
  churn and tab memory pressure (`src/data-table.ts:12-15`).
- **Recommendation:** Decouple `DataTable`'s semantic tidy/wide contract from its physical layout by storing columns in
  compact columnar buffers (dictionary-encoded UTF-8 string columns + `Float64Array` numeric columns + validity bitsets, or
  Apache Arrow IPC buffers) behind zero-copy row/record views. Any change to `MAX_TABLE_ROWS` or cell limits requires an
  empirical browser measurement across Chromium and WebKit and a practitioner decision.

### `ds-2` — Whole-DAG main-thread re-execution on downstream edits and eager boot-time hydration of all IndexedDB payloads
- **Evidence:**
  - **Eager full-store hydration at boot:** `loadPayloads()` (`src/payload-store.ts:81-96`) calls `store.getAllKeys()` and
    `store.getAll()` (`line 94`) during startup, assembling and holding **every saved payload across all projects on the
    device** inside the in-memory `memory` `Map` (`lines 29, 95`), while `cachedPayloads()` (`line 50`) materializes
    `Object.fromEntries(memory)`.
  - **All-or-nothing run caching (no per-step DAG memoization):** `keptRun` (`src/kept-runs.ts:38-41, 111-120`) caches only
    the complete `WorkflowRun` under a whole-workflow `runFingerprint(w)`. Editing a single leaf or tail step (for example,
    changing a `Chart` facet, adding a `Regression` covariate, or adjusting a `Table` filter at step 9 of a 10-step DAG)
    invalidates `runFingerprint(w)` and causes `executeWorkflow` (`src/core.ts:1558-1665`) to re-execute every upstream
    step in `planOf(workflow)` (`src/core.ts:1385-1426`) from scratch (aside from `keptByNetwork`'s single-slot cache for
    one `Network`, `src/network-measures.ts:37-48`).
  - **Main-thread tabular & GLM execution:** Although Fieldwork uses `8` Web Workers for street routing, raster/NetCDF
    sampling, OSM areas, SHA-256, `space_time_scan`, and `EYE-JS` reasoning, **zero tabular parsing, relational wrangling,
    `sql.js` queries, or `glm.rs` IRLS fits run in a Web Worker** (`src/run-tables.ts:229-245`, `src/regression.ts:458-465`),
    yielding to the browser UI only *between* steps via `breathe()` (`src/core.ts:1630, 1664`).
- **Data-science impact:** Exploratory data science is an iterative loop concentrated at the downstream end of a pipeline;
  re-running expensive upstream joins, deduplications, or multi-table SQL transforms on the main UI thread on every tail
  tweak slows iteration, and loading all projects' payloads at boot scales startup RAM with cumulative device history rather
  than the active workflow.
- **Recommendation:**
  1. Load `payload-store.ts` entries lazily by `dataRef` digest when hydrating the active project/workflow, keeping only a
     lightweight digest manifest at boot.
  2. Add content-addressed **per-step memoization** keyed by `(node.type, canonicalParams, upstreamDigests, build)` so
     unchanged upstream subgraphs reuse cached outputs and receipts during interactive editing.
  3. Offload tabular parsers (`parseCSV`, `readXlsx`, `readStata`), `sql.js` (`queryTables`), and `glm.rs` fits to a
     dedicated tabular/modeling Web Worker.

### `ds-3` — File-format & export interoperability gaps: comma-only file CSV parser, unextracted Stata value labels, no Parquet/JSONL/TSV file support, and no standalone CSV/Parquet download on `Results` `Table`
- **Evidence:**
  - **File-upload delimiter asymmetry & missing modern formats:** The `Type or paste` tab (`src/data-table-ui.ts:858-886`)
    auto-detects `,`, `\t`, and `;` via `delimiterOf`, whereas **file uploads and URL fetches**
    (`src/data-table-ui.ts:235, 998, 1602`) accept only `.csv,.xlsx,.dta,.rlrdata,.zip` and feed text directly into
    `parseCSV` (`src/input-data.ts:65-83`), which splits exclusively on `','` (`line 71`). Tab-separated `.tsv` files and
    semicolon-separated `.csv` files (standard Excel CSV output in European, French, Spanish, and Portuguese locales) parse
    as a single merged column or fail row-width validation, and `.jsonl`/`.ndjson`, Apache `.parquet`/`.arrow`, and
    `.sqlite` tables cannot be imported.
  - **Unextracted Stata `<value_labels>`:** `readStata` (`src/stata.ts:15, 83-84, 131-135, 159-163`) extracts variable
    labels into unconfirmed column-description proposals (`src/data-table-ui.ts:36-37`), and notes which variables carry
    value labels, **without reading Stata's `<value_labels>` dictionary blocks into unconfirmed `Code[]` proposals** for
    `Describe columns…`. Keeping numeric codes in cells is right (`src/stata.ts:15-16`), but discarding the file's code
    definitions forces manual re-entry of codebooks already embedded in the `.dta` binary.
  - **No direct table download in `Results`:** In `index.html:55-58` and `src/app.ts:3630-3657, 4259`, `Map` offers
    `Download map (SVG)` and `(PNG)` (plus `#raster-download`, `src/app.ts:3620`), `Chart` offers `Download chart (SVG)`
    (`index.html:58`, though lacking a matching `300 dpi` PNG button), and `Network` offers `network-nodes.csv` /
    `network-links.csv` (`src/network-figure.ts:171, 198`), **yet `#table-panel` (`index.html:57`) has only `Data quality`
    (`#result-quality`) and zero `Download table (CSV / JSON / Parquet)` button**. Result tables only export to CSV when
    they exceed `ATTACH_OVER` (`50` rows, `src/publication.ts:146, 324-332`) inside a `Publication` annex ZIP
    (`src/app.ts:6580-6603`).
- **Data-science impact:** Analysts constantly round-trip cleaned feature tables, aggregated summaries, and regression
  output tables to Python, R, DuckDB, or colleagues, and routinely receive `.tsv`, locale-semicolon `.csv`, `.jsonl`,
  `.parquet`, and coded `.dta` datasets.
- **Recommendation:**
  1. Support declared/detected delimiters (`,`, `\t`, `;`, `|`, explicitly reported in `status` and `TableFinding`) on file
     and URL text imports alongside `.tsv` and `.jsonl` readers, and evaluate a zero-network WASM Parquet reader/writer.
  2. Parse Stata `<value_labels>` tables into unconfirmed `codes` proposals in `Describe columns…` while leaving cell values
     untouched.
  3. Add **`Download table (CSV)`** directly on `#table-panel` (honouring small-count suppression when configured, with an
     explicit choice between raw unrounded values and presentation-formatted cells) and add **`Download chart (PNG)`**
     beside `Download chart (SVG)` via `rasteriseFigure` (`src/figure-export.ts:41-63`).

### `ds-4` — Incomplete relational & reshaping algebra: no `Pivot` (`long → wide`) or `Unpivot` (`wide → long`) step, stringified `numericKeys` loss, and missing anti-join / rolling-window primitives
- **Evidence:**
  - **No mid-pipeline reshape (`pivot` / `unpivot`):** Melting exists at file import (`wideDataTable`,
    `src/data-table.ts:332`) and implicitly when `queryTables` returns 2+ numeric columns (`src/query-tables.ts:148-154`),
    but none of the `65` steps (`src/step-runners.ts:14-80`) pivots a `long` table to `wide` (spreading a category column
    such as `year` or `test_type` across columns) or unpivots selected columns of an intermediate `wide` table — and SQLite
    (`sql.js 1.14.1`, `src/query-tables.ts:22`) lacks `PIVOT` / `UNPIVOT` syntax.
  - **Stringified secondary numeric columns (`numericKeys`):** Because `DataTable` holds only one typed `value: number |
    null` slot (`src/data-table.ts:118`), all additional numeric columns on a long table travel as strings in `row.key`
    annotated by `numericKeys?: Record<string, string>` (`lines 92-94`). Several transforms drop or ignore that annotation:
    `oneRowPerValue` writes `share` (`String(1 / values.length)`) into `keys` without setting `numericKeys`
    (`src/one-row-per-value.ts:46-70`), and `sqlRowsOf` loads `numericKeys` columns into SQLite as `TEXT` (`sql-1` in
    [widget_sql.md](widget_sql.md), causing `"9" > "50"` lexicographic filtering and zero-imputed `AVG`).
  - **Missing anti-join, outer-join, and rolling-window steps:** `Relate` (`src/relate-table.ts:9-32, 86-88`) enriches a
    left table (dropping or labelling unmatched left rows) without offering an **anti-join output** (*"give the unmatched
    rows of A or B"* for pipeline reconciliation), full outer joins, set difference/intersection, or non-SQL **rolling /
    cumulative window aggregations** (e.g., 7-day trailing mean/sum, cumulative sum, lag difference, or within-group rank
    on `Total within groups`, `src/group-table.ts:67-117`).
- **Data-science impact:** Reshaping (`pivot_wider` / `pivot_longer`), join-mismatch auditing via anti-joins, and rolling
  time-window aggregations are core data-wrangling primitives; forcing analysts to hand-author SQLite `MAX(CASE WHEN ...)`
  pivots over `TEXT`-typed numeric keys invites silent casting bugs.
- **Recommendation:**
  1. Preserve and honour `numericKeys` across every `table → table` step (`oneRowPerValue`, `sqlRowsOf` as `REAL` with
     `NULL` for empty cells, `relateTable`, `appendRows`).
  2. Add a **`Reshape table` (`Pivot` / `Unpivot`)** step (refusing duplicate `(subject, column)` cells during `Pivot`
     unless an explicit aggregate is declared), an **`Unmatched rows` (anti-join)** output mode on `Relate`, and declared
     **rolling/cumulative window** aggregates ordered by an explicit date/number key.

### `ds-5` — Feature-engineering bottleneck: two-operand four-operator arithmetic, no mathematical/scaling/binning transforms, and no structured string/regex extraction outside SQL
- **Evidence:**
  - `Apply ruleset` (`src/authored-rules.ts:42-56, 94-135`) deliberately restricts computed conclusions to **two operands
    and four binary arithmetic operators** (`COMPUTE_OPERATORS = ['minus', 'plus', 'times', 'dividedBy']`, `line 104`),
    date/time differences (`DIFFERENCE_UNITS`, `line 109`), `datePart` (`line 122`), `countTokens` (`line 125`), and
    `addPoints` (`line 128`).
  - Outside writing raw SQLite queries in `Query tables with SQL`, there are **no unary or statistical column transforms**
    (`ln`, `log10`, `exp`, `sqrt`, `abs`, `round`, power, $z$-score standardization $(x - \mu)/\sigma$, quantile or
    custom-cutpoint discretization `cut()`, missing-value indicator flags), **no multi-term expressions** without chaining
    intermediate rule columns, and **no pattern/substring extraction** (extracting numeric ages from `"18y"`, parsing
    structured IDs like `"DIST-04-2026"`, or unpacking nested JSON attributes; SQLite `sql.js 1.14.1` also has no built-in
    `REGEXP` capture function).
- **Data-science impact:** Real-world feature engineering almost always requires log-transforming skewed denominators or
  concentrations, standardizing continuous predictors, discretizing continuous columns into declared bands, and extracting
  structured tokens from messy string columns before modeling.
- **Recommendation:** Extend `Apply ruleset` (or provide a companion **`Derive column`** builder that compiles deterministically
  to both TypeScript evaluation and schema-invariant SQL) with declared math functions (`ln`, `log10`, `exp`, `sqrt`, `abs`,
  `round`), column-wise $z$-score / quantile-cutpoint binning (recording the empirical mean/SD or cutpoints in the receipt),
  and explicit delimiter/pattern extraction.

### `ds-6` — Exploratory Data Analysis (EDA) blind spots: no histograms/ECDF, no box/violin plots, no correlation matrix (`r` / Spearman `ρ`), and single-column-only quality profiling
- **Evidence:**
  - **No continuous distribution figures in `Chart`:** `tableChart` (`src/chart-output.ts:56-97`) builds one categorical bar
    per row (`lines 79-88`), and `POINT_FORMS` (`src/chart-points.ts:26-30`) provides `'dots' | 'strip' | 'heatmap' | 'xy' |
    'band'`. There is **no histogram, kernel density / ECDF plot, or box-and-whisker / violin plot** (`strip`,
    `src/chart-points.ts:7, 83`, draws individual ticks ordered by median without quartile boxes, fences, or density
    aggregation when $n$ is large).
  - **No multivariate correlation matrix or scatter smoothers:** `describeTable` (`src/descriptive-statistics.ts:40-42,
    116-140`) computes univariate column summaries (`mean`, `sd`, `median`, `mode`, quartiles, range, category `%`) across
    optional `by` and `within` grouping columns, **without pairwise Pearson $r$, Spearman rank $\rho$, covariance, or
    categorical association matrices**. `xy` (`src/chart-points.ts:9-10, 57-59, 70`) draws raw scatter points with an
    optional `y = x` reference diagonal, **without linear/LOESS trend overlays, confidence ribbons, or 2D hex/grid density
    binning** to prevent overplotting at tens of thousands of points.
  - **Marginal-only `Data quality` profiling:** `profileColumn` (`src/column-profile.ts:83-136`) profiles each column
    independently (`absent`, `missing`, `empty`, `mismatched`, `1.5 × IQR` `beyondFence`, top-5 `frequencies`), leaving
    **joint cross-column anomalies** invisible — such as block co-missingness across columns, cross-column range violations
    (`end_date < start_date`), or distribution shift between sources/batches.
- **Data-science impact:** Plotting continuous distributions (histograms/boxplots), screening predictor collinearity and
  monotonicity (`r` / Spearman $\rho$ + scatter smoothers), and diagnosing joint missingness patterns are prerequisites to
  specifying any regression or clustering model responsibly.
- **Recommendation:**
  1. Add **`histogram`** (with declared bin width/edges or stated Freedman–Diaconis rule) and **`boxplot`** (median, Type-7
     quartiles, `1.5 × IQR` fences, outlying observations) to `Chart`, plus optional **2D bin density** and **fitted trend
     overlay** on `xy`.
  2. Add a **`Correlations`** table mode (Pearson $r$, Spearman $\rho$, pairwise complete $n$) to `Descriptive statistics`
     that wires directly into `Chart`'s `heatmap`, and add a **co-missingness / cross-column completeness summary** to
     `Data quality`.

### `ds-7` — Supervised modeling lifecycle gaps in `Regression`: no out-of-sample prediction/scoring, no train-test or cross-validation split, no fit/discrimination/influence diagnostics (despite `glm.rs` holding the matrices), and no interaction terms
- **Evidence:**
  - **No out-of-sample prediction (`predict` / `score`):** `Regression` (`src/regression.ts:57-74, 567-599`) outputs either
    coefficient estimates or **in-sample** `fitted` and raw response `residual` ($y - \hat{y}$) columns on the training
    table (`rowsWithResiduals`, `line 571`, refused when Poisson `strata` are absorbed, `line 573`). There is **no port or
    step to score new/holdout records** with a fitted model (nor standard errors / prediction intervals on $\hat{y}$), and
    no **`Sample / Split rows`** step (seeded random, stratified, temporal cutoff, or $k$-fold cross-validation).
  - **Diagnostic quantities already in `kernel/src/glm.rs` are discarded at the boundary:** After IRLS convergence,
    `kernel/src/glm.rs:31-41` already holds `X`, `Y`, `MU` ($\hat{\mu}_i$), `BETA` ($\hat{\beta}$), and `INFO_INVERSE`
    ($(X^\top W X)^{-1}$), and `RegressionResult` (`src/regression.ts:66`) already receives `loglik`, `dispersion`, and
    `residualDf`. Yet `Regression` reports **none** of:
    1. Model-fit statistics: **`AIC`**, **`BIC`**, **null vs. residual deviance** (likelihood-ratio test), or linear
       **$R^2$ / adjusted $R^2$ / RMSE**;
    2. Classification discrimination & calibration (for `'logistic'`): **`ROC-AUC`**, **Brier score**, or **calibration
       deciles**;
    3. Collinearity & observation influence: **Variance Inflation Factors (`VIF`)**, **Pearson / deviance / studentized
       residuals**, **hat-matrix leverage $h_{ii}$**, or **Cook's distance** (`KERNEL_ERRORS[-3]`, `src/regression.ts:80`,
       fires only on exact singularity).
  - **No interaction terms (`A × B`):** `fitRegression` (`src/regression.ts:9, 121-124`) forbids a column appearing twice
    and `RegressionSpec` (`lines 27-42`) has no interaction term specification, preventing effect-modification terms
    (`exposure × stratum`, `categorical × continuous`, `categorical × spline`) without brittle manual SQL indicator
    products.
- **Data-science impact:** Evaluating a model solely by in-sample $p$-values and adjusted ratios without deviance/`AIC`/$R^2$,
  `VIF`, leverage/Cook's $D$, `ROC-AUC`/calibration, interaction checks, or out-of-sample holdout scoring leaves model
  misspecification, influential outliers, and overfitting undetected.
- **Recommendation:**
  1. Surface `nullDeviance`, `residualDeviance`, `AIC`, `BIC`, linear $R^2$/RMSE, logistic `ROC-AUC` & Brier score, per-term
     `VIF`, and row-level Pearson/deviance residuals + leverage $h_{ii}$ + Cook's $D$ directly from `kernel/src/glm.rs` and
     `src/regression.ts`.
  2. Add explicit **interaction terms (`A × B`)** to `RegressionSpec` design-matrix construction.
  3. Add an optional **`score` table port** on `Regression` (evaluating $\hat{\eta} = X_{\text{new}}\hat{\beta}$ and
     link-inverse $\hat{\mu}$ with confidence bounds on unseen rows, preserving training spline knots `bsBasis` and
     reference levels) paired with a seeded **`Sample / Split rows`** step.

### `ds-8` — No unsupervised tabular learning, dimensionality reduction (`PCA`), clustering, or regularized (`L1`/`L2`) regression
- **Evidence:**
  - Across all `65` steps (`src/step-runners.ts:14-80`) and `27` Rust kernel modules (`kernel/src/`), Fieldwork implements
    spatial LISA clustering (`kernel/src/moran.rs`), space-time cylinder scanning (`kernel/src/scan.rs`), and neighbour-
    joining/distance phylogenetic trees (`src/phylo-tree.ts`, `kernel/src/genetic_distance.rs`), **but zero general tabular
    unsupervised or penalized-learning algorithms**:
    - No **Principal Component Analysis (`PCA` / `SVD`)** or correspondence analysis (`MCA`);
    - No **$k$-means / $k$-medoids (`PAM`)** or **agglomerative hierarchical clustering** over numeric feature tables or
      distance matrices;
    - No **$L_2$ (Ridge) / $L_1$ (Lasso) / Elastic Net penalized GLM** when correlated environmental lags or genomic
      indicators trigger `KERNEL_ERRORS[-3]` (`src/regression.ts:80`).
- **Data-science impact:** Constructing composite socioeconomic wealth or vulnerability indices (e.g., DHS asset `PCA`),
  typologizing districts across multi-indicator health/climate profiles (`k`-means / hierarchical clustering), and fitting
  multi-lag/multi-pollutant regressions under multicollinearity (`Ridge` / `Elastic Net`) are staple applied data-science
  workflows currently impossible in-app.
- **Recommendation:** Add a deterministic Rust WASM **`Principal components (PCA)`** step (emitting variance-explained,
  feature loadings, and row component scores, verified against `scikit-learn` / R `prcomp` in the Validation Lab) and a
  seeded **`Cluster records` (`k`-means / hierarchical)** step, followed by optional $L_2$/Elastic-Net penalty support in
  `kernel/src/glm.rs` (clearly separating predictive penalized fits from unpenalized causal estimands gated by `Study
  design`).

### `ds-9` — Shallow graph and time-series analytics: degree-and-component-only network metrics (`graph.rs`) and anomaly-only temporal modeling without decomposition or forecasting
- **Evidence:**
  - **Network analytics stops at degree and weak components:** `Shape as a network` (`src/network-shape.ts:114-120`) and
    `kernel/src/graph.rs:1-12, 112-120` compute only **node degree (`in`, `out`, total), weighted strength, weak connected
    component ID, and Fruchterman–Reingold layout coordinates** (and `Street network`, `src/network-measures.ts:20`, counts
    `streets`, `streetLengthKm`, `junctions3`, `deadEnds`, `parts`, and `largestPartShare`). Neither computes **betweenness
    centrality**, **closeness / eigenvector / PageRank centrality**, **local clustering coefficient / transitivity**,
    **all-pairs / shortest-path tabular graph distances**, or **community detection (Louvain / Leiden modularity)**.
  - **Time-series analytics stops at single-step aberration alarms:** `Detect unusual counts` (`src/aberration.ts`,
    `kernel/src/surveillance.rs`) flags retrospective or latest-period count excesses (`EARS`, `CUSUM`, `EWMA`,
    `Noufaily/Farrington`), **without seasonal-trend decomposition (`STL` / classical decomposition), autocorrelation
    (`ACF` / `PACF`), rolling smoothers, or short-horizon forecasting with prediction intervals** — even though `Chart`'s
    `band` form (`src/chart-points.ts:11-14, 60-62`) already renders low/middle/high projection fans.
- **Data-science impact:** Co-authorship, referral, supply-chain, and contact networks require bridge/broker identification
  (betweenness) and cluster modularity (Louvain/Leiden); environmental, sea-level, and surveillance time series require
  trend/seasonality separation (`STL`) and baseline forecast fans with calibrated uncertainty bands.
- **Recommendation:**
  1. Extend `kernel/src/graph.rs` with Brandes **betweenness centrality**, **PageRank**, **clustering coefficient**, and
     seeded **Louvain/Leiden modularity communities**, verified against `networkx` in the Validation Lab.
  2. Add **seasonal-trend decomposition** and **short-horizon baseline forecasting** (e.g., seasonal naive, exponential
     smoothing / Holt–Winters, and quasi-Poisson forecast intervals) emitting tidy `low`/`mid`/`high` tables compatible
     with `Chart`'s `band` view.

### `ds-10` — Glass-box escape-hatch & DataOps gap: data-baked `As SQL`, no executable Python/R notebook export of a live DAG, and no automated schema-drift diff on batch refresh
- **Evidence:**
  - **Data-dependent, incomplete `As SQL`:** As documented in [widget_sql.md](widget_sql.md) (`sql-1` to `sql-19`), only
    `1` of `65` steps (`query_tables`) executes SQL, `5` steps render lazy Inspector-only `As SQL` (`src/sql-equivalent.ts:37-43`)
    omitted from receipts, `5+` relational steps emit no SQL at all, and four generators inspect *current cell values* to
    bake punctuation chains, type casts, or `IN (...)` literals into the query string (`src/sql-equivalent.ts:88-97,
    137-139, 216-222, 398-403`) — silently breaking when reused on a new data batch.
  - **No executable code or `.ipynb` export from a workflow:** `Dive Deeper` (`src/dive-deeper.ts:15-41`) links static
    external lesson notebooks by `nodeType`, and `PROV-O` receipts (`src/data-table.ts:459-510`) serialize N3 provenance
    triples, **but Fieldwork cannot compile an authored workflow (or selected subgraph) into a runnable Python (`polars` /
    `pandas` + `statsmodels`) or R (`tidyverse`) script / Jupyter `.ipynb` notebook** pre-wired to the practitioner's file
    digests and step parameters.
  - **No schema-contract diff when refreshing batch files:** Local tables whose rows are not stored in the project
    (`rowsNotKeptFrom`, `src/data-table.ts:582-590`) prompt the practitioner to re-pick the file in `Configure…`, and
    replacing an input file with next week's or next quarter's extract runs no **schema/distribution contract diff**
    (renamed/dropped columns, unit/type regressions, new uncoded category values, primary-key duplication spikes, or row-
    count drops) against the prior run's `DataTableSource` and `ColumnProfile`.
- **Data-science impact:** Visual workflow tools earn long-term trust in data-science teams only when pipelines survive
  recurring batch refreshes with automated schema-drift diagnostics and provide a zero-lock-in **code/notebook export
  escape hatch** when a study requires custom survival models, conditional logistic regression, or multi-million-row cluster
  compute.
- **Recommendation:**
  1. Make `src/sql-equivalent.ts` schema-invariant (resolving `sql-1` to `sql-19`) and persist generated SQL in step
     receipts.
  2. Add **`Export workflow as Python / R notebook` (`.ipynb` / `.py` / `.R`)**, translating each step's receipt and
     parameters into clean, digest-verified code (connecting directly to the *Dive Deeper* pedagogical arc in
     [pedagogy_audit.md](pedagogy_audit.md)).
  3. Add a **`Batch schema & drift check`** on `Tabular data` comparing a newly loaded file release against the step's
     previous column schema, units, declared codes, and row counts before overwriting the input.

---

## 4. Structural split: what exists and can be extended (`[have]`) vs. what has nothing to extend (`[new]`)

Following the distinction established in [field_epidemiology_audit.md](field_epidemiology_audit.md) (`39393ba4`) — whether
the underlying data structure or kernel computation already exists in the binary and the gap is a binding, mode, diagnostic
readout, or UI surface over it (`[have]`), versus a capability with no existing substrate to extend (`[new]`):

> **Sequencing note (cost vs. opportunity):** A table classifying `[have]` against `[new]` measures implementation surface,
> which is the cost side of the ledger. It sequences work *within* a batch and **never licenses deferring `[new]` items
> whose analytical blind spot is more consequential than a cheap extension** — in particular, continuous distribution EDA
> (`ds-6` histograms/boxplots), out-of-sample holdout splitting & scoring (`ds-7`), and mid-pipeline reshaping (`ds-4`
> `Pivot`/`Unpivot`) prevent fundamental modeling and wrangling errors even where they require new primitives.

| Finding | `[have]` — capability present in code; extendable by binding, mode, or readout | `[new]` — no existing module or kernel solver to extend |
| --- | --- | --- |
| **`ds-1` Columnar `DataTable` memory model** | `DataTable` metadata (`unit`, `period`, `wide`, `numericKeys`, `columns`) and `wideRecords()` semantics (`src/data-table.ts:44-120, 538-558`) already define the logical contract. | Columnar typed-array / dictionary-encoded backing store replacing `rows: {key, value}[]`. |
| **`ds-2` Incremental & off-thread DAG execution** | `payload-store.ts` already chunks by SHA-256 digest (`src/payload-store.ts:118-140`); `kept-runs.ts` already fingerprints workflows (`src/kept-runs.ts:38-41`); `8` Web Workers establish the worker protocol. | Per-step content-addressed memoization cache across edits + dedicated tabular/GLM Web Worker + lazy on-demand payload loading. |
| **`ds-3` Ingestion formats & `Table` CSV export** | `delimiterOf` (`\t`, `;`, `,`) and `asCsv` already exist in `src/data-table-ui.ts:858-865`; CSV attachment serializers already exist in `src/publication.ts:144-148, 325-332`; `rasteriseFigure` (`src/figure-export.ts:41-63`) already renders SVG figures to 300-DPI PNG; `stata.ts` already locates `<value_label_names>` (`src/stata.ts:131-132`). | `.jsonl`/`.ndjson` and WASM `.parquet`/`.arrow` readers/writers; Stata `<value_labels>` binary table parser. |
| **`ds-4` Relational algebra, `numericKeys` & reshaping** | `numericKeys` is already declared on `DataTable` (`src/data-table.ts:92-94`); `Relate` already identifies every unmatched left/right key; `groupTable` already supports `beside: true` window joins (`src/group-table.ts:113-116`). | First-class `Reshape table` (`Pivot` `long → wide` & `Unpivot` `wide → long`) step; ordered rolling/cumulative window aggregates. |
| **`ds-5` Feature engineering & string extraction** | Direct non-N3 rule evaluation (`computesValues`, `src/authored-rules.ts:142-143`) already evaluates arithmetic, `datePart`, `countTokens`, `addPoints`, and group-ordered `previous` lags (`lines 94-135`). | Unary math/scaling/binning transforms (`ln`, `sqrt`, $z$-score, quantile `cut`) and structured pattern/regex extraction. |
| **`ds-6` EDA distributions, correlations & co-missingness** | `quantile7` (`src/descriptive-statistics.ts:52-55`), `1.5 × IQR` fences (`src/column-profile.ts:116-120`), Vega-Lite runtime (`src/chart-vega.ts`), and `heatmap` / `xy` forms (`src/chart-points.ts:26-30`) already ship. | `histogram` and `boxplot` chart forms, `xy` trend/2D-bin overlays, pairwise Pearson/Spearman correlation matrix in `Descriptive statistics`, and cross-column co-missingness profiler. |
| **`ds-7` `Regression` diagnostics, interactions, split & `predict`** | **`kernel/src/glm.rs:31-41` already holds `X`, `Y`, `MU`, `BETA`, and `INFO_INVERSE` at convergence**, and `src/regression.ts:66, 91-113, 571` already holds `loglik`, `dispersion`, `residualDf`, `bsBasis`, and in-sample `rowsWithResiduals` — so `AIC`/`BIC`/deviance/$R^2$/RMSE, `ROC-AUC`/Brier, `VIF`, standardized/deviance residuals, leverage $h_{ii}$, Cook's $D$, and `A × B` design-matrix columns extend existing code directly. | Out-of-sample `score` (`predict`) input port on `Regression` + seeded `Sample / Split rows` (train/test/stratified/temporal/$k$-fold) step. |
| **`ds-8` Unsupervised learning (`PCA`, clustering) & penalized GLM** | `glm.rs` IRLS solver can accept an $L_2$ ridge penalty on non-intercept diagonal entries of $X^\top W X$; `genetic_distance` already produces pairwise distance tables. | Rust WASM `Principal components (PCA / SVD)` and `Cluster records` (`k`-means / hierarchical clustering) kernels and steps. |
| **`ds-9` Graph centrality/communities & time-series forecasting** | `kernel/src/graph.rs:57-120` already holds CSR/edge arrays in WASM linear memory; `Chart`'s `band` form (`src/chart-points.ts:11-14`) already draws `low`/`mid`/`high` forecast ribbons; `surveillance.rs` already fits seasonal Noufaily quasi-Poisson baselines. | Brandes betweenness, PageRank, clustering coefficient & Louvain/Leiden modularity in `graph.rs`; `STL` decomposition, `ACF`, and multi-step forecast step. |
| **`ds-10` Schema-invariant SQL, notebook codegen & batch drift** | `src/sql-equivalent.ts` already covers 5 steps, and `DataTableSource` + `ColumnProfile` + `columns` metadata already capture file digests, types, units, and codes (`src/data-table.ts:19-25, 77`). | Workflow-to-Python/R (`.ipynb` / `.py` / `.R`) code generator and `Batch refresh & schema diff` contract checker. |

---

## 5. Prioritized data-science roadmap

### Tier 1 — High-leverage extensions and core EDA/modeling foundations (eliminating silent traps & daily friction)
1. **Surface `Regression` model-fit, discrimination, collinearity, and influence diagnostics + `A × B` interactions (`ds-7` `[have]`):**
   Compute `nullDeviance`, `residualDeviance`, `AIC`, `BIC`, linear $R^2$/RMSE, logistic `ROC-AUC` & Brier score, `VIF`,
   Pearson/deviance residuals, hat-matrix leverage $h_{ii}$, and Cook's $D$ from the matrices already in `kernel/src/glm.rs:31-41`,
   and add explicit `A × B` interaction terms to `RegressionSpec`.
2. **Continuous distribution & bivariate EDA (`ds-6` `[have]`/`[new]`):**
   Add **`histogram`** and **`boxplot`** to `Chart`, pairwise **Pearson $r$ / Spearman $\rho$ correlation tables** to
   `Descriptive statistics` (plottable in `Chart` `heatmap`), and **co-missingness profiling** to `Data quality`.
3. **Tabular I/O & `numericKeys` integrity (`ds-3`, `ds-4` `[have]`):**
   Add standalone **`Download table (CSV)`** on `#table-panel` (`index.html:57`) and **`Download chart (PNG)`** on
   `#chart-communication` (`index.html:58`); bring declared/detected `\t` and `;` delimiter support (`src/data-table-ui.ts:858`)
   to file/URL imports; extract Stata `<value_labels>` into unconfirmed `Describe columns…` code proposals; and fix
   `numericKeys` propagation across `sqlRowsOf` (`REAL`), `oneRowPerValue` (`share`), and schema-invariant `sql-equivalent.ts`
   (`ds-10`).

### Tier 2 — Pipeline reshaping, out-of-sample evaluation, feature transforms, and interactive DAG speed
4. **First-class `Reshape table` (`Pivot` / `Unpivot`), `Relate` anti-join, and rolling windows (`ds-4` `[new]`/`[have]`):**
   Eliminate hand-written SQLite `CASE WHEN` pivots and make unmatched-key reconciliation and trailing $k$-period windows
   first-class, receipt-audited operations.
5. **Out-of-sample `Regression` scoring (`predict`) + seeded `Sample / Split rows` (`ds-7` `[new]`):**
   Support honest train/holdout and prospective validation workflows while preserving `Study design` guardrails between
   causal inference and predictive scoring.
6. **Per-step DAG memoization, lazy `payload-store` hydration, and a tabular/GLM Web Worker (`ds-2` `[have]`/`[new]`):**
   Cache unchanged upstream step outputs across edits, load IndexedDB payloads on demand rather than `store.getAll()` at
   boot (`src/payload-store.ts:94`), and keep heavy table/SQL/IRLS work off the UI thread.
7. **Mathematical, scaling, quantile-binning, and string-extraction transforms (`ds-5` `[have]`/`[new]`):**
   Add `ln`, `log10`, `exp`, `sqrt`, `abs`, $z$-score standardization, declared/quantile binning, and structured pattern
   extraction with full receipt and SQL parity.

### Tier 3 — Columnar scale, unsupervised/graph/forecasting analytics, and code-export interoperability
8. **Columnar `DataTable` backing store & Parquet/JSONL interoperability (`ds-1`, `ds-3` `[new]`):**
   Replace `rows: {key, value}[]` object repetition with dictionary-encoded string + `Float64Array` columnar buffers and
   WASM Parquet/JSONL I/O so wide multi-feature datasets no longer hit the $N \times K$ melted-object ceiling.
9. **Graph centrality/communities (`graph.rs`), time-series decomposition/forecasting, and `PCA` / clustering (`ds-8`, `ds-9` `[have]`/`[new]`):**
   Extend `kernel/src/graph.rs` with betweenness, PageRank, clustering coefficient, and Louvain/Leiden modularity; add
   `STL` decomposition + forecast bands; and add Rust WASM `PCA` and `k`-means / hierarchical clustering verified in the
   Validation Lab.
10. **Executable Python/R notebook export (`.ipynb` / `.py` / `.R`) and batch schema-drift contracts (`ds-10` `[new]`):**
    Turn every Fieldwork DAG into an exportable, digest-checked script/notebook and surface automated schema/code/unit
    drift reports when upstream batch files refresh.

---

## 6. The validation pass, 2026-12-18

This audit arrived as an untracked file in the working tree and was swept into an unrelated commit by a wholesale
`git add docs` while `stamp:docs` ran — the second time that mistake was made the same day. **Its first 436 lines are
therefore committed in `4cfa0e3b` under a commit message about undeclared caps, and they stay there.** Separating them
was the intention and is no longer available: another session committed `635108b6` on top before the surgery ran, so
splitting would mean rewriting someone else's commit, which is not mine to do. This paragraph is the record instead.
Nothing in the audit was altered by the sweep; only its provenance in the history is wrong, and a reader looking for
where this document entered the repository should look at `4cfa0e3b` and not at the commit that carries this section.

**The cause is worth more than the apology.** `git add docs` after `stamp:docs` stages whatever has appeared under
`docs/` in the meantime, and on a day when audits arrive from another author that is a sweep waiting to happen. The
fix is to stage the stamper's work by explicit path, never by directory.

**Six of the ten findings were re-read at their cited locations before admission.** The sample was chosen the way the
GIS and field epidemiology passes were chosen — claims of *absence* first, because an audit that says a thing is
missing is the kind that has been wrong before (`gis-7` named the wrong sole unchecked estimator; `fepi-6` missed
`several: 'each'`). **All six are confirmed.** No finding was withdrawn.

| Finding | Claim re-read | Verdict |
| --- | --- | --- |
| `ds-1` | A melted object-per-cell frame | **Confirmed.** `src/data-table.ts:118` is literally `rows:{key:Record<string,string>; value:number\|null}[]`. |
| `ds-3` | `parseCSV` splits on `,` alone, and the paste path does not | **Confirmed.** `src/input-data.ts:71` hard-codes `if(c===',')endField()`, and `delimiterOf` is reachable only from `src/data-table-ui.ts:883` and `:909`, both the typed/pasted path. A semicolon file therefore lands as one column, silently. |
| `ds-4` | No `Pivot` / `Unpivot` step | **Confirmed**, and `One row per value` is not a near-miss: it explodes a multi-valued cell into rows (`src/one-row-per-value.ts:1-14`), which is `explode`, not `long → wide`. |
| `ds-6` | No histogram or boxplot form | **Confirmed.** Neither word appears in `src/chart-points.ts`, `src/chart-output.ts` or `src/chart-vega.ts`. |
| `ds-7` | No interaction terms | **Confirmed.** `TermKind` is `'numeric'\|'categorical'\|'spline'\|'quantiles'` (`src/regression.ts:19`). |
| `ds-9` | `graph.rs` measures degree and components only | **Confirmed.** `graph_measure` (`kernel/src/graph.rs:115`) fills a degree array; no betweenness, PageRank or clustering coefficient. |

**One recommendation is stale, and it changes what that limb costs.** `ds-3` recommends to *"evaluate a zero-network
WASM Parquet reader/writer."* **`hyparquet ^1.31.3` and `hyparquet-compressors ^1.1.5` are already dependencies**, and
already exercised on Overture Maps data in `src/overture-network.ts` and `src/overture-places.ts`. So the reader ships
and is in use; the work is wiring it to `Tabular data`, not evaluating and adopting a dependency. The finding stands —
`.parquet` genuinely cannot be imported as a table — but it is a wiring job, not an adoption, and 0.235 already
schedules a `hyparquet` bump, so the two should be done together or not near each other at all.

**One recommendation meets a position the code states, and the distinction decides the feature's shape.**
`src/regression.ts:9` reads: *"WHAT IS NOT DONE FOR THE PRACTITIONER. Variables are not chosen, interactions are not
added, and a model that did not converge reports no estimate."* Read in context that is a statement about
non-automation — Fieldwork does not select a model on the practitioner's behalf — not a refusal to fit an interaction
the practitioner declares. `ds-7`'s `A × B` columns are therefore admissible as a **declared term**, and are not
admissible as a proposal Fieldwork offers, which is also what `ai-builds-expertise` and `statements-are-scaffolding`
would say. The same paragraph sets the acceptance test: the module builds the design matrix *"the way R's
model.matrix does for the terms used"*, so an interaction has to reproduce R's `A:B` expansion column for column, and
that is a Validation Lab check rather than a unit test.

**What this pass did not do.** `ds-2`, `ds-5`, `ds-8` and `ds-10` were not re-read at their locations. They are
admitted on the strength of the six that were, which is a weaker basis than the GIS and field epidemiology audits
had, and it is recorded here rather than left to be assumed. `ds-2`'s whole-DAG re-execution claim is the one most
worth checking before anything is built on it, because `efficiency-and-effectiveness-first` would put it near the
front of a batch and `gains-audit-is-running` would want a measured before-and-after that this document does not
carry. **No number in any recommendation is adopted by this pass** — every row ceiling, split fraction and threshold
in section 5 stays a practitioner decision under `no-limits-without-decision`, as the audit's own status paragraph
already says.

**`ds-4`'s `numericKeys` evidence splits, and the live half is larger than the audit states.** It cites two steps.

*The `sqlRowsOf` half is already repaired*, one day before this audit was written. `src/sql-equivalent.ts:57-70`
carries the fix and names the same case: *"A KEY COLUMN DECLARED TO HOLD NUMBERS IS LOADED AS ONE (`sql-1`, PR #63's
SQL audit, fixed 2026-12-17) … SQLite compares `'1000'` below `'9'` and an empty cell arrives as `''` instead of
`NULL` and is counted by `AVG`. The measured case: `AVG` over 1000, 9 and an empty cell gave 336.33 instead of
504.5."* It covers the runtime as well as the panel, which the same comment anticipates — `queryTables` types each
column from `numbers` (`src/query-tables.ts:88`), and `numbers` is what `sqlRowsOf` now fills. That was 0.234 item 1,
`1d69db6d`. The audit cites `sql-1` from [widget_sql.md](widget_sql.md), which was accurate when *that* audit was
written. **Struck from `ds-4`.**

*The `oneRowPerValue` half is live, and the fix above is what makes it matter.* `src/one-row-per-value.ts:46` writes
`String(1/values.length)` into `key[shareColumn]`, and the output table at `:65` spreads `...rest` — carrying the
input's `numericKeys` — without ever adding `shareColumn` to it. So a column that holds nothing but numbers travels
unannotated. **Before 2026-12-17 that cost nothing**, because `numbers` held the value column alone and every key was
loaded as text regardless. **After it, the annotation is load-bearing**: it is now the thing that decides `REAL` from
`TEXT`. Fixing `sql-1` therefore converted "`numericKeys` is ignored" into "`numericKeys` is relied upon", and every
`table → table` step that mints a numeric key column without declaring it became wrong in the same moment. That is
wider than the one step named, and Gemini's own recommendation 1 says so — *"Preserve and honour `numericKeys` across
every `table → table` step"* — which this pass confirms is the right scope and not an over-reach.

**It is not a regression, and 0.234 can ship.** The share column was text before the fix and is text after it; the
fix made nothing worse and left this incomplete. The work is a sweep of every step that adds a key column, with a
failing test first (`a-repair-needs-a-failing-test`) — a `One row per value` output queried for `share > 0.5`, or
averaged, which a declared column answers and an undeclared one does not.

### The four not re-read, re-read 2026-12-23 (0.236, TODO item 39)

Each was read at its cited location before anything is built on it. **All four are confirmed.** No finding is
withdrawn.

| Finding | Claim re-read | Verdict |
| --- | --- | --- |
| `ds-2` | Every payload loaded at boot; the run kept whole; no step's output reused | **Confirmed.** `loadPayloads` (`src/payload-store.ts:81`) reads `getAllKeys()` and `getAll()` into `memory` and is awaited at start (`src/app.ts:645`). `keepRun` is keyed by `runFingerprint`, the whole workflow (`src/kept-runs.ts:38, 116`). `executeWorkflow` (`src/core.ts:1589`) has no per-step reuse. No worker runs table parsing, SQL or a GLM fit: the eight files that start a worker are routing, catchments, NetCDF, OSM areas, satellite samples, SHA-256, space-time scan and the app's reasoner. |
| `ds-5` | Two operands, four operators, no unary transform outside SQL | **Confirmed.** `COMPUTE_OPERATORS` is `minus`, `plus`, `times`, `dividedBy` (`src/authored-rules.ts:104`); no log, square root or absolute value is offered. |
| `ds-8` | No PCA, clustering or penalized regression | **Confirmed.** No such method in `src/` or `kernel/src/`: the clustering there is spatial (LISA, the space-time scan). One count is stale: the kernel has 31 modules, not 27. |
| `ds-10` | No workflow compiled to a notebook; no schema-drift diff on refresh | **Confirmed.** Dive Deeper links fixed lesson notebooks by step type (`src/dive-deeper.ts:16`); nothing diffs a refreshed table's columns against the last. |

**What this does not establish:** `ds-2`'s cost. Nothing here is measured, and `gains-audit-is-running` asks for a
before and after: the boot time and memory held against the number of projects on the device, and the time a tail
edit spends re-running the steps above it. Those come first when `ds-2` is built.

