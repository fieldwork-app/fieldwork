/** VORONOI'S INSPECTOR SAID "THE SITES, UP TO 100" after the 100 was removed (0.237 item 34). Found 2026-12-29 while
 *  removing the isochrone's 10 beside it. Voronoi 0.9.1. Failed first on 0.9.0. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {voronoi} from '../build/catchments.js';

test("Voronoi's Inspector names its sites without a count it does not hold",()=>{
  const source=readFileSync(new URL('../src/metric-steps-ui.ts',import.meta.url),'utf8');
  const inspector=source.slice(source.indexOf('export const voronoiInspector'));
  const line=inspector.slice(0,inspector.indexOf('\n},'));
  assert.match(line,/sites:'The sites to divide the area between'/);
  assert.doesNotMatch(line,/up to \d/);
});

test('and it divides an area between more than a hundred sites',()=>{
  const at=(x,y)=>[29.2+x/111320,-1.68+y/110574];
  const sites={type:'FeatureCollection',features:Array.from({length:101},(_,i)=>({type:'Feature',id:'s'+i,properties:{name:'S'+i},
    geometry:{type:'Point',coordinates:at(50+(i%11)*90,50+Math.floor(i/11)*90)}}))};
  const ring=[at(0,0),at(1000,0),at(1000,1000),at(0,1000),at(0,0)];
  assert.equal(voronoi(sites,{type:'Polygon',coordinates:[ring]},35,'south').features.length,101);
});
