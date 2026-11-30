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
const fetchFrom=(log=[])=>async(url,headers)=>{log.push({url,headers});
  const source=url.includes('openalex')?'openalex':url.includes('europepmc')?'europe-pmc':url.includes('esummary')?'pmc-summary':'pmc';
  return {status:answers[source].status,body:answers[source].body};};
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
  const run=await searchLiterature({query,sources:['openalex','europe-pmc','pmc'],by:ME,now,
    fetchJson:fetchFrom(log),keys:{openalex:'oa-key'}});
  assert.equal(run.by.name,'A. Practitioner');
  assert.match(run.startedAt,/^2026-11-28T12:00:\d\d\.000Z$/);
  assert.deepEqual(run.sources.map(s=>[s.source,s.outcome,s.received,s.reported]),
    [['openalex','answered',5,953],['europe-pmc','answered',5,369],['pmc','answered',5,582]]);
  // These three first pages share no DOI, so nothing merges: 15 works, each found once.
  assert.equal(run.works.length,new Set(run.works.map(w=>w.key)).size);
  assert.equal(run.works.length,15);
  // PUBMED CENTRAL: THE IDS, THEN THEIR SUMMARIES, and what Entrez made of the query kept with the search.
  assert.match(log[2].url,/esearch\.fcgi/);assert.match(log[3].url,/esummary\.fcgi/);
  assert.ok(run.sources[2].notes.some(n=>/^PubMed Central searched: /.test(n)));
  // THE KEYS TRAVEL IN HEADERS, NEVER IN AN ADDRESS.
  assert.deepEqual(log[0].headers,{Authorization:'Bearer oa-key'});
  assert.deepEqual(log[1].headers,{},'Europe PMC takes no key');
  assert.deepEqual(log[2].headers,{},'PubMed Central takes no key');
  for(const {url} of log)assert.doesNotMatch(url,/oa-key/);
  for(const s of run.sources)assert.doesNotMatch(s.request,/key/i);
});

test('PubMed Central: a refused summary is named, and none found asks for no summary',async()=>{
  const refused=await searchLiterature({query,sources:['pmc'],by:ME,now,
    fetchJson:async url=>url.includes('esummary')?{status:503,body:{}}:{status:200,body:PMC.body}});
  assert.equal(refused.sources[0].outcome,'refused');assert.match(refused.sources[0].message,/answered 503/);
  const asked=[];
  const none=await searchLiterature({query,sources:['pmc'],by:ME,now,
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
  const first=await searchLiterature({query,sources:['europe-pmc'],by:ME,now,fetchJson:fetchFrom()});
  const second=await searchLiterature({query,sources:['openalex','europe-pmc','pmc'],by:ME,now,fetchJson:fetchFrom()});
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
  const run=await searchLiterature({query,sources:['openalex','europe-pmc','pmc'],by:ME,now,
    fetchJson:async url=>url.includes('openalex')?{status:200,body:null}
      :url.includes('europepmc')?{status:200,body:{hitCount:0,resultList:{result:[]}}}:{status:200,body:{oops:true}}});
  assert.deepEqual(run.sources.map(s=>s.outcome),['failed','answered','failed']);
  assert.match(run.sources[0].message,/not a list of works/);
  assert.equal(run.sources[1].reported,0,'a valid empty answer is an answer');
});

test('a saved search credits the connected terms table only when it holds the terms that were searched',async()=>{
  const search=await searchLiterature({query,sources:['europe-pmc'],by:ME,now,fetchJson:fetchFrom()});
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
  const old=await searchLiterature({query,sources:['europe-pmc'],by:ME,now,fetchJson:fetchFrom()});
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
  const search=await searchLiterature({query,sources:['openalex'],by:ME,now,fetchJson:fetchFrom()});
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
  const failed=await searchLiterature({query,sources:['pmc'],by:ME,now,
    fetchJson:async url=>url.includes('esummary')?{status:200,body:{error:'Database is not supported'}}:{status:200,body:found}});
  assert.equal(failed.sources[0].outcome,'failed');
  assert.match(failed.sources[0].message,/did not describe them: Database is not supported/);
  const partial=await searchLiterature({query,sources:['pmc'],by:ME,now,
    fetchJson:async url=>url.includes('esummary')?{status:200,body:{result:{uids:['111'],111:{title:'One.'}}}}:{status:200,body:found}});
  assert.equal(partial.sources[0].outcome,'answered');
  assert.equal(partial.sources[0].received,1);
  assert.ok(partial.sources[0].notes.some(n=>/described 1 of the 2 works/.test(n)));
});
