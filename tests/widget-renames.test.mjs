import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
// RENAMED_NODE_TYPES is declared in src/types.ts and re-exported by core, which is the module the
// build emits; types.ts carries no entry point of its own.
import {validateWorkflow,TYPES,RENAMED_NODE_TYPES} from '../build/core.js';

const workflow=(nodes,edges=[])=>({schema:'fieldwork/workflow/1',name:'test',nodes,edges});

test('a saved workflow naming a renamed type still opens, and is stamped', ()=>{
  // A rename is not a retirement. A retirement refuses and names the widget; a rename rewrites and
  // records that it did, because the operation is unchanged and refusing would destroy work for a
  // naming decision the practitioner did not make.
  const square={type:'Polygon',coordinates:[[[25.9,-24.7],[25.95,-24.7],[25.95,-24.65],[25.9,-24.65],[25.9,-24.7]]]};
  const w=validateWorkflow(workflow([
    {id:'area',type:'study_area',x:0,y:0,params:{source:'drawn',label:'Study area',selectionMode:'bbox',geometry:square}},
    {id:'grid',type:'samples',x:10,y:10,params:{spacingM:250}}],
    [{id:'e1',from:'area',to:'grid',port:'area'}]));
  const node=w.nodes.find(n=>n.id==='grid');
  assert.equal(node.type,'point_grid','the old identifier must resolve to the new type');
  assert.deepEqual(node.sourceMigration,{fromType:'samples',version:'1'},
    'a rewrite a practitioner did not ask for must be visible in the file');
  assert.equal(node.params.spacingM,250,'parameters survive a rename untouched');
  assert.equal(w.edges[0].port,'area','a rename does not touch ports');
});

test('every renamed type maps to a type that exists', ()=>{
  for(const [from,to] of Object.entries(RENAMED_NODE_TYPES)){
    assert.ok(TYPES[to],`${from} is renamed to ${to}, which is not a node type`);
    assert.ok(!TYPES[from],`${from} must no longer be a node type, or the rename is incomplete`);
  }
});

test('the registry declares the archived name for every rename, and only for real ones', ()=>{
  const registry=JSON.parse(readFileSync(new URL('../widgets/registry.json',import.meta.url),'utf8'));
  const declared=new Map();
  for(const entry of registry.widgets)
    for(const previous of entry.previousNodeTypes??[])declared.set(previous,entry.nodeType);
  assert.deepEqual(Object.fromEntries(declared),RENAMED_NODE_TYPES,
    'the registry and the application must agree about what was renamed to what');
});

test('a rename runs before a retirement refuses, so the refusal names the right widget', ()=>{
  // The 2026-10-06 fixture names BOTH a renamed type (`samples`) and a retired one (`access`), and
  // it refuses by design -- a widget decomposed into three steps cannot be migrated to one other
  // widget. What this asserts is the ordering: the rename has already been applied by the time the
  // retirement check runs, so a practitioner is told about the widget that actually cannot be
  // replaced rather than about a name that was merely changed.
  const raw=JSON.parse(readFileSync(new URL('./fixtures/old-naledi-source-2026-10-06.json',import.meta.url),'utf8'));
  assert.ok(raw.nodes.some(n=>n.type==='samples'),'the fixture must still name the old type, or this test is vacuous');
  assert.throws(()=>validateWorkflow(raw),error=>{
    // Diagnostic evidence comes first in this file since 2026-11-11, when its migration to Apply ruleset ended with its
    // ruleset; either way the refusal names a retired widget and not the renamed one.
    assert.match(error.message,/Select nearby facilities|Diagnostic evidence|Facility access/,'the refusal must name the retired widget');
    assert.doesNotMatch(error.message,/samples|Point grid/,'a renamed widget must not appear in a retirement refusal');
    return true;
  });
});

test('a saved Deduplicate records step, typed deduplicate_points before 0.216, opens with its decisions (2026-12-05)', ()=>{
  const table={kind:'data-table',keys:['work','title'],valueField:'year',rows:[{key:{work:'w1',title:'A'},value:2021}],rowCount:1,missingValueCount:0};
  const decisions=[{key:'t:1|t:2',decision:'match',keep:'a',signature:'s',reason:'one work twice'}];
  const w=validateWorkflow(workflow([
    {id:'t',type:'table_input',x:0,y:0,params:{label:'Works',keys:['work','title'],valueField:'year',data:table}},
    {id:'d',type:'deduplicate_points',x:10,y:10,params:{label:'One row per work',format:'table',blockColumns:['title'],nameField:'name',
      nameMatch:'exact',fuzzyThreshold:0.88,blockDistanceM:500,nearDistanceM:50,matchThreshold:2,reviewThreshold:1,decisions}}],
    [{id:'e1',from:'t',to:'d',port:'records'}]));
  const node=w.nodes.find(n=>n.id==='d');
  assert.equal(node.type,'deduplicate_records');
  assert.deepEqual(node.sourceMigration,{fromType:'deduplicate_points',version:'1'});
  assert.deepEqual(node.params.decisions,decisions,'the decisions a person made survive the rename');
});
