import test from 'node:test';
import assert from 'node:assert/strict';
import {chartVegaSpec} from '../build/chart-vega.js';

/** WEEKS BY THEIR FIRST DAY (the practitioner, 2026-12-07): under a bar, "Week beginning 2024-01-01" was cut to
 *  "Week beginning …" and the date was lost. The date goes under the bar, "week beginning" into the axis title. */
const wk=i=>new Date(Date.UTC(2024,0,1+7*i)).toISOString().slice(0,10);
const weeks={caption:'Cases by week',field:'count',categoryTitle:'Onset date, by week',
  bins:Array.from({length:12},(_,i)=>({key:wk(i),label:`Week beginning ${wk(i)}`,count:i+1,order:i}))};

test('the date under each bar, the week named once in the axis title',async()=>{
  const spec=chartVegaSpec(weeks,{});
  assert.equal(spec.encoding.x.title,'Onset date, by week beginning');
  const vl=await import('vega-lite'),vega=await import('vega');
  const view=new vega.View(vega.parse(vl.compile(spec).spec),{renderer:'none'});
  const svg=await view.toSVG();view.finalize();
  assert.match(svg,/>2024-01-01</,'the first week\'s date is printed whole');
  assert.doesNotMatch(svg,/>Week beginning/,'not repeated under the bars');
  assert.equal(spec.data.values[0].displayLabel,'Week beginning 2024-01-01','the tooltip keeps the whole label');
});

test('a title the practitioner typed is kept as typed',()=>{
  assert.equal(chartVegaSpec(weeks,{xAxisTitle:'Epi week'}).encoding.x.title,'Epi week');
});

test('days and months are not touched',()=>{
  const days={...weeks,categoryTitle:'Onset date, by day',bins:weeks.bins.map(b=>({...b,label:b.key}))};
  const spec=chartVegaSpec(days,{});
  assert.equal(spec.encoding.x.title,'Onset date, by day');
  assert.equal(spec.encoding.x.axis.labelExpr,undefined);
});
