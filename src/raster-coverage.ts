/** EACH CELL WEIGHTED BY HOW MUCH OF IT AN AREA COVERS (gis-4, 2026-12-25; the practitioner: "Both"). Under the cell-centre
 *  rule a cell counts whole or not at all; at ERA5's 0.25° that left 2,333 of Brazil's 5,570 municipalities with no cell
 *  (docs/audits/gis_audit.md, section 6). Here a cell an area's outline crosses counts by the share of it the area covers,
 *  computed exactly in the kernel (kernel/src/coverage.rs); a cell no edge crosses is wholly inside or wholly outside,
 *  which the centre rule already decided, so the centre rule's sums are corrected over the crossed cells only.
 *
 *  The share is of the cell's extent in the raster's own plane -- longitude and latitude, or a UTM grid's eastings and
 *  northings (gis-2), the outline taken into it first -- as exactextract and rasterstats' all-touched weights take it; a
 *  cell's own size on the Earth is not in the weight. */
import {kernel} from './kernel.js';
import type {Boundary} from './types.js';
import type {StreamedTotal,StripReader} from './raster-stream.js';

/** A cell an area's outline crosses, in the raster's own rows and columns, with the share of it the area covers. */
export interface CrossedCell {row:number; col:number; share:number}

/** The cells an area's outline crosses, and how much of each it covers. Rings are oriented here, outer rings one way and
 *  holes the other, so a hole takes its share away whichever way the file wound them. */
export function crossedCells(geometry:Boundary,origin:readonly number[],resolution:readonly number[]):CrossedCell[]{
  const [ox,oy]=origin as [number,number],[rx,ry]=resolution as [number,number];
  const edges:number[]=[];
  for(const poly of geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates)
    (poly as [number,number][][]).forEach((ring,k)=>{
      const p=ring.map(([x,y])=>[(x-ox)/rx,(y-oy)/ry] as const);
      let twice=0;for(let i=1;i<p.length;i++)twice+=p[i-1]![0]*p[i]![1]-p[i]![0]*p[i-1]![1];
      const forward=(twice>=0)===(k===0);
      for(let i=1;i<p.length;i++){const [a,b]=forward?[p[i-1]!,p[i]!]:[p[p.length-i]!,p[p.length-i-1]!];edges.push(a[0],a[1],b[0],b[1]);}
    });
  const n=edges.length/4;
  if(!n)return [];
  // ROOM THAT GROWS: begin from what the outline's length suggests and double where the kernel says it did not fit.
  let limit=Math.max(64,n*4),rows=Math.max(64,n*4);
  for(;;){
    if(!kernel.coverage_prepare(n,limit,rows))throw new Error('There is not enough memory to find how much of each cell this area covers.');
    new Float64Array(kernel.memory.buffer,kernel.coverage_ptr(0),n*4).set(edges);
    const found=kernel.coverage_cells();
    if(found===-1){limit*=2;continue;}
    if(found===-2){rows*=2;continue;}
    const out=new Float64Array(kernel.memory.buffer,kernel.coverage_ptr(1),found*3);
    return Array.from({length:found},(_,i)=>({row:out[i*3]!,col:out[i*3+1]!,share:out[i*3+2]!}));
  }
}

/** THE CENTRE RULE'S SUMS, CORRECTED OVER THE CROSSED CELLS: each crossed cell's value counts by its share instead of by
 *  whether its centre is inside. `window` is in the raster's own columns and rows; `read` gives a window's values. Adds
 *  `share` (the cells with a value, in whole-cell equivalents) and `populatedShare`, and moves each named value's count
 *  by the same share; the median is not given. */
export async function coveredTotals(geometries:readonly Boundary[],
  raster:{origin:readonly number[];resolution:readonly number[];noData:number|string|null},
  window:readonly [number,number,number,number],read:StripReader,centre:readonly StreamedTotal[],
  // The centre rule's runs, src/raster-areas.ts's `centreRuns`, passed in: imported, the two modules would form a cycle,
  // and a cycle through the kernel's top-level await never settles.
  centreRuns:(geometry:Boundary,origin:readonly number[],resolution:readonly number[],r0:number,r1:number)=>[number,number][][],
  stripBytes=64e6,
  // THE NAMED VALUES the centre totals were counted for, so each crossed cell's count moves by its share too.
  counted?:readonly number[]):Promise<StreamedTotal[]>{
  const [x0,y0,x1,y1]=window,width=x1-x0;
  const noData=raster.noData===null||raster.noData===''?NaN:Number(raster.noData);
  const out=centre.map(t=>({...t,share:t.cells,populatedShare:t.populated,median:null as number|null,
    ...(t.counts?{counts:[...t.counts]}:{})}));
  // Each area's crossed cells, with whether the centre rule took each.
  const wanted=new Map<number,{area:number;col:number;share:number;taken:boolean}[]>();
  geometries.forEach((geometry,area)=>{
    const crossed=crossedCells(geometry,raster.origin,raster.resolution);
    if(!crossed.length)return;
    let r0=Infinity,r1=-Infinity;for(const c of crossed){r0=Math.min(r0,c.row);r1=Math.max(r1,c.row);}
    const runs=centreRuns(geometry,raster.origin,raster.resolution,r0,r1+1);
    for(const c of crossed){
      const taken=(runs[c.row-r0]??[]).some(([a,b])=>c.col>=a&&c.col<=b);
      if(!taken&&!(c.share>0))continue;
      const row=wanted.get(c.row)??[];row.push({area,col:c.col,share:c.share,taken});wanted.set(c.row,row);
    }
  });
  const inside=[...wanted.keys()].filter(r=>r>=y0&&r<y1).sort((a,b)=>a-b);
  // Beyond the window: counted as outside by its share being above zero, as the centre rule counted it by its centre.
  for(const [r,cells] of wanted)for(const c of cells)if(r<y0||r>=y1||c.col<x0||c.col>=x1){
    const t=out[c.area]!,now=c.share>0;if(now!==c.taken)t.outside+=now?1:-1;}
  // The rows holding crossed cells, read in strips of consecutive rows.
  const most=Math.max(1,Math.floor(stripBytes/(Math.max(1,width)*8)));
  for(let i=0;i<inside.length;){
    let j=i;while(j+1<inside.length&&inside[j+1]===inside[j]!+1&&inside[j+1]!-inside[i]!<most)j++;
    const first=inside[i]!,count=inside[j]!-first+1,values=await read([x0,first,x1,first+count]);
    for(let r=first;r<first+count;r++)for(const c of wanted.get(r)??[]){
      if(c.col<x0||c.col>=x1)continue;
      const v=values[(r-first)*width+(c.col-x0)]!,t=out[c.area]!,now=c.share>0;
      if(!Number.isFinite(v)||v===noData){if(now!==c.taken)t.noData+=now?1:-1;continue;}
      const d=c.share-(c.taken?1:0);
      t.total+=d*v;t.squares+=d*v*v;t.share+=d;if(v>0)t.populatedShare+=d;
      if(counted&&t.counts){const j=counted.indexOf(v);if(j>=0)t.counts[j]!+=d;}
      if(now!==c.taken){t.cells+=now?1:-1;if(v>0)t.populated+=now?1:-1;}
      if(now){t.min=t.min===null?v:Math.min(t.min,v);t.max=t.max===null?v:Math.max(t.max,v);}
    }
    i=j+1;
  }
  return out;
}
