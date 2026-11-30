import test from 'node:test';
import assert from 'node:assert/strict';
import {validateWorkflow,executeWorkflow} from '../build/core.js';
import {geoprivacyExample} from '../build/geoprivacy-example.js';

/** COMPARE POINT SETS FROM ITS PARTS (docs/audits/compare-point-sets-retirement.md; the practitioner, 2026-11-28: "Can't
 *  compare point sets be addressed by two mean center widgets plus measure distance widget?"). Retired 2026-11-30. The
 *  numbers it stated on Snow's geoprivacy example on 2026-11-28 were 4.5 m for the centre shift, 19.4 m and 14.9 m from
 *  each centre to Broadwick Street, and a point moved 50.8, 88.3 and 125.2 m, least, median and most, in UTM zone 30N. */
const ready=async()=>[{subject:'urn:fieldwork:area:study',predicate:'urn:fieldwork:readyForSpatialAnalysis',object:'true'}];
test('the example\'s parts give the centre shift and the nearest pumps Compare point sets gave',async()=>{
  const run=await executeWorkflow(validateWorkflow(geoprivacyExample()),ready);
  const rows=run.tables['distances'].rows;
  assert.deepEqual(rows.map(r=>Math.round(r.value*10)/10),[4.5,19.4,14.9]);
  assert.deepEqual(rows.map(r=>r.key.nearest_name),['Moved mean center','Broadwick Street','Broadwick Street']);
});

test('how far each point moved comes from the step that moved them; the nearest moved point understates it',async()=>{
  const w=geoprivacyExample();
  w.nodes.push({id:'nearest-moved',type:'measure_distance',x:0,y:0,params:{label:'Each original point to the nearest moved point',unit:'metres'}},
    {id:'nearest-moved-table',type:'table_output',x:0,y:0,params:{label:'nearest'}});
  w.edges.push({id:'a',from:'locations',to:'nearest-moved',port:'points'},{id:'b',from:'move',to:'nearest-moved',port:'candidates'},
    {id:'c',from:'nearest-moved',to:'nearest-moved-table',port:'table'});
  const run=await executeWorkflow(validateWorkflow(w),ready);
  const facts=run.receipts.find(r=>r.nodeId==='move').facts;
  const band=k=>Number(facts.match(new RegExp(`fw:displacement${k} \\[ a qudt:QuantityValue; qudt:numericValue ([0-9.]+)`))[1]);
  // On the sphere the donut is drawn on, inside the 50 to 125 m asked for; the UTM measure of 2026-11-28 sat 0.3% wider.
  assert.ok(band('Minimum')>=50&&band('Maximum')<=125,`${band('Minimum')} to ${band('Maximum')}`);
  assert.ok(Math.abs(band('Median')-88.3)<1,`median ${band('Median')} against 88.3 in UTM`);
  const nearest=run.outputs.find(o=>o.nodeId==='nearest-moved-table').rows.map(r=>r.value).sort((a,b)=>a-b);
  const median=nearest[(nearest.length-1)>>1];
  // 12.3 m on 2026-11-28: the nearest moved point is mostly another person's, and understates the move sevenfold.
  assert.ok(band('Median')-median>50,`nearest moved point, median ${median.toFixed(1)} m, against ${band('Median').toFixed(1)}`);
});
