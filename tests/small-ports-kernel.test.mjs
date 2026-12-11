/** THE KERNEL'S CONVEX HULL AND DONUT MOVE GIVE THE TYPESCRIPT'S ANSWERS TO THE BIT (TODO item 4, 2026-12-11). The
 *  TypeScript is kept as tests/small-ports-reference.mjs. Random cases, seeded: scattered, on a line, on a grid (many
 *  collinear and repeated points), and points moved from one place and from scattered ones. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {hullOf} from '../build/convex-hull.js';
import {moveDonut} from '../build/geoprivacy.js';
import {hullOfReference,moveDonutReference} from './small-ports-reference.mjs';

let state=2026;const random=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};

test('the hull is the TypeScript\'s for scattered, collinear, gridded and repeated points',()=>{
  for(let trial=0;trial<300;trial++){
    const n=1+Math.floor(random()*200),kind=trial%4;
    const pts=Array.from({length:n},()=>kind===0?[random()*1e5,random()*1e5]
      :kind===1?(t=>[t*3,t*2+7])(Math.floor(random()*50))
      :kind===2?[Math.floor(random()*5)*10,Math.floor(random()*5)*10]
      :[Math.floor(random()*3),Math.floor(random()*3)]);
    assert.deepEqual(hullOf(pts),hullOfReference(pts),`trial ${trial}, ${n} points, kind ${kind}`);
  }
});

test('the donut moves each point where the TypeScript did',()=>{
  for(const seed of [0,7,4294967295]){
    const coordinates=Array.from({length:40},(_,i)=>i<20?[-0.1366,51.5133]:[-180+random()*360,-80+random()*160]);
    const input={type:'FeatureCollection',features:coordinates.map((c,i)=>({type:'Feature',id:String(i),properties:{},geometry:{type:'Point',coordinates:c}}))};
    const moved=moveDonut(input,{label:'m',innerM:0,outerM:5000,seed}).features.map(f=>f.geometry.coordinates);
    assert.deepEqual(moved,moveDonutReference(coordinates,0,5000,seed),`seed ${seed}`);
  }
});
