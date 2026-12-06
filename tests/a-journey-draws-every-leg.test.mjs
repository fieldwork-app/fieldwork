import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

/* A JOURNEY DRAWS EVERY LEG (experiment 243, 0.217). The letter's two journeys go by road, by air and by boat: the road
 * legs are measured along the streets by one Measure distance, the flight and the crossing in a straight line by
 * another. Map took one line layer, so the journey could not be drawn on one map. It now takes several, each its own
 * input, as it takes several polygon layers. */
const bundle=async entry=>{
  const r=await build({absWorkingDir:process.cwd(),entryPoints:[entry],bundle:true,write:false,platform:'node',format:'esm'});
  return import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'));
};
const core=await bundle('src/core.ts');
const P=(id,c,pair)=>({type:'Feature',id,properties:{name:id,pair},geometry:{type:'Point',coordinates:c}});
const fc=f=>({type:'FeatureCollection',features:f});
const pts=(id,label,features)=>({id,type:'point_input',x:0,y:0,params:{label,data:fc(features)}});
const dist=(id,label)=>({id,type:'measure_distance',x:0,y:0,params:{label,unit:'kilometres',named:{pointColumn:'pair',candidateColumn:'pair'}}});
const workflow=()=>({schema:'fieldwork/workflow/1',name:'Journey',nodes:[
  pts('o1','Road from',[P('nebbi',[31.09,2.479],'1')]),pts('d1','Road to',[P('arua',[30.912,3.049],'1')]),
  pts('o2','Flight from',[P('arua-air',[30.912,3.049],'2')]),pts('d2','Flight to',[P('entebbe',[32.447,0.039],'2')]),
  dist('road','Road legs'),dist('air','Flight'),
  {id:'map',type:'map_output',x:0,y:0,params:{label:'The journey',linesInputCount:2}}],
  edges:[{id:'a',from:'o1',to:'road',port:'points'},{id:'b',from:'d1',to:'road',port:'candidates'},
    {id:'c',from:'o2',to:'air',port:'points'},{id:'d',from:'d2',to:'air',port:'candidates'},
    {id:'e',from:'road',to:'map',port:'lines'},{id:'f',from:'air',to:'map',port:'lines_2'}]});

test('Map takes a second line layer as its own input', ()=>{
  const map=workflow().nodes.find(n=>n.id==='map');
  assert.deepEqual(core.nodeInputs(map).filter(([,t])=>t==='lines').map(([p])=>p),['lines','lines_2']);
  assert.deepEqual(core.nodeInputs({...map,params:{label:'M'}}).filter(([,t])=>t==='lines').map(([p])=>p),['lines'],'one until a second is connected');
});

test('both legs are drawn, each a layer named by the step that measured it', async()=>{
  const w=workflow();core.validateWorkflow(w);
  const run=await core.executeWorkflow(w,async()=>[]);
  assert.deepEqual(run.unfinished??[],[]);
  const lines=run.outputs.find(o=>o.nodeId==='map').lines;
  assert.deepEqual(lines.map(l=>[l.sourceNodeId,l.label,l.features.length]),[['road','Road legs',1],['air','Flight',1]]);
});

test('a map\'s count of line layers is checked', ()=>{
  const w=workflow();w.nodes.find(n=>n.id==='map').params.linesInputCount=0;
  assert.throws(()=>core.validateWorkflow(w),/line layers/);
});

// NO LIMIT ON LINE LAYERS (the practitioner, 2026-12-06: "Make it have no limit"). Six had been copied from the polygon
// layers without a decision.
test('a map takes as many line layers as are connected, each drawn', async()=>{
  const map={id:'map',type:'map_output',x:0,y:0,params:{label:'M',linesInputCount:9}};
  assert.equal(core.nodeInputs(map).filter(([,t])=>t==='lines').length,9);
  const w=workflow();const legs=[];
  for(let i=0;i<9;i++){legs.push(pts(`o${i}x`,`From ${i}`,[P(`a${i}`,[31+i*0.01,2],'1')]),pts(`d${i}x`,`To ${i}`,[P(`b${i}`,[31+i*0.01,2.1],'1')]),dist(`m${i}`,`Leg ${i}`));}
  w.nodes=[...legs,{...map}];
  w.edges=Array.from({length:9},(_,i)=>[{id:`p${i}`,from:`o${i}x`,to:`m${i}`,port:'points'},{id:`c${i}`,from:`d${i}x`,to:`m${i}`,port:'candidates'},
    {id:`l${i}`,from:`m${i}`,to:'map',port:i?`lines_${i+1}`:'lines'}]).flat();
  core.validateWorkflow(w);
  const run=await core.executeWorkflow(w,async()=>[]);
  assert.equal(run.outputs.find(o=>o.nodeId==='map').lines.length,9);
});

// EVERY LINE PORT IS A LAYER (PR #23 review, 2026-12-06): `KIND_BY_PORT` knew only `lines`, so a second line layer was
// drawn and listed nowhere in Manage layers, and the receipt gave every line layer the port `lines`.
test('every line layer is listed in Manage layers, named by its own step', async()=>{
  const {drawablePort,mapLayerList}=await bundle('src/map-layer-list.ts');
  assert.equal(drawablePort('lines_2'),true);assert.equal(drawablePort('lines_12'),true);
  const node={id:'map',type:'map_output',params:{label:'Map',linesInputCount:3}};
  const edges=[{to:'map',from:'road',port:'lines'},{to:'map',from:'air',port:'lines_3'}];
  const list=mapLayerList(node,edges,id=>({road:'Road legs',air:'Flight'}[id]));
  assert.deepEqual(list.filter(l=>l.kind==='LinesLayer').map(l=>[l.port,l.label]),[['lines','Road legs'],['lines_3','Flight']]);
  assert.equal(mapLayerList(node,[{to:'map',from:'x',port:'lines_2'}],()=>undefined)[0].label,'Lines 2','the port when the step has no name');
});

test('the receipt names each line layer\'s own port', async()=>{
  const w=workflow();w.edges=w.edges.filter(e=>e.port!=='lines');
  const run=await core.executeWorkflow(w,async()=>[]);
  const {mapSpecificationFacts}=await bundle('src/map-communication.ts');
  const receipt={facts:''};mapSpecificationFacts(w.nodes.find(n=>n.id==='map'),run.outputs.find(o=>o.nodeId==='map'),w,'run',receipt);
  const facts=receipt.facts;
  const lines=[...facts.matchAll(/fw:layerKind <urn:fieldwork:LinesLayer>;[^\]]*fw:layerPort "([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(lines,['lines_2'],'the flight came in on lines_2 with lines unplugged');
});
