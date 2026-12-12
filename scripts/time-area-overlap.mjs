#!/usr/bin/env node
/** THE AREA OVERLAP CHECK OVER THE WORLD'S COUNTRIES, timed (gis-kernel-5; docs/audits/efficiency-and-effectiveness-gains.md).
 *  geoBoundaries' 233 simplified countries from ../boundaries at the commit the application holds, each outline checked
 *  `--runs` times (5) by measurementFault; the median of each, the total of the medians and the five slowest. Every
 *  country's answer is printed with --answers, so two builds can be held to each other. Run after `npm run build`. */
import {execFileSync} from 'node:child_process';
const repo=new URL('../../boundaries/',import.meta.url).pathname;
globalThis.fetch=async url=>{const path=String(url).split(/boundaries\/[0-9a-f]{40}\//)[1],c=String(url).match(/boundaries\/([0-9a-f]{40})\//)[1];
  return new Response(execFileSync('git',['-C',repo,'show',`${c}:${path}`],{maxBuffer:1<<30}),{status:200});};
const runs=Number(process.argv.find(a=>a.startsWith('--runs='))?.slice(7)??5);
const {heldWorld}=await import('../build/boundaries-held.js');
const {readUnits,publishedRings}=await import('../build/boundary-source.js');
const {measurementFault}=await import('../build/area-overlap.js');
const {level,shapes}=await heldWorld(()=>{});
const rows=[];
for(const u of readUnits(level,JSON.parse(shapes))){
  const g={type:'MultiPolygon',coordinates:publishedRings(u.geometry).parts};
  const times=[];let answer;
  for(let k=0;k<runs;k++){const t=performance.now();answer=measurementFault(g);times.push(performance.now()-t);}
  times.sort((a,b)=>a-b);
  rows.push({code:u.code,ms:times[runs>>1],answer,parts:g.coordinates.length,vertices:g.coordinates.flat(2).length});
}
const total=rows.reduce((s,r)=>s+r.ms,0),sorted=[...rows].sort((a,b)=>a.ms-b.ms);
console.log(`${rows.length} countries, ${runs} runs each: ${(total/1000).toFixed(2)} s in all, median country ${sorted[sorted.length>>1].ms.toFixed(1)} ms`);
for(const r of sorted.slice(-5).reverse())console.log(`  ${r.code} ${r.ms.toFixed(0)} ms, ${r.parts} parts, ${r.vertices} vertices`);
if(process.argv.includes('--answers'))for(const r of rows)console.log(`${r.code}\t${r.answer??'measurable'}`);
