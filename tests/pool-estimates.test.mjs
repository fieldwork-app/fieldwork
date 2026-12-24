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
  assert.match(facts,/fw:intervalMethod "modified Hartung-Knapp"/);
  assert.match(facts,/fw:continuityCorrected true/);
  const report=await validateGraph(new Store(new Parser().parse(facts)));
  assert.equal(report.conforms,true,report.results.map(r=>`${r.path?.value} ${r.message}`).join('\n'));
});

test('the Hartung-Knapp interval is never narrower than the normal one: its scale is floored at 1',()=>{
  // Found 2026-12-08 by Gemini's review of lab check 62: four identical studies gave 10.00% to 10.00%, an interval of no
  // width, and four that agree one 3.2 times narrower than the normal interval. The modified Hartung-Knapp of Knapp and
  // Hartung (2003) floors Q*/(k-1) at 1 (the practitioner, 2026-12-08: "Floor the scale at 1").
  const same=[['H1',20,200],['H2',20,200],['H3',20,200],['H4',20,200]].map(([study,events,total])=>({study,events,total}));
  const agree=[['H1',20,200],['H2',21,200],['H3',19,200],['H4',20,200]].map(([study,events,total])=>({study,events,total}));
  for(const set of [same,agree]){
    const hk=poolEstimates(set,options({hartungKnapp:true})).groups[0],normal=poolEstimates(set,options()).groups[0];
    assert.ok(hk.upper-hk.lower>=normal.upper-normal.lower,`${hk.lower} to ${hk.upper} is narrower than ${normal.lower} to ${normal.upper}`);
  }
  // Floored at 1, the interval is the normal one's standard error with t on k - 1: for identical studies, t(0.975, 3) = 3.182446305284263.
  const g=poolEstimates(same,options({hartungKnapp:true})).groups[0],y=Math.log(20/180),se=Math.sqrt((1/20+1/180)/4);
  near(g.lower,expit(y-3.182446305284263*se),1e-12);near(g.upper,expit(y+3.182446305284263*se),1e-12);
});

/** THE BINOMIAL-NORMAL MODEL (2026-12-09), against metafor 4.8.0's rma.glmm(measure = "PLO", method = "ML") on the same
 *  five studies: no correction at zero, no inverse-variance weights, the likelihood ratio test for heterogeneity. */
test('the binomial-normal model agrees with metafor and says what it is',async()=>{
  const result=poolEstimates(studies,options({model:'binomial-normal'}));
  const [g]=result.groups;
  near(g.proportion,expit(-2.0213968417344),1e-5);near(g.tau2,0.0564461121512665,1e-5);
  near(g.lower,expit(-2.54204861464096),1e-5);near(g.upper,expit(-1.50074506882784),1e-5);
  near(g.i2,0.27686032653628,1e-5);
  assert.equal(g.heterogeneity,'likelihood-ratio');near(g.q,11.3001816163814,1e-9);
  assert.ok(g.studies.every(s=>s.weight===undefined));
  const said=poolSentence(result);
  assert.match(said,/binomial-normal model, maximum likelihood, normal interval/);
  assert.doesNotMatch(said,/0\.5 was added/);
  const table=poolTable(result);
  assert.equal(table.rows.filter(r=>r.key.statistic==='weight (%)').length,0);
  const facts=poolReceipt({id:'pool'},result,'r1','studies').facts;
  assert.match(facts,/fw:poolingModel "binomial-normal"; fw:tau2Estimator "maximum likelihood"/);
  const report=await validateGraph(new Store(new Parser().parse(facts)));
  assert.equal(report.conforms,true,report.results.map(r=>`${r.path?.value} ${r.message}`).join('\n'));
  const [t]=poolEstimates(studies,options({model:'binomial-normal',hartungKnapp:true})).groups;
  near(t.lower,expit(-2.75894155061751),1e-5);near(t.upper,expit(-1.28385213285129),1e-5);
});

/** ON THE DATA QUALITY TAB (experiment 245, D3): a study left out, and a study twice in one pool, are findings on the
 *  pool's table, so the result's Data quality says them. Never refused. */
test('a study left out and a study twice in one pool are findings on the table',()=>{
  const rows=[...studies,{study:'S6',events:9,total:5},{study:'S1',events:4,total:40}];
  const table=poolTable(poolEstimates(rows,options()));
  assert.deepEqual(table.findings.map(f=>[f.kind,f.text]),[
    ['excluded-study','S6 is left out: its events is more than its total.'],
    ['repeated-study','S1 appears more than once in one pool: its estimates are not independent.']]);
  assert.equal(poolTable(poolEstimates(studies,options())).findings,undefined);
});

// COCHRAN'S Q's p AT 20,000 DEGREES OF FREEDOM (Pool estimates 0.2.2, 2026-12-23). The kernel's incomplete gamma summed a
// fixed 256 terms, too few near Q = df at a large df: here the p was 0.73273 where scipy gives 0.731994, 1e-3 off, and
// at 2,000,000 df 80% off. 20,001 made-up studies, binomial at 0.3 of 1,000, so Q falls near its df; scipy 1.18.1's
// chi2.sf(Q, 20000) on the Q Fieldwork computes, which this test also holds.
test('Cochran\'s Q\'s p at 20,000 degrees of freedom is scipy\'s',()=>{
  let s=20261223>>>0;const u=()=>(s=(Math.imul(1664525,s)+1013904223)>>>0)/2**32;
  const many=Array.from({length:20001},(_,i)=>{let e=0;for(let j=0;j<1000;j++)if(u()<0.3)e++;return {study:`S${i+1}`,events:e,total:1000};});
  const [g]=poolEstimates(many,options()).groups;
  assert.equal(g.df,20000);
  near(g.q,19875.819692684578,1e-12);
  near(g.qp,0.731994453829183,1e-11);
});
