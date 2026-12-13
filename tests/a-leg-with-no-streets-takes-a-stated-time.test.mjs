import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

/* A LEG WITH NO STREETS TAKES A STATED TIME (0.229 item 1). The practitioner, 2026-12-12: "since we don't have travel
 * time in the workflow we need to compute it based on built in parameters (e.g., street networks) or assumptions (how
 * long it takes to cross Lake Albert based on local knowledge)". A flight from Arua to Entebbe and a boat from Port de
 * Kasenyi to Ntoroko follow no street network, so Measure distance in a straight line takes a speed or a time for the
 * leg, a central figure with a low and a high where the sources give a range, and where the figure comes from; the
 * minutes are columns of its table and the figures and their source are in its method, which the receipt keeps. */
const bundle=async entry=>{
  const r=await build({absWorkingDir:process.cwd(),entryPoints:[entry],bundle:true,write:false,platform:'node',format:'esm'});
  return import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'));
};
const spatial=await bundle('src/run-spatial.ts');
const core=await bundle('src/core.ts');

const pt=(id,c)=>({type:'Feature',id,properties:{name:id},geometry:{type:'Point',coordinates:c}});
const fc=features=>({type:'FeatureCollection',features});
// Two points on the equator one degree of longitude apart: 111.32 km on the WGS84 ellipsoid.
const from=fc([pt('a',[30,0])]),to=fc([pt('b',[31,0])]);
const run=params=>spatial.runMeasureDistance({inputs:{points:from,candidates:to},node:{id:'m',type:'measure_distance',params:{unit:'kilometres',...params}}});

test('a stated time gives every line that time, with its range, and the method says where it comes from', async ()=>{
  const v=await run({statedTime:{by:'time',central:80,low:70,high:95,source:'Eagle Air timetable, 1 h 20 min'}});
  assert.equal(v.rows[0].minutes,80);
  assert.equal(v.rows[0].minutesLow,70);
  assert.equal(v.rows[0].minutesHigh,95);
  assert.match(v.method,/80 minutes \(70 to 95\), as stated: Eagle Air timetable, 1 h 20 min/);
  const t=core.distancesAsTable(v);
  for(const k of ['minutes','minutes_low','minutes_high'])assert.ok(t.keys.includes(k),t.keys.join());
});

test('a stated speed gives the minutes at that speed, the high speed giving the low minutes', async ()=>{
  const v=await run({statedTime:{by:'speed',central:380,low:344,high:417,source:'cruise speeds, the makers'}});
  const km=v.rows[0].distance;
  assert.ok(Math.abs(km-111.32)<0.01,String(km));
  assert.equal(v.rows[0].minutes,km/380*60);
  assert.equal(v.rows[0].minutesLow,km/417*60);
  assert.equal(v.rows[0].minutesHigh,km/344*60);
  assert.match(v.method,/at 380 km an hour \(344 to 417\), as stated: cruise speeds, the makers/);
});

test('a speed in metres is read in kilometres, and no range gives no range columns', async ()=>{
  const v=await run({unit:'metres',statedTime:{by:'speed',central:20,source:'a guess'}});
  assert.equal(v.rows[0].minutes,v.rows[0].distance/1000/20*60);
  assert.equal(v.rows[0].minutesLow,undefined);
  const t=core.distancesAsTable(v);
  assert.ok(t.keys.includes('minutes')&&!t.keys.includes('minutes_low'),t.keys.join());
});

test('no stated time, no minutes', async ()=>{
  const v=await run({});
  assert.equal(v.rows[0].minutes,undefined);
  assert.ok(!core.distancesAsTable(v).keys.includes('minutes'));
});

test('a stated time with no central figure asks for one, rather than giving minutes of nothing', async ()=>{
  await assert.rejects(run({statedTime:{by:'speed',central:0,source:''}}),/State the central speed in this step’s Configure…/);
  await assert.rejects(run({statedTime:{by:'time',central:0,source:''}}),/State the central time in this step’s Configure…/);
});
