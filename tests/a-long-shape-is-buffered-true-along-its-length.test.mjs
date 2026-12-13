/** A LONG SHAPE IS BUFFERED TRUE ALONG ITS LENGTH (earth-10, 0.228, 2026-12-12): one azimuthal equidistant projection
 *  about the shape's centre keeps distances true only from that centre, so a 50 km buffer of Cape Town to Cairo came
 *  out 47.4 km wide in places (−5.3%), and Lisbon to Moscow −1.8%. Every vertex of the buffer's edge is measured here on
 *  the WGS84 geodesic, against the input densified to 1 km. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {bufferGeometry} from '../build/geodesic-buffer.js';
import {geodesicMetres} from '../build/earth.js';

/** Positions every `step` degrees or less along each edge, straight in longitude and latitude as GeoJSON draws it. */
function densify(coords,stepDeg){
  const out=[coords[0]];
  for(let i=1;i<coords.length;i++){const [a,b]=[coords[i-1],coords[i]],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/stepDeg));
    for(let j=1;j<=n;j++)out.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n]);}
  return out;
}
const R=Math.PI/180;
const haversine=(a,b)=>{const s=Math.sin((b[1]-a[1])*R/2)**2+Math.cos(a[1]*R)*Math.cos(b[1]*R)*Math.sin((b[0]-a[0])*R/2)**2;return 12742000*Math.asin(Math.sqrt(s));};
/** The geodesic distance from `p` to the nearest of `line`'s positions: the nearest by haversine, refined on the
 *  ellipsoid among its neighbours. */
function distanceToLine(p,line){
  let best=0,bestD=Infinity;
  for(let i=0;i<line.length;i++){const d=haversine(p,line[i]);if(d<bestD){bestD=d;best=i;}}
  let min=Infinity;
  for(let i=Math.max(0,best-30);i<Math.min(line.length,best+31);i++)min=Math.min(min,geodesicMetres(p,line[i]));
  return min;
}
/** The least and greatest distance from the buffer's edge to the line, as fractions of the radius. */
function edgeSpread(out,line,metres){
  const rings=out.type==='Polygon'?out.coordinates:out.coordinates.flat();
  let lo=Infinity,hi=-Infinity;
  for(const ring of rings)for(const p of ring){const d=distanceToLine(p,line)/metres;if(d<lo)lo=d;if(d>hi)hi=d;}
  return {lo,hi};
}

for(const [name,from,to] of [['Cape Town to Cairo',[18.42,-33.92],[31.24,30.04]],['Lisbon to Moscow',[-9.14,38.72],[37.62,55.76]]]){
  test(`a 50 km buffer of ${name} is 50 km wide all along it`, () => {
    const line5=densify([from,to],0.045),line1=densify([from,to],0.009);
    const out=bufferGeometry({type:'LineString',coordinates:line5},50000);
    assert.ok(out,'a buffer');
    const {lo,hi}=edgeSpread(out,line1,50000);
    assert.ok(lo>0.995&&hi<1.005,`the edge is ${(lo*50).toFixed(2)} to ${(hi*50).toFixed(2)} km from the line`);
  });
}

test('a two-point line across a continent is buffered along the line GeoJSON draws, straight in degrees', () => {
  const [from,to]=[[18.42,-33.92],[31.24,30.04]];
  const out=bufferGeometry({type:'LineString',coordinates:[from,to]},50000);
  const {lo,hi}=edgeSpread(out,densify([from,to],0.009),50000);
  assert.ok(lo>0.995&&hi<1.005,`the edge is ${(lo*50).toFixed(2)} to ${(hi*50).toFixed(2)} km from the line`);
});

test('an area the size of a continent is widened and narrowed true along its whole boundary', () => {
  // A quadrilateral about 5,000 km across, its boundary drawn every 5 km.
  const ring=densify([[5,-25],[45,-25],[45,20],[5,20],[5,-25]],0.045),edge=densify([[5,-25],[45,-25],[45,20],[5,20],[5,-25]],0.009);
  for(const metres of [50000,-50000]){
    const out=bufferGeometry({type:'Polygon',coordinates:[ring]},metres);
    assert.ok(out,`a buffer at ${metres} m`);
    const {lo,hi}=edgeSpread(out,edge,Math.abs(metres));
    assert.ok(lo>0.995&&hi<1.005,`at ${metres/1000} km the edge is ${(lo*50).toFixed(2)} to ${(hi*50).toFixed(2)} km from the boundary`);
  }
});

test('a small shape is buffered as before, about its own centre', () => {
  const line={type:'LineString',coordinates:[[30,-1],[30.5,-1.2]]};
  const out=bufferGeometry(line,2000);
  const {lo,hi}=edgeSpread(out,densify(line.coordinates,0.0009),2000);
  assert.ok(lo>0.999&&hi<1.001,`${lo} to ${hi}`);
});
