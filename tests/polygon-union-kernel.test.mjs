/** THE KERNEL'S UNION (gis-kernel-8, 2026-12-11) against areas known by hand, and against polyclip-ts, which it replaced,
 *  on random overlapping rings: the same pieces and holes, the same area to a part in a billion. Agreeing with polyclip-ts
 *  says the two implementations match; the hand-known areas are what say either is right. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as polyclip from 'polyclip-ts';
import {unionPolygons,intersectPolygons} from '../build/polygon-union.js';

const square=(x,y,s)=>[[x,y],[x+s,y],[x+s,y+s],[x,y+s],[x,y]];
const ringArea=r=>{let a=0;for(let i=0;i<r.length-1;i++)a+=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1];return a/2;};
const area=polys=>polys.reduce((t,p)=>t+p.reduce((s,r,i)=>s+(i?-1:1)*Math.abs(ringArea(r)),0),0);

test('areas known by hand', () => {
  assert.equal(area(unionPolygons([[square(0,0,2)],[square(1,1,2)]])),7);
  // A hole another polygon covers is filled; one nothing covers is kept, as a hole.
  const holed=[square(0,0,10),square(2,2,2).reverse()];
  assert.equal(area(unionPolygons([holed,[square(1,1,4)]])),100);
  const kept=unionPolygons([holed,[square(20,20,1)]]);
  assert.equal(kept.length,2);assert.equal(area(kept),97);
  // Squares that only touch along an edge are one piece.
  assert.equal(unionPolygons([[square(0,0,1)],[square(1,0,1)]]).length,1);
  // A ring given clockwise is the same polygon.
  assert.equal(area(unionPolygons([[square(0,0,2).reverse()],[square(1,1,2)]])),7);
  assert.deepEqual(unionPolygons([]),[]);
});

test('every ring comes out closed, outer rings anticlockwise and holes clockwise', () => {
  const out=unionPolygons([[square(0,0,10),square(2,2,2).reverse()],[square(5,5,8)]]);
  for(const polygon of out)polygon.forEach((ring,i)=>{
    assert.deepEqual(ring[0],ring.at(-1));
    assert.ok(i===0?ringArea(ring)>0:ringArea(ring)<0);
  });
});

test('on random overlapping rings in degrees, the pieces, holes and area polyclip-ts gives', () => {
  let seed=7;const random=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
  const blob=(cx,cy,r,n)=>{const ring=Array.from({length:n},(_,i)=>{const a=2*Math.PI*i/n,q=r*(0.6+0.4*random());return [cx+q*Math.cos(a),cy+q*Math.sin(a)];});ring.push(ring[0]);return ring;};
  for(let run=0;run<30;run++){
    const parts=Array.from({length:5+Math.floor(random()*40)},()=>[blob(-0.14+random()*0.02,51.51+random()*0.02,0.001+random()*0.003,8+Math.floor(random()*24))]);
    const mine=unionPolygons(parts),theirs=polyclip.union(parts[0],...parts.slice(1));
    assert.equal(mine.length,theirs.length,`run ${run}: pieces`);
    assert.equal(mine.reduce((n,p)=>n+p.length-1,0),theirs.reduce((n,p)=>n+p.length-1,0),`run ${run}: holes`);
    const a=area(mine),b=area(theirs);
    assert.ok(Math.abs(a-b)<=1e-9*b,`run ${run}: ${a} against ${b}`);
  }
});

test('intersection: areas known by hand', () => {
  assert.equal(area(intersectPolygons([[square(0,0,2)]],[[square(1,1,2)]])),1);
  assert.deepEqual(intersectPolygons([[square(0,0,1)]],[[square(5,5,1)]]),[]);
  assert.deepEqual(intersectPolygons([],[[square(0,0,1)]]),[]);
  // A clip with a hole leaves the hole out; two clip parts that overlap count once.
  assert.equal(area(intersectPolygons([[square(0,0,10)]],[[square(2,2,6),square(4,4,2).reverse()]])),32);
  assert.equal(area(intersectPolygons([[square(0,0,10)]],[[square(0,0,4)],[square(2,2,4)]])),28);
});

test('intersection: on random rings, what polyclip-ts gives', () => {
  let seed=11;const random=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
  const blob=(cx,cy,r,n)=>{const ring=Array.from({length:n},(_,i)=>{const a=2*Math.PI*i/n,q=r*(0.6+0.4*random());return [cx+q*Math.cos(a),cy+q*Math.sin(a)];});ring.push(ring[0]);return ring;};
  for(let run=0;run<30;run++){
    const a=Array.from({length:1+Math.floor(random()*6)},()=>[blob(30+random()*0.5,-1+random()*0.5,0.05+random()*0.2,12+Math.floor(random()*30))]);
    const b=Array.from({length:1+Math.floor(random()*6)},()=>[blob(30+random()*0.5,-1+random()*0.5,0.05+random()*0.2,12+Math.floor(random()*30))]);
    const mine=intersectPolygons(a,b),theirs=polyclip.intersection(polyclip.union(a[0],...a.slice(1)),polyclip.union(b[0],...b.slice(1)));
    assert.equal(mine.length,theirs.length,`run ${run}: pieces`);
    const x=area(mine),y=area(theirs);
    assert.ok(Math.abs(x-y)<=1e-9*Math.max(y,1e-12),`run ${run}: ${x} against ${y}`);
  }
});

test('a ring with a coordinate that is not a number is refused by name, and the kernel is not stopped', () => {
  // Gemini's review of PR #44 (2026-12-11): a NaN reached i_overlay and trapped the kernel ("unreachable").
  assert.throws(()=>unionPolygons([[[[0,0],[1,0],[NaN,1],[0,0]]]]),/not a number/);
  assert.throws(()=>intersectPolygons([[square(0,0,1)]],[[[[0,0],[Infinity,0],[1,1],[0,0]]]]),/not a number/);
  assert.equal(area(unionPolygons([[square(0,0,2)],[square(1,1,2)]])),7);
});

test('a hole whose outer ring is too small to be one is dropped with it, not punched from the polygon before', () => {
  // Gemini's review of PR #44 (2026-12-11): the hole of a two-point outer ring was attached to the previous polygon.
  const out=unionPolygons([[square(0,0,10)],[[[20,20],[21,21],[20,20]],square(2,2,2).reverse()]]);
  assert.equal(out.length,1);assert.equal(out[0].length,1);assert.equal(area(out),100);
});
