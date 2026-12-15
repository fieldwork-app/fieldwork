import test from 'node:test';
import assert from 'node:assert/strict';
import {polygonShading,classRanges,shadedValues,DIVERGING_RAMP,isPolygonClassing} from '../build/presentation.js';
import {polygonSvg} from '../build/catchment-output.js';

/** CLASSES ON POLYGONS (0.231 items 2 and 4; experiment 256's steps 3 and 5). Map's polygons were classed by quantile
 *  only. A reader of HIVDR's provincial map asks which provinces are over WHO's 10% line, and five quantiles cannot
 *  say; a change either side of 0 wants its 0 in a neutral class, not wherever a quantile falls. */
const square=i=>({type:'Polygon',coordinates:[[[i,0],[i+1,0],[i+1,1],[i,1],[i,0]]]});
const layer=(values,extra={})=>({kind:'polygons',sites:[],valueName:'Pretreatment drug resistance, %',
  features:values.map((value,i)=>({id:`p${i}`,name:`p${i}`,value,geometry:square(i)})),...extra});
const keyLine=svg=>svg.match(/<text data-plot-key="line"[^>]*>([^<]*)</)?.[1]??'';
const ranges=svg=>[...svg.matchAll(/<text data-plot-key="range"[^>]*>([^<]*)</g)].map(m=>m[1]);

test('Classes at 10 draws two classes split at 10, and the key says so',()=>{
  const p=layer([2.4,6.1,9.99,10,12.5,15.2],{classing:{by:'at',at:[10]}});
  const {classed}=polygonShading(p.features,p);
  assert.equal(classed.classes,2);
  assert.deepEqual(p.features.map(f=>classed.classOf(f.value)),[0,0,0,1,1,1],'10 is with WHO’s line and over');
  assert.deepEqual(classed.counts,[3,3]);
  const svg=polygonSvg(p,String);
  assert.deepEqual(ranges(svg),['Under 10','10 or more'],'the key names the classes by the value given');
  assert.match(keyLine(svg),/2 classes at 10, as given, a value at one in the class above/);
});

test('a class over the line is kept when nothing is in it, so the key says nothing is over it',()=>{
  const p=layer([1.5,3,4.2],{classing:{by:'at',at:[10]}});
  const {classed}=polygonShading(p.features,p);
  assert.deepEqual(classed.counts,[3,0]);
  assert.deepEqual(classRanges(shadedValues(p.features),classed.breaks,classed.at),['Under 10','10 or more']);
});

test('equal steps on polygons, chosen on the Map, split the range and say so',()=>{
  const p=layer([1,1,2,2,3,3,4,4,5,100],{classing:{by:'equal'}});
  const {classed}=polygonShading(p.features,p);
  assert.equal(classed.method,'equal-interval');
  assert.equal(classed.counts[0],9);
  assert.match(keyLine(polygonSvg(p,String)),/equal-interval classes, equal value spans, so the shade shows magnitude/);
});

test('a diverging ramp centred at 0 puts 0 in the neutral class, the same distance either side the same step',()=>{
  const p=layer([-3,-1.5,0,0.4,2,5],{classing:{by:'diverging',centre:0}});
  const {classed}=polygonShading(p.features,p);
  assert.equal(classed.classes,5);
  assert.deepEqual(classed.colours,[...DIVERGING_RAMP]);
  assert.equal(classed.colours[classed.classOf(0)],'#f7f7f7','0 is neutral');
  assert.equal(classed.classOf(0),2);
  // THE SAME DISTANCE EITHER SIDE IS THE SAME STEP (PR #59's re-review, 2026-12-15): -3 was two steps from neutral and 3 one.
  assert.equal(classed.classOf(-3),1,'3 below: one step from neutral');assert.equal(classed.classOf(3),3,'3 above: one step from neutral the other way');
  assert.equal(classed.classOf(-1),2);assert.equal(classed.classOf(1),2,'1 either side is neutral');
  assert.equal(classed.classOf(5),4);
  assert.deepEqual(classed.breaks,[-3,-1,1,3,5]);
  assert.match(keyLine(polygonSvg(p,String)),/5 classes diverging at 0, equal steps either side/);
});

test('a diverging ramp at another centre, and values all at it, are one neutral class',()=>{
  const at=layer([1,1,1],{classing:{by:'diverging',centre:1}});
  assert.equal(polygonShading(at.features,at).classed.classes,1);
  assert.equal(polygonShading(at.features,at).classed.colours[0],'#f7f7f7');
  const p=layer([90,100,130],{classing:{by:'diverging',centre:100}});
  assert.equal(polygonShading(p.features,p).classed.classOf(100),2);
});

test('no values given yet, or classes nobody chose, are quantiles as before',()=>{
  const plain=layer([1,2,3,4,5]);
  assert.equal(polygonShading(plain.features,plain).classed.method,'quantile');
  const none=layer([1,2,3,4,5],{classing:{by:'at',at:[]}});
  assert.equal(polygonShading(none.features,none).classed.method,'quantile');
  assert.equal(isPolygonClassing({by:'at',at:[]}),false);
  assert.equal(isPolygonClassing({by:'at',at:[10]}),true);
  assert.equal(isPolygonClassing({by:'diverging',centre:Number.NaN}),false);
});
