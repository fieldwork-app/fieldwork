/** EVERY NUMBER IN DESCRIPTIVE STATISTICS' SENTENCE IS IN ITS RECEIPT (PR #59's re-review, 2026-12-15; experiment 208's
 *  rule, as `validate:sentence-numbers --strict` reads it): the quartile type, the columns of numbers and of categories,
 *  and the records with no by or within value were said and recorded nowhere. Numbers 0 to 3 are too common to trace, so
 *  the table here has four of each. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {executeWorkflow,validateWorkflow} from '../build/core.js';

const keys=['id','sex','district','a','b','c','d','e','f','g','h'];
const rows=Array.from({length:9},(_,i)=>({key:{id:String(i+1),sex:i<4?'':i%2?'F':'M',district:i<5?'':'1',
  a:String(i),b:String(2*i),c:String(3*i),d:String(i+4),e:i%2?'x':'y',f:i%3?'p':'q',g:i%2?'u':'v',h:i%4?'s':'t'},value:i}));
const workflow=validateWorkflow({schema:'fieldwork/workflow/1',name:'Described',nodes:[
  {id:'list',type:'table_input',x:0,y:0,params:{label:'List',keys,valueField:'age',
    columns:Object.fromEntries(['e','f','g','h'].map(c=>[c,{scale:'nominal',confirmed:true,origin:'practitioner'}])),
    data:{kind:'data-table',keys,valueField:'age',primaryKey:['id'],rows,rowCount:rows.length,missingValueCount:0}}},
  {id:'describe',type:'descriptive_statistics',x:250,y:0,params:{label:'Describe',columns:['a','b','c','d','e','f','g','h'],by:'sex',within:'district'}},
  {id:'shown',type:'table_output',x:500,y:0,params:{label:'Shown'}}],
  edges:[{id:'e1',from:'list',to:'describe',port:'records'},{id:'e2',from:'describe',to:'shown',port:'table'}]});

test('each number the sentence states is one its receipt holds',async()=>{
  const run=await executeWorkflow(workflow,async()=>[]);
  const receipt=run.receipts.find(r=>r.nodeId==='describe');
  assert.ok(receipt,'the step ran');
  const held=new Set();
  const harvest=v=>{if(typeof v==='number')held.add(v);else if(typeof v==='string')for(const m of v.matchAll(/-?\d+(?:\.\d+)?/g))held.add(Number(m[0]));
    else if(Array.isArray(v)){held.add(v.length);v.forEach(harvest);}else if(v&&typeof v==='object')for(const [k,x] of Object.entries(v))if(k!=='method')harvest(x);};
  harvest(receipt);
  const stated=[...receipt.method.matchAll(/-?\d[\d,]*(?:\.\d+)?/g)].map(m=>Number(m[0].replace(/,/g,''))).filter(n=>Math.abs(n)>3);
  assert.ok(stated.length>=4,receipt.method);
  assert.deepEqual(stated.filter(n=>!held.has(n)),[],receipt.method);
});
