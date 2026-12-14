# Strengthening Science and Art in Fieldwork's public health cartography and data visualization

_Created 2026-12-14 · Updated 2026-12-14_

**Checked 2026-12-14** in [experiment 256](../experiments/256-science-and-art-both-done-well.md): written by another AI model and kept as written; of about 60 statements about Fieldwork, 5 are wrong (among them the offline basemap and the static map's projection) and 10 hold in part. Read 256 before acting on this one.

**Goal:** Audit what Fieldwork `0.229.0` (`d772e959`) and its visualization showcase [example-charts](https://github.com/digital-twin-ph/example-charts) (`urn:fieldwork:example:charts-from-the-worked-examples`, pinned at `80b00666`) currently do for public health cartography and data visualization, and define a concrete agenda to **strengthen both the Science (epistemic, statistical, and spatial rigour) and the Art (perceptual craft, composition, typography, and narrative clarity)** of Fieldwork's visual outputs.

This audit builds on [chart-gallery-inventory.md](chart-gallery-inventory.md) and [Experiment 244](../experiments/244-a-gallery-of-a-projects-figures.md). Where the chart gallery inventory asked *"Which Vega-Lite forms can Fieldwork draw?"*, this audit asks *"How do we make every map, chart, network, gallery, and story map Fieldwork produces both scientifically harder to misread and visually clearer, cleaner, and more compelling?"*.

---

## 1 · Audit of `example-charts` as pinned (`80b00666`, Fieldwork `0.223`)

### What is in the bundle today

`example-charts` (`fieldwork-project.json.gz`, built 2026-12-09) contains **46 live workflows** rendered under `targets: ['gallery']`, harvested from pinned commits of nine worked examples plus `census-tables`:

| Group | Workflows | Sources exercised |
| --- | ---: | --- |
| Census pyramids side by side | 1 | `census-tables` (Kenya 1999/2019, Rwanda 1991/2022) |
| Vega-Lite chart reproductions | 37 | South London 1854, Oswego 1940, MERS Korea 2015, Salmonella Germany 2021, Nigeria immunization 2024, DRC Ebola literature 2026, Syndromic surveillance 2026 |
| Vega-Lite map reproductions (`geo_*`) | 6 | Nigeria DTP1 (`geo_choropleth`), MERS hospitals (`geo_circle`), Oswego church supper (`geo_layer`), Lake Albert nearest landings (`geo_rule`), Bunia 3-source walking isochrones (`geo_repeat`), Pakwach–Nimule Albert Nile route (`geo_line`) |
| Fieldwork-only networks | 2 | Open-access field epidemiology journals (country co-authorship and *Eurosurveillance* co-authors) |
| **Total** | **46** | **0 authored curatorial notes** (auto-generated structural captions only) |

### What it establishes well

- **Reproducible parity without borrowed fixtures.** Rather than copying Vega-Lite's `cars`, `movies`, or `stocks` tables, every figure is harvested from real, licence-checked public health workflows and executed end-to-end before packaging.
- **Gallery as a live product of the record.** Each card traces directly back to its workflow, steps, and receipt ([Experiment 244](../experiments/244-a-gallery-of-a-projects-figures.md)).

### Five diagnostic findings from `example-charts`

1. **Form-matching rather than fitness-for-purpose.** `example-charts/README.md` explicitly states that it does not establish whether each figure is a good choice for its data: *"each reproduces a gallery example's form, and the data was chosen because a worked example had it in that shape."* Workflow titles still lead with Vega-Lite's sample names (*"Choropleth of Unemployment Rate per County: Where is DTP1 coverage lowest?"*, *"One Dot per Airport in the U.S. Overlayed on Geoshape: Where was the church supper?"*).
2. **No curatorial commentary (`notes` is empty).** Every figure carries only its machine-generated structural note. Nothing explains *why* a visual encoding is analytically honest or perceptually legible, nor what common epidemiological trap it avoids.
3. **Frozen at Fieldwork `0.223` (2026-12-09), missing `0.224–0.229` cartographic craft.** Several of Fieldwork's strongest visual devices shipped immediately after `example-charts` was built:
   - **Contour lines** with brown index contours and mid-line height labels (`Map 0.58.0`, `Contour lines 0.4.0`).
   - **Moran's *I* permutation bell curve** rendered beneath local cluster maps (`Map 0.59.0`, `Spatial autocorrelation 0.4.1`).
   - **GDAL hillshade relief** (`Hillshade under the colours` and `Hillshade alone, in grey`, `Map 0.60.0`).
   - **Polygon colour-ramp choices** (`YlGnBu`, `YlOrRd`, `viridis`, and `blues` for water/depth, `Map 0.57.0`, `0.62.0`).
   - **Lines over rasters** (`Map 0.63.3`) and **multi-sheet georeferenced archival maps** (`Map image input 0.8.2`, `Map 0.63.2`).
   - **Column-width map typography** (`Map 0.63.2`) and **Story map** leg playback (`Map 0.63.0`) + click-to-enlarge figures.
4. **Omission of public-health-native forms absent from Vega-Lite.** Because Vega-Lite's gallery is general-purpose, `example-charts` leaves out signature epidemiological visuals Fieldwork already draws: proportional-area symbols (`Size by`) vs. crowded-point colouring (`Colour by`), georeferenced archival plates (`map_image_input`), directional transmission lines colour-locked to a **Transmission tree**, **Geoprivacy** before/after (`Donut geomask 0.6.1`), **PRISMA 2020 flow diagrams**, **meta-analysis forest plots** (`Pool estimates 0.2.1`), **Marked intervention dates** on epi curves, and **explicit surveillance blind-spot maps** (West Africa Ebola's 10 zero-genome districts; Tanzania's 25/31 unsampled HIV-1 regions).
5. **Two small parity loose ends.** `geo_choropleth` pulls Nigeria's DTP1 map with default parameters and no tailored title; and of the 39 feasible Vega-Lite chart forms in [chart-gallery-inventory.md](chart-gallery-inventory.md), `point_invalid_color` is now fillable from the Ebola or HIVDR subnational tables (while `layer_line_errorband_ci` remains blocked only by offline satellite steps in the Node build).

---

## 2 · Baseline: what Fieldwork `0.229.0` already gets right

Public health cartography and data visualization are strongest when **Science** and **Art** reinforce each other rather than trading off. Fieldwork `0.229.0` already establishes six strong foundations across `Map`, `Chart`, `Network`, `Gallery`, and `Story map`:

| Dimension | **The Science** (analytical rigour & how it is enforced) | **The Art** (perceptual craft & visual clarity) | **Evidence in `0.229.0`** |
| --- | --- | --- | --- |
| **Measure, mark & axis integrity** | Counts map to area-proportional symbols (`r ∝ √v`, so 4× count = 4× area); rates/shares map to shaded polygons. Dual axes are refused (*out-of-scope decision*). Units and numerator/denominator vintage warnings travel automatically (*run-time check*). | Large proportional marks draw first and partly transparent so small marks stay visible; crowded points switch to fixed-size `Colour by` with highest values on top. | `Map` `Size by` (Snow) vs. `Colour by` (MERS); `Chart` single-axis rule; `Rate 0.8.2` captions. |
| **Guarding against pareidolia** | Choropleths pair with Moran's *I* permutation tests (`Spatial autocorrelation`); epi curves pair with alert thresholds, moving averages, and aberration detection; exact binomial-normal GLMM avoids ~3.8× continuity-correction inflation on zero-event strata. | Clean SVG permutation bell curve paired directly under every Moran map; dashed thresholds, muted shaded periods, and direct end-of-line labels instead of legend clutter. | `Map 0.59.0` Moran's *I* curve (Rio, Ebola, HIVDR); `Chart` `level`, `trend`, `periods`; `Pool estimates 0.2.1`. |
| **Missingness & blind-spot honesty** | Unmeasured polygons are not zero (*rendering rule*); suppressed small-denominator rates are not zero; missing dates are never bridged. | Neutral grey unmeasured polygons never tinted by study-area fill (`Map 0.55.3`); series lines break at gaps (`Chart 0.28.2`); suppressed bars drawn at zero and counted in captions. | Ebola (10 zero-genome districts), Tanzania HIVDR (25/31 blank regions), South London & syndromic charts. |
| **Scale, terrain & shared frames** | WGS84 geodesic distances, area-normalized raster densities (`count per km²`), tied-value quantile merging, and one locked scale across panels and animated frames (*run-time check*). | Circle **Focus insets** enlarge inter-mark distances without enlarging marks; square **Overview insets** locate local studies; both avoid boundaries, marks, and north arrows. GDAL hillshade (45° NW) + brown labelled index contours + blue depth bands. | `Map` insets (`0.61.0`), relief (`0.60.0`), contours (`0.58.0`), `arrangement` panels, `Frames from`, Kenya/Rwanda pyramids. |
| **Colour semantics & cross-figure unity** | Qualitative hues for categories; monotonic sequential ramps for ordered values; `Chart` refuses >6 hues (*hard stop*), requiring upstream grouping or faceting. | Okabe-Ito 6-hue colourblind-safe palette + distinct shapes + toggleable dark outlines for greyscale print and busy basemaps. **Cross-figure unity:** `Chart` transmission tree and `Map` infection lines share the exact same generation palette (deep violet → coral). | `Map` & `Chart` 6-colour palette, ColorBrewer (`YlGnBu`, `YlOrRd`, `blues`) & `viridis` ramps, Hagelloch/MERS generation harmony. |
| **Context, history, privacy & provenance** | Online basemaps auto-log a Methods *limitation* (external context, not data). Sensitive locations use `Donut geomask` and `Basemap: None`. Receipts record channel mappings, palette authority, licences, and hidden layers. | Up to 4 georeferenced archival map sheets (`map_image_input`) beneath modern vectors; tunable boundary thickness (`Very thin` to `Thick`); Story Map pacing with click-to-enlarge diagrams. | `Map image input 0.8.2`, `Donut geomask 0.6.1`, `Map 0.56.0` borders, `Story map` & `Gallery` drafts. |

---

## 3 · Strengthening the **Science** in Fieldwork (proposed)

These five enhancements target the highest-value epistemic, statistical, and spatial weaknesses still open in Fieldwork `0.229.0`. Each is **proposed only** and requires its own experiment record and admission review before implementation (`AGENTS.md`).

| ID | Gap & proposed capability | Why it strengthens the **Science** | Current limitation in `0.229.0` |
| --- | --- | --- | --- |
| **S1** | **Policy-threshold, equal-interval, and manual breaks on choropleths** | Quantiles always put ~20% of places in the darkest shade, even when every district is safely below—or dangerously above—an epidemiological cut-point (e.g., WHO's 10% NNRTI PDR switch line, 80% immunization coverage target, or an incidence epidemic threshold). Supporting fixed policy/manual breaks and equal intervals alongside quantiles lets maps reflect decision thresholds directly—and lets side-by-side panels teach how classification changes interpretation. | Polygons shade by 5-class quantiles only (with tied-value merging); rasters already offer quantile vs. equal steps. |
| **S2** | **Small-denominator & estimate-uncertainty cues on polygons** | A rural district with `1/2 (50%)` resistance or `1/400` deaths carries vastly wider uncertainty than an urban district with `50/100 (50%)`, yet both receive the exact same solid fill. Adding an optional reliability threshold with subtle hatching/stippling (or an explicit low-`n` key cue) brings `Map` into parity with `Chart`'s suppressed-rate discipline and prevents over-interpreting noisy choropleth hot spots. | `Map` shades every non-null polygon uniformly regardless of denominator size or CI width; caveats stay in prose or a separate table. |
| **S3** | **Zero- or baseline-centred diverging ramps for signed maps** | Change over time (*1854 less 1849 cholera deaths*), deviation from a national mean, and model residuals have a meaningful neutral centre (`0`). Sequential ramps flatten sign changes and can make a small decrease look adjacent to a small increase. A colourblind-safe diverging ramp (e.g., `BrBG` or `PuOr` anchored at zero/baseline) preserves sign and magnitude truthfully. | `Configure… → Polygons → Colours for a value` offers sequential ramps only (`YlGnBu`, `YlOrRd`, `viridis`, `blues`). |
| **S4** | **High-evidence public-health chart forms still missing from `Chart`** | [chart-gallery-inventory.md](chart-gallery-inventory.md) documents specific forms rated **Clear** in CDC (`SS1978`, *Field Epidemiology Manual*) and WHO AFRO/IDSR guidance that `Chart` cannot yet draw: (1) **histograms & Wilkinson dot-plot epi curves** (one square/dot per case for small outbreaks, IDSR-2010 §3.2); (2) **step / Kaplan-Meier survival & cumulative frequency curves** (`line_step`, `area_cumulative_freq`); (3) **box plots & jittered dot plots** showing distribution and outliers instead of hiding spread behind a mean; (4) **100% normalized stacked bars**; and (5) **time-varying weekly thresholds & multi-year seasonal overlays** (IDSR malaria median/Q3 epidemic curves). | Currently marked `Gap` or `To check` in `chart-gallery-inventory.md`; practitioners must fall back to summary bars or prose. |
| **S5** | **Projection & numerator-vs-rate guardrails on `Map`** | Web Mercator inflates high-latitude areas dramatically on continental/world maps, and mapping raw case counts onto polygons of unequal population creates a population map in disguise. Adding (a) an explicit projection/area-distortion note (or equal-area static projection option for continental/global study areas) and (b) a soft warning when a choropleth shades a raw count rather than a rate, share, or density turns cartographic best practice into a gentle run-time check. | Static and interactive maps do not currently warn when raw counts are shaded on polygons or offer equal-area static projections for global/continental scales. |

---

## 4 · Strengthening the **Art** in Fieldwork (proposed)

Good public health design is not decoration—it reduces cognitive load, clarifies visual hierarchy, respects print and screen constraints, and helps a reader grasp the signal in seconds. These five enhancements target the highest-leverage perceptual and editorial craft gaps in `0.229.0`:

| ID | Gap & proposed capability | Why it strengthens the **Art** | Current limitation in `0.229.0` |
| --- | --- | --- | --- |
| **A1** | **Unified print-scale typography across `Chart`, `Map`, and `Gallery`** | `Map 0.63.2` fixed map text shrinking to ~10 px inside draft columns by drawing at column width (`14 px` text), but half-width `Chart` figures in `Gallery` and PDF exports still suffer small print ([Experiment 244](../experiments/244-a-gallery-of-a-projects-figures.md)), and tall vertical bar charts beside short maps leave awkward whitespace voids in two-column rows. Aligning `Chart` column-width typography, tick-label density, and Gallery row/column flow makes every exported PDF and Gallery read like a coherent monograph. | Open in Experiment 244 and `widgets/examples.json`'s `notYet` note for `example-charts`. |
| **A2** | **Direct annotation & selective callouts (less legend hunting)** | Readers comprehend annotated figures faster than figures that force eyes back and forth between legend, table, and plot. Extending `Chart`'s `Marked dates` and end-of-line labels to support **dated event callouts with arrows** (IDSR-UG §3.2.2: first case, notification, lab confirmation, response), **direct value labels on key bars/outliers**, and **selective top-N or user-picked polygon/point callouts** on static maps removes visual friction without cluttering the frame. | `Chart` supports `Marked dates` and `Shaded periods` on date axes only; `Map` auto-labels layers with ≤5 points but cannot selectively call out 3–5 focal districts on a 63-district static choropleth. |
| **A3** | **Publication-grade static plate composition & figure-ground restraint** | Online street tiles often fight thematic data with bright road shields, POI icons, and competing hues. Strengthening Fieldwork's offline/clean ground options—such as a quiet monochrome land/water/border context layer (subtle neighbouring-country outlines and water tint with `Basemap: None`) and refined margins/alignment among title, subtitle, inset border, scale bar, north arrow, key strip, and source footer—dramatically elevates figure-ground contrast without sending viewport coordinates to an external tile server. | `Basemap: None` leaves the study area floating on blank white with no surrounding geographic context; online OSM street tiles are visually busy underneath thematic fills. |
| **A4** | **Curatorial structure in `Gallery` & deliberate colour harmony across figures** | A flat 46-card numbered grid showcases breadth, not editorial judgment. Adding optional **thematic section headings and short curatorial lead-ins** to `Draft as → Gallery` turns a gallery into a readable visual essay. Pairing that with reusable project-level category colours (extending the transmission-tree ↔ map generation-palette idea so *Region A*, *Subtype C*, or *Facility 1* keeps the same colour across every chart and map in a project) builds effortless visual coherence across Story Maps and publications. | `Gallery` renders one flat grid with no thematic headings; colour assignment is independent per widget except for transmission generations. |
| **A5** | **Purposeful emphasis & visual contrast (highlighting the signal)** | In many public health figures, one district, one lineage, or one age cohort is the focal story while 20 others are context. Supporting a clean **focus-vs-context treatment** (drawing focal series/bars/polygons in full colour and muting comparison peers in soft grey, as `layer_bar_annotations` already hints at for threshold exceedance) lets practitioners guide the reader's eye ethically without hiding comparison data. | `Chart` supports highlighting bars past a single threshold (`markPast`), but neither `Chart` nor `Map` has a general focal-category highlight ("highlight these 1–2 series/places, mute the rest to grey"). |

---

## 5 · Using worked examples as the evaluation instrument

Per `AGENTS.md`, enhancements in Fieldwork are evaluated through real worked examples rather than abstract demos:

1. **Keep `example-charts` as the Vega-Lite parity regression benchmark (light refresh).**
   - Keep its narrow, auditable mandate: reproducing Vega-Lite's gallery from real public-health workflows.
   - Refresh its build against `0.229.0`, add `point_invalid_color` using the Ebola or HIVDR subnational table (38/39 feasible charts), and give `geo_choropleth` an explicit title.
2. **Build a curated companion worked example — *"Public Health Cartography & Data Visualization: Art and Science"* (`Story map` + `Gallery`).**
   - Harvest **8 live plates** from existing worked examples (zero static data charts) pairing each **Science** rule with its **Art** decision, and use it as the living before/after testbed as items from Sections 3 and 4 land:

| Plate | Live workflows harvested (available in `0.229.0` today) | **Science** lesson | **Art** lesson | Future S/A upgrade tested here |
| --- | --- | --- | --- | --- |
| **1 · Place, history & crowding** | Snow's 1855 Map 2 + proportional deaths (`Size by`) beside MERS Korea hospitals (`Colour by` + Focus inset) | Area scaling (`r ∝ √v`) for counts; switching encodings when marks crowd | Archival sheet layering; vermillion contrast; circular Focus inset separating marks | **A2** (selective callouts), **A3** (plate polish) |
| **2 · Scale, orientation & movement** | Oswego 1940 (`Overview inset`) + Lake Albert desire lines + Albert Nile route | Geodesic distance and regional framing | Square Overview inset; straight vs. routed line hierarchy | **A3** (quiet context ground) |
| **3 · Small multiples on a locked scale** | Bunia 3-source street isochrones (`arrangement: row`) + Kenya/Rwanda census pyramids side by side | Shared scale exposes source disagreement and demographic shifts without distortion | Multi-panel alignment, single shared key, clean panel titles | **A1** (Gallery typography & row balance) |
| **4 · Terrain, water & vertical datums** | Manila / Surigao sea-level rise or Rio elevation: hillshade + labelled contours + blue bands | Vertical datum discipline and elevation-band exposure | 45° NW relief, brown index contours, semantic blue depth ramp | **A3** (relief/contour print polish) |
| **5 · Testing what the eye sees** | Rio dengue or West Africa Ebola choropleth + Moran's *I* cluster map & bell curve; syndromic curve with threshold, moving average & shaded periods | Separating true spatial/temporal clustering from visual pareidolia | Paired map + SVG bell curve; dashed reference lines and muted period shading | **S1** (policy threshold breaks), **S4** (IDSR weekly thresholds & dot-plot epi curve), **A2** (event arrows) |
| **6 · Blind spots, small numbers & signed change** | West Africa Ebola (10 blank districts) + Tanzania HIVDR (25/31 blank regions) + South Africa HIVDR binomial-normal vs. logit `+0.5` forest plot + South London 1854-less-1849 change | Missing ≠ zero; exact binomial-normal pooling; signed change around zero | Neutral grey missing polygons; paired live forest intervals | **S2** (small-denominator hatching), **S3** (diverging ramp for 1854-less-1849) |
| **7 · One palette across space and time** | Hagelloch or MERS **Transmission tree** (`Chart`) + **Lines between records** (`Map`) + Snow's epi curve with **Marked date** | Linking serial intervals directly to spatial transmission links and dated interventions | Shared generation palette across chart and map | **A4** (project-level category colours), **A5** (focal-chain highlight) |
| **8 · Ethics & evidence beyond Vega-Lite** | Geoprivacy (`Donut geomask` before/after, `Basemap: None`) + **PRISMA 2020 flow** (`Chart`) + **Open-access co-authorship network** (`Network`) | Protecting participant privacy without erasing spatial signal; structured evidence accounting | Deliberate basemap removal with explicit scale bar; domain-native public health forms | **A3** (quiet non-leaking context ground), **A4** (Gallery thematic sections) |

---

## 6 · Recommended order of work

If prioritized by impact per unit of complexity and alignment with existing worked examples:

1. **Near-term, high-craft wins (smallest surface, immediate payoff across all 20 worked examples):**
   - **A1** (unified `Chart` + `Map` print-scale typography in `Gallery` and PDF drafts)
   - **S3** (zero-centred diverging ramp on `Map` choropleths)
   - **S1** (policy-threshold / equal-interval breaks on `Map` choropleths — immediately transforms South Africa HIVDR's 10% WHO threshold and Nigeria immunization targets)
   - **A4** (thematic section headers in `Draft as → Gallery`)
2. **Medium-term, high-impact epidemiological wins:**
   - **S2** (small-denominator reliability cue / hatching on choropleths)
   - **A2** (IDSR dated event arrows on epi curves + selective focal labels on static maps)
   - **A5** (focus-vs-context muting for focal series/districts)
   - **S4** (Wilkinson dot-plot epi curves, histograms, box plots, and time-varying IDSR threshold lines)
3. **Foundational cartographic polish:**
   - **A3** (quiet offline neighbouring-border/water ground under `Basemap: None` + refined static plate layout)
   - **S5** (count-on-polygon soft warning + equal-area static projection option for continental/world maps)

---

## 7 · What this does not establish

- **No practitioner comprehension or aesthetic evaluation was run.** This audit inspects `example-charts` (`80b00666`), Fieldwork's widget manuals, `widgets/examples.json`, and `docs/audits/chart-gallery-inventory.md` at `0.229.0` (`d772e959`). Whether any proposed change (such as small-denominator hatching or diverging ramps) improves actual practitioner decisions must be tested with practitioners, not inferred from design principles.
- **No external cartographic standards were newly downloaded.** Agency display evidence remains bounded to the CDC (`SS1978`, *Field Epidemiology Manual*), WHO AFRO / Uganda IDSR, and *Epidemiologist R Handbook* sources already audited in [chart-gallery-inventory.md](chart-gallery-inventory.md).
- **Nothing in Sections 3, 4, or 6 is admitted or scheduled.** Each item is a candidate direction from this audit and requires an experiment record, semantic admission review where relevant, and practitioner prioritization before moving into `TODO.md` or implementation.
