import test from 'node:test';
import assert from 'node:assert/strict';
import {chartVegaSpec} from '../build/chart-vega.js';

/** A LINE AT A VALUE OR AT THE MEAN, WITH THE BARS PAST IT MARKED (experiment 244, the first gap family, 2026-12-07).
 *  An alert threshold on an epidemic curve: WHO AFRO's IDSR training draws the alert and epidemic thresholds as
 *  horizontal lines on the weekly graph; Vega-Lite's `layer_bar_annotations` and `layer_precipitation_mean`. */
const WEEKS=[['W1',3],['W2',5],['W3',12],['W4',9],['W5',1]];
const chart={caption:'Cases by week',field:'count',categoryTitle:'Week',
  bins:WEEKS.map(([w,n],i)=>({key:w,label:w,count:n,order:i}))};
const layers=spec=>spec.layer??[];
const rule=spec=>layers(spec).find(l=>l.mark?.type==='rule'&&l.data?.values?.[0]?.level!==undefined);

test('a line at a stated value, labelled, over the bars',()=>{
  const spec=chartVegaSpec(chart,{level:{at:'value',value:8,label:'Alert threshold'}});
  const line=rule(spec);
  assert.ok(line,'a rule layer at the level');
  assert.equal(line.data.values[0].level,8);
  const label=layers(spec).find(l=>l.mark?.type==='text'&&l.data?.values?.[0]?.level===8);
  assert.equal(label.data.values[0].text,'Alert threshold');
  assert.equal(layers(spec)[0].mark.type,'bar','the bars are drawn first, the line over them');
});

test('a line at the mean is the mean of the bars drawn, and says so',()=>{
  const spec=chartVegaSpec(chart,{level:{at:'mean',label:''}});
  assert.equal(rule(spec).data.values[0].level,6);
  const label=layers(spec).find(l=>l.mark?.type==='text'&&l.data?.values?.[0]?.level===6);
  assert.equal(label.data.values[0].text,'Mean, 6');
});

test('a line at the median',()=>{
  assert.equal(rule(chartVegaSpec(chart,{level:{at:'median',label:'Median'}})).data.values[0].level,5);
});

test('the bars past the line are marked by colour and named in the legend, not by colour alone',()=>{
  const spec=chartVegaSpec(chart,{level:{at:'value',value:8,label:'Alert threshold',markPast:true}});
  const bars=layers(spec)[0];
  const past=new Map(spec.data.values.map(v=>[v.label,v.past]));
  assert.deepEqual([...past],[['W1','At or below Alert threshold'],['W2','At or below Alert threshold'],['W3','Above Alert threshold'],['W4','Above Alert threshold'],['W5','At or below Alert threshold']]);
  assert.equal(bars.encoding.color.field,'past');
  assert.deepEqual(bars.encoding.color.scale.domain,['At or below Alert threshold','Above Alert threshold']);
  assert.ok(bars.encoding.color.legend,'a legend names the two');
  assert.ok(bars.encoding.tooltip.some(t=>t.field==='past'),'the tooltip says which side a bar is on');
});

test('no level, no layers: the chart is drawn as before',()=>{
  const spec=chartVegaSpec(chart,{});
  assert.equal(spec.layer,undefined);
  assert.equal(spec.mark.type,'bar');
});

test('a stated value that is not a number draws no line rather than a line at zero',()=>{
  const spec=chartVegaSpec(chart,{level:{at:'value',value:Number.NaN,label:'x'}});
  assert.equal(rule(spec),undefined);
});
