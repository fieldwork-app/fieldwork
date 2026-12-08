import test from 'node:test';
import assert from 'node:assert/strict';
import {nodeInputs,outputOf,rulesetTakesRecords,followConnectedRecords} from '../build/core.js';
import {WRITTEN_IN_WORKFLOW} from '../build/rulesets.js';

/** THE RECORDS SAY WHAT THEY ARE (0.221; the practitioner, 2026-12-07: "Apply ruleset starts with no input port. I needed
 *  to go into configuration dialog to pick an input", and of its "Records arrive as": "it still needs a manual
 *  identification of its input"). A new step has its records port; what is connected sets points, a table or polygons,
 *  as a Map's, Chart's and Table's ports follow what is connected. A published ruleset keeps the input it declares. */
const step=params=>({id:'r',type:'apply_ruleset',params:{label:'Apply ruleset',parameters:{},...params}});
const written=kind=>({id:WRITTEN_IN_WORKFLOW,version:'1.0.0',title:'Rules written in this workflow',inputs:[['subjects',kind]],output:kind});
const source=(id,type,params={})=>({id,type,params:{label:id,...params}});

test('a new Apply ruleset has its records port before any ruleset is chosen',()=>{
  assert.deepEqual(nodeInputs(step({})).map(([p])=>p),['subjects']);
});

test('records connected set the kind, of a new step and of rules written in the workflow',()=>{
  for(const kind of ['points','table','polygons'])assert.equal(rulesetTakesRecords(step({ruleset:written('points')}),'subjects',kind),true,kind);
  assert.equal(rulesetTakesRecords(step({}),'subjects','polygons'),true);
  assert.equal(rulesetTakesRecords(step({}),'subjects','raster'),false,'not records');
  const w={nodes:[step({ruleset:written('points')}),source('map','map_output')],edges:[{id:'e',from:'r',to:'map',port:'points'}]};
  followConnectedRecords(w,'r','polygons');
  assert.deepEqual(w.nodes[0].params.ruleset.inputs,[['subjects','polygons']]);
  assert.equal(outputOf(w.nodes[0]),'polygons');
  assert.equal(w.edges.length,0,'what took the old output is disconnected');
  const fresh={nodes:[step({})],edges:[]};followConnectedRecords(fresh,'r','table');
  assert.deepEqual(nodeInputs(fresh.nodes[0]),[['subjects','table']]);
});

test('a published ruleset keeps the input it declares',()=>{
  const published=step({ruleset:{id:'urn:fieldwork:ruleset:outreach',version:'1.0.0',title:'Outreach',inputs:[['subjects','points']],output:'points'}});
  assert.equal(rulesetTakesRecords(published,'subjects','table'),false);
});
