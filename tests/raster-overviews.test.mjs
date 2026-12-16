/** A LEVEL CHOSEN FROM THE EXTENT, IN THE FILE'S OWN GRID (experiment 260, the practitioner 2026-12-15: *"We should be
 *  able to adjust the CHMv2 scale according to boundary level"*). The sizes here are measured, not invented: a CHMv2
 *  tile over Manila is 11,186 x 15,411 cells in the file with six stored levels, and GHS-POP 2020 at 3 arc-seconds is
 *  432,002 x 213,822 with five. Both were read on 2026-12-16 and GDAL 3.12.2 agrees on both.
 *
 *  The trap this guards is the one the experiment measured: terrio answers a window given in full-resolution cells at
 *  an overview level with real numbers about the wrong ground, so the window has to be carried into the level's own
 *  cells and nothing will complain if it is not. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseOverview,OVERVIEW_NONE,levelMetadata,levelFactor,overviewSuitsMeasure,chooseLevelForBoundary} from '../build/raster.js';

// The CHMv2 tile, as measured. The heights do not halve cleanly: 15,411 -> 7,706 -> 3,853 -> 1,926 -> 963 -> 482 -> 241.
const CHM=[11186,15411];
const CHM_LEVELS=[[5593,7706],[2797,3853],[1398,1926],[699,963],[350,482],[175,241]];
const whole=([w,h])=>[0,0,w,h];

test('a window a tab can hold is read at full resolution, however many levels the file carries',()=>{
  const choice=chooseOverview(CHM,CHM_LEVELS,[0,0,1000,1000]);
  assert.equal(choice.level,OVERVIEW_NONE);
  assert.deepEqual(choice.window,[0,0,1000,1000]);
  assert.deepEqual(choice.factor,[1,1]);
  assert.equal(choice.cells,1_000_000);
});

test('the whole CHMv2 tile does not fit, so the finest level that does is chosen',()=>{
  // 11,186 x 15,411 is 172,388,046 cells, past the 166,400,000 a window may keep; level 0 is 43,099,658.
  const choice=chooseOverview(CHM,CHM_LEVELS,whole(CHM));
  assert.equal(choice.level,0);
  assert.deepEqual(choice.window,[0,0,5593,7706]);
  assert.equal(choice.cells,5593*7706);
});

test('the two provinces at 223 billion cells reach the file’s coarsest level',()=>{
  // The pair is about 1,343 times what a window keeps, so no level of a CHMv2 tile answers it alone; the coarsest is
  // what there is, and the caller is told the window it asked for is still past the limit at that level.
  const big=[473_000,473_000]; // 223,729,000,000 cells, the order of the practitioner's measurement
  const levels=CHM_LEVELS.map(([w,h])=>[Math.round(w*big[0]/CHM[0]),Math.round(h*big[1]/CHM[1])]);
  const choice=chooseOverview(big,levels,whole(big));
  assert.equal(choice.level,levels.length-1,'the coarsest level the file carries');
  assert.ok(choice.cells>0);
});

test('a window is carried into the level’s own cells, covering at least the ground it asked for',()=>{
  // Level 2 is 1,398 x 1,926 of the file's 11,186 x 15,411: a factor of 8.00 across and 8.00 down, but not exactly.
  const choice=chooseOverview(CHM,CHM_LEVELS,whole(CHM),2_700_000);
  assert.equal(choice.level,2);
  assert.deepEqual(choice.window,[0,0,1398,1926]);
  // A window inside the file lands inside the level, and never outside it.
  const inside=chooseOverview(CHM,CHM_LEVELS,[800,640,1120,880],2_700_000);
  const [x0,y0,x1,y1]=inside.window;
  assert.ok(x0>=0&&y0>=0&&x1<=1398&&y1<=1926,`${inside.window} is outside level 2`);
  // It covers the ground: the level cells it names, scaled back up, take in the file cells asked for.
  const [fx,fy]=inside.factor;
  assert.ok(x0*fx<=800+1e-9&&y0*fy<=640+1e-9,'the level window starts at or before the file window');
  assert.ok(x1*fx>=1120-1e-9&&y1*fy>=880-1e-9,'the level window ends at or after the file window');
});

test('a level window is never empty, however small the ground asked for',()=>{
  // One file cell at the coarsest level is a 64th of a level cell, and a window of no cells reads nothing at all.
  const choice=chooseOverview(CHM,CHM_LEVELS,[5000,5000,5001,5001],1);
  assert.ok(choice.window[2]>choice.window[0]&&choice.window[3]>choice.window[1],`empty window ${choice.window}`);
});

test('a file with no levels is read at full resolution and says so',()=>{
  const choice=chooseOverview(CHM,[],whole(CHM));
  assert.equal(choice.level,OVERVIEW_NONE);
  assert.deepEqual(choice.window,whole(CHM));
});

test('GHS-POP’s five levels are offered, and the finest that fits is taken',()=>{
  const ghs=[432002,213822];
  const levels=[[216001,106911],[108001,53456],[54001,26728],[27001,13364],[13501,6682]];
  const choice=chooseOverview(ghs,levels,whole(ghs));
  // 92,371,531,644 cells full; the levels are 23,093,166,911 / 5,773,221,456 / 1,443,338,728 / 360,881,364 / 90,213,682.
  assert.equal(choice.level,4,'only the coarsest of GHS-POP’s levels is inside 166,400,000');
  assert.equal(choice.cells,13501*6682);
});

/** THE CHMv2 TILE AS FIELDWORK READS IT, measured 2026-12-16: a Web Mercator file of 11,186 x 15,411 cells at 1.194 m,
 *  read onto 11,186 x 14,913 cells of latitude and longitude. GDAL 3.12.2 agrees on the file's own size. */
const CHM_META={width:11186,height:14913,bands:1,crs:'EPSG:4326',rasterType:'PixelIsArea',
  origin:[120.9299898147583,14.679998159408518],resolution:[1.0728836059570275e-5,-1.0728836059570275e-5],
  bounds:[120.9299898147583,14.519999027252146,121.05000257492065,14.679998159408518],
  blockWidth:512,blockHeight:512,bytesPerPixel:1,noData:null,
  sourceProjection:{crs:'EPSG:3857',origin:[13461864.887814654,1652348.7950691904],
    resolution:[1.1943285669558747,-1.1943285669558819],width:11186,height:15411,top:1368274,resampling:'nearest'}};

test('a Mercator level is a Mercator grid of its own, not Fieldwork\u2019s grid halved',()=>{
  const factor=levelFactor(CHM,CHM_LEVELS[0]);
  const level=levelMetadata(CHM_META,CHM_LEVELS[0],factor);
  // The file's level is 5,593 x 7,706; the rows of latitude it reads onto are the lattice's, which is near half of
  // 14,913 and is not 14,913 / 2 -- the point of going through mercatorGrid rather than dividing.
  assert.equal(level.width,5593);
  assert.ok(Math.abs(level.height-14913/2)<4,`${level.height} rows of latitude, expected near ${14913/2}`);
  // Its cells are twice the size and its north edge is the file's.
  assert.ok(Math.abs(level.resolution[0]/CHM_META.resolution[0]-2)<1e-6);
  assert.ok(Math.abs(level.bounds[3]-CHM_META.bounds[3])<2*Math.abs(level.resolution[1]),'the north edge moves by at most a cell');
  assert.equal(level.sourceProjection.width,5593);
  assert.equal(level.sourceProjection.height,7706);
});

test('a level of a plain latitude and longitude file multiplies its cell size',()=>{
  const plain={...CHM_META,sourceProjection:undefined,width:11186,height:15411};
  const level=levelMetadata(plain,[1398,1926],levelFactor([11186,15411],[1398,1926]));
  assert.equal(level.width,1398);assert.equal(level.height,1926);
  assert.ok(Math.abs(level.resolution[0]/plain.resolution[0]-11186/1398)<1e-9);
  assert.equal(level.origin[0],plain.origin[0]);
});

test('an averaged level may stand for a value and never for a count',()=>{
  assert.equal(overviewSuitsMeasure('value'),true);
  assert.equal(overviewSuitsMeasure(undefined),true);
  // GHS-POP's level 1 turned 2,969,623 people into 742,406 (experiment 260).
  assert.equal(overviewSuitsMeasure('count'),false);
});

/** The tile's own ground as a study area, so the window is computed from a boundary as the dialog computes it. */
const wholeTile={type:'Polygon',coordinates:[[[120.93,14.52],[121.05,14.52],[121.05,14.68],[120.93,14.68],[120.93,14.52]]]};

test('the level is chosen from the window the boundary asks for at each level',()=>{
  // The whole tile is 11,186 x 14,913 = 166,820,418 cells read onto latitude and longitude, past the 166,400,000 a
  // window keeps, so the first level answers instead.
  const chosen=chooseLevelForBoundary(CHM_META,CHM_LEVELS,wholeTile,0);
  assert.equal(chosen.level,0);
  assert.ok(chosen.cells<=166_400_000,`${chosen.cells} cells`);
  assert.equal(chosen.stillOver,false);
  // The window is in the level's own grid, which is the metadata returned beside it.
  assert.ok(chosen.window[2]<=chosen.metadata.width&&chosen.window[3]<=chosen.metadata.height,
    `${chosen.window} is outside ${chosen.metadata.width} x ${chosen.metadata.height}`);
});

test('a smaller ceiling reaches a coarser level, and the cells fall with it',()=>{
  const coarse=chooseLevelForBoundary(CHM_META,CHM_LEVELS,wholeTile,0,3_000_000);
  assert.ok(coarse.level!==null&&coarse.level>=2,`level ${coarse.level}`);
  assert.ok(coarse.cells<=3_000_000,`${coarse.cells} cells`);
  const cell=Math.abs(coarse.metadata.resolution[0])/Math.abs(CHM_META.resolution[0]);
  assert.ok(cell>=8,`the level's cells are ${cell} times the file's, expected at least 8`);
});

test('a ground a tab can hold is read at full resolution even where levels exist',()=>{
  const small={type:'Polygon',coordinates:[[[120.95,14.55],[120.96,14.55],[120.96,14.56],[120.95,14.56],[120.95,14.55]]]};
  const chosen=chooseLevelForBoundary(CHM_META,CHM_LEVELS,small,0);
  assert.equal(chosen.level,OVERVIEW_NONE);
  assert.equal(chosen.metadata.width,CHM_META.width);
});

test('when no level is small enough the coarsest is returned and says it is still over',()=>{
  const chosen=chooseLevelForBoundary(CHM_META,CHM_LEVELS,wholeTile,0,100);
  assert.equal(chosen.stillOver,true);
  assert.equal(chosen.level,CHM_LEVELS.length-1,'the coarsest the file carries');
});

/** THE STEP'S OWN CHECK ON A LEVEL ASSET (src/raster-workflow.ts). A window reduced in blocks keeps the window divided
 *  by its factor, and the check held every asset to that arithmetic; a window read at the file's own level keeps THAT
 *  LEVEL'S grid, which does not follow from dividing the window, so a level asset was refused as inconsistent and the
 *  feature could not round-trip at all. */
const levelAsset=()=>{
  const at=levelMetadata(CHM_META,CHM_LEVELS[0],levelFactor(CHM,CHM_LEVELS[0]));
  return {sha256:'a'.repeat(64),bytes:4096,mediaType:'image/tiff',filename:'raster-window.tif',
    metadata:{...at,bands:1},
    level:{index:0,of:6,cells:[at.width,at.height],window:[0,0,at.width,at.height],
      cellDegrees:[at.resolution[0],Math.abs(at.resolution[1])]},
    source:{filename:'chmv2.tif',bytes:23368088,lastModified:0,metadata:CHM_META},
    window:[0,0,CHM_META.width,CHM_META.height]};
};

test('a window read at the file’s own level is a consistent asset',async()=>{
  const {validateRasterAsset}=await import('../build/raster-workflow.js');
  validateRasterAsset(levelAsset());
});

test('a level that does not describe the grid that was kept is refused',async()=>{
  const {validateRasterAsset}=await import('../build/raster-workflow.js');
  // A LEVEL WHOSE CELLS ARE NOT THE KEPT GRID'S. `cells` is the level's own size, which is larger than the copy kept
  // whenever the window is part of the level, so what ties the two together is the cell size: a level standing at
  // twice the cell size of the grid kept is not the level that grid was read at.
  const wrong=levelAsset();wrong.level={...wrong.level,cellDegrees:[wrong.level.cellDegrees[0]*2,wrong.level.cellDegrees[1]]};
  assert.throws(()=>validateRasterAsset(wrong),/level this window was read at does not describe/);
  // The window the level names is the copy kept, cell for cell (PR #61 review).
  const short=levelAsset();short.level={...short.level,window:[0,0,short.level.window[2]-1,short.level.window[3]]};
  assert.throws(()=>validateRasterAsset(short),/level this window was read at does not describe/);
  const impossible=levelAsset();impossible.level={...impossible.level,index:6,of:6};
  assert.throws(()=>validateRasterAsset(impossible),/level this window was read at does not describe/);
});

test('a level asset is treated as reduced, so a run reads the source again',async()=>{
  const {keptIsReduced}=await import('../build/raster-workflow.js');
  assert.equal(keptIsReduced(levelAsset()),true);
  assert.equal(keptIsReduced({streamed:{factor:6,how:'mean'}}),true);
  assert.equal(keptIsReduced({}),false);
  assert.equal(keptIsReduced(undefined),false);
});
