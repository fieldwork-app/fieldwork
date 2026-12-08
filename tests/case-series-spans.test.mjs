import test from 'node:test';
import assert from 'node:assert/strict';
import {caseSeriesFromTable,seriesReceipt,seriesChart} from '../build/case-series.js';

/** A RECORD COUNTED IN EVERY PERIOD ITS SPAN OVERLAPS (2026-12-08). The practitioner, on a team's planner: *"Some of the
 *  staff from this team have already left so the output should reflect the decreasing denominator"*, then *"Staff in
 *  post"*. Given an end column, Cases by period counts a row in each period from its date's to its end's; a blank end
 *  runs to the date the practitioner states, and without one the step stops and names the rows. A count of who was in
 *  post, never of who joined. */
const roster=rows=>({kind:'data-table',keys:['name','joined','left'],valueField:'value',
  rows:rows.map(([name,joined,left])=>({key:{name,joined,left},value:null})),rowCount:rows.length,missingValueCount:rows.length});
const ROSTER=roster([['A','2025-08-20','2025-10-29'],['B','2025-09-08',''],['C','2025-01-01T09:00','2025-12-31T17:00']]);
const options={dateField:'joined',endField:'left',dateKind:'other',period:'month',rowAsCase:true};

test('each person counts in every month their span overlaps, a blank end running to the date stated',()=>{
  const series=caseSeriesFromTable(ROSTER,{...options,openUntil:'2026-03-27'});
  const by=Object.fromEntries(series.bins.map(b=>[b.key,b.count]));
  assert.deepEqual(by,{'2025-01':1,'2025-02':1,'2025-03':1,'2025-04':1,'2025-05':1,'2025-06':1,'2025-07':1,
    '2025-08':2,'2025-09':3,'2025-10':3,'2025-11':2,'2025-12':2,'2026-01':1,'2026-02':1,'2026-03':1});
  assert.equal(series.endField,'left');
  assert.equal(series.openUntil,'2026-03-27');
  assert.equal(series.datedRecords,3);
});

test('a span is said as such: in each period, not new in it',()=>{
  const series=caseSeriesFromTable(ROSTER,{...options,openUntil:'2026-03-27'});
  const receipt=seriesReceipt({id:'staff'},series,'r1','roster');
  assert.match(receipt.facts,/fw:spanEndField "left"/);
  assert.match(receipt.method,/each record counted in every month from joined to left, a blank left running to 2026-03-27/);
  assert.match(seriesChart(series).caption,/in each month from joined to left/);
});

test('a blank end with no date to run to stops the step and names the rows',()=>{
  assert.throws(()=>caseSeriesFromTable(ROSTER,options),/1 row has no left: B\. State the date a blank left runs to/);
});

test('an end before its start, or a span by weekday, stops the step',()=>{
  assert.throws(()=>caseSeriesFromTable(roster([['D','2025-05-01','2025-04-01']]),options),/D: left 2025-04-01 is before joined 2025-05-01/);
  assert.throws(()=>caseSeriesFromTable(ROSTER,{...options,period:'weekday',openUntil:'2026-03-27'}),/A span is counted over periods in order/);
});
