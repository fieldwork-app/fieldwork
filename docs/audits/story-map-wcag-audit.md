# The story map against WCAG

_Created 2026-12-11 · Updated 2026-12-11_

**Status:** checks a browser can make done, 2026-12-11, Chromium: two failures found and fixed, and the movement given a
Pause. The audit then missed four failures, found by PR #42's review and fixed: see
[What this audit missed](#what-this-audit-missed-found-by-pr-42s-review-2026-12-11). VoiceOver, WebKit and the PDF not done. An audit, not an experiment: it checks the
story map ([251](../experiments/251-a-story-map.md), [253](../experiments/253-a-story-maps-parts-and-chapters.md))
against the standard the [Section 508 audit](section-508-audit.md) holds Fieldwork to, by the same method.

## The question

The practitioner, 2026-12-11, asked whether the story map passes WCAG, and agreed to this audit and to a way to pause
its movement. Section 508 incorporates **WCAG 2.0 A and AA**; criteria added in WCAG 2.1 (reflow, status messages,
non-text contrast) are checked too and marked as 2.1.

Pass or fail per test, as the Trusted Tester method records it (the practitioner, 2026-11-16: *"Agree with Trusted
Tester Method"*).

## Where it is most likely to fail, written before looking

| Criterion | Why it is at risk |
| --- | --- |
| 2.2.2 Pause, stop, hide (A) | Legs move on their own when a chapter is reached. One leg lasts 1 to 4 s, but a chapter of five legs moves for up to 20 s, and nothing pauses it except the system's reduced-motion setting |
| 2.1.1 Keyboard (A) | The map is Leaflet's; whether its zoom and pan, and Explore's "look round", work by keyboard inside the story map is untested |
| 2.4.3 Focus order (A) | Parts and chapters are focusable sections; the Write buttons and the Save dialog's return of focus are untested |
| 2.4.7 Focus visible (AA) | Sections have a focus outline; the Leaflet map's focus is Leaflet's own |
| 1.1.1 Non-text content (A) | The moving icons are hidden from assistive technology; a status line names the legs. Whether a screen reader says it at the right time is untested |
| 1.3.1 Info and relationships (A) | Headings: the cover's h1, parts' and chapters' h2. "Chapter n of m" is a paragraph above the heading, not part of it |
| 1.4.3 Contrast (AA) | Narrative text is tested at AA; the Inspector's and Configure…'s muted help text is not |
| 1.4.4 Resize text (AA), 1.4.10 Reflow (2.1 AA) | A two-column layout with a stacked form for narrow windows; 200% zoom and 320 px width are untested |
| 4.1.3 Status messages (2.1 AA) | The status line is `role="status"`; whether it is announced on each chapter is untested |

## The method

1. **The automated floor**: axe-core with WCAG 2.0 and 2.1 A and AA tags, on the story map of the DRC street-networks
   example, in `tests/a11y-scan.browser.mjs`.
2. **By hand, in a browser driven by test**: keyboard only through the story map; focus visible at each stop; the
   Save dialog's focus; 200% zoom; a 320-pixel window.
3. **Not done by this audit:** VoiceOver. It needs a person listening; it is the practitioner's or a tester's.

## Results, 2026-12-11

`tests/story-map-wcag.browser.mjs`, Chromium, on the DRC street-networks example's story map imported as a project of
one's own; and the Pause in `tests/a-story-map.browser.mjs`. Pass or fail per check.

| Criterion | Check | Result |
| --- | --- | --- |
| 2.2.2 Pause, stop, hide (A) | A chapter's legs move for up to 20 s with no control | **Failed, fixed**: **Pause the journey** above the map holds the moving icon where it is; **Play the journey** goes on from there. Reached by Tab, `aria-pressed` says which it is. Seen failing (no control) before it was built |
| axe-core, WCAG 2.0 and 2.1 A and AA | The story map, a chapter's Inspector, the Map's Configure… with its Story map part | Pass: no violation on any of the three |
| 1.3.1 Info and relationships (A) | One h1, the cover; parts and chapters h2; nothing deeper | Pass |
| 2.1.1 Keyboard (A) | By Tab alone: the introduction first, all seven chapters, the conclusion, Explore, the data and the sources, Pause, then the map; arrow keys move the map, + zooms it | Pass |
| 2.4.7 Focus visible (AA) | An outline on everything Tab reaches in the story map | Pass |
| 2.4.3 Focus order (A), 2.1.2 No keyboard trap (A) | The Save dialog: focus moves into it, Escape closes it, focus returns to its button | **Failed, fixed**: Escape reached the draft's own handler and closed the whole story map, and focus was lost. The dialog now keeps Escape to itself and returns focus |
| 4.1.3 Status messages (2.1 AA) | The status line is `role="status"` and names the chapter reached, focus unmoved | Pass, as markup; that a screen reader announces it is not established |
| 1.4.4 Resize text (AA) | A 700 by 450 window, the story map at 200% of 1400 by 900 | Pass |
| 1.4.10 Reflow (2.1 AA) | A 320-pixel window: nothing outside the map's tiles wider than the window | **Failed, fixed**: the one-column layout could not shrink below its widest content, the Draft as select and the map's basemap picker, so the narrative was 434 px and 13 headings ran off the edge. The column, the bar and the map's toolbar now shrink and wrap |
| 1.4.3 Contrast (AA) | The narrative's text, measured in `tests/a-story-map.browser.mjs`; the rest by axe-core | Pass |

## What this audit missed, found by PR #42's review, 2026-12-11

The review of the release found four failures the checks above passed. Each is now checked, in
`tests/story-map-wcag.browser.mjs` and `tests/story-map-review.browser.mjs` (Chromium), and was seen failing first.

| Criterion | What was missed | Why the audit missed it | Now |
| --- | --- | --- | --- |
| 1.4.3 Contrast (AA) | In the dark theme the story map stayed white paper while its buttons took the dark theme's colours: Move up, Move down and every Write were 1.07:1 to 2.2:1, and the part editor lost its styling | Every check ran in the light theme; axe-core, run in the dark theme, did not flag these either | **Fixed**: the light tokens are declared on the story map and the publication page, so they read as paper in every theme; the editor is styled there as in a publication. Measured in both tests |
| 1.4.4 Resize text, 1.4.10 Reflow | At 700 by 450 and at 320 px the map ran out of its row and lay over the narrative | Only sideways overflow was measured | **Fixed**: the map keeps to its row. The map's own bottom is measured against the narrative's top |
| 1.4.10 Reflow, on WebKit | The status line, moved off the left edge to be heard and not seen, was wider than a 700 px window | Found by CI on WebKit, run 48784198111; Chromium passed. Not run locally | **Fixed**: hidden as Fieldwork's other screen-reader text is, one pixel wide. Not yet seen passing on WebKit |
| 2.4.3 Focus order (A) | Cancel or Escape in a part's editor, and Move up, Move down and Use this view, drew the story map again: focus went to the page and the map back to the introduction | Focus was checked through the Save dialog only | **Fixed**: drawn again where it was, the chapter shown, the narrative's scroll and the control in focus kept; Cancel and Escape return focus to the part's Write |

Also found by the review and fixed, outside WCAG: printing showed the Write and Save buttons and "Not written yet", and
left 40% of a screen blank after each part; a paused leg asked for a frame sixty times a second.

**Predicted and not borne out:** the Inspector's and Configure…'s help text at AA (it passes); focus order around the
Write buttons (it is reading order); the map by keyboard (Leaflet's own keys work inside the story map).

## Not done

- **VoiceOver.** Whether the status line is announced as each chapter is reached, and whether the narrative reads in
  order, needs a person listening. The practitioner's or a tester's.
- **WebKit,** which CI runs; these checks were run in Chromium.
- **The printed story map as PDF,** checked for tags and reading order as the [Section 508 audit](section-508-audit.md)
  plans for every product.
- **Movement under 5 s before Pause can be reached.** The first leg starts as soon as a chapter is shown; Pause holds it
  from then on. WCAG 2.2.2 allows movement that lasts 5 s or less; whether a reader who needs Pause reaches it first is
  a question for the VoiceOver pass.
