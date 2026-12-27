/** A RASTER TOTALLED OVER AREAS WITHOUT HOLDING IT (2026-11-19; the practitioner: "Start streaming").
 *
 *  GHS-POP over DR Congo is a window of about 519 million cells of 8 bytes, past what a tab decodes at once. Here the
 *  window is read in strips of whole rows and each strip is added up in the Rust kernel (kernel/src/zonal.rs) and let
 *  go. The rule is kernel/src/cells.rs's: a cell counts for an area when its centre is inside or on it; no
 *  data counts apart; a cell of an area beyond the window counts as outside.
 *
 *  The median, which needs every value of an area at once, is found exactly by reading again: a histogram of each
 *  area's values finds the bins holding its middle ranks, and those bins' values are collected and sorted. Where the
 *  middle rank falls on a run of one value, as a population raster's zeros do, nothing need be collected. */
import {kernel} from './kernel.js';
import type {Boundary} from './types.js';

/** One area's sums, with its median where asked. */
export interface StreamedTotal {total:number; cells:number; noData:number; outside:number; min:number|null; max:number|null;
  squares:number; populated:number; median?:number|null;
  /** Where cells count by the share an area covers (src/raster-coverage.ts): the cells with a value, and those above
   *  zero, in whole-cell equivalents. */
  share?:number; populatedShare?:number;
  /** THE CELLS HOLDING EACH NAMED VALUE (the count pass), in the order named; by share where cells count by share. */
  counts?:number[]}
/** Reads the cells of a window [x0, y0, x1, y1] of the raster, row by row, as the file holds them. */
export type StripReader=(window:[number,number,number,number])=>Promise<ArrayLike<number>>;
export interface StreamOptions {
  /** Find each area's median too (more passes over the raster). */
  median?:boolean;
  /** How large one strip may be, in bytes of 8-byte values. */
  stripBytes?:number;
  /** Bins of a histogram per area. */
  bins?:number;
  /** Values a collection may hold, all areas together. */
  collect?:number;
  /** Count the cells holding each of these values (one more pass). */
  count?:readonly number[];
  /** Told how far each pass has gone. */
  progress?:(pass:number,rowsDone:number,rows:number)=>void;
}

const SUMS=0,HISTOGRAM=1,COLLECT=2,COUNT=3;

interface Setup {areas:number; width:number; height:number; strip:number; first:number; last:number; noData:number; hasNoData:number;
  bins:number; collect:number}
const f64=(which:number,length:number)=>new Float64Array(kernel.memory.buffer,kernel.zonal_ptr(which),length);
const u32=(which:number,length:number)=>new Uint32Array(kernel.memory.buffer,kernel.zonal_ptr(which),length);
const none=(geometries:readonly Boundary[],median?:boolean,count?:readonly number[]):StreamedTotal[]=>
  geometries.map(()=>({total:0,cells:0,noData:0,outside:0,min:null,max:null,squares:0,populated:0,...(median?{median:null}:{}),
    ...(count?.length?{counts:count.map(()=>0)}:{})}));

/** The areas' edges, in the window's cells, written into the kernel; null where there are none. */
function setup(geometries:readonly Boundary[],raster:{origin:readonly number[];resolution:readonly number[];noData:number|string|null},
  window:readonly [number,number,number,number],options:StreamOptions):Setup|null{
  const [ox,oy]=raster.origin as [number,number],[rx,ry]=raster.resolution as [number,number];
  const [x0,y0,x1,y1]=window,width=x1-x0,height=y1-y0;
  const edges:number[]=[],owner:number[]=[];
  let top=Infinity,bottom=-Infinity;
  geometries.forEach((geometry,area)=>{
    for(const poly of geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates)
      for(const ring of poly as [number,number][][])
        for(let i=1;i<ring.length;i++){
          const ax=(ring[i-1]![0]-ox)/rx-x0,ay=(ring[i-1]![1]-oy)/ry-y0,bx=(ring[i]![0]-ox)/rx-x0,by=(ring[i]![1]-oy)/ry-y0;
          edges.push(ax,ay,bx,by);owner.push(area);
          top=Math.min(top,ay,by);bottom=Math.max(bottom,ay,by);
        }
  });
  const areas=geometries.length,n=owner.length;
  if(!areas||!n)return null;
  const strip=Math.max(1,Math.min(height,Math.floor((options.stripBytes??64e6)/(Math.max(1,width)*8))));
  // ROOM FOR THE COUNT PASS: its values go where a collection does, and its counts where a histogram does.
  const k=options.count?.length??0,bins=Math.max(options.bins??4096,k),collect=Math.max(options.collect??2_000_000,k);
  if(!kernel.zonal_prepare(areas,n,width,strip,bins,collect))throw new Error('There is not enough memory to read this raster in strips.');
  f64(0,n*4).set(edges);u32(1,n).set(owner);
  const noData=raster.noData===null||raster.noData===''?NaN:Number(raster.noData),hasNoData=Number.isFinite(noData)?1:0;
  return {areas,width,height,strip,first:Math.floor(top)-1,last:Math.ceil(bottom)+1,noData,hasNoData,bins,collect};
}
function rows(z:Setup,mode:number,start:number,count:number,values:number){
  if(count>0&&!kernel.zonal_rows(start,count,values,mode,z.hasNoData?z.noData:0,z.hasNoData))throw new Error('The raster’s rows came out of order.');
}
/** The strips each pass reads: [first row, rows]. Rows of the areas above and below the window are passed as outside. */
function strips(z:Setup):[number,number][]{
  const out:[number,number][]=[];
  for(let r=Math.max(0,z.first);r<Math.min(z.height,z.last+1);r+=z.strip)out.push([r,Math.min(z.strip,z.height-r,z.last+1-r)]);
  return out;
}
function begin(z:Setup,mode:number){
  if(!kernel.zonal_begin(mode))throw new Error('The raster could not be read in strips.');
  rows(z,mode,z.first,Math.max(0,Math.min(0,z.last+1)-z.first),0);
}
function end(z:Setup,mode:number){rows(z,mode,Math.max(z.height,z.first),z.last+1-Math.max(z.height,z.first),0);}
/** Before the count pass: the values it counts, written where a collection goes. */
function countSetup(z:Setup,values:readonly number[]){
  f64(10,values.length).set(values);
  if(!kernel.zonal_count(values.length))throw new Error('There is not enough room to count these values.');
}
/** After it: each area's count of each value, read from where its histogram goes, onto the sums. */
function countsInto(out:StreamedTotal[],z:Setup,k:number){
  const h=Uint32Array.from(u32(8,z.areas*z.bins));
  out.forEach((t,a)=>{t.counts=Array.from(h.subarray(a*z.bins,a*z.bins+k));});
}
function sums(z:Setup):StreamedTotal[]{
  const acc=Float64Array.from(f64(7,z.areas*8));
  return Array.from({length:z.areas},(_,a)=>{const s=acc.subarray(a*8,a*8+8);
    return {total:s[0]!,cells:s[1]!,noData:s[2]!,outside:s[3]!,min:s[1]?s[4]!:null,max:s[1]?s[5]!:null,squares:s[6]!,populated:s[7]!};});
}

export async function streamedTotals(geometries:readonly Boundary[],
  raster:{origin:readonly number[];resolution:readonly number[];noData:number|string|null},
  window:readonly [number,number,number,number],read:StripReader,options:StreamOptions={}):Promise<StreamedTotal[]>{
  const z=setup(geometries,raster,window,options);
  if(!z)return none(geometries,options.median,options.count);
  const [x0,y0,x1]=window;
  let pass=0;
  const run=async(mode:number)=>{
    pass++;begin(z,mode);
    for(const [r,count] of strips(z)){
      const cells=await read([x0,y0+r,x1,y0+r+count]);
      // A FRESH VIEW AFTER EVERY READ: another step's use of the kernel may have grown its memory meanwhile.
      f64(6,count*z.width).set(cells as ArrayLike<number>);
      rows(z,mode,r,count,1);
      options.progress?.(pass,r+count,z.height);
    }
    end(z,mode);
  };
  await run(SUMS);
  const out=sums(z);
  // THE COUNT PASS before the median's: both use the histogram's room, so the counts are read off first.
  if(options.count?.length){countSetup(z,options.count);await run(COUNT);countsInto(out,z,options.count.length);}
  if(!options.median)return out;
  await medians(out,run,f64,u32,z.bins,z.collect);
  return out;
}

/** A RASTER HELD IN MEMORY, TOTALLED OVER AREAS by the same kernel passes as a streamed one (2026-12-02, gis-kernel-2:
 *  until then `totalOver` added its cells up in TypeScript by its own copy of the rule). Its values are copied into the
 *  kernel a strip at a time; a value that is not a number is no data. The sums only; `streamedTotals` over a reader of
 *  these values gives the medians too. */
export function heldSums(geometries:readonly Boundary[],
  raster:{origin:readonly number[];resolution:readonly number[];noData:number|string|null;width:number;height:number},
  values:ArrayLike<number|null|undefined>,count?:readonly number[]):StreamedTotal[]{
  const z=setup(geometries,raster,[0,0,raster.width,raster.height],count?.length?{count}:{});
  if(!z)return none(geometries,false,count);
  const pass=(mode:number)=>{
    begin(z,mode);
    for(const [r,n] of strips(z)){
      const strip=f64(6,n*z.width),from=r*z.width;
      for(let i=0;i<n*z.width;i++){const v=values[from+i];strip[i]=typeof v==='number'?v:NaN;}
      rows(z,mode,r,n,1);
    }
    end(z,mode);
  };
  pass(SUMS);
  const out=sums(z);
  if(count?.length){countSetup(z,count);pass(COUNT);countsInto(out,z,count.length);}
  return out;
}
/** The same values as a strip reader, for `streamedTotals`. */
export function heldReader(width:number,values:ArrayLike<number|null|undefined>):StripReader{
  return async([,y0,,y1])=>{const out=new Float64Array((y1-y0)*width);
    for(let i=0;i<out.length;i++){const v=values[y0*width+i];out[i]=typeof v==='number'?v:NaN;}
    return out;};
}

/** EACH AREA'S MEDIAN, EXACTLY. Each area keeps a bracket [lo, hi) holding its middle rank or ranks, with the exact count
 *  of its values below lo. A histogram over the bracket finds the bins holding the ranks; a collection over those bins,
 *  one bin wider each side because the two passes may round a value at a bin's edge apart, counts the values below and at
 *  its low end exactly and gathers those inside. A rank on the low end's value, or inside a collection that fitted, is
 *  read; otherwise the bracket is the narrower one and another round reads the raster again. */
async function medians(out:StreamedTotal[],run:(mode:number)=>Promise<void>,
  f64:(which:number,length:number)=>Float64Array,u32:(which:number,length:number)=>Uint32Array,bins:number,collect:number){
  const areas=out.length;
  interface Wanted {ranks:number[]; lo:number; hi:number; below:number; values:Map<number,number>}
  const wanted=new Map<number,Wanted>();
  out.forEach((t,a)=>{
    if(!t.cells){t.median=null;return;}
    if(t.min===t.max){t.median=t.min;return;}
    const n=t.cells;
    wanted.set(a,{ranks:[...new Set([Math.floor((n-1)/2),Math.floor(n/2)])],lo:t.min!,hi:Infinity,below:0,values:new Map()});
  });
  for(let round=0;wanted.size&&round<12;round++){
    const top=(a:number,w:Wanted)=>Number.isFinite(w.hi)?w.hi:out[a]!.max!;
    const range=f64(9,areas*2);range.fill(0);
    for(const [a,w] of wanted){range[a*2]=w.lo;range[a*2+1]=top(a,w);}
    await run(HISTOGRAM);
    const hist=Uint32Array.from(u32(8,areas*bins));
    const brackets=new Map<number,{lo:number;hi:number}>();
    const perArea=Math.max(1,Math.floor(collect/wanted.size));
    const range2=f64(9,areas*2),slots=u32(11,areas*5);
    let at=0;
    for(const [a,w] of wanted){
      const step=(top(a,w)-w.lo)/bins,h=hist.subarray(a*bins,a*bins+bins),need=w.ranks.filter(k=>!w.values.has(k));
      let cum=w.below,b1=-1,b2=-1;
      for(let b=0;b<bins;b++){const next=cum+h[b]!;
        for(const k of need)if(k>=cum&&k<next){if(b1<0||b<b1)b1=b;if(b>b2)b2=b;}
        cum=next;}
      const bracket=b1<0||!(step>0)?{lo:w.lo,hi:w.hi}
        :{lo:b1<=1?w.lo:w.lo+(b1-1)*step,hi:b2+2>=bins?w.hi:w.lo+(b2+2)*step};
      brackets.set(a,bracket);
      range2[a*2]=bracket.lo;range2[a*2+1]=bracket.hi;
      slots[a*5]=at;slots[a*5+1]=perArea;at+=perArea;
    }
    await run(COLLECT);
    const counts=Uint32Array.from(u32(11,areas*5)),collected=f64(10,at);
    for(const [a,w] of [...wanted]){
      const s=counts.subarray(a*5,a*5+5),bracket=brackets.get(a)!;
      const [start,cap,found,below,atLo]=[s[0]!,s[1]!,s[2]!,s[3]!,s[4]!];
      const values=found<=cap?Float64Array.from(collected.subarray(start,start+found)).sort():null;
      for(const k of w.ranks){
        if(w.values.has(k))continue;
        if(k>=below&&k<below+atLo)w.values.set(k,bracket.lo);
        else if(values&&k>=below&&k<below+found)w.values.set(k,values[k-below]!);
      }
      if(w.ranks.every(k=>w.values.has(k))){
        const v=w.ranks.map(k=>w.values.get(k)!);out[a]!.median=v.reduce((x,y)=>x+y,0)/v.length;wanted.delete(a);continue;}
      // Too many values to collect: the narrower bracket, and its exact count below, for another round.
      if(found>cap&&w.ranks.every(k=>w.values.has(k)||(k>=below&&k<below+found))){w.lo=bracket.lo;w.hi=bracket.hi;w.below=below;}
    }
  }
  for(const a of wanted.keys())out[a]!.median=null;
}
