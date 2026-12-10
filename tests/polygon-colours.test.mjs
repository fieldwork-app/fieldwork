/** THE COLOURS A VALUE IS SHADED IN, AS THE MAP CHOOSES (2026-12-09). The practitioner, on the Brazil dengue example:
 *  *"Map configure dialog does not offer options for color hue for example YlOrRd for ground temperature."* A polygon
 *  layer carrying a value was drawn in YlGnBu with no choice; the rasters already offered YlOrRd and viridis. The
 *  choice is carried on the layer, so the figure, its key and the interactive map read one set of colours. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {polygonShading,ORDERED_PALETTE,SEQUENTIAL_RAMPS} from '../build/presentation.js';
import {polygonSvg} from '../build/catchment-output.js';

const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const square=(id,x,value)=>({id,name:id,value,geometry:{type:'Polygon',coordinates:[[[x,0],[x+1,0],[x+1,1],[x,1],[x,0]]]}});
const features=[square('A',0,21),square('B',1,24),square('C',2,27),square('D',3,30),square('E',4,33)];
const P={kind:'regions',features,sites:[],layerName:'Ground temperature'};
const fills=svg=>[...svg.matchAll(/<path data-catchment="[^"]*"[^>]*?fill="(#[0-9a-f]{6})"/gi)].map(m=>m[1].toLowerCase());

test('left alone, a value is shaded in YlGnBu as before',()=>{
  assert.deepEqual(polygonShading(features).classed.colours,[...ORDERED_PALETTE]);
  assert.deepEqual(fills(polygonSvg(P,esc)),[...ORDERED_PALETTE]);
});

test('chosen, a value is shaded yellow to red, lowest lightest',()=>{
  const red=SEQUENTIAL_RAMPS.YlOrRd;
  assert.equal(red.length,5);
  assert.deepEqual(polygonShading(features,{ramp:'YlOrRd'}).classed.colours,[...red]);
  const svg=polygonSvg({...P,ramp:'YlOrRd'},esc);
  assert.deepEqual(fills(svg),[...red]);
  // THE KEY SAYS THE SAME COLOURS: every class's swatch is one of the chosen ones, and none of YlGnBu's.
  for(const c of red)assert.ok(svg.toLowerCase().includes(c),`${c} is in the figure`);
  for(const c of ORDERED_PALETTE.slice(1))assert.ok(!svg.toLowerCase().includes(c),`${c} is not`);
});

test('viridis is offered too, as the rasters offer it',()=>{
  assert.deepEqual(fills(polygonSvg({...P,ramp:'viridis'},esc)),[...SEQUENTIAL_RAMPS.viridis]);
});

test('a category is not a value: a chosen ramp leaves categories in their own hues',()=>{
  const cat=features.map((f,i)=>({...f,value:null,category:i%2?'served':'not served'}));
  const chosen=polygonShading(cat,{ramp:'YlOrRd'}).grouped,plain=polygonShading(cat).grouped;
  assert.ok(chosen);
  assert.deepEqual([chosen.labels,chosen.colours],[plain.labels,plain.colours]);
  for(const c of SEQUENTIAL_RAMPS.YlOrRd)assert.ok(!chosen.colours.map(x=>x.toLowerCase()).includes(c));
});
