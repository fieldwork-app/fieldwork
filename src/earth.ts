/** THE EARTH'S SIZE, read from the kernel (kernel/src/earth.rs): the WGS84 ellipsoid, on which EPSG:4326 is defined
 *  (2026-12-02, gis-kernel-6; the practitioner: "Use WGS84 and MODIS keeps its sphere"). Until then about forty places
 *  carried their own figure: 111,320 or 111,195 m a degree, 110,540 or 110,570, a 6,371.0088 km sphere. A file on
 *  MODIS's sinusoidal grid keeps that grid's sphere (satellite-areas.ts), because the grid is defined on it.
 *
 *  Metres per degree here are local, at a latitude: right for converting a margin, a tolerance, a scale bar or a cell's
 *  size. A distance a result reports between two places is the geodesic one. */
import {kernelHere} from './kernel-handle.js';
import type {Position} from './types.js';

export const WGS84={a:6_378_137,f:1/298.257223563} as const;
/** Metres in a degree of longitude at latitude `lat`. */
export const metresEast=(lat:number):number=>kernelHere().earth_metres_per_degree(lat,0);
/** Metres in a degree of latitude at latitude `lat`. */
export const metresNorth=(lat:number):number=>kernelHere().earth_metres_per_degree(lat,1);
/** The area in m² of the latitude-longitude cell between `south` and `north`, `width` degrees wide, on the ellipsoid. */
export const cellAreaM2=(south:number,north:number,width:number):number=>kernelHere().earth_cell_area(south,north,width);
/** Metres between two nearby positions, by the metres per degree at the second's latitude: for tolerances and guides. */
export const nearbyMetres=(a:Readonly<Position>|readonly number[],b:Readonly<Position>|readonly number[]):number=>Math.hypot((a[0]!-b[0]!)*metresEast(b[1]!),(a[1]!-b[1]!)*metresNorth(b[1]!));

// ── DISTANCES, DESTINATIONS AND AREAS ON THE ELLIPSOID: Karney's geodesics (kernel/src/geodesic.rs, from GeographicLib) ──

/** The geodesic distance in metres between two longitude-latitude positions. */
export const geodesicMetres=(a:Readonly<Position>|readonly number[],b:Readonly<Position>|readonly number[]):number=>
  kernelHere().geodesic_inverse(a[1]!,a[0]!,b[1]!,b[0]!);
/** THE BEARING FROM `a` TO `b`, in degrees clockwise from north, 0 to under 360: the forward azimuth of the geodesic
 *  between them. For a point the donut moved, the bearing it was moved on (2026-12-20). */
export function bearingDegrees(a:Readonly<Position>|readonly number[],b:Readonly<Position>|readonly number[]):number{
  const k=kernelHere();k.geodesic_inverse(a[1]!,a[0]!,b[1]!,b[0]!);
  const azi=k.geodesic_last(0);return azi<0?azi+360:azi>=360?azi-360:azi;
}
/** Where `metres` along the geodesic from `from`, setting out at `bearing` degrees clockwise from north, arrives. */
export function destination(from:Readonly<Position>|readonly number[],bearing:number,metres:number):Position{
  const k=kernelHere(),lat=k.geodesic_direct(from[1]!,from[0]!,bearing,metres);
  return [k.geodesic_last(3),lat];
}
/** A circle on the ground: `sides` points each `radiusM` along the geodesic from the centre, closed. */
export function geodesicCircle(centre:Readonly<Position>|readonly number[],radiusM:number,sides=128):Position[]{
  const ring:Position[]=[];
  for(let i=0;i<sides;i++)ring.push(destination(centre,360*i/sides,radiusM));
  ring.push(ring[0]!);
  return ring;
}
/** The area in m² of a polygon or multipolygon on the ellipsoid: each part's outer ring less its holes, each edge straight
 *  in longitude and latitude as GeoJSON draws it (RFC 7946 §3.1.1) and as clipping and counting read it
 *  (kernel/src/earth.rs `straight_ring_area`). Until 2026-12-25 the edges were geodesics, by GeographicLib's PolygonArea,
 *  which moved a drawn box's side by kilometres from the box the other steps used (gis-3). */
export function polygonAreaM2(geometry:{type:string;coordinates:unknown}):number{
  const parts=(geometry.type==='Polygon'?[geometry.coordinates]:geometry.type==='MultiPolygon'?geometry.coordinates:[]) as number[][][][];
  const rings=parts.flat();
  if(!rings.length)return 0;
  const vertices=rings.reduce((t,r)=>t+r.length,0),k=kernelHere();
  if(!k.geodesic_prepare(vertices,rings.length))throw new Error('There is not enough memory to measure this area.');
  const at=new Float64Array(k.memory.buffer,k.geodesic_ptr(0),vertices*2),starts=new Uint32Array(k.memory.buffer,k.geodesic_ptr(1),rings.length+1);
  let v=0;rings.forEach((ring,i)=>{starts[i]=v;for(const p of ring){at[v*2]=p[0]!;at[v*2+1]=p[1]!;v++;}});starts[rings.length]=v;
  if(!k.straight_ring_areas())throw new Error('This area\'s rings could not be read.');
  const areas=new Float64Array(k.memory.buffer,k.geodesic_ptr(2),rings.length);
  let total=0,r=0;
  for(const part of parts){part.forEach((_,j)=>{total+=j===0?Math.abs(areas[r]!):-Math.abs(areas[r]!);r++;});}
  return total;
}
