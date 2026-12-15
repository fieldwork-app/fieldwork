import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInThisContext} from 'node:vm';
import {executeWorkflow,validateWorkflow} from '../build/core.js';
import {parseCSV} from '../build/input-data.js';
import {dataTable} from '../build/data-table.js';
import {build} from 'esbuild';

const bundled=await build({absWorkingDir:process.cwd(),entryPoints:['src/data-issue-notice.ts'],bundle:true,write:false,platform:'node',format:'esm'});
const {dataIssueNotice}=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'));

/** A COUNT SHADED ON AREAS IS FLAGGED (0.231 item 3, experiment 256's step 4). A count of cases shaded on areas of
 *  different sizes and populations shows where the areas are big or full of people as much as where cases are common.
 *  The map is drawn as asked, and the step says it: a data issue on the Map, never a refusal. Built as Salmonella's
 *  Länder map is: a count of the cases by Land, brought beside the Länder, summed, joined and shaded. */
globalThis.self=globalThis;
runInThisContext(readFileSync(new URL('../vendor/eye-21.1.24.js',import.meta.url),'utf8'),{filename:'eye.js'});
const reason=async input=>(await eyereasoner.n3reasoner(input,undefined,{outputType:'quads'}))
  .map(q=>({subject:q.subject.value,predicate:q.predicate.value,object:q.object.value}));

const cases=dataTable(parseCSV('id,district,age\n1,North,4\n2,North,30\n3,South,51'),{keys:['id','district'],valueField:'age'});
const districts=dataTable(parseCSV('district,code,people\nNorth,n,1000\nSouth,s,4000'),{keys:['district','code'],valueField:'people'});
const square=(x,y)=>[[[x,y],[x+1,y],[x+1,y+1],[x,y+1],[x,y]]];
const area={id:'area',type:'study_area',x:0,y:400,params:{label:'Two districts',source:'drawn',selectionMode:'polygon',
  geometry:{type:'MultiPolygon',coordinates:[square(30,0),square(31,0)]},
  boundary:{boundaryID:'TST-ADM1-1',unitID:'n s',unitName:'North, South',source:'test',licence:'CC BY 4.0',
    units:[{id:'n',name:'North'},{id:'s',name:'South'}]}}};
const workflow=(shaded)=>validateWorkflow({schema:'fieldwork/workflow/1',name:'Cases on districts',nodes:[
  {id:'cases',type:'table_input',x:0,y:0,params:{label:'Cases',keys:cases.keys,valueField:'age',data:cases}},
  {id:'count',type:'group_table',x:200,y:0,params:{label:'Cases by district',by:['district'],aggregate:'count'}},
  {id:'districts',type:'table_input',x:0,y:200,params:{label:'Districts',keys:districts.keys,valueField:'people',data:districts}},
  {id:'beside',type:'relate_table',x:400,y:100,params:{label:'Each district with its cases',on:'district',bring:'rows',bringAs:'cases',normalisation:'exact'}},
  {id:'sum',type:'group_table',x:600,y:100,params:{label:'Cases in each district',by:['district','code'],aggregate:shaded,total:'cases'}},
  area,
  {id:'join',type:'join_table_to_area',x:800,y:100,params:{label:'Cases on the districts',keyField:'district',normalisation:'exact'}},
  {id:'map',type:'map_output',x:1000,y:100,params:{label:'Cases by district',basemap:'none'}}],
  edges:[{id:'a',from:'cases',to:'count',port:'records'},{id:'b',from:'districts',to:'beside',port:'records'},
    {id:'c',from:'count',to:'beside',port:'related'},{id:'d',from:'beside',to:'sum',port:'records'},
    {id:'e',from:'sum',to:'join',port:'records'},{id:'f',from:'area',to:'join',port:'area'},{id:'g',from:'join',to:'map',port:'polygons'}]});

test('a count of cases shaded on areas is a data issue on the Map, and the map is still drawn',async()=>{
  const run=await executeWorkflow(workflow('sum'),reason);
  const map=run.outputs.find(o=>o.nodeId==='map');
  assert.ok(map,'the map is drawn');
  assert.deepEqual(map.polygons.features.map(f=>f.value),[2,1]);
  const alert=run.alerts.find(a=>a.nodeId==='map');
  assert.ok(alert,'the Map carries a finding');
  const issue=alert.dataIssues.find(i=>i.kind==='CountOnAreas');
  assert.ok(issue,JSON.stringify(alert.dataIssues));
  assert.equal(issue.why,'design');
  assert.match(issue.says,/count/);
  // Raised once, by the step that shades it, not on the join or the totals above.
  assert.deepEqual(run.alerts.filter(a=>a.dataIssues?.some(i=>i.kind==='CountOnAreas')).map(a=>a.nodeId),['map']);
  // The line after the run says it as what it is, not as records the rules could not read.
  const notice=dataIssueNotice([alert],['Cases by district']);
  assert.doesNotMatch(notice,/could not be read|rules/);
  assert.match(notice,/count shaded on areas/i);
});

test('a mean of counts is not a count, so shaded it raises nothing',async()=>{
  const run=await executeWorkflow(workflow('mean'),reason);
  assert.ok(run.outputs.find(o=>o.nodeId==='map'));
  assert.equal(run.alerts.find(a=>a.nodeId==='map')?.dataIssues?.some(i=>i.kind==='CountOnAreas')??false,false);
});

// PR #59'S RE-REVIEW (2026-12-15): the Map's receipt never held the finding nor the classes chosen. Its receipt is
// pushed by the drawing and the value handed back has none, so both were added to nothing.
test('the Map’s receipt says the count shaded on areas and the classes it was drawn in',async()=>{
  const w=workflow('sum');w.nodes.find(n=>n.id==='map').params.polygonClasses={by:'equal'};
  const run=await executeWorkflow(w,reason);
  const facts=run.receipts.filter(r=>r.nodeId==='map').map(r=>r.facts).join('\n');
  assert.match(facts,/CountOnAreas/,'the finding is in the receipt');
  assert.match(facts,/fw:drawnAs "polygons: /,'the classes are in the receipt');
  const view=`urn:fieldwork:run:${run.runId}:output:map:view`;
  assert.ok(facts.includes(`<${view}> fw:drawnAs`),'said of the Map’s own view, the activity its receipt describes');
});
