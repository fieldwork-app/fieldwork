# HIV and TB drug resistance below country level: the sources checked

_Created 2026-12-09 · Updated 2026-12-09_

The practitioner, 2026-12-08: *"drug resistance focusing on HIV and TB, also for genomic epi worked example"*. This note
checks [the earlier inventory](drug-resistance-mutations-resources-2026-12-09.md) and
[the genomic epidemiology note](genomic_epidemiology_worked_example.md) at each source's own pages, on 2026-12-09.
Nothing was downloaded: landing pages, open papers, FTP listings, READMEs, and the metadata of 3 GenBank and 3 BioSample
records were read.

**The finding.** No open source gives, ready to use, all three of: a resistance call by mutation, a place below the
country, and a denominator. Two come close (below).

## HIV

| Source | Licence | Places | Form | Note |
| --- | --- | --- | --- | --- |
| [Stanford HIVDB Genotype-Rx](https://hivdb.stanford.edu/_wrapper/pages/geno-rx-datasets.html) | none named; footer "All Rights Reserved"; [FAQ](https://hivdb.stanford.edu/_wrapper/pages/FAQ/FAQ.html) says research and education | a Region field, no country | one row per isolate, with GenBank accession, year, treatment history | PR 176,809, RT 187,327, IN 25,916 isolates |
| [PHIA](https://phia-data.icap.columbia.edu/) | terms behind login, not read | province or region in the person files | one row per person | drug resistance data need approved access, not public use |
| [Steegen et al. 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC5132262/), South Africa | CC BY 4.0 | 9 provinces | Table 1: sequences and number with a resistance mutation, by province; 277 and 25 in all | GenBank KT892975–KT893251 says South Africa only; isolate names may hold a province code, not confirmed |
| [Moyo et al. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7641411/), South Africa | CC0 | none below country | by sex, age, locality type | not a province map |
| [Ssemwanga et al. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7177494/), Uganda | CC BY-NC 4.0 | 5 regions | Tables 4 and 8: number with mutations by region; no number genotyped by region | denominator incomplete |
| [Martin et al. 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12722182/), Rakai, Uganda | paper CC BY 4.0; [repository](https://github.com/m-a-martin/rccs_hiv_resistance_r15_r19) has no licence | 4 districts | per-person TSVs, 15.2, 20.7 MB and 93 KB, columns unseen | sequences on [Zenodo](https://zenodo.org/records/10075814), CC BY 4.0, 105.9 MB |
| [LANL](https://www.hiv.lanl.gov/content/sequence/HIV/mainpage.html) | not read: site under maintenance | an archived help page shows a city or province field | per sequence | not checked live |

## TB

| Source | Licence | Places | Form | Note |
| --- | --- | --- | --- | --- |
| [CRyPTIC reuse table](https://ftp.ebi.ac.uk/pub/databases/cryptic/release_june2022/reuse/) | README states none, asks for a citation; [paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC9363010/) CC BY | no country column; a site number inside the ID | one row per isolate: MIC and phenotype for 13 drugs, ENA ids | 5.4 MB CSV; not a surveillance sample, no population denominator; not on Zenodo |
| [WHO mutation catalogue](https://github.com/GTB-tbsequencing/mutation-catalogue-2023), 2nd edition | data ODC-By 1.0; the publication CC BY-NC-SA 3.0 IGO | none | one row per mutation, pooled over 67 countries | a [3rd edition](https://www.who.int/publications/i/item/9789240124653) came out 2026-10-30 |
| [Ismail et al. 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC6800151/), South Africa DR-TB survey | free to read, not CC | 9 provinces | tested by province; resistance as percent with interval, no counts | counts would be back-calculated |
| [McIntosh et al. 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC6103505/), Western Cape; [Dryad](https://datadryad.org/dataset/doi:10.5061/dryad.34hp52d) | CC0 | clinic coordinates, 25 subdistricts, 6 districts | one row per test: rifampicin and isoniazid result, age, sex, year | 13.6 MB; test results, not mutations; full denominator |
| [Moga et al. 2025](https://academic.oup.com/ofid/article/12/7/ofaf367/8198420), Ethiopia DRS | CC BY | coordinates per isolate in BioSample (3 of 654 seen) | raw reads, PRJNA1104194 | calls need a pipeline; regional counts not published |
| Liyew et al. 2025, IJID, PMID 39788484 | not seen | modelled, first level or lower, 31 countries | modelled estimates | abstract only |
| [Gabon 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9616411/) | CC BY 4.0 | provinces in the text | cases only | no denominators |

## The two that come close

- **HIV, Steegen 2016:** denominators by province and public sequences. Calls would come from scoring the sequences
  upstream (HIVdb). The province of each sequence is not in GenBank.
- **TB, Ethiopia DRS:** coordinates per isolate and raw reads. Calls need a pipeline; regional counts are missing.

## What the earlier notes said that did not hold

- PHIA's public-use files do not include drug resistance; it needs approved access.
- Stanford's Genotype-Rx has a Region field, not country, and no licence.
- The WHO catalogue's data files are ODC-By, not CC BY-NC-SA; and a 3rd edition exists.
- CRyPTIC's table has no country, and is on EBI's FTP site, not Zenodo.
- South Africa's 2017 HIV survey has no province table; the 2012–14 DR-TB survey gives percents, not counts, and is not
  CC.

## Not checked

PHIA's terms (login); LANL (maintenance); Liyew 2025's licence and data; CRyPTIC country from ENA; the province code in
Steegen's isolate names; Malawi and Kenya, where no open regional HIV resistance table was found; the columns of the
Rakai TSVs and the Dryad file, each needing a download.
