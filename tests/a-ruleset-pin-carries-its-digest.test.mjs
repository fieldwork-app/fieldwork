/** A RULESET PIN CARRIES ITS DIGEST (0.229 item 4, experiment 255's D3; lifts the blocker ruleset-pin-has-no-digest,
 *  standing since 2026-10-14). A pin named a version and no digest, so a receipt could not prove which text it applied.
 *  Now a pin and a receipt carry the sha256 of the ruleset's canonical JSON, and resolving a pin checks it: a ruleset
 *  changed at an unchanged version is refused rather than run. A pin saved before has no digest and still resolves. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInThisContext} from 'node:vm';
import {executeWorkflow,validateWorkflow} from '../build/core.js';
import {pinnedRuleset} from '../build/rule-application.js';
import {resolveRuleset,rulesetCitation,rulesetDigest} from '../build/rulesets.js';

globalThis.self=globalThis;
runInThisContext(readFileSync(new URL('../vendor/eye-21.1.24.js',import.meta.url),'utf8'),{filename:'eye.js'});
const reason=async input=>(await eyereasoner.n3reasoner(input,undefined,{outputType:'quads'}))
  .map(q=>({subject:q.subject.value,predicate:q.predicate.value,object:q.object.value}));
const canonical=v=>Array.isArray(v)?`[${v.map(canonical).join(',')}]`:v&&typeof v==='object'
  ?`{${Object.keys(v).sort().filter(k=>v[k]!==undefined).map(k=>`${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`:JSON.stringify(v);
const ID='urn:fieldwork:ruleset:extract-contract';
const file=JSON.parse(readFileSync(new URL('../rulesets/extract-contract/1.1.0.json',import.meta.url),'utf8'));
const expected=createHash('sha256').update(canonical(file),'utf8').digest('hex');

test('the digest is the sha256 of the ruleset file\'s canonical JSON, on the pin and on the citation', ()=>{
  assert.equal(rulesetDigest(resolveRuleset(ID,'1.1.0')),expected);
  assert.equal(pinnedRuleset(ID,'1.1.0').sha256,expected);
  assert.equal(rulesetCitation(resolveRuleset(ID,'1.1.0')).sha256,expected);
  assert.notEqual(pinnedRuleset(ID,'1.0.0').sha256,expected,'each version its own');
});

/** The digest is of the text it is given (review of PR #50): it hashed the bundled copy whenever the id and version
 *  were this build's, so a changed text at the same version had the bundled digest. */
test('a ruleset changed at the same id and version has a digest of its own', ()=>{
  const changed={...resolveRuleset(ID,'1.1.0'),rules:'TAMPERED'};
  assert.notEqual(rulesetDigest(changed),expected);
  assert.equal(rulesetDigest(changed),createHash('sha256').update(canonical(changed),'utf8').digest('hex'));
  assert.equal(rulesetDigest(resolveRuleset(ID,'1.1.0')),expected,'the bundled text still has its own');
});

test('a pin whose digest does not match the ruleset this build carries is refused; one with none still resolves', ()=>{
  assert.throws(()=>resolveRuleset(ID,'1.1.0','0'.repeat(64)),/changed since this workflow pinned it/);
  assert.equal(resolveRuleset(ID,'1.1.0',expected).version,'1.1.0');
  assert.equal(resolveRuleset(ID,'1.1.0').version,'1.1.0');
});

const keys=['site_id','scenario','basis','family','year','quantile'];
const data={kind:'data-table',keys,valueField:'value_mm',unit:'millimetre',
  rows:[{key:{site_id:'MNL',scenario:'ssp245',basis:'medium',family:'with_vlm',year:'2100',quantile:'0.5'},value:410}],rowCount:1,missingValueCount:0};
const flow=pin=>validateWorkflow(JSON.parse(JSON.stringify({schema:'fieldwork/workflow/1',name:'Projections',
  nodes:[{id:'p',type:'table_input',x:0,y:0,params:{label:'Projections',keys,valueField:'value_mm',data}},
    {id:'r',type:'apply_ruleset',x:300,y:0,params:{label:'Rules',ruleset:pin,parameters:{}}},
    {id:'out',type:'table_output',x:600,y:0,params:{label:'Rows',inputMode:'table'}}],
  edges:[{id:'e',from:'p',to:'r',port:'projections'},{id:'e2',from:'r',to:'out',port:'table'}]})));

test('a run\'s receipt cites the digest; a pin with a changed digest does not run', async ()=>{
  const run=await executeWorkflow(flow(pinnedRuleset(ID,'1.1.0')),reason);
  const receipt=run.receipts.find(r=>r.nodeId==='r'||r.ruleset);
  assert.equal(receipt?.ruleset?.sha256,expected,JSON.stringify(receipt?.ruleset??run.receipts.map(r=>Object.keys(r))));
  // Refused before anything runs, or recorded as the step's failure: either way nothing comes out of it.
  let said;
  try{const changed=await executeWorkflow(flow({...pinnedRuleset(ID,'1.1.0'),sha256:'0'.repeat(64)}),reason);
    assert.ok(!changed.outputs.find(o=>o.nodeId==='out'),'nothing ran on a ruleset that is not the one pinned');
    said=JSON.stringify(changed.unfinished??changed.errors??changed);}
  catch(error){said=error.message;}
  assert.match(said,/changed since this workflow pinned it/);
});

/** Review of PR #50: a digest that is not a string failed as "sha256.slice is not a function" when compared. */
test('a workflow pinning a digest that is not a sha256 is refused by name', ()=>{
  for(const sha256 of [123,'abc','Z'.repeat(64)])
    assert.throws(()=>flow({...pinnedRuleset(ID,'1.1.0'),sha256}),/not a sha256/);
});
