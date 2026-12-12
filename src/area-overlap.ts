/** CAN THIS OUTLINE BE MEASURED BY ADDING ITS PARTS? (Copilot's reviews of PR #15, six rounds.) Not where two parts share
 *  ground, nor where a hole lies outside its part or two holes overlap: adding the parts would count shared ground twice, and subtracting a
 *  stray hole would take away ground the part never covered. A published outline is kept as published for showing and
 *  joining; this asks only whether it can be measured. Measure area's run and Configure…'s preview both ask it.
 *
 *  Each round found a case the last check missed: one part inside another; edges that cross; overlaps along shared lines
 *  and identical parts; a hole outside its part; holes overlapping, and a part filling a hole wrongly refused; a ring crossing itself, and a hole crossing a
 *  concave shell between the points probed. Clipping each pair of parts with polyclip-ts settles all of them by area,
 *  and took 544 seconds for the world's 5,353 holes alone (measured 2026-12-01), so this answers the same questions by
 *  points, cheaply:
 *  - no ring crosses itself;
 *  - a hole is outside its part where any of its vertices or edge midpoints is outside the part's shell, or where its
 *    edges cross the shell's, and two holes
 *    of one part share ground as two parts do;
 *  - two parts share ground where a vertex or an edge midpoint of one lies strictly inside the other (not in its hole),
 *    where their edges properly cross, or where all of one's outline lies on the other's shell (identical parts); a part
 *    whose outline lies wholly on one of another's holes fills that hole, and shares nothing.
 *  Edge midpoints catch two parts overlapping along shared lines, whose vertices all lie on each other's outlines. Parts
 *  that only touch, as neighbouring municipalities do along a border, have nothing strictly inside each other and are
 *  measured. Only parts whose boxes meet are compared, and every ring is indexed in bands of latitude, so a point is
 *  tested against the few edges near it. */
import type {Boundary,Position} from './types.js';
import {kernelHere} from './kernel-handle.js';

/** IN THE KERNEL SINCE 2026-12-11 (gis-kernel-5): kernel/src/overlap.rs is this file's checks, ported function by
 *  function, so the first fault found and its message are the ones the TypeScript found. Held to it over geoBoundaries'
 *  233 countries (scripts/time-area-overlap.mjs --answers) and the review rounds' cases in tests/published-outlines. */
const FAULTS:Record<number,string>={
  1:'A ring of this outline crosses itself, as it was published, so its area would be neither side\'s.',
  2:'A ring of this outline runs back along itself, as it was published, so its area would count that ground twice.',
  3:'A hole in this outline lies outside its part, as it was published, so its area would take away ground the part never covered.',
  4:'Two holes in one part of this outline share ground, as it was published, so its area would take that ground away twice.',
  5:'Two parts of this outline share ground, as it was published, so its area would count that ground twice.'};

export function measurementFault(boundary:Boundary|undefined|null):string|null{
  if(!boundary||(boundary.type!=='Polygon'&&boundary.type!=='MultiPolygon'))return null;
  const parts=(boundary.type==='Polygon'?[boundary.coordinates]:boundary.coordinates) as Position[][][];
  let vertices=0,ringCount=0;for(const part of parts){ringCount+=part.length;for(const ring of part)vertices+=ring.length;}
  const kernel=kernelHere();
  if(!kernel.overlap_prepare(parts.length,ringCount,vertices))throw new Error('There is not enough memory to check this outline.');
  const coords=new Float64Array(kernel.memory.buffer,kernel.overlap_ptr(0),vertices*2);
  const polygons=new Uint32Array(kernel.memory.buffer,kernel.overlap_ptr(1),parts.length+1);
  const rings=new Uint32Array(kernel.memory.buffer,kernel.overlap_ptr(2),ringCount+1);
  let v=0,r=0;
  parts.forEach((part,k)=>{polygons[k]=r;for(const ring of part){rings[r++]=v;for(const p of ring){coords[v*2]=p[0]!;coords[v*2+1]=p[1]!;v++;}}});
  polygons[parts.length]=r;rings[r]=v;
  const answer=kernel.overlap_run();
  if(answer<0)throw new Error('A ring of this outline has fewer than two points.');
  return FAULTS[answer]??null;
}
