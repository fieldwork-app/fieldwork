# 254 · The projection contract, made general

_Created 2026-12-13 · Updated 2026-12-13_

**Status:** asked 2026-12-13: what is settled, what was built against it, and what the practitioner's words of
2026-12-12 and 2026-12-13 left open, decided the same day (below). Built the same day: a failure is a finding (0.24.0), the
contract as SQL, and ruleset 1.1.0 with P2 and the citation note. Follows
[115](115-decomposing-the-projection-extract.md) and [140](140-provenance-as-a-port.md).

## The question

Apply ruleset's **Published projection extract** (`urn:fieldwork:ruleset:extract-contract` 1.0.0) reads as AR6's,
though it was made generic twice. What is it still missing?

## Already settled

This was settled before, and is not re-opened here:

- **2026-10-15, in [115](115-decomposing-the-projection-extract.md)** (the practitioner: *"P1 in 115 is potentially a
  ruleset. The ruleset widget establishes the contract. AND/OR The user must know what fields are required so must
  feed a table that has the right shape and metadata to pass the rules. P2 — Provenance is something we can check if
  uploaded or not and can be flagged as an alert, not a blocker. The user must know where the data came from and can
  note that down in an Inspector field. P3 is an input widget knob (unique values required for column x)."*). P1: the
  contract is the ruleset's own declaration, and *"a table that cannot satisfy the declaration does not reach the
  rules"*; no new widget, and no power in the ruleset itself to stop a run. P2: provenance is an alert, not a blocker.
  P3: unique values are a knob on the input.
- **2026-10-25, in [todo-history](../todo-history.md)** (*"AR6 as a ruleset — and this was settled on 2026-10-15, not
  today"*): a field mapping from the old widget's constants to the ruleset format, supporting P1. The practitioner:
  *"I remember the AR6 ruleset work as it was a significant amount of time."*
- **2026-10-26, in [140](140-provenance-as-a-port.md)**: a ruleset whose data carries obligatory citations requires
  a provenance port, and *"if the user does not connect the required provenance port it results in error and no
  output."* The same day, the obligation text was made editable (direction `fieldwork-bounds-what-it-controls`).

## What was built against it, 2026-12-13

From [`rulesets/extract-contract/1.0.0.json`](../../rulesets/extract-contract/1.0.0.json) and the code that reads it:

| Part | What it holds | What the code does | Against what was settled |
| --- | --- | --- | --- |
| Rules | `value_mm` recorded → `Readable`, not → `Unreadable` | Run; an `extractRow` column | Nothing in Fieldwork or the example reads `extractRow` |
| `tableContract` | the six key columns; units metre or millimetre; `family` ∈ {`with_vlm`, `without_vlm`} | [`tableContractFailures`](../../src/rulesets.ts) (`src/rulesets.ts`:264–292), on both of Apply ruleset's paths (`src/run-ruleset.ts`:85–90, :184–191): a failure stops the run | As P1: the table does not reach the rules. 115 had recommended flagging the family and the unit and refusing only missing keys, before the decision |
| `declares` | version 20210809, baseline 1995–2014, basis kind, the mm-to-m note, the family values | Read by no run code | P2 asks for them to be checked and flagged as an alert; nothing checks them |
| `basis.evidence` | three DOIs | Onto the receipt's ruleset citation, so the provenance record | Not onto a map's credits |
| `obligation` | the citation terms, and *"The run stops with an error and produces no output"* | Shown in the Inspector | 140's provenance port is not built (140 reads `asked`), so the stop it describes does not happen |

The check is general code and names no dataset. Every value it is given is AR6's.

## What is new since

- **2026-12-12**, the practitioner: *"We already revised this ruleset twice to make it generic and it still ends up
  hard coded. This could mean our abstraction of the example scenario […] to a ruleset was not complete. The citation
  conditon itself could have been just associated evidence. There could be a field, special note, that informs the
  user of the citation conditions."*
- **2026-12-13**, the practitioner: *"We need the AR6 ruleset also expressed in the SQL widget as a validation that
  it's not a hardcoded ruleset."*

## What that leaves open, for the practitioner

1. **The citations.** 2026-12-12 says the citation condition could be associated evidence with a note. 140 says a
   missing provenance connection is an error with no output. Does the note replace 140's port, or sit beside it?
   Fieldwork already has a note that travels with a source: `InputProvenance`'s citation and licence attribution
   (`src/input-provenance.ts`:32–80), which reach a map's credits (`src/map-communication.ts`:268–290).
2. **Where the table's description lives.** Under P1 the ruleset declares the key columns, the unit and the family
   values. Each also has a place on the table itself: key columns on Tabular data, a column's unit and codes in
   **Describe columns…** (`src/column-metadata.ts`:25–34), and values outside the codes are already flagged
   (`ValueNotCoded`, `src/column-profile.ts`:101–107). Is the abstraction 2026-12-12 calls incomplete that these were
   put in the ruleset rather than on the table, with the ruleset then reading the table's description?
3. **Whether a failure stops the run.** As built, a table outside the contract does not reach the rules, as P1 says.
   *Diagnose, never refuse data* (2026-11-02) was said of uploads; whether it also covers a ruleset refusing a table
   is not settled.
4. **P2 is not built.** The declarations are not checked at all. That is a gap against a decision, not a question.

## Decided, 2026-12-13

The practitioner, on the three questions above: *"For #1 - beside it. For #2, the user is responsible for identifying the required columns and provenance as required
by the AR6 projection. For #3, diagnose never refuse if the table is valid (esp SQL expression)  outside of provenance
requirements."*

1. **The citations:** a note that travels with the source, beside 140's provenance port, not in place of it.
2. **The table's description:** the practitioner identifies the columns and the provenance the AR6 projection
   requires. The ruleset says what is required; the table they feed states it.
3. **A failure:** where the table is valid, a contract failure is diagnosed and the run goes on, flagged on the step
   and in the data quality dialog. Provenance requirements are outside this, and stay as 140 decided. This changes
   P1's *"does not reach the rules"* for a valid table.

## Built, 2026-12-13: a failure is a finding (Apply ruleset 0.24.0)

`tableContractFindings` (`src/rulesets.ts`) replaces `tableContractFailures`: each failure is a data issue on the
step, in the ontology's kinds (**Field missing**, **Not among its codes**, and a new **Unit not read**,
`fw:UnitNotRead`), on both of Apply ruleset's paths, and the rules run.
`tests/a-valid-table-outside-its-contract-is-diagnosed.test.mjs` (2) failed before the code with *"Published
projection extract cannot read this table"*; the fast checks (35) and the ruleset and sea-level browser tests (15)
pass in Chromium. What was left then is below, under **Built: ruleset 1.1.0**.

## Built, 2026-12-13: ruleset 1.1.0, P2 and the citation note

`rulesets/extract-contract/1.1.0.json`, beside 1.0.0, which a saved workflow keeps running on:

| Part | 1.0.0 | 1.1.0 |
| --- | --- | --- |
| The family's meaning | a row outside the pair *"is refused rather than averaged in"* | flagged on the step as not among its codes, still read, not to be averaged in |
| What the source must say | nothing | `requiredDeclarations`: the dataset, `doi:10.5281/zenodo.5914709`; the licence, `CC-BY-4.0` |
| Citation note | none | `basis.citationNote`: the three works, each with its DOI |
| *How to acknowledge it* | connect the step's provenance output, which does not exist | describe the table's source, and put the three works on what you show |
| *If you do not* | *"The run stops with an error and produces no output"*, which did not happen | the step is flagged and the figure is still drawn |

**P2, finished.** The practitioner, 2026-10-17: *"The input table should carry those citations and those can be
checked as required in the ruleset widget."* Three pieces:

- `sourceDeclarationGaps` (`src/rulesets.ts`) compares each declaration with what the steps upstream say of their
  source (`provenanceOf`, every ancestor, as a map's credits read them). A DOI is read from the citation or a DOI
  address, a licence is any but `unstated`. Unstated, or stated otherwise, it is a **Not declared** gap on the step,
  on both of Apply ruleset's paths; the run goes on. A `text` or `version` declaration has no place on a source and
  is said to be unchecked.
- **Describe source…** on Tabular data (`src/source-dialog.ts`): the field 115 said P2 needed. None existed: Tabular
  data told the practitioner to state the source in Describe columns, which has no such field.
- The `declares` constants (baseline, basis kind, the conversion) are not checked against the table: they are the
  ruleset's statements about the dataset, and nothing on a table states them. The DOI is version-specific, so naming
  it states the dataset version.

**The citation note** sits beside the references in the Inspector and the chooser, with what the table's source must
say (`citationAndSource`, `src/ruleset-ui.ts`), and reaches the receipt with the basis. It is not on a map's credits:
carrying it there is 140's port.

**Validation, 2026-12-13, Chromium.** `tests/a-ruleset-checks-what-the-table-says-of-its-source.test.mjs` (5), failing
before the code: no source gives both gaps and the rows still come out; both stated gives none, and the output
downstream raises none of its own; another DOI or licence is named against the declared one; 1.0.0 is not newly
flagged. `tests/describe-a-tables-source.browser.mjs`: the note and the declarations in the Inspector, *2 undeclared*,
Describe source filled, and the next run raising nothing. The sea-level walkthrough, with its manual moved to 1.1.0
and a Describe source step on each AR6 table (example repository, not yet pushed), passes. **What it does not
establish:** WebKit; that a gap reaches the receipt's N3 (it is an alert only); that a map's credit reads well from a
described source; that the note's words are the authors' terms (they were written here and await the practitioner's
reading); 140's port.

## The SQL test, run 2026-12-13

As SQL now shows the contract as a query of its own, made by `contractSql` (`src/sql-equivalent.ts`) from what the
ruleset declares; the line *"that check is not SQL"* is gone. `tests/the-ar6-contract-in-query-tables.test.mjs` (3)
runs that query with Query tables' own function, `queryTables`, on the same table as the step, failing before the
code:

| Table | The step finds | The query finds |
| --- | --- | --- |
| The example's shape, two families | nothing | no row |
| A third family, `with_gia`, on 2 rows | Not among its codes: family, `with_gia`, 2 | the same |
| No `quantile` column | Field missing: quantile | the same |

The rules' query was already held to the step on the same shape (`tests/apply-ruleset-sql.test.mjs`).
`pragma_table_info` works in the sql.js Fieldwork ships. **The unit is not expressible over the rows**: it is the
table's stated unit, so the query names it in a comment and the step alone checks it. That is the one part of the
contract that is a statement about the table rather than about its rows, which is decision 2's reason for the
practitioner to state it. `tests/apply-ruleset-sql.browser.mjs` draws the contract's query in the Inspector
(Chromium). **What it does not establish:** that the other published rulesets' contracts are expressible; that a
practitioner reads the two queries as one ruleset.

## The SQL test, committed to before the result

The practitioner's test: if the ruleset is general, it can be written in **Query tables with SQL** over the same
table, and the two give the same result. Today the SQL Apply ruleset shows covers the rules and says of the contract
*"that check is not SQL"* (`src/sql-equivalent.ts`). Committed to before it is run, on the sea-level example's
projections table:

- **The rules.** `CASE WHEN value_mm IS NOT NULL AND TRIM(value_mm) <> '' THEN 'Readable' ELSE 'Unreadable' END AS
  extractRow` in Query tables gives the same `extractRow` on every row as Apply ruleset.
- **The family values.** `SELECT DISTINCT family FROM projections WHERE family NOT IN ('with_vlm','without_vlm')` gives
  no rows, and on a copy with a third family gives exactly the value the contract reports.
- **The key columns.** `SELECT name FROM pragma_table_info('projections')` lists the six, and on a copy without
  `quantile` the one missing is the one the contract names. If sql.js does not offer `pragma_table_info`, that is
  recorded as found.
- **The unit** is the table's stated unit, not a value in its rows, so SQL over the rows cannot see it. That is
  recorded as the finding it is.

A test holds each, seen failing first where it asserts what Fieldwork does not yet do. It passes if every part agrees
or is recorded as not expressible, with the reason. The result is above, under **The SQL test, run 2026-12-13**.

## What this does not establish

- That the AR6 values are right; both read the same file.
- That the other bundled rulesets, `compare-level-to-elevation` and `seven-one-seven`, are general.
- How rulesets are curated and read from a repository, item 4.
- Whether P3, the unique-values knob, was built; not looked at here.
