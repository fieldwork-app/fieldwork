import type {Position,Boundary,SpatialRelation} from './types.js';
import {kernelHere} from './kernel-handle.js';
import * as polygonClipping from 'polyclip-ts';

/** THE AREA AS THE KERNEL READS IT, flattened once per outline: its coordinates, each part's first ring and each ring's
 *  first vertex. Kept by the coordinates array, so an outline is flattened once however many points are asked of it. */
interface Flat {coords:Float64Array; polygons:Uint32Array; rings:Uint32Array}
const flattened=new WeakMap<object,Flat>();
function flat(boundary:Boundary):Flat{
  const key=boundary.coordinates as unknown as object,held=flattened.get(key);
  if(held)return held;
  const parts=(boundary.type==='Polygon'?[boundary.coordinates]:boundary.coordinates) as Position[][][];
  const coords:number[]=[],polygons:number[]=[],rings:number[]=[];
  for(const poly of parts){polygons.push(rings.length);
    for(const ring of poly){rings.push(coords.length/2);for(const [x,y] of ring)coords.push(x!,y!);}}
  polygons.push(rings.length);rings.push(coords.length/2);
  const out={coords:Float64Array.from(coords),polygons:Uint32Array.from(polygons),rings:Uint32Array.from(rings)};
  flattened.set(key,out);
  return out;
}
const RELATIONS:SpatialRelation[]=['Outside','Boundary','Inside','MissingLocation'];

/** WHERE EACH POINT STANDS TO THE AREA, by the kernel (kernel/src/relation.rs, since 2026-12-02; gis-kernel-3): the method
 *  turf's booleanPointInPolygon used, Hao's test with Shewchuk's exact orientation, asked once rather than twice. */
export function pointRelations(points:readonly (Position|null|undefined)[],boundary:Boundary):SpatialRelation[]{
  const f=flat(boundary),n=points.length,kernel=kernelHere();
  if(!n)return [];
  if(!kernel.relation_prepare(f.polygons.length-1,f.rings.length-1,f.coords.length/2,n))throw new Error('There is not enough memory to place these points.');
  new Float64Array(kernel.memory.buffer,kernel.relation_ptr(0),f.coords.length).set(f.coords);
  const at=new Float64Array(kernel.memory.buffer,kernel.relation_ptr(1),n*2);
  points.forEach((p,i)=>{at[i*2]=p&&p.length>=2&&typeof p[0]==='number'?p[0]:NaN;at[i*2+1]=p&&p.length>=2&&typeof p[1]==='number'?p[1]:NaN;});
  new Uint32Array(kernel.memory.buffer,kernel.relation_ptr(2),f.polygons.length).set(f.polygons);
  new Uint32Array(kernel.memory.buffer,kernel.relation_ptr(3),f.rings.length).set(f.rings);
  if(!kernel.relation_run(n))throw new Error('First and last coordinates in a ring must be the same');
  return Array.from(new Uint8Array(kernel.memory.buffer,kernel.relation_ptr(4),n),r=>RELATIONS[r]!);
}

export function pointRelation(coordinates:Position|null|undefined,boundary:Boundary):SpatialRelation{
  // A PAIR THAT IS NOT TWO FINITE NUMBERS IS NO LOCATION. `[NaN,NaN]` reaches here from a source
  // whose coordinate column would not parse, and it used to be called Outside -- because
  // turf's `booleanPointInPolygon`, then asked, answered false for it, as it answers false for anything it cannot
  // place. The record was then carried as an excluded point and handed to Leaflet, which refused
  // it: "Invalid LatLng object: (NaN, NaN)", reported 2026-10-21 on a map of three facility
  // sources. ONE unparseable record stopped the whole run.
  //
  // Outside is a finding about a place. A coordinate that is not a number is a finding about the
  // DATA, and the two must not be confused -- which is the same distinction the clip draws
  // between its `outside` and `missing` counts.
  if(!coordinates||coordinates.length<2||!Number.isFinite(coordinates[0])||!Number.isFinite(coordinates[1]))return 'MissingLocation';
  return pointRelations([coordinates],boundary)[0]!;
}

/** The standard name for each relation this project computes, stated once.
 *
 *  `SpatialRelation` is this project's vocabulary — `Inside`, `Boundary`, `Outside` — and OGC
 *  Simple Features named those first: `within`, `touches`, `disjoint`, as the DE-9IM predicates
 *  GeoSPARQL exposes. So one fact travels in two vocabularies, `fw:spatialRelation` for the rules
 *  to read and `geo:sf*` for a reader to audit, and the dictionary between them was **written
 *  twice** — in `spatial-coverage.ts` and `map-output.ts`. A duplicated dictionary is the
 *  measurable cost of having invented a parallel name, so it lives here, once.
 *
 *  `MissingLocation` has no entry, and cannot: DE-9IM has no predicate for an absent geometry,
 *  which is independent evidence for what was argued separately — a missing geometry is not a
 *  spatial relation and does not belong in this vocabulary.
 *
 *  Why the parallel vocabulary exists at all is not laziness: the standard predicate is **binary**,
 *  `?record geo:sfWithin ?area`, and the rule builder's authored condition is a subject attribute.
 *  Until that form admits relational conditions, the rules need the attribute form.
 *  See docs/research/ogc-standards-assessment-2026-10-12.md. */
export const GEOSPARQL_PREDICATE:Readonly<Record<Exclude<SpatialRelation,'MissingLocation'>,string>>=
  Object.freeze({Inside:'sfWithin',Boundary:'sfTouches',Outside:'sfDisjoint'});

/** AN AREA'S PARTS TOGETHER (0.215): the polygons of an outline with overlapping parts unioned, for a reader that tests
 *  rings even-odd, which counts ground two parts both cover as outside. Two countries' outlines, drawn by different
 *  authorities, overlap along the border, where the roads cross. One part is returned as it is. */
export function partsTogether(boundary:Boundary):Position[][][]{
  if(boundary.type!=='MultiPolygon')return [boundary.coordinates as Position[][]];
  if(boundary.coordinates.length<2)return boundary.coordinates as Position[][][];
  return polygonClipping.union(...(boundary.coordinates.map(p=>[p]) as unknown as [polygonClipping.Geom,...polygonClipping.Geom[]])) as unknown as Position[][][];
}
