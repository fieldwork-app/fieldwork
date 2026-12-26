import test from 'node:test';
import assert from 'node:assert/strict';
import {runClipRaster} from '../build/run-raster.js';
import {traceLevel} from '../build/contour-lines.js';

/** A CELL AT THE LEVEL IS AT IT, HOWEVER ITS VALUES ARE HELD (gis-2, 2026-12-25). Found building the Manila example's ninth
 *  workflow: band 11 stores whole numbers, and a stored 500 is reflectance −0.05 exactly, at the level −0.05 and not below
 *  it. Held in 32 bits it is −0.0500000007, and compared with the level in 64 bits it counted as below: 51 cells of the
 *  window, a water cell more at 8 of the 75 hospitals than an independent count gave. Contour lines read it the same way.
 *  Set up as clip-below.test.mjs's raster, its values in 32 bits. Originally: CELLS BELOW A LEVEL (the practitioner, 2026-12-10: "Why not both extend contour lines and clip raster?", of the ground
 *  below the 2100 sea level as cells of the DEM). A 4 by 3 raster of 1° cells, 0, 10, 20, 30 across each row. */
const values=Float32Array.from({length:12},(_,i)=>[-0.07,-0.06,-0.05,-0.04][i%4]);
const raster=()=>({metadata:{width:4,height:3,bands:1,origin:[0,3],resolution:[1,-1],bounds:[0,0,4,3],crs:'EPSG:4326',rasterType:'PixelIsArea',noData:'NaN',bits:32,sampleFormat:3,compression:1,blockWidth:4,blockHeight:3,bytesPerPixel:4,geoKeys:{},gdal:null,band:null,description:''},values:Float32Array.from(values),
  asset:{sha256:'0'.repeat(64),window:[0,0,4,3],source:{filename:'ground.tif'},metadata:{width:4,height:3},provenance:{}}});
const whole={type:'Polygon',coordinates:[[[0,0],[4,0],[4,3],[0,3],[0,0]]]};
const area={boundary:whole,areaId:'urn:area',geometryId:'urn:area-geometry'};
const node=(params={})=>({id:'clip',type:'clip_raster',x:0,y:0,params:{label:'Below 2100',method:'cell-center',marginPixels:0,...params}});
const ctx=(n,levels)=>({node:n,receipts:[],runId:'r',inputs:{raster:raster(),area,...(levels?{levels}:{})},
  workflow:{nodes:[n,{id:'t',type:'table_input',params:{label:'Levels'}}],edges:[{id:'e1',from:'g',to:'clip',port:'raster'},{id:'e2',from:'a',to:'clip',port:'area'},
    ...(levels?[{id:'e3',from:'t',to:'clip',port:'levels'}]:[])]}});
const kept=grid=>Array.from(grid.values,v=>Number.isNaN(v)?null:Math.round(v*100)/100);

test('Clip raster: a cell held in 32 bits at the level is not below it',async()=>{
  assert.ok(raster().values instanceof Float32Array,'the cells are held in 32 bits, as a satellite file\u2019s are');
  const out=await runClipRaster(ctx(node({below:{level:-0.05}})));
  assert.deepEqual(kept(out),[-0.07,-0.06,null,null,-0.07,-0.06,null,null,-0.07,-0.06,null,null]);
});

test('Contour lines: a cell held in 32 bits at the level counts as above it, as one held in 64 bits does',()=>{
  const g={width:4,height:3,origin:[0,3],resolution:[1,-1],values:raster().values};
  const [line]=traceLevel(g,-0.05);
  assert.ok(line.every(([x])=>Math.abs(x-2.5)<1e-9),`the line runs through the centres that hold −0.05, at x = 2.5: ${JSON.stringify(line)}`);
});
