# Audit — `apply_ruleset` (0.20.0): Real & Theoretical Gaps

_Created 2026-12-08 · Updated 2026-12-08_

**Audited state:** `next-batch-0.221` @ `03bcaf80` (`apply_ruleset` `0.20.0`).
**Files audited:** [`src/authored-rules.ts`](../../src/authored-rules.ts), [`src/rule-evaluation.ts`](../../src/rule-evaluation.ts), [`src/authored-application.ts`](../../src/authored-application.ts), [`src/run-ruleset.ts`](../../src/run-ruleset.ts), [`src/rulesets.ts`](../../src/rulesets.ts), [`src/ruleset-json.ts`](../../src/ruleset-json.ts), [`src/rule-editor.ts`](../../src/rule-editor.ts), [`src/ruleset-ui.ts`](../../src/ruleset-ui.ts), [`src/date-parts.ts`](../../src/date-parts.ts), [`src/rule-application.ts`](../../src/rule-application.ts), plus integration in [`src/core.ts`](../../src/core.ts) and [`src/app.ts`](../../src/app.ts).

---

## Executive summary

Since the October 2026 audit ([`rule-application-audit.md`](rule-application-audit.md)), `apply_ruleset` has made major architectural progress: bespoke ruleset code is gone, authored rules can compute arithmetic, dates, date parts, lag-1 differences, word matching, and `otherwise` defaults, JSON editing and live previews exist, and records flow as tables, points, or polygons.

However, rapid feature additions (direct evaluation, `otherwise`, word comparators, `datetime`, `datePart`, published-as-authored) have opened two distinct classes of gaps:

1. **Real implementation bugs & broken seams (11 concrete bugs)** — especially where direct evaluation, `datePart`, polygon output, forked published rulesets, and the visual editor fell out of sync.
2. **Real & theoretical expressiveness limits** — where `apply_ruleset` hits ceilings on everyday epidemiological, clinical, and GIS rules (unit dictionary walls, field-to-field comparisons, date cutoffs, "at least k of n" case definitions, unary math, cross-row/group references, multi-input rulesets, and ruleset reuse/governance).

---

## 1. Real bugs & broken seams in `0.20.0`

### A. Visual editor & Inspector bugs

1. **Word-matching rules (`contains` / `startsWith`) without `otherwise` are blocked from saving in the Rules view**
   - `src/rule-editor.ts:614-618` checks `else if (!otherwise.length)` and calls `compileAuthoredRuleset(...)` instead of checking `!evaluatedDirectly(...)`.
   - When a practitioner writes a word rule (e.g., `chief_complaint contains any of "vomit, diarrh"`) without also adding an `otherwise` or a computed column, `compileAuthoredRuleset` throws *"Rules that look for words are evaluated directly, not compiled to N3"*, setting `blocked: true` and disabling **Apply**.

2. **Computed & numeric `datePart` columns cannot be used in `IF` conditions in the visual editor (and break `Compare with a target…` editing)**
   - `src/rule-editor.ts:284-287` (`concludedChoices`) filters out `isComputed(c)` and numeric `datePart` (`epi-week`, `epi-year`, `month`, `weekday`).
   - Result: if Rule 1 computes a column (or **Compare with a target…** inserts `fwa:days` via `src/authored-rules.ts:517-520`), Rule 2's field dropdown does not list it, `kindOf()` falls back to `'term'` (`src/rule-editor.ts:298`), the comparator dropdown offers text operators instead of numeric operators, and the setting selector disappears.

3. **Inspector breaks on `datePart` conclusions and hides `otherwise` on published rulesets**
   - `src/ruleset-ui.ts:98-116` (`rulesList`) handles `conclusion.datetime` and `conclusion.compute`, but omits `conclusion.datePart` — rendering a broken `"c_epi_week is "` row in the Inspector.
   - `src/ruleset-ui.ts:388` and `src/ruleset-ui.ts:475` pass `otherwise: []` for published rulesets, hiding `7-1-7`'s three `No verdict` defaults in both Configure and Inspector.

4. **Forking a published ruleset ("Edit a copy of these rules on this step") produces a broken copy**
   - `src/ruleset-ui.ts:178-206` (`authorRulesOn`):
     - Drops `seeded.authored.otherwise` (all three `No verdict` defaults vanish when forking `7-1-7`).
     - Drops `parameter.unit` (QUDT IRI) on L203–L205, so `authoredUnitProblems()` immediately refuses the forked ruleset.
     - Clears `target.params.parameters = {}` (L178) instead of carrying over the pinned defaults/values, and ignores existing `target.params.bindings`.

5. **Downstream steps see bogus or missing columns before a run**
   - `src/app.ts:956-962` (`rulesAdd`):
     - Treats `datePart` and `datetime` conclusions as `!c.compute`, emitting the internal predicate `c_epi_week` instead of `c.column` (`epi_week`).
     - Returns `{computed: [], categories: []}` whenever `!node.params.authored`, so downstream widgets cannot see columns added by published rulesets (`7-1-7`) before running.
   - `src/app.ts:1884` (`candidateFields`) unconditionally skips `key === 'name'`, hiding any CSV/table column called `name` from `apply_ruleset`, and never auto-detects `date` or `datetime` columns (they all arrive as `term`).

6. **Settings cannot be used as compute operands in the visual editor, and deleting the last condition on `datePart`/`datetime` deletes the rule**
   - `src/rule-editor.ts:403-417` (`operandControl`) never lists `settings` even though the engine (`Operand = ... | SettingReference`) supports them.
   - `src/rule-editor.ts:879` only preserves unconditional rules for `isComputed`, not `isWrittenDateTime` or `isDatePart`.
   - `src/rule-editor.ts:433-444` (`computedProblem`) skips column-name and collision checks for `datetime` and `datePart`.

### B. Execution engine, parity, and validation bugs

7. **Polygon layers lose `category`, `method`, and `layerName` under direct evaluation**
   - On the N3 path (`src/run-ruleset.ts:133-145`), `output === 'polygons'` attaches `category`, `method`, and `layerName` so Map can classify polygons.
   - On the direct-evaluation path (`src/run-ruleset.ts:88-91`), that branch is missing completely — any polygon ruleset using `otherwise`, `contains`, `compute`, or `datePart` outputs polygons without `category`.

8. **Forward-chaining breaks when `datePart` (or `datetime`) reads a column written by a later rule**
   - `src/rule-evaluation.ts:254-257` only defers rules whose `isComputed` operands are not yet in `facts`. It does not check `isDatePart` (`c.datePart.date`) or `isWrittenDateTime` operands, so rule ordering causes false `missing` failures instead of forward-chaining.

9. **N3 vs. direct-evaluation parity breaks on `date`/`datetime` equality and string numerals**
   - **Dates on N3 path:** `src/authored-application.ts:283-285` (`authoredFacts`) emits `termFor(raw)` (`fwa:2024_01_15`) for `date`/`datetime` fields, while `compileAuthoredRuleset` emits `"2024-01-15"` — so `equals`/`notEquals` on a date matches in direct evaluation (`src/rule-evaluation.ts:141`) and silently fails under EYE N3.
   - **Numeric strings contradiction:** `src/ruleset-json.ts:108-111` permits numeric-looking string columns to be declared `kind: 'number'` (*"TEXT OF NUMERALS IS A NUMBER to the run"*), yet `src/authored-application.ts:221` (`readValue`) requires `typeof raw === 'number'`. Any CSV key column without a confirmed unit in `table_input` (so not in `numericKeys`) or any point property stored as `"12"` is rejected as unreadable.
   - **Misleading error messages:** `src/authored-application.ts:261` hardcodes *"that is not a number"* even when a `date` or `datetime` column is unreadable; `src/rule-evaluation.ts:385` reports *"because a column has an otherwise"* when direct evaluation was actually triggered by `contains`/`startsWith` or a name `datePart`.

10. **Published ruleset seams (`publishedAsAuthored`, `bindings`, `tableContract`)**
    - `src/run-ruleset.ts:18-25` (`publishedAsAuthored`) sets `parameters: []` (bypassing parameter unit checks) and skips `tableContractFailures` (which only runs on the N3 branch at L168–L172).
    - Conversely, the N3 published-ruleset branch (`src/run-ruleset.ts:158-184`) ignores `node.params.bindings` completely (`specFromPin` in `src/rulesets.ts:415` is only called in a unit test, never by the executor).
    - `src/run-ruleset.ts:119` hardcodes `type: 'number'` for all authored parameters on the N3 path, preventing authored text parameters.

11. **Incomplete validation in JSON editor & unit checks**
    - `src/ruleset-json.ts:157-174` validates `predicate` on conclusions, but never validates `compute` (`operator`, `left`, `right`), `datePart` (`part`, `date`), `order`, `parameters`, or `otherwise` paths — and skips `RULE_CEILING` whenever `evaluatedDirectly` is true.
    - `src/authored-rules.ts:467-475` checks unit agreement for `field ± field` but ignores `field ± setting` (a setting in hours subtracted from a field in minutes passes unchecked).
    - JSON authoring has a sharp `fwa:` inconsistency: `equals`/`notEquals` on `term` columns require `fwa:` prefix (`"fwa:female"`), whereas `contains`/`startsWith` forbid it (`"female"`), and `rulesetTemplate('words')` emits plain `"gastrointestinal"` in `then.value` (`src/ruleset-json.ts:244`) without `fwa:`.

---

## 2. Real expressiveness gaps (where practitioners hit walls)

Even with all 11 bugs above fixed, `apply_ruleset` hits hard capability ceilings on common public-health, clinical, and GIS tasks:

### 1. Hardcoded 45-word unit wall (`UNIT_IRIS`)
- `src/authored-rules.ts:365-374` refuses to run if any read numeric column or setting lacks a QUDT `unit` IRI.
- Yet `src/ruleset-ui.ts:158-167` resolves typed units against a 45-entry map (`UNIT_IRIS`).
- Common epidemiology, clinical, and environmental units — `cells/µL` (CD4), `copies/mL` (viral load), `mg/dL`, `g/dL`, `mmHg`, `µg/m³`, `ppb`, `ppm`, `weeks`, `months`, `per 100,000`, `USD`, `score`, `index`, `ratio`, `m²`, `ha`, `km²` — all resolve to `undefined`, making it impossible to author rules over them in the UI without editing raw JSON and inventing QUDT URIs.
- Every parameter is also forced to carry a unit even when it is a dimensionless multiplier or a calendar year (`WrittenDateTime.year`).

### 2. No field-to-field comparisons (`colA > colB`, `colA == colB`)
- `AuthoredCondition.value` (`src/authored-rules.ts:75`) only allows literals or `SettingReference`, never `{field: string}`.
- Checking `reported_cases > population`, `end_date < start_date`, or `lab_result == clinical_dx` cannot be written directly. Numeric comparisons require a dummy subtraction rule plus a second rule checking `> 0`; text/category cross-column equality (`colA == colB`) cannot be expressed at all.

### 3. No date-to-date comparisons or calendar operations
- `src/authored-rules.ts:460-464` explicitly forbids `>`, `<`, `≥`, `≤` on `date`/`datetime` fields.
- A fundamental surveillance/policy question — *"was this case before or after policy rollout on `2019-07-01`?"* — cannot be written as `onset_date >= 2019-07-01`. You must synthesize a constant date column (`on: "2019-07-01"`), subtract them, and test `days >= 0`.
- Also missing from `src/date-parts.ts`: calendar `year` (distinct from `epi-year`, which shifts in late December / early January), `quarter`, `ISO week`, `day-of-month`, and date offset arithmetic (`date + 14 days`).

### 4. Combinatorial blowup on "at least k of n" case definitions
- Because rules are strict DNF (OR of AND groups) with no counting/scoring primitives and a 64-disjunct ceiling (`src/authored-rules.ts:207`), classic syndromic/clinical case definitions such as *"fever AND at least 2 of {cough, dyspnea, sore throat, myalgia, anosmia, diarrhea}"* require C(6,2) = 15 OR-groups (and "at least 3 of 8" requires 56 groups, nearly exhausting the ceiling in one rule).
- There is also no `in` / `notIn` list comparator for categorical columns (`country in [Kenya, Uganda, Tanzania]` requires repeating the whole AND group once per country).

### 5. Minimal arithmetic & text toolkit
- **Math:** Only binary `+`, `-`, `*`, `/` exist. No `abs`, `round`, `floor`, `ceil`, `min`, `max`, `log`/`ln`, `sqrt`, or `pow`. Even `abs(a - b)` requires 3 chained rules; computing BMI (`kg / m²`), log viral load (`log10(vl)`), or clamping negative intervals to 0 requires awkward multi-rule chains or is impossible (`log10`, `sqrt`, `round`).
- **Numeric / computed `otherwise`:** `otherwise` (`src/authored-rules.ts:141`) only sets static string categories — you cannot coalesce missing values (`coalesce(date_onset, date_report)`) or give a computed column a numeric fallback.
- **Text matching:** Word boundary matching relies on `" flu "` (which `src/authored-rules.ts:43-44` notes misses `"flu"` at the start and `"stomach flu"` at the end of a string). No whole-word match, no `endsWith`, no regex, and no string concatenation/formatting (e.g., building `2024-W12` from `epi-year` + `epi-week`).

### 6. Single-input lock-in & narrow cross-row model
- `src/run-ruleset.ts:58` and `src/run-ruleset.ts:160` always read only `inputs[0]`. A ruleset cannot combine two inputs (e.g., row values against a second threshold/lookup table, or facilities + study-area summary) without pre-joining via `relate_table`.
- Cross-row access (`AuthoredOrder`) only reaches lag-1 (`previous: 'row'|'day'|'week'|'month'`). There is no rolling window (7-day moving average/sum), running cumulative total, group-level aggregate (`row.value / group_sum`, `row.value > group_median`), or `next` row (lead-1, e.g., duration until next visit).
- On geometry layers (`points`, `polygons`), rules still cannot read intrinsic geometry quantities (area, perimeter, centroid lon/lat, vertex count) unless an upstream widget first materializes them as attributes — the same open gap noted in [`rule-application-audit.md`](rule-application-audit.md).

---

## 3. Theoretical & architectural gaps

### 1. The N3 vs. direct-evaluation split is widening into two different languages
- Originally, every authored rule compiled to monotonic N3 and ran through EYE WASM, guaranteeing semantic proofs and uniform provenance.
- Today, most realistic rulesets bypass EYE completely (any `compute`, `datetime`, `datePart`, `otherwise`, `contains`, `notContains`, `startsWith`, or `notStartsWith` switches to `evaluateAuthored`).
- Consequences of the split:
  - **Conflict semantics diverge:** On the N3 path (`src/authored-application.ts:311-313`), two disagreeing rules throw a fatal run error; on the direct path (`src/rule-evaluation.ts:329`), the run succeeds, leaves the cell blank, and records a `ConclusionsConflict` issue.
  - **Ceiling enforcement diverges:** `RULE_CEILING = 64` blocks N3 rulesets, but is not enforced for direct-evaluated rulesets.
  - **Receipt semantics diverge:** The N3 path emits actual N3 rules + EYE conclusions; the direct path emits `rules: ''`, `conclusions: []`, and synthesized `evaluatedRecordFacts` (`src/run-ruleset.ts:95-103`) — meaning the rules themselves are absent from the receipt's `rules` field, contradicting `src/authored-application.ts:367` (*"so it carries the rules themselves — which is the stronger thing, and the reason this is reproducible at all"*).
  - **Preview parity diverges:** Published N3 rulesets still show no live preview in Configure (`src/ruleset-ui.ts:372-385`), while direct-evaluated rulesets do — even though `evaluateAuthored` could preview pure N3 rulesets synchronously too.

### 2. No project-level ruleset library, versioning, or evidence `basis` for practitioner-authored rulesets
- Published rulesets are compiled into the app bundle (`src/rulesets.ts:24-27`) — only 3 distinct rulesets ship (`extract-contract`, `compare-level-to-elevation`, `seven-one-seven`).
- Practitioners cannot save an authored ruleset as a reusable project asset with a `basis`/citations (`evidence`), `version`, and `role` bindings across workflows. Downloading and re-uploading `.ruleset.json` copies it per step with no version tracking and carries no `basis`/`evidence` field.
- Once a step switches to `authored`, `src/ruleset-ui.ts:503` traps it in `openRuleEditor` with no UI path to switch back to a published ruleset without deleting the node.

### 3. Scale & performance ceiling on the N3 path
- On the N3 path, `authoredFacts` serializes every row into N3 text and runs EYE WASM over the whole dataset in one pass. For large line lists (10K–100K rows), pure classification rules without `otherwise`/`compute` take the much slower EYE path, whereas adding a single `otherwise` switches to fast synchronous JS evaluation in `evaluateAuthored`.

---

## 4. Recommended prioritization

### Tier 1 — Immediate bug fixes (high impact, localized)
1. Fix `src/rule-editor.ts:615` (`!evaluatedDirectly(...)` instead of `!otherwise.length`) so word-matching rules without `otherwise` can be saved.
2. Fix `src/rule-editor.ts:284-287` (`concludedChoices`) to include computed and numeric `datePart` columns with `kind: 'number'`.
3. Fix `src/ruleset-ui.ts:98-116` (`rulesList` for `datePart`), `src/app.ts:956-962` (`rulesAdd` for `datePart`/`datetime`/published rulesets), and `src/ruleset-ui.ts:178-206` (`authorRulesOn` preserving `otherwise`, `parameter.unit`, defaults, and bindings).
4. Fix polygon `category`/`method`/`layerName` on the direct-evaluation path (`src/run-ruleset.ts:88-91`) and `isDatePart` forward-chaining wait (`src/rule-evaluation.ts:254-257`).
5. Include the serialized authored rules in direct-evaluation receipts (`src/run-ruleset.ts:95-103`) so provenance records what actually ran.

### Tier 2 — Highest-leverage flexibility unlocks
1. **Unblock units:** Allow arbitrary declared unit strings (comparing normalized unit strings when no QUDT IRI is known, or expanding `UNIT_IRIS` and supporting dimensionless ratios/counts explicitly) so clinical, lab, and environmental columns are not locked out.
2. **Field-to-field & date comparisons:** Allow `{field}` on the RHS of conditions, `in`/`notIn` list comparators for categories, and `<`, `≤`, `>`, `≥` on `date`/`datetime` against literal dates or another date field.
3. **Common epi/clinical transforms:** Add `abs`, `round`, `min`, `max`, `log10`, `coalesce` (or numeric/field `otherwise`), whole-word text matching, and calendar `year` / `ISO week` in `datePart`.
4. **Case-definition counting:** Add an *"at least N of these conditions hold"* group combiner (alongside `all` and `any`) so clinical case definitions do not explode DNF.

### Tier 3 — Strategic architecture
1. **Unify the N3 vs. direct-evaluation contract:** Align conflict behavior, receipt format, and live preview across both paths (using `evaluateAuthored` as the live preview engine for published N3 rulesets too).
2. **Project-level reusable rulesets:** Allow practitioners to save and share authored rulesets across workflows in a project with citations (`basis`), role bindings, and version pinning.

---

## Validation of the findings (2026-12-08)

Each bug in section 1 was checked against the code at `a152dfed` (Apply ruleset 0.21.0), by reading it. None was
reproduced in a browser. Findings are named ruleset-1 to ruleset-11, in the order of section 1.

| Finding | Verdict | What the code shows |
| --- | --- | --- |
| ruleset-1, word rules blocked without an otherwise | Confirmed | `rule-editor.ts` compiles when nothing is computed and there is no otherwise; `compileAuthoredRuleset` throws on a word comparator. |
| ruleset-2, computed columns not offered to conditions | Confirmed | `concludedChoices` leaves out computed values and numbered date parts; `kindOf` falls back to `term`. **Compare with a target…** writes such a rule. |
| ruleset-3, Inspector: date parts, and a published ruleset's otherwise | Confirmed | `rulesList` has no `datePart` branch. 7-1-7 2.0.0 carries three otherwise defaults, which neither call passes. The date-part half was introduced in 0.20.0, today. |
| ruleset-4, editing a copy of a published ruleset | Confirmed | `authorRulesOn` copies no `otherwise`, keeps each setting's `unitLabel` but not its `unit`, and sets `parameters` to `{}`. |
| ruleset-5, columns announced before a run | Confirmed | `rulesAdd` counts a date part or a written date as a category, under the rule's internal name. It announces nothing for a published ruleset. `candidateFields` skips a column called `name` and offers no column as a date. |
| ruleset-6, settings as operands; removing the last condition | Confirmed | `operandControl` lists no settings. Removing the last condition keeps the rule only where it computes. `computedProblem` checks only computed values. |
| ruleset-7, polygons evaluated directly | Confirmed | The direct path spreads the values into properties and sets no `category`, `method` or `layerName`. |
| ruleset-8, a date part reading a date a later rule writes | Confirmed for date parts | Only computed values wait for a later rule. A written date and time reads the record's own cells, so that half does not apply. Introduced in 0.20.0, today. |
| ruleset-9, the reasoner and direct evaluation disagree | Confirmed | For a date, the facts write `fwa:2024_01_15` and the compiler writes `"2024-01-15"`, so date equality never matches on the reasoner path. `readValue` reads only typed numbers, although the JSON check says numerals are numbers to the run. The unreadable message always says "not a number". The method sentence says "a column has an otherwise" for word rules. |
| ruleset-10, published ruleset seams | Confirmed, one point excepted | The reasoner path ignores `bindings`; the direct path skips `tableContractFailures`; `specFromPin` is used only by a test. **Not a defect:** settings are numbers by design (`Record<string,number>`), so the hard-coded `type: 'number'` does not block anything. |
| ruleset-11, JSON and unit checks | Confirmed | The JSON reader checks a conclusion's predicate only. A sum or difference with a setting is not unit-checked: only `{field}` operands are compared. The `fwa:` difference between equals and word comparators is as described. The 64-rule ceiling is the compiler's, for N3; it is not applied to direct evaluation, and adding it there would be a limit nobody decided. |

From sections 2 and 3, these factual statements were checked and hold:

- Three rulesets ship: `compare-level-to-elevation`, `extract-contract` and `seven-one-seven`.
- On the reasoner path two disagreeing rules stop the run (`authored-application.ts`). On the direct path the cell is left empty and the conflict is reported.
- A direct-evaluation receipt carries `''` for its rules.
- A step with rules written on it always opens the rule editor. The Inspector has no way back to a published ruleset.

Settled elsewhere, and not to be acted on from this audit alone:

- ISO weeks are added only if asked (TODO 0.221 (d)).
- A cap or ceiling needs the practitioner's decision.

The expressiveness gaps in section 2 are proposals. Which to take up is the practitioner's call.

## Fixes (2026-12-08)

Every finding was fixed in Apply ruleset 0.22.0, on branch next-batch-0.221. Each fix has a test that failed before it:

- `tests/apply-ruleset-audit.test.mjs`: ruleset-7, 8, 9, 10 and 11.
- `tests/apply-ruleset-audit-surfaces.test.mjs`: ruleset-3, 4 and 5.
- `tests/apply-ruleset-audit.browser.mjs`: ruleset-1, 2 and 6, and the Inspector half of ruleset-3.

| Commit | Findings |
| --- | --- |
| `b809e2b5` | ruleset-7, 8, 9, 10, 11 (engine) |
| `0ab60270` | ruleset-3, 4, 5 (Inspector, copy, announced columns) |
| `822b00a7` | ruleset-1, 2, 6 (rule editor) |

What the tests do not establish:

- **The table contract on the direct path (ruleset-10).** The check is now made. No shipped ruleset that is evaluated
  directly declares a contract, so no test fails without it.
- **Text numerals (ruleset-9, second half).** Decided by the practitioner, 2026-12-08: alert, and offer to read them
  as numbers. The rules still read only typed numbers, so worked example D's lesson stands. The offer already existed
  on Point data's Data quality tab (experiment 117); the step's warning now offers it too (Apply ruleset 0.22.1), and
  the JSON check's comment no longer says text numerals are numbers to the run.

Two tests changed what they expect:

- A published ruleset's preview now shows its otherwise. compare-level-to-elevation shows five blocks, not four.
- A category typed in JSON is spelt as the rules view writes it. "influenza-like" is read as "influenza like". The rules
  view always wrote it that way.
