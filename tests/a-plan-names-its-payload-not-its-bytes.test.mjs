import test from 'node:test';
import assert from 'node:assert/strict';
import {Parser} from 'n3';
import {canvasN3} from '../build/canvas-semantics.js';

/** A PLAN NAMES ITS PAYLOAD, NOT ITS BYTES (0.229, 2026-12-13). Choosing the DRC example's Uganda workflow held the page
 *  2.4 s, past a 15-second click when six tests shared the machine; 0.5 s of it was this description of the canvas writing
 *  each step's configuration, a 166 MB street network among it, as JSON twice. A payload kept by its digest is named by
 *  that digest; the configuration says what was set, and the data is where `dataRef` says. */
test('a step whose data is kept by digest states the digest in its configuration and not the data',()=>{
  const edges=Array.from({length:5000},(_,i)=>({from:`osm-${i}`,to:`osm-${i+1}`,lengthM:10}));
  const workflow={schema:'fieldwork/workflow/1',name:'w',nodes:[
    {id:'net',type:'network_input',x:0,y:0,params:{label:'Roads',inputMethod:'extract',travelMode:'driving',dataRef:'data-5001-abc',data:{nodes:[],edges}}},
    {id:'pts',type:'point_input',x:0,y:0,params:{label:'Pins',data:{type:'FeatureCollection',features:[]}}}],edges:[]};
  const n3=canvasN3(workflow);
  const quads=new Parser().parse(n3);
  const config=id=>JSON.parse(quads.find(q=>q.subject.value===`urn:fieldwork:canvas:node:${id}`&&q.predicate.value==='urn:fieldwork:configuration').object.value);
  assert.deepEqual(config('net'),{label:'Roads',inputMethod:'extract',travelMode:'driving',dataRef:'data-5001-abc'});
  assert.ok(n3.length<5000,`the description is ${n3.length} characters`);
  // Data held on the step itself, with no digest to name it, is still stated: nothing else says what it is.
  assert.deepEqual(config('pts').data,{type:'FeatureCollection',features:[]});
  assert.equal(workflow.nodes[0].params.data.edges.length,5000,'the workflow is not changed');
});

/** THE NETWORK SHARED, NOT COPIED (0.229, the same measurement): validating a workflow copied all of it, and 1.2 to 1.7 s
 *  of the 2.4 was structuredClone of Uganda's network. A network is read and never changed in place, by validation or
 *  after it (a new one replaces it whole), so the validated workflow holds the same one; everything else is copied. */
test('a validated workflow shares its street network with the one it was given and copies the rest',async()=>{
  const {validateWorkflow}=await import('../build/core.js');
  const data={nodes:[{id:'a',coordinates:[32.5,0.3]},{id:'b',coordinates:[32.51,0.3]}],edges:[{from:'a',to:'b',lengthM:1100}],source:'A test'};
  const raw={schema:'fieldwork/workflow/1',name:'w',nodes:[{id:'net',type:'network_input',x:0,y:0,params:{label:'Roads',inputMethod:'file',data}}],edges:[]};
  const w=validateWorkflow(raw);
  assert.equal(w.nodes[0].params.data,data,'the same network');
  assert.notEqual(w.nodes[0].params,raw.nodes[0].params,'its settings copied');
  assert.notEqual(w.nodes[0],raw.nodes[0]);
  assert.equal(raw.nodes[0].params.data,data,'the workflow given is unchanged');
  // A network that is not one is refused as before.
  assert.throws(()=>validateWorkflow({...raw,nodes:[{...raw.nodes[0],params:{label:'Roads',data:{nodes:[{id:'a',coordinates:[32.5,0.3]}],edges:[{from:'a',to:'z',lengthM:5}],source:'x'}}}]}),/does not contain/);
});
