/** ONE BUILD BY THE STREET ENGINE, as the worker runs it (0.216). Taking the graph out grows the engine's memory, and a
 *  view onto its memory taken before that is detached: "Cannot perform Construct on a detached ArrayBuffer". Every
 *  part of a box built in parts failed so, and was taken for the engine running out. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildWith} from '../build/engine-build.js';
import {thinExtract} from '../build/pbf-thin.js';
import {grid,block,pbf} from './pbf-fixture.mjs';
import {build} from 'esbuild';

test('a network is taken out of the engine whole, with every node kept, when taking it out grows the engine\'s memory',async()=>{
  const module=await WebAssembly.compile(readFileSync(new URL('../vendor/street-engine.wasm',import.meta.url)));
  const {file,bounds}=grid([-0.1372,51.5124],60);
  const {bytes}=await thinExtract(new Blob([file]),{bounds});
  for(const everyNode of [true,false]){
    const built=await buildWith(module,{bounds,driving:false},bytes,everyNode);
    assert.ok(built.junctions>0);
    assert.equal(built.nodes.length,built.junctions*3,everyNode?'every node':'junctions');
    assert.ok(built.edges.length>0);
  }
});

/** TRAVEL TIME FROM THE ENGINE ITSELF (0.229, TODO item 1). Built for driving, every segment carries Graphways' seconds
 *  at its road class's speed (residential 30 km/h, primary 65), no metres at a posted speed where none is tagged, and
 *  its class by number. */
test('built for driving, each segment carries its seconds at its road class\'s speed and its class',async()=>{
  const module=await WebAssembly.compile(readFileSync(new URL('../vendor/street-engine.wasm',import.meta.url)));
  const {file,bounds}=grid([-0.1372,51.5124],6);
  const {bytes}=await thinExtract(new Blob([file]),{bounds});
  const built=await buildWith(module,{bounds,driving:true},bytes,true);
  assert.equal(built.edges.length%6,0);
  const speeds={11:30,4:65};
  let seen=0;
  for(let i=0;i<built.edges.length;i+=6){
    const metres=built.edges[i+2],seconds=built.edges[i+3],posted=built.edges[i+4],road=built.edges[i+5];
    assert.equal(posted,0,'nothing is tagged with maxspeed');
    assert.ok(road in speeds,`a residential or primary road, not class ${road}`);
    assert.ok(Math.abs(seconds-metres/(speeds[road]/3.6))<1e-6,`${metres} m of class ${road} in ${seconds} s`);
    seen++;
  }
  assert.ok(seen>0);
});

/** THE SPEEDS A READER IS TOLD ARE THE ENGINE'S (0.229). Measure distance names each road class's speed beside D2's
 *  time, from `src/road-speeds.ts`; one road of every class, and one with a posted speed, built for driving, hold that
 *  table to the speeds the engine timed them at. */
test('every road class is timed at the speed Fieldwork names for it, and a posted speed is used and counted',async()=>{
  const r=await build({absWorkingDir:process.cwd(),entryPoints:['src/road-speeds.ts'],bundle:true,write:false,platform:'node',format:'esm'});
  const {ROAD_CLASSES,ROAD_SPEEDS_KMH,NOT_DRIVEN}=await import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'));
  const strings=['','highway','maxspeed','20',...ROAD_CLASSES];
  const nodes=[],ways=[];
  const road=(i,tags)=>{nodes.push([2*i+1,0.01*i,0],[2*i+2,0.01*i,0.002]);ways.push({id:500+i,tags,refs:[2*i+1,2*i+2]});};
  ROAD_CLASSES.forEach((c,i)=>road(i,[['highway',c]]));
  road(ROAD_CLASSES.length,[['highway','residential'],['maxspeed','20']]);
  const file=pbf([block(strings,{dense:nodes}),block(strings,{ways})]);
  const bounds=[-0.005,-0.005,0.01*(ROAD_CLASSES.length+1),0.007];
  const module=await WebAssembly.compile(readFileSync(new URL('../vendor/street-engine.wasm',import.meta.url)));
  const {bytes}=await thinExtract(new Blob([file]),{bounds});
  const built=await buildWith(module,{bounds,driving:true},bytes,true);
  const seen=new Set();let posted=0;
  for(let i=0;i<built.edges.length;i+=6){
    const metres=built.edges[i+2],seconds=built.edges[i+3],postedM=built.edges[i+4],c=built.edges[i+5];
    const kmh=postedM>0?20:ROAD_SPEEDS_KMH[c];
    assert.ok(Math.abs(seconds-metres/(kmh/3.6))<1e-6,`${ROAD_CLASSES[c]}: ${metres} m in ${seconds} s, not at ${kmh} km/h`);
    if(postedM>0){posted++;assert.ok(Math.abs(postedM-metres)<1e-9);}else seen.add(ROAD_CLASSES[c]);
  }
  assert.ok(posted>0,'the posted road is there and counted');
  assert.deepEqual([...seen].sort(),ROAD_CLASSES.filter(c=>!NOT_DRIVEN.includes(c)).sort(),'every class driven is built and timed, and only those');
});
