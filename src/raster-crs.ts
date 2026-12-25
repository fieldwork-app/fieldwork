/** A RASTER'S OWN GRID (gis-2, decided 2026-12-25: every raster step reads a UTM raster). A raster in WGS84 UTM
 *  (EPSG:32601-32660 north, 32701-32760 south) is read as it is published, its cells never resampled: Sentinel-2 L2A,
 *  Landsat Collection 2 and most drone and flood rasters ship this way. Every step indexes cells by arithmetic on the
 *  grid's origin and resolution, so what meets a raster is brought into its grid first -- a point, an area's outline, a
 *  route's origins -- and what leaves it is taken back to longitude and latitude: a cell centre, a contour, a drawn pixel.
 *  An EPSG:4326 grid is its own longitude and latitude, and nothing is projected.
 *
 *  One datum, WGS84, so no datum shift. The projection is the kernel's (kernel/src/utm.rs: Krüger's series to sixth
 *  order, as Karney 2011 gives it and PROJ uses), lab-checked against pyproj. An outline's edges are straight in
 *  longitude and latitude, as GeoJSON draws them (gis-3); in UTM such an edge bends, so each is cut until every piece
 *  lies within `EDGE_TOLERANCE_M` of the curve it stands for, across it: a stated accuracy, not a count of pieces. */
import {kernelHere} from './kernel-handle.js';
import type {Boundary,Bounds,Position} from './types.js';
import {utmFromEPSGCode,type MetricChoice} from './metric-crs.js';

/** How far a cut edge may lie from the edge it stands for, in metres. */
export const EDGE_TOLERANCE_M=0.001;
export type RasterCRS='EPSG:4326'|`EPSG:${number}`;

export interface GridProjection {
  crs:RasterCRS;
  /** The grid's units, which its origin and resolution are in. */
  units:'degree'|'metre';
  utm?:MetricChoice;
  /** Longitude and latitude into the grid. */
  forward:(lonLat:Position)=>Position;
  /** The grid into longitude and latitude. */
  inverse:(xy:Position)=>Position;
}

const IDENTITY:GridProjection={crs:'EPSG:4326',units:'degree',forward:p=>[p[0]!,p[1]!],inverse:p=>[p[0]!,p[1]!]};
const projections=new Map<string,GridProjection>();

/** The UTM zone a code names, or null; EPSG:4326 and every other code are not UTM. */
export function utmOfCRS(crs:string):MetricChoice|null{
  const code=/^EPSG:(\d+)$/.exec(crs)?.[1];
  return code?utmFromEPSGCode(Number(code)):null;
}
export const isUTMRaster=(metadata:{crs:string})=>utmOfCRS(metadata.crs)!==null;

/** The projection of a raster's grid, by its CRS. */
export function gridProjection(metadata:{crs:string}):GridProjection{
  // A GRID THAT NAMES NO CRS is EPSG:4326, as it was read before a grid could be in any other.
  if(!metadata.crs||metadata.crs==='EPSG:4326')return IDENTITY;
  const known=projections.get(metadata.crs);if(known)return known;
  const utm=utmOfCRS(metadata.crs);
  if(!utm)throw new Error(`A raster in ${metadata.crs} cannot be read: Fieldwork reads rasters in EPSG:4326 and WGS84 UTM.`);
  const south=utm.hemisphere==='south'?1:0;
  const one=(c:Position,back:0|1):Position=>{const k=kernelHere();
    if(!k.utm_prepare(1))throw new Error('The kernel could not take a point.');
    const at=new Float64Array(k.memory.buffer,k.utm_ptr(),2);at[0]=c[0]!;at[1]=c[1]!;
    k.utm_points(1,utm.zone,south,back);const out=new Float64Array(k.memory.buffer,k.utm_ptr(),2);return [out[0]!,out[1]!];};
  const made:GridProjection={crs:metadata.crs as RasterCRS,units:'metre',utm,forward:c=>one(c,0),inverse:c=>one(c,1)};
  projections.set(metadata.crs,made);return made;
}

/** A ring of longitude and latitude in the grid, each edge cut by the kernel so the pieces follow it. */
function ringIntoGrid(ring:Position[],projection:GridProjection):Position[]{
  if(!ring.length||!projection.utm)return ring;
  const k=kernelHere(),n=ring.length;
  if(!k.utm_prepare(n))throw new Error(`An outline of ${n.toLocaleString('en')} vertices is more than the kernel's memory holds.`);
  const at=new Float64Array(k.memory.buffer,k.utm_ptr(),2*n);
  for(let i=0;i<n;i++){at[2*i]=ring[i]![0]!;at[2*i+1]=ring[i]![1]!;}
  const pairs=k.utm_cut_ring(n,projection.utm.zone,projection.utm.hemisphere==='south'?1:0,EDGE_TOLERANCE_M);
  if(!pairs)throw new Error('The kernel could not hold the outline taken into the raster\u2019s grid.');
  const out=new Float64Array(k.memory.buffer,k.utm_cut_ptr(),2*pairs),ringOut:Position[]=new Array(pairs);
  for(let i=0;i<pairs;i++)ringOut[i]=[out[2*i]!,out[2*i+1]!];
  return ringOut;
}

const intoGrid=new WeakMap<object,Map<string,Boundary>>();
/** An outline in the raster's grid; the same outline for an EPSG:4326 raster. Kept per outline and grid, since every
 *  step that meets a raster asks for it, and an area's outline can be thousands of vertices. */
export function boundaryInGrid(boundary:Boundary,metadata:{crs:string}):Boundary{
  const projection=gridProjection(metadata);
  if(projection.units==='degree')return boundary;
  let byCRS=intoGrid.get(boundary);if(!byCRS){byCRS=new Map();intoGrid.set(boundary,byCRS);}
  const known=byCRS.get(projection.crs);if(known)return known;
  const made:Boundary=boundary.type==='Polygon'
    ?{type:'Polygon',coordinates:boundary.coordinates.map(ring=>ringIntoGrid(ring,projection))}
    :{type:'MultiPolygon',coordinates:boundary.coordinates.map(polygon=>polygon.map(ring=>ringIntoGrid(ring,projection)))};
  byCRS.set(projection.crs,made);return made;
}
/** A point of longitude and latitude in the raster's grid. */
export const pointInGrid=(lonLat:Position,metadata:{crs:string}):Position=>gridProjection(metadata).forward(lonLat);
/** Many points of longitude and latitude in the grid (`back` false), or of the grid in longitude and latitude, in one
 *  call to the kernel. EPSG:4326: the same points. */
export function pointsInGrid(points:readonly Position[],metadata:{crs:string},back=false):Position[]{
  const projection=gridProjection(metadata);
  if(!projection.utm)return points.map(p=>[p[0]!,p[1]!]);
  const k=kernelHere(),n=points.length;if(!n)return [];
  if(!k.utm_prepare(n))throw new Error(`${n.toLocaleString('en')} points are more than the kernel's memory holds.`);
  const at=new Float64Array(k.memory.buffer,k.utm_ptr(),2*n);
  for(let i=0;i<n;i++){at[2*i]=points[i]![0]!;at[2*i+1]=points[i]![1]!;}
  k.utm_points(n,projection.utm.zone,projection.utm.hemisphere==='south'?1:0,back?1:0);
  const out=new Float64Array(k.memory.buffer,k.utm_ptr(),2*n);
  return Array.from({length:n},(_,i):Position=>[out[2*i]!,out[2*i+1]!]);
}
/** A point of the raster's grid in longitude and latitude. */
export const pointFromGrid=(xy:Position,metadata:{crs:string}):Position=>gridProjection(metadata).inverse(xy);

/** The longitude and latitude a grid covers, as west, south, east, north: each edge of its outline taken out of the grid
 *  at 1,024 points, the box around them. For EPSG:4326, the grid's own bounds. A UTM edge is a gentle curve in
 *  longitude and latitude; between two of those points it strays from their chord by micrometres on a Sentinel-2 tile. */
export function gridLonLatBounds(metadata:{crs:string;bounds:Bounds}):Bounds{
  const projection=gridProjection(metadata);
  if(projection.units==='degree')return [...metadata.bounds] as Bounds;
  const [left,bottom,right,top]=metadata.bounds;
  const corners:Position[]=[[left,bottom],[right,bottom],[right,top],[left,top],[left,bottom]],steps=1024,along:Position[]=[];
  for(let i=0;i<4;i++){const a=corners[i]!,b=corners[i+1]!;
    for(let s=0;s<=steps;s++)along.push([a[0]!+(b[0]!-a[0]!)*s/steps,a[1]!+(b[1]!-a[1]!)*s/steps]);}
  let west=Infinity,south=Infinity,east=-Infinity,north=-Infinity;
  for(const [x,y] of pointsInGrid(along,metadata,true)){if(x!<west)west=x!;if(x!>east)east=x!;if(y!<south)south=y!;if(y!>north)north=y!;}
  return [west,south,east,north];
}
/** How a grid's cell size is said: degrees, or metres. */
export const cellSizeSaid=(metadata:{crs:string;resolution:[number,number]})=>
  `${Math.abs(metadata.resolution[0])} x ${Math.abs(metadata.resolution[1])} ${gridProjection(metadata).units==='metre'?'metres':'degrees'}`;
/** The GeoTIFF geo keys for a grid's CRS: geographic WGS84, or a projected UTM code. */
export function geoKeysFor(crs:string):number[]{
  if(crs==='EPSG:4326')return [1,1,0,3, 1024,0,1,2, 1025,0,1,1, 2048,0,1,4326];
  const code=Number(/^EPSG:(\d+)$/.exec(crs)?.[1]);
  if(!utmOfCRS(crs))throw new Error(`A raster in ${crs} cannot be written: Fieldwork writes EPSG:4326 and WGS84 UTM.`);
  return [1,1,0,4, 1024,0,1,1, 1025,0,1,1, 3072,0,1,code, 3076,0,1,9001];
}
