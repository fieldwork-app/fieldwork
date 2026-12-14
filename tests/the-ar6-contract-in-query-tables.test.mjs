import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInThisContext} from 'node:vm';
import {executeWorkflow,validateWorkflow} from '../build/core.js';
import {applyRulesetSql} from '../build/sql-equivalent.js';
import {queryTables} from '../build/query-tables.js';
import {pinnedRuleset} from '../build/rule-application.js';
import {resolveRuleset} from '../build/rulesets.js';

/** THE AR6 RULESET IN QUERY TABLES (experiment 254; the practitioner, 2026-12-13: "We need the AR6 ruleset also
 *  expressed in the SQL widget as a validation that it's not a hardcoded ruleset."). Apply ruleset's As SQL shows the
 *  contract as a query of its own, made from what the ruleset declares and nothing written for AR6. That query, run by
 *  Query tables' own function on the same table, finds what the step finds: no row on the example's shape, the value
 *  outside the declared pair on a copy with a third family, the key column missing on a copy without it. The unit is
 *  the table's stated unit and not in its rows, so the query says so and does not check it. */
const require=createRequire(import.meta.url);
const SQL=await require('sql.js')();
globalThis.self=globalThis;
runInThisContext(readFileSync(new URL('../vendor/eye-21.1.24.js',import.meta.url),'utf8'),{filename:'eye.js'});
const reason=async input=>(await eyereasoner.n3reasoner(input,undefined,{outputType:'quads'}))
  .map(q=>({subject:q.subject.value,predicate:q.predicate.value,object:q.object.value}));

const KEYS=['site_id','scenario','basis','family','year','quantile'];
const row=(site,family,value,drop)=>({key:Object.fromEntries(Object.entries({site_id:site,scenario:'ssp245',basis:'medium',family,
  year:'2100',quantile:'0.5'}).filter(([k])=>k!==drop)),value});
const table=(rows,keys=KEYS)=>({kind:'data-table',keys,valueField:'value_mm',unit:'millimetre',rows,rowCount:rows.length,
  missingValueCount:rows.filter(r=>r.value===null).length});
const pin=pinnedRuleset('urn:fieldwork:ruleset:extract-contract','1.0.0');
const ruleset=resolveRuleset(pin.id,pin.version);

/** What the step finds of the contract, and what the query finds, each as `kind column value count`. */
async function both(t){
  const w={schema:'fieldwork/workflow/1',name:'AR6',nodes:[
    {id:'t',type:'table_input',x:0,y:0,params:{label:'Projections',keys:t.keys,valueField:'value_mm',data:t}},
    {id:'r',type:'apply_ruleset',x:300,y:0,params:{label:'What the projections are',ruleset:pin,parameters:{}}},
    {id:'out',type:'table_output',x:600,y:0,params:{label:'Out',inputMode:'table'}}],
    edges:[{id:'e',from:'t',to:'r',port:'projections'},{id:'e2',from:'r',to:'out',port:'table'}]};
  const run=await executeWorkflow(validateWorkflow(JSON.parse(JSON.stringify(w))),reason);
  const step=(run.alerts.find(a=>a.nodeId==='r')?.dataIssues??[]).filter(i=>i.why==='contract'&&i.kind!=='UnitNotRead')
    .map(i=>`${i.kind} ${i.field} ${i.kind==='ValueNotCoded'?(i.says.match(/holds "([^"]+)"/)?.[1]??''):''} ${i.kind==='ValueNotCoded'?i.count:''}`.trim()).sort();
  const shown=applyRulesetSql({fields:ruleset.inputContract.fieldFrom,rules:ruleset.authored.rules},{},t,'Projections',
    {title:ruleset.title,table:ruleset.inputContract.tableContract});
  assert.ok(shown.contractSql,'the contract is shown as a query');
  const got=queryTables(SQL,[{name:'Projections',table:t}],{label:'Contract',query:shown.contractSql});
  const query=got.table.rows.map(r=>{const k={...r.key};
    return `${k.kind} ${k.column} ${k.value??''} ${k.kind==='ValueNotCoded'?cnt(r):''}`.trim();}).sort();
  return {step,query,shown};
}
const cnt=r=>String(Number(r.key.records??r.value));

test('on the example’s shape, the contract query finds nothing, and neither does the step', async () => {
  const {step,query,shown}=await both(table([row('145','with_vlm',650),row('1708','without_vlm',null)]));
  assert.deepEqual(step,[]);assert.deepEqual(query,[]);
  assert.doesNotMatch(shown.sql,/that check is not SQL/);
  assert.match(shown.contractSql,/stated unit/);
});

test('a third family is found by both, with its count', async () => {
  const {step,query}=await both(table([row('145','with_vlm',650),row('260','with_gia',590),row('261','with_gia',600)]));
  assert.deepEqual(step,['ValueNotCoded family with_gia 2']);
  assert.deepEqual(query,step);
});

test('a missing key column is found by both', async () => {
  const {step,query}=await both(table([row('145','with_vlm',650,'quantile')],KEYS.filter(k=>k!=='quantile')));
  assert.deepEqual(step,['FieldMissing quantile']);
  assert.deepEqual(query,step);
});

/** THE CONTRACT QUERY, FOR ANY CONTRACT AND ANY TABLE (review of PR #50): its columns named whatever the contract
 *  declares; a stated unit with a line break in it kept inside its comment; and a key column found as the step finds
 *  it, among the table's keys, so the value column is not taken for a key. */
const {contractSql}=await import('../build/sql-equivalent.js');
const {tableContractFindings}=await import('../build/rulesets.js');
const run=(contract,t)=>queryTables(SQL,[{name:'Projections',table:t}],{label:'Contract',query:contractSql('Rules',contract,t,'Projections')});
const found=got=>got.table.rows.map(r=>`${r.key.kind} ${r.key.column}${r.key.kind==='ValueNotCoded'?` ${r.key.value} ${cnt(r)}`:''}`).sort();
const stepFinds=(contract,t)=>tableContractFindings(contract,t).filter(i=>i.kind!=='UnitNotRead')
  .map(i=>`${i.kind} ${i.field}${i.kind==='ValueNotCoded'?` ${i.says.match(/holds "([^"]+)"/)?.[1]} ${i.count}`:''}`).sort();

test('a contract with only a set of values names its columns', ()=>{
  const contract={closedVocabulary:[{column:'family',values:['with_vlm','without_vlm'],meaning:''}]};
  const t=table([row('260','with_gia',590)]);
  assert.deepEqual(found(run(contract,t)),['ValueNotCoded family with_gia 1']);
  assert.deepEqual(found(run(contract,t)),stepFinds(contract,t));
});

test('a stated unit with a line break stays in its comment', ()=>{
  const t={...table([row('145','with_vlm',650)]),unit:'mm\nDROP TABLE Projections;'};
  const sql=contractSql('Rules\nSELECT 1;',{requiredKeys:['site_id'],allowedUnits:['millimetre']},t,'Projections');
  for(const line of sql.split('\n'))assert.ok(!/^(DROP|SELECT 1)/.test(line),line);
  assert.deepEqual(found(run({requiredKeys:['site_id'],allowedUnits:['millimetre']},t)),[]);
});

test('the value column is not a key column, in the query as in the step', ()=>{
  const contract={requiredKeys:['site_id','value_mm']};
  const t=table([row('145','with_vlm',650)]);
  assert.deepEqual(stepFinds(contract,t),['FieldMissing value_mm']);
  assert.deepEqual(found(run(contract,t)),stepFinds(contract,t));
});
