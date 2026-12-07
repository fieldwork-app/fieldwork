import test from 'node:test';
import assert from 'node:assert/strict';
import {chartVegaSpec,trendValues} from '../build/chart-vega.js';

/** A LINE THROUGH THE VALUES (experiment 244, the first gap family, 2026-12-07): a moving average over an epidemic curve,
 *  or each month's mean over daily counts. Vega-Lite's `layer_line_rolling_mean_point_raw` and `layer_line_mean_point_raw`.
 *  The CDC Field Epidemiology Manual names moving averages beside reference lines. */
const day=i=>new Date(Date.UTC(2024,0,30+i)).toISOString().slice(0,10);
const N=[3,5,12,9,1];
const daily={caption:'Cases by day',field:'count',categoryTitle:'Day',bins:N.map((n,i)=>({key:day(i),label:day(i),count:n,order:i}))};
const round=xs=>xs.map(x=>x===null?null:Math.round(x*100)/100);

test('a moving average over the days before, none drawn until the window is full',()=>{
  assert.deepEqual(round(trendValues({kind:'moving',periods:3},daily.bins.map(b=>b.count),daily.bins.map(b=>b.key))),[null,null,6.67,8.67,7.33]);
});

test('a centred moving average, none drawn where the window runs off either end',()=>{
  assert.deepEqual(round(trendValues({kind:'moving',periods:3,centred:true},N,daily.bins.map(b=>b.key))),[null,6.67,8.67,7.33,null]);
});

test('the mean of each month, the same for every day in it',()=>{
  // 30 and 31 January, then 1, 2 and 3 February.
  assert.deepEqual(round(trendValues({kind:'mean-by',unit:'month'},N,daily.bins.map(b=>b.key))),[4,4,7.33,7.33,7.33]);
});

test('the line is drawn over the bars, named at its end, in the axis order',()=>{
  const spec=chartVegaSpec(daily,{trend:{kind:'moving',periods:3}});
  const line=spec.layer.find(l=>l.mark?.type==='line'&&l.data?.values?.[0]?.trend!==undefined);
  assert.ok(line,'a line layer of the moving average');
  assert.deepEqual(line.data.values.map(v=>v.trend===null?null:Math.round(v.trend*100)/100),[null,null,6.67,8.67,7.33]);
  assert.deepEqual(line.encoding.x.scale.domain,daily.bins.map(b=>b.label));
  const name=spec.layer.find(l=>l.mark?.type==='text'&&l.data?.values?.[0]?.text);
  assert.equal(name.data.values[0].text,'3-day moving average');
  assert.equal(name.data.values[0].displayLabel,day(4),'named at its last value');
  assert.equal(spec.layer.findIndex(l=>l===line)>spec.layer.findIndex(l=>l.mark?.type==='bar'),true,'over the bars');
});

test('each month\'s mean is named so',()=>{
  const spec=chartVegaSpec(daily,{trend:{kind:'mean-by',unit:'month'}});
  assert.equal(spec.layer.find(l=>l.mark?.type==='text'&&l.data?.values?.[0]?.text).data.values[0].text,'Mean of each month');
});

test('no line on a chart whose bars are not dates, rather than one through categories',()=>{
  const groups={caption:'Cases by group',field:'count',bins:[{key:'a',label:'a',count:1},{key:'b',label:'b',count:2},{key:'c',label:'c',count:3}]};
  const spec=chartVegaSpec(groups,{trend:{kind:'moving',periods:2}});
  assert.equal(spec.layer,undefined);
});
