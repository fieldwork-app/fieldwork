# 249 · HIV and TB drug resistance by place

_Created 2026-12-09 · Updated 2026-12-13_

**Status:** asked; answered 2026-12-09. Written before anything is built. Two examples, the data chosen and downloaded. The practitioner, 2026-12-09: *"drug resistance
focusing on HIV and TB, also for genomic epi worked example"*, then *"Yes to downloads"*.

## The question

Can a worked example, with Fieldwork's existing steps, show where drug resistance in HIV and in TB is more common,
below the level of a country, with the counts it rests on and their uncertainty? And what would it need from genomic
epidemiology that Fieldwork does not have?

## What the sources allow

[The sources checked](../research/drug-resistance-sources-checked-2026-12-09.md) found no open source that gives a
resistance call by mutation, a place below the country and a denominator together. Two open sources give resistance by
place with a denominator, both in South Africa:

**HIV: Steegen and others 2016**, [PLoS ONE](https://pmc.ncbi.nlm.nih.gov/articles/PMC5132262/), CC BY. The first
national survey of pretreatment drug resistance, March 2013 to October 2014. Table 1 gives, for each of the 9
provinces, the sequences genotyped and the number with any surveillance drug resistance mutation, and by drug class
(NNRTI, NRTI, PI). 277 sequences, 25 with a mutation (9.0%, 95% CI 6.1 to 13.0, as printed). Every column sums to its
printed total. Mutations were called upstream: the 2009 WHO surveillance mutation list, through Stanford's calibrated
population resistance tool v6.0. The sequences are GenBank KT892975–KT893251, which record the country only. Small
numbers: Northern Cape has 1 sequence, Western Cape 5, North West 13 of 36 assigned.

**TB: McIntosh and others 2018**, [PLoS Med](https://pmc.ncbi.nlm.nih.gov/articles/PMC6103505/), CC BY; data on
[Dryad](https://datadryad.org/dataset/doi:10.5061/dryad.34hp52d), CC0, downloaded 2026-12-09
(`data-downloads/western-cape-dr-tb-2026-12-09/`, with its record). Western Cape's laboratory records, 2008 to mid-2013:
222,748 rows, each with the clinic's code, name and coordinates (518 places), age, sex, year first tested, and a 0 or
1 for rifampicin and for isoniazid. 10,318 rows have rifampicin 1 (4.6%). The paper's denominator is people with
microbiologically confirmed TB (222,735), and resistance is from a line probe assay or culture drug susceptibility
testing, not Xpert. About half had no susceptibility result and were counted as susceptible, so the percent is a lower
bound, as the paper says.

## What each question needs, against what exists

| Question | Steps | Exists |
| --- | --- | --- |
| How common is pretreatment HIV drug resistance in each province, and how sure? | Tabular data (Table 1) → Rate, a proportion with its 95% interval → Map joined to provinces (geoBoundaries ZAF ADM1) | yes: Rate gives exact intervals below 300 (0.7.0); Join a table to the study area |
| Does it differ between provinces more than chance? | Pool estimates across studies, provinces as the groups, with I² and a prediction interval | yes, though a province is not a study: to be stated, or not done |
| Where in the Western Cape is rifampicin resistance more common? | Tabular data (the Dryad file) → Point data by coordinates → Summarize points to polygons, rifampicin 1 and all rows, by district or subdistrict → Rate → Map | yes, if ZAF ADM2 or ADM3 in geoBoundaries match the 6 districts and 25 subdistricts: not checked |
| Are clinics with more resistance clustered? | Spatial autocorrelation over the subdistricts; Space-time scan over the clinics by year | yes |
| Did it change from 2008 to 2013? | Total within groups by year → Rate → Chart | yes; 2013 is half a year |
| Rifampicin with isoniazid (MDR) | Apply ruleset: both 1 → Rate | yes |

**What it does not need:** a sequence reader, a distance between sequences, or a tree. Both sources give resistance
already called upstream. The genomic part is in how the calls were made, which the example states and cannot redo.

## What would make it genomic

Neither source places a mutation-level call below the country. Two routes, both Phase B of
[the genomic epidemiology note](../research/genomic_epidemiology_worked_example.md) and
[215](215-domain-packs-of-widgets-and-examples.md):

- Steegen's 277 sequences from GenBank, scored upstream by Stanford HIVdb, joined back to province, if the isolate names
  carry a province code (such as `13ZAGFWCA014`, with WC for Western Cape). That code is a reading of the names, not
  confirmed by the authors.
- Ethiopia's third national TB survey, 654 isolates with coordinates in BioSample and raw reads (PRJNA1104194): calls
  need a pipeline outside Fieldwork.

## To settle before building

1. **One example or two.** HIV in 9 provinces and TB in one province's clinics share a country and a theme, not a
   place or a scale. One repository with two parts, or two.
2. **The rifampicin column's coding.** 1 is read as resistant. There is no README; the paper's S3 Text (a 14.2 KB
   Word file, on the article page) gives the definition. The count does not match the paper's: 10,318 in the file,
   10,255 in the abstract, 10,762 in the results. To be reported, not reconciled by guessing.
3. **The Western Cape's districts and subdistricts:** which geoBoundaries level holds them, and its licence.
4. **Pooling provinces:** whether Pool estimates across studies is fit for provinces of one survey, or the example
   stops at the intervals.
5. **Small provinces:** Northern Cape's 1 sequence is drawn as what it is, with its interval, never left off.

## Answered 2026-12-09

The practitioner, recorded as said: *"For 1 - 2 examples. For 2 - yes to download. For 3- if we have subdistrict data
better. For 4 no pooling as it's not a study, unless it is. For 5 yes let's try that."*

1. **Two examples:** HIV by province, and TB in the Western Cape.
2. **The S3 Text, downloaded:** rifampicin resistance is from MTBDRplus or culture DST, not Xpert; an episode with a
   resistant result at any time is a resistant episode. It does not name the file's columns, so 1 as resistant is
   still a reading of the column, said as one.
   *The three counts, read in the article 2026-12-09:* 10,255 is people with resistant TB out of 222,735 people
   (abstract); 10,762 is resistant episodes out of 231,844 episodes (results, Table 1), more because 8,947 people
   had two episodes; 10,318 is the file's rows with `RIF.test` = 1. The file has one row per ID, so it counts people,
   but 13 more people and 63 more resistant rows than the paper. Its years do not match Table 1 (2008: 58,744 rows
   against 49,798 episodes), and it keeps 48 locations with fewer than 20 rows, which the paper removed. The gap is
   reported in the example, not reconciled. Details in the download notes.
3. **Subdistricts where there are any.** geoBoundaries' third level for South Africa is its 213 local municipalities
   (2020, CC BY 3.0 IGO, OCHA ROSEA and the Municipal Demarcation Board). The Western Cape's City of Cape Town and 24
   local municipalities would be the paper's 25 subdistricts: a reading, to be checked against the layer when the
   example is built, and the boundaries' year (2020) against the data's (2008–2013).
4. **No pooling across provinces**: a province of one survey is not a study. Pooling only where the rows are studies.
5. **Small provinces drawn as they are**, each with its interval, none left off.

## Closes when

The practitioner has chosen the questions, the example's repository holds the two tables with their sources and
licences, each workflow runs, and its figures are checked against the papers' printed totals.

## Addendum 2026-12-13 · GenBank KT892975–KT893251 verified & Phase B ruleset split

1. **Province codes in Steegen's 277 GenBank records confirmed empirically:** Fetching NCBI E-utilities `esummary`
   metadata for all 277 public accessions (`KT892975–KT893251`, INSDC) confirmed that every isolate identifier
   (`13ZAGF<PROV>A<NUM>`) maps cleanly to its province, reconciling **277/277** against Table 1's provincial sequence
   totals and **25/25** against Table 2's resistant mutation profiles (`16/25 = 64%` carrying `K103N`, `6` carrying dual
   NNRTI + NRTI mutations including `K65R` and `M184V`), while adding exact daily collection dates (2013–2014) and HIV-1
   subtypes (`272/277 = 98.2%` Subtype C). This dataset (paired with Tanzania's 25 ADR cohorts in `PMC12390731`) is now
   assembled in the local Phase A worked example `example-2025-africa-hiv-drug-resistance`.
2. **Phase B mutation scoring via `Apply ruleset`:** Instead of treating resistance scoring as an opaque upstream black
   box or building a one-off HIV resistance widget, Phase B splits sequence interpretation into two auditable steps:
   - a small sequence widget (`call_mutations`) translating aligned `pol` FASTA records against HXB2 into canonical
     mutation columns (`pr_mutations`, `rt_mutations`, `in_mutations`) with QC flags; and
   - **`Apply ruleset`** classifying those mutation columns using versioned, inspectable rulesets — WHO 2009 SDRM
     surveillance rules (boolean presence, hardened with a token-aware `containsToken` comparator), ANRS/Rega boolean
     combinations (`countMatches`), and Stanford HIVdb ASI penalty tiers (via reusable additive point-sum scoring in
     `Apply ruleset`).
   - Steegen et al.'s 277 GenBank `pol` sequences (`KT892975–KT893251`) joined to Table 2 (`25/25` resistant profiles,
     `16/25` `K103N`) serve as the first end-to-end validation fixture for this pipeline and for DRM-masked TN93
     molecular clustering.
