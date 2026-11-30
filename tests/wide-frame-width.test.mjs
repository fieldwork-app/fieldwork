import test from 'node:test';
import assert from 'node:assert/strict';
import {wideFrame} from '../build/data-table-ui.js';

/** A DECLARED WIDE TABLE KEEPS ITS SHAPE AT ANY WIDTH (PR #14 review): a CSV of one key and 13 numeric columns was read
 *  wide, and shown as county, measure and value, because the frame refused more than 12 columns. A width a reader did
 *  not choose is a reason to guess no frame; a declared one is not. */
test('a declared wide table of thirteen columns is a frame',()=>{
  const measures=Array.from({length:13},(_,i)=>`m${i+1}`);
  const rows=['Alpha','Beta'].flatMap(county=>measures.map((measure,i)=>({key:{county,measure},value:i})));
  const t={kind:'data-table',keys:['county','measure'],valueField:'value',rows,rowCount:rows.length,missingValueCount:0,
    wide:{measureKey:'measure',subjectKeys:['county']}};
  const frame=wideFrame(t);
  assert.ok(frame,'a frame');
  assert.equal(frame.rows.length,2);assert.equal(frame.columns.length,13);
});
