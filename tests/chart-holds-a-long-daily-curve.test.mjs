import test from 'node:test';
import assert from 'node:assert/strict';
import {chartVegaSpec} from '../build/chart-vega.js';

/** A LONG CURVE (the practitioner, 2026-12-07: "Increase bar limit"). A single chart held at most 100 bars, so six
 *  months of daily counts could not be one chart or carry a moving average. Case series makes up to 5,000 periods;
 *  Chart now draws what it is given, and the time it takes is measured and recorded in experiment 244. */
const day=i=>new Date(Date.UTC(2024,0,1+i)).toISOString().slice(0,10);
const daily=n=>({caption:'Cases by day',field:'count',categoryTitle:'Day',
  bins:Array.from({length:n},(_,i)=>({key:day(i),label:day(i),count:i%7,order:i}))});

test('six months of daily counts are one chart, with a moving average',()=>{
  const spec=chartVegaSpec(daily(183),{trend:{kind:'moving',periods:7}});
  const bars=spec.layer.find(l=>l.mark?.type==='bar'||l.mark==='bar');
  assert.ok(bars,'the bars are drawn');
  assert.equal(spec.data.values.length,183);
});

test('as many bars as case series makes periods',()=>{
  assert.equal(chartVegaSpec(daily(5000),{}).data.values.length,5000);
});

test('two thousand bars are drawn by Vega, not refused by it',async()=>{
  // A sort list became one expression as long as the list, which overflowed the stack at about 2,000 bars.
  const vl=await import('vega-lite'),vega=await import('vega');
  const view=new vega.View(vega.parse(vl.compile(chartVegaSpec(daily(2000),{})).spec),{renderer:'none'});
  const svg=await view.toSVG();view.finalize();
  assert.equal((svg.match(/role-mark[^"]*"[^>]*>/g)||[]).length>0,true);
  assert.equal((svg.match(/<path[^>]*aria-roledescription="bar"/g)||[]).length,2000);
});
