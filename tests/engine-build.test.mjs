/** ONE BUILD BY THE STREET ENGINE, as the worker runs it (0.216). Taking the graph out grows the engine's memory, and a
 *  view onto its memory taken before that is detached: "Cannot perform Construct on a detached ArrayBuffer". Every
 *  part of a box built in parts failed so, and was taken for the engine running out. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildWith} from '../build/engine-build.js';
import {thinExtract} from '../build/pbf-thin.js';
import {grid} from './pbf-fixture.mjs';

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
