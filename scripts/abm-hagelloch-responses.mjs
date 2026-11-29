// EXPERIMENT 199, RESPONSES ON THE FITTED MODEL (2026-11-28; the practitioner: "Let's also work on the ABM Hagelloch,
// since that will have a bearing on game development"). The 7-1-7 scenarios of 220 (2026-11-18) ran on the spike's
// unfitted model, which peaked on day 50 where the record's outbreak was nearly over. Here the same scenarios run on the
// best fit (measles-hagelloch-fitted-rash-fixed-split, deviance 126), and then each action is started on a set day,
// day 0 to 60, the way a team in the training game would choose it: the school closed from that day, the village's
// mixing between households stopped from that day, or both. Day 0 is 30 October 1861, the index child's first symptoms.
// 500 seeds a point; children infected and the peak day, median with the 10th and 90th percentiles.
// node scripts/abm-hagelloch-responses.mjs [--runs 500] [--json out.json]
import {readFileSync,writeFileSync} from 'node:fs';
import {compile,runDeclared,compileResponse,sevenOneSeven} from '../build/disease-model.js';
const kernel=(await WebAssembly.instantiate(readFileSync(new URL('../kernel/fieldwork-kernel.wasm',import.meta.url)),{})).instance.exports;
const json=path=>JSON.parse(readFileSync(new URL(`../models/${path}/1.0.0.json`,import.meta.url),'utf8'));
const cases=JSON.parse(readFileSync(new URL('../examples/hagelloch-1861/cases.json',import.meta.url),'utf8')).features.map(f=>f.properties)
  .sort((a,b)=>a.case_ID-b.case_ID);
const n=cases.length,DAYS=150,index=cases.findIndex(c=>c.case_ID===184);
const runsArg=process.argv.indexOf('--runs'),RUNS=runsArg>0?Number(process.argv[runsArg+1]):500;
const families=[...new Set(cases.map(c=>c.family_ID))];
const population={n,groups:{household:cases.map(c=>families.indexOf(c.family_ID)),class:cases.map(c=>Number(c.class))}};
const structure=json('structures/measles-rash-fixed-split-household-class-village');
const program=compile(structure,json('parameter-sets/measles-hagelloch-fitted-rash-fixed-split'),population);
const nets=structure.networks.map(x=>x.id);
const q=(xs,f)=>{const s=[...xs].sort((a,b)=>a-b);return s[Math.min(s.length-1,Math.floor(f*(s.length-1)+0.5))];};
const stat=xs=>({median:q(xs,.5),p10:q(xs,.1),p90:q(xs,.9)});
const runAll=response=>Array.from({length:RUNS},(_,i)=>runDeclared(kernel,program,{seed:i+1,index,days:DAYS,response}));
const summarise=runs=>({infected:stat(runs.map(r=>r.ever)),peakDay:stat(runs.map(r=>r.peakOn)),
  ...(runs.some(r=>r.detectedOn>=0)?{detectedDay:stat(runs.map(r=>r.detectedOn).filter(d=>d>=0)),
    met:runs.filter(r=>{const s=sevenOneSeven(r);return s.met&&s.met.detect&&s.met.notify&&s.met.respond;}).length/runs.length}:{})});

const out={runs:RUNS,scenarios:{},sweep:[]};
for(const id of ['hagelloch-as-in-1861-rash-fixed-split','hagelloch-school-closed-from-day-0-rash-fixed-split',
  'hagelloch-7-1-7-met-rash-fixed-split','hagelloch-7-1-7-missed-rash-fixed-split'])
  out.scenarios[id]=summarise(runAll(compileResponse(structure,json(`response-scenarios/${id}`),DAYS)));

// THE SWEEP: 1861's calendar (the school shut on Sundays, care sought), with a network shut from a chosen day on.
const base=compileResponse(structure,json('response-scenarios/hagelloch-as-in-1861-rash-fixed-split'),DAYS);
const shutFrom=(which,from)=>{const open=base.open.slice();
  for(const net of which){const j=nets.indexOf(net);for(let d=from;d<DAYS;d++)open[d*nets.length+j]=0;}
  return {...base,open};};
for(let day=0;day<=60;day+=2){
  const row={day};
  for(const [key,which] of [['school',['class']],['village',['village']],['both',['class','village']]])
    row[key]=summarise(runAll(shutFrom(which,day)));
  out.sweep.push(row);
}
const arg=process.argv.indexOf('--json');if(arg>0)writeFileSync(process.argv[arg+1],JSON.stringify(out,null,1));
const f=s=>`${s.median} (${s.p10}-${s.p90})`;
for(const [id,s] of Object.entries(out.scenarios))
  console.log(`${id}: infected ${f(s.infected)}, peak day ${f(s.peakDay)}${s.detectedDay?`, detected day ${f(s.detectedDay)}, 7-1-7 met ${(100*s.met).toFixed(0)}%`:''}`);
console.log('day | school shut: infected, peak | village shut: infected, peak | both: infected, peak');
for(const r of out.sweep)console.log(`${r.day} | ${f(r.school.infected)}, ${f(r.school.peakDay)} | ${f(r.village.infected)}, ${f(r.village.peakDay)} | ${f(r.both.infected)}, ${f(r.both.peakDay)}`);
