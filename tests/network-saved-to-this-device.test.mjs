import test from 'node:test';
import assert from 'node:assert/strict';
import {networkFileText,savedCeiling} from '../build/network-file.js';

/* SAVE THE NETWORK TO THIS DEVICE (0.216). The practitioner, 2026-12-05, reading Overture roads over the border
 * provinces: "is it possible to save the extract to computer to save time and reuse the extract everytime?" A network
 * read once is written to a file, which "A GraphML or JSON file" reads back with its sources, in any workflow. */
const network={nodes:[{id:'a',coordinates:[29,3]},{id:'b',coordinates:[29.01,3]}],edges:[{from:'a',to:'b',lengthM:1110}],
  source:'Overture Maps transportation, read for driving.',
  provenance:{provider:'Overture Maps Foundation',attribution:'© OpenStreetMap contributors, Overture Maps Foundation',
    retrievedAt:'2026-12-05T10:00:00.000Z',travelMode:'driving'},limits:{maxNodes:700000,maxEdges:1750000}};

test('the saved file says what it is and its ceiling first, then the network whole',()=>{
  const text=networkFileText(network);
  assert.match(text.slice(0,120),/^\{"schema":"fieldwork\/network\/1","limits":\{"maxNodes":700000,"maxEdges":1750000\}/);
  const back=JSON.parse(text);
  assert.deepEqual(back.nodes,network.nodes);assert.deepEqual(back.edges,network.edges);
  assert.equal(back.source,network.source);assert.deepEqual(back.provenance,network.provenance);
});

test('a network that carried no ceiling is saved under one that admits it',()=>{
  const nodes=Array.from({length:60001},(_,i)=>({id:String(i),coordinates:[29,3]}));
  const back=JSON.parse(networkFileText({...network,nodes,limits:undefined}));
  assert.ok(back.limits.maxNodes>=60001);
});

test('the ceiling is read from the head of a saved file, and nothing from any other file',()=>{
  assert.equal(savedCeiling(networkFileText(network).slice(0,512)),700000);
  assert.equal(savedCeiling('{"nodes":[],"edges":[],"limits":{"maxNodes":900000}}'),undefined);
  assert.equal(savedCeiling('{"elements":[]}'),undefined);
});

/* REVIEW OF PR #22. The ceiling a saved file carries was set from its junctions, while reading a file back checks its
 * bytes against that ceiling: a network with long ids, or many streets to a junction, could be refused on the way back
 * in. The ceiling saved admits the file's own size. */
test('a saved network carries a ceiling that admits its own bytes',async()=>{
  const {BYTES_PER_NODE}=await import('../build/catchments.js');
  const id=i=>`overture-connector-${String(i).padStart(24,'0')}`;
  const nodes=Array.from({length:60001},(_,i)=>({id:id(i),coordinates:[29+i*1e-5,3]}));
  // Each street with its drawn shape, as a GraphML import carries one.
  const shape=i=>Array.from({length:8},(_,k)=>[29+i*1e-5+k*1e-6,3+k*1e-6]);
  const edges=nodes.slice(1).flatMap((n,i)=>[{from:id(i),to:n.id,lengthM:1.1,geometry:shape(i)},{from:n.id,to:id(i),lengthM:1.1,geometry:shape(i)}]);
  const text=networkFileText({nodes,edges,source:'test',limits:undefined});
  assert.ok(savedCeiling(text.slice(0,512))*BYTES_PER_NODE>=Buffer.byteLength(text),
    `${savedCeiling(text.slice(0,512))} junctions admit ${savedCeiling(text.slice(0,512))*BYTES_PER_NODE} bytes; the file is ${Buffer.byteLength(text)}`);
});
