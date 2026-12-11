import test from 'node:test';
import assert from 'node:assert/strict';
import {areaBelow} from '../build/contour-lines.js';

/** THE AREA BELOW A LEVEL AS POLYGONS (2026-12-10, the practitioner: "Why not both extend contour lines and clip raster?",
 *  of the ground below the 2100 sea level). Grids of 1° cells from (0, H) down, centres at half degrees. */
const grid=(rows)=>({width:rows[0].length,height:rows.length,origin:[0,rows.length],resolution:[1,-1],values:Float64Array.from(rows.flat())});
const shoelace=ring=>{let a=0;for(let i=1;i<ring.length;i++)a+=ring[i-1][0]*ring[i][1]-ring[i][0]*ring[i-1][1];return Math.abs(a)/2;};
const area=mp=>mp.coordinates.reduce((s,poly)=>s+shoelace(poly[0])-poly.slice(1).reduce((h,r)=>h+shoelace(r),0),0);
const closed=mp=>mp.coordinates.every(poly=>poly.every(r=>r.length>=4&&r[0][0]===r.at(-1)[0]&&r[0][1]===r.at(-1)[1]));

test('the whole raster below: one polygon, closed at the edge cells’ centres',()=>{
  const out=areaBelow(grid([[0,0,0],[0,0,0],[0,0,0]]),5);
  assert.equal(out.type,'MultiPolygon');assert.equal(out.coordinates.length,1);assert.equal(out.coordinates[0].length,1);
  assert.ok(closed(out));assert.equal(area(out),4,'centres span 2 by 2');
});

test('a hollow: one polygon, no hole, the line where the surface crosses the level',()=>{
  const out=areaBelow(grid([[10,10,10],[10,0,10],[10,10,10]]),5);
  assert.equal(out.coordinates.length,1);assert.equal(out.coordinates[0].length,1);assert.ok(closed(out));
  assert.equal(area(out),0.5,'a diamond through the half-way points');
});

test('an island above the level inside ground below: a polygon with one hole',()=>{
  const out=areaBelow(grid([[0,0,0,0,0],[0,0,0,0,0],[0,0,10,0,0],[0,0,0,0,0],[0,0,0,0,0]]),5);
  assert.equal(out.coordinates.length,1);assert.equal(out.coordinates[0].length,2,'outer ring and the island');
  assert.ok(closed(out));assert.equal(area(out),16-0.5);
});

test('a cell with no value is not below: it is a hole, not filled',()=>{
  const out=areaBelow(grid([[0,0,0,0,0],[0,0,0,0,0],[0,0,NaN,0,0],[0,0,0,0,0],[0,0,0,0,0]]),5);
  assert.equal(out.coordinates[0].length,2);
  assert.ok(area(out)<16);
});

test('nothing below: no polygon; a cell at the level is not below it',()=>{
  assert.deepEqual(areaBelow(grid([[10,10],[10,10]]),5).coordinates,[]);
  assert.deepEqual(areaBelow(grid([[5,5],[5,5]]),5).coordinates,[]);
});

test('two hollows apart: two polygons',()=>{
  const out=areaBelow(grid([[10,10,10,10,10],[10,0,10,0,10],[10,10,10,10,10]]),5);
  assert.equal(out.coordinates.length,2);assert.ok(closed(out));assert.equal(area(out),1);
});

test('a hollow inside an island inside ground below: two polygons, the outer one holed',()=>{
  const ring=[[0,0,0,0,0,0,0],[0,10,10,10,10,10,0],[0,10,10,10,10,10,0],[0,10,10,0,10,10,0],[0,10,10,10,10,10,0],[0,10,10,10,10,10,0],[0,0,0,0,0,0,0]];
  const out=areaBelow(grid(ring),5);
  assert.equal(out.coordinates.length,2);
  const holed=out.coordinates.filter(p=>p.length===2);assert.equal(holed.length,1);
});

import {runContourLines} from '../build/run-raster.js';
import {outputOf,validateWorkflow} from '../build/core.js';
import {blankWorkflow} from '../build/study-area.js';

const rasterOf=rows=>{const g=grid(rows);return {metadata:{width:g.width,height:g.height,bands:1,origin:[0,g.height],resolution:[0.001,-0.001],
  bounds:[0,0,g.width*0.001,g.height*0.001],crs:'EPSG:4326',rasterType:'PixelIsArea',noData:'NaN'},values:g.values,
  asset:{sha256:'0'.repeat(64),window:[0,0,g.width,g.height],source:{filename:'ground.tif',metadata:{}},metadata:{width:g.width,height:g.height},provenance:{}}};};
const contourNode=(params={})=>({id:'c',type:'contour_lines',x:0,y:0,params:{label:'Below the sea',interval:5,base:0,majorEvery:0,shape:'traced',toleranceM:0,yields:'below',levels:[5],...params}});
const runCtx=n=>({node:n,receipts:[],runId:'r',inputs:{raster:rasterOf([[10,10,10],[10,0,10],[10,10,10]])},
  workflow:{nodes:[n],edges:[{id:'e',from:'g',to:'c',port:'raster'}]}});

test('Contour lines yields the area below each level as polygons, named by the level, and says so',async()=>{
  const n=contourNode(),c=runCtx(n);
  assert.equal(outputOf(n),'polygons');assert.equal(outputOf(contourNode({yields:undefined})),'lines');
  const out=await runContourLines(c);
  assert.equal(out.features.length,1);
  const f=out.features[0];
  assert.equal(f.geometry.type,'MultiPolygon');assert.match(f.name,/^Below 5/);assert.equal(f.properties.level,5);
  assert.ok(f.areaSquareMetres>0);
  assert.match(c.receipts[0].method,/below 5/i);assert.match(c.receipts[0].method,/1 polygon/);
  assert.match(c.receipts[0].facts,/fw:contourYields "below"/);assert.match(c.receipts[0].facts,/fw:polygonCount 1/);
});

test('a level with nothing below it is said, not dropped silently; yields is checked',async()=>{
  const c=runCtx(contourNode({levels:[-1,5]}));
  const out=await runContourLines(c);
  assert.equal(out.features.length,1);
  assert.match(c.receipts[0].method,/nothing below -1/i);
  const w=blankWorkflow();w.nodes.push(contourNode({yields:'above'}));
  assert.throws(()=>validateWorkflow(w),/below/);
});

/** DEPTH IN BANDS (2026-12-10, the practitioner: "When we do contour lines at 2100 level can we shade what's below the 2100
 *  level in shades of blue?", and "Depth, in bands"): with a band step, each level also gives the area at least one
 *  step below it, two, and so on while any ground is that low. Each band's value is its depth below the level, so a Map
 *  shades it like any value; the layer asks for blues, which a ramp chosen in the Map replaces. */
test('bands below a level: nested areas, each with its depth below the level, deepest last, in blues',async()=>{
  // A bowl: 10 at the rim, 6, 3 and 0 inward.
  const bowl=[[10,10,10,10,10,10,10],[10,6,6,6,6,6,10],[10,6,3,3,3,6,10],[10,6,3,0,3,6,10],[10,6,3,3,3,6,10],[10,6,6,6,6,6,10],[10,10,10,10,10,10,10]];
  const n=contourNode({levels:[8],bandStep:2});
  const c={...runCtx(n),inputs:{raster:rasterOf(bowl)}};
  const out=await runContourLines(c);
  // 8, 6, 4 and 2 have ground below them; 0 does not (a cell at the level is not below it).
  assert.deepEqual(out.features.map(f=>f.value),[0,2,4,6]);
  assert.deepEqual(out.features.map(f=>f.properties.depth),[0,2,4,6]);
  assert.deepEqual(out.features.map(f=>f.properties.level),[8,8,8,8]);
  assert.deepEqual(out.features.map(f=>f.properties.below),[8,6,4,2]);
  assert.match(out.features[0].name,/^Below 8/);assert.match(out.features[3].name,/^At least 6 below 8/);
  // Each band inside the one before it.
  for(let i=1;i<4;i++)assert.ok(out.features[i].areaSquareMetres<out.features[i-1].areaSquareMetres);
  assert.equal(out.ramp,'Blues');assert.match(out.valueName,/below the level/i);
  assert.match(c.receipts[0].method,/bands? every 2/i);
});
test('without a band step, one area per level and no value, as before; a band step is checked',async()=>{
  const out=await runContourLines(runCtx(contourNode()));
  assert.equal(out.features.length,1);assert.equal(out.features[0].value,undefined);assert.equal(out.ramp,undefined);
  for(const bad of [0,-1,Number.NaN,'2']){const w=blankWorkflow();w.nodes.push(contourNode({bandStep:bad}));
    assert.throws(()=>validateWorkflow(w),/band/i,String(bad));}
});
test('blues are among the colours a value may be shaded in',async()=>{
  const {SEQUENTIAL_RAMPS,isSequentialRamp}=await import('../build/presentation.js');
  assert.deepEqual(SEQUENTIAL_RAMPS.Blues,['#eff3ff','#bdd7e7','#6baed6','#3182bd','#08519c']);
  assert.ok(isSequentialRamp('Blues'));
});

// PR #42 review: rings wound as RFC 7946 asks, the outer ring anticlockwise and a hole clockwise.
const signed=ring=>{let a=0;for(let i=1;i<ring.length;i++)a+=ring[i-1][0]*ring[i][1]-ring[i][0]*ring[i-1][1];return a/2;};
test('every outer ring is anticlockwise and every hole clockwise',()=>{
  const ring=[[0,0,0,0,0,0,0],[0,10,10,10,10,10,0],[0,10,10,10,10,10,0],[0,10,10,0,10,10,0],[0,10,10,10,10,10,0],[0,10,10,10,10,10,0],[0,0,0,0,0,0,0]];
  for(const g of [grid(ring),grid([[10,10,10],[10,0,10],[10,10,10]]),grid([[0,0,0],[0,0,0],[0,0,0]])])
    for(const poly of areaBelow(g,5).coordinates)poly.forEach((r,i)=>assert.ok(i===0?signed(r)>0:signed(r)<0,`ring ${i} wound ${signed(r)}`));
});

import {bandsBelow} from '../build/contour-lines.js';
// PR #42 review: a step of 0 or less looped for ever; a step finer than a millionth gave bands of one depth.
test('bands below a level: a step that is not a number above 0 gives the level alone; a fine step keeps its depths apart',()=>{
  for(const step of [0,-1,NaN,Infinity])assert.deepEqual(bandsBelow(10,step,0),[{below:10,depth:0}],`step ${step}`);
  assert.deepEqual(bandsBelow(10,1,NaN),[{below:10,depth:0}]);
  assert.deepEqual(bandsBelow(NaN,1,0),[]);
  const fine=bandsBelow(1,1e-7,1-3.5e-7);
  assert.deepEqual(fine.map(b=>b.depth),[0,1e-7,2e-7,3e-7]);
  assert.deepEqual(bandsBelow(1,0.1,0.65).map(b=>b.below),[1,0.9,0.8,0.7]);
});
