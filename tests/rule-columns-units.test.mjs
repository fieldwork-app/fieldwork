import test from 'node:test';
import assert from 'node:assert/strict';
import {columnUnits} from '../build/rule-columns.js';

/** THE UNIT THE TABLE STATES IS CARRIED TO THE RULES (2026-12-10). The sea-level example's tide-gauge workflow brings
 *  each year's mean sea level beside 1993's with Relate, every column declared in millimetres. The rules that work out
 *  the shift refused: "msl_1994 is a number and states no unit", and the unit had to be typed again, four times, for
 *  what the table already said. A number column offered to the rules carries the unit its table declares. */
test('a column the table declares numeric, and its value column, are offered with their unit; others are left as they are',()=>{
  const table={kind:'data-table',valueField:'msl_mm',unit:'millimetre',numericKeys:{msl_1994:'millimetre',msl_2013:'millimetre',count:''}};
  const offered=[{attribute:'msl_mm',kind:'number'},{attribute:'msl_1994',kind:'number'},{attribute:'msl_2013',kind:'number'},
    {attribute:'count',kind:'number'},{attribute:'psmsl_id',kind:'term'}];
  const units=Object.fromEntries(columnUnits(offered,table).map(c=>[c.attribute,c.unitLabel]));
  assert.deepEqual(units,{msl_mm:'millimetre',msl_1994:'millimetre',msl_2013:'millimetre',count:undefined,psmsl_id:undefined});
  assert.deepEqual(columnUnits(offered,undefined),offered,'no table, nothing added');
});
