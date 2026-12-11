# 251 · A story map: the two journeys that carried Ebola into Uganda

_Created 2026-12-10 · Updated 2026-12-10_

**Status:** tried 2026-12-10: built and tested in Chromium; the practitioner observation is not yet made. Written before anything was built; the
result is under **What was built** below. The practitioner, 2026-12-10: *"The story map, which was asked
some time ago as one of those rendered in the Notes UI together with publication, sit rep, gallery, etc. We have a
worked example that can be transformed into a story map - the two Ebola cases from DRC who crossed into Uganda."*

## The question

Can a project's notes be shown as a story map: the narrative scrolling on the left and a live map on the right, the
map moving to each section's view and playing the journey that section tells, leg by leg, with an icon for how each
leg was travelled?

## What is already settled

- **The name.** [133](133-the-planning-stage-and-historical-notes.md) kept *story map* as the name of one
  presentation of a Fieldwork story, not of the story itself, and [141](141-organising-snows-notes.md) superseded its
  planning frame. The story map is a presentation, so it is one more **Draft as** kind beside Publication, the
  situation reports, the surveillance summary and the Gallery.
- **When.** The practitioner, 2026-12-06: *"Gallery 0.218, story map later"*; TODO: *"reopened as an experiment in a
  later batch"*. This is that experiment.
- **What a story map takes, and in what order.** [202](202-one-record-several-products.md): the notes anchored to a
  view, each at its **saved view** (a map's extent and the layers on), interactive, with a static version for print;
  its order proposed as the build order *Play back the build* walks. [141](141-organising-snows-notes.md): the story map
  is the one product that needs an order. [17](17-workflow-publication-products.md): explicit extent per scene,
  accessible navigation, a readable static alternative, and local geometry kept offline.
- **Who writes.** [202](202-one-record-several-products.md), the practitioner: *"we want the humans to write as much
  as they can … We can guide them how to do it but we should not do it for them."* For this example the practitioner
  asked otherwise, 2026-12-10: *"I draft, you review"*; each note is flagged for that review.
- **Where the map's layers come from.** A Draft's figures are the Notes tab's own, from each workflow's last run kept
  for the write-up. The story map reads the same run, so nothing is run again to draw it.

## The design

| Part | What it is |
| --- | --- |
| Where | **Draft as → Story map**, full screen, as every Draft opens |
| Left | The narrative: the project's notes in their outline order, each authored note one section, at 16 px or more |
| Right | A Leaflet map, the basemap the project's maps use, with the layers of the map the section shows |
| A section's view | The map figure its note holds, else the last one shown; the view is fitted to that map's layers with `flyTo` |
| A journey played | Chosen in Configure…: the line layer, the column that orders its legs, the column that says how each leg was travelled, and the icon for each value |
| Icons | Drawn in the page as SVG, nothing fetched: plane, boat, bus, car, on foot |
| The animation | The icon moves along the leg's own line (along the roads for a road leg, straight for a flight or a boat), at a pace set by the leg's length on screen, and the line is drawn behind it |
| Reduced motion | Under `prefers-reduced-motion` each leg is drawn whole, with its icon at the end, and nothing moves |
| Keyboard | Scrolling by keys moves between sections; each section can be reached by Tab |
| Print | Prints as the Gallery prints: each section's text beside its map as a figure |

Leaflet has no moving marker of its own; [Leaflet.MovingMarker](https://github.com/ewoken/Leaflet.MovingMarker) last
changed in 2017. The animation is written here, about fifty lines: a marker moved along the line's points by
`requestAnimationFrame`. Nothing new is installed.

**Marked steps, the practitioner's choice.** The practitioner, 2026-12-10: *"We have to be able to mark workflow
assets as story map items. They could be inputs, process or outputs. For process we can author the notes within the
workflow step itself."* The Gallery takes its steps by its own rule (a note and a chart or map); a story map takes
the steps the practitioner marks:

| | What it is |
| --- | --- |
| The mark | **In the story map**, in every step's Inspector while the project writes towards a story map; shown on the canvas as the Gallery's mark is |
| A section | One per marked step: an input (its layer), a process (what it made) or an output (a Map's layers; a chart or a table shown as a figure in the narrative, the map left as it was) |
| A process step's note | **Story note** in its Inspector, kept as an authored note whose `about` is the step, a field notes already have |
| The order | The build order of the marked steps ([202](202-one-record-several-products.md)), changed by moving a section up or down in the story map, and kept |
| The view | Fitted to the section's layers; **Use this view** keeps the view as it stands instead |
| Marked again | A step may be marked more than once; each mark is its own section, with its own note and the legs it plays, so the Map of both journeys can be one section per leg |
| A journey | Played across every layer of the section, in the order column's order, so a journey measured by two steps (case one's roads and its flight) plays as travelled |

**No code for this example.** The journey's layer and columns are chosen in Configure…, so a story map works for any
project with a line layer and a column that orders it. The Ebola example chooses its legs' `pair` for the order and
`by` for how each leg was travelled.

## Patterns read, 2026-12-10

The practitioner, 2026-12-10: *"You can look at ArcGIS's example story maps for patterns but we should not discount
Knight Labs TimelineJS as also another way to thread the story."* Read from documentation and source, no files
downloaded; storymap.knightlab.com and timeline.knightlab.com refused an automated read (HTTP 403), so Knight Lab's
formats were read from their source on GitHub.

| From | Pattern | Taken here |
| --- | --- | --- |
| ArcGIS StoryMaps, [sidecar](https://doc.esri.com/en/arcgis-storymaps/latest/author-and-share/add-sidecars.html) | Docked: narrative scrolls beside a map that stays; on a phone the map stacks above the narrative | Yes: the layout |
| ArcGIS, map choreography | A slide is the same map at its own extent with its own layers on | Yes: a section's view |
| ArcGIS, [map actions](https://doc.esri.com/en/arcgis-storymaps/latest/learn/actions.html) | A link in the text changes the map's view or layers | Later: a link in a note to a step or a leg |
| ArcGIS, [accessibility](https://doc.esri.com/en/arcgis-storymaps/latest/learn/accessibility-features.html) | Keyboard navigation, visible focus, Skip to content, alt text; nothing found on reduced motion | Yes, and reduced motion added |
| ArcGIS, print | Print preview to paper or PDF | Yes: each section's text beside its map |
| [StoryMapJS](https://github.com/NUKnightLab/StoryMapJS) (MPL-2.0) | An overview slide first, showing every place; lines joining the slides in order | Yes: the first section may be the whole map; the legs drawn as they are played |
| [TimelineJS3](https://github.com/NUKnightLab/TimelineJS3) (MPL-2.0) | Events placed by date on a strip under the slides; a title slide; groups | See below |

**Threading by time.** Neither Knight Lab tool does both: StoryMapJS slides have no date, TimelineJS events no place.
So here a section may carry a **date** (or a date range), and when any does, a strip under the map places the dated
sections by date; choosing one on the strip scrolls the narrative to it. The Ebola story dates its sections from the
letter: 15 May (case one reported), 16 May (case two), 17–18 May (the declarations). A **Timeline** of its own, laid
out as TimelineJS lays one out, stays the separate Draft as kind TODO already holds for a later batch; TimelineJS can
be self-hosted (its `script_path` set locally, data passed as an object, nothing fetched from Knight Lab or Google), so
that one may use it rather than be written.

## The worked example's sections

From `example-2026-drc-street-networks`, the workflow *How far did the two people who started Uganda's outbreak travel
to reach care in Kampala, leg by leg?*, and Kyobe Bosa et al., *The Lancet Infectious Diseases* 26: e275–e276 (2026),
doi:10.1016/S1473-3099(26)00288-4. The letter is closed access, read from the practitioner's copy; the notes retell its
facts in their own words and quote nothing.

The marked steps, in order (a sketch; the practitioner marks them):

1. **Overview:** Ituri and western Uganda; the two reports of imported Bundibugyo virus in Kampala, 15 and 16 May 2026.
2. **Case one, by road:** Nebbi to Arua Airfield, 76.1 km along the roads.
3. **Case one, chartered flight:** Arua to Entebbe International Airport, 374.1 km in a straight line.
4. **Case one, by road:** Entebbe to Kibuli Muslim Hospital, 39.9 km.
5. **Case two, by boat:** across Lake Albert to Ntoroko Landing Site, 38.3 km; where the boat left is a supposition.
6. **Case two, by bus:** Ntoroko to Nakasero Hospital, 366.6 km.
7. **Both journeys:** 490.1 and 404.9 km, and what the letter says they show about referral routes to Kampala.

The notes are drafted for the practitioner's review (the practitioner, 2026-12-10: *"I draft, you review"*).

## Validation, committed to before the result

- A browser test (Chromium) opens the example's project, chooses Draft as → Story map, and finds seven sections and a
  map; scrolling to each leg's section leaves its icon at the leg's end and the leg drawn; under reduced motion the
  same end state is reached with nothing moving.
- Marking a step adds its section and unmarking removes it; a process step's Story note appears as its section's text;
  moving a section is kept across a reload.
- Configure… lists the line layers and columns the project holds, and a story map with no journey chosen shows the
  sections and maps without playing anything.
- The text is 16 px or more and every colour on the narrative meets WCAG AA.

**The practitioner observation, written before it is made:** whether a reader who has not seen the workflow can say,
from the story map alone, how each person travelled and which leg was longest. It can come out badly: an animation can
be watched rather than read.

## What was built, 2026-12-10

- **Draft as → Story map**, `src/story-map-view.ts`: the narrative and a Leaflet map, the section at the middle of the
  narrative shown, its view flown to and its legs played. **Configure…**, **Move up**, **Move down** and **Use this
  view** for a project this device can write to; none for a shipped example.
- **In the story map** in every step's Inspector, `src/story-map-inspector.ts`: Title, Story note, Date, To, Legs it
  plays, Remove this section, Mark again. A step marked is marked **Story** on the canvas. A story note is an authored
  note whose `about` is the step, in Methods for an input or a process and in Results for an output.
- **What is kept**, `src/story-map.ts`: `project.story`, its marks and its journey, read as the gallery's marks are and
  carried across an import under the workflows' new keys.
- **Measure distance 0.12.0.** Its lines carried only their own name and ends, so the legs could not be ordered or
  told apart from the lines. Each line now carries its point's attributes as `point_<attribute>`, the names its table
  uses. In the example the order column is `point_pair`; the mode column is `point_leg`, not `point_by`, because `by`
  says *road* for both case one's car and case two's bus.
- **The worked example**, `example-2026-drc-street-networks` at cf4df78: seven marks, as sketched above, the overview
  marked on the study area so that nothing plays under it. Its seven notes were drafted from the letter for the
  practitioner's review. The overview is dated 15–16 May and the last section 17–18 May; the legs are not dated, the
  letter giving no day for each.

**Validation.** `tests/a-story-map.browser.mjs`, Chromium, passed: seven sections in order; the date strip; each leg's
icon of the chosen kind ending within 10⁻⁵ degrees of the pin it is measured to, for all five legs, one under reduced
motion; the last section's five icons; every narrative line 16 px or more at WCAG AA; Configure… listing the lines'
columns; a section moved and still moved after a reload; a step marked in its Inspector becoming section 8 with its
story note and its table, and unmarked. `tests/story-map.test.mjs`: reading, build order, moving, leg order, the
point along a path, icons, dates, re-keying on import. `tests/a-route-follows-the-streets.test.mjs`: the point's
attributes on both kinds of line, failing before the change.

**Print** prints each section's text, with the map's static figure where the map changes; the static figure is the
whole map, so it does not show which leg a section tells.

**2026-12-11, superseded in part by [253](253-a-story-maps-parts-and-chapters.md).** A section is now a **chapter**;
the journey's Configure… moved into the Map's **Configure…**, where each leg is named and can be reversed; and a story
map has parts of its own. What is above is kept as it was built.

## What this does not establish

- That the legs are where the two people went. Each pin is the place the letter names, checked on imagery; where case
  two left the DR Congo is not in the letter, and Port de Kasenyi is a supposition.
- How long each journey took. Only the distances are measured.
- That a story map suits other kinds of story. A journey is the one kind tried here.
- WebKit, which CI runs; and a reader using a screen reader, which no test drives. The map's status line names the
  section's legs for one, untested.
- That the notes say what the letter says. They are the practitioner's to review.
