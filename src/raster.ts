import {metresEast,metresNorth} from './earth.js';
import {pictureOrValues} from './geotiff-picture.js';
import {TiffHeader} from './tiff-header.js';
import {openRaster,readCells,type TerrioDataset} from './terrio.js';
import {mercatorGrid,readMercatorWindow,type MercatorSource} from './web-mercator.js';
/** A GEOTIFF FROM THIS DEVICE OR AT A URL (experiment 198). A URL is read by HTTP range: only the header and the window's
 *  blocks are fetched, so a published grid of tens of megabytes yields a window of a few kilobytes. */
/** A GeoTIFF read from a file, a URL, or bytes already in memory. Bytes in memory are read in place: a 1 GB window kept on
 *  this device, read back through a Blob, failed in the browser's FileReader (2026-11-13, GHS-POP over Botswana). */
export type RasterSource=Blob|string|ArrayBuffer;
/** THE CELLS OF A WINDOW FIELDWORK WROTE, read in place: uncompressed, little-endian, one band, its strips one after
 *  another from an offset aligned to 8 bytes, no data already NaN (see writeGeoTiff). Undefined for any other layout, which
 *  is then read the ordinary way. */
export async function keptCells(buffer:ArrayBuffer,metadata:RasterMetadata):Promise<RasterValues|undefined>{
  {const header=await TiffHeader.open(buffer),stored=await header.value('StripOffsets');
    const offsets=typeof stored==='number'?[stored]:Array.isArray(stored)?stored:[],compression=header.compression;
    const bytes=metadata.bytesPerPixel,cells=metadata.width*metadata.height,first=offsets[0];
    if(compression!==1||first===undefined||(bytes!==4&&bytes!==8)||first%bytes!==0||first+cells*bytes>buffer.byteLength)return undefined;
    const rowBytes=metadata.width*bytes,rowsPerStrip=offsets.length>1?(offsets[1]!-first)/rowBytes:metadata.height;
    if(!offsets.every((o,i)=>o===first+i*rowsPerStrip*rowBytes))return undefined;
    return bytes===8?new Float64Array(buffer,first,cells):new Float32Array(buffer,first,cells);
  }
}
import type {Boundary,Bounds} from './types.js';
import {geometryBounds} from './study-area.js';
import {rasterCellPredicate,validateClipOptions} from './raster-mask.js';
import type {RasterClipOptions,RasterMaskMethod} from './raster-mask.js';
export {validateClipOptions};

/** THE WINDOW A STUDY AREA MAY TAKE OUT OF A RASTER, in cells.
 *
 *  262,144 -- a 512 by 512 window -- until 2026-10-22, carrying no evidence, no stated basis and
 *  no lift test, because src/raster.ts was not in the caps ledger's watched files. The
 *  practitioner met it the way they met the download clocks: by being refused. *"Is that another
 *  cap?"* It was.
 *
 *  Measured that day in a Chromium tab against WorldPop Botswana 2025 at 100 m, a real
 *  11,248 x 10,953 LZW GeoTIFF: a 512 window read in 77 ms, 14.4M cells in 1,217 ms, 36M in
 *  2,625 ms, and the whole 123.2M-cell raster in 8,382 ms with every value touched and held.
 *  Nothing degraded and nothing failed at any size the file could offer. The old number was
 *  about four hundred and seventy times below what a browser does comfortably.
 *
 *  16,777,216 from then until 2026-11-12, when the costs beyond the read were measured on the same file: kept, stored,
 *  packaged, clipped and drawn whole. Two obstacles fell on the way, the GeoTIFF library's 32-second writer and IndexedDB's
 *  133 MB value, and the cap became the country. See src/raster-limits.ts and widgets/caps.json. */
export {MAX_RASTER_CELLS,MAX_DECODE_BYTES,rasterFileByteLimit} from './raster-limits.js';
export {chooseOverview,overviewSuitsMeasure,overviewCellSize,levelMetadata,levelFactor,cellSaid,OVERVIEW_NONE,type OverviewChoice,type OverviewLevel} from './raster-overviews.js';
import {levelMetadata,levelFactor,OVERVIEW_NONE,type OverviewLevel} from './raster-overviews.js';
import {MAX_RASTER_CELLS,MAX_DECODE_BYTES} from './raster-limits.js';
import {boundaryInGrid,geoKeysFor,gridProjection,utmOfCRS,type RasterCRS} from './raster-crs.js';
export interface RasterMetadata {width:number;height:number;bands:number;bounds:Bounds;origin:[number,number];resolution:[number,number];crs:RasterCRS;rasterType:'PixelIsArea';
  /** The source's registration where its values sit at grid nodes, as a geoid grid's do. `origin` and `bounds` are
   *  then the cell corners around those nodes, half a cell out, and the window kept is written as area cells. */
  sourceRegistration?:'PixelIsPoint';
  /** A FILE IN WEB MERCATOR (0.20.0): the grid above is the one its cells are read onto, and this is the file's own; see
   *  src/web-mercator.ts. */
  sourceProjection?:MercatorSource;noData:number|string|null;bits:number;sampleFormat:number;compression:number;blockWidth:number;blockHeight:number;bytesPerPixel:number;geoKeys:Record<string,unknown>;gdal:Record<string,unknown>|null;band:Record<string,unknown>|null;description:string}
export interface RasterAsset {
  /** A WINDOW PAST WHAT A TAB HOLDS (2026-11-19): what is kept is a copy reduced by `factor` in each direction, summed
   *  (a count) or averaged (a value); `window` is still the full window in the source, which Sample raster reads in strips. */
  streamed?:{factor:number;how:'sum'|'mean'};
  /** A WINDOW READ AT ONE OF THE FILE'S OWN LEVELS (Raster input 0.21.0, experiment 260): `index` is the level terrio
   *  read, counted from 0 and said as `index + 1` of `of`, and `cells` and `cellDegrees` are THAT LEVEL'S OWN grid as
   *  the file holds it -- not the cells kept, which are the extent of `window` below.
   *  Present instead of `streamed` -- a level is read whole into the window, not reduced by Fieldwork, and Sample a
   *  raster reads the source's full cells in strips either way.
   *
   *  `window` is the window read, in that level's own cells. It is kept because it cannot be derived afterwards: a
   *  level's window is computed from the boundary at the level (`chooseLevelForBoundary`), and carrying the
   *  full-resolution window across instead lands a cell away, which reads different ground and so a different digest. */
  level?:{index:number;of:number;cells:[number,number];window:[number,number,number,number];cellDegrees:[number,number]};
  sha256:string;bytes:number;mediaType:'image/tiff';filename:string;provenance?:import('./raster-provenance.js').RasterProvenance;metadata:RasterMetadata;source:{filename:string;bytes:number;lastModified:number;metadata:RasterMetadata;
  /** Where it was read from, when it was read at a URL rather than chosen from this device. */
  url?:string;
  /** THE SOURCE FILE'S DIGEST, for a GeoTIFF chosen from this device (experiment 209): the file is checked against it
   *  before its window is read again on another device. */
  sha256?:string;
  /** SEVERAL FILES LAID SIDE BY SIDE (Raster input 0.19.0): each file the window was read from, with its digest; `metadata`
   *  is then the files as one source, and `window` a window of it. */
  files?:{filename:string;bytes:number;lastModified:number;sha256:string}[];
  /** Cells two of those files gave different values; the later file's is kept. */
  differingCells?:number};window:[number,number,number,number]}
/** A RASTER'S CELLS, compact (2026-11-13): 4 or 8 bytes a cell at the source's own precision, NaN where a cell has no data.
 *  Held as an array of numbers and nulls, three national windows at 100 m (Botswana, 123 million cells each) stalled a run in
 *  the tab; a typed array holds each in a third of the memory. */
export type RasterValues=Float32Array|Float64Array;
/** The cells of a window, no data as NaN, in an array as wide as the source needs: 8 bytes where it holds 8, or integers
 *  of 32 bits that a 4-byte float would round. */
const wideValues=(metadata:Pick<RasterMetadata,'bytesPerPixel'|'sampleFormat'|'bits'>)=>metadata.bytesPerPixel>4||(metadata.sampleFormat!==3&&metadata.bits>=32);
const emptyValues=(n:number,metadata:Pick<RasterMetadata,'bytesPerPixel'|'sampleFormat'|'bits'>):RasterValues=>wideValues(metadata)?new Float64Array(n):new Float32Array(n);
/** `raw` converted into `out` from `at`: no data is NaN. */
function fillValues(out:RasterValues,raw:ArrayLike<number>,at:number,metadata:Pick<RasterMetadata,'noData'>):void{
  const noData=typeof metadata.noData==='number'?metadata.noData:undefined;
  for(let i=0;i<raw.length;i++){const v=raw[i]!;out[at+i]=Number.isFinite(v)&&v!==noData?v:NaN;}
}
export function rasterValues(raw:ArrayLike<number>,metadata:Pick<RasterMetadata,'noData'|'bytesPerPixel'|'sampleFormat'|'bits'>):RasterValues{
  const out=emptyValues(raw.length,metadata);fillValues(out,raw,0,metadata);return out;
}
export interface RasterGrid {metadata:RasterMetadata;values:RasterValues;asset:RasterAsset;boundary?:Boundary;mask?:{method:RasterMaskMethod;marginPixels?:number;inside:number;valid:number;outside:number};
  /** Clip raster's cells below a level (2026-12-10): the level, the cells kept, of those with a value inside the boundary. */
  below?:{level:number;kept:number;valid:number;column?:string}}
function check(value:unknown,message:string):asserts value{if(!value)throw new Error(message);}
export async function inspectRaster(blob:RasterSource):Promise<RasterMetadata>{
  // FIELDWORK'S OWN CHECKS, ON THE HEADER, before terrio reads a cell (experiment 221).
  const h=await TiffHeader.open(blob),keys=h.geoKeys;
  // A PICTURE IS NAMED AND SENT ON (TODO 35): a scanned map's colour bands are ink, not values to measure.
  const kind=pictureOrValues({samplesPerPixel:h.samplesPerPixel,bitsPerSample:h.bitsPerSample,photometric:h.photometric,sampleFormat:h.sampleFormat});
  check(kind.kind==='values',`This GeoTIFF holds ${kind.said}. Add it with Georeferenced map image, which draws it as ground under a map; Raster input measures values.`);
  check(h.samplesPerPixel===1,'Choose a single-band GeoTIFF. Multi-band selection is not implemented yet.');
  // WEB MERCATOR IS READ ONTO LATITUDE AND LONGITUDE (0.20.0, 2026-12-15): CHMv2 is published in it. Any other is refused.
  const mercator=keys.GTModelTypeGeoKey===1&&keys.ProjectedCSTypeGeoKey===3857;
  // WGS84 UTM IS READ IN ITS OWN GRID (gis-2, 2026-12-25): Sentinel-2, Landsat, drone and flood rasters, never resampled.
  // What meets the raster is brought into its grid (src/raster-crs.ts).
  const utmCRS:RasterCRS|undefined=keys.GTModelTypeGeoKey===1&&utmOfCRS(`EPSG:${Number(keys.ProjectedCSTypeGeoKey)}`)
    ?`EPSG:${Number(keys.ProjectedCSTypeGeoKey)}`:undefined;
  check(mercator||utmCRS||keys.GeographicTypeGeoKey===4326&&keys.GTModelTypeGeoKey===2,
    'Raster input reads a GeoTIFF in WGS84 (EPSG:4326), WGS84 UTM (EPSG:32601 to 32660 and 32701 to 32760) or Web Mercator (EPSG:3857). This one is in another coordinate system: reproject it to one of these first.');
  check(keys.GTRasterTypeGeoKey===1||keys.GTRasterTypeGeoKey===2,
    'This GeoTIFF does not say whether its tie point is a cell centre or a cell corner, so its cells cannot be placed on the ground.');
  // WHAT THE FILE DOES NOT SAY IS SAID FIRST (PR #60 review, 2026-12-16): a Mercator GeoTIFF with no
  // GTRasterTypeGeoKey was told it places its values at grid nodes, which it never said.
  check(!mercator||keys.GTRasterTypeGeoKey===1,'This Web Mercator GeoTIFF places its values at grid nodes, which Raster input does not read in Web Mercator.');
  /** A COVERAGE PLACED BY A MATRIX IS STILL NORTH-UP, where the matrix only scales and shifts (2026-11-24).
   *
   *  A GeoTIFF states where its cells sit either as a pixel scale with a tie point, or as one 4×4
   *  `ModelTransformation`. Until today this refused the second outright, and said "Use a north-up GeoTIFF without a
   *  rotated transform" — which named a rotation that in the usual case is not there. GeoServer's WCS writes the
   *  matrix form, so **every raster window pulled from a WCS was refused**, and the message sent the practitioner
   *  looking for a rotation in a file that has none. Found pulling the Malaria Atlas Project's friction surface for
   *  the Nigeria microplanning example: its matrix is a pure scale and translation, every rotation and shear term
   *  exactly zero, and `TiffHeader` already reads the same origin and resolution off it that it reads off the other
   *  two tags.
   *
   *  What makes a matrix unreadable here is the cross terms. With m[1] or m[4] non-zero the grid is turned or
   *  sheared on the ground, a cell is no longer a rectangle in longitude and latitude, and every window, clip and
   *  sample in this prototype — all of which index cells by arithmetic on origin and resolution — would be wrong
   *  without saying so. That is the file this must still refuse, and now it is refused for the reason it is unfit
   *  rather than for carrying the tag.
   *
   *  The tolerance is relative to the cell size: a cross term below a billionth of it cannot move a cell by a
   *  millimetre across any grid this prototype accepts, and reprojection arithmetic leaves dust of that order. */
  const transform=h.has('ModelTransformation')?await h.value('ModelTransformation'):undefined;
  if(transform!==undefined){
    const m=Array.isArray(transform)?transform:[transform as number];
    check(m.length>=8,'This GeoTIFF’s placement matrix is too short to say where its cells sit.');
    const dust=Math.max(Math.abs(m[0]??0),Math.abs(m[5]??0))*1e-9;
    check([m[1],m[2],m[4],m[6]].every(v=>Math.abs(v??0)<=dust),
      'This GeoTIFF is turned or sheared on the ground, so its cells are not rectangles in longitude and latitude. '
      +'Reproject it to a north-up EPSG:4326 grid first.');
  }
  // A POINT-REGISTERED GRID's tie point is its first node; the cell around that node starts half a cell out. Read as
  // cells, its corners are shifted by half a cell, and that is recorded, not hidden (experiment 198).
  const point=keys.GTRasterTypeGeoKey===2;
  const tie=h.origin,nodata=h.gdalNoData,width=h.width;
  const read=mercator?mercatorGrid(tie,h.resolution,width,h.height):undefined;
  const resolution=read?read.resolution:h.resolution,height=read?read.height:h.height;
  const origin=read?read.origin:point?[tie[0]-resolution[0]/2,tie[1]-resolution[1]/2]:tie;
  const bounds=[origin[0],origin[1]+height*resolution[1],origin[0]+width*resolution[0],origin[1]];
  // Half a cell beyond the world's edge is a point grid's outer cells, not an error; and a global grid may carry a cell
  // more at the edges, as GHS-POP R2023A's does: 432,002 columns of 3 arc-seconds, from 180.0004° W to 180.0012° E
  // (2026-11-13: refused, reading Rwanda's window from JRC's copy). Two cells beyond the edge are allowed; more is refused.
  const slack=Math.max(resolution[0],-resolution[1])*2+1e-9;
  // A UTM GRID IN METRES: its eastings and northings where a zone's can be, with room for a tile that runs into the next.
  const placed=utmCRS?bounds[0]>=-1e6&&bounds[2]<=2e6&&bounds[1]>=-1e6&&bounds[3]<=11e6
    :bounds[0]>=-180-slack&&bounds[2]<=180+slack&&bounds[1]>=-90-slack&&bounds[3]<=90+slack;
  check(origin.slice(0,2).every(Number.isFinite)&&resolution[0]>0&&resolution[1]<0&&bounds.every(Number.isFinite)&&placed,'Unsupported raster coordinates or resolution.');
  check([1,2,3].includes(h.sampleFormat)&&[8,16,32,64].includes(h.bitsPerSample)&&(h.bitsPerSample!==64||h.sampleFormat===3),'Unsupported raster sample type.');
  const result:RasterMetadata={width,height,bands:1,bounds:bounds as Bounds,origin:[origin[0]!,origin[1]!],resolution:[resolution[0],resolution[1]],crs:utmCRS??'EPSG:4326',rasterType:'PixelIsArea',...(point?{sourceRegistration:'PixelIsPoint' as const}:{}),...(read?{sourceProjection:read.source}:{}),noData:nodata===null?null:Number.isFinite(nodata)?nodata:'NaN',bits:h.bitsPerSample,sampleFormat:h.sampleFormat,compression:h.compression,blockWidth:h.blockWidth,blockHeight:h.blockHeight,bytesPerPixel:h.bytesPerPixel,geoKeys:JSON.parse(JSON.stringify(keys)),gdal:h.gdalMetadata(),band:h.gdalMetadata(0),description:h.description};
  check(JSON.stringify(result).length<=65536,'Raster metadata exceeds the 64 KB prototype limit.');return result;
}
/** A WINDOW'S EDGES IN WHOLE CELLS, past the drift of floating point (Gemini's review of PR #45, 2026-12-13): (120.3 −
 *  120) × 3600 is 1079.9999999999898, so a plain floor took column 1079, outside the area, on one-arcsecond tiles. A
 *  billionth of a cell either way is read as the edge, as rasterio's window is rounded in the lab (check 68). */
const CELL_DRIFT=1e-9;
export const cellFloor=(cells:number)=>Math.floor(cells+CELL_DRIFT),cellCeil=(cells:number)=>Math.ceil(cells-CELL_DRIFT);
export function rasterWindow(metadata:RasterMetadata,boundary:Boundary,paddingPixels=0,limits=true):[number,number,number,number]{
  check(Number.isFinite(paddingPixels)&&paddingPixels>=0&&paddingPixels<=1.000000002,'Raster padding must be between 0 and 1 pixel.');
  const b=geometryBounds(boundaryInGrid(boundary,metadata)),px=paddingPixels*metadata.resolution[0],py=paddingPixels*-metadata.resolution[1];
  const [west,south,east,north]=[b[0]-px,b[1]-py,b[2]+px,b[3]+py],[left,bottom,right,top]=metadata.bounds,tolerance=1e-9;
  // A STUDY AREA REACHING PAST THE RASTER IS SAID, NOT REFUSED (the practitioner, 2026-11-12: Botswana's provinces from
  // geoBoundaries against WorldPop's file for Botswana, two outlines of one country that differ at the border). The
  // window is the part the raster covers; `rasterOverhang` says how far past which edge. No overlap at all still stops.
  void tolerance;
  check(east>left&&west<right&&north>bottom&&south<top,'The study area and this raster do not overlap: check that the file covers the area.');
  const [x,y]=metadata.origin,[dx,dy]=metadata.resolution;
  const window:[number,number,number,number]=[Math.max(0,cellFloor((west-x)/dx)),Math.max(0,cellFloor((north-y)/dy)),Math.min(metadata.width,cellCeil((east-x)/dx)),Math.min(metadata.height,cellCeil((south-y)/dy))];
  const width=window[2]-window[0],height=window[3]-window[1];check(width>0&&height>0,'Study area does not intersect any raster cells.');if(limits)check(width*height<=MAX_RASTER_CELLS,`This window is ${(width*height).toLocaleString('en')} cells, past the ${MAX_RASTER_CELLS.toLocaleString('en')} a step keeps. Use a smaller study area.`);
  const blocksX=Math.floor((window[2]-1)/metadata.blockWidth)-Math.floor(window[0]/metadata.blockWidth)+1,blocksY=Math.floor((window[3]-1)/metadata.blockHeight)-Math.floor(window[1]/metadata.blockHeight)+1;
  if(limits)check(blocksX*blocksY*metadata.blockWidth*metadata.blockHeight*metadata.bytesPerPixel<=MAX_DECODE_BYTES,`The parts of this raster under the study area come to more than ${(MAX_DECODE_BYTES/1e9).toFixed(1)} GB to decode. Use a smaller study area.`);return window;
}
/** WHETHER A WINDOW IS PAST WHAT A TAB HOLDS AT ONCE: its cells past MAX_RASTER_CELLS, or its blocks past MAX_DECODE_BYTES.
 *  Such a window is streamed (src/raster-stream.ts): a reduced copy is kept, and the full cells read again in strips. */
export function overWindowLimit(metadata:RasterMetadata,window:readonly [number,number,number,number]):boolean{
  const width=window[2]-window[0],height=window[3]-window[1];
  const blocksX=Math.floor((window[2]-1)/metadata.blockWidth)-Math.floor(window[0]/metadata.blockWidth)+1,blocksY=Math.floor((window[3]-1)/metadata.blockHeight)-Math.floor(window[1]/metadata.blockHeight)+1;
  return width*height>MAX_RASTER_CELLS||blocksX*blocksY*metadata.blockWidth*metadata.blockHeight*metadata.bytesPerPixel>MAX_DECODE_BYTES;
}
/** THE LEVELS A FILE CARRIES, in its own grid, finest first, as terrio reports them; empty when it carries none. */
export async function rasterOverviews(blob:RasterSource):Promise<[number,number][]>{
  const dataset=await openRaster(blob);
  try{return (dataset as unknown as {overviews?:[number,number][]}).overviews??[];}
  finally{try{dataset.free();}catch{/* already gone */}}
}
/** THE LEVEL A STUDY AREA IS READ AT, chosen from the window the boundary asks for AT EACH LEVEL rather than from a
 *  window carried across grids (experiment 260). The finest level whose window a tab can hold wins; the file's own
 *  cells when they already fit; and when even the coarsest level is past the limit, the coarsest with `stillOver` set,
 *  because that is all the file carries and a caller has to say so rather than pretend.
 *
 *  `overviews` are the file's levels as terrio reports them, in the file's own grid, finest first. */
export function chooseLevelForBoundary(metadata:RasterMetadata,overviews:readonly (readonly [number,number])[],
    boundary:Boundary,padding:number,maxCells=MAX_RASTER_CELLS):
    {level:OverviewLevel;metadata:RasterMetadata;window:[number,number,number,number];cells:number;stillOver:boolean}{
  const fileSize:[number,number]=metadata.sourceProjection
    ?[metadata.sourceProjection.width,metadata.sourceProjection.height]:[metadata.width,metadata.height];
  const at=(level:OverviewLevel,grid:RasterMetadata)=>{
    const window=rasterWindow(grid,boundary,padding,false);
    return {level,metadata:grid,window,cells:(window[2]-window[0])*(window[3]-window[1]),stillOver:false};
  };
  const full=at(OVERVIEW_NONE,metadata);
  if(full.cells<=maxCells||!overviews.length)return {...full,stillOver:full.cells>maxCells};
  const finestFirst=overviews.map((size,level)=>({size,level}))
    .sort((a,b)=>b.size[0]*b.size[1]-a.size[0]*a.size[1]);
  let coarsest=full;
  for(const {size,level} of finestFirst){
    // A LEVEL THAT DOES NOT INTERSECT is not a level to read: rasterWindow throws there, and the next is tried.
    let tried;try{tried=at(level,levelMetadata(metadata,size,levelFactor(fileSize,size)));}catch{continue;}
    if(tried.cells<=maxCells)return tried;
    coarsest=tried;
  }
  return {...coarsest,stillOver:true};
}
/** A STREAMED RASTER'S KEPT COPY, about this many cells: DR Congo's 519 million at 100 m, in blocks of 10 by 10. */
export const REDUCED_CELLS=5_300_000;
export const reductionFactor=(width:number,height:number)=>Math.max(2,Math.ceil(Math.sqrt(width*height/REDUCED_CELLS)));
/** A SOURCE READ A STRIP AT A TIME by terrio, a remote one retried as `readRasterWindow` retries. */
/** `metadata`, for a file in Web Mercator, says how its rows are read onto latitude and longitude. */
export async function openStripReader(blob:RasterSource,retryMs=RETRY_MS,metadata?:Pick<RasterMetadata,'sourceProjection'>):Promise<{read:(window:[number,number,number,number])=>Promise<ArrayLike<number>>;free:()=>void}>{
  let dataset:TerrioDataset=await openRaster(blob),stale=false;
  const remote=typeof blob==='string';
  return {read:async window=>{
      for(let attempt=1;;attempt++){
        try{
          if(stale){try{dataset.free();}catch{/* already gone */}dataset=await openRaster(blob);stale=false;}
          return await cellsOf(dataset,metadata,window);
        }catch(error){
          if(!remote||attempt>=RETRIES)throw error;
          stale=true;await new Promise(resolve=>setTimeout(resolve,retryMs*2**(attempt-1)));
        }
      }},
    free:()=>{try{dataset.free();}catch{/* already gone */}}};
}
/** A WINDOW REDUCED BY `factor` IN EACH DIRECTION, read in strips: each cell of the copy the sum of a block's cells with a
 *  value (a count) or their mean (a value), NaN where none has one. */
export async function reduceWindow(blob:RasterSource,metadata:RasterMetadata,window:[number,number,number,number],factor:number,
    how:'sum'|'mean',onProgress?:(rows:number,of:number)=>void):Promise<{metadata:RasterMetadata;values:RasterValues}>{
  const width=window[2]-window[0],height=window[3]-window[1],rw=Math.ceil(width/factor),rh=Math.ceil(height/factor);
  const sums=new Float64Array(rw*rh),counts=new Uint32Array(rw*rh);
  const noData=typeof metadata.noData==='number'?metadata.noData:metadata.noData===null?undefined:Number(metadata.noData);
  const strip=factor*Math.max(1,Math.floor(64e6/(Math.max(1,width)*8*factor)));
  const reader=await openStripReader(blob,RETRY_MS,metadata);
  try{
    for(let top=0;top<height;top+=strip){
      const rows=Math.min(strip,height-top);
      const raw=await reader.read([window[0],window[1]+top,window[2],window[1]+top+rows]);
      for(let r=0;r<rows;r++){
        const base=Math.floor((top+r)/factor)*rw,at=r*width;
        for(let c=0;c<width;c++){
          const v=raw[at+c]!;
          if(!Number.isFinite(v)||v===noData)continue;
          const b=base+Math.floor(c/factor);sums[b]+=v;counts[b]!++;
        }
      }
      onProgress?.(top+rows,height);
    }
  }finally{reader.free();}
  const values=emptyValues(rw*rh,metadata);
  for(let i=0;i<values.length;i++)values[i]=counts[i]?(how==='sum'?sums[i]!:sums[i]!/counts[i]!):NaN;
  const origin:[number,number]=[metadata.origin[0]+window[0]*metadata.resolution[0],metadata.origin[1]+window[1]*metadata.resolution[1]];
  const resolution:[number,number]=[metadata.resolution[0]*factor,metadata.resolution[1]*factor];
  return {metadata:{...metadata,width:rw,height:rh,origin,resolution,
    bounds:[origin[0],origin[1]+rh*resolution[1],origin[0]+rw*resolution[0],origin[1]]},values};
}
/** HOW FAR A STUDY AREA REACHES PAST THE RASTER, per edge, in degrees and roughly in kilometres; empty where it does not. */
export function rasterOverhang(metadata:RasterMetadata,boundary:Boundary):{edge:'west'|'east'|'south'|'north';degrees:number;km:number}[]{
  // IN A UTM GRID the edges are eastings and northings, so how far is read in metres as it stands.
  if(gridProjection(metadata).units==='metre'){
    const [west,south,east,north]=geometryBounds(boundaryInGrid(boundary,metadata)),[left,bottom,right,top]=metadata.bounds,cm=0.01;
    const out:{edge:'west'|'east'|'south'|'north';degrees:number;km:number}[]=[];
    if(west<left-cm)out.push({edge:'west',degrees:NaN,km:(left-west)/1000});
    if(east>right+cm)out.push({edge:'east',degrees:NaN,km:(east-right)/1000});
    if(south<bottom-cm)out.push({edge:'south',degrees:NaN,km:(bottom-south)/1000});
    if(north>top+cm)out.push({edge:'north',degrees:NaN,km:(north-top)/1000});
    return out;
  }
  const [west,south,east,north]=geometryBounds(boundary),[left,bottom,right,top]=metadata.bounds,tolerance=1e-9;
  // ON WGS84 (earth-2, docs/audits/earth-measure-standards.md, 2026-12-04): this was 111.32 km a degree, a sphere's.
  const middle=(south+north)/2,kmEast=metresEast(middle)/1000,kmNorth=metresNorth(middle)/1000;
  const out:{edge:'west'|'east'|'south'|'north';degrees:number;km:number}[]=[];
  if(west<left-tolerance)out.push({edge:'west',degrees:left-west,km:(left-west)*kmEast});
  if(east>right+tolerance)out.push({edge:'east',degrees:east-right,km:(east-right)*kmEast});
  if(south<bottom-tolerance)out.push({edge:'south',degrees:bottom-south,km:(bottom-south)*kmNorth});
  if(north>top+tolerance)out.push({edge:'north',degrees:north-top,km:(north-top)*kmNorth});
  return out;
}
export const overhangSentence=(o:ReturnType<typeof rasterOverhang>):string=>!o.length?''
  :`The study area reaches past this raster's ${o.map(e=>`${e.edge} edge by about ${e.km<1?`${Math.round(e.km*1000)} m`:`${e.km.toFixed(1)} km`}`).join(', ')}. `
    +`Those parts have no values here.`;
/** `onProgress`, when given, is told the rows read so far and of how many: the window is then read in bands of whole
 *  tiles, about twenty of them, so a person reading a country from a remote copy sees how far it has got (the
 *  practitioner, 2026-11-14: "Can we add a progress bar to this?"). The cells are the same either way.
 *
 *  A DROPPED CONNECTION IS TRIED AGAIN, AND WHAT WAS READ IS KEPT (2026-11-17). GHS-POP over Botswana, read from the
 *  JRC's copy in Edge, stopped at 37% with the browser's bare "Failed to fetch", and the 37% was thrown away. A band of
 *  a remote file that fails is now tried again, after a pause that grows; one that keeps failing is said in plain words,
 *  and the bands already read stay in this page, so Apply again carries on from there. A file on this device is not
 *  retried: a read that failed there would fail the same way again. */
/** A window's cells as the file holds them, its rows taken from the file's own where the file is in Web Mercator. */
function cellsOf(dataset:TerrioDataset,metadata:Pick<RasterMetadata,'sourceProjection'>|undefined,window:[number,number,number,number],
    level:OverviewLevel=OVERVIEW_NONE):Promise<ArrayLike<number>>{
  const source=metadata?.sourceProjection;
  return source?readMercatorWindow(source,window,w=>readCells(dataset,w,1,level)):readCells(dataset,window,1,level);
}
const RETRIES=4,RETRY_MS=1500,bandsRead=new Map<string,{values:RasterValues;bands:number}>();
/** THE BANDS ALREADY READ OF ONE REMOTE WINDOW, held so a dropped connection carries on where it stopped. The LEVEL is
 *  part of the key (PR #61 review): the same window read at two levels is two different reads, of different cells over
 *  different ground, and one key for both would serve the first read's bands as the second's. */
export const bandKey=(url:string,window:readonly number[],level:OverviewLevel):string=>
  `${url}|${window.join(',')}|${level===OVERVIEW_NONE?'full':level}`;
/** `level` reads one of the file's own stored levels; `metadata` is then that level's grid, from `levelMetadata`, and
 *  `window` is in it. The caller chooses the level: `chooseLevelForBoundary`. */
export async function readRasterWindow(blob:RasterSource,metadata:RasterMetadata,window:[number,number,number,number],
  onProgress?:(rows:number,of:number,note?:string)=>void,retryMs=RETRY_MS,into?:RasterValues,
  level:OverviewLevel=OVERVIEW_NONE):Promise<{metadata:RasterMetadata;values:RasterValues}>{
  let dataset:TerrioDataset=await openRaster(blob);try{const width=window[2]-window[0],height=window[3]-window[1],origin:[number,number]=[metadata.origin[0]+window[0]*metadata.resolution[0],metadata.origin[1]+window[1]*metadata.resolution[1]];
    let values:RasterValues;
    if(!onProgress)values=rasterValues(await cellsOf(dataset,metadata,window,level),metadata);
    else{
      const tile=Math.max(1,metadata.blockHeight||1),band=Math.max(tile,Math.ceil(height/20/tile)*tile);
      const remote=typeof blob==='string',key=remote?bandKey(blob,window,level):'';
      // ONE ARRAY, FILLED A BAND AT A TIME (2026-11-17): the bands, their join and the converted copy were three windows'
      // worth at once, about 1.5 GB for WorldPop over Botswana, before anything was saved.
      const held=remote?bandsRead.get(key):undefined,state=held??{values:into&&into.length===width*height&&into.constructor===emptyValues(0,metadata).constructor?into:emptyValues(width*height,metadata),bands:0};
      if(remote)bandsRead.set(key,state);values=state.values;
      onProgress(Math.min(height,state.bands*band),height,state.bands?'carrying on from where the last read stopped':undefined);
      let stale=false;
      for(let top=window[1]+state.bands*band;top<window[3];top+=band){
        const bottom=Math.min(window[3],top+band),done=top-window[1];
        for(let attempt=1;;attempt++){
          try{
            // A FRESH CONNECTION after a failure, so nothing half-received is reused; opening it can fail too, and is retried.
            if(stale){try{dataset.free();}catch{/* already gone */}dataset=await openRaster(blob);stale=false;}
            fillValues(state.values,await cellsOf(dataset,metadata,[window[0],top,window[2],bottom],level),done*width,metadata);
            state.bands++;break;}
          catch(error){
            if(!remote)throw error;
            const why=error instanceof Error?error.message:String(error);
            if(attempt>=RETRIES)throw new Error(`The connection to ${new URL(blob).host} dropped at ${Math.round(100*done/height)}% `
              +`(${done.toLocaleString('en')} of ${height.toLocaleString('en')} rows) and did not come back after ${RETRIES} tries `
              +`(the browser said: ${why}). What was read is kept: press Apply again to carry on from there.`);
            onProgress(done,height,`the connection dropped; trying again (${attempt+1} of ${RETRIES})`);
            stale=true;await new Promise(resolve=>setTimeout(resolve,retryMs*2**(attempt-1)));
          }
        }
        onProgress(Math.min(height,bottom-window[1]),height);
      }
      if(remote)bandsRead.delete(key);
    }
    check(values.length===width*height,'Raster window size mismatch.');return {metadata:{...metadata,width,height,origin,bounds:[origin[0],origin[1]+height*metadata.resolution[1],origin[0]+width*metadata.resolution[0],origin[1]]},values};
  }finally{try{dataset.free();}catch{/* already gone */}}
}
export function encodeRaster(grid:Pick<RasterGrid,'metadata'|'values'> & Partial<Pick<RasterGrid,'asset'|'boundary'|'mask'>>):Uint8Array<ArrayBuffer>{
  const m=grid.metadata;check(grid.values.length===m.width*m.height&&grid.values.length<=MAX_RASTER_CELLS,'Invalid retained raster dimensions.');
  // AT THE SOURCE'S OWN PRECISION: 4 bytes a cell for a 4-byte source such as WorldPop, 8 where the source holds 8. Writing
  // every grid as 8 bytes doubled what a window cost and claimed a precision the source does not have (2026-11-12).
  const wide=!(m.bytesPerPixel>0&&m.bytesPerPixel<=4),ready=wide?grid.values instanceof Float64Array:grid.values instanceof Float32Array;
  // CELLS ALREADY AT THE RIGHT PRECISION ARE WRITTEN AS THEY ARE, not copied first: half a gigabyte for WorldPop over
  // Botswana (2026-11-17). writeGeoTiff only reads them.
  const cells=ready?grid.values as Float32Array|Float64Array:wide?new Float64Array(grid.values.length):new Float32Array(grid.values.length);
  // A plain list of numbers and nulls is still accepted, its nulls as no data, never as 0.
  if(ready){/* as they are */}
  else if(grid.values instanceof Float32Array||grid.values instanceof Float64Array)cells.set(grid.values);
  else for(let i=0;i<cells.length;i++){const v=(grid.values as ArrayLike<number|null>)[i];cells[i]=v===null||v===undefined?NaN:v;}
  const description=!grid.asset?DERIVED_DESCRIPTION
    :JSON.stringify({schema:'fieldwork/raster-provenance/1',embeddedBy:'Fieldwork',sourceMetadataOrigin:'Workflow-author entry, separate from original TIFF tags',originalRasterMetadata:grid.asset.source.metadata,source:grid.asset.provenance||{},originalFile:grid.asset.source.filename,retainedInputSHA256:grid.asset.sha256,operation:grid.mask?grid.mask.method+' polygon clip':'native window',boundary:grid.boundary,mask:grid.mask});
  return writeGeoTiff(cells,m.width,m.height,m.origin,m.resolution,description,m.crs);
}

/** A SINGLE-BAND FLOAT GEOTIFF, WRITTEN DIRECTLY: classic little-endian TIFF, uncompressed strips of about 1 MiB, WGS84
 *  (EPSG:4326, or the window's own WGS84 UTM zone) and PixelIsArea, NoData NaN, the description in place. GeoTIFF.js's writer did the same through per-value
 *  arrays and took 2.7 s for 16.8 million cells and 32 s for Botswana's 123 million, all of it blocking the page
 *  (measured 2026-11-12); this copies the cells once. Read back by the same reader as every other raster. */
const DERIVED_DESCRIPTION='Fieldwork derived raster; source metadata and provenance are retained in the project.';
/** WHERE THE CELLS WILL LIE IN THE FILE, worked out before they are read (2026-11-17): a window read straight into this
 *  place is already saved, so the cells and the file are one copy, not two. DR Congo at 100 m is 2.07 GB a copy. */
function tiffPlan(width:number,height:number,bytesPerCell:number,origin:readonly [number,number],resolution:readonly [number,number],description:string,crs:string='EPSG:4326'){
  const ascii=description.replace(/[\u007f-\uffff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'))+'\0';
  check(ascii.length<=60000,'Raster export metadata exceeds 60 KB. Shorten the source notes or export the project package.');
  const rowBytes=width*bytesPerCell,rowsPerStrip=Math.max(1,Math.min(height,Math.floor((1<<20)/rowBytes))),strips=Math.ceil(height/rowsPerStrip);
  const geoKeys=geoKeysFor(crs),nodata='nan\0';
  // [tag, type, count, inline value or the bytes to place after the directory]. Types: 2 ASCII, 3 SHORT, 4 LONG, 12 DOUBLE.
  type Entry=[number,number,number,number|Uint8Array];
  const doubles=(values:number[])=>new Uint8Array(new Float64Array(values).buffer),shorts=(values:number[])=>new Uint8Array(new Uint16Array(values).buffer);
  const longs=(values:number[])=>new Uint8Array(new Uint32Array(values).buffer);
  const stripCounts=Array.from({length:strips},(_,i)=>Math.min(rowsPerStrip,height-i*rowsPerStrip)*rowBytes);
  const entries:Entry[]=[[256,4,1,width],[257,4,1,height],[258,3,1,bytesPerCell*8],[259,3,1,1],[262,3,1,1],
    [270,2,ascii.length,new TextEncoder().encode(ascii)],[273,4,strips,0],[277,3,1,1],[278,4,1,rowsPerStrip],
    [279,4,strips,strips===1?stripCounts[0]!:longs(stripCounts)],[284,3,1,1],[339,3,1,3],
    [33550,12,3,doubles([resolution[0],-resolution[1],0])],[33922,12,6,doubles([0,0,0,origin[0],origin[1],0])],
    [34735,3,geoKeys.length,shorts(geoKeys)],[42113,2,nodata.length,new TextEncoder().encode(nodata)]];
  const directory=8,afterDirectory=directory+2+entries.length*12+4;
  // Out-of-line values after the directory, each on an even offset; the strip offsets last, once the cells' place is known.
  let at=afterDirectory;const placed=new Map<number,number>();
  for(const [tag,,,value] of entries)if(value instanceof Uint8Array&&value.length>4){placed.set(tag,at);at+=value.length+(value.length%2);}
  const offsetsAt=strips>1?at:0;if(strips>1)at+=strips*4;
  const cellsAt=at+((8-at%8)%8),total=cellsAt+width*height*bytesPerCell;
  return {entries,placed,offsetsAt,cellsAt,total,strips,rowsPerStrip,rowBytes,directory};
}
/** Cells for a window of `metadata` that Raster input will save: they lie where the saved file keeps them. */
export function savedWindowCells(metadata:RasterMetadata,window:[number,number,number,number]):RasterValues{
  const width=window[2]-window[0],height=window[3]-window[1],wide=!(metadata.bytesPerPixel>0&&metadata.bytesPerPixel<=4),bytesPerCell=wide?8:4;
  const {cellsAt,total}=tiffPlan(width,height,bytesPerCell,[0,0],[1,-1],DERIVED_DESCRIPTION,metadata.crs),buffer=new ArrayBuffer(total);
  return wide?new Float64Array(buffer,cellsAt,width*height):new Float32Array(buffer,cellsAt,width*height);
}
export function writeGeoTiff(cells:Float32Array|Float64Array,width:number,height:number,origin:readonly [number,number],resolution:readonly [number,number],description:string,crs:string='EPSG:4326'):Uint8Array<ArrayBuffer>{
  check(new Uint8Array(new Uint16Array([1]).buffer)[0]===1,'Raster encoding expects a little-endian platform.');
  check(cells.length===width*height,'Invalid retained raster dimensions.');
  const longs=(values:number[])=>new Uint8Array(new Uint32Array(values).buffer);
  const {entries,placed,offsetsAt,cellsAt,total,strips,rowsPerStrip,rowBytes,directory}=tiffPlan(width,height,cells.BYTES_PER_ELEMENT,origin,resolution,description,crs);
  // IN PLACE when the cells were read into the file's own buffer: only the header is written, into the bytes before them.
  const inPlace=cells.buffer instanceof ArrayBuffer&&cells.byteOffset===cellsAt&&cells.buffer.byteLength===total;
  if(inPlace)new Uint8Array(cells.buffer,0,cellsAt).fill(0);
  const out=inPlace?new Uint8Array(cells.buffer as ArrayBuffer):new Uint8Array(total),view=new DataView(out.buffer);
  view.setUint16(0,0x4949,false);view.setUint16(2,42,true);view.setUint32(4,directory,true);view.setUint16(directory,entries.length,true);
  const stripOffsets=Array.from({length:strips},(_,i)=>cellsAt+i*rowsPerStrip*rowBytes);
  entries.forEach(([tag,type,count,value],i)=>{
    const entry=directory+2+i*12;view.setUint16(entry,tag,true);view.setUint16(entry+2,type,true);view.setUint32(entry+4,count,true);
    if(tag===273){if(strips===1)view.setUint32(entry+8,stripOffsets[0]!,true);else{view.setUint32(entry+8,offsetsAt,true);out.set(longs(stripOffsets),offsetsAt);}return;}
    if(typeof value==='number'){if(type===3)view.setUint16(entry+8,value,true);else view.setUint32(entry+8,value,true);return;}
    if(value.length<=4){out.set(value,entry+8);return;}
    view.setUint32(entry+8,placed.get(tag)!,true);out.set(value,placed.get(tag)!);
  });
  view.setUint32(directory+2+entries.length*12,0,true);
  if(!inPlace)out.set(new Uint8Array(cells.buffer,cells.byteOffset,cells.byteLength),cellsAt);
  return out;
}
export function clipRaster(grid:RasterGrid,boundary:Boundary,options:RasterClipOptions={}):RasterGrid{
  validateClipOptions(options);const method=options.method||'cell-center',marginPixels=options.marginPixels||0;
  const [x0,y0,x1,y1]=rasterWindow(grid.metadata,boundary,marginPixels),source=grid.metadata,width=x1-x0,height=y1-y0,origin:[number,number]=[source.origin[0]+x0*source.resolution[0],source.origin[1]+y0*source.resolution[1]];
  const m:RasterMetadata={...source,width,height,origin,bounds:[origin[0],origin[1]+height*source.resolution[1],origin[0]+width*source.resolution[0],origin[1]]};let inside=0,valid=0,outside=0;
  const included=rasterCellPredicate(boundaryInGrid(boundary,source),source.origin,source.resolution,{method,marginPixels});
  const values=grid.values instanceof Float64Array?new Float64Array(width*height):new Float32Array(width*height);
  for(let i=0;i<values.length;i++){const column=i%width,row=Math.floor(i/width),value=grid.values[(row+y0)*source.width+column+x0]!;
    if(!included(column+x0,row+y0)){outside++;values[i]=NaN;continue;}inside++;
    const v=value as number|null;if(v!==null&&Number.isFinite(v)){valid++;values[i]=v;}else values[i]=NaN;}
  // The source's cells are not cloned on the way: only what describes them is. Nor is a level an earlier clip kept the
  // cells below: this clip keeps its own, or none (PR #42 review).
  const {values:_source,below:_level,...rest}=grid;
  return {...structuredClone(rest),metadata:m,values,boundary:structuredClone(boundary),mask:{method,marginPixels,inside,valid,outside}};
}

