import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInThisContext} from 'node:vm';
import {executeWorkflow,validateWorkflow} from '../build/core.js';
import {parseCSV} from '../build/input-data.js';
import {dataTable,declaredWide,wideDataTable,recordsSaid} from '../build/data-table.js';
import {groupTable} from '../build/group-table.js';
import {recordFeeding} from '../build/downstream-names.js';
import {classifyValues,classMethodWords} from '../build/presentation.js';
import {rasterClassesSaid} from '../build/raster-panels.js';

/** A COUNT SAID AS WHAT IT COUNTS, EVERYWHERE IT IS SAID (Gemini's smaller notes on PR #59, carried to 0.232). 0.231
 *  named a count for what one row is; these are the places that still said it the old way, or said one as many. */
globalThis.self=globalThis;
runInThisContext(readFileSync(new URL('../vendor/eye-21.1.24.js',import.meta.url),'utf8'),{filename:'eye.js'});
const reason=async input=>(await eyereasoner.n3reasoner(input,undefined,{outputType:'quads'}))
  .map(q=>({subject:q.subject.value,predicate:q.predicate.value,object:q.object.value}));
const VISIT={one:'visit',many:'visits'};
const csv='id,date,ward,age\n1,2026-01-05,A,4\n2,2026-01-05,B,30\n3,2026-01-06,A,51';
const visits=dataTable(parseCSV(csv),{keys:['id','date','ward'],valueField:'age'});
const flow=(data,record,groupParams)=>({schema:'fieldwork/workflow/1',name:'Visits',nodes:[
  {id:'t',type:'table_input',x:0,y:0,params:{label:'Visits',keys:data.keys,valueField:'age',data,...(record?{record}:{})}},
  {id:'s',type:'select_rows',x:150,y:0,params:{label:'Every ward',keyColumn:'ward',values:['A','B']}},
  {id:'g',type:'group_table',x:300,y:0,params:{label:'Visits by ward',by:['ward'],aggregate:'count',...groupParams}},
  {id:'o',type:'table_output',x:450,y:0,params:{label:'Table'}}],
  edges:[{id:'a',from:'t',to:'s',port:'records'},{id:'b',from:'s',to:'g',port:'records'},{id:'c',from:'g',to:'o',port:'table'}]});

test('one row counted is said as one: "1 visit counted", "1 row counted"',async()=>{
  const one=dataTable(parseCSV('id,date,ward,age\n1,2026-01-05,A,4'),{keys:['id','date','ward'],valueField:'age'});
  const said=await executeWorkflow(validateWorkflow(flow(one,VISIT,{})),reason);
  assert.match(said.receipts.find(x=>x.nodeId==='g').method,/the 1 visit was counted within ward, into 1 group\./);
  const unsaid=await executeWorkflow(validateWorkflow(flow(one,undefined,{})),reason);
  assert.match(unsaid.receipts.find(x=>x.nodeId==='g').method,/the 1 row was counted within/);
});

test('a count beside each row is named for what a row is: "visits within ward"',async()=>{
  const r=groupTable({...visits,record:VISIT},{by:['ward'],aggregate:'count',beside:true});
  assert.ok(r.table.keys.includes('visits within ward'),r.table.keys.join(', '));
  const plain=groupTable(visits,{by:['ward'],aggregate:'count',beside:true});
  assert.ok(plain.table.keys.includes('rows within ward'),plain.table.keys.join(', '));
  const run=await executeWorkflow(validateWorkflow(flow(visits,VISIT,{beside:true})),reason);
  assert.match(run.receipts.find(x=>x.nodeId==='g').method,/“visits within ward”/);
});

test('what one row is is found past the steps that hand rows on, and not past one that makes new rows',()=>{
  const w=flow(visits,VISIT,{});
  assert.deepEqual(recordFeeding(w,'g'),VISIT);
  assert.equal(recordFeeding(w,'o'),undefined,'a table of groups is not a table of visits');
  assert.equal(recordFeeding(flow(visits,undefined,{}),'g'),undefined);
});

test('a wide table\'s records are said as what one record is',()=>{
  const file={headers:['district','men','women'],rows:[['North','3','4'],['South','5','6'],['East','7','8']]};
  const melted=declaredWide(wideDataTable(file,{keys:['district'],valueFields:['men','women'],
    measureKey:'measure',valueField:'population'}),{keys:['district'],measureKey:'measure'});
  assert.equal(recordsSaid(melted),'3 records');
  assert.equal(recordsSaid({...melted,record:{one:'district',many:'districts'}}),'3 districts');
});

test('one class is said as one, on a map\'s key and a raster\'s',()=>{
  const one=classifyValues([4,4,4]);
  assert.equal(one.classes,1);
  assert.match(classMethodWords(one),/^1 quantile class,/);
  assert.match(classMethodWords(one,true),/^1 quantile class ·/);
  assert.equal(rasterClassesSaid(1),'1 quantile class');
  assert.equal(rasterClassesSaid(1,'equal'),'1 equal step');
  assert.equal(rasterClassesSaid(5),'5 quantile classes');
});

test('a map\'s classes left empty are refused in words, not with a TypeError',()=>{
  const w={schema:'fieldwork/workflow/1',name:'Classes',nodes:[
    {id:'m',type:'map_output',x:0,y:0,params:{label:'Map',polygonClasses:null}}],edges:[]};
  assert.throws(()=>validateWorkflow(w),/A map’s polygon classes are quantiles/);
});
