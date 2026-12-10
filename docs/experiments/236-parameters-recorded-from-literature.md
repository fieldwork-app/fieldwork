# 236 · Parameters recorded from literature

_Created 2026-12-08 · Updated 2026-12-10_

**Status:** asked. Written before anything is built. The record format is checked against the nine Hagelloch sets
and a mockup is drawn (2026-12-09); the practitioner read the mockup the same day and decided equations for derived
values. Standards for model parameters were researched the same day. On 2026-12-10 the record gained an optional
interval, sample size and distribution.

## The question

Can a person record a disease model's parameter values, by hand, from works that Find literature for terms found and
Appraise works included, and can the declared measles model of [220](220-a-disease-model-configured-from-its-evidence.md)
be configured at Hagelloch from those records, with each value's evidence carried into the run's receipt?

The practitioner, 2026-12-01: *"I want to test out parameter harvesting for ABM"*, and on who does the recording: *"A
person, by hand"*. Recorded as said, in TODO's queue for the batch after 0.210.

## What exists

- **Evidence on every value.** 220's parameter sets (`models/parameter-sets/measles-hagelloch-*`) already carry, for
  each parameter, a range and an evidence record: basis (cited, derived, fitted, assumed), place, time, directness,
  credibility, the source, a quote and the working. The pink-book set, for example, derives the latent period as 10 days
  from *"The time from exposure to rash onset averages 14 days"*, less the 4 days a person transmits before the rash.
- **Who wrote them.** I did, by hand, in the files. None was recorded in the app, and none came from a work that went
  through Find literature for terms and Appraise works.
- **The record proposed.** [232](232-terms-looked-up-and-appraised.md), 2026-11-30, from the practitioner's
  *"Parameters derived from literature are like special notes. They hold classes of model parameters plus any authored
  narratives."*: a collection in JSON lines, one record a line, pointing to its work by `@id`, with its own digest. A
  record keeps the work, the passage, the parameter's class, value, unit, distribution and uncertainty, and the person's
  reasoning. A model's parameter set is a single JSON document citing the records it uses.
- **Included for something.** 232 read the Community Health Simulation Platform's screening (digitaltwin-aas, read
  only): its decision on a work is three-way, a parameter candidate, a context attestation, or excluded as irrelevant.
  Appraise works 0.1.0 records include or exclude with a reason.

## What is proposed

1. **One value per record, as the work states it.** A work reports what it measured: an incubation period, a serial
   interval, a household attack rate. The record keeps that, in the work's own terms and units, with the passage. It
   does not convert.
2. **The conversion lives in the parameter set.** Turning an incubation period into the model's latent period, or an
   attack rate into a per-contact probability, is the working on the parameter set's value, as it is now. The set
   points to the records it drew on.
3. **220's grading, filled in by the person.** Place, time, directness and credibility are set when the value is
   recorded, against the model's setting (Hagelloch, 1861). Basis follows from what the set does with it: cited if used
   as stated, derived if converted.
4. **Several records for one parameter.** Allowed. The person chooses one, or, later, pools them with Pool estimates
   across studies ([245](245-a-review-that-pools-hiv-drug-resistance.md)) where the records are comparable.
5. **No machine extraction.** The person reads and types. A model's proposal is out of this experiment, as the screening
   classifier was in 232.

## The steps to run

1. Search for measles incubation, infectious period and household transmission with Find literature for terms.
2. Include works with Appraise works, at full text, open copies only.
3. Record each value with its passage and grading.
4. Configure a Hagelloch parameter set by choosing records, writing the working for each derived value.
5. Run the declared measles model, and set its result beside the pink-book and fitted sets of 220.

## Decisions for the practitioner

- **Where recording lives.** Inside Appraise works, on an included work at full text, or as its own step after it.
- **The vocabulary for a parameter's class.** Whether one exists (IDO, the Infectious Disease Ontology; MIRA's
  epidemiology terms; others) was left open in 232 and is not yet checked. Until then, the model's own parameter names.
- **The passage.** A quote under copyright is kept short; open-access works allow more. How much a record may hold.

### Decided, 2026-12-09

The practitioner chose, from the options put to them:

- **Where recording lives:** its own step, after Appraise works. It reads the included works and holds the parameter
  records. Appraise works stays about appraisal.
- **The vocabulary:** the model's own parameter names for now. IDO and MIRA's epidemiology terms are checked in this
  batch, and what each covers is recorded without choosing one.
- **The passage:** from a closed work, one sentence of at most about 25 words. From a work under an open licence (CC BY
  or CC0), the whole passage, with the licence recorded.

### Decided, 2026-12-09, after the mockup

The practitioner read the mockup (*"Mockup looks good"*) and asked whether the dialog varies by disease model. It does
not: the fields are the same for every model. What varies is the list under **For the model's**, the model's own
parameter names, and the grading of place, time and directness against the model's setting.

Asked whether a derived or computed parameter should show its equation: *"Yes add but we should also research modeling
parameters standards and ontology."*

- **A derived value shows its working as an equation, in the parameter set**, each input linked to the record it came
  from: latent period = time to rash − prodromal period = 14 − 4 = 10 days, the 14 from the Pink Book, the 4 from the
  Hagelloch record. A record itself never converts, so it carries none.
- **A computed value** (from a dataset, with no passage) shows its method as an equation too: a median over the
  children of the Hagelloch record.
- **Drawn with the equations Fieldwork already shows** in notes and the report's annex, and kept as text in the
  parameter set file, so the working travels with an exported set.
- **Working that is not a formula** (one record chosen of three, an urban study judged to apply to a village) is said
  in words, not written as an equation.
- **Standards and ontologies for model parameters are researched** beside IDO and MIRA (below): how a parameter, its
  distribution, uncertainty, unit, source and derivation are described elsewhere. Recorded, as IDO and MIRA were, without
  choosing one.

## The record format, checked against the nine sets, 2026-12-09

The first of the two things that close this record. One record per value a work states, one JSON object per line, its
`@id` the digest of the rest:

```json
{"@id": "urn:fieldwork:parameter-record:sha256:…",
 "parameter": "latent period",
 "work": {"@id": "https://www.cdc.gov/pinkbook/hcp/table-of-contents/chapter-13-measles.html",
          "citation": "CDC. The Pink Book, chapter 13: Measles. 2024.", "licence": "public domain (US government)",
          "open": true, "read": "full text, 2026-11-17"},
 "states": {"what": "time from exposure to rash onset", "statistic": "average", "value": 14, "unit": "d"},
 "passage": "The time from exposure to rash onset averages 14 days",
 "setting": {"place": "global", "time": "2024"},
 "grading": {"directness": "indirect", "credibility": "unverified"},
 "recorded": {"by": "a person, by hand", "on": "2026-11-17"}}
```

- `states` is the work's own measure, in its terms and units; `parameter` is the model's name it is recorded for (the
  model's own names, as decided). A record never converts.
- `passage` follows the decision: one sentence of about 25 words from a closed work; the whole passage from a CC BY or
  CC0 work, with `work.licence` saying which.
- A value not reached is a record too: `states` empty and `notReached` saying why, as the MMWR Ebola supplement needs.
- A value computed from a dataset, not stated in a text, has `work` the dataset, no `passage`, and `computed` saying
  how (the Hagelloch record's own intervals).
- A parameter set keeps what it has now, `value` or `min`/`max` and `basis`, and gains `records`, the `@id`s it drew
  on, beside its `working`.

**Measured on the nine Hagelloch sets** (`models/parameter-sets/measles-hagelloch-*`, 96 values):

| Values | Basis | As records |
| --- | --- | --- |
| 33 | derived, with a source and a quote | a record each, the set's working unchanged |
| 25 | derived, with a source and no quote: the Hagelloch record itself | a record each, of the computed kind; needs the `computed` field |
| 25 | assumed | none: the set says assumed, as now |
| 13 | fitted | none: the set cites the fit, as now |

Every value can be written. 58 would become records, from three works: the Hagelloch record as published (48 uses
across two citations of it) and the Pink Book (10). The 25 of the computed kind were not foreseen by 232's format,
which had a passage on every record.

**A mockup of the recording step**, for the practitioner before anything is built:

```
┌ Record parameters ───────────────────────────────────────────────┐
│ Included works: 12 · records: 3                                  │
│                                                                  │
│ Work   [ CDC. The Pink Book, chapter 13: Measles      ▾ ]        │
│        full text · public domain · read 2026-11-17               │
│                                                                  │
│ For the model's  [ latent period                       ▾ ]       │
│ The work states  [ time from exposure to rash onset     ]        │
│                  [ average ▾ ]  [ 14 ]  [ days ▾ ]               │
│ Passage          [ The time from exposure to rash onset averages │
│                    14 days                                   ]   │
│                  one sentence: this work is not under CC BY      │
│ Place [ global ▾ ]  Time [ 2024 ]                                │
│ Directness [ indirect ▾ ]  Credibility [ unverified ▾ ]          │
│ ☐ Not reached: say why                                           │
│                                                  [ Add record ]  │
│                                                                  │
│ Records                                                          │
│ latent period · Pink Book · average 14 d · indirect     [Edit]   │
└──────────────────────────────────────────────────────────────────┘
```

## An interval, a sample size and a distribution, decided 2026-12-10

The practitioner: *"For 236 yes to additional interval, sample size and distribution."* Each is optional, under
`states`, and holds what the work reports, in its terms. A record still never converts. The numbers below are made up
to show the shape.

```json
"states": {"what": "time from exposure to rash onset", "statistic": "median", "value": 12.5, "unit": "d",
  "interval": {"lower": 11.8, "upper": 13.4, "level": 95, "kind": "confidence"},
  "sampleSize": {"value": 154, "of": "cases"},
  "distribution": {"name": "lognormal", "parameters": {"meanlog": 2.53, "sdlog": 0.19}, "as": "fitted by the authors"}}
```

- `interval.kind`: confidence, credible, range, interquartile range, or percentiles of the distribution. Spread between
  people and uncertainty about an estimate are kept apart, which epireview's fields do not always do (the research
  note). No `level` where the work states none.
- `sampleSize.of`: what was counted, such as cases, households or contact pairs.
- `distribution.name` from epiparameter's list (lognormal, gamma, Weibull, negative binomial, geometric, Poisson,
  normal), its parameters in the form the work uses, and `as`: fitted by the authors, or named only. A work stating only
  a fitted distribution leaves `statistic` and `value` empty.
- Not yet: an interval on each of a distribution's own parameters, until a work in a set needs one.

To do: draw the three rows in the mockup, and count how many of the nine Hagelloch sets' records would use each field.

## IDO and MIRA, checked 2026-12-09

As decided, what each covers is recorded and none is chosen. Read by keyword on [OLS](https://www.ebi.ac.uk/ols4) and
through MIRA's epidemiology knowledge graph service (the address its README gives), not by reading whole ontologies.

| Model's parameter | IDO | MIRA (askemo, or a term its graph reuses) |
| --- | --- | --- |
| latent period | none | APOLLO_SV:00000017, latent period duration |
| incubation period | IDO:0000519, an interval, not a duration | askemo:0000010, incubation time |
| prodromal period | none | APOLLO_SV:00000482, prodromal period duration |
| infectious period | IDO:0000520, communicability period, an interval | askemo:0000004, infectious time; APOLLO_SV:00000016, infectious period duration |
| serial interval | none | cemo:serial_interval, a label without a definition |
| generation interval | none | cemo:generation_interval, the same |
| household secondary attack rate | none | cemo:secondary_attack_rate, not household-specific |
| per-contact transmission probability | IDO:0000463, transmissibility, a quality of the agent | APOLLO_SV:00000211, transmission probability |
| basic reproduction number | none | askemo:0000006 |
| case fatality ratio | none | cemo:case_fatality_rate, mapped to NCIT:C173779 |
| vaccine efficacy | none | VO:0000247 |
| contact rate | none | none; askemo:0000005 is the effective contact rate, β |

**Found:** IDO names 2 of the 12, both as intervals rather than measured quantities, and its last release is 2017
(CC BY 3.0 by the OBO registry). MIRA's own terms, askemo, are 19 entries in a file inside its repository (BSD-2), not a
published ontology; its graph fills most gaps with APOLLO_SV (CC BY 4.0), the one vocabulary that keeps a period apart
from its duration. A plain contact rate has no term in either. askemo's exact matches join an interval to a duration,
so they are loose.

## A case from 2026-12-08: parameters behind an unreachable supplement

MMWR's Bundibugyo Ebola scenario projections (recorded in 220, same date) state their model and results in the article
and put the parameters in a supplement. The article's link to that supplement opens a different CDC Stacks record, a
Legionnaires' disease paper. A person recording from that work today can record the results and the method, not the
parameters. A record has to be able to say so: the value not reached, and why. The supplement, once found, is a
parameter source for an Ebola parameter set.

## What would close it

Two things, in this order:

1. A record format, checked against the nine Hagelloch sets in `models/parameter-sets/` (each value they hold could be
   written as records plus a set's working), and a mockup of the recording dialog for the practitioner.
2. A measurement: for each parameter of the declared measles model, whether the open literature found gives it
   directly, gives it after a stated derivation, or leaves it assumed. The run of step 5, with its receipt naming every
   record by digest.

## What this does not establish

- That the configured model fits Hagelloch 1861. That is 220's fitted sets' question.
- Anything about machine extraction of parameters.
- Anything for diseases other than measles, though the Ebola case above shows what another disease will ask of a record.
- That a recorded value is right. A record says what a work states and how the person graded it.
