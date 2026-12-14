import test from 'node:test';
import assert from 'node:assert/strict';

/** A STREET NETWORK IS CHECKED AND PREPARED ONCE FOR WHAT IT IS (experiment 252, 2026-12-10). Each run works on its own copy
 *  of the workflow, so a network kept per object was checked, split into parts and prepared for routing again on every
 *  run: on the DRC example's 119 MB network, 220, 431 and 154 ms each time, after the network input had copied it once
 *  more (586 ms). Kept by the network's content key, a second run over the same network does none of it again. */
const ring=[[29,1],[29.2,1],[29.2,1.2],[29,1.2],[29,1]];
const junctions=[['a',29.05,1.05],['b',29.1,1.05],['c',29.15,1.05],['d',29.1,1.1]];
const network={nodes:junctions.map(([id,x,y])=>({id,coordinates:[x,y]})),
  edges:[['a','b',5500],['b','a',5500],['b','c',5500],['c','b',5500],['b','d',5500],['d','b',5500]].map(([from,to,lengthM])=>({from,to,lengthM})),
  source:'A test network'};
const point=(id,name,c)=>({type:'FeatureCollection',features:[{type:'Feature',id,properties:{name},geometry:{type:'Point',coordinates:c}}]});
const w={schema:'fieldwork/workflow/1',id:'n',name:'Along the streets',nodes:[
  {id:'area',type:'study_area',x:0,y:0,params:{label:'Area',source:'drawn',selectionMode:'polygon',geometry:{type:'Polygon',coordinates:[ring]}}},
  {id:'net',type:'network_input',x:0,y:0,params:{label:'Streets',inputMethod:'file',travelMode:'walking',dataRef:'data-4-test',data:network}},
  {id:'from',type:'point_input',x:0,y:0,params:{label:'From',data:point('f','From',[29.05,1.051])}},
  {id:'to',type:'point_input',x:0,y:0,params:{label:'To',data:point('t','To',[29.15,1.051])}},
  {id:'route',type:'measure_distance',x:0,y:0,params:{label:'Along the streets',unit:'kilometres'}},
  {id:'legs',type:'table_output',x:0,y:0,params:{label:'Legs'}}],
  edges:[{id:'1',from:'area',to:'net',port:'area'},{id:'2',from:'from',to:'route',port:'points'},{id:'3',from:'to',to:'route',port:'candidates'},
    {id:'4',from:'net',to:'route',port:'network'},{id:'5',from:'route',to:'legs',port:'table'}]};

const ready=async()=>[{subject:'urn:fieldwork:area:area',predicate:'urn:fieldwork:readyForSpatialAnalysis',object:'true'}];

test('a second run over the same network neither checks nor prepares it again',async()=>{
  const {executeWorkflow,validateWorkflow}=await import('../build/core.js');
  const {networkWork}=await import('../build/network-measures.js');
  const run=async()=>{const v=validateWorkflow(w);const r=await executeWorkflow(v,ready,()=>{},undefined,{validated:true});
    return {r,given:v.nodes.find(n=>n.id==='net').params.data};};
  const first=await run();
  assert.ok(first.r.outputs.some(o=>o.nodeId==='legs'),'the run reaches its table');
  const after1={...networkWork};
  assert.equal(after1.checked,1);assert.equal(after1.parts,1);assert.equal(after1.prepared,1);
  await run();
  assert.deepEqual({...networkWork},after1,'nothing done again for the same network');
  // An edit that changes the data drops its key: a network without one is done again, per object.
  const {dataRef,...rest}=w.nodes[1].params;void dataRef;
  // A NEW NETWORK, as an edit makes one (0.229: a validated workflow shares its network rather than copying it, so the
  // same object without its key is the same network and is not done again).
  const edited={...w,nodes:w.nodes.map(n=>n.id==='net'?{...n,params:{...rest,data:structuredClone(rest.data)}}:n)};
  await executeWorkflow(validateWorkflow(edited),ready);
  assert.equal(networkWork.checked,2);
});

// PR #42 review: work kept for the one network last asked about by key was lost each time a run turned to another of
// its networks, as the DRC example's three street sources do, so one run did the same work again.
test('within one run, two networks asked about in turn are each worked once',async()=>{
  const {keptByNetwork,knowNetworkKey}=await import('../build/network-measures.js');
  const a={nodes:[],edges:[]},b={nodes:[],edges:[]};
  knowNetworkKey(a,'key-a');knowNetworkKey(b,'key-b');
  let made=0;
  for(const n of [a,b,a,b])keptByNetwork('slot',n,()=>++made);
  assert.equal(made,2);
});
