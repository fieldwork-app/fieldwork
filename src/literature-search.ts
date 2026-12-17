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
import {checkQuery,translate,ncbiSummaryUrl,isNcbi,type ConceptBlock,type LiteratureQuery,type LiteratureSource,type RecordedSource} from './literature-query.js';

export const SEARCHED_SOURCES:readonly LiteratureSource[]=['openalex','europe-pmc','pmc','pubmed'];
import {SOURCE_NAMES} from './literature-sources.js';
import {SITE_URL} from './site.js';
export {SOURCE_NAMES};

/** One work as kept: enough to cite it, find it again and judge it, from whichever sources found it. */
/** ONE AUTHOR OF A WORK, AS ITS SOURCE DESCRIBED THEM (2026-11-30, literature as data: every author, with ORCID,
 *  institutions and countries). OpenAlex gives institutions with their ROR IDs and countries; Europe PMC and Crossref an
 *  affiliation as written; PubMed Central the name alone. Nothing is inferred: a country is kept only where a source
 *  stated it. */
export interface Authorship {
  name:string;
  /** The bare iD, 0000-0000-0000-0000. */
  orcid?:string;
  /** OPENALEX'S ID FOR THE AUTHOR, bare (A5059822337), where OpenAlex matched one (2026-12-04): an author with no ORCID
   *  iD can still be the same author across works and tables. */
  openalex?:string;
  position?:'first'|'middle'|'last';
  corresponding?:boolean;
  /** `openalex` is OpenAlex's ID for the institution, bare (I40120149). */
  institutions?:{name:string;ror?:string;openalex?:string;country?:string}[];
  /** ISO 3166-1 alpha-2, as the source stated them. */
  countries?:string[];
  /** Affiliations as written, where the source gave text and no institution. */
  affiliations?:string[];
}
export interface Work {
  /** The DOI, lower case, where any source gave one; otherwise the first source's own identifier. */
  key:string;
  doi?:string;
  title:string;
  year?:number;
  /** The first three authors as written by the source, then how many more. */
  authors:string;
  /** Every author, as the source described them. */
  authorships?:Authorship[];
  venue?:string;
  /** THE JOURNAL BY ITS ISSN (2026-11-30, literature as data: by name, one journal counted twice under two spellings).
   *  `issns` every ISSN a source gave; `issn` the linking ISSN (ISSN-L) where OpenAlex states it, otherwise the first
   *  given; `journal` OpenAlex's name for that ISSN-L. Set across a search by `linkJournals`. */
  issn?:string;
  issns?:string[];
  /** 'name' where the ISSN came from the one journal in the search with this work's journal name, its source giving none;
   *  'location' where OpenAlex placed the work in a repository and named its journal at another of its locations. */
  issnBy?:'name'|'location';
  /** THE TYPES AS THE SOURCE STATES THEM (0.217): the venue's (OpenAlex: journal, repository, ebook platform...) and the
   *  work's (OpenAlex: article, preprint, dataset...; Europe PMC: its publication types). Both from one source, named in
   *  `typedBy`; never guessed, from a DOI prefix or anything else. */
  venueType?:string;
  workType?:string;
  typedBy?:RecordedSource;
  journal?:string;
  /** A CITATION COUNT IS NOT A PROPERTY OF A WORK: each index counts the citing works it holds, so OpenAlex's number
   *  and Europe PMC's are different quantities. `citedBySource` names whose this one is, and the two travel as a PAIR
   *  through `mergeWorks` -- copied together or not at all -- because a count filled from one source under another
   *  source's name is the failure that looks like ordinary arithmetic. Experiment 261's citation window question. */
  citedBy?:number;
  citedBySource?:RecordedSource;
  /** RETRACTION IS THREE-VALUED. True and false are both statements by a source, named in `retractedBy`; UNDEFINED is
   *  NOT CHECKED, which is a different fact from not retracted and must never be read as false. OpenAlex states it
   *  (`is_retracted`); Europe PMC's record as read here does not, so a work found only there is unchecked. A retracted
   *  work keeps its DOI and keeps being cited, which is why this is carried at all. */
  isRetracted?:boolean;
  retractedBy?:RecordedSource;
  openAccess?:boolean;
  /** Each source's own words for it: OpenAlex's status (gold, green...), Europe PMC's licence, Semantic Scholar's PDF. */
  openAccessDetail?:string;
  abstract?:string;
  ids:{openalex?:string;pmid?:string;pmcid?:string;semanticScholar?:string};
  foundIn:RecordedSource[];
}
/** One source, in one search. A refusal or failure is kept and named, never counted as nothing found. */
export interface SourceSearch {
  source:RecordedSource;
  /** The request as sent, without any key: a key travels in a header, or NCBI's in the address sent and not here. */
  request:string;
  startedAt:string;
  endedAt:string;
  outcome:'answered'|'refused'|'failed';
  message?:string;
  /** What the source said it held. */
  reported?:number;
  /** How many works it returned, over every page read. */
  received:number;
  /** How many requests reading it took (2026-11-30: every page, not the first). */
  pages?:number;
  /** Why reading stopped before the source's last page, where it did: asked to, refused part way, or a source's limit. */
  stopped?:string;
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
export interface LiteratureHistory {items:LiteratureSearchRun[];
  /** WORKS ADDED BY THEIR DOI (2026-11-30), found by a person in a search Fieldwork cannot run: who, when and where. */
  added?:AddedWork[]}
/** One work a person added by its DOI, as Crossref described it, with who added it, when, and the search it came from. */
export interface AddedWork {work:Work;by:{name:string;id?:string};at:string;via:string}
/** WHERE A WORK ADDED BY HAND WAS FOUND: the searches Fieldwork offers as links, or anywhere else. */
export const HAND_SOURCES=['SciELO','LILACS','Cochrane Library','Google Scholar','Global Index Medicus','elsewhere'] as const;
export const CROSSREF_WORKS='https://api.crossref.org/works/';
/** CROSSREF'S RECORD OF ONE DOI, read into a work (2026-11-30; answered from a page, measured): title, authors, year and
 *  journal as Crossref holds them. Undefined where the answer is not a work. Nothing about who to contact is sent. */
export function readCrossref(body:unknown):Work|undefined{
  const m=((body as {message?:Record<string,unknown>})?.message)??undefined;
  if(!m)return undefined;
  const doi=normalDoi(m.DOI);if(!doi)return undefined;
  type CrAuthor={given?:string;family?:string;name?:string;ORCID?:string;affiliation?:{name?:string}[]};
  const authorships:Authorship[]=((m.author??[]) as CrAuthor[]).map(a=>{
    const name=text(a.name)||[text(a.given),text(a.family)].filter(Boolean).join(' '),orcid=orcidOf(a.ORCID);
    const affiliations=(a.affiliation??[]).map(x=>text(x.name)).filter(Boolean);
    return {name,...(orcid?{orcid}:{}),...(affiliations.length?{affiliations}:{})};}).filter(a=>a.name);
  const names=authorships.map(a=>a.name);
  const year=num(((m.issued as {'date-parts'?:unknown[][]}|undefined)?.['date-parts']?.[0]?.[0]));
  const venue=text(((m['container-title']??[]) as string[])[0]);
  const issns=issnList((m.ISSN??[]) as unknown[]);
  return {key:doi,doi,title:text(((m.title??[]) as string[])[0]),...(year!==undefined?{year}:{}),
    authors:authorLine(names),...(authorships.length?{authorships}:{}),...(venue?{venue}:{}),...(issns.length?{issn:issns[0],issns}:{}),ids:{},foundIn:[]};
}

const text=(v:unknown)=>typeof v==='string'?v.trim():'';
/** OpenAlex's bare ID of the kind asked for (A an author, I an institution), from its IRI or bare. */
const openAlexId=(v:unknown,kind:'A'|'I')=>{const m=text(v).match(new RegExp(`(?:^|/)(${kind}\\d+)$`));return m?m[1]:undefined;};
const orcidOf=(v:unknown)=>{const m=text(v).match(/(\d{4}-\d{4}-\d{4}-\d{3}[\dX])$/);return m?m[1]:undefined;};
const rorOf=(v:unknown)=>{const m=text(v).match(/(0[a-z0-9]{8})$/);return m?m[1]:undefined;};
const countryList=(v:unknown)=>[...new Set((Array.isArray(v)?v:[]).map(c=>text(c).toUpperCase()).filter(c=>/^[A-Z]{2}$/.test(c)))];
/** ISSNs as written by a source, kept when they are ISSNs, upper case, each once. */
const issnList=(values:unknown[]):string[]=>[...new Set(values.map(v=>text(v).toUpperCase()).filter(v=>/^\d{4}-\d{3}[\dX]$/.test(v)))];
const num=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)?v:typeof v==='string'&&/^\d+$/.test(v)?Number(v):undefined;
export const normalDoi=(doi:unknown):string|undefined=>{
  const d=text(doi).toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//,'').replace(/^doi:/,'');
  return /^10\.\S+\/\S+$/.test(d)?d:undefined;
};
const authorLine=(names:string[])=>names.length<=3?names.join(', '):`${names.slice(0,3).join(', ')} and ${names.length-3} more`;

/** THE QUERY FROM THE TERMS TABLE: one concept block per distinct value of the concept column, in the order the table
 *  first names it, holding that concept's terms. A blank concept or term is left out. */
export function termsQuery(table:DataTable,conceptColumn:string,termColumn:string,meshColumn?:string):ConceptBlock[]{
  const columns=[...table.keys,table.valueField];
  for(const c of [conceptColumn,termColumn,...(meshColumn?[meshColumn]:[])])
    if(!columns.includes(c))throw new Error(`The terms table has no "${c}" column. Its columns are ${columns.join(', ')}.`);
  const read=(row:DataTable['rows'][number],c:string)=>c===table.valueField&&!table.keys.includes(c)?String(row.value??''):String(row.key[c]??'');
  // A CONCEPT'S MESH HEADINGS (2026-12-08): from the column a person names, typically Map terms to vocabulary's; each
  // row's heading belongs to its concept, the same heading once.
  const blocks=new Map<string,{terms:string[];mesh:string[]}>();
  for(const row of table.rows){
    const concept=read(row,conceptColumn).trim(),term=read(row,termColumn).trim(),heading=meshColumn?read(row,meshColumn).trim():'';
    if(!concept||(!term&&!heading))continue;
    const block=blocks.get(concept)??{terms:[],mesh:[]};
    if(term&&!block.terms.includes(term))block.terms.push(term);
    if(heading&&!block.mesh.includes(heading))block.mesh.push(heading);
    blocks.set(concept,block);
  }
  return [...blocks].map(([concept,b])=>({concept,terms:b.terms,...(b.mesh.length?{mesh:b.mesh}:{})}));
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
    type OaAuthorship={author_position?:string;is_corresponding?:boolean;countries?:unknown;author?:{id?:string;display_name?:string;orcid?:string};
      institutions?:{id?:string;display_name?:string;ror?:string;country_code?:string}[]};
    const authorships:Authorship[]=((r.authorships??[]) as OaAuthorship[]).filter(a=>text(a.author?.display_name)).map(a=>{
      const institutions=(a.institutions??[]).filter(i=>text(i.display_name)).map(i=>({name:text(i.display_name),
        ...(rorOf(i.ror)?{ror:rorOf(i.ror)}:{}),...(openAlexId(i.id,'I')?{openalex:openAlexId(i.id,'I')}:{}),...(countryList([i.country_code]).length?{country:countryList([i.country_code])[0]}:{})}));
      const countries=countryList(a.countries),position=text(a.author_position);
      return {name:text(a.author?.display_name),...(orcidOf(a.author?.orcid)?{orcid:orcidOf(a.author?.orcid)}:{}),
        ...(openAlexId(a.author?.id,'A')?{openalex:openAlexId(a.author?.id,'A')}:{}),
        ...(position==='first'||position==='middle'||position==='last'?{position}:{}),...(a.is_corresponding?{corresponding:true}:{}),
        ...(institutions.length?{institutions}:{}),...(countries.length?{countries}:{})};});
    const names=authorships.map(a=>a.name);
    type OaSource={display_name?:string;type?:string;issn_l?:string;issn?:unknown[]}|null|undefined;
    const primary=((r.primary_location??{}) as {source?:OaSource}).source;
    // A JOURNAL ARTICLE OpenAlex PLACED IN A REPOSITORY (0.217; 38 at "PubMed Central" in the open-access search, the
    // PeerJ work at five locations): its journal is taken from another location that is a journal with an ISSN.
    const elsewhere=primary?.type==='journal'&&issnList([primary?.issn_l]).length?undefined
      :((r.locations??[]) as {source?:OaSource}[]).map(l=>l?.source).find(s=>s?.type==='journal'&&issnList([s?.issn_l]).length);
    const from=elsewhere??primary;
    const venue=text(from?.display_name),issns=issnList([from?.issn_l,...(from?.issn??[])]),linking=issnList([from?.issn_l])[0];
    const venueType=venue?text(from?.type):'',workType=text(r.type);
    return {key:doi??`openalex:${id}`,...(doi?{doi}:{}),title:text(r.title),
      ...(num(r.publication_year)!==undefined?{year:num(r.publication_year)}:{}),authors:authorLine(names),
      ...(authorships.length?{authorships}:{}),
      ...(venue?{venue}:{}),...(issns.length?{issn:linking??issns[0],issns}:{}),...(linking&&venue?{journal:venue}:{}),
      ...(elsewhere&&linking?{issnBy:'location' as const}:{}),
      ...(venueType?{venueType}:{}),...(workType?{workType}:{}),...(venueType||workType?{typedBy:'openalex' as const}:{}),
      ...(num(r.cited_by_count)!==undefined?{citedBy:num(r.cited_by_count),citedBySource:'openalex' as const}:{}),
      ...(typeof r.is_retracted==='boolean'?{isRetracted:r.is_retracted,retractedBy:'openalex' as const}:{}),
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
    type EpAuthor={fullName?:string;authorId?:{type?:string;value?:string};authorAffiliationDetailsList?:{authorAffiliation?:{affiliation?:string}[]}};
    const authorships:Authorship[]=((r.authorList as {author?:EpAuthor[]}|undefined)?.author??[]).filter(a=>text(a.fullName)).map(a=>{
      const affiliations=(a.authorAffiliationDetailsList?.authorAffiliation??[]).map(x=>text(x.affiliation)).filter(Boolean);
      const orcid=a.authorId?.type==='ORCID'?orcidOf(a.authorId.value):undefined;
      return {name:text(a.fullName),...(orcid?{orcid}:{}),...(affiliations.length?{affiliations}:{})};});
    const authors=authorships.map(a=>a.name);
    const j=((r.journalInfo??{}) as {journal?:{title?:string;issn?:string;essn?:string}}).journal;
    // A PREPRINT'S SERVER is its publisher in Europe PMC's record (Research Square, medRxiv); it states no venue type.
    const journal=text(j?.title)||text((r.bookOrReportDetails as {publisher?:string}|undefined)?.publisher),issns=issnList([j?.issn,j?.essn]);
    const workType=((r.pubTypeList as {pubType?:unknown[]}|undefined)?.pubType??[]).map(text).filter(Boolean).join('; ');
    const oa=text(r.isOpenAccess);
    return {key:doi??`europe-pmc:${source}:${id}`,...(doi?{doi}:{}),title:text(r.title).replace(/\.$/,''),
      ...(num(r.pubYear)!==undefined?{year:num(r.pubYear)}:{}),
      authors:authors.length?authorLine(authors):text(r.authorString).replace(/\.$/,''),...(authorships.length?{authorships}:{}),
      ...(journal?{venue:journal}:{}),...(issns.length?{issn:issns[0],issns}:{}),...(workType?{workType,typedBy:'europe-pmc' as const}:{}),...(num(r.citedByCount)!==undefined?{citedBy:num(r.citedByCount),citedBySource:'europe-pmc' as const}:{}),
      ...(oa?{openAccess:oa==='Y'}:{}),...(text(r.license)?{openAccessDetail:`Europe PMC: ${text(r.license)}`}:{}),
      ...(text(r.abstractText)?{abstract:text(r.abstractText).replace(/<[^>]+>/g,'')}:{}),
      ids:{...(text(r.pmid)?{pmid:text(r.pmid)}:{}),...(text(r.pmcid)?{pmcid:text(r.pmcid)}:{})},foundIn:['europe-pmc' as const]} satisfies Work;
  });
  return {...(num(b?.hitCount)!==undefined?{reported:num(b?.hitCount)}:{}),works};
}
/** PUBMED CENTRAL'S SUMMARIES, read into works (esummary, db=pmc): title, authors, journal, date and the article's IDs.
 *  Every article there is free to read, which is said, and is not the same test as an open-access licence. */
export function readPmc(body:unknown,reported?:number):{reported?:number;works:Work[]}{
  const result=((body as {result?:Record<string,unknown>})?.result??{}) as Record<string,unknown>&{uids?:string[]};
  const works=(result.uids??[]).map(uid=>{
    const r=(result[uid]??{}) as Record<string,unknown>;
    const ids=((r.articleids??[]) as {idtype?:string;value?:string}[]);
    const idOf=(t:string)=>text(ids.find(x=>x.idtype===t)?.value);
    const doi=normalDoi(idOf('doi')),pmcid=idOf('pmcid')||`PMC${uid}`,pmid=idOf('pmid');
    const names=((r.authors??[]) as {name?:string;authtype?:string}[]).filter(a=>!a.authtype||a.authtype==='Author').map(a=>text(a.name)).filter(Boolean);
    const year=num(text(r.pubdate).slice(0,4));
    return {key:doi??`pmc:${pmcid}`,...(doi?{doi}:{}),title:text(r.title).replace(/\.$/,''),
      ...(year!==undefined?{year}:{}),authors:authorLine(names),...(names.length?{authorships:names.map(name=>({name}))}:{}),
      ...(text(r.fulljournalname)||text(r.source)?{venue:text(r.fulljournalname)||text(r.source)}:{}),
      ...(issnList([r.issn,r.essn]).length?{issn:issnList([r.issn,r.essn])[0],issns:issnList([r.issn,r.essn])}:{}),
      openAccessDetail:'PubMed Central: free to read',
      ids:{pmcid,...(pmid?{pmid}:{})},foundIn:['pmc' as const]} satisfies Work;
  });
  return {...(reported!==undefined?{reported}:{}),works};
}
/** PUBMED'S SUMMARIES, read into works (esummary, db=pubmed; recorded 2026-12-07). The PMID is the record's own ID; the
 *  DOI is in its article IDs, or only in `elocationid` ("doi: 10..."); a PubMed Central copy is its `pmc` ID. A copy
 *  there is free to read, which is said, and is not an open-access licence. Its publication types are PubMed's words. */
export function readPubmed(body:unknown,reported?:number):{reported?:number;works:Work[]}{
  const result=((body as {result?:Record<string,unknown>})?.result??{}) as Record<string,unknown>&{uids?:string[]};
  const works=(result.uids??[]).map(uid=>{
    const r=(result[uid]??{}) as Record<string,unknown>;
    const ids=((r.articleids??[]) as {idtype?:string;value?:string}[]);
    const idOf=(t:string)=>text(ids.find(x=>x.idtype===t)?.value);
    // Without the full stop or comma that ends PubMed's sentence (review of 0.220): "doi: 10.1234/abc.2025." is not a DOI.
    const located=text(r.elocationid).match(/doi:\s*(\S+)/i)?.[1]?.replace(/[.,;]+$/,'');
    const doi=normalDoi(idOf('doi'))??normalDoi(located),pmid=idOf('pubmed')||text(uid);
    const pmcid=/^PMC\d+$/.test(idOf('pmc'))?idOf('pmc'):undefined;
    const names=((r.authors??[]) as {name?:string;authtype?:string}[]).filter(a=>!a.authtype||a.authtype==='Author').map(a=>text(a.name)).filter(Boolean);
    const year=num(text(r.pubdate).slice(0,4));
    const types=((r.pubtype??[]) as unknown[]).map(text).filter(Boolean);
    const issns=issnList([r.issn,r.essn]);
    return {key:doi??`pubmed:${pmid}`,...(doi?{doi}:{}),title:text(r.title).replace(/\.$/,''),
      ...(year!==undefined?{year}:{}),authors:authorLine(names),...(names.length?{authorships:names.map(name=>({name}))}:{}),
      ...(text(r.fulljournalname)||text(r.source)?{venue:text(r.fulljournalname)||text(r.source)}:{}),
      ...(issns.length?{issn:issns[0],issns}:{}),...(types.length?{workType:types.join('; '),typedBy:'pubmed' as const}:{}),
      ...(pmcid?{openAccessDetail:'PubMed: a copy in PubMed Central, free to read'}:{}),
      ids:{pmid,...(pmcid?{pmcid}:{})},foundIn:['pubmed' as const]} satisfies Work;
  });
  return {...(reported!==undefined?{reported}:{}),works};
}
/** WHAT EACH SOURCE'S ANSWER LOOKS LIKE (PR #12 review, 2026-11-29). A 200 carrying a page of HTML, or nothing, was read
 *  as an answer holding no works, and recorded as "answered": that is not evidence that the source found nothing. A
 *  valid answer with no works keeps its envelope, so it still counts as one. */
const ANSWERS:Record<LiteratureSource,(body:unknown)=>boolean>={
  openalex:b=>Array.isArray((b as {results?:unknown})?.results),
  'europe-pmc':b=>num((b as {hitCount?:unknown})?.hitCount)!==undefined,
  pmc:b=>num((b as {esearchresult?:{count?:unknown}})?.esearchresult?.count)!==undefined,
  pubmed:b=>num((b as {esearchresult?:{count?:unknown}})?.esearchresult?.count)!==undefined,
};
const READERS:Record<'openalex'|'europe-pmc',(body:unknown)=>{reported?:number;works:Work[]}>=
  {openalex:readOpenAlex,'europe-pmc':readEuropePmc};

/** ONE WORK PER DOI, found by however many sources. A work with no DOI cannot be matched and is kept once per source
 *  that found it, which the receipt counts. The first source's fields are kept; later ones fill what it lacked. */
/** THE WORKS AS JSON LINES (the practitioner, 2026-11-30: "Perhaps save this as JSON or JSONL to capture the details of
 *  the results"): one work a line, every field kept, its authors with ORCID, institutions and countries, its journal
 *  linked by ISSN, and the works added by hand after the searched ones. A table holds one view; this holds them all. */
export function worksJsonl(run:LiteratureSearchRun,added:readonly {work:Work;by:{name:string};at:string;via:string}[]=[]):string{
  const found=new Set(run.works.map(w=>w.key));
  const byHand=added.filter(a=>!found.has(a.work.key));
  const all=linkJournals([...run.works,...byHand.map(a=>a.work)]);
  return all.map((w,i)=>JSON.stringify(linked(i<run.works.length?w:{...w,addedBy:byHand[i-run.works.length]!.by.name,
    addedAt:byHand[i-run.works.length]!.at,foundBy:byHand[i-run.works.length]!.via}))).join('\n')+(all.length?'\n':'');
}
/** EACH LINE IN STANDARD TERMS (2026-11-30, the receipt pointing to the store): the work is its DOI's IRI, a
 *  dcterms:BibliographicResource; its journal a bibo:Journal by ISSN (BIBO gives an ISSN to a journal, not an article);
 *  an author with an ORCID iD is that iD's IRI, one without it OpenAlex's IRI where OpenAlex has one. The context, `ontology/literature-works.context.jsonld`, names the rest.
 *  Read against DCMI Terms, BIBO 1.3, DCAT 3 and SPDX 2.2 on 2026-11-30. */
export const WORKS_CONTEXT=`${SITE_URL}ontology/literature-works.context.jsonld`;
function linked(w:Work&{addedBy?:string;addedAt?:string;foundBy?:string}):Record<string,unknown>{
  const {issn,issns,journal,authorships,...rest}=w;
  return {'@context':WORKS_CONTEXT,'@id':w.doi?`https://doi.org/${w.doi}`:w.ids.openalex?`https://openalex.org/${w.ids.openalex}`:`urn:fieldwork:work:${w.key}`,
    '@type':'BibliographicResource',...rest,
    // THE ORDER IN bibo:authorList, EACH AUTHOR ALSO A dcterms:creator (Copilot's second review of PR #15): with the list
    // under dcterms:creator, the list itself was the creator and a query for a work's creators found none. An author with
    // no ORCID iD is OpenAlex's IRI for them where it has one, otherwise a node of this line, so the list and the creator
    // name the same author.
    ...(authorships?.length?(ids=>({authorships:authorships.map((a,i)=>({'@id':ids[i],...a})),creators:ids}))(
      authorships.map((a,i)=>a.orcid?`https://orcid.org/${a.orcid}`:a.openalex?`https://openalex.org/${a.openalex}`:`_:author${i+1}`)):{}),
    ...(issn||journal?{partOf:{'@type':'Journal',...(journal?{title:journal}:{}),...(issn?{issn}:{}),...(issns?.length?{issns}:{})}}:{})};
}
/** ONE JOURNAL, ONE ISSN, ACROSS THE SOURCES (2026-11-30). OpenAlex names each journal's linking ISSN (ISSN-L) and the
 *  others it goes by; a work another source placed under any of those is given the same ISSN-L and OpenAlex's name for
 *  it. A journal OpenAlex did not name in this search keeps the first ISSN its source gave. The source's own spelling
 *  stays in `venue`. */
export function linkJournals(works:readonly Work[]):Work[]{
  const known=new Map<string,{issn:string;journal:string}>();
  for(const w of works)if(w.ids.openalex&&w.journal&&w.issn)for(const x of [w.issn,...(w.issns??[])])if(!known.has(x))known.set(x,{issn:w.issn,journal:w.journal});
  const byIssn=works.map(w=>{const hit=[w.issn,...(w.issns??[])].map(x=>x&&known.get(x)).find(Boolean);
    return hit?{...w,issn:hit.issn,journal:hit.journal}:w;});
  // BY NAME, WHERE THE NAME IS ONE JOURNAL'S (2026-12-01): PubMed Central's summaries carry no ISSN, and the Pan African
  // Medical Journal counted as two journals. A name two ISSNs share in the search links nothing.
  const fold=(v?:string)=>(v??'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const named=new Map<string,Map<string,string>>();
  for(const w of byIssn)if(w.issn)for(const name of [w.venue,w.journal]){const f=fold(name);if(!f)continue;
    const held=named.get(f)??new Map<string,string>();held.set(w.issn,w.journal??w.venue??'');named.set(f,held);}
  return byIssn.map(w=>{
    if(w.issn)return w;
    const held=named.get(fold(w.venue));
    if(!held||held.size!==1)return w;
    const [issn,journal]=[...held][0]!;
    return {...w,issn,...(journal?{journal}:{}),issnBy:'name' as const};});
}
export function mergeWorks(lists:Work[][]):Work[]{
  const byKey=new Map<string,Work>();
  for(const list of lists)for(const w of list){
    const held=byKey.get(w.key);
    if(!held){byKey.set(w.key,structuredClone(w));continue;}
    const hadIssn=held.issn!==undefined;
    for(const field of ['year','venue','issn','journal','openAccess','abstract'] as const)
      if(held[field]===undefined&&w[field]!==undefined)(held as unknown as Record<string,unknown>)[field]=w[field];
    // TWO PAIRS, EACH COPIED WHOLE OR NOT AT ALL. A citation count under the wrong index's name, or under none, is
    // worse than an absent one: it is a number somebody will add up. Same for a retraction: `false` from nowhere would
    // read as "checked and clean". So neither half is filled without the other.
    if(held.citedBy===undefined&&w.citedBy!==undefined&&w.citedBySource!==undefined){
      held.citedBy=w.citedBy;held.citedBySource=w.citedBySource;}
    if(held.isRetracted===undefined&&w.isRetracted!==undefined&&w.retractedBy!==undefined){
      held.isRetracted=w.isRetracted;held.retractedBy=w.retractedBy;}
    // THE TYPES FROM ONE SOURCE, the first that states any: OpenAlex's words and Europe PMC's are not one vocabulary.
    if(!held.typedBy&&w.typedBy){held.venueType=w.venueType;held.workType=w.workType;held.typedBy=w.typedBy;}
    if(!hadIssn&&w.issnBy!==undefined&&held.issn===w.issn)held.issnBy=w.issnBy;
    if(w.openAccessDetail&&!held.openAccessDetail?.includes(w.openAccessDetail))
      held.openAccessDetail=[held.openAccessDetail,w.openAccessDetail].filter(Boolean).join('; ');
    held.ids={...w.ids,...held.ids};
    // THE FULLEST DESCRIPTION OF THE AUTHORS: institutions and countries over affiliations as text over names alone.
    const detail=(a?:Authorship[])=>(a??[]).reduce((n,x)=>n+(x.institutions?.length?4:0)+(x.affiliations?.length?2:0)+(x.orcid?1:0),0)+(a?.length?1:0);
    if(detail(w.authorships)>detail(held.authorships))held.authorships=w.authorships;
    if(w.issns?.length)held.issns=[...new Set([...(held.issns??[]),...w.issns])];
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
  /** Waits before a retry, and between PubMed Central's requests. Given, so tests do not wait. */
  wait?:(ms:number)=>Promise<void>;
  id?:string;
  /** Told after every page: how many works one source has given so far, of how many it holds. */
  onProgress?:(p:{source:LiteratureSource;received:number;reported?:number})=>void;
  /** Stops reading after the page in hand; what was read is kept, and said to be partial. */
  signal?:AbortSignal;
}

/** THE KEY, IN THE HEADER EACH SOURCE TAKES (preflight read 2026-11-28). Europe PMC takes none. NCBI takes its key
 *  only in the address (`api_key`, measured 2026-12-07: a header is not allowed from a page), so it is added to the
 *  address as the request is sent, by `ask`, and never to the request kept. */
export function keyHeaders(source:LiteratureSource,key:string|undefined):Record<string,string>{
  if(!key)return {};
  if(source==='openalex')return {Authorization:`Bearer ${key}`};
  return {};
}

/** ONE REQUEST, THE KEY IN ITS HEADER. OpenAlex's 429 is a day's allowance spent, which waiting does not cure, so it is
 *  named at once. (Semantic Scholar's refusals were waited out until it left, 2026-11-30.) */
async function ask(source:LiteratureSource,url:string,opts:SearchOptions):Promise<Answer>{
  const key=opts.keys?.[source];
  return opts.fetchJson(isNcbi(source)&&key?withParams(url,{api_key:key}):url,keyHeaders(source,key));
}
function refusal(source:LiteratureSource,status:number,keyed:boolean):string{
  const name=SOURCE_NAMES[source];
  if(status===429)return source==='openalex'
    ?`${name} says this day's allowance is used up. It starts again at midnight UTC${keyed?'':'; a key in Credentials gives ten times as much'}.`
    :`${name} refused: too many requests. Wait a minute and search again.`;
  if(status===401||status===403)return keyed
    ?`${name} refused the key (${status}). It may have expired or been replaced; see the Credentials manual.`
    :`${name} refused the request (${status}).`;
  return `${name} answered ${status}.`;
}

/** OPENALEX READS 10,000 WORKS WITHOUT A KEY (measured 2026-11-30): page numbers stop there, and a cursor, which goes
 *  further, answers 401 without a key. */
export const OPENALEX_KEYLESS_LIMIT=10_000;
/** PUBMED CENTRAL AND PUBMED LIST A SEARCH'S IDS 10,000 AT A TIME, their summaries 200 at a time, at most three requests
 *  a second without a key and ten with one (NCBI's X-RateLimit-Limit, read 2026-12-07). */
export const PUBMED_ID_CEILING=9_999,PMC_ID_PAGE=10_000,PMC_SUMMARY_BATCH=200,PMC_GAP_MS=350,NCBI_KEYED_GAP_MS=110;
const withParams=(url:string,set:Record<string,string>)=>{const u=new URL(url);for(const [k,v] of Object.entries(set))u.searchParams.set(k,v);return u.toString();};
const n=(x:number)=>x.toLocaleString('en-US');

/** EVERY PAGE A SOURCE HOLDS (2026-11-30, literature as data: the first page is ranked by relevance, so a ranking or a
 *  curve drawn from it is of the ranking, not of the literature). Read until the source has given all it holds, a
 *  limit of its own is met, a page is refused, or the person stops it; what was read is kept, and why it stopped said. */
async function readEveryPage(source:LiteratureSource,first:string,body:unknown,notes:string[],opts:SearchOptions):
  Promise<{outcome:'answered'|'refused'|'failed';message?:string;works:Work[];reported?:number;pages:number;stopped?:string;notes:string[]}>{
  const name=SOURCE_NAMES[source],wait=opts.wait??(ms=>new Promise(r=>setTimeout(r,ms)));
  const asked=()=>opts.signal?.aborted===true;
  const tell=(received:number,reported?:number)=>opts.onProgress?.({source,received,...(reported!==undefined?{reported}:{})});
  let pages=1,stopped:string|undefined;
  const halted=(status:number,read:number)=>`${name} refused page ${pages+1} (${status}); the ${n(read)} works read before it are kept.`;
  if(isNcbi(source)){
    const gap=opts.keys?.[source]?NCBI_KEYED_GAP_MS:PMC_GAP_MS;
    const found=(body as {esearchresult:{count:string;idlist?:string[];querytranslation?:string}}).esearchresult;
    const ids=[...(found.idlist??[])],reported=num(found.count);
    if(found.querytranslation)notes=[...notes,`${name} searched: ${found.querytranslation}`];
    // PUBMED LISTS 9,999 (review of 0.220; measured 2026-12-07: "'retstart' cannot be larger than 9998").
    const ceiling=source==='pubmed'?PUBMED_ID_CEILING:PMC_ID_PAGE;
    const reachable=Math.min(reported??ids.length,ceiling);
    while(ids.length<reachable&&!asked()){
      await wait(gap);
      const more=await ask(source,withParams(first,{retstart:String(ids.length)}),opts);
      if(more.status<200||more.status>=300){stopped=`${name} refused page ${pages+1} of its list (${more.status}); the ${n(ids.length)} works listed before it are read.`;break;}
      const list=(more.body as {esearchresult?:{idlist?:unknown}})?.esearchresult?.idlist;pages++;
      if(!Array.isArray(list)||!list.length)break;
      ids.push(...list.map(String));
    }
    if(reported!==undefined&&reported>ceiling)notes=[...notes,`${name} lists ${n(ceiling)} of a search's works; `
      +`${n(reported-ceiling)} more are not read. Narrow the search to read them all.`];
    const works:Work[]=[];let described=0;
    for(let at=0;at<ids.length;at+=PMC_SUMMARY_BATCH){
      if(asked()){stopped=`Stopped when asked, after ${n(works.length)} of ${n(ids.length)} works.`;break;}
      const batch=ids.slice(at,at+PMC_SUMMARY_BATCH);
      await wait(gap);
      const summary=await ask(source,ncbiSummaryUrl(source,batch),opts);
      if(summary.status<200||summary.status>=300){
        if(!works.length)return {outcome:'refused',message:refusal(source,summary.status,!!opts.keys?.[source]),works:[],pages,notes};
        stopped=halted(summary.status,works.length);break;}
      pages++;
      // A SUMMARY THAT IS NOT ONE IS NOT AN ANSWER (PR #14's Copilot review): a 200 carrying {error:"..."} was read as a
      // source that found nothing. The envelope and the records asked for are checked; a record missing is said.
      const result=(summary.body as {result?:{uids?:unknown}}|undefined)?.result;
      const uids=Array.isArray(result?.uids)?(result!.uids as unknown[]).map(String):undefined;
      const missing=uids?batch.filter(id=>!uids.includes(String(id))).length:batch.length;
      if(!uids||missing===batch.length){
        const said=text((summary.body as {error?:unknown}|undefined)?.error);
        if(!works.length)return {outcome:'failed',message:`${name} found ${n(ids.length)} work${ids.length===1?'':'s'} but did not describe them`
          +(said?`: ${said}`:'')+'. Nothing is known about what they are.',works:[],pages,notes};
        stopped=`${name} did not describe the works from ${n(at+1)} on${said?`: ${said}`:''}; the ${n(works.length)} before them are kept.`;break;}
      described+=batch.length-missing;
      works.push(...(source==='pmc'?readPmc:readPubmed)(summary.body).works);tell(works.length,reported);
    }
    if(!stopped&&described<ids.length)
      notes=[...notes,`${name} described ${n(described)} of the ${n(ids.length)} works it found; the other ${n(ids.length-described)} are not in this search.`];
    return {outcome:'answered',works,...(reported!==undefined?{reported}:{}),pages,...(stopped?{stopped}:{}),notes};
  }
  const reader=READERS[source];
  let page=reader(body),works=[...page.works],last=body;
  const reported=page.reported;tell(works.length,reported);
  const keyed=source==='openalex'&&!!opts.keys?.openalex;
  while(reported!==undefined&&works.length<reported&&page.works.length){
    if(asked()){stopped=`Stopped when asked, after ${n(works.length)} of ${n(reported)} works.`;break;}
    let next:string|undefined;
    if(source==='openalex'){
      if(keyed){const cursor=text((last as {meta?:{next_cursor?:unknown}})?.meta?.next_cursor);next=cursor?withParams(first,{cursor}):undefined;}
      else{const size=Number(new URL(first).searchParams.get('per_page')??'25');
        if((pages+1)*size>OPENALEX_KEYLESS_LIMIT){
          stopped=`OpenAlex gives ${n(OPENALEX_KEYLESS_LIMIT)} works without a key; ${n(reported-works.length)} more need an OpenAlex key in Credentials.`;break;}
        next=withParams(first,{page:String(pages+1)});}
    }else{
      const was=new URL(first).searchParams.get('cursorMark'),cursor=text((last as {nextCursorMark?:unknown})?.nextCursorMark);
      next=cursor&&cursor!==was?withParams(first,{cursorMark:cursor}):undefined;
      first=next??first;
    }
    if(!next)break;
    const more=await ask(source,next,opts);
    if(more.status<200||more.status>=300||!ANSWERS[source](more.body)){stopped=halted(more.status,works.length);break;}
    pages++;last=more.body;page=reader(more.body);works.push(...page.works);tell(works.length,reported);
  }
  return {outcome:'answered',works,...(reported!==undefined?{reported}:{}),pages,...(stopped?{stopped}:{}),notes};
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
      // A KEYED OPENALEX SEARCH PAGES BY CURSOR from its first request, which a keyless one cannot (measured 2026-11-30).
      const first=source==='openalex'&&opts.keys?.openalex?withParams(t.url,{cursor:'*'}):t.url;
      const answer=await ask(source,first,opts);
      if(answer.status<200||answer.status>=300){
        sources.push({source,request:first,startedAt:began,endedAt:now().toISOString(),outcome:'refused',
          message:refusal(source,answer.status,!!opts.keys?.[source]),received:0,notes:t.notes});
        continue;
      }
      if(!ANSWERS[source](answer.body)){
        sources.push({source,request:first,startedAt:began,endedAt:now().toISOString(),outcome:'failed',
          message:`${SOURCE_NAMES[source]} answered with something that is not a list of works, so nothing is known about what it holds.`,
          received:0,notes:t.notes});
        continue;
      }
      const read=await readEveryPage(source,first,answer.body,t.notes,opts);
      if(read.outcome!=='answered'){
        sources.push({source,request:first,startedAt:began,endedAt:now().toISOString(),outcome:read.outcome,
          message:read.message??'',received:0,notes:read.notes});continue;}
      lists.push(read.works);
      sources.push({source,request:first,startedAt:began,endedAt:now().toISOString(),outcome:'answered',
        ...(read.reported!==undefined?{reported:read.reported}:{}),received:read.works.length,pages:read.pages,
        ...(read.stopped?{stopped:read.stopped}:{}),notes:read.notes});
    }catch(error){
      // A KEY NCBI REFUSES IS A FAILURE TO REACH IT (measured 2026-12-07): its 400 for a wrong key carries no permission for
      // a page to read it. Where a key was sent, it is the first thing to check.
      const keyedNcbi=isNcbi(source)&&!!opts.keys?.[source];
      sources.push({source,request:t.url,startedAt:began,endedAt:now().toISOString(),outcome:'failed',
        message:`${SOURCE_NAMES[source]} could not be reached: ${error instanceof Error?error.message:String(error)}`
          +(keyedNcbi?'. NCBI answers a key it refuses in a way a page cannot read, so check the NCBI key in Credentials, or search without it.':''),
        received:0,notes:t.notes});
    }
  }
  return {id:opts.id??`search-${startedAt.replace(/[^0-9]/g,'').slice(0,14)}`,query:structuredClone(opts.query),
    by:{name:opts.by.name.trim(),...(opts.by.id?{id:opts.by.id}:{})},startedAt,endedAt:now().toISOString(),sources,works:mergeWorks(lists)};
}

/** THE COLUMNS OF THE TABLE A RUN MAKES, one row per work. The citation count is the value, since a table holds one
 *  number per row; everything else is a column of text. */
export const WORK_COLUMNS=['work','title','authors','year','venue','venue_type','work_type','typed_by','issn','issn_from','journal','doi','open_access','open_access_detail','found_in',
  'cited_by_source','retracted','retraction_checked_by','openalex','pmid','pmcid'] as const;

/** WHAT THE CITATION COLUMN HOLDS, said in the receipt because the column cannot say it row by row.
 *
 *  Two indexes' counts in one column are not a quantity: each counts the citing works its own index holds. Where the
 *  corpus mixes them the sentence says so and says they may not be added. Where every count came from one index it
 *  names it, because "cited 41 times" is incomplete without "by OpenAlex's count".
 *
 *  Retraction is reported the same way, and the figure that matters is how many works NOBODY checked -- which is not
 *  the same as how many are not retracted. Experiment 261's citation window and retraction questions. */
export function citationNote(works:Work[]):string[]{
  const counted=works.filter(w=>w.citedBy!==undefined);
  // A COUNT WHOSE INDEX WAS NEVER RECORDED IS NOT ONE OF THE INDEXES' (PR #63 review, 2026-12-17). `citedBySource`
  // arrived in 0.9.0, so every search kept before it has `citedBy` on a work and nothing saying whose count it is --
  // 23,139 of 25,749 works in `example-2026-open-access-epi-journals`, none attributed. Attributing those to an index
  // is the fault this partition prevents: the old code read `SOURCE_NAMES[undefined]` and printed "are undefined's",
  // and where SOME counts named an index it credited that index with ALL of them.
  const attributed=counted.filter(w=>w.citedBySource!==undefined);
  const indexes=[...new Set(attributed.map(w=>w.citedBySource!))];
  const unrecorded=counted.length-attributed.length;
  const said:string[]=[];
  if(counted.length){
    const n=(v:number)=>v.toLocaleString('en');
    const missing=works.length-counted.length;
    // WHICH IS NOT A COUNT OF ZERO: an absent count and a count of nought are different facts, and the sentence has
    // to keep them apart whatever else it says.
    const none=missing?` ${n(missing)} work${missing===1?' has':'s have'} no count, which is not a count of zero.`:'';
    // THE COUNTS NOBODY'S INDEX IS KNOWN FOR, said beside whatever the attributed ones say rather than folded in.
    const old=unrecorded&&indexes.length
      ?` ${n(unrecorded)} further count${unrecorded===1?' was':'s were'} saved before their index was recorded, `
        +`so whose they are is not known and they may not be added to the counts above.`
      :'';
    said.push(indexes.length>1
      ?`THE CITATION COUNTS COME FROM ${indexes.length} INDEXES and may not be added or compared: `
        +`${indexes.map(i=>`${SOURCE_NAMES[i]} counted ${n(attributed.filter(w=>w.citedBySource===i).length)}`).join(', ')}. `
        +`Each index counts only the citing works it holds.${old}${none}`
      :indexes.length===1
        ?`Citation counts are ${SOURCE_NAMES[indexes[0]!]}'s, for ${n(attributed.length)} of ${n(works.length)} works. `
          +`An index counts only the citing works it holds.${old}${none}`
        // NOTHING RECOVERS WHOSE THESE ARE. The search that kept them did not record it, and a search that read more
        // than one index may have mixed them, so the column is not a quantity that can be added or compared.
        : `Citation counts were saved before each count's index was recorded, for ${n(counted.length)} of `
          +`${n(works.length)} works, so whose each count is was not kept. A search that read more than one index may `
          +`have mixed them, and mixed counts may not be added or compared.${none}`);
  }
  const unchecked=works.filter(w=>w.isRetracted===undefined).length;
  const retracted=works.filter(w=>w.isRetracted===true).length;
  if(unchecked<works.length)said.push(`Retraction: ${retracted.toLocaleString('en')} marked retracted, `
    +`${unchecked.toLocaleString('en')} of ${works.length.toLocaleString('en')} not checked by any source here. `
    +`Not checked is not the same as not retracted, and a retracted work keeps its DOI and keeps being cited.`);
  return said;
}

/** THE STEP ITSELF, and it touches no network: the last saved search, as a table, with its receipt. */
/** A WORK'S TITLE AS ITS SOURCE GAVE IT (0.216): empty where it gave none. Until then Fieldwork wrote "(no title)" there,
 *  which read as a title: Deduplicate records took 53 such works in one search for one title. */
const asGiven=(w:Work):Work=>w.title==='(no title)'?{...w,title:''}:w;
export function literatureTable(node:WorkflowNode<'find_literature_for_terms'>,runId:string,sourceNodeId:string,
  terms?:DataTable,store?:{sha256:string;works:number}):{value:DataTable;receipt:Receipt}{
  const kept=node.params.search?.items?.at(-1);
  if(!kept)throw new Error('Nothing has been searched yet. Open Configure… and press Search: a run reads what a search kept, and never searches itself.');
  // A SEARCH KEPT BEFORE 0.216 holds "(no title)" where its source gave none: Fieldwork's label, not the source's title.
  const search={...kept,works:kept.works.map(asGiven)};
  // THE TABLE CREDITED IS THE ONE SEARCHED (PR #12 review, 2026-11-29). The run reads the saved search whatever is
  // connected now, so the connected table is cited only where its terms are the ones the search sent.
  const searchedHere=(()=>{if(!terms)return false;
    try{return JSON.stringify(termsQuery(terms,node.params.conceptColumn,node.params.termColumn,node.params.meshColumn))
      ===JSON.stringify(search.query.blocks);}catch{return false;}})();
  // THE JOURNAL BY ITS ISSN, linked across the searched works and those added by hand.
  const searched=new Set(search.works.map(w=>w.key));
  const added=(node.params.search?.added??[]).filter(a=>!searched.has(a.work.key)).map(a=>({...a,work:asGiven(a.work)}));
  const linked=linkJournals([...search.works,...added.map(a=>a.work)]);
  const journalOf=new Map(linked.map(w=>[w.key,w]));
  const typesOf=(w:Work)=>({venue_type:w.venueType??'',work_type:w.workType??'',typed_by:w.typedBy?SOURCE_NAMES[w.typedBy]:''});
  const issnOf=(w:Work)=>journalOf.get(w.key)?.issn??'',issnFrom=(w:Work)=>{const j=journalOf.get(w.key);return !j?.issn?'':j.issnBy==='name'?'journal name':j.issnBy==='location'?'another location':'source';},journalNameOf=(w:Work)=>journalOf.get(w.key)?.journal??'';
  const rows=search.works.map(w=>({key:{
    work:w.key,title:w.title,authors:w.authors,year:w.year===undefined?'':String(w.year),venue:w.venue??'',...typesOf(w),
    issn:issnOf(w),issn_from:issnFrom(w),journal:journalNameOf(w),doi:w.doi??'',
    open_access:w.openAccess===undefined?'':w.openAccess?'yes':'no',open_access_detail:w.openAccessDetail??'',
    found_in:w.foundIn.map(s=>SOURCE_NAMES[s]).join(', '),
    // THE COUNT'S OWN INDEX, beside it: the value column holds a number whose meaning depends on which index counted,
    // and two indexes' counts in one column are not addable (experiment 261).
    cited_by_source:w.citedBySource?SOURCE_NAMES[w.citedBySource]:'',
    // NOT CHECKED IS NOT NOT RETRACTED, so an unchecked work is blank here rather than "no".
    retracted:w.isRetracted===undefined?'':w.isRetracted?'yes':'no',
    retraction_checked_by:w.retractedBy?SOURCE_NAMES[w.retractedBy]:'',
    openalex:w.ids.openalex??'',pmid:w.ids.pmid??'',
    pmcid:w.ids.pmcid??''},value:w.citedBy??null}));
  // WORKS ADDED BY HAND, after the searched ones; a DOI the search already found is not listed twice.
  rows.push(...added.map(a=>({key:{work:a.work.key,title:a.work.title,authors:a.work.authors,year:a.work.year===undefined?'':String(a.work.year),
    venue:a.work.venue??'',...typesOf(a.work),issn:issnOf(a.work),issn_from:issnFrom(a.work),journal:journalNameOf(a.work),doi:a.work.doi??'',open_access:'',open_access_detail:'',found_in:`by hand in ${a.via}, added by ${a.by.name}`,
    cited_by_source:'',retracted:'',retraction_checked_by:'',
    openalex:'',pmid:'',pmcid:''},value:null})));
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
      +'answer page by page until it had sent all it holds or a limit stopped it: what it reported holding is beside what it sent.',
    'A run reads this saved search and never searches again, so it shows what the sources held on that day.',
    ...citationNote(search.works),
    ...(added.length?[`${added.length} work${added.length===1?'':'s'} added by DOI, found by hand: `
      +added.map(a=>`${a.work.doi} (${a.via}, by ${a.by.name}, ${a.at})`).join('; ')+'.']:[]),
    ...(searchedHere?[]:['The table of terms connected now is not the terms that were searched, so it is not cited as the search\'s input. '
      +'Search again to search these terms.']),
  ];
  const activity=`urn:fieldwork:run:${runId}:${node.id}:literature-search`;
  const lit=(v:string)=>JSON.stringify(v);
  // THE WORKS, BY THE STORE THAT HOLDS THEM (the practitioner, 2026-11-30, of a receipt that would hold some 400,000
  // statements for one search): the JSON lines, named by their SHA-256 and their count, each line in standard terms.
  // No IANA media type is registered for JSON Lines (checked 2026-11-30), so dcat:mediaType is not stated.
  const works=`urn:fieldwork:run:${runId}:${node.id}:works`;
  const storeFacts=store?`<${activity}> prov:generated <${works}>.\n<${works}> a dcat:Distribution, prov:Entity; fw:recordCount ${store.works}; `
    +`dcterms:conformsTo <${WORKS_CONTEXT}>; spdx:checksum [ a spdx:Checksum; spdx:algorithm spdx:checksumAlgorithm_sha256; `
    +`spdx:checksumValue "${store.sha256}"^^xsd:hexBinary ].\n`:'';
  const facts=`@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n`
    +`@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.\n@prefix dcat: <http://www.w3.org/ns/dcat#>.\n`
    +`@prefix dcterms: <http://purl.org/dc/terms/>.\n@prefix spdx: <http://spdx.org/rdf/terms#>.\n`+storeFacts
    +`<${activity}> a fw:LiteratureSearch, prov:Activity; `
    +`prov:startedAtTime ${lit(search.startedAt)}^^xsd:dateTime; prov:endedAtTime ${lit(search.endedAt)}^^xsd:dateTime; `
    +`fw:searchedBy ${lit(search.by.name)}; `
    +(search.by.id?`fw:searcherIdentifier ${lit(search.by.id)}; `:'')
    +`fw:searchStrategy ${lit(JSON.stringify(search.query))}; `
    +`fw:foundWorkCount ${search.works.length}; fw:receivedWorkCount ${Number(received)}; `
    +`fw:foundInSeveralSourcesCount ${inSeveral}; fw:withoutDoiCount ${unmatched}`
    // WHAT THE CITATION AND RETRACTION SENTENCES SAY, AS FACTS. A receipt asserts what its sentence claims, which is
    // what `validate:sentence-numbers` holds it to -- it caught exactly these counts stated and unasserted.
    +`; fw:citedWorkCount ${search.works.filter(w=>w.citedBy!==undefined).length}`
    // HOW MANY INDEXES THE COUNTS ARE KNOWN TO COME FROM, which is not how many sources were read. A search kept
    // before 0.9.0 recorded no index for any count, and the Set used to hold `undefined` and assert ONE index for a
    // corpus with none (PR #63 review, 2026-12-17). Those counts are reported by their own fact instead.
    +`; fw:citationIndexCount ${new Set(search.works.filter(w=>w.citedBySource!==undefined).map(w=>w.citedBySource)).size}`
    +`; fw:citationIndexUnrecordedCount ${search.works.filter(w=>w.citedBy!==undefined&&w.citedBySource===undefined).length}`
    +`; fw:retractedWorkCount ${search.works.filter(w=>w.isRetracted===true).length}`
    +`; fw:retractionUncheckedCount ${search.works.filter(w=>w.isRetracted===undefined).length}`
    +(added.length?`; fw:addedWorkCount ${added.length}`:'')
    +(searchedHere?`; prov:used <urn:fieldwork:run:${runId}:${sourceNodeId}>`:'')+'.\n'
    +search.sources.map(s=>`<${activity}> fw:searchedSource [ a fw:SourceSearch; fw:sourceName ${lit(SOURCE_NAMES[s.source])}; fw:sourceRequest ${lit(s.request)}; `
      +`fw:sourceOutcome ${lit(s.outcome)}; fw:receivedWorkCount ${Number(s.received)}`
      +(s.reported!==undefined?`; fw:reportedWorkCount ${Number(s.reported)}`:'')
      // HOW FAR IT READ (2026-11-30, every page): the requests it took, and why it stopped before the end where it did.
      +(s.pages!==undefined?`; fw:pagesRead ${Number(s.pages)}`:'')+(s.stopped?`; fw:readStoppedBecause ${lit(s.stopped)}`:'')
      +`; prov:startedAtTime ${lit(s.startedAt)}^^xsd:dateTime; prov:endedAtTime ${lit(s.endedAt)}^^xsd:dateTime ].\n`).join('');
  const table:DataTable={kind:'data-table',keys:[...WORK_COLUMNS],valueField:'cited_by',record:{one:'work',many:'works'},
    // WHAT THE FLOW DIAGRAM'S FIRST BOXES COUNT (0.225): what each source sent, the works once duplicates by DOI were
    // counted once, and the works added by hand, which PRISMA 2020 counts as found by other methods.
    literature:{works:linked,identification:{sources:search.sources.map(s=>({name:SOURCE_NAMES[s.source],received:Number(s.received)||0})),
      afterDuplicates:search.works.length,added:added.map(a=>({work:a.work.key,via:a.via}))}},
    rows,rowCount:rows.length,missingValueCount:rows.filter(r=>r.value===null).length,primaryKey:['work'],numericKeys:{year:'year'},
    columns:{work:{label:'Work',origin:'practitioner',confirmed:false,description:'Its DOI, or a source’s own identifier where it has none.'},
      cited_by:{label:'Cited by',origin:'practitioner',confirmed:false,description:'Citations counted by the index named in cited by source, on the day of the search. An index counts only the citing works it holds, so two indexes’ counts in one column may not be added. Empty is no count, not a count of zero.'},
      cited_by_source:{label:'Cited by source',origin:'practitioner',confirmed:false,description:'The index whose citation count this row holds.'},
      retracted:{label:'Retracted',origin:'practitioner',confirmed:false,description:'Whether a source here marked the work retracted. Empty means no source here checked, which is not the same as not retracted.'},
      retraction_checked_by:{label:'Retraction checked by',origin:'practitioner',confirmed:false,description:'The source that stated whether the work is retracted.'},
      found_in:{label:'Found in',origin:'practitioner',confirmed:false,description:'Every source that returned it.'},
      venue_type:{label:'Venue type',origin:'practitioner',confirmed:false,description:'The type of its venue as the source in typed by stated it: journal, repository, ebook platform…. Empty where it stated none.'},
      work_type:{label:'Work type',origin:'practitioner',confirmed:false,description:'The type of the work as the source in typed by stated it: article, preprint, dataset…. Empty where it stated none.'},
      typed_by:{label:'Typed by',origin:'practitioner',confirmed:false,description:'The source whose venue type and work type these are; each source has its own words for them.'}}};
  return {value:table,receipt:{nodeId:node.id,kind:'computation',facts,input:facts,rules:'',conclusions:[],
    method:`The works a literature search found for the terms, as kept on ${search.startedAt.slice(0,10)}. ${notes.join(' ')}`}};
}
