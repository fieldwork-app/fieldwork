import test from 'node:test';
import assert from 'node:assert/strict';
import {networkVegaSpec,recordedNetworkSpec} from '../build/network-vega.js';
import {computeRate,rateChart} from '../build/rate.js';
import {readPubmed,searchLiterature} from '../build/literature-search.js';
import {validateWorkflow} from '../build/core.js';

/** FOUND IN REVIEW OF 0.220 (PR #37, 2026-12-07), each failing before its repair. */
const node=(id,x,y,degree)=>({id,label:id,x,y,degree,component:'1'});
const star={nodes:[node('hub',0,0,2),node('a',1,0,1),node('b',0,1,1)],links:[{source:'hub',target:'a',weight:1},{source:'hub',target:'b',weight:1}],
  notDrawn:0,directed:false,sentence:'',tables:{}};

test('the receipt names the data the step\'s tables gave, and leaves a set made from another as it is',()=>{
  const data=recordedNetworkSpec(networkVegaSpec(star)).data;
  const linkpath=data.find(d=>d.name==='linkpath');
  assert.equal(linkpath.source,'links');assert.equal('values' in linkpath,false,'a set with a source has no values');
  assert.match(data.find(d=>d.name==='links').values,/the links of the step's tables/);
});

test('an interval chart draws no estimate for a group without one, so it is not a point at zero nor in the mean',()=>{
  const r=computeRate([{id:'a',properties:{study:'A',resistant:5,tested:40}},{id:'b',properties:{study:'B',resistant:1,tested:10}}],
    {numeratorField:'resistant',denominatorField:'tested',groupBy:'study',denominatorUnit:'people',rateKind:'proportion',multiplier:100,
      minimumDenominator:20,numeratorPeriod:'2019',denominatorVintage:'2019',interval:true});
  const chart=rateChart(r);
  assert.deepEqual(chart.bins.map(b=>b.key),['A']);
  assert.match(chart.caption,/1 group\(s\) without a reportable rate/);
  const none=rateChart(computeRate([{id:'b',properties:{study:'B',resistant:1,tested:10}}],{...r.options}));
  assert.deepEqual(none.bins,[]);
});

test('a DOI read from PubMed\'s elocationid leaves the sentence\'s full stop behind',()=>{
  const body={result:{uids:['2'],2:{uid:'2',title:'Two.',pubdate:'2001',source:'J',authors:[],articleids:[{idtype:'pubmed',value:'2'}],
    elocationid:'doi: 10.1234/abc.2025.'}}};
  assert.equal(readPubmed(body).works[0].doi,'10.1234/abc.2025');
});

test('PubMed lists 9,999 works of a search and is not asked for a page past them',async()=>{
  // Measured 2026-12-07: retmax=10000 lists 9,999; retstart=9999 answers "'retstart' cannot be larger than 9998".
  const log=[],ids=Array.from({length:9999},(_,i)=>String(i+1));
  const fetchJson=async url=>{log.push(url);const u=new URL(url);
    if(u.pathname.endsWith('esearch.fcgi'))return u.searchParams.get('retstart')
      ?{status:200,body:{esearchresult:{ERROR:"'retstart' cannot be larger than 9998."}}}
      :{status:200,body:{esearchresult:{count:'126220',idlist:ids}}};
    const asked=u.searchParams.get('id').split(',');
    return {status:200,body:{result:{uids:asked,...Object.fromEntries(asked.map(id=>[id,{uid:id,title:'T',pubdate:'2020',source:'J',authors:[],articleids:[{idtype:'pubmed',value:id}]}]))}}};};
  const run=await searchLiterature({query:{blocks:[{concept:'d',terms:['malaria']}]},sources:['pubmed'],by:{name:'A'},
    now:()=>new Date(Date.UTC(2026,11,7)),wait:async()=>{},fetchJson});
  assert.equal(log.filter(u=>/retstart/.test(u)).length,0,'no page past the 9,999');
  const s=run.sources[0];
  assert.equal(s.received,9999);
  assert.ok(s.notes.some(n=>/lists 9,999 of a search's works; 116,221 more are not read/.test(n)),s.notes.join(' | '));
});

test('a source refused is named among the four searched',()=>{
  const wf={schema:'fieldwork/workflow/1',name:'x',nodes:[{id:'f',type:'find_literature_for_terms',x:0,y:0,params:{label:'Find',conceptColumn:'concept',termColumn:'term',sources:['scopus']}}],edges:[]};
  assert.throws(()=>validateWorkflow(wf),/OpenAlex, Europe PMC, PubMed Central and PubMed\./);
});
