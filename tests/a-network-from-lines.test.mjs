import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

/* A NETWORK FROM A LINE LAYER (experiment 243, 0.217). A river or a ferry is a line, not a street: "We can convert
 * waterways to routes" (the practitioner, 2026-12-05). Street network builds a network from a connected Lines layer,
 * each vertex a junction and each segment a link both ways, lines joined only where their vertices coincide, so no
 * distance is chosen for them to meet. */
const bundle=async entry=>{
  const r=await build({absWorkingDir:process.cwd(),entryPoints:[entry],bundle:true,write:false,platform:'node',format:'esm'});
  return import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'));
};
const {networkFromLines}=await bundle('src/network-from-lines.ts');
const core=await bundle('src/core.ts');
const L=(id,coordinates)=>({type:'Feature',id,properties:{name:id},geometry:{type:'LineString',coordinates}});
// Two reaches meeting at [30.1,1.0], and a third line that comes within 30 m of the second but shares no vertex.
const layer={kind:'lines',source:'test',features:[L('up',[[30.0,1.0],[30.05,1.0],[30.1,1.0]]),L('down',[[30.1,1.0],[30.2,1.0]]),
  L('apart',[[30.15,1.0003],[30.15,1.1]])]};

test('lines become junctions and links, joined where vertices coincide and nowhere else', ()=>{
  const n=networkFromLines(layer,'Rivers');
  assert.equal(n.nodes.length,6,'five distinct vertices on up and down, less the shared one, plus two apart');
  assert.equal(n.edges.length,8,'four segments, each both ways');
  const metres=n.edges.filter(e=>e.from!==e.to).reduce((a,e)=>a+e.lengthM,0)/2;
  assert.ok(Math.abs(metres-(0.2*111195+0.0997*110574))<600,`total length ${metres}`);
  assert.match(n.source,/Rivers/);assert.match(n.source,/3 lines/);
});

test('a MultiLineString is each of its parts', ()=>{
  const n=networkFromLines({kind:'lines',source:'t',features:[{type:'Feature',id:'m',properties:{name:'m'},
    geometry:{type:'MultiLineString',coordinates:[[[0,0],[0,0.01]],[[1,0],[1,0.01]]]}}]},'M');
  assert.equal(n.nodes.length,4);assert.equal(n.edges.length,4);
});

test('a workflow measures along the lines: Lines into Street network into Measure distance', async()=>{
  const P=(id,c)=>({type:'FeatureCollection',features:[{type:'Feature',id,properties:{name:id},geometry:{type:'Point',coordinates:c}}]});
  const w={schema:'fieldwork/workflow/1',name:'How far along the river?',nodes:[
    {id:'river',type:'line_input',x:0,y:0,params:{label:'River',inputMethod:'file',data:layer}},
    {id:'net',type:'network_input',x:0,y:0,params:{label:'Along the river',inputMethod:'lines',data:{nodes:[],edges:[],source:'built when the workflow runs'}}},
    {id:'a',type:'point_input',x:0,y:0,params:{label:'Landing',data:P('landing',[30.0,1.0])}},
    {id:'b',type:'point_input',x:0,y:0,params:{label:'Market',data:P('market',[30.2,1.0])}},
    {id:'m',type:'measure_distance',x:0,y:0,params:{label:'Along the river',unit:'kilometres'}},
    {id:'t',type:'table_output',x:0,y:0,params:{label:'Distance'}}],
    edges:[{id:'1',from:'river',to:'net',port:'lines'},{id:'2',from:'a',to:'m',port:'points'},{id:'3',from:'b',to:'m',port:'candidates'},
      {id:'4',from:'net',to:'m',port:'network'},{id:'5',from:'m',to:'t',port:'table'}]};
  core.validateWorkflow(w);
  const run=await core.executeWorkflow(w,async()=>[]);
  const row=run.outputs.find(o=>o.nodeId==='t').rows[0];
  assert.ok(Math.abs(Number(row.value)-22.24)<0.05,`along the river: ${row.value}`);
});

test('Street network from lines needs the lines connected, and nothing else', ()=>{
  const node={id:'net',type:'network_input',x:0,y:0,params:{label:'N',inputMethod:'lines',data:{nodes:[],edges:[],source:'x'}}};
  assert.deepEqual(core.requiredInputs(node).map(([p])=>p),['lines']);
  assert.deepEqual(core.requiredInputs({...node,params:{...node.params,inputMethod:'extract'}}).map(([p])=>p),[]);
});
