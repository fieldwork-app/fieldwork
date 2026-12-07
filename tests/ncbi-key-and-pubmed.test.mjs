import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {searchLiterature,readPubmed,SEARCHED_SOURCES,SOURCE_NAMES} from '../build/literature-search.js';
import {translate} from '../build/literature-query.js';
import {checkCredential,hasCheck} from '../build/credential-checks.js';
import {validateWorkflow} from '../build/core.js';

/** AN NCBI KEY, AND PUBMED AS A SOURCE (0.220). NCBI takes its key only as the address's `api_key`: a header is not
 *  allowed from a page. So the key is in the address sent, and never in the request the search keeps. Every answer here
 *  was recorded from E-utilities on 2026-12-07. */
const recorded=name=>JSON.parse(readFileSync(new URL(`./fixtures/literature/${name}.json`,import.meta.url)));
const PM=recorded('hiv-drug-resistance-pubmed'),PMS=recorded('hiv-drug-resistance-pubmed-summary');
const PMC=recorded('ebola-bats-mining-pmc'),PMCS=recorded('ebola-bats-mining-pmc-summary');
const query={blocks:[{concept:'disease',terms:['HIV']},{concept:'outcome',terms:['drug resistance']}]};
const ME={name:'A. Practitioner'};
let tick=0;const now=()=>new Date(Date.UTC(2026,11,7,12,0,tick++));

const fetchFrom=(log)=>async(url,headers)=>{log.push({url,headers});
  const u=new URL(url),db=u.searchParams.get('db'),summary=u.pathname.endsWith('esummary.fcgi');
  if(u.searchParams.get('retstart'))return {status:200,body:{esearchresult:{count:'0',idlist:[]}}};
  const a=db==='pubmed'?(summary?PMS:PM):(summary?PMCS:PMC);
  return {status:a.status,body:a.body};};

test('PubMed is a source Fieldwork searches, by its own name',()=>{
  assert.ok(SEARCHED_SOURCES.includes('pubmed'));
  assert.equal(SOURCE_NAMES.pubmed,'PubMed');
});

test('a PubMed search asks db=pubmed, with its own filters for open access, a journal and preprints',()=>{
  const t=translate({...query,openAccessOnly:true,preprints:'exclude',journal:{issn:'2227-9059',name:'Biomedicines'},
    years:{from:2010,to:2020},language:'fr',scope:'title-abstract'},'pubmed');
  const u=new URL(t.url);
  assert.equal(u.searchParams.get('db'),'pubmed');
  assert.match(t.query,/HIV\[tiab\]/);
  assert.match(t.query,/"pubmed pmc open access"\[filter\]/,'the open-access subset, as PubMed Central\'s filter means it');
  assert.match(t.query,/"2227-9059"\[is\]/,'[issn] is not a PubMed field: measured, it searched all fields');
  assert.match(t.query,/NOT preprint\[pt\]/);
  assert.match(t.query,/2010:2020\[pdat\]/);assert.match(t.query,/french\[la\]/);
  assert.ok(t.notes.some(n=>/abstracts/.test(n)));
  const all=translate(query,'pubmed').notes;
  assert.ok(!all.some(n=>/the full text of/.test(n))&&all.some(n=>/holds no full text/.test(n)),'PubMed holds no full text to search');
});

test('PubMed\'s summaries are read into works: the PMID, the DOI, the PubMed Central copy and the publication types',()=>{
  const {works}=readPubmed(PMS.body);
  assert.equal(works.length,2);
  const w=works.find(x=>x.ids.pmid==='42796726');
  assert.equal(w.doi,'10.3390/pathogens15090958');assert.equal(w.key,w.doi);
  assert.equal(w.ids.pmcid,'PMC13610180');
  assert.deepEqual(w.foundIn,['pubmed']);
  assert.equal(w.workType,'Journal Article; Systematic Review');assert.equal(w.typedBy,'pubmed');
  assert.equal(w.year,2026);assert.equal(w.venue,'Pathogens (Basel, Switzerland)','its full journal name, as PubMed Central\'s reader keeps it');
  assert.equal(w.openAccess,undefined,'a copy in PubMed Central is free to read, which is not an open-access licence');
  assert.match(w.openAccessDetail,/PubMed Central/);
});

test('a PubMed record with no DOI and no PubMed Central copy is kept by its PMID, the DOI read from elocationid where given',()=>{
  const body={result:{uids:['1','2'],
    1:{uid:'1',title:'One.',pubdate:'1998 May',source:'J',authors:[{name:'A B',authtype:'Author'}],articleids:[{idtype:'pubmed',value:'1'}]},
    2:{uid:'2',title:'Two.',pubdate:'2001',source:'J',authors:[],articleids:[{idtype:'pubmed',value:'2'}],elocationid:'doi: 10.1/ABC'}}};
  const [one,two]=readPubmed(body).works;
  assert.equal(one.key,'pubmed:1');assert.equal(one.ids.pmcid,undefined);assert.equal(one.openAccessDetail,undefined);
  assert.equal(two.doi,'10.1/abc');
});

test('a PubMed search reads its IDs then their summaries, and keeps what PubMed searched',async()=>{
  const log=[];
  const run=await searchLiterature({query,sources:['pubmed'],by:ME,now,wait:async()=>{},fetchJson:fetchFrom(log)});
  assert.deepEqual(run.sources.map(s=>[s.source,s.outcome,s.received,s.reported]),[['pubmed','answered',2,2]]);
  assert.match(log[0].url,/esearch\.fcgi\?db=pubmed/);assert.match(log.at(-1).url,/esummary\.fcgi\?db=pubmed/);
  assert.ok(run.sources[0].notes.some(n=>/^PubMed searched: /.test(n)));
});

test('the NCBI key goes in every E-utilities address, summaries included, never in the request kept, and halves no wait it need not',async()=>{
  const log=[],waits=[];
  const run=await searchLiterature({query,sources:['pmc','pubmed'],by:ME,now,wait:async ms=>{waits.push(ms);},
    fetchJson:fetchFrom(log),keys:{pmc:'ncbi-key',pubmed:'ncbi-key'}});
  assert.equal(run.sources.every(s=>s.outcome==='answered'),true);
  for(const l of log){assert.equal(new URL(l.url).searchParams.get('api_key'),'ncbi-key',l.url);assert.deepEqual(l.headers,{});}
  for(const s of run.sources)assert.doesNotMatch(s.request,/api_key|ncbi-key/);
  assert.ok(waits.length&&waits.every(ms=>ms<=110),`ten requests a second with a key: ${waits}`);
  const keyless=[],gaps=[];
  await searchLiterature({query,sources:['pmc'],by:ME,now,wait:async ms=>{gaps.push(ms);},fetchJson:fetchFrom(keyless)});
  for(const l of keyless)assert.equal(new URL(l.url).searchParams.get('api_key'),null);
  assert.ok(gaps.every(ms=>ms>=340),'three a second without one');
});

test('a key NCBI refuses is named: its refusal carries no permission for a page to read it, so it arrives as a failure',async()=>{
  const run=await searchLiterature({query,sources:['pubmed'],by:ME,now,wait:async()=>{},keys:{pubmed:'wrong'},
    fetchJson:async url=>{if(new URL(url).searchParams.get('api_key'))throw new TypeError('Failed to fetch');return {status:200,body:PM.body};}});
  assert.equal(run.sources[0].outcome,'failed');
  assert.match(run.sources[0].message,/NCBI key/);assert.match(run.sources[0].message,/Credentials/);
  assert.doesNotMatch(run.sources[0].request,/wrong/);
});

const headed=(status,limit)=>new Response(JSON.stringify({einforesult:{dblist:['pubmed']}}),
  {status,headers:limit?{'X-RateLimit-Limit':String(limit)}:{}});
test('Credentials checks an NCBI key: reachable without it, then ten requests a second with it',async()=>{
  assert.equal(hasCheck('ncbi'),true);
  const entry={provider:'ncbi',origin:'https://eutils.ncbi.nlm.nih.gov'};
  const asked=[];
  const ok=await checkCredential(entry,'k1',async url=>{asked.push(url);return headed(200,new URL(url).searchParams.get('api_key')?10:3);});
  assert.equal(ok.ok,true);assert.match(ok.said,/NCBI accepted this key/);
  assert.equal(new URL(asked.at(-1)).searchParams.get('api_key'),'k1');assert.match(asked.at(-1),/einfo\.fcgi/);
  const refused=await checkCredential(entry,'bad',async url=>{if(new URL(url).searchParams.get('api_key'))throw new TypeError('Failed to fetch');return headed(200,3);});
  assert.equal(refused.ok,false);assert.match(refused.said,/refused this key/);
  const offline=await checkCredential(entry,'k1',async()=>{throw new TypeError('Failed to fetch');});
  assert.equal(offline.ok,false);assert.match(offline.said,/Could not reach NCBI/);
  const elsewhere=await checkCredential({provider:'ncbi',origin:'https://www.ncbi.nlm.nih.gov'},'k1',async()=>headed(200,10));
  assert.equal(elsewhere.ok,false);assert.match(elsewhere.said,/Not sent/);
});

test('a workflow may name PubMed as a source',()=>{
  const workflow={schema:'fieldwork/workflow/1',id:'w',name:'w',edges:[],nodes:[{id:'f',type:'find_literature_for_terms',x:0,y:0,
    params:{label:'Find literature',conceptColumn:'concept',termColumn:'term',sources:['pubmed','pmc']}}]};
  assert.doesNotThrow(()=>validateWorkflow(workflow));
});
