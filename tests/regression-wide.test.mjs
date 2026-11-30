import test from 'node:test';
import assert from 'node:assert/strict';
import {rowsOf} from '../build/regression.js';

/** REGRESSION ON A WIDE FILE (group C, decided 2026-11-29). A melted table was fitted on one row per record per column,
 *  and its columns, such as asthma visits and ozone, were values of the melt's key that could not be named as outcome
 *  or exposure. The records are put back together: one row per record, each of the file's columns a variable. */
const melted=(day,values)=>Object.entries(values).map(([measure,value])=>({key:{day,measure},value}));
const days={keys:['day','measure'],valueField:'value',wide:{measureKey:'measure'},
  rows:[...melted('2023-06-06',{visits:12,ozone:61}),...melted('2023-06-07',{visits:30,ozone:88})]};

test('one row per record, each of the file\'s columns a variable',()=>{
  const rows=rowsOf(days,'day');
  assert.equal(rows.length,2,'two days, not four melted rows');
  assert.deepEqual(rows[1],{day:'2023-06-07',visits:30,ozone:88});
});
test('a table read long is read as before',()=>{
  const long={keys:['day'],valueField:'visits',rows:[{key:{day:'d1'},value:3}]};
  assert.deepEqual(rowsOf(long),[{day:'d1',visits:3}]);
});
