/** A RULESET CHECKS WHAT THE TABLE SAYS OF ITS SOURCE, AS AN ALERT (experiment 115's P2, finished 2026-12-13).
 *
 *  The practitioner, 2026-10-15: "Provenance is something we can check if uploaded or not and can be flagged as an
 *  alert, not a blocker." And 2026-10-17: "The input table should carry those citations and those can be checked as
 *  required in the ruleset widget." Published projection extract 1.1.0 declares what the table's source must state --
 *  the dataset, by its DOI, and a licence -- and Apply ruleset reads what the steps upstream say of their source. An
 *  unstated or different one is a gap on the step, Not declared, and the run goes on. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {executeWorkflow,validateWorkflow} from '../build/core.js';
import {pinnedRuleset} from '../build/rule-application.js';
import {sourceDeclarationGaps,resolveRuleset} from '../build/rulesets.js';
import {readFileSync} from 'node:fs';
import {runInThisContext} from 'node:vm';

globalThis.self=globalThis;
runInThisContext(readFileSync(new URL('../vendor/eye-21.1.24.js',import.meta.url),'utf8'),{filename:'eye.js'});
const reason=async input=>(await eyereasoner.n3reasoner(input,undefined,{outputType:'quads'}))
  .map(q=>({subject:q.subject.value,predicate:q.predicate.value,object:q.object.value}));

const keys=['site_id','scenario','basis','family','year','quantile'];
const row=(family,value)=>({key:{site_id:'MNL',scenario:'ssp245',basis:'medium',family,year:'2100',quantile:'0.5'},value});
const data={kind:'data-table',keys,valueField:'value_mm',unit:'millimetre',rows:[row('with_vlm',410),row('without_vlm',380)],
  rowCount:2,missingValueCount:0};
function workflow(version,provenance){
  const pin=pinnedRuleset('urn:fieldwork:ruleset:extract-contract',version);
  return validateWorkflow(JSON.parse(JSON.stringify({schema:'fieldwork/workflow/1',name:'Projections',
    nodes:[{id:'p',type:'table_input',x:0,y:0,params:{label:'Projections',keys,valueField:'value_mm',data,
        ...(provenance?{provenance}:{})}},
      {id:'r',type:'apply_ruleset',x:300,y:0,params:{label:'What the projections are',ruleset:pin,parameters:{}}},
      {id:'out',type:'table_output',x:600,y:0,params:{label:'Rows',inputMode:'table'}}],
    edges:[{id:'e',from:'p',to:'r',port:'projections'},{id:'e2',from:'r',to:'out',port:'table'}]})));
}
const gapsOf=run=>run.alerts.find(a=>a.nodeId==='r')?.gaps??[];
const STATED={licence:'CC-BY-4.0',source:'IPCC AR6 Sea Level Projections',url:'https://doi.org/10.5281/zenodo.5914709'};

test('a table that says nothing of its source is flagged for the dataset and the licence, and still runs', async () => {
  const run=await executeWorkflow(workflow('1.1.0'),reason);
  assert.equal(run.outputs.find(o=>o.nodeId==='out')?.rows.length,2,'the run went on');
  assert.deepEqual(gapsOf(run).map(g=>g.field),['The dataset','Licence'],JSON.stringify(gapsOf(run)));
  assert.match(gapsOf(run)[0].says,/10\.5281\/zenodo\.5914709/,'the gap names what to state');
  assert.equal(run.alerts.find(a=>a.nodeId==='out')?.gaps,undefined,'raised by the step that found them, not by the output it reaches');
});

test('a table whose source names the dataset and its licence is not flagged', async () => {
  const run=await executeWorkflow(workflow('1.1.0',STATED),reason);
  assert.deepEqual(gapsOf(run),[]);
  // Only by the steps that FOUND them: the output reading the same table raises nothing of its own.
  assert.equal(run.alerts.find(a=>a.nodeId==='out'),undefined);
});

test('another dataset, or another licence, is named against the one the ruleset is for', async () => {
  const run=await executeWorkflow(workflow('1.1.0',{...STATED,url:'doi:10.5555/zenodo-example.1',licence:'CC-BY-NC-4.0'}),reason);
  const [dataset,licence]=gapsOf(run);
  assert.match(dataset.says,/10\.5555\/zenodo-example\.1/);
  assert.match(dataset.says,/10\.5281\/zenodo\.5914709/);
  assert.match(licence.says,/CC-BY-NC-4\.0/);
});

test('the pinned 1.0.0 declared nothing of the source, so a workflow pinned to it is not newly flagged', async () => {
  const run=await executeWorkflow(workflow('1.0.0'),reason);
  assert.deepEqual(gapsOf(run),[]);
});

test('read from a DOI in the citation as well as from the address, case aside', () => {
  const ruleset=resolveRuleset('urn:fieldwork:ruleset:extract-contract','1.1.0');
  assert.deepEqual(sourceDeclarationGaps(ruleset,[{licence:'CC-BY-4.0',
    citation:{type:'dataset',authors:[{family:'Garner'}],title:'IPCC AR6 Sea Level Projections',doi:'10.5281/ZENODO.5914709'}}]),[]);
  assert.equal(sourceDeclarationGaps(ruleset,[]).length,2);
});
