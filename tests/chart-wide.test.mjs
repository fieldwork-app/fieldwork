import test from 'node:test';
import assert from 'node:assert/strict';
import {tableChart} from '../build/chart-output.js';

/** CHART'S BARS ON A WIDE FILE (group C, decided 2026-11-29). With no panels chosen, a melted table drew a bar per
 *  melted row: each county twice, "Alpha" and "Alpha#2", cases beside tests on one scale, captioned "value by county,
 *  keyed also by measure". A wide file is drawn one panel per column, each on its own scale, a bar per county in each. */
const melted=(county,values)=>Object.entries(values).map(([measure,value])=>({key:{county,measure},value}));
const t={kind:'data-table',keys:['county','measure'],valueField:'value',missingValueCount:0,
  rows:[...melted('Alpha',{cases:4,tests:40}),...melted('Beta',{cases:7,tests:52})],wide:{measureKey:'measure',subjectKeys:['county']}};
t.rowCount=t.rows.length;

test('a wide file is drawn a panel per column, never a bar per melted row',()=>{
  const r=tableChart(t,'county');
  assert.ok(!(r.bins??[]).some(b=>/#\d/.test(b.key)),'no numbered repeats');
  assert.doesNotMatch(r.caption??'',/measure|value by/,'not captioned in the melt\'s words');
  assert.deepEqual(r.panels,['cases','tests']);
});
