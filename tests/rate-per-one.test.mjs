import test from 'node:test';
import assert from 'node:assert/strict';
import {fromWideTable,computeRate,rateTable,rateChart,rateReceipt} from '../build/rate.js';

/** PER 1 PERSON, NOT "PER 1 PEOPLE" (the practitioner, 2026-12-08). Tasks per staff member in post read "per 1 people"
 *  on its axis and in its table. One of a unit is said in the singular; any other multiplier keeps the plural. */
const wide={kind:'data-table',keys:['period','tasks','staff'],valueField:'value',rowCount:2,missingValueCount:2,
  rows:[{key:{period:'2025-08',tasks:'36',staff:'5'},value:null},{key:{period:'2025-09',tasks:'60',staff:'6'},value:null}]};
const rate=(multiplier,denominatorUnit='people')=>computeRate(fromWideTable(wide,['tasks','staff']),{numeratorField:'tasks',
  denominatorField:'staff',groupBy:'period',denominatorUnit,rateKind:'ratio',multiplier,minimumDenominator:1,
  numeratorPeriod:'each month',denominatorVintage:'each month'});

test('a multiplier of 1 says the unit in the singular, everywhere the unit is said',()=>{
  const r=rate(1);
  assert.equal(rateTable(r).valueField,'per 1 person');
  assert.match(rateChart(r).caption,/tasks per 1 person \(ratio\)/);
  assert.match(rateReceipt({id:'n'},r,'r1','staff').method,/per 1 person\b/);
  assert.equal(rateTable(rate(1,'households')).valueField,'per 1 household');
  assert.equal(rateTable(rate(1,'person-time')).valueField,'per 1 person-time');
});

test('any other multiplier keeps the plural',()=>{
  assert.equal(rateTable(rate(1000)).valueField,'per 1,000 people');
});
