# WorldPop's future population projections, read for the agent-based models

_Created 2026-12-01 · Updated 2026-12-01_

**Standing of this note.** A reading of WorldPop's *Future Population Projections*
([hub.worldpop.org, category 21](https://hub.worldpop.org/project/categories?id=21)), asked for by the practitioner on
2026-12-01: *"Let's also look at Future pop from Univ of Southampton and how it can be used (or not) for our ABM
workflows"*. Nothing is built. Read through WorldPop's REST API (`/rest/data/future_pop/FPP_v02`) and the dataset's
release statement (290 KB, read with the practitioner's leave). File sizes were read from the server's headers.

**The finding.** Not an input for the outbreak models: it gives people per cell with no age or sex, every five years,
in global files of about 3.8 GB. What those models need, people by age and sex by district, is in WorldPop's R2025A
release, the data these projections start from. The projections fit a different question: how many people will live
where something happens in 2050 or 2100, under each scenario.

## What it is

- **Dataset:** Global 1km-grid population projections for 2025–2100 consistent with the Shared Socioeconomic Pathways
  3.2 national population projections, version 0.2; released 2025-09-25. Bondarenko M., Tejedor-Garavito N., et al.,
  Tatem A. J. (2025), doi:[10.5258/SOTON/WP00849](https://doi.org/10.5258/SOTON/WP00849). The only dataset in the
  category.
- **Content:** for each of SSP1 to SSP5, 16 GeoTIFFs, 2025 to 2100 every five years: people per cell at 30 arc-seconds
  (about 1 km), WGS84. Totals only; nothing by age or sex.
- **Files:** one zip per scenario, global, none per country: 4.07 to 4.16 GB each (19.6 GB for all five).
- **Licence:** CC BY 4.0, redistribution allowed; offered "as is", without warranty.
- **Funding:** Wellcome Trust (grant 308679/Z/23/Z); WorldPop, University of Southampton, with the University of
  Bristol.

## How it is made (the release statement)

1. Each country's total every five years is taken from the SSP 3.2 national scenarios.
2. Each level-2 administrative unit's share of the national population is taken from WorldPop Global2 R2025A
   (doi:[10.5258/SOTON/WP00845](https://doi.org/10.5258/SOTON/WP00845)) and **held** through 2100.
3. The share of cells that became built settlement in each unit from 2015 to 2025 is carried forward in five-year
   steps, and new settlement cells are chosen by their probability of becoming built (Nieves et al. 2020,
   doi:[10.3390/rs12101545](https://doi.org/10.3390/rs12101545)).
4. R2025A's population, with the new settlement cells, is scaled to each scenario's national total.

What follows from this: no one moves between districts beyond what the national total does, so rural-to-urban shifts
between districts are not in it; within a district, change goes where new settlement is predicted. One surface per
scenario; no uncertainty is published.

## For the agent-based models

| What the models need (experiment 220) | What FuturePop gives |
| --- | --- |
| People by age and sex | Totals only |
| By district | About 1 km cells, district shares fixed from 2025 |
| An outbreak's weeks or months | Five-year steps, 2025 to 2100 |
| Read in one browser tab on a laptop | A 3.8 GB global zip per scenario |

**Not for the outbreak models** (Hagelloch's measles, the Gaborone and Nord-Kivu–Ituri disease models): at their time
scale 2025 and 2030 differ little, and an age structure is what they lack.

**R2025A instead.** The same catalogue holds WorldPop's Global2 R2025A, 2015 to 2030: counts and age-and-sex
structures, by country, at 100 m and 1 km, constrained to buildings (REST aliases `G2_CN_POP_R25A_100m`,
`G2_CN_Age_R25A_100m` and their 1 km forms). It is the source of these projections and matches experiment 220's "a
population from the census … by age and sex, by district". Fieldwork's WorldPop list
(`widgets/worldpop-catalogue.json`, taken 2026-10-22) still offers the 2000–2020 series only.

## Where it could serve

- **Exposure in a scenario's future:** the people inside the coastal sea-level zones in 2050 or 2100, under the SSP
  that matches the sea-level scenario. Raster input and totals over areas already do this; only a per-country file is
  missing.
- **Long-run disease projections** under climate and population scenarios, such as dengue suitability with population.
  These are compartmental models over decades, not agents on a laptop.

Either would need a step outside Fieldwork: one country cut from the global zip into a file a browser reads by window
(a Cloud-Optimized GeoTIFF), kept with its digest and citation, as the boundaries repository keeps its files.

## Not read or not established

- **How the GeoTIFFs are stored in the zips** (tiled or not, compressed or not). A read of the zip's last 64 KB was
  asked for; the server answered with the whole file despite advertising byte ranges, 22.8 MB arrived before it was
  stopped, its first entry was the folder, and the part read was deleted. What is established: data.worldpop.org
  sends these zips whole, so no window can be read from them directly.
- Whether the national SSP totals match the UN's World Population Prospects for the years they share.
- Neither the projections nor R2025A were run in Fieldwork for this note.
