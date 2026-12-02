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

type Rings=Position[][];
type Where='in'|'out'|'on';
interface RingIndex {ring:Position[]; south:number; band:number; bands:number[][]}

function indexRing(ring:Position[]):RingIndex{
  let south=Infinity,north=-Infinity;for(const p of ring){if(p[1]<south)south=p[1];if(p[1]>north)north=p[1];}
  const n=Math.max(1,Math.ceil(ring.length/8)),band=((north-south)||1)/n;
  const bands:number[][]=Array.from({length:n},()=>[]);
  const at=(y:number)=>Math.min(n-1,Math.max(0,Math.floor((y-south)/band)));
  for(let i=0;i<ring.length-1;i++){const a=ring[i]![1],b=ring[i+1]![1];
    for(let k=at(Math.min(a,b));k<=at(Math.max(a,b));k++)bands[k]!.push(i);}
  return {ring,south,band,bands};
}
const TOUCH=1e-12;
function where(ix:RingIndex,p:Position):Where{
  const k=Math.floor((p[1]-ix.south)/ix.band);
  const edges=ix.bands[Math.min(ix.bands.length-1,Math.max(0,k))];
  if(!edges||p[1]<ix.south-TOUCH)return 'out';
  let inside=false;
  for(const i of edges){const a=ix.ring[i]!,b=ix.ring[i+1]!;
    // ON THE EDGE: collinear, and within its box.
    const cross=(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
    if(Math.abs(cross)<=TOUCH*Math.max(1,Math.hypot(b[0]-a[0],b[1]-a[1]))&&p[0]>=Math.min(a[0],b[0])-TOUCH&&p[0]<=Math.max(a[0],b[0])+TOUCH
      &&p[1]>=Math.min(a[1],b[1])-TOUCH&&p[1]<=Math.max(a[1],b[1])+TOUCH)return 'on';
    if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  return inside?'in':'out';
}
/** A point against a part: inside its shell and in none of its holes. */
function partWhere(ix:RingIndex[],p:Position):Where{
  const o=where(ix[0]!,p);if(o!=='in')return o;
  for(const h of ix.slice(1)){const w=where(h,p);if(w==='on')return 'on';if(w==='in')return 'out';}
  return 'in';
}
const probes=(rings:Rings)=>rings.flatMap(r=>r.slice(0,-1).flatMap((p,i)=>[p,[(p[0]+r[i+1]![0])/2,(p[1]+r[i+1]![1])/2] as Position]));
const boxOf=(ring:readonly Position[])=>{let w=Infinity,s=Infinity,e=-Infinity,n=-Infinity;
  for(const [x,y] of ring){if(x<w)w=x;if(x>e)e=x;if(y<s)s=y;if(y>n)n=y;}return [w,s,e,n] as const;};
type Box=readonly [number,number,number,number];
type Edge=[Position,Position];
/** A part's probes and edges in a grid over its box, built once, so a pair reads only the cells where both boxes are. */
interface Gridded {box:Box; cols:number; rows:number; w:number; h:number; points:Position[][]; edges:Edge[][]; pointCount:number}
function gridPart(rings:Rings,box:Box):Gridded{
  const pts=probes(rings),n=Math.max(1,Math.ceil(Math.sqrt(pts.length/4)));
  const g:Gridded={box,cols:n,rows:n,w:((box[2]-box[0])||1)/n,h:((box[3]-box[1])||1)/n,
    points:Array.from({length:n*n},()=>[]),edges:Array.from({length:n*n},()=>[]),pointCount:pts.length};
  for(const p of pts)g.points[cell(g,p[0],p[1])]!.push(p);
  for(const r of rings)for(let k=0;k<r.length-1;k++){const e:Edge=[r[k]!,r[k+1]!];
    const [c0,r0]=colRow(g,Math.min(e[0][0],e[1][0]),Math.min(e[0][1],e[1][1])),[c1,r1]=colRow(g,Math.max(e[0][0],e[1][0]),Math.max(e[0][1],e[1][1]));
    for(let y=r0;y<=r1;y++)for(let x=c0;x<=c1;x++)g.edges[y*g.cols+x]!.push(e);}
  return g;
}
function colRow(g:Gridded,x:number,y:number):[number,number]{
  return [Math.min(g.cols-1,Math.max(0,Math.floor((x-g.box[0])/g.w))),Math.min(g.rows-1,Math.max(0,Math.floor((y-g.box[1])/g.h)))];}
const cell=(g:Gridded,x:number,y:number)=>{const [c,r]=colRow(g,x,y);return r*g.cols+c;};
const within=(p:Position,b:Box)=>p[0]>=b[0]&&p[0]<=b[2]&&p[1]>=b[1]&&p[1]<=b[3];
function inBox<T>(g:Gridded,b:Box,of:'points'|'edges',keep:(t:T)=>boolean):T[]{
  const [c0,r0]=colRow(g,b[0],b[1]),[c1,r1]=colRow(g,b[2],b[3]),out:T[]=[],seen=new Set<T>();
  for(let y=r0;y<=r1;y++)for(let x=c0;x<=c1;x++)for(const t of g[of][y*g.cols+x]! as T[])if(!seen.has(t)&&keep(t)){seen.add(t);out.push(t);}
  return out;
}
const pointsIn=(g:Gridded,b:Box)=>inBox<Position>(g,b,'points',p=>within(p,b));
const edgesIn=(g:Gridded,b:Box)=>inBox<Edge>(g,b,'edges',e=>Math.max(e[0][0],e[1][0])>=b[0]&&Math.min(e[0][0],e[1][0])<=b[2]
  &&Math.max(e[0][1],e[1][1])>=b[1]&&Math.min(e[0][1],e[1][1])<=b[3])
  .sort((x,y)=>Math.min(x[0][0],x[1][0])-Math.min(y[0][0],y[1][0]));

const side=(p:Position,q:Position,r:Position)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
/** Two edges passing through each other: not meeting at an end, nor lying along one line. */
const proper=(a:Position,b:Position,c:Position,d:Position)=>{const d1=side(c,d,a),d2=side(c,d,b),d3=side(a,b,c),d4=side(a,b,d);
  return ((d1>0&&d2<0)||(d1<0&&d2>0))&&((d3>0&&d4<0)||(d3<0&&d4>0));};
const westOf=(e:Edge)=>Math.min(e[0][0],e[1][0]),eastOf=(e:Edge)=>Math.max(e[0][0],e[1][0]);
const ringEdges=(ring:Position[])=>ring.slice(0,-1).map((p,k)=>[p,ring[k+1]!] as Edge).sort((x,y)=>westOf(x)-westOf(y));

/** A RING CROSSING ITSELF (Copilot's sixth review of PR #15): two of its edges properly cross. Edges that meet at a
 *  vertex, as next edges do and as a ring touching itself at a point does, do not. A sweep from west to east. */
function selfCrosses(ring:Position[]):'crosses'|'along'|null{
  let active:Edge[]=[];
  for(const e of ringEdges(ring)){const x=westOf(e);
    let k=0;for(const o of active)if(eastOf(o)>=x)active[k++]=o;active.length=k;
    for(const o of active){if(proper(e[0],e[1],o[0],o[1]))return 'crosses';if(runAlong(e,o))return 'along';}
    active.push(e);}
  return crossesAtVertex(ring)?'crosses':null;
}
/** TWO EDGES RUNNING ALONG EACH OTHER (Copilot's review of PR #16): on one line and sharing a stretch of positive length,
 *  as where a ring traces the same square twice and its area counts that ground twice. No crossing test sees it, since
 *  the edges never pass through each other. Edges that only meet at a point, end to end or at a touch, are not this. */
function runAlong(e:Edge,o:Edge):boolean{
  const [a,b]=e,[c,d]=o;
  if(side(a,b,c)!==0||side(a,b,d)!==0)return false;
  const axis=Math.abs(b[0]-a[0])>=Math.abs(b[1]-a[1])?0:1;
  const lo=Math.max(Math.min(a[axis],b[axis]),Math.min(c[axis],d[axis])),hi=Math.min(Math.max(a[axis],b[axis]),Math.max(c[axis],d[axis]));
  return hi>lo;
}

/** A CROSSING THROUGH A VERTEX (Copilot's reviews of PR #16): with the crossing point written as a vertex, no two edges
 *  cross through each other's interiors, and the sweep above sees nothing. Within one ring, or between a shell and its
 *  hole. Two ways:
 *  - a vertex of one ring lying inside an edge of the other (or of itself), its neighbours strictly on opposite sides;
 *  - a vertex both pass through, the two passes interleaving: the second pass's edges on different sides of the first's.
 *  A point written twice in a row is read once, so a zero-length edge gives no false direction; the kept outline is
 *  unchanged. Touching without crossing, at a vertex or a point of an edge, has its neighbours on one side. */
const distinct=(ring:Position[])=>{const out=ring.filter((p,i)=>i===0||p[0]!==ring[i-1]![0]||p[1]!==ring[i-1]![1]);
  return out.length>1&&(out[0]![0]!==out.at(-1)![0]||out[0]![1]!==out.at(-1)![1])?[...out,out[0]!]:out;};
/** A RING'S VERTICES, ONCE: its distinct points, its edges in a grid, and its vertex indices sorted from west to east, so a
 *  hole is compared with only the stretch of its shell inside the hole's box (Greenland's mainland and its holes took
 *  14 s when every hole walked the whole shell). */
interface RingIndexV {ring:Position[]; n:number; grid:Gridded; order:number[]; xs:Float64Array}
const vertexIndexes=new WeakMap<Position[],RingIndexV>();
function vertexIndex(raw:Position[]):RingIndexV{
  let x=vertexIndexes.get(raw);if(x)return x;
  const ring=distinct(raw),n=ring.length-1,grid=gridPart([ring],boxOf(ring));
  const order=Array.from({length:Math.max(0,n)},(_,i)=>i).sort((i,j)=>ring[i]![0]-ring[j]![0]);
  x={ring,n,grid,order,xs:Float64Array.from(order,i=>ring[i]![0])};vertexIndexes.set(raw,x);return x;
}
const firstAtLeast=(xs:ArrayLike<number>,x:number)=>{let lo=0,hi=xs.length;while(lo<hi){const m=(lo+hi)>>1;if(xs[m]!<x)lo=m+1;else hi=m;}return lo;};
function crossesAtVertex(A:Position[],B?:Position[]):boolean{
  const ia=vertexIndex(A),ib=B?vertexIndex(B):ia,ra=ia.ring,rb=ib.ring,na=ia.n,nb=ib.n;if(na<3||nb<3)return false;
  const at=(r:Position[],n:number)=>(i:number)=>r[((i%n)+n)%n]!;
  const atA=at(ra,na),atB=at(rb,nb);
  // The vertices of one ring inside a box: all of them within one ring, only those in the other's box between two.
  const within=(ix:RingIndexV,box:Box|null)=>{if(!box)return ix.order;
    const out:number[]=[];for(let k=firstAtLeast(ix.xs,box[0]);k<ix.order.length&&ix.xs[k]!<=box[2];k++){const i=ix.order[k]!,y=ix.ring[i]![1];
      if(y>=box[1]&&y<=box[3])out.push(i);}return out;};
  const onEdges=(indices:number[],atV:(i:number)=>Position,edges:Gridded)=>{
    for(const i of indices){const v=atV(i),before=atV(i-1),after=atV(i+1);
      for(const [a,b] of edgesIn(edges,[v[0],v[1],v[0],v[1]])){
        if((a[0]===v[0]&&a[1]===v[1])||(b[0]===v[0]&&b[1]===v[1]))continue;
        if(side(a,b,v)!==0)continue;
        if(v[0]<Math.min(a[0],b[0])||v[0]>Math.max(a[0],b[0])||v[1]<Math.min(a[1],b[1])||v[1]>Math.max(a[1],b[1]))continue;
        const s1=side(a,b,before),s2=side(a,b,after);
        if((s1>0&&s2<0)||(s1<0&&s2>0))return true;
      }}
    return false;};
  const boxB=B?ib.grid.box:null,boxA=B?ia.grid.box:null;
  const nearA=within(ia,boxB);
  if(onEdges(nearA,atA,ib.grid)||(B&&onEdges(within(ib,boxA),atB,ia.grid)))return true;
  const key=(p:Position)=>`${p[0]},${p[1]}`,where=new Map<string,number[]>();
  for(let j=0;j<nb;j++)(where.get(key(atB(j)))??where.set(key(atB(j)),[]).get(key(atB(j)))!).push(j);
  const angle=(v:Position,p:Position)=>Math.atan2(p[1]-v[1],p[0]-v[0]);
  for(const i of nearA){const v=atA(i),js=where.get(key(v));if(!js)continue;
    for(const j of js){if(!B&&j<=i)continue;
      const a1=angle(v,atA(i-1)),a2=angle(v,atA(i+1)),b1=angle(v,atB(j-1)),b2=angle(v,atB(j+1));
      const lo=Math.min(a1,a2),hi=Math.max(a1,a2),inside=(t:number)=>t>lo&&t<hi;
      if([b1,b2].some(t=>t===a1||t===a2))continue;
      if(inside(b1)!==inside(b2))return true;
    }}
  return false;
}

/** Edges of two parts that properly cross: through each other, not meeting at an end or along a line. Both lists sorted
 *  from west to east. */
function properlyCross(E:Edge[],F:Edge[]):boolean{
  const west=westOf,east=eastOf;
  let i=0,j=0,activeE:Edge[]=[],activeF:Edge[]=[];
  while(i<E.length||j<F.length){
    const fromE=j>=F.length||(i<E.length&&west(E[i]!)<=west(F[j]!));
    const e=fromE?E[i++]!:F[j++]!,x=west(e);
    const others=(fromE?activeF:activeE).filter(o=>east(o)>=x);
    if(fromE)activeF=others;else activeE=others;
    for(const o of others)if(proper(e[0],e[1],o[0],o[1]))return true;
    (fromE?activeE:activeF).push(e);
  }
  return false;
}

/** WHICH OF A PART'S RINGS A POINT LIES ON: 0 its shell, k its k-th hole, -1 none. */
const ringOn=(ix:RingIndex[],p:Position)=>ix.findIndex(r=>where(r,p)==='on');

/** TWO OF THESE POLYGONS SHARING GROUND, by a sweep from west to east over their boxes; then their points, their edges and
 *  their outlines. Used for an outline's parts, and for the holes of each part, which share ground when they overlap. */
function anyShareGround(polys:Rings[]):boolean{
  const box=polys.map(rings=>boxOf(rings[0]!));
  const indexes=new Map<number,RingIndex[]>(),grids=new Map<number,Gridded>();
  const ix=(i:number)=>{let x=indexes.get(i);if(!x){x=polys[i]!.map(indexRing);indexes.set(i,x);}return x;};
  const gridOf=(i:number)=>{let x=grids.get(i);if(!x){x=gridPart(polys[i]!,box[i]!);grids.set(i,x);}return x;};
  // ONE OUTLINE WHOLLY ON THE OTHER'S: the same ground where it lies on the other's shell (identical parts), none where
  // it lies on one of the other's holes (a part exactly filling a hole: Copilot's fifth review of PR #15).
  const wholeOn=(x:number,pts:Position[],at:Where[],g:Gridded)=>{
    if(pts.length!==g.pointCount||!at.every(w=>w==='on'))return false;
    const rings=new Set(pts.map(p=>ringOn(ix(x),p)));
    return !(rings.size===1&&[...rings][0]!>0);
  };
  const order=polys.map((_,i)=>i).sort((a,b)=>box[a]![0]-box[b]![0]);
  for(let i=0;i<order.length;i++){const a=order[i]!,A=box[a]!;
    for(let j=i+1;j<order.length;j++){const b=order[j]!,B=box[b]!;if(B[0]>A[2])break;
      if(B[1]>A[3]||A[1]>B[3])continue;
      // ONLY WHERE BOTH BOXES ARE: a point outside the other's box is outside it, and an edge outside cannot cross it.
      const both:Box=[Math.max(A[0],B[0]),Math.max(A[1],B[1]),Math.min(A[2],B[2]),Math.min(A[3],B[3])];
      const sa=gridOf(a),sb=gridOf(b),pa=pointsIn(sa,both),pb=pointsIn(sb,both);
      const inB=pa.map(p=>partWhere(ix(b),p)),inA=pb.map(p=>partWhere(ix(a),p));
      if(inB.includes('in')||inA.includes('in'))return true;
      if(wholeOn(a,pb,inA,sb)||wholeOn(b,pa,inB,sa))return true;
      if(properlyCross(edgesIn(sa,both),edgesIn(sb,both)))return true;
    }}
  return false;
}

export function measurementFault(boundary:Boundary|undefined|null):string|null{
  if(!boundary||(boundary.type!=='Polygon'&&boundary.type!=='MultiPolygon'))return null;
  const parts=(boundary.type==='Polygon'?[boundary.coordinates]:boundary.coordinates) as Rings[];
  // EACH HOLE WITHIN ITS PART'S SHELL.
  // NO RING CROSSING ITSELF.
  for(const rings of parts)for(const ring of rings){const fault=selfCrosses(ring);
    if(fault==='crosses')return 'A ring of this outline crosses itself, as it was published, so its area would be neither side\'s.';
    if(fault==='along')return 'A ring of this outline runs back along itself, as it was published, so its area would count that ground twice.';}
  for(const rings of parts){if(rings.length<2)continue;
    const box=boxOf(rings[0]!),[w,s,e,n]=box,shell=indexRing(rings[0]!),shellGrid=gridPart([rings[0]!],box);
    // A hole crossing its shell between the points probed, as across a notch in a concave shell (Copilot's sixth review).
    for(const hole of rings.slice(1)){const hb=boxOf(hole),[hw,hs,he,hn]=hb;
      if(hw<w||hs<s||he>e||hn>n||probes([hole]).some(p=>where(shell,p)==='out')||properlyCross(edgesIn(shellGrid,hb),ringEdges(hole))
        ||crossesAtVertex(rings[0]!,hole))
        return 'A hole in this outline lies outside its part, as it was published, so its area would take away ground the part never covered.';}
    // NO TWO HOLES OF A PART SHARING GROUND, which would be taken away twice (Copilot's fifth review of PR #15).
    if(rings.length>2&&anyShareGround(rings.slice(1).map(h=>[h])))
      return 'Two holes in one part of this outline share ground, as it was published, so its area would take that ground away twice.';}
  if(parts.length>1&&anyShareGround(parts))
    return 'Two parts of this outline share ground, as it was published, so its area would count that ground twice.';
  return null;
}
