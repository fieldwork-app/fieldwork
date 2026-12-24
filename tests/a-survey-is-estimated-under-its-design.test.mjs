import test from 'node:test';
import assert from 'node:assert/strict';
import {surveyEstimate} from '../build/survey-design.js';

/** ESTIMATES UNDER A SURVEY'S DESIGN, THROUGH THE KERNEL (stat-1, 0.237). The same two cases as kernel/src/survey.rs's
 *  tests, read through the page's bridge: strata and clusters as labels, coded here. The figures are svy 2026.1.1's
 *  (Singleton "center", ci_method "korn-graubard"), which R survey's "adjust" worked by hand also gives. */
const rows=(spec)=>spec.map(([value,weight,stratum,cluster])=>({value,weight,stratum,cluster}));
const LONELY=rows([[1,1,'A','a1'],[0,2,'A','a1'],[1,1,'A','a2'],[1,1,'A','a2'],[0,2,'A','a3'],[0,1,'A','a3'],[1,3,'B','b1'],[0,1,'B','b1']]);
const close=(a,b,tol,what)=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${what}: ${a} against ${b}`);

test('a stratum of one cluster is centred on the grand mean, and named',()=>{
  const e=surveyEstimate(LONELY);
  close(e.mean,0.5,1e-15,'mean');close(e.meanSe,0.19982631347136331,1e-12,'se');
  close(e.totalSe,2.29128784747792,1e-12,'se of the total');
  close(e.proportionLower,0.010332636319791932,1e-9,'KG lower');close(e.proportionUpper,0.989667363680208,1e-9,'KG upper');
  assert.equal(e.degreesOfFreedom,2);assert.equal(e.lonelyStrata,1);assert.deepEqual(e.lonely,['B']);
});

test('a cluster label used in two strata is two clusters',()=>{
  const shared=LONELY.map(r=>r.stratum==='B'?{...r,cluster:'a1'}:r);
  const e=surveyEstimate(shared);
  assert.equal(e.clusters,4);close(e.meanSe,0.19982631347136331,1e-12,'the same design');
});

test('what the kernel cannot read is said',()=>{
  assert.throws(()=>surveyEstimate(LONELY.map((r,i)=>i?r:{...r,weight:-1})),/weight below 0/);
  assert.throws(()=>surveyEstimate(LONELY.map(r=>({...r,weight:0}))),/add up to 0/);
  assert.throws(()=>surveyEstimate([]),/no rows/);
});
