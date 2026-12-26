/** CHOOSING THE LEVEL A RASTER IS READ AT, from the extent it is asked for (experiment 260; the practitioner,
 *  2026-12-15: *"We should be able to adjust the CHMv2 scale according to boundary level"*).
 *
 *  A GeoTIFF often carries its own reduced copies -- overview levels, stored in the file by whoever made it. A CHMv2
 *  tile carries six, 1/2 down to 1/64; GHS-POP carries five. Reading one costs what that level costs; reducing the
 *  full cells ourselves costs decoding every one of them, which was measured at 68 to over 870 times more.
 *
 *  TWO THINGS THIS MODULE EXISTS TO GET RIGHT, both measured on 2026-12-16:
 *
 *  - **A level's window is in that level's own cells.** terrio answers a window given in full-resolution cells at an
 *    overview level with real numbers about the wrong ground, and nothing refuses it. So a window is carried here, and
 *    carried outwards, so the cells read cover at least the ground asked for.
 *  - **A level is in the file's grid, not Fieldwork's.** A Web Mercator file's levels halve its own rows: a CHMv2 tile
 *    is 11,186 x 15,411 in the file and 11,186 x 14,913 read onto latitude and longitude, and the levels halve 15,411.
 *    Every size and window here is the file's, which is why the factors are not exactly powers of two.
 *
 *  Nothing here decides whether a level may be read at all: an averaged level is not a count, so a count keeps the
 *  block sum (experiment 260, where GHS-POP's level 1 turned 2,969,623 people into 742,406). That is the caller's
 *  decision, from the measure, and `overviewSuitsMeasure` states it. */
import {MAX_RASTER_CELLS} from './raster-limits.js';
import {mercatorGrid} from './web-mercator.js';
import {metresNorth} from './earth.js';
import {utmFromEPSGCode} from './metric-crs.js';
// The type only, erased at compile time, so this is not a cycle at run time.
import type {RasterMetadata} from './raster.js';

/** Read at full resolution: the file's own cells, no level. */
export const OVERVIEW_NONE=null;
export type OverviewLevel=number|typeof OVERVIEW_NONE;

export interface OverviewChoice{
  /** The level terrio reads, or OVERVIEW_NONE for the file's own cells. */
  level:OverviewLevel;
  /** That level's size in the file's grid, or the file's own size at full resolution. */
  size:readonly [number,number];
  /** How many of the file's cells one of this level's cells spans, across and down. Rarely exactly a power of two. */
  factor:readonly [number,number];
  /** The window in this level's own cells, covering at least the ground the window asked for. */
  window:[number,number,number,number];
  /** The cells that window holds. */
  cells:number;
  /** True when even the coarsest level the file carries is past what a window may keep. */
  stillOver:boolean;
}

/** The level a window should be read at: the FINEST level whose window a tab can hold, or the file's own cells when
 *  they already fit. When no level is small enough the coarsest is returned with `stillOver`, because the coarsest the
 *  file carries is all there is and the caller has to say so rather than pretend. */
export function chooseOverview(fileSize:readonly [number,number],overviews:readonly (readonly [number,number])[],
    window:readonly [number,number,number,number],maxCells=MAX_RASTER_CELLS):OverviewChoice{
  const full=at(fileSize,fileSize,window,OVERVIEW_NONE);
  if(full.cells<=maxCells||!overviews.length)return {...full,stillOver:full.cells>maxCells};
  // Finest first, so the first that fits is the most detail a tab can hold.
  const ordered=overviews.map((size,level)=>({size,level}))
    .sort((a,b)=>b.size[0]*b.size[1]-a.size[0]*a.size[1]);
  for(const {size,level} of ordered){
    const choice=at(fileSize,size,window,level);
    if(choice.cells<=maxCells)return {...choice,stillOver:false};
  }
  const coarsest=ordered[ordered.length-1]!;
  const choice=at(fileSize,coarsest.size,window,coarsest.level);
  return {...choice,stillOver:true};
}

/** One level's reading of a window, with the window carried into that level's cells. */
function at(fileSize:readonly [number,number],size:readonly [number,number],
    window:readonly [number,number,number,number],level:OverviewLevel){
  const [fw,fh]=fileSize,[ow,oh]=size;
  const factor:[number,number]=[fw/ow,fh/oh];
  // OUTWARDS, so the cells read take in at least the ground asked for: the start floors, the end ceilings.
  const x0=clamp(Math.floor(window[0]/factor[0]),0,ow-1),y0=clamp(Math.floor(window[1]/factor[1]),0,oh-1);
  const x1=clamp(Math.ceil(window[2]/factor[0]),x0+1,ow),y1=clamp(Math.ceil(window[3]/factor[1]),y0+1,oh);
  return {level,size,factor,window:[x0,y0,x1,y1] as [number,number,number,number],cells:(x1-x0)*(y1-y0)};
}
const clamp=(value:number,low:number,high:number)=>Math.min(high,Math.max(low,value));

/** WHETHER A FILE'S OWN LEVEL MAY STAND FOR THIS MEASURE. A level is the producer's average of the cells under it, and
 *  an average is not a count: read as counts, GHS-POP's level 1 lost three quarters of Manila's people and its level 5
 *  would lose 4,095 of every 4,096 (experiment 260). A count keeps Fieldwork's own block sum, which reads the real
 *  cells; everything else takes the level. */
export const overviewSuitsMeasure=(kind:'count'|'value'|undefined):boolean=>kind!=='count';

/** THE CELL SIZE A LEVEL READS AT, for the dialog, the step and the receipt: the file's own cell size times the level's
 *  factor, in the file's units. */
export const overviewCellSize=(resolution:readonly [number,number],factor:readonly [number,number]):[number,number]=>
  [Math.abs(resolution[0])*factor[0],Math.abs(resolution[1])*factor[1]];

/** THE GRID ONE LEVEL IS READ ONTO, as metadata of its own.
 *
 *  Nothing here divides Fieldwork's grid: a Web Mercator file's level is a Mercator grid of its own, and
 *  `mercatorGrid` says which rows of latitude it reads onto, by the same rule and the same code as the full-resolution
 *  read. That matters because the factors are not exactly powers of two -- a CHMv2 tile is 15,411 rows in the file and
 *  14,913 of latitude, and its first level is 7,706 in the file -- so halving either number would place the cells
 *  somewhere they are not (experiment 260).
 *
 *  With this in hand a window over a study area is computed from the boundary at the level, by `rasterWindow` on the
 *  metadata returned here, rather than carried across from another grid. */
export function levelMetadata(metadata:RasterMetadata,size:readonly [number,number],factor:readonly [number,number]):RasterMetadata{
  const [ow,oh]=size,[fx,fy]=factor,projection=metadata.sourceProjection;
  if(projection){
    const grid=mercatorGrid(projection.origin,[projection.resolution[0]*fx,projection.resolution[1]*fy],ow,oh);
    return {...metadata,width:grid.width,height:grid.height,origin:grid.origin,resolution:grid.resolution,
      sourceProjection:grid.source,
      bounds:[grid.origin[0],grid.origin[1]+grid.height*grid.resolution[1],grid.origin[0]+grid.width*grid.resolution[0],grid.origin[1]]};
  }
  const resolution:[number,number]=[metadata.resolution[0]*fx,metadata.resolution[1]*fy];
  const origin:[number,number]=[metadata.origin[0],metadata.origin[1]];
  return {...metadata,width:ow,height:oh,origin,resolution,
    bounds:[origin[0],origin[1]+oh*resolution[1],origin[0]+ow*resolution[0],origin[1]]};
}

/** The factor one level stands at, from the file's own size. Not assumed to be a power of two, because it is not. */
export const levelFactor=(fileSize:readonly [number,number],size:readonly [number,number]):[number,number]=>
  [fileSize[0]/size[0],fileSize[1]/size[1]];

/** A CELL SIZE SAID IN GROUND UNITS, for the dialog, the step and the receipt. A cell is in degrees of latitude and
 *  longitude; what a reader wants is metres, so this says the north-south size, which does not depend on longitude. To
 *  two significant figures, because the third would claim a precision the cell does not have. */
export function cellSaid(size:number,latitude=0,crs?:string):string{
  // A UTM GRID'S CELL IS ALREADY METRES (gis-2); a cell in degrees is measured where it lies.
  const code=/^EPSG:(\d+)$/.exec(crs??'')?.[1];
  const metres=Math.abs(size)*(code&&utmFromEPSGCode(Number(code))?1:metresNorth(latitude));
  // TWO FIGURES, WRITTEN OUT: toPrecision alone wrote 110 m as "1.1e+2 m" (found 2026-12-25).
  const two=(v:number)=>Number(v.toPrecision(2)).toLocaleString('en');
  if(metres>=1000)return `${two(metres/1000)} km`;
  if(metres>=1)return `${two(metres)} m`;
  return `${two(metres*100)} cm`;
}
