/** LINES ARE WIDENED IN THE KERNEL (0.238 item 13, 2026-12-29). JSTS widened them, and on the isochrone's corridor that
 *  was 80% of the time; i_overlay's stroke in the kernel is 7 times faster there (Node, 30 sites over 40,000 junctions),
 *  its arcs cut twice as finely, so the outline sits nearer the round shape it stands for. Failed first on JSTS, whose
 *  arcs, eight segments to a quarter circle, left a 100 m line widened by 10 m 0.087% short of its true area. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {bufferGeometry} from '../build/geodesic-buffer.js';

// Metres from degrees about a latitude, on the WGS84 ellipsoid's radii there.
const A=6378137,E2=0.00669437999014;
const local=(lat0)=>{const s=Math.sin(lat0*Math.PI/180),w=1-E2*s*s,N=A/Math.sqrt(w),M=A*(1-E2)/w**1.5;
  return ([lon,lat])=>[lon*Math.PI/180*N*Math.cos(lat0*Math.PI/180),lat*Math.PI/180*M];};
const area=(rings,f)=>rings.reduce((t,ring,i)=>{let a=0;const p=ring.map(f);for(let j=0;j<p.length-1;j++)a+=p[j][0]*p[j+1][1]-p[j+1][0]*p[j][1];return t+Math.abs(a)/2*(i?-1:1);},0);

test('a straight line widened is a stadium within 0.04% of its true area',()=>{
  const lat=0.5,f=local(lat),[x0]=f([29,lat]);
  const east=100/(f([30,lat])[0]-x0);           // degrees of longitude in 100 m
  const g=bufferGeometry({type:'LineString',coordinates:[[29,lat],[29+east,lat]]},10,8);
  assert.equal(g.type,'Polygon');
  const got=area(g.coordinates,f),exact=2*10*100+Math.PI*10*10;
  assert.ok(Math.abs(got-exact)/exact<4e-4,`${got.toFixed(2)} m² against ${exact.toFixed(2)}: ${((got-exact)/exact*100).toFixed(3)}%`);
  assert.ok(got<=exact,'the arcs are cut inside the circle, so never larger');
});

test('two lines widened come back as one shape where they overlap',()=>{
  const g=bufferGeometry({type:'MultiLineString',coordinates:[[[29,0.5],[29.001,0.5]],[[29.0005,0.4995],[29.0005,0.5005]]]},20,8);
  assert.equal(g.type,'Polygon','one polygon, not two that overlap');
});
