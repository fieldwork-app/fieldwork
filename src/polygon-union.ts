/** THE UNION OF MANY POLYGONS, AND THE INTERSECTION OF TWO SETS, in the kernel (gis-kernel-8, 2026-12-11): i_overlay 9.3.0 snaps every coordinate to a
 *  64-bit integer grid over the input's extent and computes there, all parts at once, so the answer does not depend on the
 *  order they arrive in. It replaced polyclip-ts's pairwise union under the isochrone's corridor and Buffer point's
 *  dissolve: on the Snow isochrone's four bands, the same polygons and holes, the areas within 0.004 m², in 276 ms
 *  against 8,672 (docs/audits/efficiency-and-effectiveness-gains.md).
 *
 *  Planar: what it is given is unioned as x and y, in whatever units they are, as polyclip-ts did. Each polygon's outer
 *  ring is turned anticlockwise and its holes clockwise before the union, so a ring's direction as given does not
 *  matter; out, outer rings are anticlockwise and holes clockwise, as RFC 7946 asks, and every ring is closed. */
import {kernelHere} from './kernel-handle.js';
import type {Position} from './types.js';

export type PolygonRings=Position[][];

/** Every polygon of both sets written for the kernel: the first as kinds 0 and 1, the second as 2 and 3. */
function write(first:readonly PolygonRings[],second:readonly PolygonRings[]):boolean{
  const k=kernelHere();
  let rings=0,points=0;
  for(const polygon of [...first,...second])for(const ring of polygon){rings++;points+=ring.length;
    // A COORDINATE THAT IS NOT A NUMBER is refused here, by name: in the kernel it stopped the union with a trap
    // (Gemini's review of PR #44, 2026-12-11).
    for(const p of ring)if(!Number.isFinite(p[0])||!Number.isFinite(p[1]))
      throw new Error(`A polygon has a coordinate that is not a number (${p[0]}, ${p[1]}), so it cannot be combined or clipped.`);}
  if(!rings)return false;
  if(!k.union_prepare(rings,points))throw new Error(`${points.toLocaleString('en')} points are more than the kernel's memory holds for a union.`);
  const counts=new Uint32Array(k.memory.buffer,k.union_ptr(0),rings),kinds=new Uint32Array(k.memory.buffer,k.union_ptr(1),rings);
  const xy=new Float64Array(k.memory.buffer,k.union_ptr(2),2*points);
  let r=0,q=0;
  for(const [set,offset] of [[first,0],[second,2]] as const)for(const polygon of set)polygon.forEach((ring,i)=>{
    counts[r]=ring.length;kinds[r++]=offset+(i===0?0:1);
    for(const p of ring){xy[q++]=p[0]!;xy[q++]=p[1]!;}
  });
  return true;
}
function read(count:number,what:string):PolygonRings[]{
  const k=kernelHere();
  if(count===0xffffffff)throw new Error(`The ${what} needs more memory than the kernel could have.`);
  const at=k.union_result(),memory=k.memory.buffer,[ringsOut,pointsOut]=new Uint32Array(memory,at,2);
  const sizes=new Uint32Array(memory,at+8,ringsOut!),roles=new Uint32Array(memory,at+8+4*ringsOut!,ringsOut!);
  const coords=new Float64Array(memory,at+8+8*ringsOut!,2*pointsOut!);
  const result:PolygonRings[]=[];
  let p=0;
  for(let i=0;i<ringsOut!;i++){
    const ring:Position[]=[];
    for(let j=0;j<sizes[i]!;j++,p++)ring.push([coords[2*p]!,coords[2*p+1]!]);
    if(roles[i]===0||!result.length)result.push([ring]);else result.at(-1)!.push(ring);
  }
  return result;
}

/** The ground any of the polygons covers. */
export function unionPolygons(polygons:readonly PolygonRings[]):PolygonRings[]{
  if(!write(polygons,[]))return [];
  return read(kernelHere().union_run(),`union of ${polygons.length.toLocaleString('en')} polygons`);
}

/** The ground both sets cover: the union of the first met with the union of the second, as polyclip-ts's intersection
 *  of two multipolygons was. */
export function intersectPolygons(first:readonly PolygonRings[],second:readonly PolygonRings[]):PolygonRings[]{
  if(!first.length||!second.length||!write(first,second))return [];
  return read(kernelHere().intersect_run(),'intersection');
}

/** The ground the first set covers and the second does not (earth-10, 0.228, 2026-12-12): an area narrowed by the
 *  union of its boundary's buffers. */
export function differencePolygons(first:readonly PolygonRings[],second:readonly PolygonRings[]):PolygonRings[]{
  if(!first.length||!write(first,second))return [];
  return read(kernelHere().difference_run(),'difference');
}

/** OPEN PATHS WIDENED (0.238 item 13): by `halfWidth` either side, round joins and ends, each arc cut into segments of
 *  at most `arcAngle` radians, as one union, in the kernel. Planar, in whatever units they are, as the union is. */
export function strokeLines(lines:readonly Position[][],halfWidth:number,arcAngle:number):PolygonRings[]{
  const k=kernelHere() as unknown as Record<string,(...a:number[])=>number>&{memory:WebAssembly.Memory};
  let points=0;for(const l of lines)points+=l.length;
  if(!lines.length)return [];
  if(!k.union_prepare!(lines.length,points))throw new Error(`${points.toLocaleString('en')} points are more than the kernel's memory holds for widening lines.`);
  const counts=new Uint32Array(k.memory.buffer,k.union_ptr!(0),lines.length),kinds=new Uint32Array(k.memory.buffer,k.union_ptr!(1),lines.length);
  const xy=new Float64Array(k.memory.buffer,k.union_ptr!(2),2*points);
  let q=0;lines.forEach((l,i)=>{counts[i]=l.length;kinds[i]=0;for(const p of l){xy[q++]=p[0]!;xy[q++]=p[1]!;}});
  return read(k.stroke_run!(halfWidth,arcAngle),'stroke');
}
