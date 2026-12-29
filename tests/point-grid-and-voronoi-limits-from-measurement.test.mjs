/** POINT GRID AND VORONOI, SET FROM THE MEASUREMENT (0.237 item 34; the practitioner, 2026-12-27: "Agree"). Point
 *  grid refused above 10,000 cells and 2,000 points, and Voronoi above 50 km across and 100 sites: chosen numbers, found
 *  outside the ledger. Measured in Chromium (docs/audits/limits-outside-the-ledger.md): Point grid ran to 290,487 points
 *  through a map and a table, and the Voronoi's time did not move with its extent. Point grid now refuses only past the
 *  measured point limit, MAX_POINT_RECORDS; the Voronoi's extent is bounded by its projection's own guard. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {gridPoints} from '../build/point-grid.js';
import {voronoi} from '../build/catchments.js';
import {MAX_POINT_RECORDS} from '../build/point-layers.js';

const square=(lon,lat,km)=>{const d=km/111/2,e=km/(111.32*Math.cos(lat*Math.PI/180))/2;
  return {type:'Polygon',coordinates:[[[lon-e,lat-d],[lon+e,lat-d],[lon+e,lat+d],[lon-e,lat+d],[lon-e,lat-d]]]};};

test('a province-sized grid is made: more than 10,000 cells and 2,000 points',()=>{
  const points=gridPoints(square(29.5,-2.0,30),250);
  assert.ok(points.length>10000,`${points.length} points`);
  assert.equal(points.at(-1).id,`sample-${points.length}`);
});

test('a grid past the measured point limit is refused, and says the limit and what to change',()=>{
  assert.equal(MAX_POINT_RECORDS,250000);
  assert.throws(()=>gridPoints(square(29.5,-2.0,90),150),
    e=>/250,000/.test(e.message)&&/spacing/i.test(e.message));
});

test('a Voronoi divides an area wider than 50 km, among more than 100 sites',()=>{
  const area=square(27,3.5,200);let s=7;const rnd=()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296;};
  const features=Array.from({length:150},(_,i)=>({type:'Feature',id:`s${i}`,properties:{name:`s${i}`},
    geometry:{type:'Point',coordinates:[26.1+rnd()*1.8,2.6+rnd()*1.8]}}));
  const cells=voronoi({type:'FeatureCollection',features},area,35,'north');
  assert.equal(cells.features.length,150);
});

test('the projection still refuses an area it cannot hold',()=>{
  const features=[{type:'Feature',id:'a',properties:{name:'a'},geometry:{type:'Point',coordinates:[27,1]}},
    {type:'Feature',id:'b',properties:{name:'b'},geometry:{type:'Point',coordinates:[27.5,1.5]}}];
  assert.throws(()=>voronoi({type:'FeatureCollection',features},square(27,0.5,400),35,'north'),/UTM zone\/hemisphere guard/);
});
