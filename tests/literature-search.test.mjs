import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {termsQuery,readOpenAlex,readEuropePmc,readSemanticScholar,mergeWorks,searchLiterature,keyHeaders,
  literatureTable,normalDoi,WORK_COLUMNS} from '../build/literature-search.js';
import {validateWorkflow,executeWorkflow} from '../build/core.js';
import {blankWorkflow} from '../build/study-area.js';

/** FIND LITERATURE FOR EACH TERM (experiment 232). Every answer here is one the sources gave on 2026-11-28 to the Ebola,
 *  bats and mining search, recorded once and trimmed to five works, so no test reaches a network. */
const recorded=source=>JSON.parse(readFileSync(new URL(`./fixtures/literature/ebola-bats-mining-${source}.json`,import.meta.url)));
const OA=recorded('openalex'),EPMC=recorded('europe-pmc'),S2=recorded('semantic-scholar');
const termsTable=()=>({kind:'data-table',keys:['concept','term'],valueField:'n',rowCount:6,missingValueCount:6,
  rows:[['disease','Ebola'],['disease','Ebola virus disease'],['reservoir','bats'],['reservoir','fruit bats'],
    ['exposure','mining'],['exposure','']].map(([concept,term])=>({key:{concept,term},value:null}))});
const query={blocks:termsQuery(termsTable(),'concept','term'),years:{from:2014,to:2024}};
const answers={openalex:OA,'europe-pmc':EPMC,'semantic-scholar':S2};
const fetchFrom=(log=[])=>async(url,headers)=>{log.push({url,headers});
  const source=url.includes('openalex')?'openalex':url.includes('europepmc')?'europe-pmc':'semantic-scholar';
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
  const oa=readOpenAlex(OA.body),ep=readEuropePmc(EPMC.body),s2=readSemanticScholar(S2.body);
  assert.equal(oa.reported,953);assert.equal(ep.reported,369);assert.equal(s2.reported,4);
  assert.equal(oa.works.length,5);assert.equal(ep.works.length,5);assert.equal(s2.works.length,4);
  const first=oa.works[0];
  assert.equal(first.title,'Mapping the zoonotic niche of Ebola virus disease in Africa');
  assert.equal(first.doi,'10.7554/elife.04395');assert.equal(first.openAccess,true);
  assert.match(first.openAccessDetail,/OpenAlex: gold/);
  assert.ok(first.abstract.length>200,'the abstract rebuilt from its inverted index');
  const e=ep.works[0];
  assert.equal(e.doi,'10.1136/bmjph-2024-001267');assert.equal(e.ids.pmid,'40018565');assert.equal(e.openAccess,true);
  const s=s2.works[0];
  assert.equal(s.doi,undefined,'no DOI for this paper');assert.match(s.key,/^semantic-scholar:/);
  assert.equal(s.openAccessDetail,undefined,'an empty PDF address is no PDF');
});

test('a DOI is one work however many sources found it, and the sources are all named',()=>{
  assert.equal(normalDoi('https://doi.org/10.7554/ELIFE.04395'),'10.7554/elife.04395');
  const a={key:'10.1/x',doi:'10.1/x',title:'T',authors:'A',ids:{openalex:'W1'},foundIn:['openalex'],openAccessDetail:'OpenAlex: gold'};
  const b={key:'10.1/x',doi:'10.1/x',title:'T.',authors:'A',year:2020,ids:{pmid:'9'},foundIn:['europe-pmc'],openAccessDetail:'Europe PMC: cc by'};
  const c={key:'semantic-scholar:abc',title:'U',authors:'B',ids:{semanticScholar:'abc'},foundIn:['semantic-scholar']};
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
  const run=await searchLiterature({query,sources:['openalex','europe-pmc','semantic-scholar'],by:ME,now,
    fetchJson:fetchFrom(log),keys:{openalex:'oa-key','semantic-scholar':'s2-key'}});
  assert.equal(run.by.name,'A. Practitioner');
  assert.match(run.startedAt,/^2026-11-28T12:00:\d\d\.000Z$/);
  assert.deepEqual(run.sources.map(s=>[s.source,s.outcome,s.received,s.reported]),
    [['openalex','answered',5,953],['europe-pmc','answered',5,369],['semantic-scholar','answered',4,4]]);
  // These three first pages share no DOI (recorded 2026-11-28), so nothing merges: 14 works, each found once.
  assert.equal(run.works.length,new Set(run.works.map(w=>w.key)).size);
  assert.equal(run.works.length,14);
  // THE KEYS TRAVEL IN HEADERS, NEVER IN AN ADDRESS.
  assert.deepEqual(log[0].headers,{Authorization:'Bearer oa-key'});
  assert.deepEqual(log[2].headers,{'x-api-key':'s2-key'});
  assert.deepEqual(log[1].headers,{},'Europe PMC takes no key');
  for(const {url} of log)assert.doesNotMatch(url,/oa-key|s2-key/);
  for(const s of run.sources)assert.doesNotMatch(s.request,/key/i);
});

test('Semantic Scholar\'s refusals are waited out, longer each time, then named; one source failing does not lose the others',async()=>{
  const waits=[];let asked=0;
  const run=await searchLiterature({query,sources:['semantic-scholar','europe-pmc'],by:ME,now,wait:async ms=>{waits.push(ms);},
    fetchJson:async url=>{if(url.includes('semanticscholar')){asked++;return {status:429,body:{}};}return {status:200,body:EPMC.body};}});
  assert.equal(asked,4,'the first try and three more');
  assert.deepEqual(waits,[1000,2000,4000]);
  assert.equal(run.sources[0].outcome,'refused');
  assert.match(run.sources[0].message,/waiting 3 times/);
  assert.equal(run.sources[1].outcome,'answered');
  assert.equal(run.works.length,5);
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
  assert.doesNotMatch(run.sources[1].message,/Semantic Scholar refusing/);
});

test('Semantic Scholar failing where the page cannot read why is waited out as a 429, and answers (2026-11-29)',async()=>{
  let tries=0;const waits=[];
  const run=await searchLiterature({query,sources:['semantic-scholar'],by:ME,now,wait:async ms=>{waits.push(ms);},
    fetchJson:async()=>{tries++;if(tries<3)throw new TypeError('Failed to fetch');return {status:200,body:recorded('semantic-scholar').body};}});
  assert.equal(run.sources[0].outcome,'answered');
  assert.equal(tries,3);
  assert.deepEqual(waits,[1000,2000]);
});

test('Semantic Scholar failing where the page cannot read why is named as a refusal, of its key or of too many requests (2026-11-29)',async()=>{
  const run=await searchLiterature({query,sources:['semantic-scholar'],by:ME,now,wait:async()=>{},
    fetchJson:async()=>{throw new TypeError('Failed to fetch');}});
  assert.equal(run.sources[0].outcome,'failed');
  assert.match(run.sources[0].message,/could not be reached: Failed to fetch\. From a page this is most often Semantic Scholar refusing, not an outage: either its key or too many requests\. Press Check/);
});

test('keys go only where each source takes them',()=>{
  assert.deepEqual(keyHeaders('openalex','k'),{Authorization:'Bearer k'});
  assert.deepEqual(keyHeaders('semantic-scholar','k'),{'x-api-key':'k'});
  assert.deepEqual(keyHeaders('europe-pmc','k'),{});
  assert.deepEqual(keyHeaders('openalex',undefined),{});
});

const workflow=search=>{const w=blankWorkflow();
  w.nodes=[{id:'terms',type:'table_input',x:20,y:20,params:{label:'Search terms',keys:['concept','term'],valueField:'n',data:termsTable()}},
    {id:'lit',type:'find_literature_for_terms',x:300,y:20,params:{label:'Find literature for each term',conceptColumn:'concept',
      termColumn:'term',sources:['openalex','europe-pmc','semantic-scholar'],...(search?{search}:{})}},
    {id:'out',type:'table_output',x:600,y:20,params:{label:'Works'}}];
  w.edges=[{id:'a',from:'terms',to:'lit',port:'terms'},{id:'b',from:'lit',to:'out',port:'table'}];return w;};

test('a run reads the last search kept and never searches; with none, it says to search first',async()=>{
  const first=await searchLiterature({query,sources:['europe-pmc'],by:ME,now,fetchJson:fetchFrom()});
  const second=await searchLiterature({query,sources:['openalex','europe-pmc','semantic-scholar'],by:ME,now,fetchJson:fetchFrom()});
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
  const run=await searchLiterature({query,sources:['openalex','europe-pmc','semantic-scholar'],by:ME,now,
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
