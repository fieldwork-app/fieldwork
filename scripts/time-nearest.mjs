/** NEAREST NEIGHBOUR AND DEDUPLICATION'S PAIRS, TIMED (gis-kernel-7, 2026-12-11; docs/audits/kernel-coverage-audit.md).
 *  The nearest of m candidates to each of n points, over a 10° square in eastern DRC; and Deduplicate records over two
 *  layers of n/2 points each, blocked at 500 m. Seeded, so the same points every time; the median of `--runs` runs. */
import {nearestOf} from '../build/nearest-neighbour.js';
import {deduplicatePoints} from '../build/deduplicate-points.js';

const runs=Number(process.argv.find(a=>a.startsWith('--runs='))?.slice(7)??3);
let state=7;const random=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};
const median=f=>{const t=[];for(let i=0;i<runs;i++){const s=performance.now();f();t.push(performance.now()-s);}t.sort((a,b)=>a-b);return t[(runs-1)>>1];};
const at=()=>[20+random()*10,-5+random()*10];

for(const [n,m] of [[200,200],[1000,1000],[5000,2000]]){
  const points=Array.from({length:n},at),candidates=Array.from({length:m},()=>({geometry:{coordinates:at()}}));
  console.log(`nearest, ${n.toLocaleString('en')} points × ${m.toLocaleString('en')} candidates: ${median(()=>{for(const p of points)nearestOf(p,candidates,c=>c.geometry.coordinates);}).toFixed(0)} ms`);
}
for(const n of [1000,4000]){
  const layer=(id)=>({sourceNodeId:id,label:id,features:Array.from({length:n/2},(_,i)=>({type:'Feature',id:`${id}${i}`,
    properties:{name:`Site ${i}`},geometry:{type:'Point',coordinates:at()}}))});
  const layers=[layer('a'),layer('b')];
  const params={nameField:'name',nameMatch:'fuzzy',fuzzyThreshold:0.9,blockDistanceM:500,nearDistanceM:100,matchThreshold:2,reviewThreshold:1};
  console.log(`deduplicate, ${n.toLocaleString('en')} records in two layers: ${median(()=>deduplicatePoints(layers,params)).toFixed(0)} ms`);
}
