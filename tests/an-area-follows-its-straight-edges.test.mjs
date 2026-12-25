/** AN AREA FOLLOWS THE EDGES THE OTHER STEPS DRAW (gis-3, 2026-12-25; the practitioner: "Both"). GeoJSON's edge is
 *  straight in longitude and latitude (RFC 7946 §3.1.1), and clipping and counting read it so; the area bent the same
 *  edges into geodesics, which on a drawn box 5° wide from 30°N moved its north side 2.7 km (docs/audits/gis_audit.md,
 *  section 6). A box of parallels and meridians now has its latitude-longitude cell's area, to rounding. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {polygonAreaM2,cellAreaM2} from '../build/earth.js';

const box=(w,s,e,n)=>({type:'Polygon',coordinates:[[[w,s],[e,s],[e,n],[w,n],[w,s]]]});
const near=(a,b)=>Math.abs(a-b)<=1e-9*Math.abs(b);

test('a drawn box has the area between its parallels and meridians', () => {
  for(const [w,s,e,n] of [[0,30,5,31],[10,45,30,46],[-5,-61,15,-60],[100,0,120,1]]){
    const got=polygonAreaM2(box(w,s,e,n)),want=cellAreaM2(s,n,e-w);
    assert.ok(near(got,want),`${[w,s,e,n]}: ${got} against ${want}`);
  }
});

test('a box across 180°, a hole, and a multipolygon', () => {
  assert.ok(near(polygonAreaM2(box(170,-20,190,-10)),cellAreaM2(-20,-10,20)));
  const across={type:'Polygon',coordinates:[[[170,-20],[-170,-20],[-170,-10],[170,-10],[170,-20]]]};
  assert.ok(near(polygonAreaM2(across),cellAreaM2(-20,-10,20)));
  const holed={type:'Polygon',coordinates:[box(0,0,4,4).coordinates[0],[[1,1],[1,2],[2,2],[2,1],[1,1]]]};
  assert.ok(near(polygonAreaM2(holed),cellAreaM2(0,4,4)-cellAreaM2(1,2,1)));
  const two={type:'MultiPolygon',coordinates:[box(0,0,1,1).coordinates,box(5,5,6,6).coordinates]};
  assert.ok(near(polygonAreaM2(two),cellAreaM2(0,1,1)+cellAreaM2(5,6,1)));
});
