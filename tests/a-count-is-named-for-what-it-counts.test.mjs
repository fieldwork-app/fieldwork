import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInThisContext} from 'node:vm';
import {executeWorkflow,validateWorkflow} from '../build/core.js';
import {parseCSV} from '../build/input-data.js';
import {dataTable} from '../build/data-table.js';
import {chartVegaSpec} from '../build/chart-vega.js';

/** A COUNT NAMED FOR WHAT IT COUNTS (0.231 item 7; decided 2026-12-14: what one row is is said in Describe columns…). A
 *  count of the sea-level example's hospitals read "rows: 69", and Cases by period over emergency visits counted
 *  "Cases". Where the practitioner says what one row is, Group table's count and Cases by period's are named in it;
 *  where nobody has, the count stays "rows" and its receipt says what one row is was not described. */
globalThis.self=globalThis;
runInThisContext(readFileSync(new URL('../vendor/eye-21.1.24.js',import.meta.url),'utf8'),{filename:'eye.js'});
const reason=async input=>(await eyereasoner.n3reasoner(input,undefined,{outputType:'quads'}))
  .map(q=>({subject:q.subject.value,predicate:q.predicate.value,object:q.object.value}));

const visits=dataTable(parseCSV('id,date,ward,age\n1,2026-01-05,A,4\n2,2026-01-05,B,30\n3,2026-01-06,A,51'),{keys:['id','date','ward'],valueField:'age'});
const VISIT={one:'visit',many:'visits'};
const run=(record,steps)=>executeWorkflow(validateWorkflow({schema:'fieldwork/workflow/1',name:'Visits',nodes:[
  {id:'t',type:'table_input',x:0,y:0,params:{label:'Visits',keys:visits.keys,valueField:'age',data:visits,...(record?{record}:{})}},...steps.nodes],
  edges:steps.edges}),reason);
const grouped={nodes:[{id:'g',type:'group_table',x:200,y:0,params:{label:'Visits by ward',by:['ward'],aggregate:'count'}},
  {id:'o',type:'table_output',x:400,y:0,params:{label:'Table'}}],
  edges:[{id:'a',from:'t',to:'g',port:'records'},{id:'b',from:'g',to:'o',port:'table'}]};
const series={nodes:[{id:'s',type:'case_series',x:200,y:0,params:{label:'Visits by day',source:'table',dateField:'date',dateKind:'report',period:'day',rowAsCase:true}},
  {id:'c',type:'chart_output',x:400,y:0,params:{label:'Chart'}}],
  edges:[{id:'a',from:'t',to:'s',port:'cases'},{id:'b',from:'s',to:'c',port:'records'}]};
const tableOf=(r,id)=>r.outputs.find(o=>o.nodeId===id);

test('Group table counts visits where the rows are described as visits, and rows where they are not, saying so',async()=>{
  const said=await run(VISIT,grouped);
  const counted=said.receipts.find(x=>x.nodeId==='g');
  assert.match(counted.method,/^In "Visits by ward", the 3 visits were counted within ward/);
  assert.equal(JSON.stringify(said).includes('"valueField":"visits"'),true,'the count is named visits');
  const unsaid=await run(undefined,grouped);
  assert.match(unsaid.receipts.find(x=>x.nodeId==='g').method,/the 3 rows were counted within/);
  // "stands for", not "is": written as "... is is not described" until 2026-12-18, when the notes audience audit
  // printed it from the Oswego example (docs/audits/notes-audience-2026-12-17.md, notes-8).
  assert.match(unsaid.receipts.find(x=>x.nodeId==='g').method,/What one row of Visits stands for is not described/);
});

test('Cases by period over rows described as visits counts visits, and its chart says Visits, not Recorded count or Cases',async()=>{
  const said=await run(VISIT,series);
  const chart=tableOf(said,'c').chart;
  assert.equal(chart.valueTitle,'Visits');
  const spec=JSON.stringify(chartVegaSpec(chart,{}));
  assert.doesNotMatch(spec,/Recorded count|"Cases"/);
  const unsaid=await run(undefined,series);
  assert.equal(tableOf(unsaid,'c').chart.valueTitle,undefined);
});
