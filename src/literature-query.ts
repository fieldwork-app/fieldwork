/** ONE QUERY, TWO TRANSLATIONS (experiment 232, designed 2026-11-27; the syntaxes read 2026-11-28).
 *
 *  The step's settings are the query: concept blocks, each a term and its synonyms OR'd, the blocks AND'd, terms to
 *  exclude, and filters. Each source gets its own request, shown verbatim before it runs. Pure functions: nothing here
 *  reaches a network, so each translation is pinned by unit tests (tests/literature-query.test.mjs).
 *
 *  Read against each source's own documentation, 2026-11-28:
 *  - OpenAlex, help.openalex.org /api/searching/ and /api/filtering/: `search=` takes AND, OR and NOT in upper case,
 *    parentheses and quoted phrases; a minus sign does NOT exclude. Filters are `filter=a:b,c:d`, the comma an AND.
 *  - PubMed Central, NCBI E-utilities, read and tried 2026-11-30 (below). Semantic Scholar's translator was removed
 *    on 2026-11-30 with the source.
 *
 *  What is the same is not assumed to mean the same: each source's open-access test is its own, and each translation
 *  says which it applied; a filter one source lacks is said not to apply there. */

/** THE SOURCES SEARCHED. Semantic Scholar left on 2026-11-30 (the practitioner: "It's not very reliable, let's remove it
 *  from our list of resources"; measured that day, 4 of 12 keyed requests answered). PubMed Central came the same day,
 *  PubMed on 2026-12-07 (0.220). */
export type LiteratureSource='openalex'|'europe-pmc'|'pmc'|'pubmed';
/** NCBI'S TWO, searched through E-utilities alike: the IDs, then their summaries, one key for both. */
export const NCBI_SOURCES=['pmc','pubmed'] as const;
export const isNcbi=(s:string):s is 'pmc'|'pubmed'=>(NCBI_SOURCES as readonly string[]).includes(s);
/** A SOURCE A SEARCH ONCE ASKED: kept searches still name the works Semantic Scholar found, so their record stays true. */
export type RecordedSource=LiteratureSource|'semantic-scholar';
/** GOOGLE SCHOLAR IS SEARCHED BY A PERSON, NOT BY FIELDWORK (2026-11-28): it has no API and its terms forbid automated
 *  querying, so its translation is a link opened in the browser, and what was found there comes in by DOI. */
export type HandSearchSource='google-scholar'|'global-index-medicus'|'scielo'|'lilacs'|'cochrane-library';
/** A CONCEPT: its free-text terms, and the MeSH headings it is indexed under where a person gave them (2026-12-08). */
export interface ConceptBlock {concept:string; terms:string[]; mesh?:string[]}
export interface LiteratureQuery {
  blocks:ConceptBlock[];
  exclude?:string[];
  years?:{from?:number; to?:number};
  openAccessOnly?:boolean;
  /** ISO 639-1, lower case. Applied by OpenAlex, Europe PMC and PubMed Central. */
  language?:string;
  /** WHAT IS SEARCHED. Full text wherever a source holds it, by default (the practitioner, 2026-11-28: "yes full text is
   *  better"): Ebola, bats and mining, 2014 to 2024, found 953 works in OpenAlex and 369 in Europe PMC that way against
   *  13 and 3 in titles and abstracts, and five or six of Google Scholar's first ten against one. `title-abstract`
   *  narrows a source that can be narrowed. */
  scope?:'title-abstract'|'everything';
  /** ONE JOURNAL ONLY, by ISSN: the Cochrane Database of Systematic Reviews (2026-11-30, the practitioner's question). */
  journal?:{issn:string;name:string};
  /** PREPRINTS, medRxiv's among them (2026-11-30): kept unless left out. */
  preprints?:'include'|'exclude';
}
export const COCHRANE={issn:'1469-493X',name:'Cochrane Database of Systematic Reviews'} as const;
export interface Translation {
  source:LiteratureSource|HandSearchSource;
  /** The query string exactly as sent. */
  query:string;
  /** The whole request, as sent. */
  url:string;
  /** What this source did and did not apply, in words. */
  notes:string[];
}

export const OPENALEX_WORKS='https://api.openalex.org/works';
export const OPENALEX_SELECT='id,doi,title,publication_year,authorships,primary_location,locations,open_access,language,type,cited_by_count,abstract_inverted_index';
export const EUROPE_PMC_SEARCH='https://www.ebi.ac.uk/europepmc/webservices/rest/search';
export const GLOBAL_INDEX_MEDICUS='https://pesquisa.bvsalud.org/gim/';
export const GOOGLE_SCHOLAR='https://scholar.google.com/scholar';
export const PMC_SEARCH='https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi';
export const PMC_SUMMARY='https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi';
export const SCIELO_SEARCH='https://search.scielo.org/';
export const LILACS_SEARCH='https://pesquisa.bvsalud.org/portal/';
export const COCHRANE_LIBRARY='https://www.cochranelibrary.com/advanced-search';

const clean=(term:string)=>term.replace(/["“”]/g,' ').replace(/\s+/g,' ').trim();
/** Every term is literal: quoted when it is more than one word, holds anything but letters and digits, or is one of
 *  the source's operator words, so nothing a person types becomes an operator. */
const literal=(term:string,operatorWord:RegExp)=>/^[\p{L}\p{N}]+$/u.test(term)&&!operatorWord.test(term)?term:`"${term}"`;
const termsOf=(terms:string[])=>[...new Set(terms.map(clean).filter(Boolean))];

/** The query's own refusals, the same for both sources. */
export function checkQuery(q:LiteratureQuery):string|undefined{
  const blocks=q.blocks.filter(b=>termsOf(b.terms).length);
  if(!blocks.length)return 'Add at least one concept with a term.';
  // A HEADING WITHOUT A TERM, not any empty block (the review of PR #39): an empty concept has no heading to speak of.
  const headless=q.blocks.find(b=>!termsOf(b.terms).length&&meshOf(b).length);
  if(headless)return `${headless.concept} has a MeSH heading and no free-text term. Give it a term: OpenAlex searches no headings, and works not yet indexed carry none.`;
  const {from,to}=q.years??{};
  for(const y of [from,to])if(y!==undefined&&!(Number.isInteger(y)&&y>=1000&&y<=9999))return `${y} is not a year.`;
  if(from!==undefined&&to!==undefined&&from>to)return `The years run backwards: ${from} to ${to}.`;
  if(q.language!==undefined&&!/^[a-z]{2,3}$/.test(q.language))return `${q.language} is not a language code such as en or fr.`;
  return undefined;
}
const refuse=(q:LiteratureQuery)=>{const why=checkQuery(q);if(why)throw new Error(why);};
/** MESH HEADINGS BESIDE THE FREE TEXT, measured 2026-12-08 on Ebola. PubMed's [mh] found 7,312 works under "Hemorrhagic
 *  Fever, Ebola" (its subheadings included); Europe PMC's MESH: field found 187 and missed a record indexed under it,
 *  while KW: found 7,318, so Europe PMC is asked through KW:, which also holds authors' keywords. */
const meshOf=(b:ConceptBlock)=>[...new Set((b.mesh??[]).map(clean).filter(Boolean))];
const hasMesh=(q:LiteratureQuery)=>q.blocks.some(b=>meshOf(b).length);
const MESH_UNINDEXED='A work not yet indexed, and a preprint, carries no headings: the free-text terms still find it.';
const meshNotApplied=(q:LiteratureQuery,name:string)=>hasMesh(q)?[`MeSH headings not applied: ${name} does not index by them; the free-text terms are searched.`]:[];
const group=(terms:string[],join:string)=>terms.length===1?terms[0]:`(${terms.join(join)})`;

export function toOpenAlex(q:LiteratureQuery):Translation{
  refuse(q);
  const word=/^(AND|OR|NOT)$/;
  const blocks=q.blocks.map(b=>termsOf(b.terms).map(t=>literal(t,word))).filter(t=>t.length);
  const exclude=termsOf(q.exclude??[]).map(t=>literal(t,word));
  const query=blocks.map(b=>group(b,' OR ')).join(' AND ')+(exclude.length?` NOT ${group(exclude,' OR ')}`:'');
  const everything=q.scope!=='title-abstract';
  const filters:string[]=[],notes:string[]=[everything
    ?'Searched: titles, abstracts, full text where OpenAlex holds it, and its keywords.':'Searched: titles and abstracts.'];
  const {from,to}=q.years??{};
  if(from!==undefined)filters.push(`publication_year:>${from-1}`);
  if(to!==undefined)filters.push(`publication_year:<${to+1}`);
  if(q.openAccessOnly){filters.push('open_access.is_oa:true');notes.push('Open access: OpenAlex\'s open-access status.');}
  if(q.language)filters.push(`language:${q.language}`);
  if(q.journal){filters.push(`primary_location.source.issn:${q.journal.issn}`);notes.push(`Only ${q.journal.name}.`);}
  if(q.preprints==='exclude'){filters.push('type:!preprint');notes.push('Preprints left out.');}
  // BOTH TAKE THE SAME SYNTAX: `search.title_and_abstract` accepted this boolean query, tried 2026-11-28.
  const params=new URLSearchParams({[everything?'search':'search.title_and_abstract']:query});
  if(filters.length)params.set('filter',filters.join(','));
  params.set('per_page','200');
  // WHAT A SAVED RESULT NEEDS, AND NO MORE: a full OpenAlex work carries some sixty fields.
  params.set('select',OPENALEX_SELECT);
  notes.push(...meshNotApplied(q,'OpenAlex'));
  return {source:'openalex',query,url:`${OPENALEX_WORKS}?${params}`,notes};
}


/** Google Scholar's own syntax: words side by side must all appear, OR between alternatives, a minus excludes, quotes
 *  make a phrase. It searches the full text it holds and cannot be held to titles and abstracts, has no open-access
 *  filter, and only its years are set in the link. */
export function toGoogleScholar(q:LiteratureQuery):Translation{
  refuse(q);
  const word=/^(OR|AND)$/;
  const blocks=q.blocks.map(b=>termsOf(b.terms).map(t=>literal(t,word))).filter(t=>t.length);
  const exclude=termsOf(q.exclude??[]).map(t=>literal(t,word));
  const query=[...blocks.map(b=>group(b,' OR ')),...exclude.map(t=>`-${t}`)].join(' ');
  const params=new URLSearchParams({q:query,hl:'en'});
  const {from,to}=q.years??{};
  if(from!==undefined)params.set('as_ylo',String(from));
  if(to!==undefined)params.set('as_yhi',String(to));
  const notes=['Run by hand in Google Scholar: Fieldwork does not fetch or save its results.',
    'Searched: whatever Google Scholar holds of each work, often the full text; it cannot be held to titles and abstracts.'];
  if(q.openAccessOnly)notes.push('Open access not applied: Google Scholar has no such filter.');
  if(q.language)notes.push(`Language ${q.language} not applied in Google Scholar.`);
  notes.push(...meshNotApplied(q,'Google Scholar'));
  return {source:'google-scholar',query,url:`${GOOGLE_SCHOLAR}?${params}`,notes};
}

/** EUROPE PMC (tried against its API, 2026-11-28: the search help pages could not be read). Solr syntax: AND, OR, NOT,
 *  parentheses, quoted phrases; filters are clauses of the query. `TITLE_ABS` holds it to titles and abstracts; with no
 *  field it reaches the full text of the open-access papers it holds. Ebola, bats and mining, 2014 to 2024: 369 with no
 *  field, 3 in titles and abstracts. Language is a three-letter code, written both ways where the two differ, since its
 *  records use both (`fre` 342 Ebola records, `fra` 49). */
const LANGUAGE_3:Record<string,string[]>={en:['eng'],fr:['fre','fra'],es:['spa'],pt:['por'],de:['ger','deu'],
  ar:['ara'],zh:['chi','zho'],ru:['rus'],it:['ita'],ja:['jpn'],nl:['dut','nld'],sw:['swa'],id:['ind'],vi:['vie'],
  th:['tha'],ko:['kor'],tr:['tur'],fa:['per','fas'],hi:['hin'],bn:['ben'],ur:['urd'],am:['amh'],ha:['hau'],yo:['yor']};
export function toEuropePmc(q:LiteratureQuery):Translation{
  refuse(q);
  const word=/^(AND|OR|NOT|TO)$/i;
  const blocks=q.blocks.map(b=>[...termsOf(b.terms).map(t=>literal(t,word)),...meshOf(b).map(h=>`KW:"${h}"`)]).filter(t=>t.length);
  const exclude=termsOf(q.exclude??[]).map(t=>literal(t,word));
  const core=blocks.map(b=>group(b,' OR ')).join(' AND ')+(exclude.length?` NOT ${group(exclude,' OR ')}`:'');
  const everything=q.scope!=='title-abstract';
  // HELD TO TITLES AND ABSTRACTS, a heading stays a heading: each term is put in TITLE_ABS, each KW: clause beside it.
  const tiabCore=q.blocks.map(b=>[...termsOf(b.terms).map(t=>`TITLE_ABS:${literal(t,word)}`),...meshOf(b).map(h=>`KW:"${h}"`)]).filter(t=>t.length)
    .map(b=>group(b,' OR ')).join(' AND ')+(exclude.length?` NOT ${group(exclude.map(t=>`TITLE_ABS:${t}`),' OR ')}`:'');
  const clauses=[everything?`(${core})`:hasMesh(q)?`(${tiabCore})`:`TITLE_ABS:(${core})`];
  const notes=[everything?'Searched: titles, abstracts and the full text of the open-access papers Europe PMC holds.'
    :'Searched: titles and abstracts.'];
  if(hasMesh(q))notes.push('MeSH headings searched as keywords (KW:), beside the free text; KW: also holds authors\' keywords.',MESH_UNINDEXED);
  const {from,to}=q.years??{};
  if(from!==undefined||to!==undefined)clauses.push(`PUB_YEAR:[${from??'*'} TO ${to??'*'}]`);
  if(q.openAccessOnly){clauses.push('OPEN_ACCESS:y');notes.push('Open access: Europe PMC\'s open-access subset.');}
  if(q.language){const codes=LANGUAGE_3[q.language];
    if(codes)clauses.push(`LANG:${codes.length===1?codes[0]:`(${codes.join(' OR ')})`}`);
    else notes.push(`Language ${q.language} not applied in Europe PMC: its three-letter code is not known here.`);}
  if(q.journal){clauses.push(`ISSN:"${q.journal.issn}"`);notes.push(`Only ${q.journal.name}.`);}
  // MEDRXIV THROUGH EUROPE PMC (2026-11-30): medRxiv's own API has no keyword search (measured: 404); Europe PMC holds its
  // preprints with bioRxiv's and others', and searches them unless they are left out.
  if(q.preprints==='exclude')notes.push('Preprints left out.');
  else notes.push('Preprints included: medRxiv, bioRxiv and others Europe PMC holds.');
  const query=clauses.join(' AND ')+(q.preprints==='exclude'?' NOT SRC:PPR':'');
  const params=new URLSearchParams({query,format:'json',resultType:'core',pageSize:'1000',cursorMark:'*'});
  return {source:'europe-pmc',query,url:`${EUROPE_PMC_SEARCH}?${params}`,notes};
}

/** GLOBAL INDEX MEDICUS (WHO and BIREME; read 2026-11-28). The literature of low- and middle-income countries, from the
 *  five regional indexes. No public API is documented (its API host answered 401), so, like Google Scholar, a link a
 *  person opens. Its portal took AND, OR, quoted phrases and parentheses; its default search is titles, abstracts and
 *  subject headings. Some records show an abstract "Created by AI", with the author's own behind a link. */
export function toGlobalIndexMedicus(q:LiteratureQuery):Translation{
  refuse(q);
  const word=/^(AND|OR|NOT)$/i;
  const blocks=q.blocks.map(b=>termsOf(b.terms).map(t=>literal(t,word))).filter(t=>t.length);
  const exclude=termsOf(q.exclude??[]).map(t=>literal(t,word));
  const query=blocks.map(b=>group(b,' OR ')).join(' AND ')+(exclude.length?` AND NOT ${group(exclude,' OR ')}`:'');
  const notes=['Run by hand in Global Index Medicus: Fieldwork does not fetch or save its results.',
    'Searched: titles, abstracts and subject headings.',
    'Some abstracts there are marked "Created by AI"; appraise on the author\'s original, behind "show original abstract".'];
  const {from,to}=q.years??{};
  if(from!==undefined||to!==undefined)notes.push('Years not set in the link: choose them with its Year range filter.');
  if(q.openAccessOnly)notes.push('Open access not set in the link: its Full text filter is the nearest.');
  if(q.language)notes.push(`Language ${q.language} not set in the link: choose it with its Language filter.`);
  notes.push(...meshNotApplied(q,'this link'));
  return {source:'global-index-medicus',query,url:`${GLOBAL_INDEX_MEDICUS}?${new URLSearchParams({lang:'en',q:query})}`,notes};
}

/** PUBMED CENTRAL, THROUGH NCBI'S E-UTILITIES (measured 2026-11-30: 5 of 5 answers readable from a page, no key).
 *  Entrez syntax: AND, OR, NOT, quoted phrases, [tiab] for titles and abstracts, [pdat] for years, filters by name.
 *  Entrez maps a term to MeSH by itself, "Ebola" to the heading for Ebola haemorrhagic fever as well, so its own reading
 *  of the query is what it searched, and the search keeps it. Two requests: the IDs, then their summaries. */
const LANGUAGE_NAME:Record<string,string>={en:'english',fr:'french',es:'spanish',pt:'portuguese',de:'german',ar:'arabic',
  zh:'chinese',ru:'russian',it:'italian',ja:'japanese',nl:'dutch',sw:'swahili',id:'indonesian',vi:'vietnamese',th:'thai',ko:'korean'};
export function toPmc(q:LiteratureQuery):Translation{return toNcbi(q,'pmc');}
/** PUBMED, THROUGH THE SAME E-UTILITIES (measured 2026-12-07): citations and abstracts, no full text, so "everything" is
 *  PubMed's own fields. Three of PubMed Central's filters are spelled differently there, each checked against what
 *  PubMed said it searched: the open-access subset is "pubmed pmc open access"[filter], a journal by ISSN is [is]
 *  ([issn] searched all fields), a preprint is a publication type. */
export function toPubmed(q:LiteratureQuery):Translation{return toNcbi(q,'pubmed');}
function toNcbi(q:LiteratureQuery,db:'pmc'|'pubmed'):Translation{
  refuse(q);
  const name=db==='pmc'?'PubMed Central':'PubMed';
  const word=/^(AND|OR|NOT)$/i;
  const tiab=q.scope==='title-abstract';
  const term=(t:string)=>`${literal(t,word)}${tiab?'[tiab]':''}`;
  const blocks=q.blocks.map(b=>[...termsOf(b.terms).map(term),...meshOf(b).map(h=>`"${h}"[mh]`)]).filter(t=>t.length);
  const exclude=termsOf(q.exclude??[]).map(term);
  const clauses=[blocks.map(b=>group(b,' OR ')).join(' AND ')+(exclude.length?` NOT ${group(exclude,' OR ')}`:'')];
  const notes=[tiab?'Searched: titles and abstracts.':db==='pmc'?'Searched: the full text of every article PubMed Central holds.'
    :'Searched: every field of the citation, its abstract and subject headings; PubMed holds no full text.',
    `${name} maps a term to its MeSH heading as well; what it searched is kept with the search.`];
  if(hasMesh(q))notes.push(`MeSH headings searched as [mh], beside the free text: each heading with the headings under it.`,MESH_UNINDEXED);
  const {from,to}=q.years??{};
  if(from!==undefined||to!==undefined)clauses.push(`${from??1000}:${to??3000}[pdat]`);
  if(q.openAccessOnly){clauses.push(db==='pmc'?'"open access"[filter]':'"pubmed pmc open access"[filter]');
    notes.push(db==='pmc'?'Open access: PubMed Central\'s open-access subset.':'Open access: works in PubMed Central\'s open-access subset.');}
  if(q.language){const lang=LANGUAGE_NAME[q.language];
    if(lang)clauses.push(`${lang}[la]`);else notes.push(`Language ${q.language} not applied in ${name}.`);}
  if(q.journal){clauses.push(`"${q.journal.issn}"[${db==='pmc'?'issn':'is'}]`);notes.push(`Only ${q.journal.name}.`);}
  let query=clauses.map((c,i)=>i===0&&clauses.length>1&&/ OR | NOT /.test(c)?`(${c})`:c).join(' AND ');
  if(q.preprints==='exclude'){query+=db==='pmc'?' NOT preprint[filter]':' NOT preprint[pt]';notes.push('Preprints left out.');}
  const params=new URLSearchParams({db,term:query,retmode:'json',retmax:'10000',tool:'fieldwork'});
  return {source:db,query,url:`${PMC_SEARCH}?${params}`,notes};
}
/** The summaries of the IDs an E-utilities search found: the second of its two requests. */
export const ncbiSummaryUrl=(db:'pmc'|'pubmed',ids:string[])=>`${PMC_SUMMARY}?${new URLSearchParams({db,id:ids.join(','),retmode:'json',tool:'fieldwork'})}`;
export const pmcSummaryUrl=(ids:string[])=>ncbiSummaryUrl('pmc',ids);

/** SCIELO, LILACS AND THE COCHRANE LIBRARY, BY HAND (measured 2026-11-30): SciELO's and the Virtual Health Library's
 *  searches answer an automated request with a security check, and the Cochrane Library refused one (419); none can be
 *  searched from a page. Links a person opens, as Google Scholar and Global Index Medicus are; what is found there comes
 *  in by DOI. */
export function toHandSearch(q:LiteratureQuery,source:'scielo'|'lilacs'|'cochrane-library'):Translation{
  refuse(q);
  const word=/^(AND|OR|NOT)$/i;
  const blocks=q.blocks.map(b=>termsOf(b.terms).map(t=>literal(t,word))).filter(t=>t.length);
  const exclude=termsOf(q.exclude??[]).map(t=>literal(t,word));
  const query=blocks.map(b=>group(b,' OR ')).join(' AND ')+(exclude.length?` AND NOT ${group(exclude,' OR ')}`:'');
  const name={scielo:'SciELO',lilacs:'LILACS','cochrane-library':'the Cochrane Library'}[source];
  const notes=[`Run by hand in ${name}: Fieldwork does not fetch or save its results.`];
  if(q.years||q.openAccessOnly||q.language)notes.push('Years, open access and language are set with its own filters, not in the link.');
  const url=source==='scielo'?`${SCIELO_SEARCH}?${new URLSearchParams({q:query,lang:'en'})}`
    :source==='lilacs'?`${LILACS_SEARCH}?${new URLSearchParams({lang:'en',q:query,'filter[db][]':'LILACS'})}`
    :COCHRANE_LIBRARY;
  if(source==='cochrane-library')notes.push('The link opens its advanced search; paste the query there.');
  notes.push(...meshNotApplied(q,name));
  return {source,query,url,notes};
}

export function translate(q:LiteratureQuery,source:LiteratureSource):Translation{
  return source==='openalex'?toOpenAlex(q):source==='europe-pmc'?toEuropePmc(q):source==='pubmed'?toPubmed(q):toPmc(q);
}
