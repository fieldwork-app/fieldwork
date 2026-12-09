# 236 · Parameters recorded from literature

_Created 2026-12-08 · Updated 2026-12-08_

**Status:** asked. Written before anything is built.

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
