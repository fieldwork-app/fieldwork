# Open science inventory

_Created 2026-11-16 · Updated 2026-12-11_

A running list of the open science features a Fieldwork project needs, and where each stands. The practitioner,
2026-11-16: *"So by now we have begun to address a few Open Science items - ORCID, ROR. We can keep a running
inventory of the Open Science features needed."* Update a row whenever its feature is touched, with the date.

**Status:** **Built** works in the application today; **Partial** exists but does not yet reach the person or the
output; **Not built**; **Policy** is a rule the project keeps rather than a feature.

## People and organisations

| Item | Standard | Status | Where it stands | Evidence |
| --- | --- | --- | --- | --- |
| A person's identifier | ORCID iD | **Built** | In the identity file, checked by its check digit, looked up on ORCID on request. Signed into each note version and, by **This is me**, into the person's project membership. **Not** on the publication's byline yet | `src/identity-file.ts`, [218](../experiments/218-an-identity-you-carry.md), [150](../experiments/150-can-several-authors-collaborate-in-a-project-repository.md) |
| An organisation's identifier | ROR ID | **Built** 2026-11-16 | Affiliations in the identity file, found on ROR by name or checked by checksum, signed into the membership. The publication's affiliations are still typed text | `src/affiliations-ui.ts`, [150](../experiments/150-can-several-authors-collaborate-in-a-project-repository.md) |
| Who is in a project, and in what role | W3C ORG (`org:Membership`) | **Built** 2026-11-16 | Project roles (lead author, co-author, reviewer) in `project.json`, mapped to GitHub repository roles | `fw:ProjectMembership`, `src/project-roles.ts` |
| Who did what | NISO CRediT | **Partial** | `src/contributions.ts` proposes roles from the record and lists the ones it cannot evidence. Nothing in the application imports it, so nobody sees it | `src/contributions.ts` |
| That a note is its author's | Signature with the author's key, key published on GitHub | **Built** | Each version of an authored note signed and checked offline | [218](../experiments/218-an-identity-you-carry.md) |
| Byline and affiliations drawn from the members | ORCID, ROR | **Not built** | The publication's authors and affiliations are typed | `src/publication.ts` |

## The work and its record

| Item | Standard | Status | Where it stands | Evidence |
| --- | --- | --- | --- | --- |
| A project as a repository | git, one file per workflow | **Built** | `fieldwork-project-template`; Save to the repository as one commit; Get the latest; Load the project | [150](../experiments/150-can-several-authors-collaborate-in-a-project-repository.md) |
| Every step's provenance | W3C PROV-O | **Built** | Run receipts and evidence for each run of a step | `docs/audits/ontology-audit.md` |
| Independent recomputation | Validation Lab | **Partial** | 31 of 42 computing widgets checked; 3 checks disagree at 0.200.0 and the published lab stops at check 25 (audit of 2026-11-26) | [validation](validation.md), [lab audit](validation-lab-audit.md) |
| The vocabulary, published | OWL, SHACL | **Built** | Read-only view at digital-twin-ph.github.io/fieldwork-ontology | `ontology/` |
| What each column means | Data dictionaries, column metadata | **Built** | Described by the practitioner; source metadata pre-fills | [211](../experiments/211-the-measurement-scale-of-a-column.md) |
| Worked examples as their own repositories | Pinned by digest | **Built** | Eighteen example repositories, each with its terms (the sixteenth, the DRC Ebola literature, 2026-12-06; the seventeenth, Vega-Lite's gallery from the worked examples, 2026-12-06, 27 gallery examples and 37 on 2026-12-09, each workflow keeping its example's terms; street networks widened to routes over water, 2026-12-06; the eighteenth, ozone and deaths in London 2002–2006, 2026-12-09, the authors' published data and model) | `widgets/examples.json` |
| Sources cited by DOI | DOI | **Built** | Citations keep a DOI and are matched by it | `src/references.ts` |
| A term linked to a published vocabulary | Wikidata QID, linked data | **Built** 2026-11-24 | **Map a column’s terms to a vocabulary**: each term carries the entity a person judged it to name, asserted so an outside reader can resolve it. Until this, every term meant something only inside the workflow that held it. One vocabulary so far; since 2026-12-09 each entity's MeSH heading, as Wikidata records it, can be added beside it and searched in PubMed, PubMed Central and Europe PMC | `src/vocabulary-map.ts`, [232](../experiments/232-terms-looked-up-and-appraised.md) |
| Literature found for a term, and appraised | OpenAlex, Semantic Scholar; PRISMA-S; W3C PROV-O | **Not built** (decided 2026-11-27) | **Find literature for each term**, a widget of its own beside Map to a vocabulary. **A reproducible search:** one query (concept blocks of synonyms, a NOT block, filters) translated for each source, both strings shown verbatim and kept; the result saved with the step by digest, so a run reads it rather than searching again; **Search again** keeps every earlier result. **Timestamped and attributed:** each search's start and end in UTC, and the person who ran it from their open identity; each include or exclude with its reason, its time and who made it. **Provenance, tracked in the ontology:** the query as a `prov:Plan`, each search an activity, the result an entity, the appraisal an activity of the person; the method reported as PRISMA-S counts. Each work's open-access status in the dialog where it is judged | [232](../experiments/232-terms-looked-up-and-appraised.md) |
| Data availability statement | Journal practice | **Built** | A part of the publication the author writes | `src/publication.ts` |
| Decisions recorded in the open | GitHub Discussions | **Partial** | Discussions listed and posted from the project. A decision does not come back into the project | [150](../experiments/150-can-several-authors-collaborate-in-a-project-repository.md) |

## Licences, citation and persistence

| Item | Standard | Status | Where it stands | Evidence |
| --- | --- | --- | --- | --- |
| A licence for a project | SPDX identifier | **Not built** | The template carries none on purpose; Fieldwork asks for none. Until one is added, a repository is all rights reserved | template README |
| Terms of third-party data | NOTICE file | **Partial** | Recorded per worked example; a user's project has the template's empty `NOTICE.txt` and no prompt | `widgets/examples.json` |
| A project's persistent identifier | DOI through DataCite, by Zenodo deposit | **Not built** | The Zenodo community exists; a deposit is the practitioner's to approve. Use case recorded 2026-12-12, unbatched: a collaborative project's GitHub repository deposited at a release (TODO item 27) | zenodo.org/communities/fieldwork |
| How to cite a project | `CITATION.cff` | **Not built** | Neither a project repository nor Fieldwork itself carries one | — |
| Fieldwork's own licence | Apache 2.0 | **Built** | `LICENSE` at the repository root | `LICENSE` |
| Open copies of evidence | — | **Policy** | Closed papers are not cited where an open copy exists; the gap is stated otherwise. **Find literature for each term** would make this checkable rather than remembered: OpenAlex states `is_oa` and `oa_status` per work, so the status would sit beside each item at the moment of judgement | [232](../experiments/232-terms-looked-up-and-appraised.md) |

## Not yet considered

Listed so a gap is not mistaken for a decision: registering a protocol before the analysis (for example on OSF), a
FAIR assessment of a published project, and how a project cites the version of Fieldwork that ran it.
