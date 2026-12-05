import test from 'node:test';
import assert from 'node:assert/strict';
import {ringOf} from '../build/street-engine.js';

/* THE EXTRACT IS CLIPPED TO THE AREA'S PARTS TOGETHER (0.215). The engine reads the rings it is handed even-odd, so
 * ground two parts both cover counted as outside. Two countries' outlines, drawn by different authorities, overlap
 * along the border, which is where the roads cross: over two boxes overlapping at Aba, the DRC extract kept no junction
 * within 5 km of the town, against 453 with the boxes touching. */
const sq=(w,s,e,n)=>[[[w,s],[e,s],[e,n],[w,n],[w,s]]];
// Even-odd over the rings, as the engine reads them: NaN pairs separate rings.
const inside=(flat,[x,y])=>{let c=false,start=0;
  for(let i=0;i<=flat.length;i+=2){if(i===flat.length||Number.isNaN(flat[i])){
    for(let a=start,b=i-2;a<i;b=a,a+=2){const xa=flat[a],ya=flat[a+1],xb=flat[b],yb=flat[b+1];
      if((ya>y)!==(yb>y)&&x<(xb-xa)*(y-ya)/(yb-ya)+xa)c=!c;}
    start=i+2;}}
  return c;};

test('ground two overlapping parts both cover is inside', ()=>{
  const ring=ringOf({type:'MultiPolygon',coordinates:[sq(30.0,3.6,30.3,4.1),sq(30.15,3.6,30.5,4.1)]});
  assert.ok(inside(ring,[30.23,3.87]),'Aba, in the overlap');
  assert.ok(inside(ring,[30.05,3.87])&&inside(ring,[30.45,3.87]),'each part alone');
  assert.ok(!inside(ring,[30.6,3.87]));
});

test('a hole stays a hole, and parts apart stay apart', ()=>{
  const holed=[[[0,0],[4,0],[4,4],[0,4],[0,0]],[[1,1],[1,3],[3,3],[3,1],[1,1]]];
  const ring=ringOf({type:'MultiPolygon',coordinates:[holed,sq(10,0,11,1)]});
  assert.ok(!inside(ring,[2,2]));assert.ok(inside(ring,[0.5,0.5]));assert.ok(inside(ring,[10.5,0.5]));assert.ok(!inside(ring,[7,0.5]));
});

test('a downloaded network is clipped to the parts together, too', async()=>{
  const {clipNetworkToArea}=await import('../build/network-tiles.js');
  const nodes=[['aba',30.23,3.87],['west',30.05,3.87],['east',30.45,3.87],['far',30.6,3.87]].map(([id,x,y])=>({id,coordinates:[x,y]}));
  const network={nodes,edges:[{from:'west',to:'aba',lengthM:1},{from:'aba',to:'east',lengthM:1}],source:'test'};
  const {network:kept}=clipNetworkToArea(network,{type:'MultiPolygon',coordinates:[sq(30.0,3.6,30.3,4.1),sq(30.15,3.6,30.5,4.1)]});
  assert.deepEqual(kept.nodes.map(n=>n.id),['aba','west','east']);
  assert.equal(kept.edges.length,2,'the road through the overlap is kept');
});
