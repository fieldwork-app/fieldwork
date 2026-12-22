import test from 'node:test';
import assert from 'node:assert/strict';
import {describeTable,percentileName,percentilesOf} from '../build/descriptive-statistics.js';
import {parsePercentiles,describeSentence} from '../build/descriptive-statistics-ui.js';

/** AN ONSET-TO-REPORT LAG, READ BY ITS PERCENTILES (fepi-4, 0.236). The lag is Apply ruleset's days between two dates;
 *  Describe gives its median and quartiles, and now the percentiles asked beyond them: the 90th and 95th say how long until
 *  most reports of a period are in, so how many of the latest periods are still filling. R's type 7, as the quartiles. */
const lags=[0,1,1,2,2,2,3,3,4,5,6,7,9,12,21];
const table={kind:'data-table',keys:['case'],valueField:'lag',rowCount:lags.length,missingValueCount:0,
  rows:lags.map((value,i)=>({key:{case:`c${i+1}`},value}))};
// Type 7 by hand: the 90th at h = 14 x 0.9 = 12.6, between 9 and 12, is 9 + 0.6 x 3 = 10.8; the 95th at h = 13.3, between
// 12 and 21, is 12 + 0.3 x 9 = 14.7.
const type7=(xs,p)=>{const s=[...xs].sort((a,b)=>a-b),h=(s.length-1)*p,lo=Math.floor(h);return s[lo]+(h-lo)*(s[Math.ceil(h)]-s[lo]);};
const stat=(made,name)=>made.table.rows.find(r=>r.key.statistic===name)?.value;
const statKey=made=>made.table.keys.find(k=>/statistic/.test(k));

test('the percentiles asked are given beside the quartiles, by R\'s type 7',()=>{
  const made=describeTable(table,{columns:['lag'],percentiles:[95,90]});
  const key=statKey(made),value=name=>made.table.rows.find(r=>r.key[key]===name)?.value;
  assert.ok(Math.abs(value('90th percentile')-10.8)<1e-12);
  assert.ok(Math.abs(value('95th percentile')-14.7)<1e-9);
  assert.equal(value('90th percentile'),type7(lags,0.9));
  assert.equal(value('median'),3);
  assert.match(made.sentence,/Quartiles and percentiles are R’s type 7/);
  // In order, after the maximum.
  const names=made.table.rows.map(r=>r.key[key]);
  assert.ok(names.indexOf('maximum')<names.indexOf('90th percentile')&&names.indexOf('90th percentile')<names.indexOf('95th percentile'));
});

test('without percentiles nothing changes; a percentile outside 0 to 100, or not a number, is refused',()=>{
  const plain=describeTable(table,{columns:['lag']});
  assert.ok(!plain.table.rows.some(r=>/percentile/.test(Object.values(r.key).join(' '))));
  assert.throws(()=>describeTable(table,{columns:['lag'],percentiles:[100]}),/between 0 and 100/);
  assert.throws(()=>describeTable(table,{columns:['lag'],percentiles:parsePercentiles('90, ninety')}),/between 0 and 100, not NaN/);
});

test('the names read as English, and the dialog reads what is typed',()=>{
  assert.deepEqual([1,2,3,11,12,13,21,90,95,2.5].map(percentileName),
    ['1st percentile','2nd percentile','3rd percentile','11th percentile','12th percentile','13th percentile','21st percentile','90th percentile','95th percentile','2.5th percentile']);
  assert.deepEqual(parsePercentiles('90, 95'),[90,95]);assert.deepEqual(parsePercentiles(''),[]);
  assert.deepEqual(percentilesOf([95,90,95]),[90,95]);
  assert.match(describeSentence({label:'Lag',columns:['lag'],percentiles:[90,95]}),/with the 90, 95 percentiles/);
});
