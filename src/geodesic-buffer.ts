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
import {unionPolygons,differencePolygons,type PolygonRings} from './polygon-union.js';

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

/** One projection about `about`: the shape widened there by JSTS and brought back, longitudes continuous about `keep`. */
function bufferAbout(geometry:Geometry,about:Readonly<Position>,keep:number,metres:number,steps:number):Geometry|undefined{
  const projection=azimuthalEquidistant(about);
  const projected={type:geometry.type,coordinates:mapCoords(geometry.coordinates,p=>projection.forward(p))};
  const written=new GeoJSONWriter().write(BufferOp.bufferOp(new GeoJSONReader().read(projected),metres,steps));
  if(!written||!holdsPosition(written.coordinates))return undefined;
  const near=(lon:number)=>keep+(((lon-keep)+540)%360-180);
  return {type:written.type,coordinates:mapCoords(written.coordinates,p=>{const [x,y]=projection.inverse(p);return [near(x!),y!];})};
}

/** A LONG SHAPE IN PIECES (earth-10, 0.228, 2026-12-12): one projection keeps distances true only from its centre, so
 *  a 50 km buffer of Cape Town to Cairo came out 47.4 km wide in places. A shape reaching more than ONE_PROJECTION_M
 *  from its centre is cut along its lines (an area's boundary, every ring) into pieces of at most PIECE_M, each
 *  buffered about its own centre, and the pieces unioned in the kernel; an area is then joined with them, or narrowed
 *  by them for a negative distance. A 600 km line was within 0.03% in one projection, so pieces of 200 km are well
 *  inside that. Edges longer than a piece are cut straight in longitude and latitude, the line GeoJSON draws. */
const ONE_PROJECTION_M=100_000,PIECE_M=200_000,PIECE_EDGE_M=PIECE_M/8;
const haversine=(a:Readonly<Position>,b:Readonly<Position>)=>{
  const s=Math.sin((b[1]!-a[1]!)*RAD/2)**2+Math.cos(a[1]!*RAD)*Math.cos(b[1]!*RAD)*Math.sin((b[0]!-a[0]!)*RAD/2)**2;
  return 12_742_000*Math.asin(Math.min(1,Math.sqrt(s)));
};
/** A line's positions cut into runs of at most PIECE_M, each run sharing its first position with the last one's end. */
function pieces(line:Position[]):Position[][]{
  const finite=line.filter(p=>Number.isFinite(p[0])&&Number.isFinite(p[1]));
  if(finite.length<2)return finite.length?[finite]:[];
  const out:Position[][]=[];let run:Position[]=[finite[0]!],length=0;
  for(let i=1;i<finite.length;i++){
    const a=finite[i-1]!,b=finite[i]!,n=Math.max(1,Math.ceil(haversine(a,b)/PIECE_EDGE_M));
    for(let j=1;j<=n;j++){
      const p:Position=[a[0]!+(b[0]!-a[0]!)*j/n,a[1]!+(b[1]!-a[1]!)*j/n],prev=run.at(-1)!;
      length+=haversine(prev,p);run.push(p);
      if(length>=PIECE_M){out.push(run);run=[p];length=0;}
    }
  }
  if(run.length>1)out.push(run);
  return out;
}
const asPolygons=(g:Geometry|undefined):PolygonRings[]=>!g?[]:g.type==='Polygon'?[g.coordinates as PolygonRings]
  :g.type==='MultiPolygon'?g.coordinates as PolygonRings[]:[];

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
  const near=(lon:number)=>about[0]!+(((lon-about[0]!)+540)%360-180);
  const areal=geometry.type==='Polygon'||geometry.type==='MultiPolygon';
  let reach=0;
  mapCoords(geometry.coordinates,p=>{if(Number.isFinite(p[0])&&Number.isFinite(p[1]))reach=Math.max(reach,haversine(about,[near(p[0]!),p[1]!]));return p;});
  const lines=geometry.type==='LineString'||geometry.type==='MultiPoint'?(geometry.type==='MultiPoint'?(geometry.coordinates as Position[]).map(p=>[p]):[geometry.coordinates as Position[]])
    :geometry.type==='MultiLineString'||geometry.type==='Polygon'?geometry.coordinates as Position[][]
    :geometry.type==='MultiPolygon'?(geometry.coordinates as Position[][][]).flat():undefined;
  if(reach<=ONE_PROJECTION_M||!lines||metres===0||(metres<0&&!areal))return bufferAbout(geometry,about,about[0]!,metres,steps);
  const width=Math.abs(metres),parts:PolygonRings[]=[];
  for(const line of lines)for(const piece of pieces(line.map(p=>[near(p[0]!),p[1]!] as Position))){
    let w=Infinity,e=-Infinity,s2=Infinity,n2=-Infinity;
    for(const p of piece){w=Math.min(w,p[0]!);e=Math.max(e,p[0]!);s2=Math.min(s2,p[1]!);n2=Math.max(n2,p[1]!);}
    const shape:Geometry=piece.length===1?{type:'Point',coordinates:piece[0]}:{type:'LineString',coordinates:piece};
    parts.push(...asPolygons(bufferAbout(shape,[(w+e)/2,(s2+n2)/2],about[0]!,width,steps)));
  }
  const area=areal?asPolygons({type:geometry.type,coordinates:mapCoords(geometry.coordinates,p=>[near(p[0]!),p[1]!])}):[];
  const polygons=metres>0?unionPolygons([...area,...parts]):differencePolygons(area,parts);
  if(!polygons.length)return undefined;
  return polygons.length===1?{type:'Polygon',coordinates:polygons[0]}:{type:'MultiPolygon',coordinates:polygons};
}
