import test from 'node:test';
import assert from 'node:assert/strict';
import {runClipRaster} from '../build/run-raster.js';
import {requiredInputs,validateWorkflow} from '../build/core.js';
import {blankWorkflow} from '../build/study-area.js';
import {wideDataTable,declaredWide} from '../build/data-table.js';

/** CELLS BELOW A LEVEL (the practitioner, 2026-12-10: "Why not both extend contour lines and clip raster?", of the ground
 *  below the 2100 sea level as cells of the DEM). A 4 by 3 raster of 1° cells, 0, 10, 20, 30 across each row. */
const values=Float64Array.from({length:12},(_,i)=>(i%4)*10);
const raster=()=>({metadata:{width:4,height:3,bands:1,origin:[0,3],resolution:[1,-1],bounds:[0,0,4,3],crs:'EPSG:4326',rasterType:'PixelIsArea',noData:'NaN',bits:64,sampleFormat:3,compression:1,blockWidth:4,blockHeight:3,bytesPerPixel:8,geoKeys:{},gdal:null,band:null,description:''},values:Float64Array.from(values),
  asset:{sha256:'0'.repeat(64),window:[0,0,4,3],source:{filename:'ground.tif'},metadata:{width:4,height:3},provenance:{}}});
const whole={type:'Polygon',coordinates:[[[0,0],[4,0],[4,3],[0,3],[0,0]]]};
const area={boundary:whole,areaId:'urn:area',geometryId:'urn:area-geometry'};
const node=(params={})=>({id:'clip',type:'clip_raster',x:0,y:0,params:{label:'Below 2100',method:'cell-center',marginPixels:0,...params}});
const ctx=(n,levels)=>({node:n,receipts:[],runId:'r',inputs:{raster:raster(),area,...(levels?{levels}:{})},
  workflow:{nodes:[n,{id:'t',type:'table_input',params:{label:'Levels'}}],edges:[{id:'e1',from:'g',to:'clip',port:'raster'},{id:'e2',from:'a',to:'clip',port:'area'},
    ...(levels?[{id:'e3',from:'t',to:'clip',port:'levels'}]:[])]}});
const kept=grid=>Array.from(grid.values,v=>Number.isNaN(v)?null:v);
const levelsTable=rows=>declaredWide(wideDataTable({headers:['site','level_2100'],rows},
  {keys:['site'],valueFields:['level_2100'],measureKey:'measure',valueField:'value'}),{keys:['site'],measureKey:'measure'});

test('a level typed: the cells below it are kept, a cell at the level is not, and the receipt says so',async()=>{
  const c=ctx(node({below:{level:15}}));
  const out=await runClipRaster(c);
  assert.deepEqual(kept(out),[0,10,null,null,0,10,null,null,0,10,null,null]);
  assert.match(c.receipts[0].method,/below 15/);
  assert.match(c.receipts[0].method,/6 of 12 cells/);
  assert.match(c.receipts[0].facts,/fw:belowLevel 15/);
  assert.equal((await runClipRaster(ctx(node({below:{level:10}})))).values.filter(v=>!Number.isNaN(v)).length,3,'10 is not below 10');
});

test('a level from a table: its column, chosen or its only column of numbers',async()=>{
  const c=ctx(node({below:{}}),levelsTable([['145','15']]));
  const out=await runClipRaster(c);
  assert.deepEqual(kept(out).slice(0,4),[0,10,null,null]);
  assert.match(c.receipts[0].method,/level_2100/);
});

test('refused by name: a table of several levels, a column with no number, and no level at all',async()=>{
  await assert.rejects(runClipRaster(ctx(node({below:{}}),levelsTable([['145','15'],['394','12']]))),/one level.*2 rows|2 rows.*one level/);
  await assert.rejects(runClipRaster(ctx(node({below:{levelColumn:'level_2100'}}),levelsTable([['145','']]))),/no number/);
  await assert.rejects(runClipRaster(ctx(node({below:{}}))),/level/);
});

test('without a level, the clip is as before; the levels port is never required',async()=>{
  const out=await runClipRaster(ctx(node()));
  assert.deepEqual(kept(out),Array.from(values));
  assert.deepEqual(requiredInputs({id:'x',type:'clip_raster',params:{label:'C',method:'cell-center'}}).map(([p])=>p).sort(),['area','raster']);
  const w=blankWorkflow();w.nodes.push({id:'clip',type:'clip_raster',x:0,y:0,params:{label:'C',method:'cell-center',below:{level:'high'}}});
  assert.throws(()=>validateWorkflow(w),/level/);
});

/** A NUMBER THE RULES COMPUTED IS A COLUMN OF LEVELS (2026-12-10). Rules write a computed value as a key column declared
 *  numeric, with its unit. Leaving out every key, so that an identifier such as psmsl_id is not offered, left out
 *  level_m too: the sea-level example's fifth workflow could not choose it. A key the table declares numeric is offered. */
test('a key declared numeric is a column of levels; an identifier key is not',async()=>{
  const {levelColumnsOf}=await import('../build/contour-levels.js');
  const table={kind:'data-table',keys:['site_id','level_m'],numericKeys:{level_m:'metres'},valueField:'value_mm',unit:'millimetre',rowCount:1,missingValueCount:0,
    rows:[{key:{site_id:'145',level_m:'2.05'},value:1124}]};
  const columns=levelColumnsOf(table);
  assert.ok(columns.includes('level_m'),`level_m offered: ${columns}`);
  assert.ok(!columns.includes('site_id'),'the gauge’s identifier is not');
});

import {clipRaster} from '../build/raster.js';
// PR #42 review: a clip of a clip below a level carried the first clip's level and counts as its own.
test('a clip of a clip below a level does not carry the first one\'s level',async()=>{
  const first=await runClipRaster(ctx(node({below:{level:15}})));
  assert.ok(first.below);
  assert.equal(clipRaster(first,whole,{method:'cell-center'}).below,undefined);
});

import {belowLevelOf} from '../build/raster-workflow.js';
// PR #42 review: the Inspector read the level from the facts with the sentence's full stop: "6 cells below 15. kept".
test('the level is read back from the facts as the number it is, with or without a column after it',async()=>{
  const typed=ctx(node({below:{level:15}}));await runClipRaster(typed);
  assert.equal(belowLevelOf(typed.receipts[0].facts),'15');
  const fromTable=ctx(node({below:{}}),levelsTable([['145','-1.5']]));await runClipRaster(fromTable);
  assert.equal(belowLevelOf(fromTable.receipts[0].facts),'-1.5');
  assert.equal(belowLevelOf('nothing here'),undefined);
});

// PR #42 review: a table connected to levels was read only once Configure had been applied, though the dialog's sentence
// already said the cells below its level were kept; and one record with two columns of numbers counted as two rows.
test('a connected table of levels is read without Configure applied, and one record of several columns is one row',async()=>{
  const c=ctx(node(),levelsTable([['145','15']]));
  assert.deepEqual(kept(await runClipRaster(c)).slice(0,4),[0,10,null,null]);
  const two=declaredWide(wideDataTable({headers:['site','level_2050','level_2100'],rows:[['145','25','15']]},
    {keys:['site'],valueFields:['level_2050','level_2100'],measureKey:'measure',valueField:'value'}),{keys:['site'],measureKey:'measure'});
  assert.deepEqual(kept(await runClipRaster(ctx(node({below:{levelColumn:'level_2100'}}),two))).slice(0,4),[0,10,null,null]);
});
