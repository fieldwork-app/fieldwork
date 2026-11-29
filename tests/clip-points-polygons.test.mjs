import test from 'node:test';
import assert from 'node:assert/strict';
import {validateWorkflow,executeWorkflow} from '../build/core.js';
import {blankWorkflow} from '../build/study-area.js';

/** KEEP POINTS INSIDE A POLYGON LAYER, WITH NO STUDY AREA (reported 2026-11-28, through the practitioner: a 10-mile buffer
 *  across the South Sudan–DR Congo border, passed on as a polygon layer). The step accepted the layer and clipped by it,
 *  then read the study area it did not have for its receipt, and failed every such run; with nothing inside, its own
 *  message did the same. Synthetic: two facilities either side of a square, not the border. */
const ring=(x,y,d)=>[[x,y],[x+d,y],[x+d,y+d],[x,y+d],[x,y]];
const facility=(id,lon)=>({type:'Feature',id,properties:{name:id},geometry:{type:'Point',coordinates:[lon,4.05]}});
const workflow=(lons)=>{
  const w=blankWorkflow();
  w.nodes=[
    {id:'facilities',type:'point_input',x:20,y:20,params:{label:'Facilities',
      data:{type:'FeatureCollection',features:lons.map((lon,i)=>facility(`f${i+1}`,lon))}}},
    {id:'buffer',type:'polygon_input',x:20,y:200,params:{label:'Ten miles of the border',nameField:'name',
      data:{features:[{id:'b1',name:'buffer',geometry:{type:'Polygon',coordinates:[ring(30,4,0.1)]},properties:{name:'buffer'}}]}}},
    {id:'clip',type:'clip_points_to_area',x:400,y:100,params:{label:'Facilities near the border',keepBoundary:true,showExcluded:true}},
    {id:'table',type:'table_output',x:700,y:100,params:{label:'Kept'}},
  ];
  w.edges=[{id:'a',from:'facilities',to:'clip',port:'points'},{id:'b',from:'buffer',to:'clip',port:'polygons'},
    {id:'c',from:'clip',to:'table',port:'points'}];
  return w;
};
const none=async()=>[];

test('a polygon layer alone: the points inside it are kept, and the receipt names the layer',async()=>{
  const run=await executeWorkflow(validateWorkflow(workflow([30.05,30.5])),none);
  const table=run.outputs.find(o=>o.nodeId==='table');
  assert.deepEqual(table.rows.map(r=>r.id),['f1'],'the facility inside the buffer, not the one outside');
  assert.equal(table.rows[0].attributes.inside_polygon,'buffer');
  const receipt=run.receipts.find(r=>r.nodeId==='clip');
  assert.match(receipt.facts,/prov:used <urn:fieldwork:run:[^>]+:output:buffer>/,'the layer it clipped by, not the step itself');
  assert.doesNotMatch(receipt.method,/study area/,'it was not a study area');
  assert.match(receipt.method,/Ten miles of the border/);
});

test('nothing inside the polygon layer is said in words that name the layer',async()=>{
  await assert.rejects(executeWorkflow(validateWorkflow(workflow([30.5,30.6])),none),
    err=>/No points fall inside "Ten miles of the border"/.test(err.message)&&!/undefined/.test(err.message));
});
