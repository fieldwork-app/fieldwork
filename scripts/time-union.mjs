#!/usr/bin/env node
/** THE UNION UNDER THE ISOCHRONE, timed (gis-kernel-8; docs/audits/efficiency-and-effectiveness-gains.md). The Snow
 *  example's isochrone over one pump at 1, 5, 10 and 15 minutes, as the shipped example draws it, and Buffer point's
 *  dissolve of 400 overlapping circles. Median of `--runs` (3). `--build=<dir>` times another build, to compare.
 *  With --areas, each band's area on the ellipsoid. Run after `npm run build`. */
const dir=(process.argv.find(a=>a.startsWith('--build='))?.slice(8)??new URL('../build/',import.meta.url).pathname).replace(/\/?$/,'/');
const {johnSnowExample}=await import(dir+'john-snow.js');const {isochrone}=await import(dir+'catchments.js');
const {dissolve}=await import(dir+'buffer-point.js');const {polygonAreaM2}=await import(dir+'earth.js');
const {geodesicCircle}=await import(dir+'earth.js').catch(()=>({}));
const ex=johnSnowExample('snow-isochrone');
const network=ex.nodes.find(n=>n.type==='network_input').params.data,pumps=ex.nodes.find(n=>n.id==='pumps').params.data;
const runs=Number(process.argv.find(a=>a.startsWith('--runs='))?.slice(7)??3);
const median=f=>{const t=[];let out;for(let k=0;k<runs;k++){const s=performance.now();out=f();t.push(performance.now()-s);}t.sort((a,b)=>a-b);return [t[runs>>1],out];};
const [bands,results]=median(()=>[1,5,10,15].map(minutes=>isochrone(pumps,network,{label:'x',zone:30,hemisphere:'north',minutes,speedMPerMin:75,bufferM:25,maxSnapM:100,direction:'outbound',fillHoles:false})));
console.log(`isochrone, four bands: ${bands.toFixed(0)} ms`+(process.argv.includes('--areas')?`; ${results.map(r=>(polygonAreaM2(r.features[0].geometry)).toFixed(1)).join(', ')} m²`:''));
let seed=5;const random=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
const circle=([lon,lat],m)=>{const ring=Array.from({length:64},(_,i)=>{const a=2*Math.PI*i/64;return [lon+m/111320/Math.cos(lat*Math.PI/180)*Math.cos(a),lat+m/110540*Math.sin(a)];});ring.push(ring[0]);return ring;};
const buffered=Array.from({length:400},()=>({geometry:{type:'Polygon',coordinates:[circle([-0.14+random()*0.02,51.51+random()*0.02],150)]}}));
const [ms,d]=median(()=>dissolve(buffered,30,'north'));
console.log(`dissolve of 400 circles: ${ms.toFixed(0)} ms; ${d.pieces} pieces, ${(d.combinedM2/1e6).toFixed(6)} km²`);
