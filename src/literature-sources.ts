/** The literature sources' names, apart from the search so the Inspector can name them without loading it. */
import type {RecordedSource} from './literature-query.js';
export const SOURCE_NAMES:Record<RecordedSource,string>={openalex:'OpenAlex','europe-pmc':'Europe PMC',pmc:'PubMed Central',pubmed:'PubMed',
  'semantic-scholar':'Semantic Scholar'};

/** WHAT A KEPT SEARCH MUST BE, READ AS DATA (an outside review of 0.203 to 0.210, 2026-12-02): a saved file's counts went
 *  into Configure's markup through toLocaleString, which passes a string through, and into the receipt's N3 unquoted.
 *  Each count a whole number, each source one Fieldwork searches, each outcome one of three, every text a string. A
 *  reason where the search cannot be read, null where it can. */
export function keptSearchProblem(search:unknown):string|null{
  const s=search as {items?:unknown;added?:unknown};
  if(!s||typeof s!=='object'||!Array.isArray(s.items))return 'it holds no list of searches';
  const text=(v:unknown)=>typeof v==='string',count=(v:unknown)=>Number.isSafeInteger(v)&&(v as number)>=0;
  const optional=(v:unknown,ok:(v:unknown)=>boolean)=>v===undefined||ok(v);
  for(const [i,run] of (s.items as unknown[]).entries()){
    const r=run as Record<string,unknown>|null,at=`search ${i+1}`;
    if(!r||typeof r!=='object')return `${at} is not a search`;
    // An identifier only where it has one: searches kept before it was written have none.
    if(!optional(r.id,text)||!text(r.startedAt)||!text(r.endedAt))return `${at} lacks its times`;
    const by=r.by as {name?:unknown;id?:unknown}|undefined;
    if(!by||!text(by.name)||!optional(by.id,text))return `${at} does not name who searched`;
    if(!Array.isArray(r.sources)||!Array.isArray(r.works))return `${at} lacks its sources or works`;
    for(const src of r.sources as unknown[]){
      const x=src as Record<string,unknown>|null;
      if(!x||typeof x!=='object'||!Object.hasOwn(SOURCE_NAMES,String(x.source)))return `${at} names a source Fieldwork does not search`;
      if(!['answered','refused','failed'].includes(String(x.outcome)))return `${at} records an outcome that is not answered, refused or failed`;
      if(!count(x.received)||!optional(x.reported,count)||!optional(x.pages,count))return `${at} holds a count that is not a whole number`;
      if(!text(x.request)||!text(x.startedAt)||!text(x.endedAt)||!optional(x.message,text)||!optional(x.stopped,text)
        ||!optional(x.notes,v=>Array.isArray(v)&&v.every(text)))return `${at} holds a field that is not text`;
    }
    for(const w of r.works as unknown[])
      if(!w||typeof w!=='object'||!text((w as {key?:unknown}).key))return `${at} holds a work with no key`;
  }
  if(s.added!==undefined){
    if(!Array.isArray(s.added))return 'its works added by hand are not a list';
    for(const a of s.added as unknown[]){const x=a as Record<string,unknown>|null;
      if(!x||typeof x!=='object'||!x.work||typeof x.work!=='object'||!text((x.work as {key?:unknown}).key)
        ||!text((x.by as {name?:unknown}|undefined)?.name)||!text(x.at)||!text(x.via))return 'a work added by hand is missing who, when or where';}
  }
  return null;
}
