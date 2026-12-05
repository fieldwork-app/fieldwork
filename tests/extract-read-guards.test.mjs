/** WHAT THE EXTRACT READER REFUSES, AND HOW (review of PR #22). A file that is not an .osm.pbf, a block declaring more
 *  than the format allows, a number cut off mid-way and an id below zero are each met with what the format says, not
 *  with a gigabyte allocated or a value made up. The limits are the format's: a block header under 64 KiB, a block
 *  under 32 MiB (wiki.openstreetmap.org/wiki/PBF_Format). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {deflateSync} from 'node:zlib';
import {thinExtract} from '../build/pbf-thin.js';
import {block,pbf,contents} from './pbf-fixture.mjs';

const varint=n=>{const out=[];let v=n;do{let b=v%128;v=Math.floor(v/128);if(v)b|=0x80;out.push(b);}while(v);return out;};
const bytes=(num,buf)=>[...varint(num*8+2),...varint(buf.length),...buf];
const num=(n,v)=>[...varint(n*8),...varint(v)];
const frame=(kind,body,rawSize=body.length)=>{
  const blob=Buffer.from([...num(2,rawSize),...bytes(3,[...deflateSync(body)])]);
  const header=Buffer.from([...bytes(1,[...Buffer.from(kind)]),...num(3,blob.length)]);
  const len=Buffer.alloc(4);len.writeUInt32BE(header.length);return Buffer.concat([len,header,blob]);};
const HEAD=frame('OSMHeader',Buffer.from([...bytes(4,[...Buffer.from('OsmSchema-V0.6')]),...bytes(4,[...Buffer.from('DenseNodes')])]));
const BOX=[29,3,30,4];

test('a file that is not an .osm.pbf is said to be so, not truncated',async()=>{
  const json=new TextEncoder().encode('{"type":"FeatureCollection","features":[]}');
  await assert.rejects(thinExtract(new Blob([json]),{bounds:BOX}),e=>/not an \.osm\.pbf/.test(e.message));
});

test('a block declaring more than the format allows is refused before anything is set aside for it',async()=>{
  const body=block(['','highway','residential'],{dense:[[1,29.5,3.5]]});
  const file=Buffer.concat([HEAD,frame('OSMData',body,64*1024*1024)]);
  await assert.rejects(thinExtract(new Blob([file]),{bounds:BOX}),e=>/32 MiB|damaged/.test(e.message));
});

test('a number cut off mid-way is refused, not read on into the next field',async()=>{
  // Dense nodes whose packed ids end on a byte that says more follows.
  const dense=[...bytes(1,[0x80]),...bytes(8,[0x02]),...bytes(9,[0x02])];
  const body=Buffer.from([...bytes(1,bytes(1,[])),...bytes(2,bytes(2,dense))]);
  const file=Buffer.concat([HEAD,frame('OSMData',body)]);
  await assert.rejects(thinExtract(new Blob([file]),{bounds:BOX}),e=>/damaged|ends inside/.test(e.message));
});

test('nodes with ids below zero, as an editor leaves unsaved ones, are read without a gigabyte set aside',async()=>{
  const strings=['','highway','residential'];
  const file=pbf([block(strings,{dense:[[-2,29.5,3.5],[-1,29.501,3.5]]}),
    block(strings,{ways:[{id:900,tags:[['highway','residential']],refs:[-2,-1]}]})]);
  const before=process.memoryUsage().arrayBuffers;
  const thin=await thinExtract(new Blob([file]),{bounds:BOX});
  const grown=process.memoryUsage().arrayBuffers-before;
  assert.ok(grown<64*1024*1024,`${(grown/1e6).toFixed(0)} MB set aside for two nodes`);
  const held=await contents(thin.bytes);
  assert.deepEqual(held.ways.get(900).refs,[-2,-1]);
  assert.deepEqual([...held.nodes.keys()].sort((a,b)=>a-b),[-2,-1]);
});
