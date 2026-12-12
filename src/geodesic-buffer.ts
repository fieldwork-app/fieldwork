/** A LINE'S OR AN AREA'S BUFFER ON THE WGS84 ELLIPSOID (earth-8, 2026-12-11; docs/audits/earth-measure-standards.md).
 *
 *  Turf buffers by projecting the shape to an azimuthal equidistant plane about its centre, on a sphere of 6,371,008.8 m,
 *  widening it there with JSTS, and projecting back. This does the same with the ellipsoid's azimuthal equidistant
 *  projection, as GeographicLib's AzimuthalEquidistant defines it: each point is placed at its geodesic distance from
 *  the centre, in the direction the geodesic sets out (Karney's geodesics, kernel/src/geodesic.rs). So a distance from
 *  the centre is exact on the ellipsoid, as it was exact on the sphere; away from the centre the projection stretches
 *  sideways as any azimuthal one does, the same for both. What changes is the Earth: the sphere's distances were up to
 *  about 0.5% off the ellipsoid's.
 *
 *  Used for every buffer of a line or area: Geometry buffer, the isochrone's corridor, country candidates and the street
 *  engine's margin. A point's buffer is a geodesic circle (earth.ts), not this. */
// JSTS AS @turf/buffer CARRIES IT (2.7.2): the same widening Turf did, not a second copy; declared in package.json
// in its own name since 2026-12-11 (Gemini's review of PR #44), so it does not depend on @turf/buffer staying. Declared in src/vendor-modules.d.ts, since it ships no types.
import jsts from '@turf/jsts';
import {kernelHere} from './kernel-handle.js';
import {destination} from './earth.js';
import type {Position} from './types.js';

type Geometry={type:string;coordinates:unknown};
const {BufferOp,GeoJSONReader,GeoJSONWriter}=jsts as unknown as {BufferOp:{bufferOp(g:unknown,d:number,steps:number):unknown};
  GeoJSONReader:new()=>{read(g:unknown):unknown};GeoJSONWriter:new()=>{write(g:unknown):Geometry}};
const RAD=Math.PI/180;

/** The ellipsoidal azimuthal equidistant projection about `centre`: forward to metres east and north of it, and back. */
export function azimuthalEquidistant(centre:Readonly<Position>):{forward(p:Readonly<Position>):Position;inverse(xy:Readonly<Position>):Position}{
  const k=kernelHere();
  return {
    forward(p){const s=k.geodesic_inverse(centre[1]!,centre[0]!,p[1]!,p[0]!),azi=k.geodesic_last(0)*RAD;
      return s===0?[0,0]:[s*Math.sin(azi),s*Math.cos(azi)];},
    inverse([x,y]){const s=Math.hypot(x!,y!);return s===0?[centre[0]!,centre[1]!]:destination(centre,Math.atan2(x!,y!)/RAD,s);},
  };
}

const mapCoords=(coords:unknown,f:(p:Position)=>Position):unknown=>
  typeof (coords as unknown[])[0]==='number'?f(coords as Position):(coords as unknown[]).map(c=>mapCoords(c,f));
/** Whether coordinates hold any position at all: JSTS writes an empty polygon as one ring with nothing in it. */
const holdsPosition=(coords:unknown):boolean=>Array.isArray(coords)&&(typeof coords[0]==='number'
  ?Number.isFinite(coords[0])&&Number.isFinite(coords[1]):coords.some(holdsPosition));

/** THE NARROWEST ARC OF LONGITUDE HOLDING EVERY POSITION, and its middle (Gemini's review of PR #44, 2026-12-11): the
 *  plain middle of the least and greatest longitude put a line across 180° in Fiji about 0°, the far side of the Earth,
 *  where the projection is singular. The largest gap between the positions' longitudes, round the circle, is left out. */
function middleLongitude(longitudes:number[]):number{
  const sorted=[...new Set(longitudes.map(x=>((x+180)%360+360)%360-180))].sort((a,b)=>a-b);
  if(sorted.length<2)return sorted[0]??0;
  let gap=sorted[0]!+360-sorted.at(-1)!,east=sorted.at(-1)!,west=sorted[0]!;
  for(let i=1;i<sorted.length;i++){const g=sorted[i]!-sorted[i-1]!;if(g>gap){gap=g;west=sorted[i]!;east=sorted[i-1]!+360;}}
  const mid=(west+east)/2;
  return mid>180?mid-360:mid;
}

/** The shape widened by `metres` on the ellipsoid, `steps` segments to a quarter circle as Turf's default, or undefined
 *  where there is nothing to widen or nothing is left (a negative distance that consumes the shape, a width of nothing).
 *  Longitudes come back continuous about the shape's middle, so a ring across 180° runs past it (180.05°) rather than
 *  jumping to the other side. */
export function bufferGeometry(geometry:Geometry,metres:number,steps=8):Geometry|undefined{
  if(!holdsPosition(geometry.coordinates))return undefined;
  // THE CENTRE: the middle of the narrowest box holding the shape, as Turf took the middle of its box (@turf/center),
  // across 180° the short way.
  const longitudes:number[]=[];let so=Infinity,n=-Infinity;
  mapCoords(geometry.coordinates,p=>{if(Number.isFinite(p[0])&&Number.isFinite(p[1])){longitudes.push(p[0]!);if(p[1]!<so)so=p[1]!;if(p[1]!>n)n=p[1]!;}return p;});
  const about:Position=[middleLongitude(longitudes),(so+n)/2];
  const projection=azimuthalEquidistant(about);
  const projected={type:geometry.type,coordinates:mapCoords(geometry.coordinates,p=>projection.forward(p))};
  const written=new GeoJSONWriter().write(BufferOp.bufferOp(new GeoJSONReader().read(projected),metres,steps));
  if(!written||!holdsPosition(written.coordinates))return undefined;
  const near=(lon:number)=>about[0]!+(((lon-about[0]!)+540)%360-180);
  return {type:written.type,coordinates:mapCoords(written.coordinates,p=>{const [x,y]=projection.inverse(p);return [near(x!),y!];})};
}
