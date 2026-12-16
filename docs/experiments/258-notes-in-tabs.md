# 258 · Notes in tabs: the notes, the plan, and one tab for each target

_Created 2026-12-15 · Updated 2026-12-15_

**Status:** tried 2026-12-15: proposed and agreed the same day (the practitioner: "Agree with Notes suggestions"), built
on the 0.232 branch. Open until the practitioner's observation below; it closes when they have used the tabs on a
project with more than one target.

## The question

The practitioner, 2026-12-15: *"Perhaps we need to divide up the Notes page into tabs - Plan with Notes Audit, then tabs
for whatever render targets were checked. Thoughts?"*, then *"Or tab for target (publication, gallery, etc) with outline,
notes audit? You can suggest the best way to organize"*.

Notes is one long page. Its plan comes first, then one outline for every target together, then the notes filed by
section, with a top bar holding the drafts and **Notes audit**, a dialog with a tab for each target.

## What exists

| Part | Belongs to | Where it is now |
| --- | --- | --- |
| The notes, filed by section | every target: one note fills a part in each target that has it | the page's body |
| The plan, one part per slot | every target: a slot shared by targets is planned once | above everything |
| The outline and its coverage | each target: its parts, in its order | one list for all targets, above the notes |
| The notes audit | each target | a dialog, one target at a time as tabs |
| The draft | each target | full screen, from the top bar |

## The design

Tabs under the top bar: **Notes**, **Plan**, then one tab for each target the project writes towards, in the order
ticked.

- **Notes**: the notes as now, where writing happens. Notes opens on it.
- **Plan**: the plan as now. Shown once a target is ticked.
- **A target's tab**: that target's outline (its parts, which notes fill each, what is empty, its coverage), then its
  notes audit, in the tab rather than a dialog. A gallery or a story map has no outline: its tab says what it draws.
  The story map's tab holds **How to make a story map**.
- **The top bar stays as it is**, with the **Draft** buttons, so a draft opens from any tab. **Notes audit** leaves
  the top bar, since each target's tab holds its audit; the draft's own bar keeps it, as a dialog.
- The tab chosen is kept while the project is open, so a note written and saved returns to the same tab.

**Not by target for the notes**, because one note fills a part in each target that has it: "what you write follows you
between formats". Split by target, a note would be copied into each tab or missing from all but one.

## Validation it commits to

- A browser test, failing first: Notes opens on **Notes**; **Plan** and a tab for each target are offered; a target's tab
  holds its own outline and audit and not another's; a story map's tab holds **How to make a story map**; the tab chosen
  survives saving a note.
- The tests that read the plan, the outline and the audit (five files) find them in their tabs.
- The local gate, on Chromium.

## Validation record, 2026-12-15

- tests/notes-tabs.browser.mjs failed before the change (no tab list) and passes after it: the four tabs on the
  sea-level example, Notes shown first with no plan, outline or audit on it, each target's tab with its own coverage
  and audit, the story map's with How to make a story map, the tab kept across a trip to the canvas. Chromium.
- Of the browser tests that open Notes (110 tests in their files), 101 passed, 4 skipped and 5 failed before they were
  pointed at the tabs: identity, outline (two), plan and the story-map how-to. They pass now. Chromium.
- Found while building it: a note saved from a target's tab returns to that tab, so its card is in **Notes**, not in
  view. That is the design (the tab is kept), and it is what a practitioner may find surprising.
- The practitioner, on seeing it: "For audit it may look like repetition indeed." In a target's tab the audit listed
  the same parts as the outline above it. The tab's audit now leaves its parts list out, and each written part's length
  against what is asked moved onto its outline row. tests/notes-tabs.browser.mjs and tests/plan.browser.mjs were changed
  first and failed (the parts list was still there, no length on the outline); both pass after. Chromium.

## For the practitioner to observe, written before the result

On a project with a publication and a story map: whether the tabs make the plan and each target's gaps easier to find
than the long page did, or whether moving between a note and its target's coverage now takes too many clicks.

## What this does not establish

- That the order Notes, Plan, then the targets suits a project that begins with its plan. The order follows where most
  work is done, not where a project starts.
- Anything on WebKit.
