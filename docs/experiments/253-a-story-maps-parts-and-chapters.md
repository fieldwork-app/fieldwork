# 253 · A story map's parts and chapters

_Created 2026-12-11 · Updated 2026-12-12_

**Status:** tried 2026-12-11: built and tested in Chromium. Written before anything was built; the result is under
**What was built** below. Follows [251](251-a-story-map.md).

## The question

A story map, as 251 built it, is a list of marked steps with no parts of its own, and its notes are still filed under
IMRaD. What parts should a story map declare, as a publication declares its outline? What is one marked step called?
And how does a story map work when it is not about a journey?

## What the practitioner saw, 2026-12-10

On Safari, with workflow 7 of the DRC street-networks example:

1. *"The configuration for the story map is not in the map configuration dialog."* It is a separate Configure… in
   Results → Story map.
2. *"I have no clue how to configure the story map -- what is c1, c2, etc?"* The Inspector's **Legs it plays** lists
   the values of the order column, `point_pair`, and nothing else.
3. *"It seems there is a lot hardcoded for this example - the map icons, direction of animations, etc."* Nothing names
   the example, but the icon is guessed from English words in the travel column, there are five icons, and a leg plays
   from its line's first point to its last. None of that is shown where the practitioner looks.
4. *"The target was just story map but the IMRAD structure is still there."* A note's section is always an IMRaD
   part (`src/notes.ts`), and a story map adds no outline.

Then: *"A story map can still have parts like a publication but we can research how story maps organize their
content."* *"A story map may not always be about a journey. Do we call the steps pages? Let's research this well."*
*"Yes we should explore StoryMapJS and TimelineJS as story map pathways."*

## What the research found

Web pages read on 2026-12-10. Three refused automated reading (storymap.knightlab.com, Esri's story-structures post,
Taylor & Francis's page for Roth 2021); what rests on a search summary is marked. Two papers were read in full, with
the practitioner's permission to download them: Segel and Heer (2010), *Narrative visualization: telling stories with
data*, [open copy](https://idl.uw.edu/papers/narrative); and Song, Roth and others (2022), *Visual storytelling with
maps*, Cartographic Perspectives 100, [open access](https://cartographicperspectives.org/index.php/journal/article/view/1759),
CC BY-NC-ND.

**The parts common to the tools,** ArcGIS StoryMaps, MapLibre/Mapbox storytelling, StoryMapJS, Leaflet Storymaps and
Shorthand:

| Part | Holds | Sources |
| --- | --- | --- |
| Cover | Title, subtitle, byline, date | [Mapbox storytelling](https://github.com/mapbox/storytelling), [Leaflet Storymaps](https://handsondataviz.org/leaflet-storymaps-with-google-sheets.html), [UCLA guide to ArcGIS StoryMaps](https://guides.library.ucla.edu/storymaps/gettingstarted) |
| Introduction or overview | A hook that sets the theme; StoryMapJS shows every place first | [UT Austin guide to StoryMapJS](https://guides.lib.utexas.edu/storymap-js-by-knightlab/adding-content); Esri's "diamond" structure (search summary only) |
| Body units | A heading, about a paragraph, one map view | as above |
| Conclusion | The key message again; advised, but a field in no tool | Esri (search summary only) |
| Credits and sources | Acknowledgements and citations, hidden when empty | [ArcGIS credits](https://doc.esri.com/en/arcgis-storymaps/latest/author-and-share/add-credits.html) |

No tool has a part for the data and methods, a date on each body unit, or a leg as a unit.

**What readers remember** (Song and others; 125 general US readers, 2017, two stories, one of them on sea-level rise):

- A scrolling story was remembered better than a slideshow of the same frames, 74.5% against 68.3%, and its setting
  more often, 32.5% against 20.3%. The two groups of readers were unbalanced, and an earlier study of text alone found
  the opposite.
- The problem was recalled by 96%, the place by 27%, the time by 18%. The authors advise putting the problem in the
  title and repeating it.
- Leader lines to what the text is about helped recall more than colour highlighting did.

Segel and Heer: introductions and closing summaries are under-used; open with an overview, the establishing shot; the
commonest structure is the *martini glass*, led by the author and then opened for the reader to explore.

**Kinds of story map.** A journey is one of several:

| Kind | Structure | Needs beyond the common parts |
| --- | --- | --- |
| Journey or tour | Places in order, joined by lines | Legs: their order, how each was travelled, their direction |
| Places, no order | A list the reader explores | An index of places |
| Before and after | Two dated states, side by side or swiped | The two dates |
| Comparison | Places or themes in parallel | One layout for each |
| Explainer or argument | Text scrolling beside a map that stays | Introduction, key message, conclusion |
| One map explored | Led first, then open | An open map at the end |

From ArcGIS's [guided tours](https://tpwd.texas.gov/server/help/en/storymaps/author-and-share/add-guided-tours.htm),
[collections](https://gis.dot.ny.gov/hostingny/help/en/storymaps/author-and-share/change-collection-layout-and-navigation.htm),
[JuxtaposeJS](https://knightlab.northwestern.edu/2014/09/24/introducing-juxtaposejs-an-easy-way-to-compare-two-frames/index.html)
and Segel and Heer.

**The word for a unit.** ArcGIS says slide in a sidecar and stop in a tour; Mapbox and Leaflet Storymaps say chapter;
StoryMapJS says slide; Shorthand says section; [scrollama](https://github.com/russellsamora/scrollama) says step. Both
papers say frame. No source tested which word readers understand.

## Decided

- **Chapter**, the practitioner, 2026-12-10: *"Yes chapter is the word."* The word of the scrolling tools. Step is
  taken by a workflow's steps; page, slide and frame describe one view replacing another, where here the text scrolls
  beside a map that stays.
- **The parts**, the practitioner, 2026-12-10: *"I like your suggested parts"*, and *"yes"* to Explore.
- **Interchange with StoryMapJS and TimelineJS**, the practitioner, 2026-12-11; see Pathways below.

## The design

**A story map's outline**, declared in `widgets/report-formats.json` as every target's is, so the outline, the
Notes tab and the audit read it as they read a publication's:

| Part | Holds | Length | Written as |
| --- | --- | --- | --- |
| Cover | Title stating the problem, subtitle, byline, date | One screen | Written parts |
| Introduction | Where and when, over the whole map | One paragraph | Written part |
| Chapters | One per marked step: heading, story note, map view, a date or dates where known | About a paragraph each | The marks and their notes |
| Conclusion | The problem and its answer | One paragraph | Written part |
| Explore | The map left open with every layer | None | Nothing to write |
| About the data and methods | Where the data came from and what was done | One or two paragraphs | Written part |
| Sources and credits | Works cited and acknowledgements | As needed | References and a written part |

**Notes without IMRaD where no target uses it.** Where the story map is the project's only target, the note editor
offers no IMRaD section for a chapter's story note, and the Notes tab lists the notes by the story map's parts, the
chapters in their order. Where a publication or a report is also a target, IMRaD stays, and a chapter's note keeps the
section it has now.

**Chapter, in every surface.** The Inspector's **Section 7 of 7** reads **Chapter 7 of 7**; the manual, the glossary
and the code say chapter.

**Configure… in the Map.** The story map's settings move into the Map step's **Configure…**, under **Story map**,
shown while the project writes towards a story map. The separate Configure… in Results goes.

**Legs, where a story has them.** In the Map's Configure…, under Story map, one table of legs, one row per line the
marked steps draw: the leg's own name; its order and how it was travelled, from the two columns chosen above the
table; its icon, pre-filled from the travel word and changed in the row; and the way it plays, start to end, with a
button to reverse it. A story with no lines has no table. In each chapter's Inspector, **Legs it plays** lists the
same names, not `c1-1`, with one sentence saying what the boxes choose.

**Kinds are not a setting.** A story map is not declared a journey or a comparison. Each kind's own part appears when
the story has what it needs: the legs table when a marked step draws lines; the date strip when a chapter has a date.
A before-and-after chapter is not built here.

## Pathways: StoryMapJS and TimelineJS

Read from their source on GitHub, 2026-12-10; neither was run, and nothing was downloaded.

**What each can carry.** [StoryMapJS](https://github.com/NUKnightLab/StoryMapJS) (0.9.6; JSON format in
[advanced.html](https://github.com/NUKnightLab/StoryMapJS/blob/master/storymap/templates/advanced.html)) gives each
slide a point and a zoom, a headline, HTML text and one media item. It has no field for a layer: the maintainers
declined GeoJSON in 2014 ([#120](https://github.com/NUKnightLab/StoryMapJS/issues/120)), and a line between slides is
straight or follows the slides' points, never a road ([#412](https://github.com/NUKnightLab/StoryMapJS/issues/412)).
A slide's date is set to null and never read ([Slide.js](https://github.com/NUKnightLab/StoryMapJS/blob/master/src/js/slider/Slide.js)).
[TimelineJS3](https://github.com/NUKnightLab/TimelineJS3) (3.9.13; [JSON format](https://github.com/NUKnightLab/TimelineJS3/blob/master/website/docs/json-format.njk))
places events by `start_date`, which is required, with `end_date`, `eras` for periods and `group` for rows; it has no
map, only an image, an iframe or a Google Maps link as an event's media.

| Our part | StoryMapJS | TimelineJS |
| --- | --- | --- |
| Cover | The overview slide; byline and date written into its text | The title slide; byline and date written into its text |
| Chapter's heading and note | Kept | Kept, but an undated chapter has no place, and the order is by date |
| Chapter's map view | A centre and a zoom, not the layers' bounds | An image of the map |
| The workflow's layers | Lost; only by code on the library's own map | Lost |
| A chapter's date | Lost; written into the text | Kept, the strongest fit of either |
| Legs | The icon kept; the line straight between slides, its road lost | One event per leg, its mode as a group; no line |
| Conclusion, data and methods, sources | Slides, each needing a place | Events, each needing a date |

**Offline.** Both can be served with nothing fetched from Knight Lab or Google: StoryMapJS with its tiles set by
`map_type` and its fonts and analytics left out ([Map.Leaflet.js](https://github.com/NUKnightLab/StoryMapJS/blob/master/src/js/map/leaflet/Map.Leaflet.js#L169)),
TimelineJS with `script_path` set to Fieldwork's own path, which otherwise defaults to cdn.knightlab.com
([Timeline.js L98](https://github.com/NUKnightLab/TimelineJS3/blob/master/src/js/timeline/Timeline.js#L98)).

**Licence, size, accessibility.** TimelineJS is MPL-2.0 throughout, on npm as `@knight-lab/timelinejs`, about 320 KB of
script and style. StoryMapJS's LICENSE says MPL-2.0 and its `package.json` says ISC, not resolved; it is not on npm, is
about 320 KB built, and carries its own Leaflet 0.7. StoryMapJS has no keyboard navigation, ARIA or reduced-motion
handling, and its maintainers have said keyboard navigation would need a rewrite
([#472](https://github.com/NUKnightLab/StoryMapJS/issues/472)); TimelineJS took accessibility fixes in 3.9.0, with
reduced motion, VoiceOver and visible focus still open
([#860](https://github.com/NUKnightLab/TimelineJS3/issues/860), [#866](https://github.com/NUKnightLab/TimelineJS3/issues/866),
[#853](https://github.com/NUKnightLab/TimelineJS3/issues/853)).

**Three pathways:**

| | What it is | For | Against |
| --- | --- | --- | --- |
| Export | Their JSON, or a page loading their library, for the person to open or host | Recognised by people who know the tools | Layers, dates or order lost; their default setup fetches from Knight Lab, OpenStreetMap and Google |
| Bundle | Their library inside Fieldwork, showing the story | Their look, offline once self-hosted | StoryMapJS: a second, old Leaflet, layers only by code, no keyboard or screen reader, short of WCAG AA. TimelineJS: no map |
| Interchange | Fieldwork's own story map, reading and writing their JSON | Layers, bounds, legs and accessibility kept; nothing fetched | Fieldwork keeps its own viewer; each export says what the format cannot hold |

**Interchange,** the practitioner, 2026-12-11: *"Yes interchange."* Fieldwork's own story map, which writes a story
as StoryMapJS's JSON and as TimelineJS's JSON, each with a list of what that format cannot hold, and reads either
back as a story's chapters. TimelineJS stays the one worth bundling later, as a **Timeline** of a story's dated
chapters, the Draft 251 already deferred.

Not established: whether StoryMapJS's Leaflet 0.7 clashes with Fieldwork's; whether either hosted editor opens a JSON
file by its address; the licence of TimelineJS's icon font; how either reads in use, as neither was run.

## Validation, committed to before the result

- A unit test: the story map's outline read from `widgets/report-formats.json` has the seven parts in order, and the
  audit counts a story map's filled parts.
- A browser test (Chromium): a project whose only target is the story map offers no IMRaD section in the note editor,
  and its Notes tab lists the parts and the chapters in order; with Publication also chosen, IMRaD is offered.
- A browser test: the Map's Configure… shows Story map while the project writes towards one, lists the legs by their
  names with icon and direction, and a leg reversed plays from its other end; the Inspector says **Chapter n of m**
  and names the legs.
- The DRC street-networks example's story map, workflow 7, still plays its five legs to the pins they are measured
  to.
- A unit test of the interchange: the example's story written as StoryMapJS JSON has an overview slide and one slide
  per chapter, each at its view's centre, and as TimelineJS JSON a title and one event per dated chapter; each export
  lists what it could not hold (layers, undated chapters, road geometry); each file read back gives the same chapters'
  headings, notes and dates. The JSON is checked against the fields the two formats document, not against the
  libraries running, which this does not establish.
- Each test is seen failing before the change.

**The practitioner observation, written before it is made:** whether, from the Map's Configure… alone, the practitioner
can say what each leg is, how it plays and how to change its icon, without reading the manual.

## What was built, 2026-12-11

- **The outline**, `widgets/report-formats.json`: `outlines['story-map']`, seven parts (Title, Subtitle, Introduction,
  Conclusion, About the data and methods, Sources and credits, Works cited), with four new written roles. Chapters and
  Explore are drawn, not slots. Each part's prompt in the draft's editor is in `src/publication.ts` (`STORY_PROMPTS`).
- **The story map's parts**, `src/story-map-view.ts`: the cover; the Introduction over every chapter's ground; the
  chapters, each headed **Chapter n of m**; the Conclusion; **Explore**, every leg drawn once and whole, the map left to
  the reader; About the data and methods; Sources and credits. A part is written in place with the draft's own editor;
  an unwritten part is shown only where it can be written. The separate Configure… is gone.
- **Configure… in the Map**, `src/map-ui.ts`: a **Story map** part with the two columns, an icon for each way of
  travelling, and a table of the legs by name with **Reverse**. Kept as `story.journey.reversed`, read in
  `src/story-map.ts`; `legsInOrder` plays a reversed leg from its last point.
- **The Inspector**, `src/story-map-inspector.ts`: **Chapter n of m**; each leg by its line's name with its order value
  beside it, and a sentence saying what the boxes choose and where icons and direction are set.
- **Notes without IMRaD**, `src/notes-ui.ts`: where the story map is the only target, the Notes tab lists each
  chapter's story note under its chapter, in order, and the other notes after them; the note editor shows no IMRaD
  section, function or IMRaD guide, and a note keeps the section it had.
- **Interchange**, `src/story-interchange.ts`: **Save as StoryMapJS…** and **Save as TimelineJS…** in the story map,
  each listing what the file cannot hold before it is saved; `fromStoryMapJS` and `fromTimelineJS` read a file back.
  What Fieldwork writes beside the formats' own fields is under a `fieldwork` key on each slide or on the title.
  **Reading a file into a project is not built**: the readers are tested, but no control opens a file, because a
  chapter is a marked step and a file's slides have no step to mark. What a file read in becomes is the practitioner's
  to decide.
- **Found while building:** the story map's first stop is now the Introduction, fitted to every chapter's ground, and it
  was flown to before the view holding the map was shown. Leaflet's flight divides by the map's size, which was zero, and
  threw `Invalid LatLng object: (NaN, NaN)`, leaving the view hidden. The first stop is now shown a frame later, and a
  map with no size is fitted without flying.

**Validation, 2026-12-11.** `tests/story-chapters.test.mjs`, 7 tests, passed; they could not run before the change, the
module they read not existing. `tests/a-story-map.browser.mjs`, Chromium, passed: the four written parts offered, the
Introduction written in place, Explore with five legs, StoryMapJS's dialog naming the layers and the straight lines and
its file holding an overview and seven chapters, TimelineJS's naming the undated chapters, **Chapter 8 of 8** in the
Inspector, a leg named with `(c1-1)` beside it, the Map's Configure… with the two columns, five icons and five legs, a
reversed leg ending away from its pin, and the Notes tab with seven chapters, no Introduction part and no IMRaD section
in the note editor. The unit suite, 3,084 passed. 24 browser files on notes, drafts, outlines and Map's Configure…,
Chromium: 70 passed, 1 skipped.

## Explore shows how it was built, 2026-12-12

The practitioner, on the DRC example's story map: *"we should also add to the Explore part, the under the hood process
for creating the routes that the two cases demonstrates on the surface - for example how we assembled the workflow, like
a build play back, how we use street networks from Overture Maps, how we compute travel time, etc. Which would also tell
the user a bit about fieldwork too"*, and *"The story map Explore could include screen shots, embedded in authored notes
(you draft). Pretend you have a user clueless about fieldwork, and you are given this opportunity for the user to have a
AHA moment."* This supersedes "Nothing to write" for Explore in the table above, which stands as decided on 2026-12-10.

**Built:** a story keeps `explore`, the authored notes Explore shows in order and the workflow whose build it plays back.
Each note is shown as the Notes board shows it, its picture with alt text and caption (experiment 196). Where the story
can be written, Explore offers the authored notes that are not a chapter's, Move up, Move down, Take out of Explore, and
the workflow to play back; **Play back how "…" was built** closes the story map, opens that workflow and starts its
playback. tests/a-story-maps-explore-shows-how-it-was-built.browser.mjs, Chromium.

**Found the same day, not fixed:**
- The routes workflow reads its roads from Geofabrik's OpenStreetMap extract of Uganda (2026-12-05), not from Overture;
  Overture is read only by the two workflows that compare street sources for Bunia and Goma. And it measures distance
  along the roads, not travel time: its own closing note says *"how long each journey took is not"* measured.
- The build playback is experiment 112's: it places steps in the order the reveal rule allows, not as they were wired,
  reaches 18 of the routes workflow's 22 steps, says what each step "reveals" in the palette, and its first steps sit
  under its own bar. A newcomer learns how the workflow was built from the manual's playback, which narrates each step
  in the manual's words; the street-networks example has no manual.

**Superseded the same day: Explore is stops, not a playback.** Read against the two findings above, a playback was the
wrong instrument: it shows reveal order rather than the work, takes the reader out of the story, and cannot say why a
step comes next. So the playback and its workflow choice were taken out of the story map. Each Explore note is now a
stop of its own after the chapters, **Explore · 1 of 5** and so on. Activating a stop draws every leg whole and flies
the map to the view stored for that note, or fits everywhere if no view is stored. **Use this view** stores the map's
current centre and zoom for that note. The under-the-hood process is told in the notes' own words and pictures (a
screenshot of the canvas, the roads' step in the Inspector, three photos from Wikimedia Commons), which the DRC example
now carries: five stops, drafted for the author's review. The project file keeps `explore.notes` and `explore.views`;
a `workflow` key in a file written before this is ignored. tests/a-story-maps-explore-notes-are-stops.browser.mjs
(renamed from …-shows-how-it-was-built), Chromium. The overlap check run before exporting found two of the example's
nine workflows with steps partly on one another, which the app leaves alone as an author's arrangement; both were laid
out with Tidy.

## What this does not establish

- Which word readers understand best. No source tested it.
- That the parts suit a public-health story. No study with public-health readers was found, and the one surveillance
  paper found (OJPHI, 2019) could not be downloaded.
- Roth's seven genres and seven tropes in full. Song and others name them, but their definitions are in tables that
  did not survive the text, and the Roth preprint's link is dead.
- How long a chapter should be. No study tested it.
- That StoryMapJS and TimelineJS draw the files as intended. The files follow their documented fields; neither tool was
  run, and whether they leave the `fieldwork` key alone is not known.
- WebKit, which CI runs.
- A journey whose legs are in several workflows: each Map's Configure… lists the legs of its own workflow only.
