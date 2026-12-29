/** THE APPLY RULESET AUDIT'S ENGINE FINDINGS (docs/audits/apply_ruleset_audit-2026-12-08.md, validated the same day).
 *  Each test failed on the code the audit read. The editor's findings are in tests/apply-ruleset-audit.browser.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInThisContext} from 'node:vm';
import {executeWorkflow,validateWorkflow} from '../build/core.js';
import {pinnedRuleset} from '../build/rule-application.js';
import {runApplyRuleset,publishedAsAuthored} from '../build/run-ruleset.js';
import {evaluateAuthored,rulesetMethod} from '../build/rule-evaluation.js';
import {readValue,authoredDataIssues} from '../build/authored-application.js';
import {authoredUnitProblems} from '../build/authored-rules.js';
import {checkRulesetJson,rulesetTemplate} from '../build/ruleset-json.js';
import {resolveRuleset,WRITTEN_IN_WORKFLOW} from '../build/rulesets.js';

const root=new URL('../',import.meta.url);
globalThis.self=globalThis;
runInThisContext(readFileSync(new URL('vendor/eye-21.1.24.js',root),'utf8'),{filename:'eye.js'});
const reason=async input=>(await eyereasoner.n3reasoner(input,undefined,{outputType:'quads'}))
  .map(q=>({subject:q.subject.value,predicate:q.predicate.value,object:q.object.value}));
const every=then=>({any:[{all:[]}],then});
const written=kind=>({id:WRITTEN_IN_WORKFLOW,version:'1.0.0',title:'Rules written in this workflow',inputs:[['subjects',kind]],output:kind});
const ring=(x,y,d)=>[[x,y],[x+d,y],[x+d,y+d],[x,y+d],[x,y]];

test('ruleset-7: polygons evaluated directly carry their class, method and layer name, as the reasoner path gives them',async()=>{
  const layer={type:'FeatureCollection',features:[
    {type:'Feature',id:'a',properties:{name:'North',cases:12},geometry:{type:'Polygon',coordinates:[ring(0,0,1)]}},
    {type:'Feature',id:'b',properties:{name:'South',cases:2},geometry:{type:'Polygon',coordinates:[ring(1,0,1)]}}]};
  const node={id:'r',type:'apply_ruleset',params:{label:'Burden',ruleset:written('polygons'),parameters:{},
    authored:{title:'Burden bands',mustNotBeReadAs:'',parameters:[],
      fields:[{attribute:'cases',predicate:'fwa:cases',kind:'number',unit:'http://qudt.org/vocab/unit/NUM',unitLabel:'cases'}],
      rules:[{any:[{all:[{field:'fwa:cases',comparator:'greaterThan',value:10}]}],then:[{predicate:'fwa:burden',value:'fwa:High'}]}],
      otherwise:[{predicate:'fwa:burden',value:'fwa:Low'}]}}};
  const value=await runApplyRuleset({inputs:{subjects:layer},node,reasoner:reason,receipts:[],runId:'t',workflow:{nodes:[node],edges:[]}});
  assert.deepEqual(value.features.map(f=>f.category),['High','Low']);
  assert.equal(value.method,'Burden bands');
  assert.equal(value.layerName,'Burden');
});

test('ruleset-8: a part of a date waits for the rule that writes the date',()=>{
  const fields=[{attribute:'day',predicate:'fwa:day',kind:'term'}];
  const records=[{id:'a',label:'a',properties:{day:'1/2'}}];
  const rules=[every([{predicate:'fwa:c_week',column:'week',datePart:{date:'fwa:c_onset',part:'epi-week'}}]),
    every([{predicate:'fwa:c_onset',column:'onset',datetime:{date:'fwa:day',form:'month/day',year:2021}}])];
  const out=evaluateAuthored(records,fields,rules);
  assert.equal(out.records[0].values.week,53);
  assert.deepEqual(out.records[0].missing,[]);
});

test('ruleset-9: a date compared for equality matches on the reasoner path, as it does evaluated directly',async()=>{
  const rows=[{key:{id:'a',onset:'2024-01-15'},value:1},{key:{id:'b',onset:'2024-01-16'},value:1}];
  const table={kind:'data-table',keys:['id','onset'],valueField:'n',rows,rowCount:2,missingValueCount:0};
  const pin=pinnedRuleset('urn:fieldwork:ruleset:extract-contract','1.0.0');
  const w={schema:'fieldwork/workflow/1',name:'Dates',nodes:[
    {id:'t',type:'table_input',x:0,y:0,params:{label:'Cases',keys:['id','onset'],valueField:'n',data:table}},
    {id:'r',type:'apply_ruleset',x:300,y:0,params:{label:'Day one',ruleset:{...written('table'),inputs:[['subjects','table']]},parameters:{},
      authored:{title:'Day one',mustNotBeReadAs:'',parameters:[],fields:[{attribute:'onset',predicate:'fwa:onset',kind:'date'}],
        rules:[{any:[{all:[{field:'fwa:onset',comparator:'equals',value:'2024-01-15'}]}],then:[{predicate:'fwa:first',value:'fwa:Yes'}]}]}}},
    {id:'out',type:'table_output',x:600,y:0,params:{label:'Out',inputMode:'table'}}],
    edges:[{id:'e',from:'t',to:'r',port:'subjects'},{id:'e2',from:'r',to:'out',port:'table'}]};
  void pin;
  const run=await executeWorkflow(validateWorkflow(JSON.parse(JSON.stringify(w))),reason);
  const rowsOut=run.outputs.find(o=>o.nodeId==='out').rows;
  assert.match(String(rowsOut.find(r=>r.key.id==='a').key.first??''),/Yes/);
});

test('ruleset-9: an unreadable date is said to be not a date; word rules are said to look for words',()=>{
  const layer={type:'FeatureCollection',features:[{type:'Feature',id:'a',properties:{onset:'soon'},geometry:null}]};
  const issues=authoredDataIssues(layer,[{attribute:'onset',predicate:'fwa:onset',kind:'date'}]);
  assert.match(issues[0].says,/not a date/);
  const records=[{id:'a',label:'a',properties:{c:'vomiting'}}];
  const out=evaluateAuthored(records,[{attribute:'c',predicate:'fwa:c',kind:'term'}],
    [{any:[{all:[{field:'fwa:c',comparator:'contains',value:'vomit'}]}],then:[{predicate:'fwa:s',value:'fwa:GI'}]}]);
  assert.match(rulesetMethod(out,{rules:[{then:[{predicate:'fwa:s',value:'fwa:GI'}]}]},['a']),/because a rule looks for words\./);
});

test('ruleset-10: a published ruleset run by the reasoner reads the column chosen for its input',async()=>{
  const keys=['site_id','scenario','basis','family','year','quantile'];
  const rows=[{key:{site_id:'s1',scenario:'ssp2',basis:'b',family:'with_vlm',year:'2050',quantile:'50'},value:410}];
  const table={kind:'data-table',keys,valueField:'change_mm',unit:'millimetre',rows,rowCount:1,missingValueCount:0};
  const pin=pinnedRuleset('urn:fieldwork:ruleset:extract-contract','1.0.0');
  const node={id:'r',type:'apply_ruleset',params:{label:'Extract',ruleset:pin,parameters:{},bindings:{'fw:projectedValue':'change_mm'}}};
  const value=await runApplyRuleset({inputs:{[pin.inputs[0][0]]:table},node,reasoner:reason,receipts:[],runId:'t',workflow:{nodes:[node],edges:[]}});
  // The file names its value change_mm, chosen for the ruleset's value_mm: read, it is 410 and readable.
  assert.doesNotMatch(JSON.stringify(value.rows??value.features),/Unreadable/);
});

test('ruleset-10: a published ruleset evaluated directly brings its settings, with their units, to the unit check',()=>{
  const published=resolveRuleset('urn:fieldwork:ruleset:seven-one-seven','2.0.0');
  const authored=publishedAsAuthored(published,undefined);
  assert.deepEqual(authored.parameters.map(p=>[p.name,p.unit]),published.parameters.map(p=>[p.name,p.unit]));
  assert.deepEqual(authoredUnitProblems(authored),[]);
});

test('ruleset-11: a setting added to or taken from a column is in the column\'s unit',()=>{
  const problems=authoredUnitProblems({fields:[{attribute:'wait',predicate:'fwa:wait',kind:'number',unit:'http://qudt.org/vocab/unit/MIN',unitLabel:'minutes'}],
    parameters:[{name:'grace',unit:'http://qudt.org/vocab/unit/HR',unitLabel:'hours'}],
    rules:[every([{predicate:'fwa:c_late',column:'late',compute:{left:{field:'fwa:wait'},operator:'minus',right:{setting:'grace'}}}])]});
  assert.equal(problems.length,1);
  assert.match(problems[0].says,/minutes.*hours/);
});

test('ruleset-11: the JSON reader checks a computed value, a part of a date and an otherwise',()=>{
  const file=then=>JSON.stringify({title:'t',mustNotBeReadAs:'a finding',parameters:[],
    fields:[{attribute:'a',predicate:'fwa:a',kind:'number',unit:'http://qudt.org/vocab/unit/NUM'},{attribute:'d',predicate:'fwa:d',kind:'date'}],
    rules:[{any:[{all:[]}],then:[then]}],otherwise:[{predicate:'nope',value:'x'}]});
  const said=then=>checkRulesetJson(file(then)).problems.map(p=>p.says).join(' | ');
  assert.match(said({predicate:'fwa:x',compute:{left:{field:'fwa:a'},operator:'modulo',right:2}}),/minus, plus, times or dividedBy/);
  assert.match(said({predicate:'fwa:x',datePart:{date:'fwa:d',part:'fortnight'}}),/epi-week/);
  assert.match(said({predicate:'fwa:x',compute:{left:{field:'fwa:a'},operator:'minus',right:1}}),/Otherwise 1/);
});

test('ruleset-11: a category typed plainly in JSON is the category the editor writes, so a later rule can read it',()=>{
  const words=rulesetTemplate('words',[]);
  assert.equal(words.rules[0].then[0].value,'fwa:gastrointestinal');
  const text=JSON.stringify({title:'t',mustNotBeReadAs:'a finding',parameters:[],fields:[{attribute:'sex',predicate:'fwa:sex',kind:'term'}],
    rules:[{any:[{all:[{field:'fwa:sex',comparator:'equals',value:'female'}]}],then:[{predicate:'fwa:group',value:'women'}]}]});
  const {ruleset,problems}=checkRulesetJson(text);
  assert.deepEqual(problems,[]);
  assert.equal(ruleset.rules[0].any[0].all[0].value,'fwa:female');
  assert.equal(ruleset.rules[0].then[0].value,'fwa:women');
});

test('audit-of-audits: rules evaluated directly are written into the receipt, as the reasoner path writes them',async()=>{
  const layer={type:'FeatureCollection',features:[
    {type:'Feature',id:'a',properties:{name:'North',cases:12},geometry:{type:'Polygon',coordinates:[ring(0,0,1)]}},
    {type:'Feature',id:'b',properties:{name:'South',cases:2},geometry:{type:'Polygon',coordinates:[ring(1,0,1)]}}]};
  const node={id:'r',type:'apply_ruleset',params:{label:'Burden',ruleset:written('polygons'),parameters:{},
    authored:{title:'Burden bands',mustNotBeReadAs:'',parameters:[],
      fields:[{attribute:'cases',predicate:'fwa:cases',kind:'number',unit:'http://qudt.org/vocab/unit/NUM',unitLabel:'cases'}],
      rules:[{any:[{all:[{field:'fwa:cases',comparator:'greaterThan',value:10}]}],then:[{predicate:'fwa:burden',value:'fwa:High'}]}],
      otherwise:[{predicate:'fwa:burden',value:'fwa:Low'}]}}};
  const receipts=[];
  await runApplyRuleset({inputs:{subjects:layer},node,reasoner:reason,receipts,runId:'t',workflow:{nodes:[node],edges:[]}});
  assert.equal(receipts.length,1);
  const r=receipts[0];
  assert.notEqual(r.rules.trim(),'','the receipt names no rules');
  assert.match(r.rules,/greaterThan|>/);
  assert.match(r.rules,/fwa:Low|Low/);
  assert.ok(r.input.includes(r.rules),'the receipt\'s input holds its rules');
  // The input is still N3 a reasoner can read.
  await reason(r.input);
});

/** ONE APPLY RULESET AFTER ANOTHER RAISES ONLY ITS OWN FINDINGS (0.229, review of PR #50). The table out is the table in,
 *  spread, so the second step carried the first one's gaps and issues; once it set `issuedBy` to itself for a finding of
 *  its own, the first one's were raised again under it. */
test('a second Apply ruleset carries no finding of the first',async()=>{
  const layer={kind:'data-table',keys:['id','onset'],valueField:'n',rows:[{key:{id:'a',onset:'soon'},value:1}],rowCount:1,missingValueCount:0,
    dataIssues:[{field:'x',why:'missing',count:1,of:1,says:'from r1'}],declarationGaps:[{field:'licence',says:'from r1'}],issuedBy:'r1'};
  const node={id:'r2',type:'apply_ruleset',params:{label:'Second',ruleset:written('table'),parameters:{},
    authored:{title:'Second',mustNotBeReadAs:'',parameters:[],fields:[{attribute:'onset',predicate:'fwa:onset',kind:'date'}],
      rules:[{any:[{all:[{field:'fwa:onset',comparator:'equals',value:'2024-01-15'}]}],then:[{predicate:'fwa:first',value:'fwa:Yes'}]}]}}};
  const value=await runApplyRuleset({inputs:{subjects:layer},node,reasoner:reason,receipts:[],runId:'t',workflow:{nodes:[node],edges:[]}});
  assert.equal(value.issuedBy,'r2');
  assert.deepEqual(value.dataIssues.map(i=>i.field),['onset'],'its own unreadable date, and not r1\'s');
  assert.equal(value.declarationGaps,undefined);
});
