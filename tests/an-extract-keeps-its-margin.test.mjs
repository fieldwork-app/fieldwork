import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {EDGE_STRIDE} from '../build/flat-join.js';

/* AN EXTRACT KEEPS ITS MARGIN (experiment 243, 0.217). Street network says it keeps the study area "and 250 m around
 * it", and a network downloaded from OpenStreetMap does. One read from an extract was clipped to the outline itself: the
 * margin widened the box the engine reads, never the ring. Uganda's outline as published pinches to one point at the
 * Pakwach bridge over the Albert Nile, that point is the bridge's middle node, a point on the outline is outside, and
 * the bridge was dropped: Nebbi and Arua were cut off from the rest of Uganda's roads, 30,426 junctions apart from
 * 388,648, and a route from Nebbi to Arua walked 45 km to its first junction. */
const bundle=async entry=>{
  const r=await build({absWorkingDir:process.cwd(),entryPoints:[entry],bundle:true,write:false,platform:'node',format:'esm'});
  return import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'));
};
const engine=await bundle('src/street-engine.ts');
const sq=(w,s,e,n)=>[[[w,s],[e,s],[e,n],[w,n],[w,s]]];
// Even-odd over the rings, as the engine reads them: NaN pairs separate rings.
const inside=(flat,[x,y])=>{let c=false,start=0;
  for(let i=0;i<=flat.length;i+=2){if(i===flat.length||Number.isNaN(flat[i])){
    for(let a=start,b=i-2;a<i;b=a,a+=2){const xa=flat[a],ya=flat[a+1],xb=flat[b],yb=flat[b+1];
      if((ya>y)!==(yb>y)&&x<(xb-xa)*(y-ya)/(yb-ya)+xa)c=!c;}
    start=i+2;}}
  return c;};
// Land on both sides of a river the outline leaves out, as Uganda's does the Albert Nile up to Pakwach: an inlet 650 m
// wide, and a bridge whose middle node stands over the water 100 m inside the inlet's head (Uganda's lies on the outline).
const pinched={type:'Polygon',coordinates:[[[31.40,2.40],[31.505,2.40],[31.505,2.4584],[31.511,2.4584],[31.511,2.40],[31.60,2.40],[31.60,2.55],[31.40,2.55],[31.40,2.40]]]};
const bridge=[31.508,2.4575];

// A primary road from one part, over the bridge's node, into the other, as Uganda's file holds the Arua - Kampala Road.
const {readFileSync}=await import('node:fs');
const {buildWith}=await bundle('src/engine-build.ts');
const {thinExtract}=await bundle('src/pbf-thin.ts');
const {block,pbf}=await import('./pbf-fixture.mjs');
const STRINGS=['','highway','primary'];
const file=pbf([block(STRINGS,{dense:[[1,31.50,2.4575],[2,...bridge],[3,31.516,2.4575]],ways:[{id:10,refs:[1,2,3],tags:[['highway','primary']]}]})]);
const bounds=[31.40,2.40,31.60,2.55];
const crossesWith=async ring=>{const module=await WebAssembly.compile(readFileSync(new URL('../vendor/street-engine.wasm',import.meta.url)));
  const {bytes}=await thinExtract(new Blob([file]),{bounds});
  const built=await buildWith(module,{bounds,ring,driving:true},bytes,true);
  const ids=[];for(let i=0;i<built.nodes.length;i+=3)ids.push(built.nodes[i]);
  return {bridge:ids.includes(2),edges:built.edges.length/EDGE_STRIDE};};

test('read with the outline itself, the road loses the node over the water and is cut', async()=>{
  const r=await crossesWith(engine.ringOf(pinched));
  assert.equal(r.bridge,false);
});

test('read with the margin, the road keeps it and crosses', async()=>{
  const r=await crossesWith(engine.clipRingOf(pinched,250));
  assert.equal(r.bridge,true);assert.ok(r.edges>=4,`both ways over both pieces: ${r.edges}`);
});

test('with the margin, the ring the engine reads keeps it, and nothing far beyond', ()=>{
  const ring=engine.clipRingOf(pinched,250);
  assert.equal(inside(ring,bridge),true,'the bridge');
  assert.equal(inside(ring,[31.508,2.4584+0.0018]),true,'200 m north of the inlet\'s head, on land');
  assert.equal(inside(ring,[31.5065,2.43]),true,'in the inlet, 165 m from its bank');
  assert.equal(inside(ring,[31.508,2.43]),false,'the middle of the inlet, 330 m from either bank, beyond the margin');
  assert.equal(inside(ring,[31.65,2.47]),false,'5.5 km beyond the outline');
});

test('with no margin, the ring is the outline', ()=>{
  assert.deepEqual([...engine.clipRingOf(pinched,0)],[...engine.ringOf(pinched)]);
});

// THE BOX ENCLOSES THE RING (PR #23 review, 2026-12-06). The box the extract is thinned to was widened east and west by
// the margin in degrees NORTH, so away from the equator it fell short of the grown ring: at 60° N half the margin's
// roads east and west were dropped before the ring was read.
test('the box an extract is thinned to holds the whole grown outline, far from the equator too', ()=>{
  for(const lat of [0,51.5,60,70]){
    const boundary={type:'Polygon',coordinates:sq(10,lat,10.2,lat+0.1)},ring=engine.clipRingOf(boundary,1000);
    const [w,s,e,n]=engine.extractBounds(boundary,1000);
    for(let i=0;i<ring.length;i+=2){if(Number.isNaN(ring[i]))continue;
      assert.ok(ring[i]>=w&&ring[i]<=e&&ring[i+1]>=s&&ring[i+1]<=n,`${lat}° N: vertex ${ring[i]},${ring[i+1]} outside [${w},${s},${e},${n}]`);}
  }
  assert.deepEqual(engine.extractBounds({type:'Polygon',coordinates:sq(10,1,11,2)},0),[10,1,11,2],'no margin, the outline\'s own box');
});
