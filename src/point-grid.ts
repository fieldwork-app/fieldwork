/** A regular grid of points inside a boundary, at a stated spacing.
 *
 *  Lifted out of `old-naledi.ts` on 2026-10-12. The computation was always general — a bounding
 *  extent, a metre spacing converted to degrees at the extent's mid-latitude, and a containment
 *  test — but it lived in a worked example's module, was titled "Sample locations", described
 *  itself as generating "demonstration points", and stamped `samplingBasis: 'demonstration-grid'`
 *  onto every point it produced. None of that follows from making a grid.
 *
 *  So this is a generalisation in place rather than a new widget: the node type does not change,
 *  no saved workflow migrates, and no example's node count moves. What changes is that the widget
 *  stops declaring itself example-specific, which is what the practitioner's rule asks of it.
 *
 *  The spacing is converted with WGS84's metres in a degree at the mid-latitude (earth.ts). That is
 *  a local approximation, not a projection, and it is why the receipt says so rather than claiming
 *  a metric grid.
 */
import {metresEast,metresNorth} from './earth.js';
import type {Boundary,Position} from './types.js';
import {pointRelation,pointRelations} from './spatial-predicates.js';
import {MAX_POINT_RECORDS} from './point-layers.js';
import {lowest,highest} from './extremes.js';

/** Inside or on the boundary, by the kernel's one point-in-area test (pointRelation, kernel/src/relation.rs; until
 *  2026-12-02 an even-odd test of its own here, with no answer for a point on the line, gis-kernel-3). No default
 *  geometry: a containment test that falls back to one example's boundary is how a general function stays example-bound. */
export function containsPoint(point:Position,geometry:Boundary):boolean{
  return pointRelation(point,geometry)!=='Outside';
}

export function boundaryExtent(g:Boundary){
  const pts=g.type==='MultiPolygon'?g.coordinates.flat(2):g.coordinates.flat();
  return [lowest(pts.map(p=>p[0])),lowest(pts.map(p=>p[1])),highest(pts.map(p=>p[0])),highest(pts.map(p=>p[1]))];
}

export interface GridPoint {id:string; name:string; coordinates:Position}

/** ONE LIMIT, THE MEASURED ONE (0.237 item 34; the practitioner, 2026-12-27: "Agree"). Until then this refused above
 *  10,000 cells and 2,000 points, both chosen and neither in the caps ledger. Pushed in Chromium, Point grid ran to a
 *  map and a table at 290,487 points (Sierra Leone at 500 m, 28 s), so the limit is now the one measured for points,
 *  MAX_POINT_RECORDS (docs/audits/limits-outside-the-ledger.md). Still a refusal rather than a truncation: a grid cut
 *  short would under-cover the boundary, and nothing downstream could tell.
 *
 *  Each row of cells goes to the kernel's point test in one call (pointRelations) rather than one call a cell, which
 *  measured about 20% faster on a province. */
export function gridPoints(geometry:Boundary,spacingM:number):GridPoint[]{
  const [x0,y0,x1,y1]=boundaryExtent(geometry),dy=spacingM/metresNorth((y0+y1)/2),dx=spacingM/metresEast((y0+y1)/2);
  const points:GridPoint[]=[];
  // ONLY WHERE A PART REACHES (PR #69's review): every cell of the whole extent was tested, so small parts far apart,
  // such as islands, made millions of cells for a few hundred points. The lattice is the extent's as before; each row is
  // scanned over the columns some part's extent covers, in order, so the points and their numbers are unchanged.
  const parts=(geometry.type==='MultiPolygon'?geometry.coordinates:[geometry.coordinates]).map(p=>{
    const xs=p.flat().map(q=>q[0]),ys=p.flat().map(q=>q[1]);
    return [lowest(xs),lowest(ys),highest(xs),highest(ys)] as const;});
  // The columns summed as before, to the last bit; each part's span is widened by a column either side, so no cell the
  // whole-extent scan tested inside a part is missed, and the containment test still decides.
  const xs:number[]=[];for(let x=x0+dx/2;x<x1;x+=dx)xs.push(x);
  for(let y=y0+dy/2;y<y1;y+=dy){
    const spans=parts.filter(([,b0,,b1])=>y>=b0-dy&&y<=b1+dy)
      .map(([a0,,a1])=>[Math.max(0,Math.floor((a0-x0)/dx-0.5)-1),Math.min(xs.length-1,Math.ceil((a1-x0)/dx-0.5)+1)] as const)
      .filter(([a,b])=>a<=b).sort((a,b)=>a[0]-b[0]);
    const row:Position[]=[];let next=0;
    for(const [a,b] of spans)for(let i=Math.max(a,next);i<=b;i++){row.push([xs[i]!,y]);next=i+1;}
    if(!row.length)continue;
    const relations=pointRelations(row,geometry);
    row.forEach((p,i)=>{if(relations[i]==='Outside')return;
      if(points.length>=MAX_POINT_RECORDS)throw new Error(`This grid would make more than `
        +`${MAX_POINT_RECORDS.toLocaleString('en')} points, the most a map or table of points is measured to draw. `
        +'Increase the spacing, or use a smaller study area.');
      points.push({id:`sample-${points.length+1}`,name:`Sample ${points.length+1}`,coordinates:p});});
  }
  return points;
}

export const GRID_METHOD='Regular point grid using a local geographic spacing approximation and boundary containment. '
  +'The points are generated positions, not households, population or observations.';
