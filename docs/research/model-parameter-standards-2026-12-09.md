# Standards for describing disease model parameters

_Created 2026-12-09 · Updated 2026-12-09_

The practitioner, 2026-12-09, on showing a derived value's equation: *"Yes add but we should also research modeling
parameters standards and ontology."* This note does that for
[236](../experiments/236-parameters-recorded-from-literature.md). It records what each candidate covers. It does not
choose one. IDO, MIRA (askemo), APOLLO_SV and CEMO are covered in 236's section "IDO and MIRA, checked 2026-12-09" and
are not repeated here.

Each candidate was read at its own pages on 2026-12-09: project sites, package reference pages, JSON schemas viewed on
GitHub, the Ontology Lookup Service (OLS) API, and open papers. Nothing was downloaded. Where a PDF would settle a
point, it is listed at the end as a download to ask for.

**The six aspects**, as asked:

1. **Identity**: the parameter's class, such as latent period.
2. **Value**: as a statistic (mean, median, quantiles) or a named distribution with its parameters.
3. **Uncertainty**: confidence or credible interval, sample size.
4. **Unit**.
5. **Source**: the work, the passage, who extracted it and when.
6. **Derivation**: a formula from other quantities.

## Coverage

Yes = the candidate has a field or term for it. Part = some of it. No = nothing found.

| Candidate | 1 Identity | 2 Value | 3 Uncertainty | 4 Unit | 5 Source | 6 Derivation | Licence | Maintained by | Last release |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| epiparameter and epiparameterDB | Part: 13 classes | Yes | Yes | Part: free text | Part: citation, no passage, no extractor | No | MIT (code), CC0 (data) | Epiverse-TRACE, LSHTM | 0.4.1, 2025-01-24; DB 0.1.0, 2024-11-28 |
| epireview (PERG) | Yes: a type per row | Yes | Yes | Part: free text | Part: article, QA score; no passage | Part: an `inverse_param` flag | MIT (code), CC0 (data) | PERG, Imperial, ~20 volunteers | 1.4.10, undated; active 2026 |
| grEPI (WHO Hub) | Yes | Yes | Yes | not read | Part: source, created by and date | not read | not stated | WHO Hub, Collaboratory | v3.0.7, 2026-10-20 |
| Charniga et al. 2024, delay reporting | n/a | Yes, as advice | Yes, as advice | No | No | No | CC0 | authors | 2024 |
| SBML L3 core with SBO | Part: SBO has no epidemic terms | Part: one number | No | Yes | Part: annotation links | Yes: MathML rules | open specs | SBML editors, COMBINE | L3V2 R2, 2019-03-29; SBO 2021-08-28 |
| SBML distrib package | No | Yes | Yes | Part | No | Yes | CC BY 4.0 (spec paper) | SBML editors | V1 R1, 2020-04-02 |
| PharmML | No | Yes, via ProbOnto | Part | not read | No | Yes | Apache 2.0 | DDMoRe (ended) | 0.8.1, 2016 |
| ProbOnto | No | Yes | No | No | No | Part: reparameterisation formulas | not stated | EMBL-EBI authors | 2.5 |
| UncertML | No | Yes | Yes | No | No | No | not stated | OGC discussion paper | 0.6, 2009-04-08 |
| STATO | No | Yes: terms | Yes: terms | No | No | No | CC BY 3.0 | ISA-tools | 2026-04-20 |
| UCUM | No | No | No | Yes | No | No | UCUM licence: free, no derivatives | Regenstrief | 2.2, 2024-06-17 |
| QUDT | Part: quantity kinds | No | No | Yes | No | No | CC BY 4.0 | QUDT.org | 3.5.4, 2026-11-23 |
| OM | Part: quantities | No | No | Yes | No | No | CC BY 4.0 | one author's repository | 2.0 |
| PROV-O | No | No | No | No | Yes | Part: links, no formula | W3C terms | W3C | Recommendation, 2013-04-30 |
| MIRIAM and MIASE | No | No | No | No | Part: model level | No | guidelines | COMBINE | 2005; 2011 |
| ASKEM model representations (AMR) | Part: grounding | Yes | No | Yes | Part: paper link | Part | not shown | DARPA ASKEM | archived 2025-04-07 |
| Wikidata disease properties | Part: a few | Part: value ± | Part: ± only | Yes | Yes: stated in, quotation, retrieved | No | CC0 | community | live |
| FAIR Data Pipeline (SCRC) | Part: by product name | Yes | Part: samples | not read | Yes: run provenance | Part: code run, no formula | not checked | Scottish COVID-19 Response Consortium | not checked |

## The candidates

### epiparameter and epiparameterDB (Epiverse-TRACE)

An R package and its database of delay distributions and other epidemiological parameters, read from the literature.

- [epiparameter site](https://epiverse-trace.github.io/epiparameter/); [CRAN](https://cran.r-project.org/package=epiparameter),
  0.4.1, 2025-01-24, MIT. Maintainer: Joshua W. Lambert, LSHTM. The site shows 125 entries, 100 with a distribution.
- [epiparameterDB](https://github.com/epiverse-trace/epiparameterDB), CC0;
  [CRAN](https://cran.r-project.org/package=epiparameterDB) 0.1.0, 2024-11-28. The data are one JSON file with a
  [data dictionary](https://github.com/epiverse-trace/epiparameterDB/blob/main/inst/extdata/data_dictionary.json)
  that is a JSON Schema (draft-07). This is the nearest thing to a parameter data standard found.
- [Data protocol](https://epiverse-trace.github.io/epiparameter/articles/data_protocol.html): values are recorded
  *"verbatim from the paper"*; contributions come through a Google Sheet; excluded papers are logged with a reason and
  the date.

What the schema holds:

- **Identity.** `epi_name` is one of 13: incubation period, onset to hospitalisation, onset to death, serial interval,
  generation time, offspring distribution, hospitalisation to death, hospitalisation to discharge, notification to death,
  notification to discharge, onset to discharge, onset to ventilation, case fatality risk. No latent, prodromal or
  infectious period. No attack rate or contact rate.
- **Value.** `probability_distribution`: one of lnorm, gamma, weibull, nbinom, geom, pois, norm, with its parameters
  (shape, scale, meanlog, sdlog, dispersion and others). `summary_statistics`: mean, sd, median, dispersion, quantiles
  (values with names), lower and upper range.
- **Uncertainty.** Every parameter and statistic has `_ci_limits` (the two limits) and `_ci` (the width, such as 95).
  `metadata.inference_method` (mle or bayesian) says whether the interval is a confidence or credible interval.
  `metadata.sample_size`.
- **Unit.** `metadata.units`, free text.
- **Source.** `citation`: authors, title, journal, year, DOI, PMID. No passage, no page, no extractor, no date of
  extraction.
- **Method.** `method_assessment`: censoring, right truncation, phase bias, discretised.
- **Setting.** `metadata.region`, free text. No study period.
- **Derivation.** None recorded. The package computes distribution parameters from summary statistics in code
  (`auto_calc_params`), but the formula is not stored with the entry.

Used in practice: yes, by the Epiverse-TRACE tools and in outbreak analytics training.

### epireview (Pathogen Epidemiology Review Group)

Imperial College's systematic reviews of WHO priority pathogens, with the extracted data as an R package.

- [Repository](https://github.com/mrc-ide/epireview): code MIT, data CC0. Version 1.4.10 on the
  [changelog](https://mrc-ide.github.io/epireview/news/index.html), latest entry "Added MERS data"; a note dated
  2026-05-29 adds Bundibugyo virus. Run by about 20 volunteer researchers.
- Pathogens: Marburg, Ebola, Lassa, Nipah, SARS-CoV-1, CCHF, Zika, Rift Valley fever, MERS.
- Method, from the Marburg review ([PubMed](https://pubmed.ncbi.nlm.nih.gov/38040006/); open copy on
  [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC7615873) and [medRxiv](https://medrxiv.org/content/10.1101/2023.07.10.23292424v1)):
  two reviewers screen, 13 of 42 studies double-extracted, a custom quality questionnaire. Registered on PROSPERO.

The [parameter table](https://mrc-ide.github.io/epireview/reference/parameter_column_type.html) has 78 columns. Those
that bear on the six aspects:

- **Identity.** `parameter_type`, `parameter_class`, `delay_short`. The getters name the families: incubation period,
  serial interval, generation time, delays, CFR, reproduction number, attack rate, seroprevalence, doubling time, growth
  rate, overdispersion, risk factors, genomic. The exact list of allowed values is in a dropdown table not read.
- **Value.** `parameter_value`, `exponent`, `parameter_value_type` (seen: Mean, Median, Standard Deviation, Other),
  `parameter_lower_bound`, `parameter_upper_bound`; `distribution_type` with two parameters and their types.
- **Uncertainty.** `parameter_uncertainty_single_value` and its type; `parameter_uncertainty_lower_value`,
  `parameter_uncertainty_upper_value`, `parameter_uncertainty_type`; `population_sample_size`; `cfr_ifr_numerator` and
  `cfr_ifr_denominator`. epiparameter's
  [vignette](https://epiverse-trace.github.io/epiparameter/articles/data_from_epireview.html) notes that variability
  (a standard deviation) and uncertainty (an interval) are not always kept apart in these data.
- **Unit.** `parameter_unit`, from a list.
- **Setting.** `population_country`, `population_location`, `urban_rural_area`, age, sex, group, study start and end
  dates.
- **Source.** `article_id`, `covidence_id`, `parameter_from_figure`, `method_from_supplement`, `article_qa_score`. The
  [QA score](https://github.com/mrc-ide/epireview/blob/main/R/assign_qa_score.R) is the share of yes answers to seven
  questions on method, assumptions and data. No passage. No extractor name or date was seen in the column list.
- **Derivation.** Only `inverse_param`: a value reported as its inverse (a rate for a period).
  [`invert_inverse_params`](https://mrc-ide.github.io/epireview/reference/invert_inverse_params.html) turns it back.

Used in practice: yes, the source for the group's published reviews and for grEPI.

### grEPI, the WHO Hub's Global Repository of Epidemiological Parameters

- [Announcement](https://pandemichub.who.int/news-room/news/13-04-2026-who-hub-in-berlin-announces-the-launch-of-first-global-repository-of-epidemiological-parameters),
  2026-04-13: a proof of concept for Ebola, Lassa, Marburg, measles, mpox, SARS and Zika. Built by the
  [Epidemiological Parameters Community of Practice](https://who-collaboratory.github.io/collaboratory-epiparameter-community/).
  Sources named: PERG's curated data, LSHTM's Epiverse-TRACE, and the Public Health Agency of Canada's AI-assisted
  extraction (the model is not named).
- [grEPI web](https://who-collaboratory.github.io/collaboratory-grepi-web/): v3.0.7, 2026-10-20; v3.0.8 due
  2026-12-10. [Repository](https://collaboratory.who.int/epidemiologicalparameters/repository/); a public read-only
  JSON API at `collaboratory.who.int/grepi/api`. More than 100 properties per record: parameter definition, disease and
  pathogen (ICD-11), the estimate and its uncertainty, study population, method, source publication, and a version
  history (record version, created date, created by, comment). Countries follow WHO Geo Data at level 0.
- Its schema came from a [May 2024 workshop](https://indico.un.org/event/1011103) "Refining the GREP Database Schema".
- No licence is named; use is free, some features need a Collaboratory account.
- **Not read:** the field list itself. It is in two PDFs (below). The Swagger page did not render for this check.

Measles is in grEPI. Whether its entries hold the Hagelloch-relevant periods was not checked.

### Reporting guidance for parameters

- **Charniga et al. 2024**, [*Best practices for estimating and reporting epidemiological delay distributions*](https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1012520),
  PLOS Comput Biol, CC0. For a delay distribution, report: the density function; a central value and its variability;
  the fitted parameters and quantiles; confidence or credible intervals with their width; posterior samples; sample
  size; the epidemic curve; who the cases were; code and data. Its checklist (Table 2) is an image and was not read.
- **Lambert, Tamayo, Bhatia and others.** A draft, *Recommendations for reporting epidemiological parameters*
  (October 2024, a PDF on GitHub Pages), became Tamayo Cuartero et al. 2026, *Epidemics* 100942,
  [doi:10.1016/j.epidem.2026.100942](https://doi.org/10.1016/j.epidem.2026.100942); code at
  [LSHTM Data Compass](https://datacompass.lshtm.ac.uk/5369). It names ambiguous reporting, such as "±" with no meaning
  given, or meanlog and sdlog read as a mean and standard deviation. The publisher page refused the fetch. Whether the
  paper is open was not established.
- An [RDA and CODATA working group](https://rd-alliance.org/?p=136022) drafts a standard for surveillance data, not
  for model parameters. No CODATA effort on model parameters was found.

Neither guideline is a data format. Both say what a work should report, which is what a person recording from it looks
for.

### SBML Level 3 core, with SBO

- [SBML Level 3 Version 2 core](https://sbml.org/documents/specifications/level-3/version-2/core/), Release 2,
  2019-03-29. A `Parameter` has an id, a name, one value, a unit (built from SI base units) and whether it is constant.
- **Derivation:** `AssignmentRule` and `InitialAssignment` hold a formula in MathML. This is a working stated as an
  equation, in a machine-readable form.
- **Source:** any element can carry RDF annotation with MIRIAM qualifiers (such as `bqmodel:isDescribedBy` pointing to
  a paper). No passage.
- **SBO** ([OLS](https://www.ebi.ac.uk/ols4/ontologies/sbo)): version 2021-08-28, 695 terms, tracker on
  [GitHub](https://github.com/EBI-BioModels/SBO/issues). Rate constants are well covered. Searches for "infection",
  "standard deviation" and "sample mean" found nothing. No epidemic parameter classes.

### SBML distributions package (distrib)

- [Version 1 Release 1](https://sbml.org/documents/specifications/level-3/version-1/distrib/), 2020-04-02; spec paper
  [Smith et al. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7756622), CC BY 4.0. The status page says libSBML and
  JSBML have prototype support.
- An `Uncertainty` on any element holds typed values. The types, from
  [libSBML](https://sbml.org/libsbml/_distrib_extension_8h.html): distribution, externalParameter,
  coefficientOfVariation, kurtosis, mean, median, mode, sampleSize, skewness, standardDeviation, standardError,
  variance, confidenceInterval, credibleInterval, interquartileRange, range.
- This is the only model language found whose vocabulary has both a statistic and its interval on the same value.
- Not read: the list of distributions and how units apply to an interval. Both are in the spec PDF.
- Used in epidemic models in practice: not established.

### PharmML and ProbOnto

- **PharmML** 0.8.1, released with DDMoRe's tools on 2016-08-19
  ([MDL changelog](https://modeldefinitionlanguage.github.io/MDLUserGuide/changelog.html)); tutorial
  [PMC5658288](https://pmc.ncbi.nlm.nih.gov/articles/PMC5658288), CC BY-NC. Apache 2.0. Parameters may be given as a
  structure, a distribution (from ProbOnto) or any algebraic expression. No value-level source. **pharmml.org now shows
  a hosting placeholder**; the project looks dormant since 2016.
- **ProbOnto** 2.5 ([site](https://sites.google.com/site/probonto/), [OLS](https://www.ebi.ac.uk/ols4/ontologies/probonto)):
  about 150 distributions with their alternative parameterisations (six for the log-normal) and 228 relationships and
  reparameterisation formulas, per its site. Paper: [Swat et al. 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC5013898/),
  CC BY. No licence stated for the ontology. Page last modified 2018.
- ProbOnto is the one place found that names, say, "log-normal by meanlog and sdlog" apart from "log-normal by mean and
  standard deviation", which is the ambiguity the Lambert group warns of.

### UncertML

- OGC discussion paper 08-122r2, version 0.6, 2009-04-08 ([summary](https://xml.coverpages.org/OGC-UncertML.html)). Not
  an OGC standard. Covers distributions, statistics (mean, variance, quantiles) and samples, in XML.
- **The old uncertml.org domain now serves unrelated content. Do not link to it.**
- Still cited by netCDF-U (2013). Not maintained.

### STATO, the statistics ontology

- [OBO page](https://obofoundry.org/ontology/stato.html), CC BY 3.0; release 2026-04-20, 1,053 terms
  ([OLS](https://www.ebi.ac.uk/ols4/ontologies/stato)). Contact: Philippe Rocca-Serra, ISA-tools.
- Terms that fit a record's `states.statistic` and its uncertainty:

| What a work states | STATO term |
| --- | --- |
| average, mean | average value, STATO:0000573 |
| median | center value, STATO:0000574 (alternative term "median") |
| quantile, percentile, quartile | STATO:0000291, STATO:0000293, STATO:0000152 |
| interquartile range | STATO:0000164 |
| 95% confidence interval | STATO:0000231; lower and upper limits STATO:0000315, STATO:0000314 |
| 95% credible interval | STATO:0000456 |
| sample size | study group population size, STATO:0000088 (alternative "statistical sample size") |
| gamma, log normal, Weibull, negative binomial | STATO:0000268, STATO:0000438, STATO:0000501, STATO:0000283 |
| shape, scale parameter | STATO:0000436, STATO:0000435 |
| incidence rate, hazard rate | STATO:0000670, STATO:0000671 |

STATO names the statistic, not the epidemic parameter.

### Units: UCUM, QUDT, OM

- **UCUM** ([spec](https://ucum.org/ucum)), 2.2, 2024-06-17. Day is `d`, week `wk`, year `a`, percent `%`; unity is
  `1`. 236's record already writes `"unit": "d"`, which is UCUM. The [licence](https://ucum.org/license) is free to use
  but forbids changing the table or using it to make a different unit standard.
- **QUDT** ([site](https://www.qudt.org/)), CC BY 4.0, release
  [3.5.4](https://github.com/qudt/qudt-public-repo/releases), 2026-11-23. [`unit:DAY`](https://qudt.org/vocab/unit/DAY)
  carries the UCUM code `d`. It has quantity kinds
  [Prevalence](https://qudt.org/vocab/quantitykind/Prevalence), [Incidence](https://qudt.org/vocab/quantitykind/Incidence)
  and IncidenceRate. No reproduction number found.
- **OM** ([repository](https://github.com/HajoRijgersberg/OM)), 2.0, CC BY 4.0. Units and quantities in OWL; no epidemic
  quantities seen.

### PROV-O

- [W3C Recommendation](https://www.w3.org/TR/prov-o/), 2013-04-30. Entities, activities, agents.
- `prov:wasQuotedFrom` (an entity made by repeating part of a larger one), `prov:hadPrimarySource`,
  `prov:wasDerivedFrom`, `prov:wasAttributedTo`, `prov:generatedAtTime`.
- It says that a value came from a work, by whom and when, and that a set's value came from records. It holds no
  formula.

### MIRIAM and MIASE

- **MIRIAM** (Le Novère et al. 2005, [doi:10.1038/nbt1156](https://doi.org/10.1038/nbt1156)): a model must match its
  reference description, name its authors and dates, and annotate its parts with identifiers.
  [Summary](https://en.wikipedia.org/wiki/Minimum_information_required_in_the_annotation_of_models). **The paper is
  closed**; Caltech holds a record without full text. The rules are known from secondary sources here.
- **MIASE** ([Waltemath et al. 2011](https://pmc.ncbi.nlm.nih.gov/articles/PMC3084216/), CC BY): Rule 1B, a model's
  parameter values must be given. How they were chosen is left to MIRIAM.
- Both work at the model level. Neither says how one parameter value is sourced.

### ASKEM model representations (new beside MIRA)

- [DARPA-ASKEM/Model-Representations](https://github.com/DARPA-ASKEM/Model-Representations), **archived 2025-04-07**.
  MIRA exports to these JSON schemas.
- In the [Petri net schema](https://github.com/DARPA-ASKEM/Model-Representations/blob/main/petrinet/petrinet_schema.json)
  a parameter has id, name, description, value, `grounding` (ontology terms), `distribution` (type and parameters) and
  `units` (an expression and MathML). Only id is required. The model may cite a paper; there is no per-value source.
  Rates are expressions over the parameters.

### Wikidata disease properties (new)

- [P3492](https://www.wikidata.org/wiki/Property:P3492) basic reproduction number;
  [P3488](https://www.wikidata.org/wiki/Property:P3488) minimal and P3487 maximal incubation period in humans (units:
  hour, day, week, month, year). CC0.
- The [measles item](https://www.wikidata.org/wiki/Q79793) shows the shape: R0 15±3, qualified by *"For measles, R0 is
  often cited to be 12–18"* (object stated in reference as), valid in place Ghana, valid in period 1960s, and
  "stated in" references. Incubation 7 to 21 days, with a CDC reference URL retrieved 2017-08-09.
- Each statement carries its work, a quoted passage, a place, a period and a retrieval date. That is close to 236's
  record. There is no distribution, no statistic type (the ± has no stated meaning) and few parameter classes.

### FAIR Data Pipeline (new)

- Built by the Scottish COVID-19 Response Consortium ([paper](https://arxiv.org/abs/2110.07117), arXiv;
  [API docs](https://fairdatapipeline.github.io/docs/API/)). A parameter is a TOML "data product" named by path, such as
  `human/infection/SARS-CoV-2/latent-period`, holding components of type point-estimate, distribution (a name and its
  parameters) or samples.
- Provenance is recorded per code run: inputs, outputs, code and author. A derived value's working is the code, not a
  formula.
- Licence, maintenance and last release were not checked.

## How each could map onto 236's record and parameter set

236's record, field by field, against what was found. "None" means no candidate found covers it.

| 236 field | Closest fields or terms found |
| --- | --- |
| `parameter` (the model's own name) | epiparameter `epi_name` (incubation period, serial interval, generation time, CFR only); epireview `parameter_type`; Wikidata P3488, P3487, P3492; askemo and APOLLO_SV (in 236) |
| `states.what` | the same vocabularies; for a delay, epiparameter's event-to-event names (onset to death) |
| `states.statistic` | STATO terms (table above); SBML distrib types; epiparameter `summary_statistics` keys; epireview `parameter_value_type` |
| `states.value` | every candidate has a value |
| a distribution (not yet in 236's record) | epiparameter `probability_distribution`; epireview `distribution_type` and two parameters; ProbOnto names the parameterisation; FAIR Data Pipeline distribution component; ASKEM `distribution` |
| an interval and sample size (not yet in 236's record) | epiparameter `_ci_limits`, `_ci`, `sample_size`, `inference_method`; epireview uncertainty fields and `population_sample_size`; SBML distrib `confidenceInterval`, `credibleInterval`, `sampleSize`; STATO terms |
| `states.unit` | UCUM codes, as now (`d`); QUDT units carry the same UCUM code; epiparameter and epireview keep free text |
| `work` | epiparameter `citation`; epireview `article_id`; Wikidata "stated in"; PROV-O `wasQuotedFrom` or `hadPrimarySource` |
| `work.licence`, `work.open` | none |
| `passage` | Wikidata "object stated in reference as"; PROV-O `wasQuotedFrom` names the act, not the text; the parameter databases have none |
| `setting.place`, `setting.time` | epireview country, location and study dates; epiparameter `region`; Wikidata "valid in place", "valid in period"; grEPI WHO admin 0 |
| `grading.directness` | none: no candidate grades a value against a model's setting |
| `grading.credibility` | epireview `article_qa_score` grades the article, not the value |
| `recorded.by`, `recorded.on` | PROV-O `wasAttributedTo`, `generatedAtTime`; grEPI "created by", "created date"; Wikidata "retrieved" |
| `notReached` | none for a value; epiparameter's protocol logs an excluded paper with a reason |
| `computed` (from a dataset) | PROV-O: an activity that used the dataset; FAIR Data Pipeline code runs; none states the method as an equation |
| a set's `working` as an equation | SBML `AssignmentRule` and `InitialAssignment` in MathML; PharmML algebraic expressions; ASKEM expressions; ProbOnto for a change of parameterisation only. No parameter database stores a formula |
| a set's `records` (the `@id`s used) | PROV-O `wasDerivedFrom`, one link per record |

**What this shows for 236's record, without choosing:**

- 236's `states` has no place for an interval, a sample size or a distribution. Every parameter database found has
  them. Charniga 2024 says a work should report them. A record written from such a work would lose them.
- 236's `unit` is already UCUM.
- The passage, the work's licence, and the directness grading are 236's own. Only Wikidata keeps a quoted passage.
- The equation in a parameter set is a model-language idea (SBML, PharmML). The parameter databases keep values, not
  workings.
- Several records per parameter, the one-value-per-record rule and the never-converts rule match epiparameter's protocol
  (*"verbatim from the paper"*) and epireview's one row per reported value.

## What this does not establish

- **grEPI's field list.** It is in two PDFs not downloaded, and the Swagger page did not render. Whether its schema is
  meant as a standard for others is not stated.
- **The Tamayo Cuartero et al. 2026 recommendations.** The paper was not read and its open status is not known. The
  2024 draft was not read either (a PDF).
- **Charniga 2024's checklist table**, an image not read.
- **SBML distrib's distributions** and how units apply to an uncertainty, in the spec PDF.
- **epireview's allowed values** for parameter type, value type, uncertainty type and unit. Whether epireview records
  who extracted a value, and when, beyond the columns listed.
- **Use in practice** of SBML distrib, ProbOnto or PROV-O for epidemic model parameters. Not checked.
- **Licences** of SBO, ProbOnto, grEPI and the FAIR Data Pipeline; PROV-O's exact document licence.
- **MIRIAM's own text.** It is a closed paper; its rules here come from secondary summaries.
- **Coverage measured against the measles model.** Which of the model's parameters each vocabulary names was not
  tabulated beyond 236's IDO and MIRA table and the notes above. Latent, prodromal and infectious period are not among
  epiparameter's classes.
- **That any candidate is right for Fieldwork.** None is chosen, as decided.
- Whether a GRADE-style indirectness grading exists in a machine-readable form. Not searched.

## Downloads to ask for

None was downloaded. These would settle points above:

| File | Source | Size | Settles |
| --- | --- | --- | --- |
| grEPI API Documentation (PDF) | https://who-collaboratory.github.io/collaboratory-grepi-web/assets/files/grEPI_API_Documentation.pdf | not shown | grEPI's record fields |
| grEPI Web App User Guide (PDF) | https://who-collaboratory.github.io/collaboratory-grepi-web/assets/files/grEPI_WebApp_UserGuide.pdf | not shown | grEPI's fields, licence, provenance |
| Recommendations for reporting epidemiological parameters, draft (PDF) | https://joshwlambert.github.io/epiparameterReportingGuidance/index.pdf | not shown | the reporting recommendations |
| SBML distrib V1 R1 specification (PDF) | https://pmc.ncbi.nlm.nih.gov/articles/PMC7756622 (PDF link on the page) | not shown | distributions, units on uncertainty |
| epireview dropdown parameter table (CSV in the package) | https://github.com/mrc-ide/epireview (`marburg_dropdown_parameters`) | not shown | allowed parameter types, value types, units |

## Downloaded, 2026-12-09

On the practitioner's yes (*"Yes to downloads"*), kept outside the repository for reading:

| File | Source | Size |
| --- | --- | --- |
| grEPI API documentation (PDF, 28 pages) | who-collaboratory.github.io, collaboratory-grepi-web | 279,880 bytes |
| grEPI web app user guide (PDF, 32 pages) | the same | 1,659,644 bytes |
| SBML Level 3 distrib package specification (PDF) | github.com/sbmlteam/sbml-specifications | 580,737 bytes |
| epireview `marburg_dropdown_parameters.csv` | github.com/mrc-ide/epireview, inst/extdata | 10,922 bytes |
| The reporting guidance's README | github.com/joshwlambert/epiparameterReportingGuidance | 9,122 bytes |

The draft reporting guidance PDF named above is no longer at its address (HTTP 404). Its paper is published, CC BY, in
*Epidemics* (doi:10.1016/j.epidem.2026.100942); Europe PMC holds no copy and the publisher refuses automated fetches,
so it is not read here. Not yet read: what the five files say is still to be added to this note.

