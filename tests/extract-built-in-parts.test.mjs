/** A BOX BUILT IN PARTS (0.216). When the street engine runs out of memory building the whole box, the box is halved
 *  and each half built with every node kept, then the halves joined on OpenStreetMap's node ids. The joined parts must
 *  be the network the whole box gives when it is built with every node kept and joined the same way. The engine's
 *  running out is made to happen here by refusing any build larger than a given size, which is what its 4 GB does. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {thinExtract} from '../build/pbf-thin.js';
import {buildInParts,halves,EngineStopped} from '../build/extract-parts.js';
import {joinAndCollapse,EDGE_STRIDE} from '../build/flat-join.js';
import {buildWith} from '../build/engine-build.js';
import {streets,grid,contents} from './pbf-fixture.mjs';

const SOHO=[-0.1372,51.5124];
const WASM=readFileSync(new URL('../vendor/street-engine.wasm',import.meta.url));

/** The engine as the worker runs it (src/engine-build.ts), which "runs out" above `most` bytes. */
const MODULE=await WebAssembly.compile(WASM);
const engineFor=(bounds,most=Infinity,driving=false)=>async(bytes,everyNode)=>{
  if(bytes.length>most)throw new EngineStopped('The street engine stopped while reading this extract.');
  return buildWith(MODULE,{bounds,driving},bytes,everyNode);
};
/** A network as sets: each node by OSM id and place, each edge by its ends' ids and its length. Order is not meaning. */
const canonical=g=>{const ids=[];for(let i=0;i<g.nodes.length;i+=3)ids.push(g.nodes[i]);
  const nodes=[];for(let i=0;i<g.nodes.length;i+=3)nodes.push(`${g.nodes[i]} ${g.nodes[i+1]} ${g.nodes[i+2]}`);
  const edges=[];for(let i=0;i<g.edges.length;i+=EDGE_STRIDE)edges.push(`${ids[g.edges[i]]}>${ids[g.edges[i+1]]} ${g.edges[i+2].toFixed(3)} ${g.edges[i+3].toFixed(3)} ${g.edges[i+4].toFixed(3)} ${g.edges[i+5]} ${g.edges[i+6]}`);
  return {nodes:nodes.sort(),edges:edges.sort()};};

test('a box halved along its longer side, on the ground',()=>{
  assert.deepEqual(halves([0,0,4,2]),[[0,0,2,2],[2,0,4,2]]);
  assert.deepEqual(halves([0,0,2,4]),[[0,0,2,2],[0,2,2,4]]);
  // At 60 degrees a degree of longitude is half a degree of latitude, so 3 by 2 in degrees is taller than wide.
  assert.deepEqual(halves([0,59,3,61]),[[0,59,3,60],[0,60,3,61]]);
});

test('a part keeps every road with a node in it whole, so a road across the cut is in both parts',async()=>{
  // At 51.5 N the town is taller than it is wide on the ground, so it is cut into south and north.
  const {file,bounds}=streets(SOHO);
  const [south,north]=halves(bounds);
  assert.ok(south[3]<bounds[3]&&south[0]===bounds[0],'cut across, not down');
  const a=await contents((await thinExtract(new Blob([file]),{bounds,core:south})).bytes);
  const b=await contents((await thinExtract(new Blob([file]),{bounds,core:north})).bytes);
  for(const held of [a,b])assert.deepEqual(held.ways.get(110).refs,[1,5,9,13],'a street running north, across the cut, whole');
  assert.ok(a.ways.has(100)&&!b.ways.has(100),'the southernmost street only in the south');
  assert.ok(!a.ways.has(103)&&b.ways.has(103),'the northernmost only in the north');
});

test('a box too large at once is built in parts, and the parts joined are the whole box joined',async()=>{
  const {file,bounds}=grid(SOHO);
  const whole=(await thinExtract(new Blob([file]),{bounds})).bytes;
  for(const driving of [false,true]){
    const once=joinAndCollapse([await engineFor(bounds,Infinity,driving)(whole,true)]);
    const parted=await buildInParts(whole,bounds,false,engineFor(bounds,whole.length-1,driving));
    assert.ok(parted.parts>=2,`built in ${parted.parts} parts`);
    assert.equal(parted.joinedHere,true,'collapsed by the join, not by the engine');
    assert.deepEqual(canonical(parted),canonical(once),driving?'driving':'walking');
    assert.equal(parted.junctions,once.junctions);
  }
});

test('a box that fits is built whole, as before',async()=>{
  const {file,bounds}=streets(SOHO);
  const whole=(await thinExtract(new Blob([file]),{bounds})).bytes;
  const built=await buildInParts(whole,bounds,false,engineFor(bounds));
  assert.equal(built.parts,1);
  assert.equal(built.joinedHere,false);
  assert.deepEqual(canonical(built),canonical(await engineFor(bounds)(whole,false)));
});

test('with every node asked for, the parts are joined and not collapsed, so they can be joined to another extract',async()=>{
  const {file,bounds}=grid(SOHO);
  const whole=(await thinExtract(new Blob([file]),{bounds})).bytes;
  const every=await engineFor(bounds)(whole,true);
  const parted=await buildInParts(whole,bounds,true,engineFor(bounds,whole.length-1));
  assert.ok(parted.parts>=2);
  assert.deepEqual(canonical(parted),canonical(joinAndCollapse([every],{collapse:false})));
});

test('a box the engine cannot collapse but can build with every node kept is collapsed by the join, in one part',async()=>{
  const {file,bounds}=grid(SOHO);
  const whole=(await thinExtract(new Blob([file]),{bounds})).bytes;
  const real=engineFor(bounds);
  // The engine "runs out" collapsing the whole box, as it did walking over the border provinces, and not otherwise.
  const build=async(bytes,everyNode)=>{if(!everyNode)throw new EngineStopped('stopped');return real(bytes,everyNode);};
  const built=await buildInParts(whole,bounds,false,build);
  assert.equal(built.parts,1);assert.equal(built.joinedHere,true);
  assert.deepEqual(canonical(built),canonical(joinAndCollapse([await real(whole,true)])));
});

test('a part that cannot be made smaller stops the read, saying so, rather than cutting for ever',async()=>{
  const {file,bounds}=streets(SOHO);
  const whole=(await thinExtract(new Blob([file]),{bounds})).bytes;
  await assert.rejects(buildInParts(whole,bounds,false,engineFor(bounds,1)),
    e=>e instanceof EngineStopped&&/too large for the street engine even in parts/.test(e.message));
});

test('a file the engine cannot read is not cut into parts',async()=>{
  let builds=0;
  await assert.rejects(buildInParts(new Uint8Array(10),[0,0,1,1],false,async()=>{builds++;throw new Error('not an extract');}),/not an extract/);
  assert.equal(builds,1);
});

/* GEMINI'S REVIEW OF PR #22. A half holding every road, the other none, stopped the read: it was no smaller than the
 * part it was cut from. Roads in one corner of a box, as one country's roads are in a box drawn over two, are cut along
 * their own extent, so both halves hold some. */
test('roads in one corner of the box are still built in parts',async()=>{
  const {file,bounds:own}=grid(SOHO);
  // The box reaches far east of the roads, so its west half holds every one of them.
  const bounds=[own[0],own[1],own[2]+4*(own[2]-own[0]),own[3]];
  const whole=(await thinExtract(new Blob([file]),{bounds})).bytes;
  const once=joinAndCollapse([await engineFor(bounds)(whole,true)]);
  const parted=await buildInParts(whole,bounds,false,engineFor(bounds,whole.length-1));
  assert.ok(parted.parts>=2,`built in ${parted.parts} parts`);
  assert.deepEqual(canonical(parted),canonical(once));
});

test('with every node already asked for, a box that stops is cut at once, not built whole again',async()=>{
  const {file,bounds}=grid(SOHO);
  const whole=(await thinExtract(new Blob([file]),{bounds})).bytes;
  const sizes=[];const real=engineFor(bounds,whole.length-1);
  const parted=await buildInParts(whole,bounds,true,async(bytes,every)=>{sizes.push(bytes.length);return real(bytes,every);});
  assert.equal(sizes[0],whole.length);
  assert.ok(sizes.slice(1).every(n=>n<whole.length),`after the whole, only parts: ${sizes.join(', ')}`);
  // Nothing was collapsed here: the chains are the engine's, every node kept, for the join with another extract.
  assert.equal(parted.joinedHere,false);
});
