# 238 · An ecological niche model for urban dengue

_Created 2026-12-09 · Updated 2026-12-09_

**Status:** asked; answered 2026-12-09. Written before anything is built (TODO, the batches from 0.211, item 8; moved to 0.222 by the
practitioner, 2026-12-07 and 2026-12-08). Its first steps are done: the sources found and read at open copies, the
vector's open presence records counted, and the widgets that could carry a model inventoried. The compendium's files
are downloaded; nothing is built. Both models are to be offered (the practitioner, 2026-12-09: *"can it be both as
options?"*); the admission review comes next.

## The question

The practitioner, 2026-12-02: *"Something to consider for the Brazil dengue in terms of ecological niche model for
dengue, ideas from ChatGPT"*. Can the Brazil dengue example say where in Rio de Janeiro state the vector, *Aedes
aegypti*, could live, from open records of where it was found and open layers of the ground, and keep that apart from
where dengue was notified?

Three models answer three questions, and are not interchangeable:

| Model | Asks | Needs |
| --- | --- | --- |
| Where the vector can live | suitability for *Ae. aegypti* | presence records of the mosquito, and layers |
| Where transmission can happen | whether temperature lets the virus pass | a thermal response for transmission |
| Where people are infected | notified cases | the example's own counts, by municipality and week |

The example holds the third. This experiment is about the first two.

## The sources, read 2026-12-09

Found by a research pass from open copies; nothing downloaded. A file named here waits for the practitioner's yes.

| Source | Open copy and licence | What it gives | Gap |
| --- | --- | --- | --- |
| Mordecai and others 2017, PLoS NTD 11(4):e0005568, [doi:10.1371/journal.pntd.0005568](https://doi.org/10.1371/journal.pntd.0005568) | CC BY 4.0 | R0's thermal response for *Ae. aegypti*: optimum 29.1 °C (28.4–29.8), lower limit 17.8 °C (14.6–21.2), upper 34.6 °C (34.1–35.6); with an 8 °C daily range, 28.5, 13.5 and 34.2 °C | The fitted trait curves' parameters are not found in the open text; the authors' Figshare record ([doi:10.6084/m9.figshare.4563928](https://doi.org/10.6084/m9.figshare.4563928)) sets **no licence**. A correction exists, not yet read |
| Kraemer and others 2015, Sci Data 2:150035, [doi:10.1038/sdata.2015.35](https://doi.org/10.1038/sdata.2015.35) | CC BY; data on Dryad, [doi:10.5061/dryad.47v3c](https://doi.org/10.5061/dryad.47v3c), **CC0**, 7.0 MB | The global compendium of *Aedes* occurrence, 1960–2014: through GBIF's copies, 245 *Ae. aegypti* and 117 *Ae. albopictus* records in Rio de Janeiro state | Counted through GBIF, not in the Dryad files themselves |
| GBIF occurrences, the state's GADM outline | per dataset | 425 *Ae. aegypti* records, 1986–2026: the compendium 245, Fiocruz CCULI 129, ICMBio 37, iNaturalist 12 | Fiocruz and iNaturalist records are CC BY-NC 4.0, kept apart from share-alike data; filtering by the recorded state name instead gives 485, a different set |
| Knoblauch and others 2025, Lancet Planet Health 9(4):e264, [open PDF](https://researchonline.lshtm.ac.uk/id/eprint/4675928/1/Knoblauch-etal-2025-Urban-Aedes-aegypti-suitability-indicators-a-study-in-Rio-de-Janeiro-Brazil.pdf) | CC BY 4.0 | Urban *Ae. aegypti* suitability in Rio from satellite and street-view indicators at 200 m, against ovitrap eggs | A Bayesian spatio-temporal model, not presence-background; no data statement seen |
| Santos and others 2020, IJERPH 17(18):6537, [PMC7558446](https://pmc.ncbi.nlm.nih.gov/articles/PMC7558446) | CC BY 4.0 | A receptivity index over Rio's 160 neighbourhoods from ground temperature, rain, land use, density, informal settlements and census infrastructure | Principal components, not a niche model; the city's 3,400 ovitraps (2013–2015) it used are not openly released |
| Arboleda and others 2009, Medellín, [PMC2800332](https://pmc.ncbi.nlm.nih.gov/articles/PMC2800332) | CC BY 3.0 | MaxEnt on geocoded dengue cases with Landsat bands, NDVI and terrain | Models cases, not the vector |
| Li and others 2017, Guangzhou, [PMC5486305](https://pmc.ncbi.nlm.nih.gov/articles/PMC5486305); Wu and others 2021, [PMC8462684](https://pmc.ncbi.nlm.nih.gov/articles/PMC8462684) | CC BY 4.0 | MaxEnt at 1 km on cases, with climate, NDVI, roads, density, land cover | As above |
| Elith and others 2011, Divers Distrib, [doi:10.1111/j.1472-4642.2010.00725.x](https://doi.org/10.1111/j.1472-4642.2010.00725.x) | free to read, no licence stated | MaxEnt explained for ecologists | Phillips and others 2006, the original, has no open copy |
| Fithian and Hastie 2013, [arXiv:1207.6950](https://arxiv.org/abs/1207.6950) | open | MaxEnt is a Poisson point process, fitted as a logistic regression with the background weighted without limit | Renner and Warton 2013, the same result, has no open copy |
| maxnet ([CRAN](https://cran.r-project.org/package=maxnet)) | MIT | Maxent's features and regularisation, fitted by glmnet | Its penalised fit is not Regression's unpenalised one |
| Conta Ovos ovitrap API | "All rights reserved" | Egg counts with places | Not open; 6 records for the city of Rio. Excluded |

Two of ChatGPT's points did not survive reading: no open MaxEnt study of the vector in the city of Rio was found, and
the city's ovitrap data, which would be the best presence and absence records, are not open.

## What Fieldwork already has

Inventoried by input and output ([examine widgets before proposing](../audits/widget_audit.md)):

| Widget | In | Out | For a niche model |
| --- | --- | --- | --- |
| Find satellite products, Search a satellite catalog | a question, an area | products, files | ground temperature (MODIS), elevation (Copernicus), as in the example's seventh workflow |
| Sample a raster | files or a raster, points or areas | a table | each record's covariates at its place |
| Point data | a table with coordinates | points | presence records |
| Point grid | an area | points | background points |
| Regression | a table | estimates, or rows with fitted values | presence against background, logistic: the point-process model of Fithian and Hastie, unpenalised |
| Apply ruleset | a table | the table with computed columns | a thermal limit as a rule: inside 17.8 to 34.6 °C or not |
| Spatial autocorrelation | areas with a value | Moran's I | whether suitability clusters |

**The closest extension, weighed:** presence against background is a logistic Regression on points sampled for their
covariates. The weighting that makes it MaxEnt's point process (background weights going to infinity) and maxnet's
penalty are what Regression lacks. The temperature curve would be an extension of Apply ruleset only as limits and an
optimum; the curve itself needs the trait parameters, which are not open.

## What a suitability surface must not be read as

Stated before any result:

- **Not cases, and not risk.** It says where records of the mosquito resemble the ground, not where people are
  infected.
- **Not abundance.** Presence-only records say nowhere that the vector is absent, and nothing of how many.
- **Not unbiased.** Records gather where collectors went: 290 of the state-name records are one museum's specimens, 108
  of them from 1939. Background points must carry the same bias, or the model learns where collectors went.
- **Not this year's.** The compendium ends in 2014; the example's cases are 2024.

## The compendium's files, downloaded 2026-12-09

The practitioner, 2026-12-09: *"Yes to download for exp 238."* Dryad's six files (6,966,759 bytes, version 4), each
matching the checksum Dryad lists, kept outside the repository with a record of how they were read. Brazil holds 5,057
*Ae. aegypti* and 3,444 *Ae. albopictus* records. In a rough box around Rio de Janeiro state, which takes in edges of
three neighbouring states: 343 *Ae. aegypti*, 136 of them points and 207 the centroids of administrative areas, and 291
*Ae. albopictus*, 27 points and 264 centroids, from 1986. Not yet counted inside the state's outline. Some records
carry the year "NA", not yet explained. A polygon's centroid is not where a mosquito was found, which a
presence-background model would have to handle.

## What would close it

1. ~~The practitioner's yes to download the compendium's Dryad files (CC0, 7.0 MB), or to read GBIF's occurrences for
   the state through its API, the NC records kept apart.~~ Downloaded 2026-12-09 (above).
2. ~~A choice of what is built: presence against background in Regression, with the weighting stated, or the thermal
   limits alone as a rule over the example's ground temperature, which needs no presence records.~~ Both, as options
   (the practitioner, 2026-12-09: *"For Experiment 238 can it be both as options?"*). They answer different questions
   (where the vector can live; where temperature lets the virus pass), so the example shows them side by side and
   never as one surface.
3. Then the admission review of what is added, in this record, before it is built.

## What this does not establish

That a niche model would be useful to the example's practitioner; that the counts above match the files they come
from (they are GBIF's counts, read 2026-12-09); that Mordecai's limits, fitted to laboratory traits at constant
temperature, hold for Rio's daily ranges.
