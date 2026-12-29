import test from 'node:test';
import assert from 'node:assert/strict';
import {caseSeries,seriesTable,seriesTableKeys,PERIODS} from '../build/case-series.js';

// A WEEK'S NUMBER (fepi-1, 0.237): week 1 of a year is the first week holding four or more of its days, the rule
// DHIS2 applies to its Monday, Sunday and Saturday weeks alike (WeeklyAbstractPeriodType: WeekFields.of(firstDay, 4)),
// and ISO 8601 and the MMWR apply to theirs. The ids are DHIS2's: 2024W12, 2024SunW12, 2024SatW12.
const at=(...dates)=>({type:'FeatureCollection',features:dates.map((d,i)=>({type:'Feature',id:`r${i}`,
  properties:{name:`r${i}`,onset:d},geometry:null}))});
const weeks=(period,...dates)=>seriesTable(caseSeries(at(...dates),{dateField:'onset',dateKind:'onset',period}))
  .rows.map(r=>[r.key.period,r.key.week]);

test('a Saturday week runs Saturday to Friday', () => {
  assert.ok(PERIODS.includes('week-saturday'));
  // 2024-03-22 is a Friday, 2024-03-23 a Saturday.
  assert.deepEqual(weeks('week-saturday','2024-03-22','2024-03-23').map(([p])=>p),['2024-03-16','2024-03-23']);
});

test('each week carries its number, by the year holding four of its days', () => {
  assert.deepEqual(weeks('week','2024-03-18'),[['2024-03-18','2024W12']]);
  // ISO: 2021-01-03 (Sunday) is in 2020's week 53; 2021-01-04 begins week 1.
  assert.deepEqual(weeks('week','2021-01-03','2021-01-04'),[['2020-12-28','2020W53'],['2021-01-04','2021W1']]);
  // ISO: 2024-12-30 (Monday) begins 2025's week 1.
  assert.deepEqual(weeks('week','2024-12-30'),[['2024-12-30','2025W1']]);
  // MMWR: 2023-01-01 is a Sunday and begins week 1 of 2023; 2022-01-01 (Saturday) ends week 52 of 2021.
  assert.deepEqual(weeks('week-sunday','2023-01-01'),[['2023-01-01','2023SunW1']]);
  assert.deepEqual(weeks('week-sunday','2022-01-01'),[['2021-12-26','2021SunW52']]);
  // MMWR 2020 has 53 weeks: the week beginning 2020-12-27 is week 53.
  assert.deepEqual(weeks('week-sunday','2020-12-31'),[['2020-12-27','2020SunW53']]);
  // Saturday weeks: 2024-12-28 (Saturday) to 2025-01-03 holds three days of 2025, so it is 2024's week 53, the 53rd from 2023-12-30;
  // 2025-01-04 begins 2025's week 1.
  assert.deepEqual(weeks('week-saturday','2025-01-03','2025-01-04'),[['2024-12-28','2024SatW53'],['2025-01-04','2025SatW1']]);
});

test('the week column is declared only for a series by week', () => {
  assert.deepEqual(seriesTableKeys('week-saturday'),['period','week']);
  assert.deepEqual(seriesTableKeys('month'),['period']);
  const table=seriesTable(caseSeries(at('2024-03-18'),{dateField:'onset',dateKind:'onset',period:'month'}));
  assert.deepEqual(table.keys,['period']);
  assert.equal('week' in table.rows[0].key,false);
});

test('a receipt for a Saturday or a quarterly series conforms to the runtime shapes', async () => {
  const {Store,Parser}=await import('n3');
  const {validateGraph}=await import('../scripts/validate-ontology.mjs');
  const {seriesReceipt}=await import('../build/case-series.js');
  for(const period of ['week-saturday','quarter']){
    const facts=seriesReceipt({id:'series'},caseSeries(at('2024-03-18'),{dateField:'onset',dateKind:'onset',period}),'r1','points').facts;
    const report=await validateGraph(new Store(new Parser().parse(facts)));
    assert.equal(report.conforms,true,`${period}: `+report.results.map(r=>`${r.path?.value} ${r.message}`).join('\n'));
  }
});
