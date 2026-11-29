/** ONE QUERY, TWO TRANSLATIONS (experiment 232, designed 2026-11-27; the syntaxes read 2026-11-28).
 *
 *  The step's settings are the query: concept blocks, each a term and its synonyms OR'd, the blocks AND'd, terms to
 *  exclude, and filters. Each source gets its own request, shown verbatim before it runs. Pure functions: nothing here
 *  reaches a network, so each translation is pinned by unit tests (tests/literature-query.test.mjs).
 *
 *  Read against each source's own documentation, 2026-11-28:
 *  - OpenAlex, help.openalex.org /api/searching/ and /api/filtering/: `search=` takes AND, OR and NOT in upper case,
 *    parentheses and quoted phrases; a minus sign does NOT exclude. Filters are `filter=a:b,c:d`, the comma an AND.
 *  - Semantic Scholar, graph/v1/swagger.json, GET /paper/search/bulk: `+` AND, `|` OR, `-` negates, quotes make a
 *    phrase, parentheses group; with no operator every term must be present. The relevance search, /paper/search,
 *    supports "No special query syntax", so the bulk endpoint is the one translated to. `openAccessPdf` "does not
 *    accept any values". There is no language filter.
 *
 *  What is the same is not assumed to mean the same: Semantic Scholar's `openAccessPdf` is "a public PDF", OpenAlex's
 *  `open_access.is_oa` an open-access status; each translation says which it applied, and a filter one source lacks is
 *  said to apply to the other only. */

export type LiteratureSource='openalex'|'semantic-scholar'|'europe-pmc';
/** GOOGLE SCHOLAR IS SEARCHED BY A PERSON, NOT BY FIELDWORK (2026-11-28): it has no API and its terms forbid automated
 *  querying, so its translation is a link opened in the browser, and what was found there comes in by DOI. */
export type HandSearchSource='google-scholar'|'global-index-medicus';
export interface ConceptBlock {concept:string; terms:string[]}
export interface LiteratureQuery {
  blocks:ConceptBlock[];
  exclude?:string[];
  years?:{from?:number; to?:number};
  openAccessOnly?:boolean;
  /** ISO 639-1, lower case. Applied by OpenAlex and Europe PMC; Semantic Scholar has no language filter. */
  language?:string;
  /** WHAT IS SEARCHED. Full text wherever a source holds it, by default (the practitioner, 2026-11-28: "yes full text is
   *  better"): Ebola, bats and mining, 2014 to 2024, found 953 works in OpenAlex and 369 in Europe PMC that way against
   *  13 and 3 in titles and abstracts, and five or six of Google Scholar's first ten against one. `title-abstract`
   *  narrows a source that can be narrowed; Semantic Scholar searches titles and abstracts whatever is chosen. */
  scope?:'title-abstract'|'everything';
}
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
export const OPENALEX_SELECT='id,doi,title,publication_year,authorships,primary_location,open_access,language,type,cited_by_count,abstract_inverted_index';
export const EUROPE_PMC_SEARCH='https://www.ebi.ac.uk/europepmc/webservices/rest/search';
export const GLOBAL_INDEX_MEDICUS='https://pesquisa.bvsalud.org/gim/';
export const GOOGLE_SCHOLAR='https://scholar.google.com/scholar';
export const SEMANTIC_SCHOLAR_BULK='https://api.semanticscholar.org/graph/v1/paper/search/bulk';
/** What a saved result needs of each Semantic Scholar paper: its identifiers, metadata and open-access fields. */
export const SEMANTIC_SCHOLAR_FIELDS='paperId,externalIds,title,year,publicationDate,authors,venue,publicationTypes,isOpenAccess,openAccessPdf,citationCount,abstract';

const clean=(term:string)=>term.replace(/["“”]/g,' ').replace(/\s+/g,' ').trim();
/** Every term is literal: quoted when it is more than one word, holds anything but letters and digits, or is one of
 *  the source's operator words, so nothing a person types becomes an operator. */
const literal=(term:string,operatorWord:RegExp)=>/^[\p{L}\p{N}]+$/u.test(term)&&!operatorWord.test(term)?term:`"${term}"`;
const termsOf=(terms:string[])=>[...new Set(terms.map(clean).filter(Boolean))];

/** The query's own refusals, the same for both sources. */
export function checkQuery(q:LiteratureQuery):string|undefined{
  const blocks=q.blocks.filter(b=>termsOf(b.terms).length);
  if(!blocks.length)return 'Add at least one concept with a term.';
  const {from,to}=q.years??{};
  for(const y of [from,to])if(y!==undefined&&!(Number.isInteger(y)&&y>=1000&&y<=9999))return `${y} is not a year.`;
  if(from!==undefined&&to!==undefined&&from>to)return `The years run backwards: ${from} to ${to}.`;
  if(q.language!==undefined&&!/^[a-z]{2,3}$/.test(q.language))return `${q.language} is not a language code such as en or fr.`;
  return undefined;
}
const refuse=(q:LiteratureQuery)=>{const why=checkQuery(q);if(why)throw new Error(why);};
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
  // BOTH TAKE THE SAME SYNTAX: `search.title_and_abstract` accepted this boolean query, tried 2026-11-28.
  const params=new URLSearchParams({[everything?'search':'search.title_and_abstract']:query});
  if(filters.length)params.set('filter',filters.join(','));
  params.set('per_page','100');
  // WHAT A SAVED RESULT NEEDS, AND NO MORE: a full OpenAlex work carries some sixty fields.
  params.set('select',OPENALEX_SELECT);
  return {source:'openalex',query,url:`${OPENALEX_WORKS}?${params}`,notes};
}

export function toSemanticScholar(q:LiteratureQuery):Translation{
  refuse(q);
  const none=/^$/;
  const blocks=q.blocks.map(b=>termsOf(b.terms).map(t=>literal(t,none))).filter(t=>t.length);
  const exclude=termsOf(q.exclude??[]).map(t=>literal(t,none));
  const query=[...blocks.map(b=>group(b,' | ')),...exclude.map(t=>`-${t}`)].join(' + ').replace(/ \+ -/g,' -');
  const params=new URLSearchParams({query,fields:SEMANTIC_SCHOLAR_FIELDS});
  const notes=[q.scope==='title-abstract'?'Searched: titles and abstracts.'
    :'Searched: titles and abstracts only. Semantic Scholar does not search full text, which OpenAlex and Europe PMC do.'];
  const {from,to}=q.years??{};
  if(from!==undefined||to!==undefined)params.set('year',from===to?String(from):`${from??''}-${to??''}`);
  let url=`${SEMANTIC_SCHOLAR_BULK}?${params}`;
  // A FLAG WITH NO VALUE, as the documentation says; URLSearchParams would write `openAccessPdf=`.
  if(q.openAccessOnly){url+='&openAccessPdf';notes.push('Open access: Semantic Scholar holds a public PDF, which is not the same test as OpenAlex\'s open-access status.');}
  if(q.language)notes.push(`Language ${q.language} applied to OpenAlex only: Semantic Scholar has no language filter.`);
  return {source:'semantic-scholar',query,url,notes};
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
  const blocks=q.blocks.map(b=>termsOf(b.terms).map(t=>literal(t,word))).filter(t=>t.length);
  const exclude=termsOf(q.exclude??[]).map(t=>literal(t,word));
  const core=blocks.map(b=>group(b,' OR ')).join(' AND ')+(exclude.length?` NOT ${group(exclude,' OR ')}`:'');
  const everything=q.scope!=='title-abstract';
  const clauses=[everything?`(${core})`:`TITLE_ABS:(${core})`];
  const notes=[everything?'Searched: titles, abstracts and the full text of the open-access papers Europe PMC holds.'
    :'Searched: titles and abstracts.'];
  const {from,to}=q.years??{};
  if(from!==undefined||to!==undefined)clauses.push(`PUB_YEAR:[${from??'*'} TO ${to??'*'}]`);
  if(q.openAccessOnly){clauses.push('OPEN_ACCESS:y');notes.push('Open access: Europe PMC\'s open-access subset.');}
  if(q.language){const codes=LANGUAGE_3[q.language];
    if(codes)clauses.push(`LANG:${codes.length===1?codes[0]:`(${codes.join(' OR ')})`}`);
    else notes.push(`Language ${q.language} not applied in Europe PMC: its three-letter code is not known here.`);}
  const query=clauses.join(' AND ');
  const params=new URLSearchParams({query,format:'json',resultType:'core',pageSize:'100',cursorMark:'*'});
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
  return {source:'global-index-medicus',query,url:`${GLOBAL_INDEX_MEDICUS}?${new URLSearchParams({lang:'en',q:query})}`,notes};
}

export function translate(q:LiteratureQuery,source:LiteratureSource):Translation{
  return source==='openalex'?toOpenAlex(q):source==='europe-pmc'?toEuropePmc(q):toSemanticScholar(q);
}
