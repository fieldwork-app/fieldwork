/** CLASS RANGES READ THE RIGHT WAY ROUND (PR #59's re-review, 2026-12-15). A key of whole numbers labels each class by
 *  the whole numbers it holds; for a diverging ramp and for equal steps that came out backwards: a diverging class
 *  "0 to -6", equal steps over 1, 1, 1, 1, 2 "2 to 1.4". The interactive map's legend and the figure's key read one
 *  function, so both are checked through it, and through the figure. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {polygonShading,classRangesOf,shadedValues} from '../build/presentation.js';
import {polygonSvg} from '../build/catchment-output.js';

const square=i=>({type:'Polygon',coordinates:[[[i,0],[i+1,0],[i+1,1],[i,1],[i,0]]]});
const layer=(values,classing)=>({kind:'polygons',sites:[],valueName:'Cases',classing,
  features:values.map((value,i)=>({id:`p${i}`,name:`p${i}`,value,geometry:square(i)}))});
const rangesOf=p=>classRangesOf(shadedValues(p.features),polygonShading(p.features,p).classed);
const figureRanges=p=>[...polygonSvg(p,String).matchAll(/<text data-plot-key="range"[^>]*>([^<]*)</g)].map(m=>m[1]);
const bounds=r=>r.split(' to ').map(s=>Number(s.replace(/,/g,'')));
const ascending=list=>list.filter(r=>r!=='none').every(r=>{const [a,b=a]=bounds(r);return a<=b;});

test('a diverging ramp over whole numbers starts as far below the centre as it ends above, each range low to high',()=>{
  const p=layer([0,5,10],{by:'diverging',centre:0});
  const ranges=rangesOf(p);
  assert.ok(ascending(ranges),ranges.join(' | '));
  assert.equal(ranges[0],'-10 to -7');
  assert.deepEqual(figureRanges(p),ranges);
});

test('a diverging ramp over fractions starts as far below the centre as it ends above',()=>{
  const ranges=rangesOf(layer([0.5,5.5],{by:'diverging',centre:0}));
  assert.ok(ascending(ranges),ranges.join(' | '));
  assert.match(ranges[0],/^-5\.5 to /);
});

test('equal steps over whole numbers name only the whole numbers each class holds',()=>{
  const ranges=rangesOf(layer([1,1,1,1,2],{by:'equal'}));
  assert.ok(ascending(ranges),ranges.join(' | '));
  assert.deepEqual(ranges,['1','none','none','none','2']);
});
