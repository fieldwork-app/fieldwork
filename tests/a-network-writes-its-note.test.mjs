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

/** A MATRIX OR AN ARC DIAGRAM PLACES NO NODE (2026-12-07): a nodes table without x and y, as Shape as a network gives
 *  it with its layout set to none, is drawn so; nodes and links still need the positions they are drawn at. */
const unplaced=form=>{const f=flow();const n=f.nodes[0];
  n.params={...n.params,keys:['id','name','degree'],data:table(['id','name','degree'],'n',[['a','Ana',1],['b','Ben',2],['c','Cy',1]])};
  f.nodes[2].params={...f.nodes[2].params,...(form?{form}:{})};return f;};

test('a matrix needs no positions, and its receipt records the specification it is drawn from',async()=>{
  const run=await executeWorkflow(unplaced('matrix'),async()=>[]);
  assert.deepEqual(run.unfinished??[],[]);
  const receipt=run.receipts.find(r=>r.nodeId==='net');
  assert.match(receipt.facts,/fw:rendererSpecification "/);
  assert.match(receipt.facts,/\\"rect\\"/);
});

test('nodes and links still need x and y',async()=>{
  await assert.rejects(executeWorkflow(unplaced(),async()=>[]),/The nodes table has no x or y column/);
});

test('a form that is not one of the three is refused',async()=>{
  const {validateWorkflow}=await import('../build/core.js');
  assert.throws(()=>validateWorkflow(unplaced('chord')),/nodes and links, an adjacency matrix or an arc diagram/);
});

/** WHAT A MATRIX OR AN ARC DIAGRAM SAYS IT DREW (the review of 0.219): each said its nodes were where the nodes table
 *  places them and sized by degree, in the note, the receipt's method and its facts, and neither places a node. */
for(const form of ['matrix','arc']){
  test(`an ${form==='arc'?'arc diagram':'adjacency matrix'} says how its nodes are ordered, not where they are placed`,async()=>{
    const run=await executeWorkflow(unplaced(form),async()=>[]);
    const note=run.machined.net[0].text,receipt=run.receipts.find(r=>r.nodeId==='net');
    for(const said of [note,receipt.method]){
      assert.doesNotMatch(said,/where the nodes table places it|sized by its degree/);
      assert.match(said,/connected group, then degree, then name/);
    }
    assert.doesNotMatch(receipt.facts,/fw:positionsMeaning/);
    assert.match(receipt.facts,new RegExp(`fw:networkForm "${form}"`));
  });
}

test('nodes and links still says where its nodes are, and that it means nothing to measure',async()=>{
  const run=await executeWorkflow(flow(),async()=>[]);
  const receipt=run.receipts.find(r=>r.nodeId==='net');
  assert.match(receipt.method,/where the nodes table places it/);
  assert.match(receipt.facts,/fw:positionsMeaning "none a reader can measure"/);
  assert.match(receipt.facts,/fw:networkForm "node-link"/);
});

test('Configure… says why nodes and links cannot be previewed from a nodes table without positions',async()=>{
  const {unplacedReason,networkFormName}=await import('../build/network-forms.js');
  assert.match(unplacedReason(['id','name','degree'],'node-link'),/no x or y column/);
  assert.equal(unplacedReason(['id','x','y'],'node-link'),undefined);
  assert.equal(unplacedReason(['id'],'matrix'),undefined);
  // The gallery names the form drawn, as it names a chart's.
  assert.deepEqual(['node-link','matrix','arc',undefined].map(networkFormName),['Nodes and links','Adjacency matrix','Arc diagram','Nodes and links']);
});
