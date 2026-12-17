/** READING A LEVEL WINDOW AGAIN (PR #61 review). A window read at the file's own level travels as its source, its
 *  window and its digest, like every other kept window, so on another device — or after a reload — it is read again
 *  from the address it came from or from the file chosen again. Three things stood in the way of that, and each is
 *  held here:
 *
 *  - **The window it was read at was not kept.** Only the full-resolution window and which level it was. The window a
 *    level reads is computed from the boundary AT THAT LEVEL, not by dividing the full-resolution window, so it cannot
 *    be derived afterwards without drifting by a cell — and a window off by a cell gives a different digest, which the
 *    re-read refuses as "the source has changed". So the level's own window is recorded and read back.
 *  - **The kept grid was held to be the whole level.** The check read `level.cells` as the cells kept, so a window over
 *    PART of a level — which is the ordinary case, a study area inside a tile — was refused as inconsistent the moment
 *    it was saved. `level.cells` is the level's own grid, which is what a reader is told and what the re-read needs.
 *  - **A level asset was refused before it was read at all.** The guard against reading back a window kept whole asked
 *    `!asset.streamed`, and a level asset has no `streamed`, so the window it was never going to read whole was refused
 *    with the wrong sentence instead of asking for the file.
 *
 *  The sizes are the CHMv2 tile's, measured 2026-12-16 and shared with tests/raster-overviews.test.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseLevelForBoundary,rasterWindow,levelMetadata,levelFactor,bandKey} from '../build/raster.js';
import {validateRasterAsset,levelReadAt,rereadWindow} from '../build/raster-workflow.js';

const CHM=[11186,15411];
const CHM_LEVELS=[[5593,7706],[2797,3853],[1398,1926],[699,963],[350,482],[175,241]];
const CHM_META={width:11186,height:14913,bands:1,crs:'EPSG:4326',rasterType:'PixelIsArea',
  origin:[120.9299898147583,14.679998159408518],resolution:[1.0728836059570275e-5,-1.0728836059570275e-5],
  bounds:[120.9299898147583,14.519999027252146,121.05000257492065,14.679998159408518],
  blockWidth:512,blockHeight:512,bytesPerPixel:1,noData:null,
  sourceProjection:{crs:'EPSG:3857',origin:[13461864.887814654,1652348.7950691904],
    resolution:[1.1943285669558747,-1.1943285669558819],width:11186,height:15411,top:1368274,resampling:'nearest'}};
/** The tile's own ground, which does not fit at full resolution and answers at the first level. */
const wholeTile={type:'Polygon',coordinates:[[[120.93,14.52],[121.05,14.52],[121.05,14.68],[120.93,14.68],[120.93,14.52]]]};
/** A study area inside the tile, so the level's window is PART of the level and not all of it. */
const inside={type:'Polygon',coordinates:[[[120.95,14.55],[121.01,14.55],[121.01,14.61],[120.95,14.61],[120.95,14.55]]]};

/** THE ASSET THE DIALOG SAVES, built the way src/raster-ui.ts builds it: the level chosen from the boundary, the window
 *  read at that level, and the kept copy inspected as a grid of its own in Fieldwork's own crs. `maxCells` forces a
 *  level where the ground alone would fit. */
const levelAsset=(boundary,maxCells=166_400_000)=>{
  const chosen=chooseLevelForBoundary(CHM_META,CHM_LEVELS,boundary,0,maxCells);
  assert.notEqual(chosen.level,null,'this ground should answer at a level, or the fixture proves nothing');
  const at=chosen.metadata,w=chosen.window;
  // What inspectRaster reports of the bytes encodeRaster wrote: the window's own grid, in latitude and longitude.
  const origin=[at.origin[0]+w[0]*at.resolution[0],at.origin[1]+w[1]*at.resolution[1]];
  const [width,height]=[w[2]-w[0],w[3]-w[1]];
  const kept={...at,width,height,origin,resolution:[...at.resolution],sourceProjection:undefined,
    bounds:[origin[0],origin[1]+height*at.resolution[1],origin[0]+width*at.resolution[0],origin[1]]};
  return {filename:'raster-window.tif',mediaType:'image/tiff',sha256:'a'.repeat(64),bytes:width*height+1024,
    metadata:kept,
    level:{index:chosen.level,of:CHM_LEVELS.length,cells:[at.width,at.height],window:[...w],
      cellDegrees:[Math.abs(at.resolution[0]),Math.abs(at.resolution[1])]},
    source:{filename:'chmv2.tif',bytes:23368088,lastModified:0,metadata:CHM_META},
    window:rasterWindow(CHM_META,boundary,0,false)};
};

test('a window over part of a level is a consistent asset, which is the ordinary case',()=>{
  const asset=levelAsset(inside,3_000_000);
  // The fixture is only worth its name if the window really is part of the level and not the whole of it.
  assert.ok(asset.metadata.width<asset.level.cells[0],
    `${asset.metadata.width} kept of ${asset.level.cells[0]} across: the window should be part of the level`);
  validateRasterAsset(asset);
});

test('a whole-level window is a consistent asset too',()=>{
  validateRasterAsset(levelAsset(wholeTile));
});

test('a kept grid that is not the window the level names is refused',()=>{
  const wrong=levelAsset(inside,3_000_000);
  // A window a cell narrower than the copy kept: the two no longer describe one read, and nothing else in the asset is
  // touched, so this is refused by the level's own check and not by the bounds arithmetic ahead of it.
  wrong.level={...wrong.level,window:[wrong.level.window[0],wrong.level.window[1],wrong.level.window[2]-1,wrong.level.window[3]]};
  assert.throws(()=>validateRasterAsset(wrong),/level this window was read at does not describe/);
  const outside=levelAsset(inside,3_000_000);
  outside.level={...outside.level,window:[0,0,outside.level.cells[0]+1,outside.level.cells[1]]};
  assert.throws(()=>validateRasterAsset(outside),/level this window was read at does not describe/);
});

test('the window read again is the level’s own window, at the level’s own grid',()=>{
  const asset=levelAsset(inside,3_000_000);
  const chosen=chooseLevelForBoundary(CHM_META,CHM_LEVELS,inside,0,3_000_000);
  const again=levelReadAt(asset.level,CHM_META);
  assert.equal(again.index,chosen.level,'the level the window was read at');
  assert.deepEqual(again.window,chosen.window,'the window in that level’s own cells');
  // The grid is the level's, by the same code as the first read, so a Mercator file's rows are the lattice's.
  const grid=levelMetadata(CHM_META,asset.level.cells,levelFactor(CHM,asset.level.cells));
  assert.equal(again.metadata.width,grid.width);
  assert.equal(again.metadata.height,grid.height);
  assert.equal(again.metadata.resolution[0],grid.resolution[0]);
  assert.equal(again.metadata.origin[1],grid.origin[1]);
});

test('a level window with no file and no address asks for the file, not for a smaller window',async()=>{
  const asset=levelAsset(wholeTile);
  // The full-resolution window is 166 million cells, past what a tab reads back whole; that is why it was read at a
  // level in the first place, and it is read again at that level, so the whole-window refusal does not apply to it.
  await assert.rejects(()=>rereadWindow(asset),/Choose chmv2\.tif on this device to read the window again\./);
});

test('a window kept whole past today’s limits is still refused as too large',async()=>{
  const whole=levelAsset(wholeTile);
  delete whole.level;
  await assert.rejects(()=>rereadWindow({...whole,window:[0,0,CHM_META.width,CHM_META.height]}),
    /more than a tab reads back/);
});

test('bands carried over a dropped connection are kept per level, not per window alone',()=>{
  // The same window at two levels is two different reads of different ground; one key for both served the bands of the
  // first as the bands of the second.
  assert.notEqual(bandKey('https://example.org/chm.tif',[0,0,10,10],0),
    bandKey('https://example.org/chm.tif',[0,0,10,10],1));
  assert.notEqual(bandKey('https://example.org/chm.tif',[0,0,10,10],null),
    bandKey('https://example.org/chm.tif',[0,0,10,10],0));
  assert.equal(bandKey('https://example.org/chm.tif',[0,0,10,10],null),
    bandKey('https://example.org/chm.tif',[0,0,10,10],null));
});
