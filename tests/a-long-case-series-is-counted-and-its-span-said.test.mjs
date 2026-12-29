/** A LONG CASE SERIES IS COUNTED, AND ITS SPAN SAID (0.237 item 34; the practitioner, 2026-12-27: "Diagnose, don't
 *  refuse", then "State the span, flag nothing"). Cases by period refused past 5,000 periods, against a mistyped date.
 *  Measured, that also refused 14 years by the day and one year by the hour, while a century by the hour computes in
 *  about a second. A fence on the dates was tried and flags Hagelloch's own late cases, so nothing is flagged: every
 *  series is counted, and its Methods line states the span, where a century typed by mistake reads at once. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {caseSeries,seriesReceipt} from '../build/case-series.js';

const records=(dates,extra={})=>({type:'FeatureCollection',features:dates.map((d,i)=>({type:'Feature',id:`c${i+1}`,geometry:null,
  properties:{name:`Case ${i+1}`,onset:d,...(typeof extra==='function'?extra(i):extra)}}))});
const days=(from,n)=>Array.from({length:n},(_,i)=>new Date(Date.UTC(...from)+i*86400000).toISOString().slice(0,10));

test('fourteen years by the day are counted',()=>{
  assert.equal(caseSeries(records(days([2010,0,1],14*365)),{dateField:'onset',dateKind:'onset',period:'day'}).bins.length,5110);
});

test('a year by the hour is counted',()=>{
  const hours=Array.from({length:8760},(_,i)=>new Date(Date.UTC(2024,0,1)+i*3600000).toISOString().slice(0,16));
  assert.equal(caseSeries(records(hours),{dateField:'onset',dateKind:'onset',period:'hour'}).bins.length,8760);
});

test('past the measured limit, a date typed a century early by the hour stops the step, naming the dates',()=>{
  const hours=[...Array.from({length:30},(_,i)=>`2024-03-${String(i+1).padStart(2,'0')}T10:00`),'1924-03-15T10:00'];
  assert.throws(()=>caseSeries(records(hours),{dateField:'onset',dateKind:'onset',period:'hour'}),
    /This date range, 1924-03-15T10 to 2024-03-30T10 is more than 150,000 hours.*one may be mistyped/);
});

test('a date typed a century early is counted by the day, and the Methods line states the span it makes',()=>{
  const s=caseSeries(records([...days([2024,2,1],30),'1924-03-15']),{dateField:'onset',dateKind:'onset',period:'day'});
  assert.equal(s.firstPeriod,'1924-03-15');assert.equal(s.bins.length,36541);
  const {method}=seriesReceipt({id:'curve'},s,'r',['list'][0]);
  assert.match(method,/, 1924-03-15 to 2024-03-30, 36,541 days\./);
});

test('a span\u2019s end typed a century late is counted, and its span stated',()=>{
  const dates=days([2024,2,1],20);
  const s=caseSeries(records(dates,i=>({ended:i===4?'2124-03-09':dates[i]})),{dateField:'onset',dateKind:'onset',period:'day',endField:'ended'});
  assert.equal(s.lastPeriod,'2124-03-09');
  assert.match(seriesReceipt({id:'curve'},s,'r','list').method,/2024-03-01 to 2124-03-09, 36,5\d\d days/);
});

test('a cycle states no span',()=>{
  const s=caseSeries(records(days([2024,2,1],30)),{dateField:'onset',dateKind:'onset',period:'weekday'});
  assert.doesNotMatch(seriesReceipt({id:'curve'},s,'r','list').method,/ to \d{4}/);
});
