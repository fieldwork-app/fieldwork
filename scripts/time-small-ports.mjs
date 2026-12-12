/** THE THREE SMALL KERNEL CANDIDATES, TIMED (TODO item 4, 2026-12-11; docs/audits/kernel-coverage-audit.md): bilinear
 *  sampling, the convex hull and the donut displacement, each at sizes Fieldwork meets and well past them. Prints the
 *  median of `--runs` runs per case. Seeded, so the same points every time. Run before the port (the TypeScript) and
 *  after (the hull and the donut in the kernel; bilinear sampling stayed TypeScript, and the grid copy is timed to show
 *  what a kernel call would first need). */
import {bilinearAt} from '../build/sample-raster.js';
import {hullOf} from '../build/convex-hull.js';
import {moveDonut} from '../build/geoprivacy.js';

const runs=Number(process.argv.find(a=>a.startsWith('--runs='))?.slice(7)??7);
let state=12345;const random=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};
const median=(f)=>{const t=[];for(let i=0;i<runs;i++){const s=performance.now();f();t.push(performance.now()-s);}t.sort((a,b)=>a-b);return t[(runs-1)>>1];};
const show=(name,ms)=>console.log(`${name}: ${ms.toFixed(2)} ms`);

// Bilinear: a 0.1° world grid (3,600 × 1,800) read at n points.
const width=3600,height=1800,values=new Float64Array(width*height).map(()=>random()*1000);
const grid={metadata:{origin:[-180,90],resolution:[0.1,-0.1],width,height,crs:'EPSG:4326'},values};
const isNoData=v=>v===null||!Number.isFinite(v);
for(const n of [1_000,100_000]){
  const pts=Array.from({length:n},()=>[-179+random()*358,-89+random()*178]);
  show(`bilinear, ${n.toLocaleString('en')} points`,median(()=>{let s=0;for(const p of pts){const v=bilinearAt(grid,p,isNoData);if(typeof v==='number')s+=v;}return s;}));
}
show('copying the grid once (what a kernel call would need first)',median(()=>new Float64Array(values)));

// Hull: n points scattered over a UTM zone, in metres.
for(const n of [1_000,100_000,1_000_000]){
  const pts=Array.from({length:n},()=>[200_000+random()*600_000,random()*9_000_000]);
  show(`hull, ${n.toLocaleString('en')} points`,median(()=>hullOf(pts)));
}

// Donut: n points moved 50 to 500 m.
for(const n of [1_000,100_000]){
  const input={type:'FeatureCollection',features:Array.from({length:n},(_,i)=>({type:'Feature',id:String(i),properties:{},geometry:{type:'Point',coordinates:[-0.14+random()*0.01,51.51+random()*0.01]}}))};
  show(`donut, ${n.toLocaleString('en')} points`,median(()=>moveDonut(input,{label:'m',innerM:50,outerM:500,seed:7})));
}
