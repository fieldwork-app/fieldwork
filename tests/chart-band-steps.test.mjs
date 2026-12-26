import test from 'node:test';
import assert from 'node:assert/strict';
import {pointChart,pointVegaSpec} from '../build/chart-points.js';
import {timeToEvent,timeToEventTable} from '../build/time-to-event.js';

/** A KAPLAN–MEIER CURVE AS STEPS (data-1, 2026-12-26): Chart's band form, the survival as the line and its 95% limits
 *  as the range, each held until the next day something happened. Day 0 has no interval, and is drawn on the line. */
const day=n=>new Date(Date.UTC(2015,4,1+n)).toISOString().slice(0,10);
const subjects=[[2,'died','A'],[3,'died','A'],[3,'recovered','A'],[5,'died','A'],[4,'died','B'],[9,'recovered','B']];
const table={kind:'data-table',keys:['id','start','end','outcome'],valueField:'group',rowCount:subjects.length,missingValueCount:0,
  rows:subjects.map(([d,o,g],i)=>({key:{id:String(i),start:day(0),end:day(d),outcome:o},value:g}))};
const curve=timeToEventTable(timeToEvent(table,{startField:'start',endField:'end',eventField:'outcome',eventValues:['died'],groupBy:'group'}));
const settings={along:'day',bandBy:'measure',bandLow:'lower 95%',bandMid:'survival',bandHigh:'upper 95%',colourBy:'group'};

test('as steps, a point with no interval keeps its place on the line, and the line and range step',()=>{
  const c=pointChart(curve,'band',{...settings,steps:true});
  const a=c.points.rows.filter(r=>r.g==='A');
  // Four in A: 3/4 on day 2, then 2/3 of that on day 3, then 0 on day 5.
  assert.deepEqual(a.map(r=>r.x),[0,2,3,5]);
  [1,0.75,0.5,0].forEach((y,i)=>assert.ok(Math.abs(a[i].y-y)<1e-12,`${a[i].y} is not ${y}`));
  assert.equal(a[0].lo,null);
  // The three are the wide table's own columns, named as themselves.
  assert.match(c.caption,/^by day: survival as steps, shaded from lower 95% to upper 95%/);
  const spec=pointVegaSpec(c,{label:'Curve'},{sourceNote:''});
  assert.deepEqual(spec.layer.map(l=>l.mark.interpolate),['step-after','step-after']);
});

test('without steps, the band is drawn as before: a point missing its range is not drawn',()=>{
  const c=pointChart(curve,'band',settings);
  assert.ok(!c.points.rows.some(r=>r.x===0));
  assert.match(c.caption,/missing its low, middle or high, not drawn/);
  assert.equal(pointVegaSpec(c,{label:'Curve'},{sourceNote:''}).layer[0].mark.interpolate,undefined);
});
