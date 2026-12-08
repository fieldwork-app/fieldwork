import test from 'node:test';
import assert from 'node:assert/strict';
import {chartVegaSpec} from '../build/chart-vega.js';

/** THE LINE AT A VALUE ON AN ESTIMATE WITH ITS INTERVAL (0.220; experiment 245's gap): a threshold, such as a WHO
 *  prevalence above which a regimen is changed, across proportions drawn with their whiskers. */
const chart={caption:'Resistance by study',field:'value',measure:'value',categoryTitle:'study',
  interval:{estimate:'per 100 people',level:95,ratio:false},
  bins:[{key:'A',label:'A',count:12.5,lower:4.2,upper:26.8},{key:'B',label:'B',count:15,lower:12.9,upper:17.3}]};
const ruleAt=spec=>spec.layer.find(l=>l.mark?.type==='rule'&&l.data?.values?.[0]?.level!==undefined);

test('a line at a value is drawn across an interval chart, with its label, inside the plot',()=>{
  const spec=chartVegaSpec(chart,{renderer:'vega-lite',level:{at:'value',value:40,label:'Change regimen'}});
  const rule=ruleAt(spec);
  assert.ok(rule,'a line is drawn');assert.equal(rule.data.values[0].level,40);
  assert.ok(spec.layer.some(l=>l.mark?.type==='text'&&l.data?.values?.[0]?.text?.includes('Change regimen')));
  const domain=spec.layer.find(l=>l.mark?.type==='point').encoding.y.scale.domain;
  assert.ok(domain[1]>=40,`the axis reaches the line: ${domain}`);
});

test('at the mean of the estimates, and none on a log scale where the value is not above zero',()=>{
  const mean=ruleAt(chartVegaSpec(chart,{renderer:'vega-lite',level:{at:'mean',label:''}}));
  assert.equal(mean.data.values[0].level,13.75);
  const ratio={...chart,interval:{...chart.interval,ratio:true}};
  assert.equal(ruleAt(chartVegaSpec(ratio,{renderer:'vega-lite',level:{at:'value',value:0,label:'x'}})),undefined);
});

import * as vl from 'vega-lite';
import * as vega from 'vega';
test('Vega draws it, on a linear scale and on a ratio\'s log scale',async()=>{
  for(const c of [chart,{...chart,interval:{...chart.interval,ratio:true}}]){
    const spec=chartVegaSpec(c,{renderer:'vega-lite',level:{at:'value',value:20,label:'Threshold'}});
    const view=new vega.View(vega.parse(vl.compile(spec).spec),{renderer:'none'});
    const svg=await view.toSVG();view.finalize();
    assert.match(svg,/Threshold/);
  }
});
