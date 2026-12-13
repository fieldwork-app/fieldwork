/** A VALID TABLE OUTSIDE ITS RULESET'S CONTRACT IS DIAGNOSED, NOT REFUSED (experiment 254, decided 2026-12-13).
 *
 *  The practitioner: "For #3, diagnose never refuse if the table is valid (esp SQL expression)  outside of provenance
 *  requirements." A table that misses a key column the ruleset declares, states another unit, or holds a value
 *  outside a declared set stopped the run with "<ruleset> cannot read this table". It now runs, and each failure is a
 *  finding on the step, which the data quality dialog and the receipt carry. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {executeWorkflow,validateWorkflow} from '../build/core.js';
import {pinnedRuleset} from '../build/rule-application.js';
import {readFileSync} from 'node:fs';
import {runInThisContext} from 'node:vm';

globalThis.self=globalThis;
runInThisContext(readFileSync(new URL('../vendor/eye-21.1.24.js',import.meta.url),'utf8'),{filename:'eye.js'});
const reason=async input=>(await eyereasoner.n3reasoner(input,undefined,{outputType:'quads'}))
  .map(q=>({subject:q.subject.value,predicate:q.predicate.value,object:q.object.value}));

const keys=['site_id','scenario','basis','family','year','quantile'];
const row=(family,value)=>({key:{site_id:'MNL',scenario:'ssp245',basis:'medium',family,year:'2100',quantile:'0.5'},value});
const table=(rows,over={})=>({kind:'data-table',keys,valueField:'value_mm',unit:'millimetre',rows,rowCount:rows.length,missingValueCount:0,...over});
function workflow(data){
  const pin=pinnedRuleset('urn:fieldwork:ruleset:extract-contract','1.0.0');
  return validateWorkflow(JSON.parse(JSON.stringify({schema:'fieldwork/workflow/1',name:'Projections',
    nodes:[{id:'p',type:'table_input',x:0,y:0,params:{label:'Projections',keys:data.keys,valueField:'value_mm',data}},
      {id:'r',type:'apply_ruleset',x:300,y:0,params:{label:'What the projections are',ruleset:pin,parameters:{}}},
      {id:'out',type:'table_output',x:600,y:0,params:{label:'Rows',inputMode:'table'}}],
    edges:[{id:'e',from:'p',to:'r',port:'projections'},{id:'e2',from:'r',to:'out',port:'table'}]})));
}
const issuesOf=run=>run.alerts.find(a=>a.nodeId==='r')?.dataIssues??[];

test('a family outside the declared pair is a finding, and the rows still reach the rules', async () => {
  const run=await executeWorkflow(workflow(table([row('with_vlm',410),row('with_gia',380)])),reason);
  const out=run.outputs.find(o=>o.nodeId==='out');
  assert.ok(out,'the run went on');
  assert.equal(out.rows.length,2,'both rows were judged');
  const found=issuesOf(run).find(i=>i.why==='contract');
  assert.ok(found,JSON.stringify(issuesOf(run)));
  assert.equal(found.field,'family');
  assert.match(found.says,/"with_gia"/);
});

test('a missing key column and another unit are findings too, each named once', async () => {
  const rows=[row('with_vlm',410)].map(r=>({...r,key:Object.fromEntries(Object.entries(r.key).filter(([k])=>k!=='quantile'))}));
  const run=await executeWorkflow(workflow(table(rows,{keys:keys.filter(k=>k!=='quantile'),unit:'foot'})),reason);
  assert.ok(run.outputs.find(o=>o.nodeId==='out'),'the run went on');
  const contract=issuesOf(run).filter(i=>i.why==='contract');
  assert.deepEqual(contract.map(i=>i.field).sort(),['quantile','unit'],JSON.stringify(contract));
});
