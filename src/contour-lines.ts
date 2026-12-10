/** CONTOUR LINES FROM A RASTER (experiment 250).
 *
 *  Marching squares over the cell centres, the method of d3-contour (ISC, Mike Bostock) and of GDAL's `gdal_contour`:
 *  each square of four neighbouring centres is crossed by a level where its corners lie on both sides, the crossing
 *  placed on each edge by linear interpolation. A corner at or above the level is above it. A saddle (two opposite
 *  corners above) is resolved by the mean of the four corners, as d3-contour resolves it. A square with a corner that
 *  has no value is not crossed, so a line stops at a hole in the raster: nothing is filled in.
 *
 *  The method is written here, not imported: maplibre-contour (BSD-3) traces the same way, but reads raster-dem tiles
 *  and draws vector tiles inside a MapLibre map, which is neither what a workflow holds nor what a figure draws. */
import type {LineFeature,LineLayer} from './types.js';

export interface ContourGrid {width:number; height:number; origin:readonly [number,number]; resolution:readonly [number,number];
  values:ArrayLike<number>}

/** The levels: from `base` every `interval`, over the range the raster holds; or levels given one by one. */
export function contourLevels(min:number,max:number,interval:number,base=0):number[]{
  if(!(interval>0)||!Number.isFinite(min)||!Number.isFinite(max))return [];
  const out:number[]=[];
  // A level is kept to the interval's own decimals, so 0.1 steps read 0.3 and not 0.30000000000000004.
  const decimals=Math.min(10,Math.max(0,-Math.floor(Math.log10(interval))+1));
  for(let k=Math.ceil((min-base)/interval);base+k*interval<=max;k++)out.push(+(base+k*interval).toFixed(decimals));
  return out;
}

/** The smallest and largest value the raster holds, cells with no value left out. */
export function valueRange(values:ArrayLike<number>):{min:number;max:number}|null{
  let min=Infinity,max=-Infinity;
  for(let i=0;i<values.length;i++){const v=values[i]!;if(Number.isFinite(v)){if(v<min)min=v;if(v>max)max=v;}}
  return min<=max?{min,max}:null;
}

/** ONE LEVEL'S LINES, each a list of [longitude, latitude] at cell centres' scale. A line that comes back to where it
 *  started is closed: its last position is its first. */
export function traceLevel(grid:ContourGrid,level:number):[number,number][][]{
  const {width:W,height:H,values:V}=grid,[ox,oy]=grid.origin,[rx,ry]=grid.resolution;
  if(W<2||H<2)return [];
  // EDGES are numbered: (r*W+c)*2 for the edge from centre (r,c) to (r,c+1), +1 for (r,c) to (r+1,c). Two squares
  // that share an edge share its number, which is what joins their pieces exactly.
  const point=new Map<number,[number,number]>();
  const at=(key:number):[number,number]=>{
    let p=point.get(key);if(p)return p;
    const cell=key>>1,r=Math.floor(cell/W),c=cell-r*W,down=key&1;
    const r1=down?r+1:r,c1=down?c:c+1;
    const v0=V[r*W+c]!,v1=V[r1*W+c1]!,t=(level-v0)/(v1-v0);
    const x0=ox+(c+0.5)*rx,y0=oy+(r+0.5)*ry,x1=ox+(c1+0.5)*rx,y1=oy+(r1+0.5)*ry;
    p=[x0+(x1-x0)*t,y0+(y1-y0)*t];point.set(key,p);return p;
  };
  const segments:number[]=[];   // pairs of edge numbers
  for(let r=0;r<H-1;r++)for(let c=0;c<W-1;c++){
    const tl=V[r*W+c]!,tr=V[r*W+c+1]!,br=V[(r+1)*W+c+1]!,bl=V[(r+1)*W+c]!;
    if(!(Number.isFinite(tl)&&Number.isFinite(tr)&&Number.isFinite(br)&&Number.isFinite(bl)))continue;
    const index=(tl>=level?8:0)|(tr>=level?4:0)|(br>=level?2:0)|(bl>=level?1:0);
    if(index===0||index===15)continue;
    const top=(r*W+c)*2,left=top+1,right=(r*W+c+1)*2+1,bottom=((r+1)*W+c)*2;
    const centreAbove=(tl+tr+br+bl)/4>=level;
    switch(index){
      case 1:case 14:segments.push(left,bottom);break;
      case 2:case 13:segments.push(bottom,right);break;
      case 3:case 12:segments.push(left,right);break;
      case 4:case 11:segments.push(top,right);break;
      case 6:case 9:segments.push(top,bottom);break;
      case 7:case 8:segments.push(left,top);break;
      // SADDLES. With the centre above, the corners above join across it and the two below are cut off; with it
      // below, the reverse.
      case 5:if(centreAbove)segments.push(left,top,bottom,right);else segments.push(top,right,left,bottom);break;
      case 10:if(centreAbove)segments.push(top,right,left,bottom);else segments.push(left,top,bottom,right);break;
    }
  }
  // JOINED INTO LINES: each edge is met by at most two pieces.
  const n=segments.length/2,byEdge=new Map<number,number[]>();
  for(let s=0;s<n;s++)for(const e of [segments[2*s]!,segments[2*s+1]!]){const l=byEdge.get(e);if(l)l.push(s);else byEdge.set(e,[s]);}
  const used=new Uint8Array(n),lines:[number,number][][]=[];
  const walk=(from:number,edge:number,out:number[])=>{
    let s=from,e=edge;
    for(;;){
      const next=(byEdge.get(e)??[]).find(x=>x!==s&&!used[x]);
      if(next===undefined)return;
      used[next]=1;const a=segments[2*next]!,b=segments[2*next+1]!;e=a===e?b:a;out.push(e);s=next;
    }
  };
  for(let s=0;s<n;s++){
    if(used[s])continue;used[s]=1;
    const a=segments[2*s]!,b=segments[2*s+1]!;
    let line=[a,b];walk(s,b,line);
    // CLOSED where the walk came back to the start; otherwise extended backwards from it. Joined by concat, not by
    // spreading into unshift: a coast of a million positions overflowed the call stack (Rio de Janeiro, 2026-12-09).
    if(line[line.length-1]!==a){const back:number[]=[];walk(s,a,back);line=back.reverse().concat(line);}
    lines.push(line.map(at));
  }
  return lines;
}

/** HOW A LINE IS DRAWN, measured before it was chosen (experiment 250, question 2): as traced; simplified by
 *  Douglas-Peucker at a tolerance; or smoothed by one round of Chaikin's corner cutting and then simplified. */
export type ContourShape='traced'|'simplified'|'smoothed';

/** Douglas-Peucker, the tolerance in the coordinates' own units scaled by `sx` and `sy` (metres per degree). */
export function douglasPeucker(line:readonly [number,number][],tolerance:number,sx=1,sy=1):[number,number][]{
  if(line.length<3||!(tolerance>0))return line.slice();
  const keep=new Uint8Array(line.length);keep[0]=1;keep[line.length-1]=1;
  const stack:[number,number][]=[[0,line.length-1]];
  // A CLOSED LINE has its ends at one place, so the chord from first to last has no length: split it at its farthest
  // vertex first.
  const closed=line[0]![0]===line[line.length-1]![0]&&line[0]![1]===line[line.length-1]![1];
  if(closed){
    let far=1,best=-1;
    for(let i=1;i<line.length-1;i++){const d=Math.hypot((line[i]![0]-line[0]![0])*sx,(line[i]![1]-line[0]![1])*sy);if(d>best){best=d;far=i;}}
    keep[far]=1;stack.pop();stack.push([0,far],[far,line.length-1]);
  }
  while(stack.length){
    const [i,j]=stack.pop()!;
    const ax=line[i]![0]*sx,ay=line[i]![1]*sy,bx=line[j]![0]*sx,by=line[j]![1]*sy,dx=bx-ax,dy=by-ay,len2=dx*dx+dy*dy;
    let far=-1,best=tolerance;
    for(let k=i+1;k<j;k++){
      const px=line[k]![0]*sx,py=line[k]![1]*sy;
      const t=len2?Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/len2)):0;
      const d=Math.hypot(px-(ax+t*dx),py-(ay+t*dy));
      if(d>best){best=d;far=k;}
    }
    if(far>=0){keep[far]=1;stack.push([i,far],[far,j]);}
  }
  // A CLOSED LINE KEEPS A POSITION ON EACH SIDE: a ring narrower than the tolerance came back as first, farthest, first,
  // a hairpin of no area still counted as closed (PR #40's review, 2026-12-09). Each half keeps the position farthest
  // from its chord, so the ring stays a ring.
  if(closed){
    const far=keep.findIndex((k,i)=>k>0&&i>0);
    for(const [i,j] of [[0,far],[far,line.length-1]] as [number,number][]){
      if(j-i<2||keep.subarray(i+1,j).some(k=>k>0))continue;
      const ax=line[i]![0]*sx,ay=line[i]![1]*sy,bx=line[j]![0]*sx,by=line[j]![1]*sy;
      let pick=i+1,best=-1;
      for(let k=i+1;k<j;k++){const d=Math.abs((bx-ax)*(line[k]![1]*sy-ay)-(by-ay)*(line[k]![0]*sx-ax));if(d>best){best=d;pick=k;}}
      keep[pick]=1;
    }
  }
  return line.filter((_,k)=>keep[k]);
}

/** Chaikin's corner cutting, `rounds` times: each corner replaced by points a quarter and three quarters along its
 *  two sides. An open line keeps its ends; a closed one stays closed. */
export function chaikin(line:readonly [number,number][],rounds=2):[number,number][]{
  let out=line.slice();
  for(let k=0;k<rounds&&out.length>=3;k++){
    const closed=out[0]![0]===out[out.length-1]![0]&&out[0]![1]===out[out.length-1]![1];
    const next:[number,number][]=closed?[]:[out[0]!];
    for(let i=0;i<out.length-1;i++){
      const [ax,ay]=out[i]!,[bx,by]=out[i+1]!;
      next.push([0.75*ax+0.25*bx,0.75*ay+0.25*by],[0.25*ax+0.75*bx,0.25*ay+0.75*by]);
    }
    if(closed)next.push(next[0]!);else next.push(out[out.length-1]!);
    out=next;
  }
  return out;
}

/** Metres per degree of longitude and of latitude at a latitude: a spherical Earth, near enough for a tolerance. */
export const metresPerDegree=(lat:number):[number,number]=>[111_320*Math.cos(lat*Math.PI/180),110_574];

/** THE DEFAULT, measured (experiment 250, question 2): smoothed then simplified at 45 m, about half a 90 m cell, kept
 *  about a quarter of the traced positions and turned least per kilometre, straying at most 67 m, on Distrito Federal,
 *  Sergipe and Rio de Janeiro. The experiment's record holds the counts. */
export const CONTOUR_SHAPE:ContourShape='smoothed';
export const CONTOUR_TOLERANCE_M=45;

export function shapeLine(line:readonly [number,number][],shape:ContourShape,toleranceM:number,lat:number):[number,number][]{
  if(shape==='traced')return line.slice();
  const [sx,sy]=metresPerDegree(lat);
  // SMOOTHED: corners cut once, THEN simplified. The other order, simplified then smoothed twice, was measured and
  // refused: on five Brazilian states it kept more positions than the traced line and strayed up to 294 m from it
  // (experiment 250).
  return shape==='simplified'?douglasPeucker(line,toleranceM,sx,sy):douglasPeucker(chaikin(line,1),toleranceM,sx,sy);
}

export interface ContourOptions {interval:number; base?:number; levels?:number[]; majorEvery?:number; shape?:ContourShape;
  toleranceM?:number; unit?:string;
  /** The range the interval's levels are taken over, where several rasters are traced at the same levels (2026-12-09).
   *  Absent, the raster's own. */
  range?:{min:number;max:number}|null;
  /** Prefixed to each line's id, so the lines of several rasters do not share one. */
  idPrefix?:string}
export interface ContourCounts {levels:number; lines:number; closed:number; vertices:number; tracedVertices:number;
  lengthKm:number; min:number|null; max:number|null}

const kmBetween=(a:[number,number],b:[number,number])=>{
  const [sx,sy]=metresPerDegree((a[1]+b[1])/2);return Math.hypot((b[0]-a[0])*sx,(b[1]-a[1])*sy)/1000;};

/** Every level's lines as one line layer, each line a feature carrying its height. */
export function contourLines(grid:ContourGrid,options:ContourOptions):{layer:LineLayer;counts:ContourCounts}{
  const own=valueRange(grid.values),range=options.range===undefined?own:options.range;
  const base=options.base??0,majorEvery=Math.max(0,Math.floor(options.majorEvery??5));
  const levels=options.levels?.length?[...options.levels].sort((a,b)=>a-b):range?contourLevels(range.min,range.max,options.interval,base):[];
  const shape=options.shape??'traced',tolerance=options.toleranceM??0,unit=options.unit??'';
  const lat=grid.origin[1]+grid.resolution[1]*grid.height/2;
  const features:LineFeature[]=[];
  const counts:ContourCounts={levels:levels.length,lines:0,closed:0,vertices:0,tracedVertices:0,lengthKm:0,min:own?.min??null,max:own?.max??null};
  for(const level of levels){
    // MAJOR: every `majorEvery`-th interval from the base, as a printed map draws its index contours.
    const step=options.levels?.length?null:Math.round((level-base)/options.interval);
    const major=majorEvery>0&&step!==null&&step%majorEvery===0;
    traceLevel(grid,level).forEach((traced,i)=>{
      const line=shapeLine(traced,shape,tolerance,lat);
      counts.lines++;counts.tracedVertices+=traced.length;counts.vertices+=line.length;
      const closed=traced.length>2&&traced[0]===traced[traced.length-1];if(closed)counts.closed++;
      for(let k=1;k<traced.length;k++)counts.lengthKm+=kmBetween(traced[k-1]!,traced[k]!);
      features.push({type:'Feature',id:`${options.idPrefix??''}${level}-${i+1}`,properties:{name:`${level}${unit?` ${unit}`:''}`,height:level,major:major?'yes':'no'},
        geometry:{type:'LineString',coordinates:line}});
    });
  }
  return {layer:{kind:'lines',features,source:'contours',contours:{interval:options.levels?.length?null:options.interval,base,unit,majorEvery,
    levels:levels.length}},counts};
}
