import test from 'node:test';
import assert from 'node:assert/strict';
import {relateAtShifts} from '../build/relate-table.js';
import {cases,satellite} from './fixtures/lag-weeks.mjs';

/** EACH SHIFT PLANNED ONCE FOR THE SAME TWO TABLES (the gating audit, 2026-12-04): Relate's dialog plans the join again
 *  on every change, and with seven shifts over sixteen years of weeks a value typed took two to four seconds in Brazil's
 *  from-scratch test. A shift already planned is read back. What is read back must be what planning it again gives. */
const request={on:'municipio',bring:'LST_Day_1km',within:{date:'data_iniSE',start:'period_start',end:'period_end'}};
const fresh=(shifts,r=request)=>relateAtShifts(structuredClone(cases),structuredClone(satellite),r,shifts);

test('shifts added one at a time, as the dialog adds them, give the table planning them all afresh gives',()=>{
  const shifts=[0,-7,-14,-21,7];
  let last;
  for(let k=1;k<=shifts.length;k++)last=relateAtShifts(cases,satellite,request,shifts.slice(0,k));
  assert.deepEqual(last,fresh(shifts));
});

test('a changed shift, or a changed request, is planned, not read back from another',()=>{
  relateAtShifts(cases,satellite,request,[0,-7]);
  assert.deepEqual(relateAtShifts(cases,satellite,request,[0,-8]),fresh([0,-8]));
  const wider={...request,within:{...request.within,end:'period_start'}};
  assert.deepEqual(relateAtShifts(cases,satellite,wider,[0,-7]),fresh([0,-7],wider));
});
