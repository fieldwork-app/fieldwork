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

/** ONE COLUMN LEFT IS NOT A SET OF PANELS (0.219). The charts example's Figures 6, 8 and 26 drew one set of bars captioned
 *  "one panel for each of its columns. 1 series of bars, one per panel": a wide file narrowed to one column, or a share
 *  computed as one, still went to panels. It is drawn as bars, captioned by the column it measures. */
test('a wide file with one column left is drawn as bars named by that column, not as one panel',()=>{
  const one={...t,rows:t.rows.filter(r=>r.key.measure==='cases')};one.rowCount=one.rows.length;
  const r=tableChart(one,'county');
  assert.equal(r.panels,undefined,'no panels');
  assert.doesNotMatch(r.caption??'',/panel/);
  assert.match(r.caption??'',/^cases by county/);
  assert.deepEqual(r.bins.map(b=>[b.label,b.count]),[['Alpha',4],['Beta',7]]);
});
