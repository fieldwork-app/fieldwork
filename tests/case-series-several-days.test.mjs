import test from 'node:test';
import assert from 'node:assert/strict';
import {caseSeries,caseSeriesFromTable,seriesChart,seriesReceipt,validateCaseSeriesNode} from '../build/case-series.js';

// A 3-DAY EPIDEMIC CURVE (the practitioner, 2026-12-15: "For Epi curve widget can we add a 3-day Epi curve?"): Cases
// by period counts in periods of several days, the first beginning on the earliest dated record.
const feature=(id,date)=>({type:'Feature',id,properties:{name:id,onset:date},geometry:{type:'Point',coordinates:[0,0]}});
const points=(...dates)=>({type:'FeatureCollection',features:dates.map((d,i)=>feature(`r${i+1}`,d))});
const options={dateField:'onset',dateKind:'onset',period:'days',days:3};

test('periods of three days begin on the earliest dated record, and an empty one is kept', () => {
  const series=caseSeries(points('2026-03-06','2026-03-04','2026-03-05','2026-03-07','2026-03-15'),options);
  assert.deepEqual(series.bins.map(b=>[b.key,b.count]),
    [['2026-03-04',3],['2026-03-07',1],['2026-03-10',0],['2026-03-13',1]]);
  assert.equal(series.bins[0].label,'3 days beginning 2026-03-04');
  assert.equal(series.days,3);
});

test('the number of days is the practitioner’s: two days, or five', () => {
  const two=caseSeries(points('2026-03-04','2026-03-05','2026-03-06'),{...options,days:2});
  assert.deepEqual(two.bins.map(b=>[b.key,b.count]),[['2026-03-04',2],['2026-03-06',1]]);
  const five=caseSeries(points('2026-03-04','2026-03-08','2026-03-09'),{...options,days:5});
  assert.deepEqual(five.bins.map(b=>[b.key,b.count]),[['2026-03-04',2],['2026-03-09',1]]);
});

test('a period of several days crosses a month and a year as days do', () => {
  const series=caseSeries(points('2025-12-30','2026-01-02'),options);
  assert.deepEqual(series.bins.map(b=>[b.key,b.count]),[['2025-12-30',1],['2026-01-02',1]]);
});

test('the axis, the caption and the method say how many days', () => {
  const series=caseSeries(points('2026-03-04','2026-03-08'),options);
  const chart=seriesChart(series);
  assert.equal(chart.categoryTitle,'Date of onset, by 3-day period');
  assert.match(chart.caption,/^Cases by 3-day period of date of onset/);
  const receipt=seriesReceipt({id:'s'},series,'r1','points');
  assert.match(receipt.method,/^Cases per 3-day period by onset date/);
  assert.match(receipt.facts,/fw:seriesPeriod "days"; fw:seriesPeriodDays "3"\^\^xsd:integer/);
});

test('a table of cases is counted in periods of several days too', () => {
  const table={kind:'data-table',keys:['id','onset'],valueField:'age',rowCount:3,missingValueCount:0,
    rows:[{key:{id:'1',onset:'2026-03-04'},value:30},{key:{id:'2',onset:'2026-03-06'},value:40},{key:{id:'3',onset:'2026-03-07'},value:50}]};
  const series=caseSeriesFromTable(table,{...options,rowAsCase:true});
  assert.deepEqual(series.bins.map(b=>[b.key,b.count]),[['2026-03-04',2],['2026-03-07',1]]);
});

test('a span is counted in every period of several days it overlaps', () => {
  const span={type:'FeatureCollection',features:[
    {type:'Feature',id:'a',properties:{name:'a',onset:'2026-03-04',end:'2026-03-08'},geometry:null},
    {type:'Feature',id:'b',properties:{name:'b',onset:'2026-03-05',end:'2026-03-05'},geometry:null}]};
  const series=caseSeries(span,{...options,endField:'end'});
  assert.deepEqual(series.bins.map(b=>[b.key,b.count]),[['2026-03-04',2],['2026-03-07',1]]);
});

test('how many days is a whole number of at least one, or the step says so', () => {
  for(const days of [0,2.5,-3,Number.NaN])
    assert.throws(()=>caseSeries(points('2026-03-04'),{...options,days}),/whole number of days/);
  assert.throws(()=>validateCaseSeriesNode({id:'s',type:'case_series',x:0,y:0,params:{label:'s',dateField:'onset',dateKind:'onset',period:'days',days:0}}),/whole number of days/);
  // Not stated: three, the period the practitioner asked for.
  assert.equal(caseSeries(points('2026-03-04'),{...options,days:undefined}).days,3);
});

import {Store,Parser} from 'n3';
import {validateGraph} from '../scripts/validate-ontology.mjs';
test('a receipt of every period conforms to the shapes, days and their number among them', async () => {
  // Hour, day of the week and month of the year were offered and never in the shape's list (found 2026-12-15).
  for(const period of ['hour','day','days','week','week-sunday','month','weekday','month-of-year']){
    const series=caseSeries(points('2026-03-04T10:00','2026-03-08T11:00'),{...options,period});
    const facts=seriesReceipt({id:'s'},series,'r1','points').facts;
    const report=await validateGraph(new Store(new Parser().parse(facts)));
    assert.equal(report.conforms,true,`${period}: `+report.results.map(r=>`${r.path?.value} ${r.message}`).join('\n'));
  }
});
