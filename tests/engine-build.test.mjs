/** ONE BUILD BY THE STREET ENGINE, as the worker runs it (0.216). Taking the graph out grows the engine's memory, and a
 *  view onto its memory taken before that is detached: "Cannot perform Construct on a detached ArrayBuffer". Every
 *  part of a box built in parts failed so, and was taken for the engine running out. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildWith} from '../build/engine-build.js';
import {EDGE_STRIDE} from '../build/flat-join.js';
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
  assert.equal(built.edges.length%EDGE_STRIDE,0);
  const speeds={11:30,4:65};
  let seen=0;
  for(let i=0;i<built.edges.length;i+=EDGE_STRIDE){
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
  for(let i=0;i<built.edges.length;i+=EDGE_STRIDE){
    const metres=built.edges[i+2],seconds=built.edges[i+3],postedM=built.edges[i+4],c=built.edges[i+5];
    const kmh=postedM>0?20:ROAD_SPEEDS_KMH[c];
    assert.ok(Math.abs(seconds-metres/(kmh/3.6))<1e-6,`${ROAD_CLASSES[c]}: ${metres} m in ${seconds} s, not at ${kmh} km/h`);
    if(postedM>0){posted++;assert.ok(Math.abs(postedM-metres)<1e-9);}else seen.add(ROAD_CLASSES[c]);
  }
  assert.ok(posted>0,'the posted road is there and counted');
  assert.deepEqual([...seen].sort(),ROAD_CLASSES.filter(c=>!NOT_DRIVEN.includes(c)).sort(),'every class driven is built and timed, and only those');
});

/** A TRAFFIC SIGNAL ADDS ITS 2 SECONDS (0.229, found by the lab's check of road times against OSMnx, 2026-12-13). The
 *  engine reads an extract in two passes, and the second kept each node's position and dropped its tags, so a node
 *  tagged highway=traffic_signals delayed nobody while Measure distance said "Traffic signals add 2 seconds each". A
 *  street of three nodes, the middle one a signal: each segment entering it gains 2 s; with traffic_signals:direction
 *  forward, only the one along the way. */
test('a traffic signal adds 2 s to the segments entering it, in the direction its tag says',async()=>{
  const module=await WebAssembly.compile(readFileSync(new URL('../vendor/street-engine.wasm',import.meta.url)));
  for(const [direction,delayed] of [[undefined,[[1,2],[3,2]]],['forward',[[1,2]]]]){
    const signal=[['highway','traffic_signals'],...(direction?[['traffic_signals:direction',direction]]:[])];
    const strings=['','highway','residential','traffic_signals','traffic_signals:direction','forward'];
    const dense=[[1,30.24,1.55],[2,30.242,1.55,signal],[3,30.244,1.55]];
    const file=pbf([block(strings,{dense}),block(strings,{ways:[{id:10,tags:[['highway','residential']],refs:[1,2,3]}]})]);
    const bounds=[30.23,1.54,30.25,1.56];
    // Directly, and as every extract reaches the engine: through thinExtract (review of PR #50: it wrote nodes with no
    // tags, so a signal delayed nobody in any real file).
    for(const thinned of [false,true]){
    const bytes=thinned?(await thinExtract(new Blob([file]),{bounds})).bytes:file;
    const built=await buildWith(module,{bounds,driving:true},bytes,true);
    const id=i=>built.nodes[built.edges[i]*3];
    const found=[];
    for(let i=0;i<built.edges.length;i+=EDGE_STRIDE){
      const extra=built.edges[i+3]-built.edges[i+2]/(30/3.6);
      if(extra>1e-6)found.push([id(i),id(i+1),Math.round(extra*1e6)/1e6]);
      assert.ok(Math.abs(built.edges[i+6]-(extra>1e-6?2:0))<1e-9,'the engine says which part of the seconds is the wait');
    }
    assert.deepEqual(found.sort(),delayed.map(([a,b])=>[a,b,2]).sort(),`signal ${direction??'both ways'}${thinned?', thinned':''}`);
    }
  }
});

/** ONE SPEED RULE A SEGMENT (0.229, TODO item 1: speeds edited in Configure…). Collapsed, a chain joined roads of
 *  different classes into one segment that kept the first one's class, so a class's speed could not be changed on it
 *  exactly. Built for driving, a node where the class, the posted speed or whether one is posted changes stays a
 *  junction; walking networks are collapsed as before. */
test('built for driving, a segment keeps one road class and one posted speed; a walking network still collapses',async()=>{
  const module=await WebAssembly.compile(readFileSync(new URL('../vendor/street-engine.wasm',import.meta.url)));
  const strings=['','highway','residential','primary','maxspeed','20'];
  const dense=[[1,30.24,1.55],[2,30.242,1.55],[3,30.244,1.55],[4,30.246,1.55],[5,30.248,1.55]];
  const ways=[{id:10,tags:[['highway','residential']],refs:[1,2]},{id:11,tags:[['highway','primary']],refs:[2,3]},
    {id:12,tags:[['highway','primary'],['maxspeed','20']],refs:[3,4]},{id:13,tags:[['highway','primary'],['maxspeed','20']],refs:[4,5]}];
  const file=pbf([block(strings,{dense}),block(strings,{ways})]);
  const bounds=[30.23,1.54,30.26,1.56];
  const ids=b=>Array.from({length:b.nodes.length/3},(_,i)=>b.nodes[i*3]).sort((x,y)=>x-y);
  const driving=await buildWith(module,{bounds,driving:true},file,false);
  assert.deepEqual(ids(driving),[1,2,3,5],'2 and 3 stay junctions where the rule changes; 4 joins two posted primaries');
  for(let i=0;i<driving.edges.length;i+=EDGE_STRIDE){
    const posted=driving.edges[i+4],metres=driving.edges[i+2];
    assert.ok(posted===0||Math.abs(posted-metres)<1e-9,'a segment is posted all along or not at all');
  }
  const walking=await buildWith(module,{bounds,driving:false},file,false);
  assert.deepEqual(ids(walking),[1,5],'a walking network collapses the chain as before');
});

/** THE POSTED METRES STAY INSIDE THE LENGTH (0.229, review of PR #50). Merging junctions within 5 m of each other
 *  refits an edge's length, and rescaled its seconds but not its metres at a posted speed, so a segment had more metres
 *  at its posted speed than it had metres (two maxspeed=40 roads meeting 3.3 m apart), or fewer, where it grew. */
test('built for driving, junctions merged, every metre of a road with a posted speed is timed at it',async()=>{
  const module=await WebAssembly.compile(readFileSync(new URL('../vendor/street-engine.wasm',import.meta.url)));
  const strings=['','highway','residential','maxspeed','40'];
  const tags=[['highway','residential'],['maxspeed','40']];
  // Two junctions of three roads each, 3.3 m apart, no road between them: merged into one.
  const dense=[[1,30.240,1.55],[2,30.242,1.55],[3,30.24203,1.55],[4,30.24403,1.55],[5,30.242,1.552],[6,30.24203,1.548],
    [7,30.242,1.548],[8,30.24203,1.552]];
  const ways=[{id:10,tags,refs:[1,2]},{id:11,tags,refs:[3,4]},{id:12,tags,refs:[5,2]},{id:13,tags,refs:[6,3]},
    {id:14,tags,refs:[7,2]},{id:15,tags,refs:[8,3]}];
  const file=pbf([block(strings,{dense}),block(strings,{ways})]);
  const bounds=[30.23,1.54,30.26,1.56];
  for(const bytes of [file,(await thinExtract(new Blob([file]),{bounds})).bytes]){
    const built=await buildWith(module,{bounds,driving:true},bytes,false);
    let posted=0;
    for(let i=0;i<built.edges.length;i+=EDGE_STRIDE){
      const metres=built.edges[i+2],postedM=built.edges[i+4];
      if(postedM>0)posted++;
      // Every road here is posted, so every metre is: neither more nor fewer than the segment has.
      assert.ok(Math.abs(postedM-metres)<1e-6,`${postedM} m posted of ${metres} m`);
    }
    assert.ok(posted>0);
  }
});
