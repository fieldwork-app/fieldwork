# Tests that pass on the wrong text, and tests that fail on the right behaviour

_Created 2026-11-30 · Updated 2026-11-30_

Asked by the practitioner, 2026-11-29, on learning that a browser test had passed on a release note: *"The pass by
accident is kind of alarming. If tests pass because a grep passes and the grep succeeds on a note, it's possible that
many tests pass because of a similar approach."* Then: *"So those kind of tests result in false positives (false
success). What about false negatives?"* Both are measured here, false successes first because they hide defects.

**Result.** Of 192 tests in the 71 files that read a whole container, **six were passing on text nobody could see**:
two on the hidden N3 tab, four on closed folds. Each now asserts what a person sees, and all six still pass, so no
hidden defect was behind them; the app was right and the tests did not check it. Beside them, the Append rows test
found on 2026-11-29 that passed on a release note while the behaviour it claimed was missing. Of 17 gate failures read
from this session's logs, 7 were real defects and 10 were wording, timing or unclear.

## How a test passes on hidden text

Playwright's `toContainText` reads all of an element's text, `textContent`, folded and hidden included. An assertion
on the whole Inspector, `main` or `body` therefore passes on anything inside it: a release note in the closed
*Version* fold, a rule in the closed *Rules* fold, the N3 receipt in a tab not on screen. Found 2026-11-29: the Append
rows test claiming *a step that stops a run says why* passed because 0.7.0's release note held the same words, while
the step's Result said *Not run yet.*

## False successes, measured

The 71 browser test files holding at least one `toContainText` on `#inspector-content`, `main`, `body` or `.inspector`
were run three ways, Chromium, on `28a1d31c` plus the fixture change.

| Run | Instrument | Failed of 192 | What the failures were |
| --- | --- | --- | --- |
| 1 | The widget identity block (the Version fold and its release notes) removed as drawn | 2 | Both are tests of that block (the widget catalog, the version notes). **No other test relied on release notes.** |
| 2 | Every closed fold's contents and every hidden element removed | 156 | **The instrument failed**: the app hides and later shows real controls, and removing them broke the app. Not a measurement |
| 3 | Whole-container assertions read visible text only (`useInnerText`), case ignored | 6 | Each traced to where its words were (below) |

Run 3 first failed 17: visible text carries the page's CSS capitals (*RESULT*) and SVG text has none, so the switch
was narrowed to whole containers and case. The instrument was checked before use: an assertion on a folded release
note passes normally and fails under it.

| Test | Its words were in | Fixed to |
| --- | --- | --- |
| `hagelloch-secondary-cases` | the hidden N3 tab's receipt preview, while Results was not open | the `secondary_cases` column header in Results |
| `hagelloch-who-infected-whom` | the same | the `serial_interval_days` column header in Results |
| `rule-editor` (*busy · 20 deaths*) | the closed *Rules* fold | open the fold, read `.authored-rules` |
| `rules-previous-row` | the closed *Rules* fold | open the fold, read `.authored-rules` |
| `catalog` (*summarize_hull 0.5.0*) | the closed *Version* fold | open the fold, read `.widget-identity` |
| `version-supersession` (*What changed in*) | a fold inside a closed fold | open both, read the summary |

**Two instruments stay** in `tests/fixtures.mjs`, off unless asked: `FIELDWORK_STRIP` removes whatever selectors it
names as they are drawn, and `FIELDWORK_VISIBLE_TEXT` makes whole-container assertions read visible text
(`FIELDWORK_WHERE` adds where each assertion's words are and what hides them).

## Holding it

`npm run validate:test-assertions`, in the gate: whole-container text assertions are counted, **139 in 70 files on
2026-11-30**, and the count may only fall. Not forbidden, because most are sound (a page that must not show `{{`, a
whole Inspector that must not say *Choose a node*); counted, so a new one is a choice. The widget identity block is
wrapped (`.widget-identity`) so it can be measured again.

## False failures, measured

Every gate log kept this session (29 runs) was read. One run failed 376 tests at once, the machine and not the code;
the other failures, 17 in 8 runs:

| Class | Count | Examples |
| --- | --- | --- |
| A real defect | 7 | six contrast failures on the manual's contents links (fixed in 0.207.0); a worked example's manual filling a field that had been removed |
| A deliberate change the test did not know | 4 | *"needs a connection"* against *"Needs a connection."*; the version; two import-status sentences reworded on purpose |
| A false success exposed | 1 | the Append rows test above |
| Environment or timing | 4 | three clicks timing out at 15 s on a node or button not yet stable; an example check past its 240 s limit |
| Cannot tell from the log | 1 | a map legend missing a phrase (0.204.6); the next gate was green |

So 7 of 17 red results were defects, and half of the rest were wording. A gate log now names the commit it gated
(`Gating <sha>`); the older ones did not, so whether a test or the code changed between a red run and the next green
one could not be read for them.

## Proposed, not done

- **Wording that is incidental is asserted as facts.** Where a sentence is product text a person must read (an error,
  a refusal), it stays asserted whole. Where it is incidental, the test asserts what the sentence carries, its counts
  and names. Decided case by case as tests are touched, not as a sweep.
- **Negative assertions wait for content.** `not.toContainText` on a container that has not drawn passes trivially;
  each should follow an assertion that the container holds its real content. Not yet measured.
- **A test that passes only on a re-run is fixed, not re-run.** Counting re-runs per test needs a record across gates;
  none is kept yet.

## Not established

That the 132 whole-container assertions that passed run 3 check what they claim: they pass on visible text, which is
necessary, not sufficient. That SVG text (charts, maps) is not relied on hidden: run 3 could not judge it. That the 17
gate failures are typical: they are one session's.
