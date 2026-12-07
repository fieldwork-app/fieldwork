import test from 'node:test';
import assert from 'node:assert/strict';
import {executeWorkflow} from '../build/core.js';

/** A NETWORK IN THE WRITE-UP (experiment 244, 2026-12-07): a Network step wrote no note, so its figure reached neither the
 *  Notes nor a gallery. It says what it drew, filed in Results, as a transmission tree does. */
const table=(keys,valueField,rows)=>({kind:'data-table',keys,valueField,primaryKey:keys,rowCount:rows.length,missingValueCount:0,
  rows:rows.map(r=>({key:Object.fromEntries(keys.map((k,i)=>[k,String(r[i])])),value:1}))});
const flow=section=>({schema:'fieldwork/workflow/1',exampleId:'blank',name:'Who writes with whom?',nodes:[
  {id:'nodes',type:'table_input',x:0,y:0,params:{label:'Authors',keys:['id','name','x','y','degree'],valueField:'n',
    data:table(['id','name','x','y','degree'],'n',[['a','Ana',0,0,1],['b','Ben',10,0,2],['c','Cy',20,5,1]])}},
  {id:'links',type:'table_input',x:0,y:200,params:{label:'Shared works',keys:['source','target'],valueField:'n',
    data:table(['source','target'],'n',[['a','b'],['b','c']])}},
  {id:'net',type:'network_output',x:300,y:100,params:{label:'Co-authors',...(section?{section}:{})}}],
  edges:[{id:'e1',from:'nodes',to:'net',port:'nodes'},{id:'e2',from:'links',to:'net',port:'links'}]});

test('a network says what it drew, in Results',async()=>{
  const run=await executeWorkflow(flow(),async()=>[]);
  assert.deepEqual(run.unfinished??[],[]);
  const notes=run.machined?.net;
  assert.ok(notes?.length,'a note for the network');
  assert.equal(notes[0].section,'Results');
  assert.match(notes[0].text,/^\*\*Co-authors\.\*\* 3 nodes and 2 links drawn/);
});

test('left out of the write-up, it writes none',async()=>{
  const run=await executeWorkflow(flow('none'),async()=>[]);
  const notes=run.machined?.net;
  assert.equal(notes,undefined);
});
