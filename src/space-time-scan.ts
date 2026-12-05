/** A SPACE-TIME PERMUTATION SCAN (experiment 200, Detect): were there more cases in some place, over some days, than the
 *  rest of the line list would lead one to expect?
 *
 *  The practitioner, 2026-11-09: *"Under detect can we add a cluster detection widget like SatScan?"* This is the
 *  retrospective space-time permutation model (Kulldorff and others, 2005), for a line list of cases with a date and a
 *  place and no population at risk. Circles over places, windows over time:
 *
 *  - every circle around each place, growing a place at a time until it holds a stated share of the cases or reaches
 *    a stated radius; places at the same distance join together, because a circle cannot hold one and not the other;
 *  - every run of consecutive days (or weeks) up to a stated share of the study period;
 *  - for each circle and run, the cases observed in both, against those expected if when a case happened had nothing to
 *    do with where: the circle's cases over the whole period times the run's cases everywhere, over all cases;
 *  - the most unusual is scored by the likelihood ratio, and tested by shuffling the dates across the fixed places
 *    many times and seeing how often a shuffle gives a higher maximum anywhere. The shuffle's random stream is seeded
 *    and recorded, so the same run gives the same p-value.
 *
 *  Secondary clusters are reported as SaTScan reports them by default: in order of score, each only where it shares no
 *  place with one already reported, and each tested against the same maximum, which is conservative.
 *
 *  What the model cannot see: a place where people simply live more densely is not a cluster here, because only the
 *  timing is compared across places. And a rise everywhere at once is not a cluster either. Nothing is dropped: a
 *  record without a readable date or a location, or outside the study period, is counted and named. */
import {geodesicCircle,geodesicMetres} from './earth.js';
import {KERNEL_BASE64} from './kernel-bytes.js';
import type {Kernel} from './kernel.js';
import type {PointCollection,Position} from './types.js';
import {lowest,highest} from './extremes.js';

export interface ScanSettings {
  dateField:string;
  unit:'day'|'week';
  /** The largest circle, as a share of all cases (SaTScan's default 0.5) and, where given, a radius in km. */
  maxCaseShare:number; maxRadiusKm?:number;
  /** The longest run of days or weeks, as a share of the study period (SaTScan's default 0.5). */
  maxTimeShare:number;
  replications:number; seed:number;
  /** The study period, where it is not the first to the last date in the data. ISO dates. */
  start?:string; end?:string;
  /** How many clusters to report at most, the most likely first. */
  report?:number;
  /** PROSPECTIVE: only runs ending on the last day of the study period, as SaTScan's prospective scan: is something
   *  happening now, rather than was there ever a cluster. The day-by-day replay runs this once a day. */
  prospective?:boolean;
  /** SHUFFLE ONLY UNTIL THE ANSWER IS CLEAR (Besag and Clifford 1991; TODO 17, 2026-11-10; built 2026-11-14): once
   *  STOP_AFTER shuffles have scored at least as high as the most likely cluster, it cannot be significant at any
   *  conventional level, and the rest would only refine a large p-value. On by default; false runs every shuffle. */
  stopEarly?:boolean;
  /** Where the shuffles run: the Rust kernel (the default), or this module's own loop, kept to check one against the
   *  other. Not offered in the dialog. */
  engine?:'kernel'|'script';
}
/** How many shuffles scoring at least as high end the test (Besag and Clifford's h). */
export const STOP_AFTER=50;
export interface ScanCluster {
  rank:number; start:string; end:string; units:number;
  center:Position; radiusKm:number; places:Position[]; caseIds:string[];
  observed:number; expected:number; ratio:number; llr:number;
  pValue:number; exceedances:number;
}
export interface ScanResult {
  clusters:ScanCluster[];
  totals:{records:number; cases:number; places:number; bins:number; circles:number; runs:number; windows:number};
  excluded:{noDate:number; noLocation:number; outsidePeriod:number};
  period:{start:string; end:string; unit:'day'|'week'};
  replications:number; seed:number; randomStream:'mulberry32-v1'; longestRunUnits:number; elapsedMs?:number;
  /** Where the test stopped early: the shuffles run, of those asked for. Absent: every shuffle ran. */
  stoppedAt?:number;
  /** Where the shuffles ran: the kernel, or the script. */
  engine:'kernel'|'script';
}

const DAY=86_400_000;
/** PLACES WITHIN 10 CM OF THE SAME DISTANCE ARE AT THE SAME DISTANCE (2026-11-10). Ties were exact to a millionth of a
 *  millimetre, so rounding noise of a few centimetres decided which equidistant houses joined a circle together:
 *  Hagelloch's houses lie on a 2.5 m grid and many are truly equidistant, and moving the whole village 3.7 km west, which
 *  changes no distance, changed one circle (1,347 to 1,346) and one p-value (0.041 to 0.040). Ten centimetres is far
 *  below the data's resolution and far above any rounding, so the circles no longer depend on where the village is. */
export const TIE_KM=1e-4;
/** The geodesic distance in km on the WGS84 ellipsoid (earth.ts; great-circle on a 6,371.0088 km sphere until
 *  2026-12-02, which SaTScan also uses: its documentation gives the sphere's formula). */
export function geodesicKm(a:Position,b:Position):number{
  return geodesicMetres(a,b)/1000;
}
const iso=(ms:number)=>new Date(ms).toISOString().slice(0,10);
const dayOf=(v:unknown):number|null=>{
  const t=v===null||v===undefined?'':String(v).trim();
  if(!/^\d{4}-\d{2}-\d{2}/.test(t))return null;
  const ms=Date.parse(t.slice(0,10)+'T00:00:00Z');return Number.isFinite(ms)?ms:null;
};

/** The seeded random stream, so a recorded seed reproduces a p-value exactly. */
export function mulberry32(seed:number):()=>number{
  let s=seed>>>0;
  return ()=>{s=(s+0x6d2b79f5)>>>0;let v=s;v=Math.imul(v^v>>>15,v|1);v^=v+Math.imul(v^v>>>7,v|61);return((v^v>>>14)>>>0)/4294967296;};
}

/** The log likelihood ratio of the space-time permutation model, for c observed against e expected of n. */
export function llrOf(c:number,e:number,n:number):number{
  if(!(c>e)||e<=0||e>=n)return 0;
  return c*Math.log(c/e)+(n-c>0?(n-c)*Math.log((n-c)/(n-e)):0);
}

export function spaceTimeScan(points:PointCollection,s:ScanSettings,onProgress?:(done:number,of:number)=>void):ScanResult{
  const began=Date.now();
  const excluded={noDate:0,noLocation:0,outsidePeriod:0};
  const startMs=s.start?dayOf(s.start):null,endMs=s.end?dayOf(s.end):null;
  const read:{id:string;ms:number;at:Position}[]=[];
  for(const f of points.features){
    const ms=dayOf(f.properties?.[s.dateField]);
    if(ms===null){excluded.noDate++;continue;}
    const at=f.geometry?.coordinates as Position|undefined;
    if(!at||!Number.isFinite(at[0])||!Number.isFinite(at[1])){excluded.noLocation++;continue;}
    if((startMs!==null&&ms<startMs)||(endMs!==null&&ms>endMs)){excluded.outsidePeriod++;continue;}
    read.push({id:String(f.id),ms,at:[at[0],at[1]]});
  }
  const n=read.length;
  if(n<4)throw new Error(`A space-time scan needs at least 4 cases with a date and a location; ${n} have both.`);
  const first=startMs??lowest(read.map(r=>r.ms)),last=endMs??highest(read.map(r=>r.ms));
  const width=(s.unit==='week'?7:1)*DAY;
  const bins=Math.floor((last-first)/width)+1;

  // Places: one per distinct location, in a fixed order.
  const placeIndex=new Map<string,number>(),places:Position[]=[];
  const caseBin=new Int32Array(n),casePlace=new Int32Array(n);
  read.sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true}));
  read.forEach((r,i)=>{
    const key=`${r.at[0].toFixed(6)},${r.at[1].toFixed(6)}`;
    let p=placeIndex.get(key);
    // RECORDS SHARE A PLACE BY THEIR COORDINATES TO 6 DECIMALS; distances are measured from the place's own recorded
    // coordinates. Measured from the rounded key instead (0.1.1 to 0.3.0), rounding moved each place by up to 4 cm, so
    // which equidistant houses tied depended on where the village sat (2026-11-10, Hagelloch moved 3.7 km west). With
    // distances from the record and ties within `TIE_KM`, it does not.
    if(p===undefined){p=places.length;placeIndex.set(key,p);places.push(r.at);}
    casePlace[i]=p;caseBin[i]=Math.floor((r.ms-first)/width);
  });
  const P=places.length;
  if(P<2||bins<2)throw new Error(`A space-time scan needs cases at 2 places or more, over 2 ${s.unit}s or more; these are at ${P} place${P===1?'':'s'} over ${bins} ${s.unit}${bins===1?'':'s'}.`);
  const placeCases=new Int32Array(P);for(let i=0;i<n;i++)placeCases[casePlace[i]!]++;

  // Circles: around each place, places joined in order of distance, ties together, up to the limits. Each distinct
  // set of places is kept once, at its smallest radius, as a step (center, how many of its ordered places).
  const cap=n*s.maxCaseShare,maxKm=s.maxRadiusKm??Infinity;
  const orders:Int32Array[]=[],distances:Float64Array[]=[];
  const circles:{center:number;size:number;radiusKm:number;cases:number}[]=[];
  const seen=new Set<string>();
  for(let c=0;c<P;c++){
    const order=[...Array(P).keys()].map(p=>({p,d:geodesicKm(places[c]!,places[p]!)})).sort((a,b)=>a.d-b.d||a.p-b.p);
    orders.push(Int32Array.from(order.map(o=>o.p)));distances.push(Float64Array.from(order.map(o=>o.d)));
    let k=0,cases=0;
    while(k<P){
      const d=order[k]!.d;if(d>maxKm+1e-9)break;
      let j=k,add=0;while(j<P&&Math.abs(order[j]!.d-d)<=TIE_KM){add+=placeCases[order[j]!.p]!;j++;}
      if(cases+add>cap+1e-9)break;
      cases+=add;k=j;
      const key=order.slice(0,k).map(o=>o.p).sort((a,b)=>a-b).join(',');
      if(!seen.has(key)){seen.add(key);circles.push({center:c,size:k,radiusKm:d,cases});}
    }
  }
  if(!circles.length)throw new Error('The limits on the circle leave no circle to scan: even one place holds more than the share of cases allowed.');
  const longest=Math.max(1,Math.floor(bins*s.maxTimeShare));
  const runs=(()=>{let r=0;for(let a=0;a<bins;a++)r+=Math.min(longest,bins-a);return r;})();

  // THE SCAN, over one assignment of cases to bins: the highest score anywhere, and every circle's best window when
  // asked for. Counts per bin are built per center a place at a time, so nested circles share the work.
  const byCenter=new Map<number,typeof circles>();
  for(const c of circles)(byCenter.get(c.center)??byCenter.set(c.center,[]).get(c.center)!).push(c);
  const placeBin=new Int32Array(P*bins),timeTotals=new Float64Array(bins+1),acc=new Int32Array(bins),prefix=new Float64Array(bins+1),occupied=new Int32Array(bins);
  type Window={circle:number;a:number;b:number;c:number;e:number;llr:number};
  const scan=(binOf:Int32Array,keep?:Window[]):number=>{
    placeBin.fill(0);const perBin=new Float64Array(bins);
    for(let i=0;i<n;i++){placeBin[casePlace[i]!*bins+binOf[i]!]!++;perBin[binOf[i]!]!++;}
    timeTotals[0]=0;for(let t=0;t<bins;t++)timeTotals[t+1]=timeTotals[t]!+perBin[t]!;
    let best=0;
    for(const [center,list] of byCenter){
      acc.fill(0);const order=orders[center]!;let taken=0;
      for(const circle of list){
        while(taken<circle.size){const p=order[taken++]!;for(let t=0;t<bins;t++)acc[t]!+=placeBin[p*bins+t]!;}
        prefix[0]=0;for(let t=0;t<bins;t++)prefix[t+1]=prefix[t]!+acc[t]!;
        // ONLY RUNS THAT START AND END ON A DAY WITH A CASE IN THE CIRCLE. Trimming an empty day off either end lowers
        // what is expected and leaves what is observed, so the score can only rise: the best run is always among these.
        // Exact, not an approximation, and it is what makes the shuffles fast enough to run in a browser.
        let k=0;for(let t=0;t<bins;t++)if(acc[t]!>0)occupied[k++]=t;
        const share=circle.cases/n;let own=0,ownA=0,ownB=0,ownC=0,ownE=0;
        // Prospective: the run must end on the last day, empty or not; only its start is trimmed to a day with a case.
        const lastBin=bins-1;
        for(let i=0;i<k;i++){
          const a=occupied[i]!;
          if(s.prospective&&lastBin-a>=longest)continue;
          for(let j=s.prospective?k-1:i;j<k;j++){
            const b=s.prospective?lastBin:occupied[j]!;if(b-a>=longest)break;
            const c=prefix[b+1]!-prefix[a]!,e=share*(timeTotals[b+1]!-timeTotals[a]!);
            if(c<=e)continue;
            const l=llrOf(c,e,n);
            if(l>own){own=l;ownA=a;ownB=b;ownC=c;ownE=e;}
          }
        }
        if(own>best)best=own;
        if(keep&&own>0)keep.push({circle:circles.indexOf(circle),a:ownA,b:ownB,c:ownC,e:ownE,llr:own});
      }
    }
    return best;
  };

  const windows:Window[]=[];
  scan(caseBin,windows);
  windows.sort((x,y)=>y.llr-x.llr||y.c-x.c||x.a-y.a);
  const picked:Window[]=[],used=new Set<number>(),limit=s.report??10;
  for(const w of windows){
    if(picked.length>=limit)break;
    const circle=circles[w.circle]!,members=[...orders[circle.center]!.slice(0,circle.size)];
    if(members.some(p=>used.has(p)))continue;
    members.forEach(p=>used.add(p));picked.push(w);
  }

  // THE TEST: dates shuffled across the fixed places, the highest score anywhere each time.
  const random=mulberry32(s.seed),shuffled=Int32Array.from(caseBin),maxima=new Float64Array(s.replications);
  // The same stream as before, shuffle for shuffle, so a test that runs to the end gives the p-value it always gave.
  const top=picked[0]?.llr,early=s.stopEarly!==false&&top!==undefined;
  let ran=s.replications,above=0;
  if(s.engine==='script')for(let r=0;r<s.replications;r++){
    for(let i=n-1;i>0;i--){const j=Math.floor(random()*(i+1));const t=shuffled[i]!;shuffled[i]=shuffled[j]!;shuffled[j]=t;}
    maxima[r]=scan(shuffled);
    if(onProgress&&((r+1)%Math.max(1,Math.floor(s.replications/100))===0||r+1===s.replications))onProgress(r+1,s.replications);
    if(early&&maxima[r]!+1e-9>=top!&&++above>=STOP_AFTER&&r+1<s.replications){ran=r+1;onProgress?.(s.replications,s.replications);break;}
  }
  else ran=kernelTest(s,{n,P,bins,casePlace,caseBin,byCenter,orders,longest,top:early?top!:0},maxima,onProgress);
  const stopped=ran<s.replications;

  const clusters=picked.map((w,index)=>{
    const circle=circles[w.circle]!,members=[...orders[circle.center]!.slice(0,circle.size)],inside=new Set(members);
    let exceedances=0;for(let r=0;r<ran;r++)if(maxima[r]!+1e-9>=w.llr)exceedances++;
    const caseIds:string[]=[];for(let i=0;i<n;i++)if(inside.has(casePlace[i]!)&&caseBin[i]!>=w.a&&caseBin[i]!<=w.b)caseIds.push(read[i]!.id);
    return {rank:index+1,start:iso(first+w.a*width),end:iso(Math.min(last,first+(w.b+1)*width-DAY)),units:w.b-w.a+1,
      center:places[circle.center]!,radiusKm:circle.radiusKm,places:members.map(p=>places[p]!),caseIds,
      // Stopped early, Besag and Clifford's estimate, the share of the shuffles run that scored as high; else the usual.
      observed:w.c,expected:w.e,ratio:w.c/w.e,llr:w.llr,pValue:stopped?exceedances/ran:(1+exceedances)/(1+s.replications),exceedances};
  });
  return {clusters,
    totals:{records:points.features.length,cases:n,places:P,bins,circles:circles.length,runs,windows:circles.length*runs},
    excluded,period:{start:iso(first),end:iso(last),unit:s.unit},
    replications:s.replications,seed:s.seed,randomStream:'mulberry32-v1',longestRunUnits:longest,elapsedMs:Date.now()-began,
    ...(stopped?{stoppedAt:ran}:{}),engine:s.engine==='script'?'script':'kernel'};
}

/** THE KERNEL, LOADED WHERE THE SCAN RUNS: in its worker, or in Node for the tests. Loaded synchronously, which a worker
 *  and Node allow and a page's main thread does not for a module this size; so not through src/kernel.ts, whose
 *  top-level await a worker's build cannot take (found 2026-11-14, when the gate's build stopped on it). */
let scanKernel:Kernel|undefined;
const kernelHere=():Kernel=>scanKernel??=new WebAssembly.Instance(new WebAssembly.Module(
  Uint8Array.from(atob(KERNEL_BASE64),character=>character.charCodeAt(0))),{}).exports as unknown as Kernel;

/** THE TEST IN THE KERNEL (TODO 17, step 3): the circles grouped by center as the observed scan grouped them, each
 *  center's places in distance order, written into the kernel's memory; the shuffles run there in batches of about a
 *  hundredth, so progress is still said. Returns the shuffles run. Same stream, same arithmetic, so the same maxima. */
function kernelTest(s:ScanSettings,d:{n:number;P:number;bins:number;casePlace:Int32Array;caseBin:Int32Array;
  byCenter:Map<number,{center:number;size:number;cases:number}[]>;orders:Int32Array[];longest:number;top:number},
  maxima:Float64Array,onProgress?:(done:number,of:number)=>void):number{
  const kernel=kernelHere();
  const groups=[...d.byCenter.values()],orderLength=groups.reduce((k,list)=>k+Math.max(...list.map(c=>c.size)),0);
  const circles=groups.reduce((k,list)=>k+list.length,0);
  if(!kernel.scan_prepare(d.n,d.P,d.bins,groups.length,circles,orderLength,s.replications))
    throw new Error('The space-time scan needs more memory than this device gives it. Choose a shorter period or fewer cases.');
  const i32=(which:number,length:number)=>new Int32Array(kernel.memory.buffer,kernel.scan_ptr(which),length);
  const f64=(which:number,length:number)=>new Float64Array(kernel.memory.buffer,kernel.scan_ptr(which),length);
  i32(0,d.n).set(d.casePlace);i32(1,d.n).set(d.caseBin);
  const centerStart=i32(2,groups.length+1),centerOrder=i32(3,groups.length+1),order=i32(4,orderLength);
  const size=i32(5,circles),share=f64(6,circles);
  let c=0,o=0;
  groups.forEach((list,g)=>{
    centerStart[g]=c;centerOrder[g]=o;
    const deepest=Math.max(...list.map(x=>x.size));order.set(d.orders[list[0]!.center]!.subarray(0,deepest),o);o+=deepest;
    for(const circle of list){size[c]=circle.size;share[c]=circle.cases/d.n;c++;}
  });
  centerStart[groups.length]=c;centerOrder[groups.length]=o;
  kernel.scan_begin(s.seed>>>0);
  const batch=Math.max(1,Math.floor(s.replications/100));
  let ran=0;
  for(;;){
    const r=kernel.scan_run(batch,d.top,d.top>0?STOP_AFTER:0,d.longest,s.prospective?1:0);
    const stopped=(r&0x80000000)!==0;ran=r&0x7fffffff;
    onProgress?.(stopped?s.replications:ran,s.replications);
    if(stopped||ran>=s.replications)break;
  }
  maxima.set(f64(14,ran));
  return ran;
}

/** The scan in a Worker where there is one, and inline where there is not (Node, the tests). */
export function computeSpaceTimeScan(points:PointCollection,settings:ScanSettings,onProgress?:(done:number,of:number)=>void):Promise<ScanResult>{
  return inWorker(points,settings,false,onProgress) as Promise<ScanResult>;
}
export function computeSpaceTimeReplay(points:PointCollection,settings:ScanSettings,onProgress?:(done:number,of:number)=>void):Promise<ScanReplay>{
  return inWorker(points,settings,true,onProgress) as Promise<ScanReplay>;
}
function inWorker(points:PointCollection,settings:ScanSettings,replay:boolean,onProgress?:(done:number,of:number)=>void):Promise<ScanResult|ScanReplay>{
  // Inline where there is no Worker, a failure still a rejection (the independent review, worker-11).
  if(typeof Worker==='undefined')return new Promise(resolve=>resolve(replay?spaceTimeReplay(points,settings,onProgress):spaceTimeScan(points,settings,onProgress)));
  if(replay)return replayInWorkers(points,settings,onProgress);
  return oneWorker({points,settings},onProgress) as Promise<ScanResult>;
}
function oneWorker(message:object,onProgress?:(done:number,of:number)=>void,signal?:AbortSignal):Promise<unknown>{
  return new Promise((resolve,reject)=>{
    const worker=new Worker('./build/space-time-scan-worker.js');
    const boot=setTimeout(()=>{worker.terminate();reject(new Error('The space-time scan did not start, so nothing was computed. Reload the page; if it persists, the offline cache may be incomplete.'));},4000);
    signal?.addEventListener('abort',()=>{clearTimeout(boot);worker.terminate();reject(new DOMException('Stopped.','AbortError'));},{once:true});
    worker.onmessage=({data}:MessageEvent<{alive?:boolean;progress?:[number,number];result?:unknown;error?:string}>)=>{
      if(data.alive){clearTimeout(boot);return;}
      if(data.progress){onProgress?.(...data.progress);return;}
      worker.terminate();
      if(data.result)resolve(data.result);else reject(new Error(data.error??'The space-time scan failed.'));
    };
    worker.onerror=event=>{clearTimeout(boot);worker.terminate();reject(new Error(event.message||'The space-time scan failed to start.'));};
    worker.onmessageerror=()=>{clearTimeout(boot);worker.terminate();reject(new Error('The space-time scan\'s answer could not be read. Run it again.'));};
    worker.postMessage(message);
  });
}
/** THE REPLAY'S DAYS ACROSS THE DEVICE'S CORES (TODO 17, built 2026-11-14): each day is its own scan, so they are dealt
 *  out in turn to one worker per core but one, up to eight, later days costing more than earlier ones. */
async function replayInWorkers(points:PointCollection,settings:ScanSettings,onProgress?:(done:number,of:number)=>void):Promise<ScanReplay>{
  const plan=replayPlan(points,settings);
  const cores=Math.max(1,Math.min(8,((typeof navigator!=='undefined'&&navigator.hardwareConcurrency)||2)-1,plan.days.length));
  const shares=Array.from({length:cores},(_,k)=>plan.days.filter((_,i)=>i%cores===k));
  let done=0;
  // ONE FAILS, ALL STOP (worker-7, 2026-12-04): Promise.all gives up at the first failure, and the other shares went on
  // scanning, each with its own copy of the cases, for an answer nobody would read.
  const stop=new AbortController();
  const parts=await Promise.all(shares.map(days=>oneWorker({points,settings,first:plan.first,days},
    ()=>{done++;onProgress?.(done,plan.days.length);},stop.signal) as Promise<ReplayDay[]>))
    .catch(error=>{stop.abort();throw error;});
  const byDay=new Map(parts.flat().map(d=>[d.day,d]));
  return replayOf(plan.days.map(day=>byDay.get(day)!),settings);
}

/** A circle on the ground, as a polygon of 64 sides, `km` from `center`. A cluster at one place has no radius; it is
 *  drawn 15 m round, and its radius is reported as 0. */
const DRAWN_MIN_KM=0.015;
function circle(center:Position,km:number):Position[]{
  return geodesicCircle(center,Math.max(km,DRAWN_MIN_KM)*1000,64);
}

const round=(v:number,d=2)=>Math.round(v*10**d)/10**d;
const plural=(v:number,one:string,many=one+'s')=>`${v.toLocaleString('en-US')} ${v===1?one:many}`;

/** One sentence of what the scan found, for the result and the receipt. The p-value is stated as computed; no
 *  threshold is applied here, because which one to use is the practitioner's call, and stated in their write-up. */
export function scanSentence(r:ScanResult,dateField:string):string{
  const top=r.clusters[0];
  const ex=r.excluded,left=ex.noDate+ex.noLocation+ex.outsidePeriod;
  return `${plural(r.totals.cases,'case')} at ${plural(r.totals.places,'place')}, ${r.period.start} to ${r.period.end} by ${r.period.unit} of ${dateField}`
    +(left?` (${[ex.noDate?`${ex.noDate} without a readable date`:'',ex.noLocation?`${ex.noLocation} without a location`:'',ex.outsidePeriod?`${ex.outsidePeriod} outside the period`:''].filter(Boolean).join(', ')}, not scanned)`:'')
    +`; ${r.totals.windows.toLocaleString('en-US')} circles and runs scanned. `
    +(top?`The most likely cluster: ${plural(top.observed,'case')} where ${round(top.expected)} were expected, at ${plural(top.places.length,'place')}`
      +`${top.radiusKm>0?` within ${round(top.radiusKm*1000,0)} m`:''}, ${top.start} to ${top.end}; p = ${round(top.pValue,3)} from ${r.stoppedAt?`${r.stoppedAt.toLocaleString('en-US')} of ${r.replications.toLocaleString('en-US')} shuffles of the dates, stopped once ${STOP_AFTER} scored at least as high (Besag and Clifford 1991)`:`${r.replications.toLocaleString('en-US')} shuffles of the dates`} (seed ${r.seed}).`
      +(r.clusters.length>1?` ${plural(r.clusters.length-1,'secondary cluster')} sharing no place with it, each tested against the same shuffles.`:'')
     :'No circle and run held more cases than expected.');
}

/** The clusters as a polygon layer, so Map draws them and Table lists them, with the receipt. */
export function scanValue(r:ScanResult,node:{id:string;params:{label:string;dateField:string}},runId:string,sourceId:string){
  const features=r.clusters.map(c=>({
    id:`cluster-${c.rank}`,name:`Cluster ${c.rank}`,
    // SaTScan's own two kinds, so the key tells the most likely cluster from the rest. No p-value threshold is drawn.
    category:c.rank===1?'Most likely cluster':'Secondary cluster',
    // ONE PLACE IS A RING round it: its circle is drawn 15 m round to be seen, and a filled disc read as an area.
    ...(c.places.length===1?{ring:c.rank===1?true:'secondary' as const}:{}),
    geometry:{type:'Polygon' as const,coordinates:[circle(c.center,c.radiusKm)]},
    properties:{cluster:c.rank,first_day:c.start,last_day:c.end,[`${r.period.unit}s`]:c.units,places:c.places.length,
      radius_m:round(c.radiusKm*1000,0),observed:c.observed,expected:round(c.expected),observed_over_expected:round(c.ratio),
      log_likelihood_ratio:round(c.llr,3),p_value:round(c.pValue,4),cases:c.caseIds.join(', ')},
  }));
  const sentence=scanSentence(r,node.params.dateField);
  const activity=`<urn:fieldwork:run:${runId}:scan:${node.id}>`;
  let facts='@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n'
    +`${activity} a fw:SpaceTimeScan, prov:Activity; prov:used <urn:fieldwork:source:${sourceId}>; `
    +`fw:scanModel "space-time permutation"; fw:dateColumn ${JSON.stringify(node.params.dateField)}; fw:timeUnit "${r.period.unit}"; `
    +`fw:studyStart "${r.period.start}"; fw:studyEnd "${r.period.end}"; fw:casesScanned ${r.totals.cases}; fw:placesScanned ${r.totals.places}; `
    +`fw:windowsScanned ${r.totals.windows}; fw:longestRunUnits ${r.longestRunUnits}; fw:replications ${r.replications}; ${r.stoppedAt?`fw:replicationsRun ${r.stoppedAt}; fw:stopAfter ${STOP_AFTER}; `:''}fw:randomSeed ${r.seed}; `
    +`fw:randomStream "${r.randomStream}"; fw:recordsWithoutDate ${r.excluded.noDate}; fw:recordsWithoutLocation ${r.excluded.noLocation}; `
    +`fw:recordsOutsidePeriod ${r.excluded.outsidePeriod}.\n`;
  for(const c of r.clusters){
    const id=`<urn:fieldwork:run:${runId}:scan:${node.id}:cluster:${c.rank}>`;
    facts+=`${activity} fw:reportsCluster ${id}.\n${id} a fw:ScanCluster; fw:clusterRank ${c.rank}; fw:firstDay "${c.start}"; fw:lastDay "${c.end}"; `
      +`fw:placesInCluster ${c.places.length}; fw:radiusMetres ${round(c.radiusKm*1000,1)}; fw:observedCases ${c.observed}; `
      +`fw:expectedCases ${round(c.expected,4)}; fw:logLikelihoodRatio ${round(c.llr,6)}; fw:pValue ${round(c.pValue,6)}; fw:monteCarloExceedances ${c.exceedances}.\n`;
  }
  const value={features,sites:[],crs:'EPSG:4326',layerName:node.params.label,featuresNamed:true,
    method:'Space-time permutation scan (Kulldorff and others, 2005): circles over places and runs over time, scored by the likelihood ratio and tested by shuffling the dates across fixed places.',
    notes:[sentence,'A cluster at one place has no radius and is drawn 15 m round.']};
  return {value,sentence,receipt:{nodeId:node.id,kind:'computation' as const,input:facts,facts,rules:'',conclusions:[],
    method:`${sentence} Scored by the log likelihood ratio of the space-time permutation model; secondary clusters reported, in order of score, only where they share no place with one already reported.`}};
}

export const SCAN_DEFAULTS={unit:'day' as const,maxCaseShare:0.5,maxTimeShare:0.5,replications:999,report:10};
/** A recorded seed, so a run is reproducible; chosen once when the step is made. */
export const newScanSeed=()=>Math.floor(Math.random()*0xffffffff)>>>0;

export function validateScanParams(p:Record<string,unknown>):void{
  const isDate=(v:unknown)=>v===undefined||(typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v));
  if(typeof p.dateField!=='string'||p.dateField.length>200)throw new Error('Invalid space-time scan settings.');
  if(p.unit!=='day'&&p.unit!=='week')throw new Error('Scan by day or by week.');
  for(const key of ['maxCaseShare','maxTimeShare'] as const){const v=p[key];
    if(typeof v!=='number'||!(v>0&&v<=0.5))throw new Error('The largest circle and the longest run are each a share of more than 0 and at most 0.5, as in SaTScan.');}
  if(p.maxRadiusKm!==undefined&&(typeof p.maxRadiusKm!=='number'||!(p.maxRadiusKm>0&&p.maxRadiusKm<=20000)))throw new Error('The largest radius is more than 0 and at most 20,000 km.');
  if(!Number.isInteger(p.replications)||(p.replications as number)<99||(p.replications as number)>99999)throw new Error('Shuffle the dates from 99 to 99,999 times.');
  if(!Number.isInteger(p.seed)||(p.seed as number)<0||(p.seed as number)>0xffffffff)throw new Error('The seed is a whole number from 0 to 4,294,967,295.');
  if(!isDate(p.start)||!isDate(p.end))throw new Error('Write the study period as YYYY-MM-DD.');
  if(p.start&&p.end&&String(p.start)>String(p.end))throw new Error('The study period starts on or before it ends.');
  if(p.replay!==undefined&&typeof p.replay!=='boolean')throw new Error('Invalid space-time scan settings.');
  if(p.report!==undefined&&(!Number.isInteger(p.report)||(p.report as number)<1||(p.report as number)>50))throw new Error('Report from 1 to 50 clusters.');
}

/** ONE DAY OF THE REPLAY: what a prospective scan would have said that evening, from the cases known by then. */
export interface ReplayDay {day:string; cases:number; cluster:ScanCluster|null; skipped?:string;
  /** The shuffles that day's test ran, where it stopped early. */ stoppedAt?:number}
export interface ScanReplay {days:ReplayDay[]; replications:number; seed:number;
  /** The first day the most likely cluster's p-value was at or under each level, where it was. */
  firstAt:Record<string,string|null>}
export const REPLAY_LEVELS=[0.05,0.01] as const;

/** THE DAY-BY-DAY REPLAY (experiment 200, Detect): the prospective scan run each day of the outbreak on the cases with a
 *  date up to that day, the study period always starting on the first case. Each day's p-value is that day's alone:
 *  looking every day and stopping at the first small p-value raises the chance of a false alarm, which SaTScan can
 *  correct for over a run of analyses and this does not. So the replay says when a scan would first have flagged
 *  something; it does not say that flag was right. Cases are placed on the day of their date, which was not the day
 *  they were reported. */
/** The replay's days, as ISO dates, and the first, which every day's study period starts on. */
export function replayPlan(points:PointCollection,s:ScanSettings):{first:string;days:string[]}{
  const days=points.features.map(f=>dayOf(f.properties?.[s.dateField])).filter((d):d is number=>d!==null);
  if(!days.length)throw new Error(`No case has a readable date in ${s.dateField}.`);
  const first=s.start?dayOf(s.start)!:lowest(days),last=s.end?dayOf(s.end)!:highest(days);
  const out:string[]=[],step=(s.unit==='week'?7:1)*DAY;
  for(let at=first;at<=last;at+=step)out.push(iso(at));
  return {first:iso(first),days:out};
}
/** One day of the replay: the prospective scan on the cases known by then. Each day is its own scan, with the step's
 *  seed, so a day gives the same answer whichever worker runs it and in whatever order. */
export function replayDay(points:PointCollection,s:ScanSettings,first:string,day:string):ReplayDay{
  const at=dayOf(day)!;
  const known=points.features.filter(f=>{const d=dayOf(f.properties?.[s.dateField]);return d!==null&&d<=at;}).length;
  try{
    const r=spaceTimeScan(points,{...s,start:first,end:day,prospective:true,report:1});
    return {day,cases:r.totals.cases,cluster:r.clusters[0]??null,...(r.stoppedAt?{stoppedAt:r.stoppedAt}:{})};
  }catch(error){return {day,cases:known,cluster:null,skipped:error instanceof Error?error.message:String(error)};}
}
export function replayOf(days:ReplayDay[],s:ScanSettings):ScanReplay{
  const firstAt=Object.fromEntries(REPLAY_LEVELS.map(level=>[String(level),days.find(d=>d.cluster&&d.cluster.pValue<=level)?.day??null]));
  return {days,replications:s.replications,seed:s.seed,firstAt};
}
export function spaceTimeReplay(points:PointCollection,s:ScanSettings,onProgress?:(done:number,of:number)=>void):ScanReplay{
  const plan=replayPlan(points,s),out:ReplayDay[]=[];
  plan.days.forEach((day,i)=>{out.push(replayDay(points,s,plan.first,day));onProgress?.(i+1,plan.days.length);});
  return replayOf(out,s);
}

/** What the replay found, in one sentence. Each level is the conventional one, stated; none is applied as a rule. */
export function replaySentence(r:ScanReplay,dateField:string):string{
  const scanned=r.days.filter(d=>!d.skipped),skipped=r.days.length-scanned.length;
  const at=(level:string)=>r.firstAt[level];
  const flagged=r.days.find(d=>d.day===at('0.05'))?.cluster;
  return `A prospective scan each day by ${dateField}, ${r.days[0]?.day} to ${r.days.at(-1)?.day}: ${plural(scanned.length,'day')} scanned`
    +(skipped?`, ${skipped} too early to scan (fewer than 4 cases, 2 places or 2 days)`:'')+'. '
    +(flagged?`The first day the most likely cluster had p at or under 0.05 was ${at('0.05')}: ${plural(flagged.observed,'case')} where ${round(flagged.expected)} were expected, at ${plural(flagged.places.length,'place')}, from ${flagged.start}`
      +` (p = ${round(flagged.pValue,3)}).`:'On no day did the most likely cluster have p at or under 0.05.')
    +(at('0.01')?` At or under 0.01: first on ${at('0.01')}.`:' On no day at or under 0.01.')
    +` Each day's p-value is that day's alone, from up to ${r.replications.toLocaleString('en-US')} shuffles (seed ${r.seed})`
    +(r.days.some(d=>d.stoppedAt)?`; ${plural(r.days.filter(d=>d.stoppedAt).length,'day')} stopped early, once ${STOP_AFTER} shuffles scored at least as high (Besag and Clifford 1991)`:'')
    +'; looking every day raises the chance of a false alarm, which this does not correct.';
}

export const REPLAY_FLAGGED='p at or under 0.05, that day alone',REPLAY_NOT_FLAGGED='p above 0.05, that day alone';

/** The replay as a layer: one feature per day with a cluster, at that day's most likely circle, carrying the day. */
export function replayValue(r:ScanReplay,node:{id:string;params:{label:string;dateField:string}},runId:string,sourceId:string){
  const withCluster=r.days.filter(d=>d.cluster);
  const features=withCluster.map(d=>{const c=d.cluster!;return {
    id:`day-${d.day}`,name:d.day,geometry:{type:'Polygon' as const,coordinates:[circle(c.center,c.radiusKm)]},
    // COLOURED BY THAT DAY'S p, with a legend (the practitioner, 2026-11-10, of the one blue every circle had: "what does
    // the blue circle mean?"). A day's p is that day's alone; the note says that looking every day raises false alarms.
    category:c.pValue<=0.05?REPLAY_FLAGGED:REPLAY_NOT_FLAGGED,
    ...(c.places.length===1?{ring:c.pValue<=0.05?true:'secondary' as const}:{}),
    properties:{analysis_day:d.day,cases_known:d.cases,first_day:c.start,places:c.places.length,radius_m:round(c.radiusKm*1000,0),
      observed:c.observed,expected:round(c.expected),observed_over_expected:round(c.ratio),log_likelihood_ratio:round(c.llr,3),
      p_value:round(c.pValue,4),cases:c.caseIds.join(', ')}};});
  const sentence=replaySentence(r,node.params.dateField);
  const activity=`<urn:fieldwork:run:${runId}:replay:${node.id}>`;
  let facts='@prefix fw: <urn:fieldwork:>.\n@prefix prov: <http://www.w3.org/ns/prov#>.\n'
    +`${activity} a fw:SpaceTimeReplay, prov:Activity; prov:used <urn:fieldwork:source:${sourceId}>; fw:dateColumn ${JSON.stringify(node.params.dateField)}; `
    +`fw:daysScanned ${r.days.filter(d=>!d.skipped).length}; fw:daysTooEarly ${r.days.filter(d=>d.skipped).length}; fw:replications ${r.replications}; fw:randomSeed ${r.seed}`
    +(r.days.some(d=>d.stoppedAt)?`; fw:stopAfter ${STOP_AFTER}; fw:daysStoppedEarly ${r.days.filter(d=>d.stoppedAt).length}`:'')
    +(r.firstAt['0.05']?`; fw:firstDayAtOrUnder05 "${r.firstAt['0.05']}"`:'')+(r.firstAt['0.01']?`; fw:firstDayAtOrUnder01 "${r.firstAt['0.01']}"`:'')+'.\n';
  for(const d of withCluster){const c=d.cluster!,id=`<urn:fieldwork:run:${runId}:replay:${node.id}:${d.day}>`;
    facts+=`${activity} fw:reportsCluster ${id}.\n${id} a fw:ScanCluster; fw:analysisDay "${d.day}"; fw:firstDay "${c.start}"; fw:lastDay "${c.end}"; `
      +`fw:placesInCluster ${c.places.length}; fw:observedCases ${c.observed}; fw:expectedCases ${round(c.expected,4)}; fw:logLikelihoodRatio ${round(c.llr,6)}; fw:pValue ${round(c.pValue,6)}.\n`;}
  const captions=Object.fromEntries(r.days.map(d=>[d.day,d.skipped?`${plural(d.cases,'case')} known: too early to scan`
    :d.cluster?`${plural(d.cases,'case')} known; most likely cluster ${plural(d.cluster.observed,'case')} where ${round(d.cluster.expected)} were expected, p = ${round(d.cluster.pValue,3)}`
    :`${plural(d.cases,'case')} known; no circle above what was expected`]));
  const value={features,sites:[],crs:'EPSG:4326',layerName:node.params.label,featuresNamed:false,
    timeline:{days:r.days.map(d=>d.day),dateField:node.params.dateField,captions},
    method:'Prospective space-time permutation scan, run each day on the cases known by then: only runs ending that day.',
    notes:[sentence]};
  return {value,sentence,receipt:{nodeId:node.id,kind:'computation' as const,input:facts,facts,rules:'',conclusions:[],method:sentence}};
}
