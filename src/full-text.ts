/** A WORK'S FULL TEXT, READ AND MARKED (experiment 240, 2026-12-02). For an open-access article Europe PMC holds, its
 *  full text as JATS XML, fetched when the person asks and drawn by section in Appraise works; a passage the person
 *  selects is kept as a quote with where it came from. Any web address cannot be read this way: a browser keeps another
 *  site's page apart from Fieldwork's. Europe PMC answers a browser from any site (`access-control-allow-origin: *`).
 *
 *  A passage is kept by the W3C Web Annotation Data Model's TextQuoteSelector: the exact words, with up to 32
 *  characters before and after, so it can be found again in a later copy of the text, and a reader can check it.
 *
 *  The JATS reader, which needs the page's DOM, is full-text-jats.ts, so this module stays readable in a worker's type check. */

export const EUROPE_PMC='https://www.ebi.ac.uk/europepmc/webservices/rest';

/** The W3C Web Annotation Data Model's TextQuoteSelector (https://www.w3.org/TR/annotation-model/#text-quote-selector). */
export interface TextQuoteSelector {type:'TextQuoteSelector'; exact:string; prefix:string; suffix:string}
/** A part of the article: a section, or a table or figure as a part of its own (0.217), whose paragraphs are its
 *  caption's and its notes', and a table's cells its rows. A figure's image is not fetched. */
export interface Section {title:string; paragraphs:string[]; kind?:'table'|'figure'; rows?:string[][]}
export interface Article {pmcid:string; title:string; licence:string; licenceUrl?:string; sections:Section[]}
export type FullText={status:'read';article:Article}|{status:'not-held';said:string}|{status:'unavailable';said:string};

const CONTEXT=32;
/** Text as a reader sees it: runs of white space as one space, trimmed. */
export const plain=(s:string)=>s.replace(/\s+/g,' ').trim();

/** The selector for the characters [start, end) of a paragraph's text. */
export function quoteSelector(text:string,start:number,end:number):TextQuoteSelector{
  if(!(start>=0&&end<=text.length&&end>start))throw new Error('Select some words of one paragraph to keep.');
  return {type:'TextQuoteSelector',exact:text.slice(start,end),prefix:text.slice(Math.max(0,start-CONTEXT),start),suffix:text.slice(end,end+CONTEXT)};
}

/** Where a selector's words are in a text: the start of the match whose context agrees most, or -1 where the words are
 *  not there. An exact match with its prefix and suffix is taken first; the words alone, the first time, otherwise. */
export function findQuote(text:string,s:Pick<TextQuoteSelector,'exact'|'prefix'|'suffix'>):number{
  let best=-1,score=-1;
  for(let at=text.indexOf(s.exact);at>=0;at=text.indexOf(s.exact,at+1)){
    const before=text.slice(Math.max(0,at-s.prefix.length),at),after=text.slice(at+s.exact.length,at+s.exact.length+s.suffix.length);
    const here=(before===s.prefix?2:0)+(after===s.suffix?1:0);
    if(here>score){best=at;score=here;}
    if(score===3)break;
  }
  return best;
}

/** A licence as a reader names it: the Creative Commons licence a statement or its address names (CC BY, CC BY-NC
 *  4.0...), or the statement itself where it names none. */
export function licenceName(statement:string,url?:string):string{
  const fromUrl=url?/creativecommons\.org\/(?:licenses|publicdomain)\/([a-z-]+)\/?([\d.]+)?/i.exec(url):null;
  if(fromUrl)return fromUrl[1]==='zero'?'CC0':`CC ${fromUrl[1]!.toUpperCase()}${fromUrl[2]?` ${fromUrl[2]}`:''}`;
  const inText=/\((CC[ -](?:BY|0)[A-Z -]*?)\)/.exec(statement)??/\b(CC[ -]BY(?:-[A-Z]{2})*(?: \d\.\d)?)\b/.exec(statement);
  return inText?inText[1]!.replace(/^CC-/,'CC '):statement;
}

/** The PMC identifier for a DOI, from Europe PMC's search; null where Europe PMC holds no open full text for it. */
async function pmcidFor(doi:string,fetcher:typeof fetch):Promise<string|null>{
  const r=await fetcher(`${EUROPE_PMC}/search?query=${encodeURIComponent(`DOI:"${doi}"`)}&format=json&resultType=lite`);
  if(!r.ok)throw Object.assign(new Error(`Europe PMC answered ${r.status}`),{unavailable:true});
  const hit=((await r.json()) as {resultList?:{result?:{pmcid?:string;isOpenAccess?:string;inEPMC?:string}[]}}).resultList?.result?.find(x=>x.pmcid);
  return hit&&hit.isOpenAccess==='Y'&&hit.inEPMC==='Y'?hit.pmcid!:null;
}

/** A work's full text, asked of Europe PMC by its PMC identifier or, lacking one, its DOI. Not held, and unavailable now,
 *  are said apart: the first is about the work, the second about the service at this moment (it answered 503 twice on
 *  2026-12-02, then 200 minutes later). */
export async function fetchFullText(ids:{pmcid?:string;doi?:string},read:(xml:string,pmcid:string)=>Article,fetcher:typeof fetch=fetch):Promise<FullText>{
  const unavailable=(why:string):FullText=>({status:'unavailable',said:`Europe PMC could not be reached just now (${why}). Try again in a few minutes.`});
  try{
    const pmcid=ids.pmcid??(ids.doi?await pmcidFor(ids.doi,fetcher):null);
    if(!pmcid)return {status:'not-held',said:'Europe PMC holds no open full text for this work. Read it at its DOI.'};
    const r=await fetcher(`${EUROPE_PMC}/${encodeURIComponent(pmcid)}/fullTextXML`);
    if(r.status===404)return {status:'not-held',said:`Europe PMC holds no full text for ${pmcid}. Read it at its DOI.`};
    if(!r.ok)return unavailable(`it answered ${r.status}`);
    return {status:'read',article:read(await r.text(),pmcid)};
  }catch(error){
    if((error as {unavailable?:boolean}).unavailable||error instanceof TypeError)return unavailable(error instanceof Error?error.message:String(error));
    throw error;
  }
}
