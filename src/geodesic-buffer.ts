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
// JSTS AS @turf/buffer CARRIES IT (2.7.2 in package-lock.json, pinned by @turf/buffer 7.5.1): the same widening Turf
// did, not a second copy. Declared in src/vendor-modules.d.ts, since it ships no types.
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
const isNaNCoords=(coords:unknown):boolean=>Array.isArray((coords as unknown[])[0])?isNaNCoords((coords as unknown[])[0]):Number.isNaN((coords as number[])[0]);

/** The shape widened by `metres` on the ellipsoid, `steps` segments to a quarter circle as Turf's default, or undefined
 *  where JSTS gives nothing (a negative distance that consumes the shape). */
export function bufferGeometry(geometry:Geometry,metres:number,steps=8):Geometry|undefined{
  // THE CENTRE AS TURF TOOK IT (@turf/center): the middle of the shape's bounding box.
  let w=Infinity,so=Infinity,e=-Infinity,n=-Infinity;
  mapCoords(geometry.coordinates,p=>{if(p[0]!<w)w=p[0]!;if(p[0]!>e)e=p[0]!;if(p[1]!<so)so=p[1]!;if(p[1]!>n)n=p[1]!;return p;});
  const about:Position=[(w+e)/2,(so+n)/2];
  const projection=azimuthalEquidistant(about);
  const projected={type:geometry.type,coordinates:mapCoords(geometry.coordinates,p=>projection.forward(p))};
  const written=new GeoJSONWriter().write(BufferOp.bufferOp(new GeoJSONReader().read(projected),metres,steps));
  if(isNaNCoords(written.coordinates))return undefined;
  return {type:written.type,coordinates:mapCoords(written.coordinates,p=>projection.inverse(p))};
}
