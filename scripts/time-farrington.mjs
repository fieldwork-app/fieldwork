#!/usr/bin/env node
/** FARRINGTON'S MODEL, timed (epi-kernel-1; docs/audits/efficiency-and-effectiveness-gains.md). A seeded weekly series of
 *  twenty years, every week from the sixth year judged by farringtonFlexible with its defaults and with Noufaily's
 *  settings: one model fit and its reweighted refit per week. Median of `--runs` (5). Run after `npm run build`. */
import {detect} from '../build/aberration.js';
let seed=7;const random=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
const poisson=l=>{let k=0,p=Math.exp(-l),s=p;const u=random();while(u>s){k++;p*=l/k;s+=p;}return k;};
const weeks=20*52,series=Array.from({length:weeks},(_,t)=>poisson(20+8*Math.sin(2*Math.PI*t/52)+t/200+(t>900&&t<906?25:0)));
const runs=Number(process.argv.find(a=>a.startsWith('--runs='))?.slice(7)??5);
for(const method of ['farrington','farrington-noufaily']){
  const times=[];let rows;
  for(let k=0;k<runs;k++){const t=performance.now();rows=detect(series,{method});times.push(performance.now()-t);}
  times.sort((a,b)=>a-b);
  const judged=rows.filter(r=>r.threshold!==null&&r.threshold!==undefined).length;
  console.log(`${method}: ${times[runs>>1].toFixed(1)} ms for ${judged} weeks judged of ${weeks}; alarms ${rows.filter(r=>r.signal).length}`);
  if(process.argv.includes('--answers'))console.log(JSON.stringify(rows.map(r=>[r.expected,r.threshold,r.phi??null])));
}
