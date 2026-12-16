/** WEB MERCATOR READ ONTO LATITUDE AND LONGITUDE (Raster input 0.10.0; the practitioner, 2026-12-15: "Raster reprojects").
 *
 *  Meta's canopy height map, CHMv2, is published in Web Mercator (EPSG:3857) at 1.19 m, and Raster input refused it. A
 *  Mercator grid is separable: longitude is linear in x, latitude a function of y alone. So the file's columns are
 *  already columns of longitude, and only its rows move.
 *
 *  THE GRID IT IS READ ONTO has cells square in degrees, as wide as the file's columns, its rows counted from the equator.
 *  Every file of one cell size is then on one lattice, so tiles of a Mercator tiling still lie side by side.
 *
 *  EACH ROW TAKES THE FILE'S ROW UNDER ITS CENTRE (nearest neighbour): values are copied, never averaged, so a count or
 *  a class stays what it was. A Mercator row is shorter in latitude than a square cell by cos(latitude), so some of the
 *  file's rows fall between centres and are not read: about 3% at Manila (14.6° N), half at 60°. */
export const MERCATOR_RADIUS=6378137;
const DEGREES=180/Math.PI;
/** Longitude of a Mercator x, in degrees. */
export const mercatorLongitude=(x:number)=>x/MERCATOR_RADIUS*DEGREES;
/** Latitude of a Mercator y, in degrees. */
export const mercatorLatitude=(y:number)=>(2*Math.atan(Math.exp(y/MERCATOR_RADIUS))-Math.PI/2)*DEGREES;
/** Mercator y of a latitude in degrees. */
export const mercatorY=(latitude:number)=>MERCATOR_RADIUS*Math.log(Math.tan(Math.PI/4+latitude/DEGREES/2));
/** A billionth of a cell either way is the edge, as in src/raster.ts. */
const DRIFT=1e-9;
/** WHERE A MERCATOR FILE'S CELLS ARE READ FROM: its own grid, and the row of the lattice its first row is. */
export interface MercatorSource{crs:'EPSG:3857';origin:[number,number];resolution:[number,number];width:number;height:number;
  /** The lattice row, counted from the equator northward, of the first (northernmost) row of the grid it is read onto. */
  top:number;resampling:'nearest'}
/** The grid of latitude and longitude a Mercator file is read onto, and how it is read. */
export function mercatorGrid(origin:readonly [number,number],resolution:readonly [number,number],width:number,height:number)
  :{origin:[number,number];resolution:[number,number];width:number;height:number;source:MercatorSource}{
  const [x0,y0]=origin,[dx,dy]=resolution,cell=dx/MERCATOR_RADIUS*DEGREES;
  const north=mercatorLatitude(y0),south=mercatorLatitude(y0+height*dy);
  // The lattice rows whose centres, (j + 0.5) cells from the equator, lie in (south, north]: each row is in one file
  // only, and a centre that lands exactly on a file's edge belongs to the file BELOW it, where it is the first row.
  // The other way round (PR #60 review, 2026-12-16) it belonged to the file above, whose last row is the nearest it
  // has: a seam between two tiles landing on a lattice centre read that whole row from the wrong row of the file.
  const top=Math.floor(north/cell-0.5+DRIFT),bottom=Math.floor(south/cell-0.5+DRIFT)+1;
  const rows=top-bottom+1;
  if(!(dx>0&&dy<0&&rows>0))throw new Error('This Web Mercator GeoTIFF has no row of cells to read.');
  return {origin:[mercatorLongitude(x0),(top+1)*cell],resolution:[cell,-cell],width,height:rows,
    source:{crs:'EPSG:3857',origin:[x0,y0],resolution:[dx,dy],width,height,top,resampling:'nearest'}};
}
/** For rows [from, to) of the grid read onto, the row of the file each takes. */
export function mercatorRows(source:MercatorSource,from:number,to:number):Int32Array{
  const [,y0]=source.origin,dy=source.resolution[1],cell=source.resolution[0]/MERCATOR_RADIUS*DEGREES,rows=new Int32Array(Math.max(0,to-from));
  for(let r=from;r<to;r++){
    const latitude=(source.top-r+0.5)*cell,row=Math.floor((mercatorY(latitude)-y0)/dy+DRIFT);
    rows[r-from]=Math.min(source.height-1,Math.max(0,row));
  }
  return rows;
}
/** Window [x0, y0, x1, y1] of the grid read onto, from a reader of the file's own windows. */
export async function readMercatorWindow<T extends ArrayLike<number>>(source:MercatorSource,window:readonly [number,number,number,number],
    read:(window:[number,number,number,number])=>Promise<T>):Promise<T>{
  const rows=mercatorRows(source,window[1],window[3]),width=window[2]-window[0];
  if(!rows.length)return read([window[0],0,window[2],0]);
  let low=rows[0]!,high=rows[0]!;for(const r of rows){if(r<low)low=r;if(r>high)high=r;}
  const raw=await read([window[0],low,window[2],high+1]) as unknown as {constructor:new(n:number)=>T&{set(a:ArrayLike<number>,at:number):void}}&ArrayLike<number>&{subarray?(a:number,b:number):ArrayLike<number>};
  const out=new raw.constructor(width*rows.length);
  rows.forEach((r,i)=>{const at=(r-low)*width;
    out.set(raw.subarray?raw.subarray(at,at+width):Array.prototype.slice.call(raw,at,at+width) as number[],i*width);});
  return out;
}
