# Inventory of Resources for Subnational Drug Resistance Mutations (Focus: HIV and TB in Africa)

_Created 2026-12-09 · Updated 2026-12-09_

Asked by the practitioner, 2026-12-09: *"Is it possible to obtain data on drug resistance mutations at sub country level?"*, *"I am still thinking of HIV drug resistance"*, and *"HIV and TB for African countries"*. Researched the same day from open repository documentation and published literature; no external dataset has been downloaded, probed programmatically, or bundled yet. Companion to [`genomic_epidemiology_worked_example.md`](genomic_epidemiology_worked_example.md), [`../experiments/245-a-review-that-pools-hiv-drug-resistance.md`](../experiments/245-a-review-that-pools-hiv-drug-resistance.md), and [`../experiments/247-clustered-beyond-chance-over-areas.md`](../experiments/247-clustered-beyond-chance-over-areas.md).

---

## 1. Cross-Pathogen Overview: Subnational Granularity

Sub-country (province, state, district, or city) drug resistance mutation (DRM) data are available publicly, but granularity varies sharply by pathogen because of patient confidentiality and repository curation practices:

| Pathogen | Primary Open Resources | Typical Subnational Granularity | Direct Download Readiness |
| --- | --- | --- | --- |
| **Malaria** (*P. falciparum*, *P. vivax*) | **MalariaGEN (`Pf7`/`Pf8`, `Pv4`)**, **WWARN / IDDO Molecular Surveyors** | **Admin-1 (province/state), study site, and site lat/lon** | **High** — open TSV/CSV tables with `kelch13`, `pfcrt`, `pfmdr1`, `dhfr`, `dhps` calls, denominators, and coordinates. |
| **Bacterial AMR** (*Salmonella*, *K. pneumoniae*, *E. coli*, *N. gonorrhoeae*, etc.) | **NCBI Pathogen Detection / MicroBIGG-E** (`AMRFinderPlus`), **Pathogenwatch** | **State/province and city** via INSDC `/geo_loc_name` (dense in US/UK/EU/Australia; patchier in LMICs) | **High** — bulk TSV/BigQuery exports linking isolates to point mutations and resistance genes. |
| **Tuberculosis** (*M. tuberculosis*) | **CRyPTIC** (Zenodo), **WHO Mutation Catalogue**, **TB-Profiler / Pathogenwatch**, **ENA / NCBI BioSample** | **Country or consortium study site** in consolidated releases; **province/city/district** in selected BioSample cohorts and published subnational surveys | **Medium** — open Parquet/CSV/TSV tables exist; subnational linkage often requires joining ENA/BioSample `/geo_loc_name` or extracting published tables. |
| **HIV** (HIV-1 DRMs) | **PHIA Surveys**, **Stanford HIVDB**, **LANL HIV DB**, **PANGEA-HIV**, **NCBI GenBank `/geo_loc_name`**, **PMC / national surveillance reports** | Mostly **country + year** in central sequence tables (coarsened for privacy/stigma); **province/state/city** recoverable via survey microdata, linked `/geo_loc_name`, or published national/provincial survey tables | **Medium to Low** — requires either PHIA portal registration, joining Stanford/GenBank metadata, or systematic literature extraction. |

---

## 2. Practical Routes to Subnational HIV Drug Resistance Data

Central HIV repositories rarely offer a one-click global subnational CSV, so three practical acquisition routes apply:

1. **Stanford HIVDB curated datasets joined to NCBI `/geo_loc_name` *(best sequence-level route)*.**
   - Stanford HIVDB publishes downloadable curated datasets that separate **ART-naive (pretreatment / transmitted DR)** from **ART-experienced (acquired DR)** isolates, include exact mutation calls (`K103N`, `M184V`, `K65R`, `Y181C`, `G190A`, INSTI mutations), and carry each sequence's **GenBank accession**.
   - Joining those accessions against NCBI GenBank / BioSample `/geo_loc_name` (standardized as `Country: Province/State` or `Country: City`, e.g., `South Africa: KwaZulu-Natal`, `Kenya: Nairobi`) recovers subnational geography wherever submitters recorded it, without losing treatment-exposure status.
2. **Raw NCBI GenBank / LANL HIV sequences scored via Stanford Sierra API.**
   - Query NCBI Virus / GenBank or LANL HIV Sequence Database for HIV-1 *pol* (PR/RT/IN) records with populated subnational `/geo_loc_name` strings, then batch-score FASTA sequences through Stanford HIVDB's public **Sierra GraphQL API** to obtain standardized DRM profiles and drug-class resistance calls.
   - *Limitation:* Raw GenBank headers frequently omit ART exposure history, so sequences must be linked back to their BioProject or publication before computing prevalence.
3. **Open-access national / multi-province HIVDR surveys and systematic reviews *(cleanest denominators)*.**
   - Nationally representative household or clinic-based HIVDR surveys published in PMC (CC-BY) or national public health bulletins report explicit province/region denominators (`n`) and resistant/mutation counts (`events`), making them directly usable for rate mapping, spatial autocorrelation, and binomial-normal meta-analysis.

---

## 3. Inventory of Resources for Africa: HIV Drug Resistance

| Resource | Geographic Coverage & Granularity | Data Type & Mutations | Access & Licensing Notes |
| --- | --- | --- | --- |
| **PHIA Surveys** (Population-based HIV Impact Assessment, ICAP / Columbia University) | **Province / region** across 15+ African countries (South Africa, Kenya, Uganda, Malawi, Zimbabwe, Zambia, Eswatini, Ethiopia, Tanzania, Nigeria, Cameroon, Côte d'Ivoire, etc.) | Probability-sampled household survey microdata: HIV prevalence, viral load suppression, and **PDR/ADR drug resistance markers** by subnational stratum | Free registration and analysis proposal at `phia-data.icap.columbia.edu` (controlled public-use access; check redistribution terms before bundling). **Strongest denominator validity.** |
| **Stanford HIVDB + NCBI GenBank `/geo_loc_name`** (and **SATuRN / bioAfrica** regional mirror) | **Province / county / city** where annotated in GenBank; densest in **South Africa, Kenya, Uganda, Nigeria, Cameroon, Ethiopia, Botswana** | Sequence-level PR/RT/IN mutations (`K103N`, `M184V`, `K65R`, `Y181C`, `G190A`, DTG/INSTI mutations) + ART exposure in Stanford curated tables | Open download (INSDC public domain sequences; Stanford curated tables require citation). Convenience/sentinel-sampled rather than population-representative. |
| **LANL HIV Sequence Database** | 40+ African countries (>105,000 *pol* sequences, 1990–2024); subnational fields populated where submitted to GenBank | Aligned HIV-1 *pol* sequences, subtype (`C`, `A1`, `D`, `CRF02_AG`), and geographic metadata | Open web search and bulk alignment download at `hiv.lanl.gov`. Requires downstream DRM scoring (e.g., Stanford Sierra) and ART-status linkage. |
| **NICD / NHLS Surveillance (South Africa)** & open-access PMC national surveys | **9 South African provinces**; multi-province/regional breakdowns in Kenya, Uganda, Nigeria, Ethiopia | Aggregated provincial PDR, ADR, and emerging **dolutegravir (DTG)** resistance tables | Open-access reports (`nicd.ac.za`) and CC-BY PMC articles/supplements. Directly fits Fieldwork's literature extraction and pooling workflow. |
| **PANGEA-HIV** (incl. Rakai Health Sciences Program in Uganda, PopART in Zambia/SA, BCPP in Botswana) | **District / community** longitudinal cohorts | Deep NGS viral genomes and HIVDR trajectories across ART scale-up | Cohort catalog at `data.pangea-hiv.org`; individual-level subnational linkage requires controlled data-access approval for participant privacy. Open summary tables appear in published papers and OSF archives. |

---

## 4. Inventory of Resources for Africa: Tuberculosis Drug Resistance

| Resource | Geographic Coverage & Granularity | Data Type & Mutations | Access & Licensing Notes |
| --- | --- | --- | --- |
| **CRyPTIC Consortium Dataset** (Zenodo) | Global clinical isolates with major **South African** contribution; **country + consortium study site** | Open Parquet/CSV tables pairing whole-genome sequencing (WGS) mutations (`rpoB`, `katG`, `inhA`, `gyrA`, `pncA`, `Rv0678`) with quantitative MICs across 13 anti-TB drugs | **Immediately downloadable on Zenodo** (open access, no login). Site-level rather than complete national district coverage. |
| **WHO Catalogue of *M. tuberculosis* Complex Mutations** | Global reference standard (used across African reference laboratories) | Standardized graded lookup table mapping specific mutations (including bedaquiline, linezolid, pretomanid, and *rpoB* Ile491Phe) to phenotypic resistance confidence | Open WHO web annex / tabular downloads (`who.int`). Reference vocabulary/classification layer rather than geographic counts. |
| **TB-Profiler & Pathogenwatch** (+ ENA / NCBI BioSample `/geo_loc_name`) | Multi-country African collections; **province / district / city** where submitted (strong in **South Africa, Malawi [Karonga], Kenya, Ethiopia, Uganda, Eswatini, Ghana**) | Automated mutation calls (`rpoB S450L`, `rpoB I491F`, `katG S315T`, `gyrA D94G`, `Rv0678`), resistance categories (RR/MDR/pre-XDR/XDR), and lineage | Open web/CLI tools and public collections (`pathogen.watch`, `tbdr.lshtm.ac.uk`, OSF processed tables, INSDC BioSample metadata). Watch for tertiary referral-hospital sampling bias. |
| **Published subnational DR-TB surveys & geostatistical compilations** (e.g., South Africa NICD provincial DR-TB reports; Eswatini/South Africa *rpoB* Ile491Phe surveillance; Liyew et al. 2025, *IJID*, across 31 African countries) | **Province and district** | Geolocated MDR/RR-TB and mutation-specific counts and denominators | Open-access PMC articles and supplementary tables. Well suited for subnational mapping alongside HIV prevalence and co-infection layers. |

---

## 5. Key African Reference & Academic Hubs (Pasteur Network and Stellenbosch University)

Neither institution hosts a single public, unauthenticated subnational HIV/TB DRM download portal of its own; instead, both run specialized surveillance platforms and deposit African datasets into **ENA/GenBank, Stanford HIVDB, CRyPTIC, Figshare, and open-access PMC supplements**:

| Hub / Network | Regional Strength | Direct Platforms & Pipelines | Where Their Open Subnational HIV/TB Data Live |
| --- | --- | --- | --- |
| **Institut Pasteur & Pasteur Network in Africa** (Centre Pasteur du Cameroun, Institut Pasteur de Madagascar, Institut Pasteur de Dakar, Bangui, Côte d'Ivoire, Tunis, Morocco) | **Francophone West/Central Africa & Madagascar** (often underrepresented in Anglophone consortia); National / WHO Supranational TB & HIV Reference Labs (e.g., *APRECIT* TB/MDR-TB & HIV co-infection network) | **`SITVIT2`** (open *M. tuberculosis* spoligotyping + MIRU-VNTR lineage/phylogeography database — clonal context, not WGS SNP-level DRMs); **`BIGSdb-Pasteur`** (`bigsdb.pasteur.fr`, bacterial AMR/MLST for *K. pneumoniae*, *Listeria*, etc., not HIV/TB) | **ENA / GenBank BioProjects** (often annotated by city/region such as Yaoundé, Douala, Antananarivo, Dakar) and **open-access PMC survey tables** |
| **Stellenbosch University — SAMRC Centre for Tuberculosis Research** (BMRI, Tygerberg Campus) | **South Africa** (Western Cape, Northern Cape, Eastern Cape, and multi-province cohorts such as **EXIT-RIF** — `rpoB`, `katG`, `inhA`, `gyrA`, and emerging bedaquiline `Rv0678` resistance) | **`MAGMA`** (open-source Nextflow pipeline for clinical *M. tuberculosis* WGS resistance profiling against the WHO mutation catalogue, co-developed with the TORCH Consortium) | **ENA / SRA BioProjects**, **CRyPTIC**, **Stellenbosch University Figshare (`SUNScholarData`)**, and **PMC supplements** (typically province or metro/sub-district for privacy) |
| **Stellenbosch University — CERI** (Centre for Epidemic Response and Innovation; alongside sister hub KRISP at UKZN) | **Southern Africa** (KwaZulu-Natal, Western Cape, and pan-African genomic surveillance for viral, HIV, TB, and bacterial AMR) | Connected to **SATuRN / bioAfrica** (Southern African Treatment and Resistance Network — regional mirror of Stanford HIVDB focused on **HIV-1 Subtype C**) | **GenBank / ENA**, **Stanford HIVDB / LANL** (for HIV-1 *pol*), **GitHub / Zenodo**, and open-access surveillance papers |

---

## 6. Strongest Paired Country Candidates (HIV + TB Together)

1. **South Africa (9 provinces, 52 districts):** Deepest subnational overlap for *both* diseases — NICD/NHLS provincial HIVDR and DR-TB surveillance, PHIA provincial HIVDR estimates, Stellenbosch (SAMRC TB Research + CERI/SATuRN) and CRyPTIC / TB-Profiler / GenBank isolates (KwaZulu-Natal, Gauteng, Western Cape, Eastern Cape, Mpumalanga), and landmark molecular surveillance problems (DTG resistance emergence in HIV; *rpoB* Ile491Phe missed by Xpert and *Rv0678* bedaquiline resistance in TB).
2. **Kenya (47 counties / 8 former provinces), Malawi, and Uganda:** Strong PHIA subnational HIVDR coverage paired with well-characterized TB and HIV genomic surveillance cohorts (e.g., Karonga in Malawi; Rakai and Kampala in Uganda; Nairobi, Kisumu, and Kilifi in Kenya).
3. **Cameroon, Madagascar, and Senegal (Pasteur Network):** Strongest Francophone African anchors for combined TB/MDR-TB and HIVDR surveillance via Pasteur Reference Laboratory publications and ENA/GenBank submissions.

---

## 7. Epidemiological & Fieldwork Integration Notes

- **Separate prevalence validity from mutation resolution:** Probability-sampled surveys (**PHIA**, national **NICD / WHO DR-TB** surveys) give valid subnational prevalence denominators; sequence archives (**GenBank/LANL**, **CRyPTIC**, **Pathogenwatch**) give exact mutation resolution (`K103N`, `rpoB S450L`, `Rv0678`) but reflect convenience or tertiary referral-hospital sampling. Do not treat raw sequence counts as unbiased population prevalence without stating the sampling frame.
- **Stratify HIVDR by ART exposure:** Pretreatment/transmitted resistance (PDR/TDR) and acquired resistance in virologic failure (ADR) have completely different prevalence scales and clinical meanings and must never be pooled into one unstratified rate.
- **Small denominators and zero-event areas:** Subnational admin-1 and admin-2 strata routinely have small $n$ and zero-event cells. In Fieldwork, this maps directly onto:
  - **Binomial-normal pooling** (*Pool estimates*, `kernel/src/pool.rs`) rather than inverse-variance logit pooling when strata contain 0 events.
  - **Assunção–Reis rate standardization** (*Spatial autocorrelation*, `src/spatial-autocorrelation.ts`) when testing spatial clustering of resistance rates across unequal provincial/district denominators.
- **Place-name normalization:** INSDC `/geo_loc_name` entries are semi-structured free text (e.g., `"Kenya: Kilifi County"` vs. `"Kenya: Kilifi"`), requiring explicit key cleaning and unmatched-area reporting (*Relate a column from another table* / *Join a table to the study area*) before joining to GADM or geoBoundaries polygons.

---

## 8. What This Inventory Does Not Establish

- **Actual record yields per province/district:** No live API query has yet been run against NCBI Entrez, Stanford HIVDB, CRyPTIC Zenodo, or Pathogenwatch to count how many African sequences have populated, clean subnational `/geo_loc_name` tags after separating ART-naive from ART-experienced HIV cohorts.
- **Redistribution clearance for specific files:** Controlled-access datasets (PHIA, PANGEA-HIV) cannot be redistributed inside Fieldwork's public repository; any bundled worked example must use openly licensed CC-BY/public-domain tables or INSDC-derived aggregates with pinned citations and licences.
