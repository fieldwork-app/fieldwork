import test from 'node:test';
import assert from 'node:assert/strict';
import {executeWorkflow} from '../build/core.js';

/** WHAT A STEP COMPUTED IS REMEMBERED WHATEVER ITS SIZE (the practitioner, 2026-12-21, having read the measurements).
 *
 *  The run kept a layer a step computed only while it held fewer than 500 features. The cap was set when the only
 *  reader was a picker's list of names, which 500 serves; a preview now computes what the next step would make of
 *  those features, so above 500 the preview said it was waiting for a run that had already happened.
 *
 *  MEASURED before it was lifted (Chromium, this Mac, points through a clip into a donut): holding the layer costs
 *  about 3 MB in the kept run and 2 MiB of heap at 10,000 features, and the numbers a preview reads from it cost
 *  39 ms. Counting is free; what is not free is the k comparison, which is quadratic in the points within a ring's
 *  reach, and is a question of its own. */
const ready=async()=>[];
const points=n=>({type:'FeatureCollection',features:Array.from({length:n},(_,i)=>({type:'Feature',id:`p${i+1}`,
  properties:{name:`Home ${i+1}`},geometry:{type:'Point',coordinates:[-0.14+0.0001*(i%50),51.513+0.0001*Math.floor(i/50)]}}))});
const workflow=n=>({schema:'fieldwork/workflow/1',name:'computed',nodes:[
  {id:'src',type:'point_input',x:0,y:0,params:{label:'Homes',data:points(n)}},
  {id:'block',type:'polygon_input',x:0,y:0,params:{label:'Block',data:{features:[{type:'Feature',id:'block',
    properties:{name:'Block'},geometry:{type:'Polygon',coordinates:[[[-1,51],[1,51],[1,52],[-1,52],[-1,51]]]}}]}}},
  {id:'keep',type:'clip_points_to_area',x:0,y:0,params:{label:'Keep inside',keepBoundary:true,showExcluded:false}},
  {id:'out',type:'table_output',x:0,y:0,params:{label:'Kept',inputMode:'spatial'}}],
  edges:[{id:'a',from:'src',to:'keep',port:'points'},{id:'b',from:'block',to:'keep',port:'polygons'},
    {id:'c',from:'keep',to:'out',port:'points'}]});

test('a layer of 600 computed features is remembered whole, where 500 was the most kept',async()=>{
  const run=await executeWorkflow(workflow(600),ready);
  const made=run.computed?.keep;
  assert.ok(made,'the clip\u2019s layer is remembered');
  assert.equal(made.total,600,'the total is the layer\u2019s own');
  assert.equal(made.features.length,600,'and every feature is held, not the first 500');
  assert.equal(made.features[599]?.name,'Home 600','the last one by name');
});

test('and so is one of 5,000, with each feature named and placed',async()=>{
  const run=await executeWorkflow(workflow(5000),ready);
  const made=run.computed?.keep;
  assert.equal(made?.features.length,5000);
  assert.equal(made.features.filter(f=>f.geometry?.type==='Point').length,5000,'each with its geometry');
  assert.equal(new Set(made.features.map(f=>f.name)).size,5000,'each with its own name');
});
