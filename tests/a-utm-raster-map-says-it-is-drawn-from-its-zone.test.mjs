import test from 'node:test';
import assert from 'node:assert/strict';
import {runMapOutput} from '../build/run-outputs.js';

/** gis-2 (decided 2026-12-25: every raster step reads a UTM raster). A Map draws a UTM raster from a copy taken onto
 *  longitude and latitude by nearest cell, for drawing only. Its receipt says so, in its sentence and its facts, and
 *  does not claim the raster was drawn with no resampling. A 40 by 40 grid of 10 m cells in zone 51 north, by Manila. */
const W=40,H=40;
const raster={metadata:{width:W,height:H,bands:1,origin:[280000,1620000],resolution:[10,-10],bounds:[280000,1619600,280400,1620000],
  crs:'EPSG:32651',rasterType:'PixelIsArea',noData:'NaN'},values:new Float32Array(W*H).map((_,i)=>i%W),
  asset:{sha256:'0'.repeat(64),window:[0,0,W,H],source:{filename:'utm.tif',metadata:{}},metadata:{width:W,height:H},provenance:{}}};
const map={id:'m',type:'map_output',x:0,y:0,params:{label:'The map'}};
const src={id:'g',type:'raster_input',x:0,y:0,params:{label:'Band 11'}};

test('a Map of a UTM raster says it is drawn from the zone, by nearest cell, for drawing only',async()=>{
  const ctx={node:map,receipts:[],runId:'r',values:new Map(),machined:{},joins:{},relateShifts:{},relations:{},linkages:{},pointInputs:()=>({layers:[]}),markDrawn:()=>{},withNote:()=>{},inputs:{raster},workflow:{nodes:[src,map],edges:[{id:'e',from:'g',to:'m',port:'raster'}]}};
  await runMapOutput(ctx);
  const r=ctx.receipts.find(x=>x.nodeId==='m');
  assert.ok(r,'the Map pushed a receipt');
  assert.match(r.method,/Drawn from WGS84 UTM zone 51 north/);
  assert.match(r.facts,/fw:drawnFrom "Drawn from WGS84 UTM zone 51 north/);
  assert.doesNotMatch(r.method,/no resampling/);
});

test('a Map of an EPSG:4326 raster says nothing of a zone',async()=>{
  const deg={...raster,metadata:{...raster.metadata,crs:'EPSG:4326',origin:[120,15],resolution:[0.001,-0.001],bounds:[120,14.96,120.04,15]}};
  const ctx={node:map,receipts:[],runId:'r',values:new Map(),machined:{},joins:{},relateShifts:{},relations:{},linkages:{},pointInputs:()=>({layers:[]}),markDrawn:()=>{},withNote:()=>{},inputs:{raster:deg},workflow:{nodes:[src,map],edges:[{id:'e',from:'g',to:'m',port:'raster'}]}};
  await runMapOutput(ctx);
  const r=ctx.receipts.find(x=>x.nodeId==='m');
  assert.doesNotMatch(r.method+r.facts,/UTM|drawnFrom/);
});
