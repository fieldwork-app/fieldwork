/** A UTM RASTER, DRAWN (gis-2, decided 2026-12-25). Maps, panels and previews draw on longitude and latitude, and place an
 *  image by its box in degrees. A raster in WGS84 UTM is not such a box, so what is drawn is a copy on longitude and
 *  latitude, made for drawing only: nothing is measured from it, and every step that measures reads the file's own cells.
 *
 *  The copy is made in two steps, both in the kernel (kernel/src/utm.rs). The cells are first gathered in their own
 *  grid, `factor` by `factor` where the raster is larger than the drawing: a value is the mean of the cells with one, a
 *  count is their sum over their area on the ground, a density. Then each cell of a longitude-latitude grid of about the
 *  same size takes the gathered cell its centre falls in. A count is given back as that density times the new cell's
 *  area, so a drawing per km² shows the density the ground holds, and a sum over the copy is close to the raster's. A
 *  UTM cell's area on the ground is its area in the grid over the square of the projection's scale there,
 *  k0 (1 + E² / 2 R²), E the distance from the central meridian: within a millionth of the exact scale across a zone. */
import {kernelHere} from './kernel-handle.js';
import {metresEast,metresNorth} from './earth.js';
import type {RasterGrid,RasterMetadata} from './raster.js';
import {gridLonLatBounds,gridProjection} from './raster-crs.js';

/** Cells handed to the kernel at a time while gathering. */
const ROWS_OF_CELLS=1<<20;
const drawn=new WeakMap<object,Map<string,unknown>>();

/** The grid as it is drawn: itself on EPSG:4326, else a copy on longitude and latitude at most `maxSide` cells a side.
 *  `kind` says how its cells are gathered: a count by its density, a value by its mean. */
export function drawableGrid<G extends Pick<RasterGrid,'metadata'|'values'>>(grid:G,maxSide:number,kind:'count'|'value'):G{
  const m=grid.metadata,projection=gridProjection(m);
  if(projection.units==='degree')return grid;
  const key=`${maxSide}:${kind}`;let byKey=drawn.get(grid);
  if(!byKey){byKey=new Map();drawn.set(grid,byKey);}
  const known=byKey.get(key) as G|undefined;if(known)return known;
  const utm=projection.utm!,south=utm.hemisphere==='south'?1:0,k=kernelHere(),count=kind==='count'?1:0;
  // 1. GATHERED IN THE GRID, a block of factor by factor cells each.
  const factor=Math.max(1,Math.ceil(Math.max(m.width,m.height)/maxSide));
  const gw=Math.ceil(m.width/factor),gh=Math.ceil(m.height/factor),[ox,oy]=m.origin,[rx,ry]=m.resolution;
  const rowsAtOnce=Math.max(1,Math.floor(ROWS_OF_CELLS/m.width));
  if(!k.utm_gather_prepare(gw,gh,rowsAtOnce*m.width))throw new Error('The kernel\u2019s memory could not hold this raster\u2019s drawn copy.');
  const noData=typeof m.noData==='number'?m.noData:NaN;
  for(let r0=0;r0<m.height;r0+=rowsAtOnce){const rows=Math.min(rowsAtOnce,m.height-r0);
    const at=new Float64Array(k.memory.buffer,k.utm_gather_ptr(0),rows*m.width);
    for(let i=0;i<rows*m.width;i++){const v=grid.values[r0*m.width+i] as number|null|undefined;at[i]=v===null||v===undefined?NaN:v;}
    k.utm_gather_rows(m.width,r0,rows,factor,ox,rx,ry,count,noData,Number.isFinite(noData)?1:0);}
  // 2. ON LONGITUDE AND LATITUDE, cells of about the gathered size at the grid's middle.
  const [west,southEdge,east,north]=gridLonLatBounds(m),middle=(southEdge+north)/2;
  let dlon=Math.abs(rx)*factor/metresEast(middle),dlat=Math.abs(ry)*factor/metresNorth(middle);
  let width=Math.max(1,Math.ceil((east-west)/dlon)),height=Math.max(1,Math.ceil((north-southEdge)/dlat));
  if(Math.max(width,height)>maxSide){const f=Math.max(width,height)/maxSide;dlon*=f;dlat*=f;
    width=Math.max(1,Math.ceil((east-west)/dlon));height=Math.max(1,Math.ceil((north-southEdge)/dlat));}
  if(!k.utm_drawn(utm.zone,south,ox,oy,rx*factor,ry*factor,west,north,dlon,dlat,width,height,count))
    throw new Error('The kernel\u2019s memory could not hold this raster\u2019s drawn copy.');
  const values=Float32Array.from(new Float64Array(k.memory.buffer,k.utm_drawn_ptr(),width*height));
  const metadata:RasterMetadata={...m,crs:'EPSG:4326',width,height,origin:[west,north],resolution:[dlon,-dlat],
    bounds:[west,north-height*dlat,west+width*dlon,north],noData:null};
  const copy={...grid,metadata,values} as G;
  byKey.set(key,copy);return copy;
}
/** What a drawing of a UTM raster says it is: drawn from its zone, by nearest cell, for drawing only. Empty on EPSG:4326. */
export function drawnFromGridSaid(metadata:{crs:string}):string{
  const p=gridProjection(metadata);
  return p.utm?`Drawn from WGS84 UTM zone ${p.utm.zone} ${p.utm.hemisphere}: its cells taken onto longitude and latitude by nearest cell, for drawing only; every measure reads the raster's own cells.`:'';
}
