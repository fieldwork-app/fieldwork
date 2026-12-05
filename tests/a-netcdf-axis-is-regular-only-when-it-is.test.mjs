import test from 'node:test';
import assert from 'node:assert/strict';
import {regularAxis} from '../build/regular-axis.js';

/** A NETCDF AXIS IS REGULAR ONLY WHEN IT IS (the independent review of 2026-12-02, worker-10). `Math.abs(NaN) > tol` is
 *  false, so an axis with a missing value inside it passed as evenly spaced; and an axis of one value repeated passed
 *  with a step of 0, a grid of no size. */
test('an axis with a missing value is not a regular grid, and says where',()=>{
  assert.throws(()=>regularAxis([10,10.5,NaN,11.5,12],'latitude'),/latitude axis has no value at index 2/);
});
test('an axis of one value repeated has no cell size',()=>{
  assert.throws(()=>regularAxis([5,5,5],'longitude'),/longitude axis.*same value/);
});
test('an even axis still reads, either way',()=>{
  assert.deepEqual(regularAxis([10,10.5,11],'latitude'),{first:10,step:0.5});
  assert.deepEqual(regularAxis([12,11.5,11],'latitude'),{first:12,step:-0.5});
});
