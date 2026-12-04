# 234 · Journal requirements as a fetch

_Created 2026-11-29 · Updated 2026-12-01_

**Status:** asked; one spike run (2026-11-29, below). Nothing researched, no repository made.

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

## Which journals first, 2026-11-29

The practitioner: *"Start with open access epi journals?"*, then *"Let's prioritize journals with wide reach"*.
Recorded as said. Proposed: open-access epidemiology and public health journals, those charging authors nothing
first, ranked by reach **measured, not assumed**: each journal's works and citations as OpenAlex counts them (an open
measure, where an impact factor is not), whether it is indexed in MEDLINE and deposited in PubMed Central, and the
languages it publishes in. **The caution from 232 applies:** reach as the indexes count it favours the North and
English, so a regional journal read widely where it publishes ranks low; regional journals are kept on the list beside
the ranking, not cut by it. A first candidate list from knowledge, not yet checked: Eurosurveillance, Emerging
Infectious Diseases, Western Pacific Surveillance and Response, the Journal of Interventional Epidemiology and Public
Health (AFENET), the Eastern Mediterranean Health Journal, Revista Panamericana de Salud Pública, the Bulletin of the
World Health Organization, Acta Medica Philippina; then, with charges usually waived for low-income countries, PLOS
Global Public Health, PLOS Neglected Tropical Diseases, BMC Public Health, BMC Infectious Diseases, Epidemiology and
Infection, JMIR Public Health and Surveillance, the Pan African Medical Journal.

## Answered by a worked example, 2026-11-29

The practitioner: *"Perhaps we can create a worked example for this using our own tools, so we will [see] our gaps
while we develop the means to fill more gaps."* Then: *"And don't forget GIS too."* Recorded as said; the bracketed
word is a reading of a missing one. Proposed, with widgets that exist: a terms table; Find literature for each term;
Group a table by journal and by year; Chart; and, for place, the works joined to countries and mapped (Join table to
area, Map), by the authors' institution countries and by the study setting where it is recorded. In its own example
repository, name to confirm (`example-2026-open-access-epi-journals` proposed).

**Gaps it would meet, known before it is built:** each source's first page only; journals by name, without ISSN, so
one journal can count twice; three authors kept; no works-a-year denominator; no step reading a journal's own counts;
and for the map, no institutions or countries kept on a work, and no world boundary file to join to. The bundled
Natural Earth outlines are context only, never joined to, so country boundaries come from geoBoundaries (ADM0), a
download asked first. As every example: one that passes through a gap is a defect, so each is recorded on its
widget's manual page and closed, and the example waits at that step.

## The spike, 2026-11-29

The practitioner: *"Agree with repo name. Let's do a spike first to verify that our widgets will do the work and to
find out if we have gaps."* The repository is `example-2026-open-access-epi-journals`, not yet made.

Run against the application on this computer, live, with a test identity made in its own dialog: a terms table
(*field epidemiology*, *outbreak investigation*, *field epidemiology training*); Find literature for each term, open
access only, 2020 to 2025; Total within groups by journal and by year; Chart for each; a Table of the works. The
workflow is kept at `~/Downloads/Fieldwork/open-access-epi-journals-spike.json`.

| What | Found |
| --- | --- |
| The search | OpenAlex 100 received of 20,650; Europe PMC 100 of 6,763; 186 works after duplicates by DOI, all listed in Configure… with their DOIs |
| Semantic Scholar | failed: *"could not be reached: Failed to fetch"*. Measured after, outside a browser: its successful answers carry the header a page needs to read them, and its refusals do not, a wrong key (403) and too many requests (429) alike, the shared unkeyed pool answering 429 two times in three. So a refusal looks like an outage. **Fixed in 0.208:** the search names both, and Credentials' Check tries three times and says when a page cannot tell which. The practitioner's own key, tried outside a browser two seconds apart: 429, 429, then 200, so the key is good and its limit is met often. From a page, three seconds apart, six each: with the key 200 twice and refused four times; without it refused all six. **Also fixed:** the search now waits out such a failure as it waits out a 429 |
| The run | complete in 22 ms, no page errors |
| By journal | 99 journals; Total within groups itself flagged one journal under two spellings (*Frontiers in Public Health* and *Frontiers in public health*, *BMJ Global Health* and *BMJ global health*, and more); 8 works with no journal |
| By year | 6 years, one bar far above the rest: the first page is ranked by relevance, not a sample of years |
| The charts | drawn, titled *rows by venue* and *rows by year*, the axis *value*, the table *a value in an unstated unit* |
| The map | not reached: no country is kept on a work, and no country boundaries are loaded |

**Gaps, in the order they block the example:** (1) each source's first page only, so neither ranking nor curve is of
the literature; (2) journals by name, not ISSN; (3) no institutions or countries on a work; (4) a count's words, *rows*
and *value*, where it is *works* and *number of works*, the naming fixed for Tabular data in 0.207 and not yet for
Total within groups and Chart; (5) no country boundary to join to, a download asked first. Also known before:
three authors kept; no works-a-year denominator.

**Gap (5) closed, 2026-11-30 (0.210).** The practitioner chose geoBoundaries' simplified ADM0 files, 74.8 MB for 233
countries, over the 401 MB composite. Held in the boundaries repository as two levels by licence; Study area offers
*The world's countries*; Join a table to the study area matches a column of two- or three-letter country codes. The
map now waits on a table of one row per country of a work, which is Appraise works' to give.

## The example, made 2026-12-01

[`example-2026-open-access-epi-journals`](https://github.com/digital-twin-ph/example-2026-open-access-epi-journals),
created at the practitioner's word (*"You can create the GitHub repository"*). The spike's search, every page: 25,634
works. One workflow, three branches: works by journal (4,105 journals by ISSN), by year, and by the countries of their
authors' institutions on the world's countries (190 of 233 joined). Opened from the catalogue in about 9 s and run in
about 17 s (Chromium, this computer; `tests/open-access-example.browser.mjs`).

**Found by building it, each fixed with a test that failed first:** Study area refused 23 of the 233 countries (an
outline taken as published is now kept as published); PubMed Central gives no ISSN, so the Pan African Medical Journal
counted as two journals (a work with no ISSN takes the one journal's of its name); a project file is imported whole into
local storage, so the 115.7 MB example was refused (its search and outlines now go to the payload store, and a study
area's units with its outline); a count of work-and-country rows was said as works; the join counted polygons where it
meant countries. **Left:** a project file holds each workflow's data inline, so the example is one workflow (TODO).

## Open, for the practitioner

- Which journals to start with: open-access epidemiology journals by reach, above; the list itself is not settled.
- Where the repository lives, and its name. Creating it is asked first.
- How often profiles are reviewed.

## The world's countries from Natural Earth, 2026-12-04

The geoBoundaries world hung Edge when the example's study area was opened (1.75 million vertices). The practitioner
narrowed experiment 52's rule the same day, and the example now maps on Natural Earth's countries at 1:50m: 189 of its
195 author countries join, against 190, and Puerto Rico, Hong Kong, Macao and Sint Maarten join where they did not.
Measured and recorded in [52](52-cacheable-basemaps.md).

## What this does not establish

That a journal's own requirements can be represented at all beyond those an open register already holds. That a
practitioner finds a profile easier than the journal's page. Nothing here has been searched yet; every source named
above is from knowledge. Research asks before downloading any file.
