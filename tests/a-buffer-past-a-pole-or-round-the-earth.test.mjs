/** A BUFFER PAST A POLE, OR ROUND TO THE FAR SIDE OF THE EARTH (Gemini's review of PR #45, 2026-12-13). With no ceiling on
 *  the distance (0.228), a buffer can hold a pole, which a ring of longitudes and latitudes cannot go round without
 *  being cut at the seam and closed along the pole, or reach the antipode, past which every point is within it. Each
 *  came back broken: 5,000 km of a line at 60° N as 146 pieces across 360° of longitude, 15,000 km of a point as a ring
 *  jumping 360° at the seam. Here the buffer is judged as a region: points on a grid over the whole Earth, each inside
 *  it if its geodesic distance to the shape is within the radius by 1%, outside it if past it by 1%. */
import test from 'node:test';
import assert from 'node:assert/strict';
import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import {bufferGeometry} from '../build/geodesic-buffer.js';
import {geodesicMetres} from '../build/earth.js';

const along=(a,b,n)=>Array.from({length:n+1},(_,i)=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);
const rings=g=>g.type==='Polygon'?[g.coordinates]:g.coordinates;
/** Every grid point the buffer gets wrong, its longitude taken into the 360° the buffer's longitudes run over. */
function wrong(shape,line,metres){
  const out=bufferGeometry(shape,metres);
  assert.ok(out,'a buffer');
  const lons=rings(out).flat(2).map(p=>p[0]),west=Math.min(...lons),east=Math.max(...lons);
  assert.ok(east-west<=360+1e-6,`longitudes run over ${east-west}°, more than once round`);
  const misses=[];
  for(let lat=-87.5;lat<=87.5;lat+=5)for(let lon=-177.5;lon<180;lon+=5){
    const d=Math.min(...line.map(p=>geodesicMetres([lon,lat],p)));
    if(Math.abs(d-metres)<0.01*metres)continue;
    let x=lon;while(x<west)x+=360;while(x>west+360)x-=360;
    const inside=booleanPointInPolygon([x,lat],out)||booleanPointInPolygon([x-360,lat],out)||booleanPointInPolygon([x+360,lat],out);
    if(inside!==(d<metres))misses.push(`${lon},${lat}: ${Math.round(d/1000)} km, ${inside?'inside':'outside'}`);
  }
  return misses;
}

test('a line at 60° N buffered by 5,000 km holds the North Pole, as one region', () => {
  const line=along([0,60],[120,60],240);
  const out=bufferGeometry({type:'LineString',coordinates:[[0,60],[120,60]]},5_000_000);
  assert.equal(rings(out).length,1,`${rings(out).length} polygons`);
  assert.deepEqual(wrong({type:'LineString',coordinates:[[0,60],[120,60]]},line,5_000_000),[]);
});

test('a point buffered by 15,000 km holds both poles and leaves a cap round its antipode', () => {
  const line=along([0,0],[0.5,0],2);
  assert.deepEqual(wrong({type:'LineString',coordinates:[[0,0],[0.5,0]]},line,15_000_000),[]);
});

test('a buffer past half a meridian is the whole Earth: every point is within it', () => {
  for(const metres of [20_004_000,21_000_000]){
    const out=bufferGeometry({type:'LineString',coordinates:[[0,0],[0.5,0]]},metres);
    for(const p of [[180,0],[0,90],[-179.9,-89.9],[90,45]])
      assert.ok(booleanPointInPolygon(p,out)||booleanPointInPolygon([p[0]+360,p[1]],out)||booleanPointInPolygon([p[0]-360,p[1]],out),`${p} at ${metres} m`);
  }
  assert.equal(bufferGeometry({type:'Polygon',coordinates:[[[0,0],[1,0],[1,1],[0,1],[0,0]]]},-21_000_000),undefined,'and nothing is left of an area narrowed by as much');
});

test('a line near the South Pole buffered past it, and a long one buffered across the seam at 180°', () => {
  assert.deepEqual(wrong({type:'LineString',coordinates:[[-60,-70],[60,-70]]},along([-60,-70],[60,-70],240),3_000_000),[]);
  assert.deepEqual(wrong({type:'LineString',coordinates:[[150,50],[-150,50]]},along([150,50],[210,50],120),2_000_000),[]);
});

test('a loop round the North Pole buffered by 5 km is a band round it, its hole holding the pole', () => {
  const loop=Array.from({length:73},(_,i)=>[-180+i*5,89.7]);
  const out=bufferGeometry({type:'LineString',coordinates:loop},5_000);
  const at=(lon,lat)=>[-360,0,360].some(k=>booleanPointInPolygon([lon+k,lat],out));
  for(const lon of [-170,-90,0,45,135,175]){
    assert.ok(at(lon,89.7),`on the loop at ${lon}°`);
    assert.ok(!at(lon,89.6)&&!at(lon,89.8),`10 km off the loop at ${lon}°`);
  }
  assert.ok(!at(0,89.99),'the pole is in the hole');
});
