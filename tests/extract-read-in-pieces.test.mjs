/** AN EXTRACT READ IN PIECES (0.216). Street network read a .osm.pbf whole, and Geofabrik's Africa extract, 7.98 GB,
 *  could not be read at all. `thinExtract` reads it a block at a time and writes the part the street engine would keep
 *  from the box; the engine builds the same network from that part as from the whole file. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {thinExtract} from '../build/pbf-thin.js';
import {streets,contents} from './pbf-fixture.mjs';

const SOHO=[-0.1372,51.5124];

test('only the roads with a node in the box are kept, whole, with the nodes in the box they use',async()=>{
  const {file,bounds,keptWays,keptNodes}=streets(SOHO);
  const thin=await thinExtract(new Blob([file]),{bounds});
  const held=await contents(thin.bytes);
  assert.deepEqual([...held.ways.keys()].sort((a,b)=>a-b),keptWays,'every road touching the box, and no building or road outside it');
  assert.deepEqual(held.ways.get(121).refs,[4,17,18],'a road leaving the box keeps every reference');
  assert.deepEqual(held.ways.get(121).tags,{highway:'primary',oneway:'yes'},'and every tag');
  assert.deepEqual(held.ways.get(100).tags,{highway:'residential',name:'Golden Square'});
  assert.deepEqual([...held.nodes.keys()].sort((a,b)=>a-b),keptNodes,'no node outside the box, none no road uses');
  const source=await contents(file);
  for(const id of keptNodes)assert.deepEqual(held.nodes.get(id),source.nodes.get(id),`node ${id} where the file put it`);
  assert.equal(held.kinds[0],'OSMHeader');
  const {extent,...counts}=thin.read;
  assert.deepEqual(counts,{fileBytes:file.length,blocks:5,nodesInBox:19,ways:10,nodes:16,passes:1});
  // Where the kept nodes lie, for cutting a box where its roads are (review of PR #22).
  const near=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<1e-9);
  assert.ok(near(extent,[-0.1372,51.5124,-0.1357,51.5139]),String(extent));
});

test('the file is read a window at a time, never whole',async()=>{
  const {file,bounds}=streets(SOHO);
  const reads=[];
  class Watched extends Blob {
    slice(start,end){const part=super.slice(start,end);reads.push(part.size);return part;}
    arrayBuffer(){throw new Error('the whole file was read');}
  }
  const thin=await thinExtract(new Watched([file]),{bounds,window:200});
  assert.ok(reads.length>3,`read in ${reads.length} pieces`);
  assert.ok(Math.max(...reads)<file.length,`the largest read is ${Math.max(...reads)} of ${file.length} bytes`);
  assert.equal(thin.read.ways,10);
});

test('a file that does not say it is sorted, with its roads before its nodes, is read twice and keeps the same',async()=>{
  const sorted=streets(SOHO),unsorted=streets(SOHO,{sorted:false,waysFirst:true});
  const a=await contents((await thinExtract(new Blob([sorted.file]),{bounds:sorted.bounds})).bytes);
  const thin=await thinExtract(new Blob([unsorted.file]),{bounds:unsorted.bounds});
  const b=await contents(thin.bytes);
  assert.equal(thin.read.passes,2);
  assert.deepEqual([...b.ways.entries()].sort(([x],[y])=>x-y),[...a.ways.entries()].sort(([x],[y])=>x-y));
  assert.deepEqual([...b.nodes.entries()].sort(([x],[y])=>x-y),[...a.nodes.entries()].sort(([x],[y])=>x-y));
});

/** The street engine, as the worker runs it, on the whole file and on the part. */
async function network(bytes,bounds,driving){
  const {instance}=await WebAssembly.instantiate(readFileSync(new URL('../vendor/street-engine.wasm',import.meta.url)),{});
  const e=instance.exports;e.install_panic_hook();
  const at=e.alloc(bytes.length)>>>0;new Uint8Array(e.memory.buffer,at,bytes.length).set(bytes);
  e.set_bbox(...bounds);e.set_polygon(0,0);e.set_two_pass(1);e.set_retain_all(0);
  const junctions=e.graph_from_pbf(at,bytes.length,driving?1:0);
  const nodes=[...new Float64Array(e.memory.buffer,e.export_nodes()>>>0,e.node_values())];
  const edges=[...new Float64Array(e.memory.buffer,e.export_edges()>>>0,e.edge_values())];
  return {junctions,nodes,edges};
}

test('the street engine builds the same network from the part as from the whole file, walking and driving',async()=>{
  const {file,bounds}=streets(SOHO);
  const thin=await thinExtract(new Blob([file]),{bounds});
  for(const driving of [false,true]){
    const whole=await network(file,bounds,driving),part=await network(thin.bytes,bounds,driving);
    assert.ok(whole.junctions>0,'the town has streets');
    assert.deepEqual(part,whole,driving?'driving':'walking');
  }
});
