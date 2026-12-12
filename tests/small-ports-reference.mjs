/** THE CONVEX HULL AND THE DONUT'S MOVE AS TYPESCRIPT RAN THEM until 2026-12-11 (src/convex-hull.ts `hullOf` and
 *  src/geoprivacy.ts `moveDonut` at 90ce856b, types stripped), kept as the reference kernel/src/hull.rs and
 *  kernel/src/donut.rs are held to: tests/small-ports-kernel.test.mjs. Not used by the application. */
import {destination} from '../build/earth.js';

const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
export function hullOfReference(projected){
  const points=[...projected].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const unique=points.filter((p,i)=>i===0||p[0]!==points[i-1][0]||p[1]!==points[i-1][1]);
  if(unique.length<3)return null;
  const half=(source)=>{const out=[];
    for(const p of source){while(out.length>=2&&cross(out[out.length-2],out[out.length-1],p)<=0)out.pop();out.push(p);}
    out.pop();return out;};
  const ring=[...half(unique),...half([...unique].reverse())];
  if(ring.length<3)return null;
  return [...ring,ring[0]];
}
function rng(seed){let state=seed>>>0;return ()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};}
export function moveDonutReference(coordinates,innerM,outerM,seed){
  const random=rng(seed);
  return coordinates.map(c=>{const angle=2*Math.PI*random(),distance=innerM+(outerM-innerM)*random();
    return destination(c,angle*180/Math.PI,distance);});
}
