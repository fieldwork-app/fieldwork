import {geodesicMetres} from './earth.js';
import {kernelHere} from './kernel-handle.js';
import type {Position,CandidateCondition,NamedCandidate} from './types.js';

/** Nearest-neighbour with distance, once.
 *
 *  Three widgets implemented this separately — `nearest`, `access` and `slr_site_assignment` —
 *  which [the widget audit](../docs/audits/widget_audit.md) recorded as a D2 duplicate on
 *  2026-10-09 and which survived because D2 detected without deciding
 *  ([103](../docs/experiments/103-duplicates-should-merge.md)). `nearest` is the general one; the
 *  other two add domain, and all three now call this.
 *
 *  What stays with the callers is deliberate. Each pre-filters its candidates — `access` to
 *  facilities meeting an evidence threshold, `slr_site_assignment` to sites the projection extract
 *  can answer for — and each shapes the result into its own value with its own wording for why
 *  a point could not be matched. Those are the domain. The search is not. */

/** The geodesic distance in kilometres on the WGS84 ellipsoid (kernel/src/geodesic.rs, Karney's, since 2026-12-02;
 *  gis-kernel-6). Until then great-circle on a sphere of 6,371.0088 km, which read −0.11% to +0.56% against the
 *  geodesic, worst at the equator (experiment 101). `core.ts` re-exports it for existing callers. */
export function distanceKm(a:Position,b:Position):number{
  return geodesicMetres(a,b)/1000;
}


/** Does a candidate satisfy every condition? Conditions are conjunctive, which is the rule
 *  builder's `all` group and the only combinator `access`'s filter ever needed.
 *
 *  A candidate missing the attribute a condition names **fails** the condition rather than passing
 *  it. That is the stricter reading and it is the right one here: a candidate whose evidence level
 *  is unrecorded has not met a minimum evidence level, and treating an absent attribute as
 *  satisfying a filter would quietly widen the search. */
/** WHICH CANDIDATES A POINT NAMES (0.217): those whose column holds the value the point's column does, compared as
 *  written, trimmed. A point naming nothing, or a name no candidate carries, gets a reason and no candidate: the
 *  nearest is never put in its place. */
export function namedBy<T extends {properties:Record<string,unknown>}>(point:Record<string,unknown>,candidates:T[],
  named:NamedCandidate):{among:T[];reason?:string}{
  const value=String(point[named.pointColumn]??'').trim();
  if(!value)return {among:[],reason:`This point's ${named.pointColumn} is empty, so it names no candidate.`};
  const among=candidates.filter(c=>String(c.properties[named.candidateColumn]??'').trim()===value);
  return among.length?{among}:{among,reason:`No candidate's ${named.candidateColumn} is ${value}.`};
}
export function satisfies(attributes:Record<string,unknown>|undefined,conditions:CandidateCondition[]|undefined):boolean{
  if(!conditions?.length)return true;
  return conditions.every(condition=>{
    const value=attributes?.[condition.field];
    const present=condition.values.some(allowed=>allowed===value);
    return condition.comparator==='in'?present:value!==undefined&&!present;
  });
}
export interface NearestMatch<T> {candidate:T; kilometres:number}

/** The candidate nearest `from`, or null when there is nothing to match against.
 *
 *  Returns null rather than throwing, because every caller has its own thing to say about why a
 *  point went unmatched and each says it to a practitioner. A thrown error would take that away.
 *
 *  Ties go to the first candidate in the given order, which makes the result depend on the
 *  caller's ordering. That is only safe because it is stable: `nearest` keeps the layer's order,
 *  and check 19 measured the smallest margin between first and second place in the Soho fixture
 *  at 0.43 m, so a tie is near enough to arrive that the ordering is worth being deliberate
 *  about rather than incidental. */
export function nearestOf<T>(
  from:Position, candidates:readonly T[], positionOf:(candidate:T)=>Position|null|undefined,
  distance:(a:Position,b:Position)=>number=distanceKm,
):NearestMatch<T>|null{
  const placed:T[]=[],positions:Position[]=[];
  // A position that is not a number is no position (Gemini's review of PR #44, 2026-12-11): it had been the nearest at NaN km.
  for(const candidate of candidates){const position=positionOf(candidate);if(position&&Number.isFinite(position[0])&&Number.isFinite(position[1])){placed.push(candidate);positions.push(position);}}
  if(!placed.length)return null;
  if(distance!==distanceKm){
    let best:NearestMatch<T>|null=null;
    placed.forEach((candidate,i)=>{const kilometres=distance(from,positions[i]!);if(!best||kilometres<best.kilometres)best={candidate,kilometres};});
    return best;
  }
  // IN THE KERNEL (gis-kernel-7, 2026-12-11; kernel/src/nearest.rs): each candidate given a lower bound first, the geodesic
  // solved only where the bound cannot rule it out. The same candidate and kilometres as the loop it replaced, ties to
  // the first (tests/nearest-kernel.test.mjs); 5,000 points against 2,000 candidates in the time stated there.
  const k=kernelHere(),m=placed.length;
  if(!k.nearest_prepare(m))throw new Error(`${m.toLocaleString('en')} candidates are more than the kernel's memory holds.`);
  const point=new Float64Array(k.memory.buffer,k.nearest_ptr(0),2);point[0]=from[0]!;point[1]=from[1]!;
  const at=new Float64Array(k.memory.buffer,k.nearest_ptr(1),2*m);
  positions.forEach((p,i)=>{at[2*i]=p[0]!;at[2*i+1]=p[1]!;});
  k.nearest_run();
  const answer=new Float64Array(k.memory.buffer,k.nearest_ptr(2),2);
  // None, where the point itself is not a number.
  return answer[0]!<0?null:{candidate:placed[answer[0]!]!,kilometres:answer[1]!};
}
