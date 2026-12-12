/** THE KERNEL'S AREA OVERLAP CHECK GIVES THE TYPESCRIPT'S ANSWERS (gis-kernel-5, 2026-12-11). kernel/src/overlap.rs is
 *  src/area-overlap.ts ported function by function; the reference is that file as it ran, in
 *  tests/area-overlap-reference.mjs. Outlines drawn at random on a coarse grid, so parts touch, share edges, sit inside
 *  each other and cross, and holes do the same: the cases six review rounds found one at a time. The world's 233
 *  countries were held the same way by scripts/time-area-overlap.mjs --answers, every answer identical. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {measurementFault} from '../build/area-overlap.js';
import {measurementFault as reference} from './area-overlap-reference.mjs';

let seed=20261211;
const random=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
const pick=n=>Math.floor(random()*n);
const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]];
// A ring of three to seven points on the grid, sometimes crossing itself, sometimes repeating a point.
const scrawl=()=>{const n=3+pick(5),ring=Array.from({length:n},()=>[pick(9),pick(9)]);
  if(random()<0.2)ring.splice(1+pick(n-1),0,ring[pick(n)]);return [...ring,ring[0]];};
const ringOf=()=>random()<0.6?rect(pick(8),pick(8),1+pick(4),1+pick(4)):scrawl();
const partOf=()=>{const shell=ringOf(),holes=Array.from({length:pick(3)},ringOf);return [shell,...holes];};

test('gis-kernel-5: 4,000 random outlines get the answer the TypeScript gave, message for message',()=>{
  const differ=[];
  for(let k=0;k<4000;k++){
    const geometry=random()<0.3?{type:'Polygon',coordinates:partOf()}:{type:'MultiPolygon',coordinates:Array.from({length:1+pick(4)},partOf)};
    const want=reference(geometry),got=measurementFault(geometry);
    if(want!==got)differ.push({geometry:JSON.stringify(geometry.coordinates),want,got});
  }
  assert.deepEqual(differ.slice(0,3),[]);
});

test('gis-kernel-5: outlines in fractions and far from the origin, as published coordinates are',()=>{
  const differ=[];
  for(let k=0;k<1000;k++){
    const s=0.001+random()*0.01,ox=-180+random()*360,oy=-80+random()*160;
    const move=ring=>ring.map(([x,y])=>[ox+x*s,oy+y*s]);
    const geometry={type:'MultiPolygon',coordinates:Array.from({length:1+pick(4)},()=>partOf().map(move))};
    const want=reference(geometry),got=measurementFault(geometry);
    if(want!==got)differ.push({geometry:JSON.stringify(geometry.coordinates),want,got});
  }
  assert.deepEqual(differ.slice(0,3),[]);
});

// RECTANGLES ONLY, holes inside their shells: no ring crosses itself, so the later checks are reached, parts and holes
// sharing ground, filling each other's holes and touching along edges.
const boxed=()=>{const x=pick(6),y=pick(6),w=3+pick(5),h=3+pick(5),shell=rect(x,y,w,h);
  const holes=Array.from({length:pick(4)},()=>{const hw=1+pick(2),hh=1+pick(2);return rect(x+pick(w-hw+1),y+pick(h-hh+1),hw,hh);});
  return [shell,...holes];};
test('gis-kernel-5: parts and holes that share ground, fill a hole or touch, as the TypeScript answered them',()=>{
  const differ=[],seen=new Set();
  for(let k=0;k<4000;k++){
    const geometry={type:'MultiPolygon',coordinates:Array.from({length:1+pick(4)},()=>random()<0.3?[rect(pick(9),pick(9),1+pick(3),1+pick(3))]:boxed())};
    const want=reference(geometry),got=measurementFault(geometry);seen.add(want);
    if(want!==got)differ.push({geometry:JSON.stringify(geometry.coordinates),want,got});
  }
  assert.deepEqual(differ.slice(0,3),[]);
  assert.ok([...seen].some(m=>/Two holes/.test(m??''))&&[...seen].some(m=>/Two parts/.test(m??''))&&seen.has(null),[...seen].join(' | '));
});
