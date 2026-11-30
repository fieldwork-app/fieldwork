# 234 · Journal requirements as a fetch

_Created 2026-11-29 · Updated 2026-11-29_

**Status:** asked. Nothing researched, no repository made, nothing built.

## The question

Can enough journals' requirements be curated, in a repository of their own, that looking one up from Fieldwork is as
easy as a fetch?

The practitioner, 2026-11-29, in order: *"add specific journal requirements such that users know how to configure
their publications to fit every journal required spec. This will require some research."* Then: *"We can curate those
requirements in a repo so they are readily accessible from FW"*, and *"Hopefully this way we can decrease the friction
for open science publishing."* Then: *"In fact I will make that repo an experiment, 234, can we curate enough of those
requirements to make requirements look up as easy as a fetch?"* Recorded as said. It comes from the literature
direction in [232](232-terms-looked-up-and-appraised.md#literature-as-data-a-direction-2026-11-29) and the open-science
requirements of [219](219-open-science-requirements.md), and is TODO item 27's.

## What *as easy as a fetch* would mean

Proposed, for the practitioner to change:

- **One request.** Given a journal, by ISSN or by name, Fieldwork reads one file from the repository and has its
  profile; no scraping, no key, nothing to sign in to.
- **Offline once fetched**, kept by digest as every other source is, and pinned by commit, so a write-up checked
  against a profile can say which one.
- **Dated.** Each profile says when it was last checked against the journal's own guidelines, and where, because
  author guidelines change. Reviewed on a schedule, as census-tables' sources are; an overdue profile is reported,
  never removed.
- **Sourced.** Every requirement in a profile carries the page it was read from, and whether it was read there or
  derived from an open register.

## What a profile might hold

| Requirement | Where it may come from, from knowledge and to be checked | Read by machine? |
| --- | --- | --- |
| Reference style | the Citation Style Language styles repository | yes |
| Reporting guideline by study design (STROBE, PRISMA, CONSORT) | EQUATOR Network; the journal's own statement of which it requires | partly |
| Open access, licence, publishing charge, including none | DOAJ, for the journals it lists | yes |
| What may be shared, and when: preprint, accepted version | Sherpa Romeo | to check its terms |
| Word limits, abstract structure, sections | the journal's author guidelines | no: read and transcribed |
| Figures: formats, resolution, size | the journal's author guidelines | no |
| Data availability, ethics, competing interests, ORCID | ICMJE's recommendations, and the journal's guidelines | partly |

The hard part is the fourth to seventh rows: prose on a journal's site, transcribed by a person and dated.

## What would answer it

- **Enough**, measured: a list of the journals Fieldwork's users would publish in, chosen by the practitioner; the
  share of that list with a profile; and for each profile, the share of its requirements that are filled and sourced.
- **As easy as a fetch**, measured: a lookup from Fieldwork returns a profile in one request, offline after the
  first, and a write-up is held against it with each mismatch named.
- **It fails** if most of a profile's requirements cannot be sourced, or go stale faster than they can be reviewed.

## Open, for the practitioner

- Which journals to start with. One candidate list: the journals field epidemiology trainees publish in, and the
  fee-free open-access journals among them.
- Where the repository lives, and its name. Creating it is asked first.
- How often profiles are reviewed.

## What this does not establish

That a journal's own requirements can be represented at all beyond those an open register already holds. That a
practitioner finds a profile easier than the journal's page. Nothing here has been searched yet; every source named
above is from knowledge. Research asks before downloading any file.
