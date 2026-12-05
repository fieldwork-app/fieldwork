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
