import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {termsQuery,readOpenAlex,readEuropePmc,readPmc,readCrossref,mergeWorks,searchLiterature,keyHeaders,
  literatureTable,normalDoi,WORK_COLUMNS} from '../build/literature-search.js';
import {validateWorkflow,executeWorkflow} from '../build/core.js';
import {blankWorkflow} from '../build/study-area.js';

/** FIND LITERATURE FOR EACH TERM (experiment 232). Every answer here is one the sources gave to the Ebola, bats and mining
 *  search, recorded once and trimmed to five works (OpenAlex and Europe PMC on 2026-11-28, PubMed Central on 2026-11-30),
 *  so no test reaches a network. */
const recorded=source=>JSON.parse(readFileSync(new URL(`./fixtures/literature/ebola-bats-mining-${source}.json`,import.meta.url)));
const OA=recorded('openalex'),EPMC=recorded('europe-pmc'),PMC=recorded('pmc'),PMCS=recorded('pmc-summary');
const termsTable=()=>({kind:'data-table',keys:['concept','term'],valueField:'n',rowCount:6,missingValueCount:6,
  rows:[['disease','Ebola'],['disease','Ebola virus disease'],['reservoir','bats'],['reservoir','fruit bats'],
    ['exposure','mining'],['exposure','']].map(([concept,term])=>({key:{concept,term},value:null}))});
const query={blocks:termsQuery(termsTable(),'concept','term'),years:{from:2014,to:2024}};
const answers={openalex:OA,'europe-pmc':EPMC,pmc:PMC,'pmc-summary':PMCS};
// THE RECORDED ANSWERS ARE FIRST PAGES (2026-11-30, every page read): a later page is answered with nothing, as a source
// at its end answers, so these tests read one page each.
const later=url=>{const p=new URL(url).searchParams;
  return (p.get('cursor')&&p.get('cursor')!=='*')||p.get('page')||(p.get('cursorMark')&&p.get('cursorMark')!=='*')||p.get('retstart');};
const empty={openalex:b=>({...b,results:[]}),'europe-pmc':b=>({...b,resultList:{result:[]}}),pmc:b=>({esearchresult:{...b.esearchresult,idlist:[]}})};
const fetchFrom=(log=[])=>async(url,headers)=>{log.push({url,headers});
  const source=url.includes('openalex')?'openalex':url.includes('europepmc')?'europe-pmc':url.includes('esummary')?'pmc-summary':'pmc';
  const a=answers[source];
  return {status:a.status,body:later(url)&&empty[source]?empty[source](a.body):a.body};};
const noWait=async()=>{};
let tick=0;const now=()=>new Date(Date.UTC(2026,10,28,12,0,tick++));
const ME={name:'A. Practitioner',id:'0000-0000-0000-0000'};

test('the terms table makes the concept blocks, in the order the table names them, blanks left out',()=>{
  assert.deepEqual(termsQuery(termsTable(),'concept','term'),[
    {concept:'disease',terms:['Ebola','Ebola virus disease']},{concept:'reservoir',terms:['bats','fruit bats']},
    {concept:'exposure',terms:['mining']}]);
  assert.throws(()=>termsQuery(termsTable(),'topic','term'),/no "topic" column/);
});

test('each source\'s own answer is read into works, with what it reported holding',()=>{
  const oa=readOpenAlex(OA.body),ep=readEuropePmc(EPMC.body),pm=readPmc(PMCS.body,582);
  assert.equal(oa.reported,953);assert.equal(ep.reported,369);assert.equal(pm.reported,582);
  assert.equal(oa.works.length,5);assert.equal(ep.works.length,5);assert.equal(pm.works.length,5);
  const first=oa.works[0];
  assert.equal(first.title,'Mapping the zoonotic niche of Ebola virus disease in Africa');
  assert.equal(first.doi,'10.7554/elife.04395');assert.equal(first.openAccess,true);
  assert.match(first.openAccessDetail,/OpenAlex: gold/);
  assert.ok(first.abstract.length>200,'the abstract rebuilt from its inverted index');
  const e=ep.works[0];
  assert.equal(e.doi,'10.1136/bmjph-2024-001267');assert.equal(e.ids.pmid,'40018565');assert.equal(e.openAccess,true);
  const p=pm.works[0];
  assert.equal(p.doi,'10.1017/s1740022820000303');assert.match(p.ids.pmcid,/^PMC\d+$/);
  assert.equal(p.openAccessDetail,'PubMed Central: free to read','free to read, which is not an open-access licence');
  assert.equal(p.foundIn[0],'pmc');
});

test('a DOI is one work however many sources found it, and the sources are all named',()=>{
  assert.equal(normalDoi('https://doi.org/10.7554/ELIFE.04395'),'10.7554/elife.04395');
  const a={key:'10.1/x',doi:'10.1/x',title:'T',authors:'A',ids:{openalex:'W1'},foundIn:['openalex'],openAccessDetail:'OpenAlex: gold'};
  const b={key:'10.1/x',doi:'10.1/x',title:'T.',authors:'A',year:2020,ids:{pmid:'9'},foundIn:['europe-pmc'],openAccessDetail:'Europe PMC: cc by'};
  const c={key:'pmc:PMC1',title:'U',authors:'B',ids:{pmcid:'PMC1'},foundIn:['pmc']};
  const merged=mergeWorks([[a],[b,c]]);
  assert.equal(merged.length,2);
  assert.deepEqual(merged[0].foundIn,['openalex','europe-pmc']);
  assert.deepEqual(merged[0].ids,{pmid:'9',openalex:'W1'});
  assert.equal(merged[0].year,2020,'filled from the second source');
  assert.equal(merged[0].openAccessDetail,'OpenAlex: gold; Europe PMC: cc by');
});

test('a search: refused with no identity open, and kept, dated and attributed with one',async()=>{
  await assert.rejects(searchLiterature({query,sources:['openalex'],by:undefined,fetchJson:fetchFrom()}),/Open your identity/);
  const log=[];
  const run=await searchLiterature({query,sources:['openalex','europe-pmc','pmc'],by:ME,now,wait:noWait,
    fetchJson:fetchFrom(log),keys:{openalex:'oa-key'}});
  assert.equal(run.by.name,'A. Practitioner');
  assert.match(run.startedAt,/^2026-11-28T12:00:\d\d\.000Z$/);
  assert.deepEqual(run.sources.map(s=>[s.source,s.outcome,s.received,s.reported]),
    [['openalex','answered',5,953],['europe-pmc','answered',5,369],['pmc','answered',5,582]]);
  // These three first pages share no DOI, so nothing merges: 15 works, each found once.
  assert.equal(run.works.length,new Set(run.works.map(w=>w.key)).size);
  assert.equal(run.works.length,15);
  // PUBMED CENTRAL: THE IDS, THEN THEIR SUMMARIES, and what Entrez made of the query kept with the search.
  const pmcAsked=log.filter(l=>/eutils/.test(l.url)).map(l=>l.url);
  assert.match(pmcAsked[0],/esearch\.fcgi/);assert.match(pmcAsked.at(-1),/esummary\.fcgi/);
  assert.ok(run.sources[2].notes.some(n=>/^PubMed Central searched: /.test(n)));
  // THE KEYS TRAVEL IN HEADERS, NEVER IN AN ADDRESS.
  for(const l of log)assert.deepEqual(l.headers,/openalex/.test(l.url)?{Authorization:'Bearer oa-key'}:{},l.url);
  for(const {url} of log)assert.doesNotMatch(url,/oa-key/);
  for(const s of run.sources)assert.doesNotMatch(s.request,/key/i);
});

test('PubMed Central: a refused summary is named, and none found asks for no summary',async()=>{
  const refused=await searchLiterature({query,sources:['pmc'],by:ME,now,wait:noWait,
    fetchJson:async url=>url.includes('esummary')?{status:503,body:{}}:{status:200,body:PMC.body}});
  assert.equal(refused.sources[0].outcome,'refused');assert.match(refused.sources[0].message,/answered 503/);
  const asked=[];
  const none=await searchLiterature({query,sources:['pmc'],by:ME,now,wait:noWait,
    fetchJson:async url=>{asked.push(url);return {status:200,body:{esearchresult:{count:'0',idlist:[]}}};}});
  assert.equal(none.sources[0].outcome,'answered');assert.equal(none.sources[0].reported,0);
  assert.equal(asked.length,1,'no summary asked for');
});

test('OpenAlex\'s spent day is named at once, and a source that cannot be reached is a failure, not nothing found',async()=>{
  let asked=0;
  const run=await searchLiterature({query,sources:['openalex','europe-pmc'],by:ME,now,wait:async()=>{throw new Error('no wait');},
    fetchJson:async url=>{if(url.includes('openalex')){asked++;return {status:429,body:{}};}throw new Error('network down');}});
  assert.equal(asked,1);
  assert.match(run.sources[0].message,/day's allowance is used up/);
  assert.match(run.sources[0].message,/a key in Credentials/);
  assert.equal(run.sources[1].outcome,'failed');
  assert.match(run.sources[1].message,/could not be reached: network down/);
});

test('keys go only where each source takes them',()=>{
  assert.deepEqual(keyHeaders('openalex','k'),{Authorization:'Bearer k'});
  assert.deepEqual(keyHeaders('pmc','k'),{});
  assert.deepEqual(keyHeaders('europe-pmc','k'),{});
  assert.deepEqual(keyHeaders('openalex',undefined),{});
});

const workflow=search=>{const w=blankWorkflow();
  w.nodes=[{id:'terms',type:'table_input',x:20,y:20,params:{label:'Search terms',keys:['concept','term'],valueField:'n',data:termsTable()}},
    {id:'lit',type:'find_literature_for_terms',x:300,y:20,params:{label:'Find literature for each term',conceptColumn:'concept',
      termColumn:'term',sources:['openalex','europe-pmc','pmc'],...(search?{search}:{})}},
    {id:'out',type:'table_output',x:600,y:20,params:{label:'Works'}}];
  w.edges=[{id:'a',from:'terms',to:'lit',port:'terms'},{id:'b',from:'lit',to:'out',port:'table'}];return w;};

test('a run reads the last search kept and never searches; with none, it says to search first',async()=>{
  const first=await searchLiterature({query,sources:['europe-pmc'],by:ME,now,wait:noWait,fetchJson:fetchFrom()});
  const second=await searchLiterature({query,sources:['openalex','europe-pmc','pmc'],by:ME,now,wait:noWait,fetchJson:fetchFrom()});
  const node={id:'lit',type:'find_literature_for_terms',params:{label:'L',conceptColumn:'concept',termColumn:'term',
    sources:['openalex'],search:{items:[first,second]}}};
  const {value,receipt}=literatureTable(node,'r1','terms');
  assert.deepEqual(value.keys,[...WORK_COLUMNS]);
  assert.equal(value.rows.length,second.works.length,'the last search, not the first');
  assert.equal(value.valueField,'cited_by');
  assert.match(receipt.method,/Searched by A\. Practitioner/);
  assert.match(receipt.method,/OpenAlex 5 of 953/);
  assert.match(receipt.method,/NOT EVIDENCE FOR THE QUESTION/);
  assert.match(receipt.facts,/prov:startedAtTime "2026-11-28T12:00:\d\d\.000Z"\^\^xsd:dateTime/);
  assert.match(receipt.facts,/fw:searchStrategy/);
  assert.throws(()=>literatureTable({...node,params:{...node.params,search:undefined}},'r1','terms'),/Nothing has been searched yet/);
  const run=await executeWorkflow(validateWorkflow(workflow({items:[second]})),async()=>[]);
  const table=run.outputs.find(o=>o.nodeId==='out');
  assert.ok(table,'the run reached the table output');
});

/** PR #12 review, 2026-11-29. */
test('a source that answers 200 with something that is not its result is a failure, not "nothing found"',async()=>{
  const run=await searchLiterature({query,sources:['openalex','europe-pmc','pmc'],by:ME,now,wait:noWait,
    fetchJson:async url=>url.includes('openalex')?{status:200,body:null}
      :url.includes('europepmc')?{status:200,body:{hitCount:0,resultList:{result:[]}}}:{status:200,body:{oops:true}}});
  assert.deepEqual(run.sources.map(s=>s.outcome),['failed','answered','failed']);
  assert.match(run.sources[0].message,/not a list of works/);
  assert.equal(run.sources[1].reported,0,'a valid empty answer is an answer');
});

test('a saved search credits the connected terms table only when it holds the terms that were searched',async()=>{
  const search=await searchLiterature({query,sources:['europe-pmc'],by:ME,now,wait:noWait,fetchJson:fetchFrom()});
  const node={id:'lit',type:'find_literature_for_terms',params:{label:'L',conceptColumn:'concept',termColumn:'term',
    sources:['europe-pmc'],years:{from:2014,to:2024},search:{items:[search]}}};
  const same=literatureTable(node,'r1','terms',termsTable());
  assert.match(same.receipt.facts,/prov:used <urn:fieldwork:run:r1:terms>/);
  const other={kind:'data-table',keys:['concept','term'],valueField:'',rowCount:1,missingValueCount:0,
    rows:[{key:{concept:'place',term:'Coastal paths'},value:null}]};
  const changed=literatureTable(node,'r1','terms',other);
  assert.doesNotMatch(changed.receipt.facts,/prov:used/);
  assert.match(changed.receipt.method,/not the terms that were searched/);
  assert.equal(changed.value.rows.length,search.works.length,'the saved results are still what the run reads');
});

/** SEMANTIC SCHOLAR LEFT ON 2026-11-30 (the practitioner: "It's not very reliable"). A step saved with it opens without
 *  it; its kept searches still name what it found. */
test('a step saved with Semantic Scholar opens without it, and its kept search is untouched',async()=>{
  const old=await searchLiterature({query,sources:['europe-pmc'],by:ME,now,wait:noWait,fetchJson:fetchFrom()});
  old.sources.push({source:'semantic-scholar',request:'https://api.semanticscholar.org/graph/v1/paper/search/bulk',
    startedAt:old.startedAt,endedAt:old.endedAt,outcome:'answered',received:1,notes:[]});
  old.works.push({key:'semantic-scholar:abc',title:'A work only it found',authors:'B',ids:{semanticScholar:'abc'},foundIn:['semantic-scholar']});
  const w=workflow({items:[old]});w.nodes[1].params.sources=['openalex','semantic-scholar'];
  const opened=validateWorkflow(w);
  assert.deepEqual(opened.nodes[1].params.sources,['openalex']);
  const {value}=literatureTable(opened.nodes[1],'r1','terms');
  assert.ok(value.rows.some(r=>r.key.found_in==='Semantic Scholar'),'still named as the source that found it');
});

/** A WORK FOUND BY HAND, ADDED BY ITS DOI (2026-11-30): what Crossref says it is, then in the run's table with who added
 *  it, when and from which search; a DOI the search found already is not listed twice. Crossref recorded the same day. */
test('a work added by DOI is read from Crossref and joins the run\'s table, once',async()=>{
  const CR=JSON.parse(readFileSync(new URL('./fixtures/literature/crossref-scielo-bats.json',import.meta.url)));
  const work=readCrossref(CR.body);
  assert.equal(work.doi,'10.1590/0074-02760150048');
  assert.match(work.title,/^Bats and zoonotic viruses/);
  assert.equal(work.year,2015);assert.equal(work.venue,'Memórias do Instituto Oswaldo Cruz');
  assert.equal(readCrossref({status:'ok'}),undefined,'an answer that is not a work');
  const search=await searchLiterature({query,sources:['openalex'],by:ME,now,wait:noWait,fetchJson:fetchFrom()});
  const dup=search.works[0];
  const node={id:'lit',type:'find_literature_for_terms',params:{label:'L',conceptColumn:'concept',termColumn:'term',sources:['openalex'],
    search:{items:[search],added:[{work,by:ME,at:'2026-11-30T10:00:00.000Z',via:'SciELO'},
      {work:{...dup,foundIn:[]},by:ME,at:'2026-11-30T10:01:00.000Z',via:'Google Scholar'}]}}};
  const {value,receipt}=literatureTable(node,'r1','terms');
  assert.equal(value.rows.length,search.works.length+1,'the duplicate is not listed twice');
  const row=value.rows.find(r=>r.key.doi==='10.1590/0074-02760150048');
  assert.equal(row.key.found_in,'by hand in SciELO, added by A. Practitioner');
  assert.match(receipt.method,/1 work added by DOI, found by hand: 10\.1590\/0074-02760150048 \(SciELO, by A\. Practitioner/);
  assert.match(receipt.facts,/fw:addedWorkCount 1/);
});

/** PR #14's Copilot review, sixth round (2026-11-30): IDs, then a summary that is not one. */
test('PubMed Central: a summary carrying an error, or missing its records, is not an answer',async()=>{
  const found={esearchresult:{count:'2',idlist:['111','222']}};
  const failed=await searchLiterature({query,sources:['pmc'],by:ME,now,wait:noWait,
    fetchJson:async url=>url.includes('esummary')?{status:200,body:{error:'Database is not supported'}}:{status:200,body:found}});
  assert.equal(failed.sources[0].outcome,'failed');
  assert.match(failed.sources[0].message,/did not describe them: Database is not supported/);
  const partial=await searchLiterature({query,sources:['pmc'],by:ME,now,wait:noWait,
    fetchJson:async url=>url.includes('esummary')?{status:200,body:{result:{uids:['111'],111:{title:'One.'}}}}:{status:200,body:found}});
  assert.equal(partial.sources[0].outcome,'answered');
  assert.equal(partial.sources[0].received,1);
  assert.ok(partial.sources[0].notes.some(n=>/described 1 of the 2 works/.test(n)));
});

/** EVERY PAGE (2026-11-30, literature as data, the first gap of experiment 234's spike: the first page is ranked by
 *  relevance, so a curve or a ranking drawn from it is of the ranking). Made-up sources of several pages. */
import {OPENALEX_KEYLESS_LIMIT,PMC_GAP_MS} from '../build/literature-search.js';
const oaPage=(from,count,total,next)=>({status:200,body:{meta:{count:total,next_cursor:next??null},
  results:Array.from({length:count},(_,i)=>({id:`https://openalex.org/W${from+i}`,title:`Work ${from+i}`}))}});
test('OpenAlex with a key reads every page by cursor',async()=>{
  const asked=[];
  const run=await searchLiterature({query,sources:['openalex'],by:ME,now,wait:noWait,keys:{openalex:'k'},
    fetchJson:async url=>{asked.push(new URL(url).searchParams.get('cursor'));const c=new URL(url).searchParams.get('cursor');
      return c==='*'?oaPage(0,200,450,'c2'):c==='c2'?oaPage(200,200,450,'c3'):oaPage(400,50,450,null);}});
  assert.deepEqual(asked,['*','c2','c3']);
  assert.deepEqual([run.sources[0].received,run.sources[0].reported,run.sources[0].pages,run.sources[0].stopped],[450,450,3,undefined]);
  assert.equal(run.works.length,450);
});
test('OpenAlex without a key reads 10,000 by page number and says how many more a key would reach',async()=>{
  let asked=0;
  const run=await searchLiterature({query,sources:['openalex'],by:ME,now,wait:noWait,
    fetchJson:async url=>{asked++;const page=Number(new URL(url).searchParams.get('page')??'1');return oaPage((page-1)*200,200,25000);}});
  assert.equal(asked,OPENALEX_KEYLESS_LIMIT/200);
  assert.equal(run.sources[0].received,10000);
  assert.match(run.sources[0].stopped,/10,000 works without a key; 15,000 more need an OpenAlex key in Credentials/);
});
test('Europe PMC reads every page by its cursor, and stops where the cursor stops moving',async()=>{
  const page=(mark,ids,next)=>({status:200,body:{hitCount:3,nextCursorMark:next,resultList:{result:ids.map(id=>({id,source:'MED',title:`T${id}`}))}}});
  const run=await searchLiterature({query,sources:['europe-pmc'],by:ME,now,wait:noWait,
    fetchJson:async url=>{const m=new URL(url).searchParams.get('cursorMark');return m==='*'?page(m,['1','2'],'A'):page(m,['3'],'A');}});
  assert.deepEqual([run.sources[0].received,run.sources[0].pages],[3,2]);
});
test('a search stopped part way keeps what it read and says so; a page refused part way does too',async()=>{
  const stop=new AbortController();
  const run=await searchLiterature({query,sources:['openalex'],by:ME,now,wait:noWait,keys:{openalex:'k'},signal:stop.signal,
    onProgress:p=>{if(p.received>=200)stop.abort();},
    fetchJson:async url=>{const c=new URL(url).searchParams.get('cursor');return c==='*'?oaPage(0,200,600,'c2'):oaPage(200,200,600,'c3');}});
  assert.deepEqual([run.sources[0].outcome,run.sources[0].received],['answered',200]);
  assert.match(run.sources[0].stopped,/Stopped when asked, after 200 of 600 works/);
  const refused=await searchLiterature({query,sources:['openalex'],by:ME,now,wait:noWait,keys:{openalex:'k'},
    fetchJson:async url=>new URL(url).searchParams.get('cursor')==='*'?oaPage(0,200,600,'c2'):{status:503,body:{}}});
  assert.deepEqual([refused.sources[0].outcome,refused.sources[0].received],['answered',200]);
  assert.match(refused.sources[0].stopped,/refused page 2 \(503\); the 200 works read before it are kept/);
});
test('PubMed Central: the IDs, then their summaries 200 at a time, a third of a second apart',async()=>{
  const ids=Array.from({length:450},(_,i)=>String(1000+i)),batches=[],waits=[];
  const run=await searchLiterature({query,sources:['pmc'],by:ME,now,wait:async ms=>{waits.push(ms);},
    fetchJson:async url=>{
      if(url.includes('esearch'))return {status:200,body:{esearchresult:{count:'450',idlist:ids}}};
      const asked=new URL(url).searchParams.get('id').split(',');batches.push(asked.length);
      return {status:200,body:{result:{uids:asked,...Object.fromEntries(asked.map(id=>[id,{title:`T${id}`}]))}}};}});
  assert.deepEqual(batches,[200,200,50]);
  assert.ok(waits.every(ms=>ms===PMC_GAP_MS)&&waits.length===3);
  assert.deepEqual([run.sources[0].received,run.sources[0].reported,run.sources[0].pages],[450,450,4]);
});

/** JOURNALS BY ISSN (2026-11-30, the second gap of experiment 234's spike: by name, Total within groups found "BMJ Global
 *  Health" and "BMJ global health" as two journals). */
import {linkJournals} from '../build/literature-search.js';
test('each source\'s ISSNs are kept, and OpenAlex\'s linking ISSN and name are given to the same journal from any source',()=>{
  const oa=readOpenAlex(OA.body).works[0],ep=readEuropePmc(EPMC.body).works[0];
  assert.equal(oa.issn,'2050-084X');assert.equal(oa.journal,'eLife');
  assert.deepEqual(ep.issns,['2753-4294']);assert.equal(ep.journal,undefined,'Europe PMC names no linking ISSN');
  const bmj=(venue,issns,openalex)=>({key:venue+issns,title:'t',authors:'',venue,issn:issns[0],issns,
    ...(openalex?{journal:'BMJ Global Health',issn:'2059-7908'}:{}),ids:openalex?{openalex:'W1'}:{},foundIn:[openalex?'openalex':'europe-pmc']});
  const linked=linkJournals([bmj('BMJ Global Health',['2059-7908'],true),bmj('BMJ global health',['2059-7908'],false),
    bmj('Another journal',['1234-5678'],false)]);
  assert.deepEqual(linked.map(w=>[w.venue,w.issn,w.journal]),[
    ['BMJ Global Health','2059-7908','BMJ Global Health'],['BMJ global health','2059-7908','BMJ Global Health'],
    ['Another journal','1234-5678',undefined]]);
});
test('the works table has the journal\'s ISSN and name beside each source\'s own spelling',async()=>{
  const search=await searchLiterature({query,sources:['openalex','europe-pmc'],by:ME,now,wait:noWait,fetchJson:fetchFrom()});
  const {value}=literatureTable({id:'lit',type:'find_literature_for_terms',params:{label:'L',conceptColumn:'concept',termColumn:'term',
    sources:['openalex'],search:{items:[search]}}},'r1','terms');
  const elife=value.rows.find(r=>r.key.venue==='eLife');
  assert.deepEqual([elife.key.issn,elife.key.journal],['2050-084X','eLife']);
  assert.ok(value.rows.filter(r=>r.key.issn).length>=8,'most works carry an ISSN');
});

/** EVERY AUTHOR, AS EACH SOURCE DESCRIBED THEM, AND THE WORKS AS JSON LINES (2026-11-30: "Perhaps save this as JSON or
 *  JSONL to capture the details of the results"). */
import {worksJsonl} from '../build/literature-search.js';
test('every author is kept: OpenAlex with ORCID, institution, ROR and country; Europe PMC with affiliations as written',()=>{
  const oa=readOpenAlex(OA.body).works[0],ep=readEuropePmc(EPMC.body).works[0],pm=readPmc(PMCS.body).works[0];
  const first=oa.authorships[0];
  assert.deepEqual([first.name,first.orcid,first.position],['David M. Pigott','0000-0002-6731-4034','first']);
  assert.deepEqual(first.institutions[0],{name:'University of Oxford',ror:'052gg0110',openalex:'I40120149',country:'GB'});
  assert.deepEqual(first.countries,['GB']);
  assert.equal(oa.authorships.length,OA.body.results[0].authorships.length,'every author, not three');
  assert.equal(ep.authorships[0].orcid,'0000-0003-3771-0527');
  assert.match(ep.authorships[0].affiliations[0],/Makerere University/);
  assert.equal(ep.authorships[0].countries,undefined,'no country inferred from text');
  assert.deepEqual(Object.keys(pm.authorships[0]),['name']);
});
/** OPENALEX'S OWN IDS (2026-12-04, the practitioner: "Can we assign a UUID also for authors and organizations so those
 *  without ORCIDs and RORs can still be joined with other tables?"). OpenAlex names every author and institution it has
 *  matched; on a bats-and-mines search 26% of author rows had its ID and no ORCID. Kept as OpenAlex gave them, bare. */
test('OpenAlex\'s author and institution IDs are kept, with or without an ORCID; an author OpenAlex did not match has none',()=>{
  const works=readOpenAlex(OA.body).works;
  assert.equal(works[0].authorships[0].openalex,'A5059822337');
  const hailu=works[1].authorships[0];
  assert.deepEqual([hailu.name,hailu.orcid,hailu.openalex],['Hailu Hambese',undefined,'A5050845626']);
  assert.deepEqual(works[2].authorships[9].institutions.map(i=>i.openalex),['I179420787','I185790649']);
  const mylne=works[0].authorships[2];
  assert.deepEqual([mylne.name,mylne.openalex],['Adrian Mylne',undefined]);
});
test('in the JSON lines an author with no ORCID iD but an OpenAlex ID is that ID\'s IRI',async()=>{
  const run=await searchLiterature({query,sources:['openalex'],by:ME,now,wait:noWait,fetchJson:fetchFrom()});
  const lines=worksJsonl(run).trimEnd().split('\n').map(l=>JSON.parse(l));
  const all=lines.flatMap(w=>w.authorships??[]);
  const hailu=all.find(a=>a.name==='Hailu Hambese'),mylne=all.find(a=>a.name==='Adrian Mylne'),pigott=all.find(a=>a.name==='David M. Pigott');
  assert.equal(hailu['@id'],'https://openalex.org/A5050845626');
  assert.equal(pigott['@id'],'https://orcid.org/0000-0002-6731-4034','an ORCID iD first');
  assert.match(mylne['@id'],/^_:author/,'neither: a node of its line');
});
test('the works as JSON lines: one a line, every field, read back as written',async()=>{
  const run=await searchLiterature({query,sources:['openalex','europe-pmc','pmc'],by:ME,now,wait:noWait,fetchJson:fetchFrom()});
  const lines=worksJsonl(run).trimEnd().split('\n').map(l=>JSON.parse(l));
  assert.equal(lines.length,run.works.length);
  const pigott=lines.find(w=>w.authorships?.[0]?.orcid==='0000-0002-6731-4034');
  assert.equal(pigott.authorships[0].institutions[0].country,'GB');
  assert.deepEqual([pigott.partOf['@type'],pigott.partOf.issn,pigott.partOf.title],['Journal','2050-084X','eLife'],'BIBO gives the ISSN to the journal');
  const added=worksJsonl(run,[{work:{key:'10.1/x',doi:'10.1/x',title:'By hand',authors:'',ids:{},foundIn:[]},by:{name:'A. Practitioner'},at:'2026-11-30T12:00:00Z',via:'SciELO'}]);
  assert.deepEqual(JSON.parse(added.trimEnd().split('\n').at(-1)).foundBy,'SciELO');
});

/** EACH AUTHOR A CREATOR, THE ORDER A LIST (Copilot's second review of PR #15): `authorships` sat under dcterms:creator
 *  with @list, so the list itself was the work's creator and `?work dcterms:creator ?a . ?a foaf:name ?n` found nobody.
 *  The order is now bibo:authorList, and each author is also linked by dcterms:creator, by the same node. */
test('the works as JSON-LD: the authors in order under bibo:authorList, each also a dcterms:creator',async()=>{
  const {readFile}=await import('node:fs/promises');
  const context=JSON.parse(await readFile(new URL('../ontology/literature-works.context.jsonld',import.meta.url),'utf8'))['@context'];
  assert.deepEqual([context.authorships['@id'],context.authorships['@container']],['bibo:authorList','@list']);
  assert.deepEqual([context.creators['@id'],context.creators['@type']],['dcterms:creator','@id']);
  const run=await searchLiterature({query,sources:['openalex','europe-pmc','pmc'],by:ME,now,wait:noWait,fetchJson:fetchFrom()});
  const lines=worksJsonl(run).trimEnd().split('\n').map(l=>JSON.parse(l)).filter(w=>w.authorships?.length);
  assert.ok(lines.length>0);
  for(const w of lines){
    // The same nodes, in the same order: an ORCID iD's IRI where there is one, a node of the line otherwise.
    assert.deepEqual(w.creators,w.authorships.map(a=>a['@id']),`${w['@id']}: every listed author is a creator`);
    assert.equal(new Set(w.creators).size,w.creators.length);
  }
  const pigott=lines.find(w=>w.authorships[0].orcid==='0000-0002-6731-4034');
  assert.equal(pigott.creators[0],'https://orcid.org/0000-0002-6731-4034');
});

/** A COUNT OF WORKS IS SAID AS WORKS (2026-11-30, the fourth gap of experiment 234's spike: the charts were titled "rows
 *  by venue" and "rows by year", the axis "value", the table "a value in an unstated unit"). */
import {groupTable} from '../build/group-table.js';
import {tableChart} from '../build/chart-output.js';
import {recordsSaid} from '../build/data-table.js';
test('a table of works counts works: Total within groups names the count, Chart says it',async()=>{
  const search=await searchLiterature({query,sources:['openalex','europe-pmc','pmc'],by:ME,now,wait:noWait,fetchJson:fetchFrom()});
  const {value}=literatureTable({id:'lit',type:'find_literature_for_terms',params:{label:'L',conceptColumn:'concept',termColumn:'term',
    sources:['openalex'],search:{items:[search]}}},'r1','terms');
  assert.equal(recordsSaid(value),'15 works');
  const {table}=groupTable(value,{by:['year'],aggregate:'count'});
  assert.deepEqual([table.valueField,table.unit],['works','works']);
  assert.equal(table.record,undefined,'a year is not a work');
  assert.match(tableChart(table,'year').caption,/^works by year/);
  const summed=groupTable(value,{by:['year']}).table;
  assert.equal(summed.record,undefined,'totals are groups, not works');
  // A table that does not say what a row is still counts rows, in no unit.
  const plain=groupTable({...value,record:undefined},{by:['year'],aggregate:'count'}).table;
  assert.deepEqual([plain.valueField,plain.unit],['rows',undefined]);
});

/** THE RECEIPT POINTS TO THE STORE (the practitioner, 2026-11-30: a receipt naming every work would hold some 400,000
 *  statements for one search). The store's lines are in standard terms; the receipt names it by SHA-256 and count. */
import {createHash} from 'node:crypto';
test('each line names its work in standard terms, by the context Fieldwork publishes',async()=>{
  const context=JSON.parse(readFileSync(new URL('../ontology/literature-works.context.jsonld',import.meta.url)))['@context'];
  assert.equal(context.title,'dcterms:title');assert.equal(context.doi,'bibo:doi');
  assert.equal(context.Journal,'bibo:Journal');assert.equal(context.BibliographicResource,'dcterms:BibliographicResource');
  assert.equal(context.authorships['@id'],'bibo:authorList');assert.equal(context.creators['@id'],'dcterms:creator');assert.equal(context.partOf['@context'].issn,'bibo:issn');
  const run=await searchLiterature({query,sources:['openalex'],by:ME,now,wait:noWait,fetchJson:fetchFrom()});
  const line=JSON.parse(worksJsonl(run).split('\n')[0]);
  assert.match(line['@context'],/ontology\/literature-works\.context\.jsonld$/);
  assert.equal(line['@type'],'BibliographicResource');
  assert.match(line['@id'],/^https:\/\/doi\.org\/10\./);
  assert.ok(line.authorships.some(a=>/^https:\/\/orcid\.org\/\d{4}-/.test(a['@id']??'')),'an author with an ORCID iD is that iD');
});
test('a run\'s receipt names the works by the SHA-256 of the file Configure… saves, and their count',async()=>{
  const search=await searchLiterature({query,sources:['openalex','europe-pmc','pmc'],by:ME,now,wait:noWait,fetchJson:fetchFrom()});
  const run=await executeWorkflow(validateWorkflow(workflow({items:[search]})),async()=>[]);
  const facts=run.receipts.find(r=>r.nodeId==='lit').facts;
  const sha=createHash('sha256').update(worksJsonl(search)).digest('hex');
  assert.match(facts,new RegExp(`spdx:checksumValue "${sha}"\\^\\^xsd:hexBinary`));
  assert.match(facts,/a dcat:Distribution, prov:Entity; fw:recordCount 15;/);
  assert.match(facts,/spdx:algorithm spdx:checksumAlgorithm_sha256/);
  assert.doesNotMatch(facts,/dcat:mediaType/,'no media type is registered for JSON Lines');
});

/** A WORK WITH NO ISSN, LINKED BY ITS JOURNAL'S NAME (2026-12-01). PubMed Central's summaries carry no ISSN, so on the
 *  open-access search the Pan African Medical Journal was two journals: 2,438 works with no ISSN and 881 with its own.
 *  A work with no ISSN takes the ISSN of the one journal in the search with its name, case and spacing aside, and says
 *  it came by name; a name two ISSNs share links nothing. */
test('a work with no ISSN takes its journal\'s by name, where one journal in the search has that name, and says so',async()=>{
  const {linkJournals}=await import('../build/literature-search.js');
  const w=(key,o)=>({key,title:key,authors:'',ids:{},foundIn:['pmc'],...o});
  const linked=linkJournals([
    w('a',{venue:'The Pan African Medical Journal',issn:'1937-8688',issns:['1937-8688'],journal:'The Pan African Medical Journal',ids:{openalex:'W1'},foundIn:['openalex']}),
    w('b',{venue:'The Pan African medical journal'}),
    w('c',{venue:'Journal of Things',issn:'1111-1111',issns:['1111-1111'],journal:'Journal of Things',ids:{openalex:'W2'},foundIn:['openalex']}),
    w('d',{venue:'Journal of Things',issn:'2222-2222',issns:['2222-2222'],journal:'Journal of Things',ids:{openalex:'W3'},foundIn:['openalex']}),
    w('e',{venue:'journal of things'}),
    w('f',{venue:'Nowhere Quarterly'})]);
  const by=Object.fromEntries(linked.map(x=>[x.key,x]));
  assert.deepEqual([by.b.issn,by.b.journal,by.b.issnBy],['1937-8688','The Pan African Medical Journal','name']);
  assert.equal(by.a.issnBy,undefined,'an ISSN its source gave is not said to come by name');
  assert.equal(by.e.issn,undefined,'two journals share the name: nothing linked');
  assert.equal(by.f.issn,undefined);
});

/** A SAVED SEARCH IS READ AS DATA, NOT TRUSTED (an outside review of 0.203 to 0.210, 2026-12-02): a source's counts went
 *  into Configure's markup through toLocaleString, which passes a string through, and into the receipt's N3 unquoted. */
test('a saved search with a count that is not a whole number, or a source it does not know, is refused on opening',async()=>{
  const run=await searchLiterature({query,sources:['europe-pmc'],by:ME,now,wait:noWait,fetchJson:fetchFrom()});
  const bad=(patch)=>{const r=structuredClone(run);patch(r);return workflow({items:[r]});};
  assert.doesNotThrow(()=>validateWorkflow(workflow({items:[structuredClone(run)]})));
  for(const [what,patch] of [
    ['markup in received',r=>{r.sources[0].received='<img src=x onerror=alert(1)>';}],
    ['N3 in reported',r=>{r.sources[0].reported='1; fw:injected "yes"';}],
    ['N3 in pages',r=>{r.sources[0].pages='2 ] . <urn:x> <urn:y> <urn:z'; }],
    ['a negative count',r=>{r.sources[0].received=-1;}],
    ['an unknown source',r=>{r.sources[0].source='elsewhere';}],
    ['an outcome outside the three',r=>{r.sources[0].outcome='<b>';}],
    ['a searcher with no name',r=>{r.by={};}],
    ['a work with no key',r=>{r.works=[{title:'x'}];}],
  ])assert.throws(()=>validateWorkflow(bad(patch)),/search/i,what);
});

test('a work the source gives no title has an empty title, not "(no title)", in a search kept before too (2026-12-05)',async()=>{
  /* Fieldwork wrote "(no title)" where a source gave none: a label over an empty cell, and 53 works in the open-access
   * literature search that Deduplicate records would have taken for one title. */
  const openalex=readOpenAlex({meta:{count:1},results:[{id:'https://openalex.org/W1',doi:'https://doi.org/10.1/x',title:null,
    publication_year:2021,authorships:[],primary_location:null,open_access:{is_oa:true}}]});
  assert.equal(openalex.works[0].title,'');
  const second=await searchLiterature({query,sources:['openalex','europe-pmc','pmc'],by:ME,now,wait:noWait,fetchJson:fetchFrom()});
  const kept={...second,works:second.works.map((w,i)=>i===0?{...w,title:'(no title)'}:w)};
  const node={id:'lit',type:'find_literature_for_terms',params:{label:'L',conceptColumn:'concept',termColumn:'term',
    sources:['openalex'],search:{items:[kept]}}};
  const {value}=literatureTable(node,'r1','terms');
  const row=value.rows.find(r=>r.key.work===kept.works[0].key);
  assert.equal(row.key.title,'');
  assert.equal(value.literature.works.find(w=>w.key===kept.works[0].key).title,'');
});
