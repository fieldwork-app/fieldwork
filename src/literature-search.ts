/** FIND LITERATURE FOR EACH TERM: the search, what it keeps, and the table a run makes of it (experiment 232).
 *
 *  A SEARCH IS AN ACT, NOT A COMPUTATION. A person searches, in Configure…, at a time; what came back is kept with
 *  the step, by digest, with who searched and when. A run reads what was kept and never searches, so a workflow
 *  reproduces what was found that day rather than what the sources hold now, and the receipt says which day.
 *
 *  WHAT A RESULT IS NOT. A work found matched the words; it is not evidence for the question. On the search this was
 *  designed against, the first result in two sources was about data mining and the mining industry, not exposure in a
 *  mine. Judging each work, with a reason, is the appraisal, which is the next slice and not here.
 *
 *  Nothing here reaches a network itself: `fetchJson` is given, so tests answer from recorded responses and the one
 *  place that sends a key is the caller's. */
import type {DataTable} from './data-table.js';
import type {Receipt} from './results.js';
import type {WorkflowNode} from './types.js';
import {checkQuery,translate,type ConceptBlock,type LiteratureQuery,type LiteratureSource} from './literature-query.js';

export const SEARCHED_SOURCES:readonly LiteratureSource[]=['openalex','europe-pmc','semantic-scholar'];
import {SOURCE_NAMES} from './literature-sources.js';
export {SOURCE_NAMES};

/** One work as kept: enough to cite it, find it again and judge it, from whichever sources found it. */
export interface Work {
  /** The DOI, lower case, where any source gave one; otherwise the first source's own identifier. */
  key:string;
  doi?:string;
  title:string;
  year?:number;
  /** The first three authors as written by the source, then how many more. */
  authors:string;
  venue?:string;
  citedBy?:number;
  openAccess?:boolean;
  /** Each source's own words for it: OpenAlex's status (gold, green...), Europe PMC's licence, Semantic Scholar's PDF. */
  openAccessDetail?:string;
  abstract?:string;
  ids:{openalex?:string;pmid?:string;pmcid?:string;semanticScholar?:string};
  foundIn:LiteratureSource[];
}
/** One source, in one search. A refusal or failure is kept and named, never counted as nothing found. */
export interface SourceSearch {
  source:LiteratureSource;
  /** The request as sent, without any key: keys travel in headers. */
  request:string;
  startedAt:string;
  endedAt:string;
  outcome:'answered'|'refused'|'failed';
  message?:string;
  /** What the source said it held. */
  reported?:number;
  /** How many it returned, which is the first page. */
  received:number;
  notes:string[];
}
export interface LiteratureSearchRun {
  id:string;
  query:LiteratureQuery;
  /** Who searched, from their open identity. Required: a search is a person's act (2026-11-28). */
  by:{name:string;id?:string};
  startedAt:string;
  endedAt:string;
  sources:SourceSearch[];
  works:Work[];
}
/** Every search kept, oldest first; a run reads the last. `items`, so the store keys it as it keys a catalog search. */
export interface LiteratureHistory {items:LiteratureSearchRun[]}

const text=(v:unknown)=>typeof v==='string'?v.trim():'';
const num=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)?v:typeof v==='string'&&/^\d+$/.test(v)?Number(v):undefined;
export const normalDoi=(doi:unknown):string|undefined=>{
  const d=text(doi).toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//,'').replace(/^doi:/,'');
  return /^10\.\S+\/\S+$/.test(d)?d:undefined;
};
const authorLine=(names:string[])=>names.length<=3?names.join(', '):`${names.slice(0,3).join(', ')} and ${names.length-3} more`;

/** THE QUERY FROM THE TERMS TABLE: one concept block per distinct value of the concept column, in the order the table
 *  first names it, holding that concept's terms. A blank concept or term is left out. */
export function termsQuery(table:DataTable,conceptColumn:string,termColumn:string):ConceptBlock[]{
  const columns=[...table.keys,table.valueField];
  for(const c of [conceptColumn,termColumn])
    if(!columns.includes(c))throw new Error(`The terms table has no "${c}" column. Its columns are ${columns.join(', ')}.`);
  const read=(row:DataTable['rows'][number],c:string)=>c===table.valueField&&!table.keys.includes(c)?String(row.value??''):String(row.key[c]??'');
  const blocks=new Map<string,string[]>();
  for(const row of table.rows){
    const concept=read(row,conceptColumn).trim(),term=read(row,termColumn).trim();
    if(!concept||!term)continue;
    const terms=blocks.get(concept)??[];
    if(!terms.includes(term))terms.push(term);
    blocks.set(concept,terms);
  }
  return [...blocks].map(([concept,terms])=>({concept,terms}));
}

function invertedAbstract(index:unknown):string|undefined{
  if(!index||typeof index!=='object')return undefined;
  const words:string[]=[];
  for(const [word,positions] of Object.entries(index as Record<string,number[]>))
    for(const p of positions??[])if(Number.isInteger(p)&&p>=0&&p<20000)words[p]=word;
  const joined=words.filter(Boolean).join(' ').trim();
  return joined||undefined;
}

/** EACH SOURCE'S ANSWER, READ INTO WORKS. Each reader takes the source's own JSON as it arrives. */
export function readOpenAlex(body:unknown):{reported?:number;works:Work[]}{
  const b=body as {meta?:{count?:number};results?:Record<string,unknown>[]};
  const works=(b?.results??[]).map(r=>{
    const doi=normalDoi(r.doi),id=text(r.id).replace('https://openalex.org/','');
    const oa=(r.open_access??{}) as {is_oa?:boolean;oa_status?:string};
    const names=((r.authorships??[]) as {author?:{display_name?:string}}[]).map(a=>text(a.author?.display_name)).filter(Boolean);
    const venue=text(((r.primary_location??{}) as {source?:{display_name?:string}|null}).source?.display_name);
    return {key:doi??`openalex:${id}`,...(doi?{doi}:{}),title:text(r.title)||'(no title)',
      ...(num(r.publication_year)!==undefined?{year:num(r.publication_year)}:{}),authors:authorLine(names),
      ...(venue?{venue}:{}),...(num(r.cited_by_count)!==undefined?{citedBy:num(r.cited_by_count)}:{}),
      ...(typeof oa.is_oa==='boolean'?{openAccess:oa.is_oa}:{}),...(oa.oa_status?{openAccessDetail:`OpenAlex: ${oa.oa_status}`}:{}),
      ...(invertedAbstract(r.abstract_inverted_index)?{abstract:invertedAbstract(r.abstract_inverted_index)}:{}),
      ids:{openalex:id},foundIn:['openalex' as const]} satisfies Work;
  });
  return {...(num(b?.meta?.count)!==undefined?{reported:num(b?.meta?.count)}:{}),works};
}
export function readEuropePmc(body:unknown):{reported?:number;works:Work[]}{
  const b=body as {hitCount?:number;resultList?:{result?:Record<string,unknown>[]}};
  const works=(b?.resultList?.result??[]).map(r=>{
    const doi=normalDoi(r.doi),id=text(r.id),source=text(r.source);
    const authors=((r.authorList as {author?:{fullName?:string}[]}|undefined)?.author??[]).map(a=>text(a.fullName)).filter(Boolean);
    const journal=text(((r.journalInfo??{}) as {journal?:{title?:string}}).journal?.title);
    const oa=text(r.isOpenAccess);
    return {key:doi??`europe-pmc:${source}:${id}`,...(doi?{doi}:{}),title:text(r.title).replace(/\.$/,'')||'(no title)',
      ...(num(r.pubYear)!==undefined?{year:num(r.pubYear)}:{}),
      authors:authors.length?authorLine(authors):text(r.authorString).replace(/\.$/,''),
      ...(journal?{venue:journal}:{}),...(num(r.citedByCount)!==undefined?{citedBy:num(r.citedByCount)}:{}),
      ...(oa?{openAccess:oa==='Y'}:{}),...(text(r.license)?{openAccessDetail:`Europe PMC: ${text(r.license)}`}:{}),
      ...(text(r.abstractText)?{abstract:text(r.abstractText).replace(/<[^>]+>/g,'')}:{}),
      ids:{...(text(r.pmid)?{pmid:text(r.pmid)}:{}),...(text(r.pmcid)?{pmcid:text(r.pmcid)}:{})},foundIn:['europe-pmc' as const]} satisfies Work;
  });
  return {...(num(b?.hitCount)!==undefined?{reported:num(b?.hitCount)}:{}),works};
}
export function readSemanticScholar(body:unknown):{reported?:number;works:Work[]}{
  const b=body as {total?:number;data?:Record<string,unknown>[]};
  const works=(b?.data??[]).map(r=>{
    const ext=(r.externalIds??{}) as {DOI?:string;PubMed?:string;PubMedCentral?:string};
    const doi=normalDoi(ext.DOI),id=text(r.paperId);
    const names=((r.authors??[]) as {name?:string}[]).map(a=>text(a.name)).filter(Boolean);
    const pdf=text(((r.openAccessPdf??{}) as {url?:string}).url);
    return {key:doi??`semantic-scholar:${id}`,...(doi?{doi}:{}),title:text(r.title)||'(no title)',
      ...(num(r.year)!==undefined?{year:num(r.year)}:{}),authors:authorLine(names),
      ...(text(r.venue)?{venue:text(r.venue)}:{}),...(num(r.citationCount)!==undefined?{citedBy:num(r.citationCount)}:{}),
      ...(typeof r.isOpenAccess==='boolean'?{openAccess:r.isOpenAccess}:{}),
      ...(pdf?{openAccessDetail:'Semantic Scholar: a public PDF'}:{}),
      ...(text(r.abstract)?{abstract:text(r.abstract)}:{}),
      ids:{semanticScholar:id,...(ext.PubMed?{pmid:String(ext.PubMed)}:{}),...(ext.PubMedCentral?{pmcid:`PMC${ext.PubMedCentral}`}:{})},
      foundIn:['semantic-scholar' as const]} satisfies Work;
  });
  return {...(num(b?.total)!==undefined?{reported:num(b?.total)}:{}),works};
}
/** WHAT EACH SOURCE'S ANSWER LOOKS LIKE (PR #12 review, 2026-11-29). A 200 carrying a page of HTML, or nothing, was read
 *  as an answer holding no works, and recorded as "answered": that is not evidence that the source found nothing. A
 *  valid answer with no works keeps its envelope, so it still counts as one. */
const ANSWERS:Record<LiteratureSource,(body:unknown)=>boolean>={
  openalex:b=>Array.isArray((b as {results?:unknown})?.results),
  'europe-pmc':b=>num((b as {hitCount?:unknown})?.hitCount)!==undefined,
  'semantic-scholar':b=>num((b as {total?:unknown})?.total)!==undefined,
};
const READERS:Record<LiteratureSource,(body:unknown)=>{reported?:number;works:Work[]}>=
  {openalex:readOpenAlex,'europe-pmc':readEuropePmc,'semantic-scholar':readSemanticScholar};

/** ONE WORK PER DOI, found by however many sources. A work with no DOI cannot be matched and is kept once per source
 *  that found it, which the receipt counts. The first source's fields are kept; later ones fill what it lacked. */
export function mergeWorks(lists:Work[][]):Work[]{
  const byKey=new Map<string,Work>();
  for(const list of lists)for(const w of list){
    const held=byKey.get(w.key);
    if(!held){byKey.set(w.key,structuredClone(w));continue;}
    for(const field of ['year','venue','citedBy','openAccess','abstract'] as const)
      if(held[field]===undefined&&w[field]!==undefined)(held as unknown as Record<string,unknown>)[field]=w[field];
    if(w.openAccessDetail&&!held.openAccessDetail?.includes(w.openAccessDetail))
      held.openAccessDetail=[held.openAccessDetail,w.openAccessDetail].filter(Boolean).join('; ');
    held.ids={...w.ids,...held.ids};
    for(const s of w.foundIn)if(!held.foundIn.includes(s))held.foundIn.push(s);
  }
  return [...byKey.values()];
}

export interface Answer {status:number;body:unknown;retryAfter?:number}
export interface SearchOptions {
  query:LiteratureQuery;
  sources:readonly LiteratureSource[];
  /** Who is searching. A search with no identity is refused before anything is sent. */
  by:{name:string;id?:string}|undefined;
  /** Sends one request with the headers given. The caller adds nothing; keys arrive in `headers`. */
  fetchJson:(url:string,headers:Record<string,string>)=>Promise<Answer>;
  keys?:Partial<Record<LiteratureSource,string>>;
  now?:()=>Date;
  /** Waits before a retry. Given, so tests do not wait. */
  wait?:(ms:number)=>Promise<void>;
  id?:string;
}

/** THE KEY, IN THE HEADER EACH SOURCE TAKES: both allowed a browser to send it (preflight read 2026-11-28), so it
 *  never travels in an address. Europe PMC takes none. */
export function keyHeaders(source:LiteratureSource,key:string|undefined):Record<string,string>{
  if(!key)return {};
  if(source==='openalex')return {Authorization:`Bearer ${key}`};
  if(source==='semantic-scholar')return {'x-api-key':key};
  return {};
}

/** SEMANTIC SCHOLAR'S REFUSALS ARE WAITED OUT, LONGER EACH TIME, as its key's terms promise on the holder's behalf:
 *  "I will apply exponential backoff". Three tries after the first, then the refusal is named. A request a page could not
 *  read is one of these refusals, from Semantic Scholar. OpenAlex's 429 is a
 *  day's allowance spent, which waiting a second does not cure, so it is named at once. */
const RETRIES=3;
async function ask(source:LiteratureSource,url:string,opts:SearchOptions):Promise<Answer>{
  const headers=keyHeaders(source,opts.keys?.[source]);
  const wait=opts.wait??(ms=>new Promise(r=>setTimeout(r,ms)));
  // A PAGE NEVER SEES SEMANTIC SCHOLAR'S 429 (measured 2026-11-29): it comes without the header a browser needs, so it
  // arrives as a failed request. From Semantic Scholar a failed request is waited out as a 429 is; the last failure is
  // thrown as it came, so it is still named if every try fails. Measured the same day with the practitioner's own key,
  // two requests two seconds apart: 429, 429, then 200.
  let failure:unknown;
  const once=async():Promise<Answer|undefined>=>{
    if(source!=='semantic-scholar')return opts.fetchJson(url,headers);
    try{failure=undefined;return await opts.fetchJson(url,headers);}catch(error){failure=error;return undefined;}};
  let answer=await once();
  for(let attempt=1;(answer===undefined||answer.status===429)&&source==='semantic-scholar'&&attempt<=RETRIES;attempt++){
    await wait(Math.max((answer?.retryAfter??0)*1000,1000*2**(attempt-1)));
    answer=await once();
  }
  if(answer===undefined)throw failure;
  return answer;
}
function refusal(source:LiteratureSource,status:number,keyed:boolean):string{
  const name=SOURCE_NAMES[source];
  if(status===429)return source==='openalex'
    ?`${name} says this day's allowance is used up. It starts again at midnight UTC${keyed?'':'; a key in Credentials gives ten times as much'}.`
    :`${name} refused after waiting ${RETRIES} times, longer each time${keyed?'':': without a key, everyone without one shares a single allowance'}.`;
  if(status===401||status===403)return keyed
    ?`${name} refused the key (${status}). It may have expired or been replaced; see the Credentials manual.`
    :`${name} refused the request (${status}).`;
  return `${name} answered ${status}.`;
}

/** ONE SEARCH, ACROSS THE SOURCES CHOSEN, KEPT WHATEVER EACH ONE ANSWERED. */
export async function searchLiterature(opts:SearchOptions):Promise<LiteratureSearchRun>{
  if(!opts.by?.name?.trim())throw new Error('Open your identity before searching: a search is recorded as yours.');
  const why=checkQuery(opts.query);if(why)throw new Error(why);
  if(!opts.sources.length)throw new Error('Choose at least one source to search.');
  const now=opts.now??(()=>new Date());
  const startedAt=now().toISOString();
  const sources:SourceSearch[]=[],lists:Work[][]=[];
  for(const source of opts.sources){
    const t=translate(opts.query,source);
    const began=now().toISOString();
    try{
      const answer=await ask(source,t.url,opts);
      if(answer.status<200||answer.status>=300){
        sources.push({source,request:t.url,startedAt:began,endedAt:now().toISOString(),outcome:'refused',
          message:refusal(source,answer.status,!!opts.keys?.[source]),received:0,notes:t.notes});
        continue;
      }
      if(!ANSWERS[source](answer.body)){
        sources.push({source,request:t.url,startedAt:began,endedAt:now().toISOString(),outcome:'failed',
          message:`${SOURCE_NAMES[source]} answered with something that is not a list of works, so nothing is known about what it holds.`,
          received:0,notes:t.notes});
        continue;
      }
      const read=READERS[source](answer.body);
      lists.push(read.works);
      sources.push({source,request:t.url,startedAt:began,endedAt:now().toISOString(),outcome:'answered',
        ...(read.reported!==undefined?{reported:read.reported}:{}),received:read.works.length,notes:t.notes});
    }catch(error){
      sources.push({source,request:t.url,startedAt:began,endedAt:now().toISOString(),outcome:'failed',
        message:`${SOURCE_NAMES[source]} could not be reached: ${error instanceof Error?error.message:String(error)}`
          // SEMANTIC SCHOLAR'S REFUSALS ARE UNREADABLE FROM A PAGE (measured 2026-11-29): a refused key (403) and too many
          // requests (429) both come without the header a browser needs, so either arrives here as a failed request.
          +(source==='semantic-scholar'?'. From a page this is most often Semantic Scholar refusing, not an outage: either '
            +'its key or too many requests. Press Check beside its key in Credentials to see whether it answers now.':''),received:0,notes:t.notes});
    }
  }
  return {id:opts.id??`search-${startedAt.replace(/[^0-9]/g,'').slice(0,14)}`,query:structuredClone(opts.query),
    by:{name:opts.by.name.trim(),...(opts.by.id?{id:opts.by.id}:{})},startedAt,endedAt:now().toISOString(),sources,works:mergeWorks(lists)};
}

/** THE COLUMNS OF THE TABLE A RUN MAKES, one row per work. The citation count is the value, since a table holds one
 *  number per row; everything else is a column of text. */
export const WORK_COLUMNS=['work','title','authors','year','venue','doi','open_access','open_access_detail','found_in',
  'openalex','pmid','pmcid','semantic_scholar'] as const;

/** THE STEP ITSELF, and it touches no network: the last saved search, as a table, with its receipt. */
export function literatureTable(node:WorkflowNode<'find_literature_for_terms'>,runId:string,sourceNodeId:string,
  terms?:DataTable):{value:DataTable;receipt:Receipt}{
  const search=node.params.search?.items?.at(-1);
  if(!search)throw new Error('Nothing has been searched yet. Open Configure… and press Search: a run reads what a search kept, and never searches itself.');
  // THE TABLE CREDITED IS THE ONE SEARCHED (PR #12 review, 2026-11-29). The run reads the saved search whatever is
  // connected now, so the connected table is cited only where its terms are the ones the search sent.
  const searchedHere=(()=>{if(!terms)return false;
    try{return JSON.stringify(termsQuery(terms,node.params.conceptColumn,node.params.termColumn))
      ===JSON.stringify(search.query.blocks);}catch{return false;}})();
  const rows=search.works.map(w=>({key:{
    work:w.key,title:w.title,authors:w.authors,year:w.year===undefined?'':String(w.year),venue:w.venue??'',doi:w.doi??'',
    open_access:w.openAccess===undefined?'':w.openAccess?'yes':'no',open_access_detail:w.openAccessDetail??'',
    found_in:w.foundIn.map(s=>SOURCE_NAMES[s]).join(', '),openalex:w.ids.openalex??'',pmid:w.ids.pmid??'',
    pmcid:w.ids.pmcid??'',semantic_scholar:w.ids.semanticScholar??''},value:w.citedBy??null}));
  const unmatched=search.works.filter(w=>!w.doi).length;
  const inSeveral=search.works.filter(w=>w.foundIn.length>1).length;
  const received=search.sources.reduce((n,s)=>n+s.received,0);
  const perSource=search.sources.map(s=>s.outcome==='answered'
    ?`${SOURCE_NAMES[s.source]} ${s.received.toLocaleString('en')} of ${s.reported===undefined?'an unstated number':s.reported.toLocaleString('en')}`
    :`${SOURCE_NAMES[s.source]} ${s.outcome}: ${s.message}`).join('; ');
  const notes=[
    `Searched by ${search.by.name}, ${search.startedAt} to ${search.endedAt} UTC. ${perSource}.`,
    `${received.toLocaleString('en')} received, ${search.works.length.toLocaleString('en')} works after duplicates by DOI: `
      +`${inSeveral.toLocaleString('en')} found by more than one source, ${unmatched.toLocaleString('en')} with no DOI, so not matched across sources.`,
    'A WORK FOUND MATCHED THE WORDS; IT IS NOT EVIDENCE FOR THE QUESTION until a person has judged it. Each source sent its '
      +'first page: what it reported holding is beside what it sent.',
    'A run reads this saved search and never searches again, so it shows what the sources held on that day.',
    ...(searchedHere?[]:['The table of terms connected now is not the terms that were searched, so it is not cited as the search\'s input. '
      +'Search again to search these terms.']),
  ];
  const activity=`urn:fieldwork:run:${runId}:${node.id}:literature-search`;
  const lit=(v:string)=>JSON.stringify(v);
  const facts=`@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n`
    +`@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.\n`
    +`<${activity}> a fw:LiteratureSearch, prov:Activity; `
    +`prov:startedAtTime ${lit(search.startedAt)}^^xsd:dateTime; prov:endedAtTime ${lit(search.endedAt)}^^xsd:dateTime; `
    +`fw:searchedBy ${lit(search.by.name)}; `
    +(search.by.id?`fw:searcherIdentifier ${lit(search.by.id)}; `:'')
    +`fw:searchStrategy ${lit(JSON.stringify(search.query))}; `
    +`fw:foundWorkCount ${search.works.length}; fw:receivedWorkCount ${received}`
    +(searchedHere?`; prov:used <urn:fieldwork:run:${runId}:${sourceNodeId}>`:'')+'.\n'
    +search.sources.map(s=>`<${activity}> fw:searchedSource [ a fw:SourceSearch; fw:sourceName ${lit(SOURCE_NAMES[s.source])}; fw:sourceRequest ${lit(s.request)}; `
      +`fw:sourceOutcome ${lit(s.outcome)}; fw:receivedWorkCount ${s.received}`
      +(s.reported!==undefined?`; fw:reportedWorkCount ${s.reported}`:'')
      +`; prov:startedAtTime ${lit(s.startedAt)}^^xsd:dateTime; prov:endedAtTime ${lit(s.endedAt)}^^xsd:dateTime ].\n`).join('');
  const table:DataTable={kind:'data-table',keys:[...WORK_COLUMNS],valueField:'cited_by',
    rows,rowCount:rows.length,missingValueCount:rows.filter(r=>r.value===null).length,primaryKey:['work'],numericKeys:{year:'year'},
    columns:{work:{label:'Work',origin:'practitioner',confirmed:false,description:'Its DOI, or a source’s own identifier where it has none.'},
      cited_by:{label:'Cited by',origin:'practitioner',confirmed:false,description:'Citations counted by the first source that found it, on the day of the search.'},
      found_in:{label:'Found in',origin:'practitioner',confirmed:false,description:'Every source that returned it.'}}};
  return {value:table,receipt:{nodeId:node.id,kind:'computation',facts,input:facts,rules:'',conclusions:[],
    method:`The works a literature search found for the terms, as kept on ${search.startedAt.slice(0,10)}. ${notes.join(' ')}`}};
}
