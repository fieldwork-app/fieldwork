import test from 'node:test';
import assert from 'node:assert/strict';
import {validateWorkflow,executeWorkflow} from '../build/core.js';
import {geoprivacyExample} from '../build/geoprivacy-example.js';

/** COMPARE POINT SETS FROM ITS PARTS (docs/audits/compare-point-sets-retirement.md; the practitioner, 2026-11-28: "Can't
 *  compare point sets be addressed by two mean center widgets plus measure distance widget?"). On Snow's geoprivacy
 *  example, Measure distance fed the two Mean centers gives the same centre shift and the same nearest pump as Compare
 *  point sets. A Mean center already reaches a point input as one point; nothing in it had to change. */
const ready=async()=>[{subject:'urn:fieldwork:area:study',predicate:'urn:fieldwork:readyForSpatialAnalysis',object:'true'}];
test('two Mean centers and Measure distance give Compare point sets\' centre shift and nearest pumps',async()=>{
  const w=geoprivacyExample();
  w.nodes.push(
    {id:'shift',type:'measure_distance',x:0,y:0,params:{label:'How far the centre moved',unit:'metres'}},
    {id:'original-pump',type:'measure_distance',x:0,y:0,params:{label:'Original centre to the nearest pump',unit:'metres'}},
    {id:'moved-pump',type:'measure_distance',x:0,y:0,params:{label:'Moved centre to the nearest pump',unit:'metres'}},
    {id:'nearest-moved',type:'measure_distance',x:0,y:0,params:{label:'Each original point to the nearest moved point',unit:'metres'}},
    ...['shift','original-pump','moved-pump','nearest-moved'].map(id=>({id:`${id}-table`,type:'table_output',x:0,y:0,params:{label:id}})));
  const e=(from,to,port)=>({id:`${from}-${to}-${port}`,from,to,port});
  w.edges.push(e('original-center','shift','points'),e('moved-center','shift','candidates'),
    e('original-center','original-pump','points'),e('pumps','original-pump','candidates'),
    e('moved-center','moved-pump','points'),e('pumps','moved-pump','candidates'),
    e('locations','nearest-moved','points'),e('move','nearest-moved','candidates'),
    ...['shift','original-pump','moved-pump','nearest-moved'].map(id=>e(id,`${id}-table`,'table')));
  const run=await executeWorkflow(validateWorkflow(w),ready);
  const table=id=>run.outputs.find(o=>o.nodeId===id);
  const compared=Object.fromEntries(table('comparison-distances').rows.map(r=>[r.key.measure,r.value]));
  const part=id=>table(`${id}-table`).rows[0];
  // Compare point sets states a tenth of a metre; Measure distance agrees with it to that.
  assert.equal(Math.round(part('shift').value*10)/10,compared['mean centre moved']);
  assert.equal(Math.round(part('original-pump').value*10)/10,compared['original mean centre to its nearest pump, Broadwick Street']);
  assert.equal(Math.round(part('moved-pump').value*10)/10,compared['moved mean centre to its nearest pump, Broadwick Street']);
  assert.equal(part('original-pump').key.nearest_name,'Broadwick Street');
  assert.equal(part('moved-pump').key.nearest_name,'Broadwick Street');
  // WHAT THE PARTS DO NOT GIVE: how far each point moved, paired with its own original. Measure distance finds each
  // point's NEAREST moved point, which after masking is mostly another one's.
  assert.equal(compared['a point moved, median'],88.3);
  const nearest=table('nearest-moved-table').rows.map(r=>r.value).sort((a,b)=>a-b);
  const median=nearest[(nearest.length-1)>>1];
  // 12.3 m on 2026-11-28, against 88.3: the nearest moved point understates how far masking moved a person sevenfold.
  assert.ok(Math.abs(median-88.3)>10,`the nearest moved point is not the point's own: median ${median.toFixed(1)} m against 88.3`);
});
