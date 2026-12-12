#!/usr/bin/env node
/** BUFFERS OF LINES AND AREAS, timed (earth-8; docs/audits/efficiency-and-effectiveness-gains.md). Four shapes of the
 *  work the application does: a river-like line of 2,000 vertices widened by 1 km (Geometry buffer), 1,500 street
 *  segments by 50 m (the catchment corridor's batches), an area of 1,000 vertices by 10 km (country candidates), and by
 *  2 km (the street engine's margin). Median of `--runs` (5) through `bufferGeometry`, the application's one buffer of
 *  a line or area. With --areas, each result's area on the ellipsoid, to compare two builds. Run after `npm run build`. */
const {bufferGeometry}=await import('../build/geodesic-buffer.js').catch(async()=>{
  const {buffer}=await import('@turf/buffer');
  return {bufferGeometry:(g,m)=>buffer({type:'Feature',properties:{},geometry:g},m,{units:'meters'})?.geometry};});
const {polygonAreaM2}=await import('../build/earth.js');
let seed=11;const random=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
const river={type:'LineString',coordinates:Array.from({length:2000},(_,i)=>[30+i*0.001,-1+0.02*Math.sin(i/40)+random()*0.002])};
const streets={type:'MultiLineString',coordinates:Array.from({length:1500},()=>{const x=29.2+random()*0.1,y=-1.95+random()*0.1;return [[x,y],[x+(random()-0.5)*0.003,y+(random()-0.5)*0.003]];})};
const area={type:'Polygon',coordinates:[Array.from({length:1000},(_,i)=>{const a=2*Math.PI*i/1000,r=1+0.15*Math.sin(7*a);return [30+r*Math.cos(a),-2+r*Math.sin(a)];})]};
area.coordinates[0].push(area.coordinates[0][0]);
const runs=Number(process.argv.find(a=>a.startsWith('--runs='))?.slice(7)??5);
for(const [name,g,m] of [['river 1 km',river,1000],['streets 50 m',streets,50],['area 10 km',area,10000],['area 2 km',area,2000]]){
  const times=[];let out;
  for(let k=0;k<runs;k++){const t=performance.now();out=bufferGeometry(g,m);times.push(performance.now()-t);}
  times.sort((a,b)=>a-b);
  console.log(`${name}: ${times[runs>>1].toFixed(1)} ms`+(process.argv.includes('--areas')?`, ${(polygonAreaM2(out)/1e6).toFixed(4)} km²`:''));
}
