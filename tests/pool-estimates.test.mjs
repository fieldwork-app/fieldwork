/** POOL ESTIMATES ACROSS STUDIES (experiment 245). Five made-up studies, one with no events, pooled on the logit scale.
 *  The reference values are the lab's: scipy's exact Paule-Mandel root, and statsmodels 0.15.0's combine_effects for
 *  DerSimonian-Laird and its Hartung-Knapp row, as in kernel/src/pool.rs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {Store,Parser} from 'n3';
import {poolEstimates,poolTable,poolSentence,poolReceipt,POOLED_LABEL} from '../build/pool-estimates.js';
import {validateGraph} from '../scripts/validate-ontology.mjs';

const studies=[['S1',12,100],['S2',3,40],['S3',0,30],['S4',25,150],['S5',8,60]]
  .map(([study,events,total])=>({study,events,total}));
const options=extra=>({studyField:'study',eventsField:'events',totalField:'total',estimator:'paule-mandel',hartungKnapp:false,...extra});
const expit=x=>1/(1+Math.exp(-x)),near=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${a} is not ${b}`);

test('Paule-Mandel with the normal interval gives the exact root\'s pooled proportion',()=>{
  const [g]=poolEstimates(studies,options()).groups;
  near(g.tau2,0.0659398795002609,1e-10);
  near(g.proportion,expit(-1.91686548575477));
  near(g.lower,expit(-1.91686548575477-1.959963984540054*0.210435109060872));
  assert.equal(g.studies.find(s=>s.study==='S3').corrected,true);
  near(g.studies.reduce((a,s)=>a+s.weight,0),1,1e-12);
  near(g.q,5.15097986594,1e-10);near(g.i2,0.223448721582,1e-9);
});

test('DerSimonian-Laird with Hartung-Knapp agrees with statsmodels',()=>{
  const [g]=poolEstimates(studies,options({estimator:'dersimonian-laird',hartungKnapp:true})).groups;
  near(g.tau2,0.0424231811632,1e-10);
  near(g.lower,expit(-2.45254350143),1e-9);near(g.upper,expit(-1.33959958341),1e-9);
});

test('the table declares its interval, a row per study and statistic, and the pool with its prediction interval',()=>{
  const table=poolTable(poolEstimates(studies,options()));
  assert.deepEqual(table.keys,['study','statistic']);
  assert.equal(table.interval.estimate,'proportion');
  const pooled=table.rows.filter(r=>r.key.study===POOLED_LABEL).map(r=>r.key.statistic);
  assert.deepEqual(pooled,['proportion','lower 95%','upper 95%','prediction lower 95%','prediction upper 95%']);
  assert.equal(table.rows.filter(r=>r.key.study==='S1').length,4);
});

test('a study that gives no proportion is left out and said; one study alone is not pooled; a study twice is named',()=>{
  const rows=[...studies,{study:'S6',events:9,total:5},{study:'S7',events:'n/a',total:10},{study:'S1',events:4,total:40}];
  const result=poolEstimates(rows,options());
  assert.deepEqual(result.excluded.map(e=>e.study),['S6','S7']);
  assert.deepEqual(result.repeated,[{group:'all',study:'S1'}]);
  const said=poolSentence(result);
  assert.match(said,/Left out: S6, its events is more than its total; S7, its events is not a whole count\./);
  assert.match(said,/S1 appears more than once in one pool/);
  assert.match(said,/1 study has no events or all events: 0\.5 was added/);
  assert.throws(()=>poolEstimates(studies.slice(0,1),options()),/at least two studies/);
});

test('grouped, each group is pooled and the groups are compared by Cochran\'s Q',()=>{
  const rows=studies.map((s,i)=>({...s,region:i<3?'East':'West'}));
  const result=poolEstimates(rows,options({groupBy:'region'}));
  assert.deepEqual(result.groups.map(g=>g.label),['East','West']);
  assert.equal(result.between.df,1);
  assert.ok(result.between.p>0&&result.between.p<1);
  assert.deepEqual(poolTable(result).keys,['region','study','statistic']);
});

test('the receipt names the scale, estimator and interval, and conforms',async()=>{
  const facts=poolReceipt({id:'pool'},poolEstimates(studies,options({hartungKnapp:true})),'r1','studies').facts;
  assert.match(facts,/fw:poolingScale "logit"; fw:tau2Estimator "Paule-Mandel"/);
  assert.match(facts,/fw:intervalMethod "Hartung-Knapp"/);
  assert.match(facts,/fw:continuityCorrected true/);
  const report=await validateGraph(new Store(new Parser().parse(facts)));
  assert.equal(report.conforms,true,report.results.map(r=>`${r.path?.value} ${r.message}`).join('\n'));
});
