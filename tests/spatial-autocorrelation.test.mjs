import test from 'node:test';
import assert from 'node:assert/strict';
import {spatialAutocorrelation,autocorrelationLayer,queenNeighbours,NOT_DISTINGUISHABLE,LEFT_OUT} from '../build/spatial-autocorrelation.js';

/** A 4 by 4 grid of unit squares, and one square far to the east that touches nothing. The values in the assertions are
 *  esda 2.10.0's on the same layer: libpysal 4.15.1's Queen.from_dataframe, its island given its nearest by
 *  KNN.from_dataframe(k=1) and attach_islands, rows standardised; Moran, Moran_Local and Moran_Rate with no shuffles. */
const square=(x,y)=>({type:'Polygon',coordinates:[[[x,y],[x+1,y],[x+1,y+1],[x,y+1],[x,y]]]});
const Y=[1,2,2,3, 2,3,4,5, 3,5,6,7, 4,6,8,9, 2];
const E=[3,5,4,6, 5,8,9,12, 7,10,14,15, 9,13,18,20, 4],B=[100,120,90,110, 100,130,95,105, 120,100,110,90, 100,105,115,100, 80];
const cells=[...Array.from({length:16},(_,i)=>square(i%4,Math.floor(i/4))),square(10,1)];
const layer=(extra={})=>({features:cells.map((geometry,i)=>({id:`a${i}`,name:`Area ${i}`,geometry,
  properties:{y:Y[i],events:E[i],people:B[i],...(extra[i]??{})}})),sites:[]});
const LOCAL=[1.130895601483837,0.7539586645469,0.3431478537360892,0.12909379968203502,0.5896343402225757,0.252066772655008,
  0.004769475357710654,-0.0330683624801272,0.05341812400635932,0.037201907790143075,0.5317965023847376,1.0999046104928458,
  -0.018653948065712772,0.31287758346581873,1.6361208267090623,2.4209856915739274,-0.3141494435612083];
const QUADRANT=[3,3,3,3,3,3,3,4,3,1,1,1,2,1,1,1,2];

test('neighbours share a vertex, and the island is joined to its nearest both ways, as libpysal joins them',()=>{
  const {lists,islands}=queenNeighbours(cells.map(g=>[g.coordinates]));
  assert.deepEqual(islands,[16]);
  assert.deepEqual(lists[3],[2,6,7]);
  assert.deepEqual(lists[7],[2,3,6,10,11,16]);
  assert.deepEqual(lists[16],[7]);
});

test('Moran\'s I and each area\'s local Moran agree with esda on the grid',()=>{
  const r=spatialAutocorrelation(layer(),{measure:'value',valueField:'y',shuffles:0,seed:1});
  assert.equal(r.areas,17);
  assert.ok(Math.abs(r.global.i-0.5581250000000001)<1e-12,String(r.global.i));
  assert.ok(Math.abs(r.global.expected+1/16)<1e-15);
  r.local.forEach((a,i)=>{assert.ok(Math.abs(a.localI-LOCAL[i])<1e-12,`${i} ${a.localI}`);assert.equal(a.quadrant,QUADRANT[i]);});
  assert.deepEqual(r.islands,['Area 16']);
  // No shuffles, no p-values: nothing is labelled.
  assert.ok(r.local.every(a=>a.cluster===NOT_DISTINGUISHABLE));
});

test('a rate is standardised by Assunção and Reis first, as esda\'s Moran_Rate does',()=>{
  const r=spatialAutocorrelation(layer(),{measure:'rate',eventsField:'events',populationField:'people',shuffles:0,seed:1});
  assert.ok(Math.abs(r.global.i-0.5505514907564426)<1e-12,String(r.global.i));
});

test('the same seed repeats the p-values, and a gradient this strong is rarely matched by shuffling',()=>{
  const a=spatialAutocorrelation(layer(),{measure:'value',valueField:'y',shuffles:999,seed:42});
  const b=spatialAutocorrelation(layer(),{measure:'value',valueField:'y',shuffles:999,seed:42});
  assert.deepEqual(a.local.map(x=>x.p),b.local.map(x=>x.p));
  assert.equal(a.global.p,b.global.p);
  assert.ok(a.global.p<0.01,String(a.global.p));
  assert.ok(a.local.some(x=>x.cluster==='High among high'));
});

test('parts with one id are one area, and an area with no value is left out and said, its outline kept',()=>{
  const l=layer({5:{y:''}});
  // Area 0 in two parts: the second a sliver beside it, carrying the same id.
  l.features.push({id:'a0',name:'Area 0',geometry:square(-1,0),properties:{y:1}});
  const r=spatialAutocorrelation(l,{measure:'value',valueField:'y',shuffles:0,seed:1});
  assert.equal(r.areas,16);
  assert.deepEqual(r.excluded,[{name:'Area 5',why:'no y'}]);
  const out=autocorrelationLayer(l,r,'Spatial autocorrelation');
  assert.equal(out.features.length,18);
  assert.equal(out.features[5].category,LEFT_OUT);
  assert.equal(out.features[17].properties.local_moran_i,out.features[0].properties.local_moran_i);
});

test('a layer of one value throughout, or too few areas, is refused with the reason',()=>{
  const flat={features:cells.slice(0,4).map((geometry,i)=>({id:String(i),name:String(i),geometry,properties:{y:2}})),sites:[]};
  assert.throws(()=>spatialAutocorrelation(flat,{measure:'value',valueField:'y',shuffles:0,seed:1}),/same y/);
  const two={features:cells.slice(0,2).map((geometry,i)=>({id:String(i),name:String(i),geometry,properties:{y:i}})),sites:[]};
  assert.throws(()=>spatialAutocorrelation(two,{measure:'value',valueField:'y',shuffles:0,seed:1}),/three areas/);
});

test('a shuffle equal to the observed lag counts as at least as extreme, whatever the rounding (lab check 63)',()=>{
  // Area 0 (value 1) has neighbours 2, 2 and 3: a lag sum of 7. Of the 560 ways to draw 3 of the other 16 values, 22
  // sum to 7 or less, 18 of them exactly 7; area 15 (value 9, neighbours 6, 7, 8) is matched by 2 draws, both ties. Summed
  // in another order, a tie came out a rounding error above or below and was counted on either side.
  const r=spatialAutocorrelation(layer(),{measure:'value',valueField:'y',shuffles:19999,seed:7});
  const p=id=>r.local.find(a=>a.id===id).p;
  assert.ok(Math.abs(p('a0')-22/560)<0.006,`a0 ${p('a0')}, exactly ${22/560}`);
  assert.ok(Math.abs(p('a15')-2/560)<0.002,`a15 ${p('a15')}, exactly ${2/560}`);
});
