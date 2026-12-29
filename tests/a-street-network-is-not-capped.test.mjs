/** STREET NETWORK'S LIMITS, DECIDED 2026-12-29 (0.238 item 13; the practitioner: "Remove both", "Courtesy, not
 *  limits", "180 s, as OSMnx", "Declare as decided"). Pushed in Chromium the same day
 *  (docs/audits/limits-outside-the-ledger.md): 1,960,000 junctions were read, kept and reloaded, past the 1,000,000
 *  ceiling, and the brink was a file longer than the browser's longest string, which then failed as "Unexpected end of
 *  JSON input". Each test here failed on the build before the change. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateCatchmentNode} from '../build/catchments.js';
import {importNetwork,osmQuery,countQuery} from '../build/street-network.js';

const area={type:'Polygon',coordinates:[[[29,0.5],[29.01,0.5],[29.01,0.51],[29,0.51],[29,0.5]]]};
const network=n=>({source:'synthetic',nodes:Array.from({length:n},(_,i)=>({id:'n'+i,coordinates:[29+i*1e-4,0.5]})),
  edges:Array.from({length:n-1},(_,i)=>({from:'n'+i,to:'n'+(i+1),lengthM:11}))});
// A File as importNetwork reads one: its head, its size and its whole text.
const fileOf=(name,size,text)=>({name,size,slice:()=>({text:async()=>(await text().catch(()=>'')).slice(0,512)}),text});

test('a graph limit above a million junctions is accepted',()=>{
  const node={id:'network',type:'network_input',params:{label:'Streets',maxNodes:2_000_000,data:network(3)}};
  assert.doesNotThrow(()=>validateCatchmentNode(node));
});

test('an uploaded file larger than its graph limit allows is read, not refused',async()=>{
  const text=JSON.stringify(network(3));
  const read=await importNetwork(fileOf('streets.json',40_000_000,async()=>text),50_000);
  assert.equal(read.nodes.length,3);
});

test('a file too long for this browser to read whole says so, and why',async()=>{
  const empty=fileOf('province.json',600_000_000,async()=>'');
  await assert.rejects(importNetwork(empty),/600\.0 MB[^]*longer than this browser can hold as one piece of text/);
  const thrown=fileOf('province.json',600_000_000,async()=>{throw new RangeError('Invalid string length');});
  await assert.rejects(importNetwork(thrown),/longer than this browser can hold as one piece of text/);
});

test('OpenStreetMap is given 180 seconds for a query, as OSMnx gives it',()=>{
  assert.match(osmQuery(area,250).query,/^\[out:json\]\[timeout:180\];/);
  assert.match(countQuery(area,250).query,/^\[out:json\]\[timeout:180\];/);
});

test('no limit on discovery rests on a number nobody measured or decided',()=>{
  const ledger=JSON.parse(readFileSync(new URL('../widgets/caps.json',import.meta.url),'utf8'));
  const open=ledger.caps.filter(c=>c.kind==='discovery'&&!['measured','decided'].includes(c.basis));
  assert.deepEqual(open.map(c=>c.constant),[]);
  assert.equal(ledger.chosenDiscoveryCeiling,0);
  assert.ok(!ledger.caps.some(c=>c.constant==='NETWORK_NODE_LIMIT_MAX'),'the ceiling is removed');
  const timeout=ledger.caps.find(c=>c.constant==='OVERPASS_QUERY_TIMEOUT_S');
  assert.equal(timeout?.value,180);assert.equal(timeout?.basis,'decided');
});
