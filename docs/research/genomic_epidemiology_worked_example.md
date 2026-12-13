# Open Data Sets for Genomic Epidemiology Worked Examples

_Created 2026-12-08 · Updated 2026-12-13_

Asked by the practitioner, 2026-12-08: *"Are there open data sets to create genomic epidemiology worked examples?"* and *"Are there genomic epi for HIV drug resistance"*. Researched the same day from open documentation and repository pages; no sequence or metadata file has been downloaded or bundled yet. Connects to the earlier exploratory note in [`TODO.md`](../../TODO.md) (*A future case study: genomic epidemiology*, 2026-11-14), the domain-pack plan in [`docs/experiments/215-domain-packs-of-widgets-and-examples.md`](../experiments/215-domain-packs-of-widgets-and-examples.md), and the HIV drug resistance pooling record in [`docs/experiments/245-a-review-that-pools-hiv-drug-resistance.md`](../experiments/245-a-review-that-pools-hiv-drug-resistance.md).

---

## 1. Licensing and Provenance Bright Line

Fieldwork's worked examples redistribute compact real-world datasets alongside explicit citations, licences, and pinned commits or DOIs. For genomic epidemiology, licensing separates usable sources from unusable ones immediately:

- **Admissible for redistribution:**
  - **INSDC public sequence archives** (NCBI GenBank, ENA, DDBJ) — unrestricted public sequence data and BioSample metadata.
  - **U.S. Federal Government / Public Domain** (e.g., NCBI Pathogen Detection, CDC public releases) — no copyright restrictions; free to subset, transform, and redistribute.
  - **Creative Commons CC0 and CC BY 4.0** (e.g., `ebov/space-time`, Pathogenwatch/TyphiNET/KlebNET releases, Zenodo consortium snapshots) — redistributable with attribution and preserved provenance.
- **Not admissible for bundled worked examples:**
  - **GISAID-derived sequences or metadata** — GISAID's Database Access Agreement prohibits redistribution to third parties. Any Nextstrain or tutorial bundle (such as older `ncov` builds) must be verified to contain **GenBank/INSDC-only** records before admission.
- **Code vs. data distinction:** Nextstrain's software tools (Augur, Auspice) and several tutorial repositories carry **AGPL-3.0** for their scripts/pipelines, while underlying GenBank sequences are unrestricted and tutorial prose/figures are typically **CC BY 4.0**. A worked example should pin and attribute the data source directly rather than copying AGPL pipeline code.

---

## 2. Candidate Open Data Sets

### Summary Comparison

| Candidate & Source | Licence / Provenance | Contents & Scale | Best Worked-Example Question | Usable Today vs. Domain Pack |
| --- | --- | --- | --- | --- |
| **West Africa Ebola (2013–2016)**<br>`github.com/ebov/space-time` (Dudas et al., *Nature* 2017); Nextstrain `ebov-2013` | **CC BY 4.0** (sequences in GenBank) | ~1,610 EBOV genomes across Guinea, Sierra Leone, and Liberia with collection dates, admin-1/admin-2 locations, and GenBank accessions | **Phylogeography & cross-border spread:** district epi curves, choropleths, sequencing lag vs. case counts, and later tree/import-export flows | **Both** (metadata table today; tree & phylogeography in domain pack) |
| **NCBI Pathogen Detection**<br>https://www.ncbi.nlm.nih.gov/pathogens/isolates/ (`ftp.ncbi.nlm.nih.gov/pathogens/`, BigQuery) | **U.S. Public Domain** (unrestricted) | Bacterial outbreak isolates (*Salmonella*, *Listeria*, *E. coli*, *Klebsiella*, *Shigella*) with pre-computed **SNP clusters**, collection date, location, clinical vs. food/environmental source, and **AMRFinderPlus** resistance genes | **Foodborne cluster investigation & AMR surveillance:** link clinical and food isolates by SNP cluster, track resistance genes over time/region, run 2×2 or regression on source vs. AMR | **Today** (zero new sequence widgets required) + SNP matrices later |
| **Nextstrain Open Tutorials & Builds**<br>`github.com/nextstrain/zika-tutorial`, `nextstrain/ebola`, GenBank `ncov-open`, `nextstrain/nextclade` examples | GenBank sequences unrestricted; docs CC BY 4.0 *(repo scripts AGPL-3.0; verify no GISAID rows)* | Compact `sequences.fasta` + `metadata.tsv` (`strain`, `date`, `region`, `country`, `division`, `clade`) + built Auspice JSON trees (tens to a few hundred genomes) | **Browser-sized sequence pipeline testbed:** FASTA reading, pairwise SNP distances, clustering, tree viewing, and lineage proportions over time | **Domain Pack** (ideal compact validation fixtures) |
| **TyphiNET / Pathogenwatch / KlebNET / EuSCAPE**<br>https://www.typhi.net, https://pathogen.watch, KlebNET Metadata Repository | **CC BY 4.0** (ENA/INSDC-backed) | Downloadable CSV line lists of *Salmonella* Typhi (TyphiNET) and carbapenem-resistant *Klebsiella pneumoniae* (EuSCAPE / KlebNET) with country, year, genotype/ST, AMR genes, and trees/cluster networks | **Global AMR surveillance & meta-analysis:** resistance prevalence by country/year, choropleths, and **Pool estimates across studies** across countries or hospital cohorts | **Today** (CSV line lists) + tree/network views later |
| **CRyPTIC *M. tuberculosis* Consortium**<br>(Zenodo archive) | **CC BY 4.0** | >12,000 TB isolates with standardized phenotypic MICs, lineage, country, and genetic resistance variants (easily subsetted to a compact example) | **Genotype-to-phenotype concordance:** 2×2 sensitivity/specificity of resistance mutations against phenotypic DST, plus resistance rates by lineage | **Today** (tabular subset) |

---

### Detailed Notes on Each Source

#### 2.1 West Africa Ebola (2013–2016) — `ebov/space-time`
- **Source:** https://github.com/ebov/space-time (Dudas, Carvalho, Bedford, Tatem, Baele, Faria, Park, Ladner, Arias, Asogun, Bielejec, Caddy, Cotten, D'Ambrozio, Dellicour, Di Caro, Diclaro, Duraffour, Elmore, Fakoli, Faye, Gilbert, Gevao, Gire, Gladden-Young, Gnirke, Goba, Grant, Haagmans, Hiscox, Jah, Kugelman, Liu, Lu, Malboeuf, Mate, Matthews, Matranga, Meredith, Qu, Quick, Pas, Phan, Pollakis, Reusken, Sanchez-Lockhart, Schaffner, Schieffelin, Sealfon, Simon-Loriere, Smits, Stoecker, Thorne, Tobin, Vandi, Watson, West, Whitmer, Wiley, Winnicki, Wohl, Wölfel, Yozwiak, Andersen, Blyden, Bolay, Carroll, Dahn, Diallo, Formenty, Fraser, Gao, Garry, Goodfellow, Günther, Happi, Holmes, Kargbo, Keïta, Kellam, Koopmans, Kuhn, Loman, Magassouba, Naidoo, Nichol, Nyenswah, Palacios, Pybus, Sabeti, Sall, Ströher, Wurie, Suchard, Lemey & Rambaut, *Nature* 2017).
- **Why it fits Fieldwork:** Landmark open-science epidemic dataset covering Guinea, Sierra Leone, and Liberia (~1,610 genomes) with clean CC BY 4.0 licensing and GenBank provenance. Pairs naturally with Fieldwork's existing Sierra Leone / West Africa administrative boundaries, *Cases by period*, *Map*, and *Rate*, and provides a real phylogeographic testbed once tree and import/export widgets exist.
- **What to verify before admission:** Confirm exact metadata TSV columns, coordinate/admin-2 completeness, and whether an open case-count table from the same period can sit beside it to demonstrate sequencing proportion and lag.

#### 2.2 NCBI Pathogen Detection
- **Source:** https://www.ncbi.nlm.nih.gov/pathogens/isolates/ (bulk FTP at `ftp.ncbi.nlm.nih.gov/pathogens/` and `antimicrobial_resistance/`; also mirrored on Google Cloud BigQuery and AWS Open Data).
- **Why it fits Fieldwork:** Public domain, pre-clustered into **SNP clusters** with isolation source (clinical vs. food/environmental), collection date, state/country, BioSample accession, and **AMRFinderPlus** genotype/phenotype calls. A single curated outbreak cluster (e.g., 150–400 *Salmonella* or *Listeria* isolates) can be exported directly as a clean TSV/CSV and analysed end-to-end with **existing Fieldwork widgets** — no FASTA parser required.
- **What to verify before admission:** Select one published, well-documented multi-state foodborne outbreak SNP cluster (so epidemiologic ground truth exists to compare against) and verify exact column completeness and file size.

#### 2.3 Nextstrain Open Tutorial & Reference Builds
- **Sources:** `https://github.com/nextstrain/zika-tutorial`, `https://github.com/nextstrain/ebola`, GenBank-only `ncov-open` builds (`data.nextstrain.org/files/ncov/open/`), and `https://github.com/nextstrain/nextclade` example datasets (SARS-CoV-2, influenza, RSV).
- **Why they fit Fieldwork:** Explicitly structured as compact `sequences.fasta` + `metadata.tsv` + Auspice JSON trees, with `strain` headers matching `metadata.tsv`. `nextclade` examples are deliberately browser-sized. Ideal as small, deterministic fixtures when designing and validating new genomic widgets in Fieldwork and `validation-lab`.
- **What to verify before admission:** Confirm every row in any selected `ncov` or tutorial subset carries a GenBank accession (zero GISAID-restricted rows) and separate data attribution from Nextstrain's AGPL-3.0 pipeline code.

#### 2.4 TyphiNET, Pathogenwatch, KlebNET, and EuSCAPE
- **Sources:** https://www.typhi.net (*Salmonella* Typhi), https://pathogen.watch (*Klebsiella pneumoniae* and other priority pathogens), KlebNET Metadata Repository (GitHub), and the ECDC/cGPS EuSCAPE European hospital survey.
- **Why they fit Fieldwork:** Clean CC BY 4.0 / PHA4GE-aligned surveillance line lists combining **country, collection year, genotype/MLST, plasmid/virulence determinants, and AMR profiles**. Directly motivates a global AMR worked example using *Tabular data*, *Select rows*, *Total within groups*, *Rate*, *Map*, and **Pool estimates across studies** (pooling resistance prevalence across countries or contributing studies with random effects).
- **What to verify before admission:** Check exact CSV export schema, study/country denominators, and attribution requirements for the specific curated subset chosen.

#### 2.5 CRyPTIC *Mycobacterium tuberculosis* Consortium Dataset
- **Source:** Zenodo open archive (CC BY 4.0; >12,000 isolates).
- **Why it fits Fieldwork:** Pairs standardized phenotypic drug-susceptibility measurements (MICs / S-I-R calls) with genetic resistance determinants and TB lineages across countries. A compact, well-scoped subset (e.g., single drug class or regional slice) makes a clean worked example for **Two-by-two** (mutation sensitivity/specificity vs. phenotypic DST), **Regression**, and **Rate** by lineage.
- **What to verify before admission:** Confirm exact Zenodo DOI, subsetting rule (so the subset is transparent and reproducible), and file size.

---

## 3. HIV Drug Resistance Genomic Epidemiology (Connection to Experiment 245)

HIV drug resistance (HIVDR) has some of the richest, longest-running open genomic epidemiology infrastructure of any pathogen, and connects directly to Fieldwork's HIV pooled-estimate work in [`docs/experiments/245-a-review-that-pools-hiv-drug-resistance.md`](../experiments/245-a-review-that-pools-hiv-drug-resistance.md) (**Pool estimates across studies** `0.1.0`, validated in `validation-lab` check 62 at `abbf7db` — 10 cases, 386/386 figures against `statsmodels` and `scipy`).

### How HIV Genomic Epidemiology Connects to Experiment 245

Experiment 245 established **Pool estimates across studies** `0.1.0` (logit scale, Paule-Mandel or DerSimonian-Laird `tau²`, modified Hartung-Knapp floored at 1, prediction intervals from three studies, `I²`, Cochran's `Q`, and between-group `Q`) to answer four HIV program-scientist questions:

1. **Prevalence and burden** of HIVDR by drug class (NNRTI, NRTI, PI, INSTI) across multi-country studies,
2. **Differences** across subtype, population, geography, or regimen (`groupBy` with between-group Cochran's `Q`),
3. **Policy thresholds** (such as WHO's 10% pretreatment NNRTI threshold, read against pooled estimates with *Apply ruleset*), and
4. **Change over time** across treatment-policy periods (such as the transition to dolutegravir, where zero-event integrase resistance studies motivate the **binomial-normal** model queued for `0.222`).

Experiment 245 also drew an explicit scope boundary: **Fieldwork does not call mutations from raw sequences or re-implement a clinical resistance-scoring algorithm** (those belong to dedicated upstream tools such as Stanford HIVdb / Sierra). Open HIVDR datasets therefore connect to Experiment 245 in two complementary ways:

- **Study-level & isolate-level surveillance feeding into pooling (usable today):**
  - Published open CC BY reviews already catalogued in Experiment 245 — most directly **Ngoufack Jagni Semengue et al.** (*PLOS Glob Public Health* 2022, integrase resistance across 8 countries, Tables 1 and 3), alongside **Gupta et al.** (*Lancet Infect Dis* 2018, pretreatment resistance across 63 countries) and **Macdonald et al.** (*J Int AIDS Soc* 2020, key populations) — provide study-level counts for reproducing pooled prevalence estimates directly in **Pool estimates across studies**.
  - Open isolate-level tables from **Stanford HIVdb** or **Dryad / Zenodo** (already scored for mutations/resistance upstream) can be stratified by treatment status (`PDR` vs. `ADR`), drug class, subtype, country, or policy period, aggregated with *Total within groups* into per-study or per-country `events` and `total`, and pooled in **Pool estimates across studies** — while also enabling *Two-by-two* and *Regression* analyses of genotype-to-phenotype concordance.
- **Molecular transmission & phylogeography complementing pooling (future Genomic epidemiology domain pack):**
  - Pooling estimates across studies answers *"what is the pooled resistance prevalence, and does it differ across subgroups?"* Molecular clustering (**HIV-TRACE** pairwise TN93 distances on *pol* with SDRM masking) and phylogeography answer *"are drug-resistant strains spreading through shared transmission clusters or emerging independently under treatment failure, and how are subtypes/resistant lineages moving across borders?"*

### Open HIVDR Sources

| Source | Licence / Access | What's Inside | Best Worked-Example Use in Fieldwork |
| --- | --- | --- | --- |
| **Open HIVDR Systematic Reviews (Experiment 245 targets)**<br>e.g. Ngoufack Jagni Semengue et al. (*PLOS Glob Public Health* 2022, PMC10021461); Gupta et al. (*Lancet Infect Dis* 2018, PMC5835664); Macdonald et al. (*JIAS* 2020, PMC7758978) | **CC BY 4.0** | Extracted study-level counts (genotyped and resistant) by country, year, drug class, and population — notably integrase resistance with zero-event studies | **Today:** Direct reproduction benchmark for **Pool estimates across studies** (`0.1.0` logit now; `0.222` binomial-normal for zero-event integrase studies) and policy-threshold rules |
| **Stanford HIV Drug Resistance Database (HIVdb)**<br>https://hivdb.stanford.edu/ & `github.com/hivdb` | Free academic/public-health download; GenBank-linked (`AccessionID`) *(check Stanford Terms of Use before redistributing raw flat files vs. pulling GenBank accessions directly)* | Curated HIV-1 *pol* (PR, RT, IN) and CA sequences with **Genotype-Treatment** tables (ARV regimen history + mutations), **Genotype-Phenotype** tables (mutations vs. in-vitro IC50 fold-change), and **Genotype-Clinical** outcomes | **Today:** Genotype-phenotype 2×2 and regression (e.g., K103N/M184V vs. fold-change resistance); PDR vs. ADR rates by drug class and cohort-level **Pool estimates across studies** |
| **Los Alamos HIV Sequence Database (LANL)**<br>https://www.hiv.lanl.gov | Public GenBank-backed sequences & curated alignments | Global HIV-1 *pol* sequences with country, sampling year, subtype/CRF, and GenBank accessions | **Today:** Subtype/CRF geography and temporal trends; **Later:** background reference sequences for molecular clustering |
| **Dryad & Zenodo Open HIV-1 *pol* Archives**<br>e.g. Dryad [`doi:10.5061/dryad.pnvx0k6k0`](https://doi.org/10.5061/dryad.pnvx0k6k0) (cross-country HIV-1 transmission) & Zenodo DRM-labeled *pol*/protease sets | **CC0 1.0 Public Domain** (Dryad) / **CC BY 4.0** (Zenodo) | De-identified multi-country HIV-1 *pol* alignments, geographic/temporal metadata, and labeled DRM tables with explicit redistribution rights | **Today & Later:** Cleanest redistributable bundles for worked examples (maps, epi curves, and sequence/cluster fixtures) |
| **HIV-TRACE (`github.com/veg/hivtrace`)** | Open-source (also has WebAssembly/browser precedent) | Standard public-health molecular cluster engine: pairwise **Tamura-Nei 93 (TN93)** genetic distance on *pol* (typically 0.5% or 1.5% threshold) with **CDC/WHO SDRM site masking** | **Domain Pack Reference:** Exact reference algorithm and `validation-lab` benchmark for a future HIV molecular clustering widget |

### HIV-Specific Guardrails

Beyond general genomic epidemiology caveats, HIVDR carries three non-negotiable methodological and ethical rules:

1. **Mask drug-resistance mutation (DRM) sites before molecular clustering.** Under antiretroviral pressure, unrelated infections independently evolve the same resistance mutations (e.g., K103N, M184V, E138K). Computing pairwise TN93 distances on unmasked *pol* sequences fabricates false transmission clusters out of convergent drug resistance.
2. **Never pool Pretreatment (PDR) and Acquired (ADR) drug resistance together.** ART-naive/initiating populations and patients failing ART measure distinct epidemiological processes and must remain separated or stratified (matching Experiment 245).
3. **Strict privacy and non-directionality.** Because HIV molecular surveillance involves serious re-identification, stigma, and legal risks, worked examples must use **de-identified, country- or region-level open data (CC0, CC BY, or GenBank)** only, and every cluster output must state explicitly that a TN93 genetic link **cannot establish direction of transmission or prove who infected whom**.

---

## 4. Additional Reference Handbooks and Open Training Material

Useful for designing manuals, field questions, and pedagogical progression without reinventing genomic epidemiology framing:

- **The Applied Genomic Epidemiology Handbook** (Chan Zuckerberg Biohub, https://biohub.org/ebook/) — practical public-health framing of sampling frameworks, outbreak investigation, and surveillance interpretation.
- **ARTIC Network Practical Genomic Epidemiology** — outbreak scenario tutorials covering consensus genomes and variant interpretation.
- **Center for Genomic Epidemiology (DTU)** (`github.com/genomicepidemiology`, MIT) — bacterial typing and resistance tooling references (ResFinder, PathogenFinder).
- **Theiagen Public Health Bioinformatics** (`github.com/theiagen/public_health_bioinformatics`) — public health genomic workflow conventions.
- **CZ Genepi** (`github.com/chanzuckerberg/czgenepi`, MIT) — open-source public health genomic epidemiology architecture.

---

## 5. Two-Phase Path for Fieldwork

### Phase A — Worked Example Usable Today (Existing Widgets Only)

A genuine genomic epidemiology worked example can be built immediately on Fieldwork `0.221.0` without adding any sequence-parsing widget:

1. **HIV Drug Resistance Surveillance & Pooling (Stanford HIVdb / GenBank-linked or Dryad/Zenodo open table):**
   - *Tabular data* (isolate or cohort table: country, year, subtype, treatment status `PDR`/`ADR`, drug-class resistance calls `NNRTI`/`NRTI`/`PI`/`INSTI`, or genotype-phenotype IC50 fold-change)
   - *Select rows* (strictly separate `PDR` from `ADR`) → *Apply ruleset* (classify WHO SDRMs / multidrug resistance)
   - *Total within groups* → **Pool estimates across studies** (pooled resistance proportion by region or drug class with modified Hartung-Knapp intervals and between-group Cochran's Q) + *Two-by-two* / *Regression* (mutation vs. phenotypic fold-change) + *Map*.
2. **Foodborne SNP-Cluster & AMR Outbreak (NCBI Pathogen Detection):**
   - *Tabular data* (isolate TSV with SNP cluster, isolation source, collection date, state, AMR genes)
   - *Apply ruleset* (classify clinical vs. food/environmental isolates; flag multidrug-resistant gene profiles; extract MMWR epi week)
   - *Cases by period* (epi curve of sequenced isolates by collection week, split by clinical vs. food source)
   - *Two-by-two* / *Rate* (compare AMR prevalence or cluster membership across sources/states)
   - *Map* (geographic distribution of cluster isolates by state/region)
3. **Global AMR Surveillance & Pooling (TyphiNET or EuSCAPE *K. pneumoniae*):**
   - *Tabular data* → *Select rows* (period / genotype) → *Total within groups* (events and totals per country or study) → **Pool estimates across studies** (pooled resistance proportion with random effects and between-region Cochran's Q) + *Map* (country-level resistance choropleth).
4. **West Africa Ebola Space-Time Metadata (`ebov/space-time`):**
   - *Tabular data* → *Cases by period* (sequenced genomes by week and country) → *Join a table to the study area* + *Map* (district-level genome counts across Guinea, Sierra Leone, and Liberia).

### Phase B — Future Genomic Epidemiology Domain Pack (`experiment 215`)

As planned in [`docs/experiments/215-domain-packs-of-widgets-and-examples.md`](../experiments/215-domain-packs-of-widgets-and-examples.md) and [`TODO.md`](../../TODO.md), sequence-native analytics belong in a switchable **Genomic epidemiology** pack so projects that do not read sequences pay no bundle cost. The datasets above — and our two completed Phase A Story Map worked examples (`example-2014-west-africa-ebola-genomics` and local `example-2025-africa-hiv-drug-resistance`) — motivate a minimal, auditable set of primitives:

- **Sequence / alignment reader & mutation caller (`call_mutations`)** (FASTA with header-to-metadata join validation, QC receipts for sequence length, ambiguous bases/IUPAC mixtures, frameshifts, and date completeness; translates pathogen genes such as HIV-1 *pol* PR/RT/IN against HXB2 into canonical mutation columns; tested on `zika-tutorial`, `nextclade` examples, and Steegen et al.'s 277 public South African HIV-1 *pol* records `KT892975–KT893251`).
- **Resistance scoring via `Apply ruleset` (two-step split, recorded 2026-12-13):** Rather than building an opaque one-off HIV resistance scorer, mutation tables flow directly into Fieldwork's **`Apply ruleset`** widget so every resistance call carries version pinning, `mustNotBeReadAs` warnings, `requiredDeclarations` (gene region, subtype, sequencing assay/threshold), and N3/receipt provenance:
  - **WHO 2009 SDRM surveillance list** (Bennett et al., *PLOS ONE* 2009, CC BY 4.0) runs as a published data-only `fieldFrom` boolean ruleset once `Apply ruleset` gains a **token-aware comparator** (`containsToken`) to prevent substring collisions (`M41L` vs. `M141L`).
  - **ANRS / Rega** boolean algorithms add only a **`countMatches`** helper (e.g., *"≥ 2 TAMs"*).
  - **Stanford HIVdb (ASI XML)** motivates one general reusable extension to `Apply ruleset`: **additive point-sum scoring** (mutation weights + combination bonuses mapped to susceptibility tiers `S` through `High`), which equally serves general clinical/epidemiological scores (qSOFA, CURB-65, Wells).
  - Steegen et al.'s 277 GenBank *pol* sequences (`KT892975–KT893251`, verified 25/25 against Table 2 with `16/25` `K103N`) provide the first end-to-end validation fixture for `call_mutations → Apply ruleset`.
- **Pairwise genetic distance matrix & cluster threshold** (Hamming/SNP distance for bacterial/viral outbreaks validated against Biopython / `snp-dists`, and **Tamura-Nei 93 (TN93) with mandatory SDRM site masking** for HIV-1 *pol* validated in `validation-lab` against `hivtrace` / `tn93`, feeding into Fieldwork's existing network analytics).
- **Phylogenetic tree reader & view** (Newick or Auspice JSON linked to sample metadata, map, and epicurve; validated against Biopython `Phylo` / `ete3` / R `ape`–`phangorn`).
- **Lineage share over time & place-to-place import/export summary** (grounded in `ebov/space-time` and Nextstrain open builds, with sampling denominators stated explicitly).

---

## 6. Epidemiological and Epistemic Guardrails

Any genomic epidemiology worked example or widget admitted to Fieldwork should state and enforce five distinctions in its manual, warnings, and receipts (extending the 2026-11-14 note in [`TODO.md`](../../TODO.md)):

1. **Genetic closeness is not proven transmission.** Identical or near-identical genomes (e.g., 0–2 SNPs, or a 0.5%–1.5% HIV-1 *pol* TN93 link) are consistent with a shared source or recent chain, but cannot establish direction of transmission or prove who infected whom without epidemiological linkage.
2. **Collection date is not onset date, and sequencing lags behind cases.** Specimen collection, transport, extraction, sequencing, and submission introduce days to weeks of delay; the most recent weeks of a genomic curve almost always under-count active transmission.
3. **Sequenced isolates are not a random sample of cases.** Sequencing coverage varies sharply by facility, district, severity, and outbreak phase; counts of genomes must never be read as incidence rates without an explicit sampling denominator.
4. **Stratification and convergent-site masking are mandatory where biology demands them.** Pretreatment (PDR) and acquired (ADR) HIVDR must never be pooled together, and DRM positions must be masked before HIV molecular clustering.
5. **Data provenance and privacy must be verified at the record level.** Every bundled dataset must pin a commit hash, accession query, or DOI, carry an explicit redistributable licence (Public Domain, CC0, or CC BY 4.0), exclude GISAID-restricted entries, and preserve strict de-identification (especially for HIV).

---

## 7. Recommended Next Step

Choose one **Phase A** dataset to inspect directly at the file level (schema, missingness, row count, licence file, and published benchmark figures) before writing an admission review:

1. **HIVDR (Stanford HIVdb / GenBank-linked or Dryad CC0 `doi:10.5061/dryad.pnvx0k6k0`)** (direct continuation of Experiment 245 and **Pool estimates across studies**, plus genotype-phenotype 2×2/regression),
2. **NCBI Pathogen Detection** (fastest path to a clean, public-domain outbreak investigation with SNP clusters + AMR genes + epi curves + 2×2 + map),
3. **TyphiNET / EuSCAPE** (clean bacterial AMR showcase for **Pool estimates across studies** alongside global choropleths), or
4. **`ebov/space-time`** (strongest bridge from today's spatial-temporal widgets to the future Genomic epidemiology domain pack).
