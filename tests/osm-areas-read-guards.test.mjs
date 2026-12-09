/** THE AREAS READER REFUSES WHAT THE EXTRACT READER REFUSES (2026-12-08, Gemini's duplicate-code review). `osm-areas.ts`
 *  kept its own copy of the block inflater and the number reader, and the copy had drifted from `pbf-thin.ts`: a block
 *  declaring more than the format's 32 MiB was inflated up to what it declared, and a number cut off mid-way was read
 *  on past the end. Both readers now share one inflater and one rule for a cut-off number. The limits are the format's
 *  (wiki.openstreetmap.org/wiki/PBF_Format), as tests/extract-read-guards.test.mjs pins them for the other reader. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {deflateSync} from 'node:zlib';
import {areasFromExtract} from '../build/osm-areas.js';
import {block} from './pbf-fixture.mjs';

const varint=n=>{const out=[];let v=n;do{let b=v%128;v=Math.floor(v/128);if(v)b|=0x80;out.push(b);}while(v);return out;};
const bytes=(num,buf)=>[...varint(num*8+2),...varint(buf.length),...buf];
const num=(n,v)=>[...varint(n*8),...varint(v)];
const frame=(kind,body,rawSize=body.length)=>{
  const blob=Buffer.from([...num(2,rawSize),...bytes(3,[...deflateSync(body)])]);
  const header=Buffer.from([...bytes(1,[...Buffer.from(kind)]),...num(3,blob.length)]);
  const len=Buffer.alloc(4);len.writeUInt32BE(header.length);return Buffer.concat([len,header,blob]);};
const HEAD=frame('OSMHeader',Buffer.from([...bytes(4,[...Buffer.from('OsmSchema-V0.6')]),...bytes(4,[...Buffer.from('DenseNodes')])]));
const BOX=[29,3,30,4];
const read=file=>areasFromExtract(new Uint8Array(file),{kinds:['water'],bbox:BOX});

test('a block declaring more than the format allows is refused before it is inflated',async()=>{
  const body=block(['','natural','water'],{dense:[[1,29.5,3.5]]});
  await assert.rejects(read(Buffer.concat([HEAD,frame('OSMData',body,64*1024*1024)])),e=>/32 MiB/.test(e.message));
});

test('a number cut off mid-way is refused, not read on past the end',async()=>{
  const dense=[...bytes(1,[0x80]),...bytes(8,[0x02]),...bytes(9,[0x02])];
  const body=Buffer.from([...bytes(1,bytes(1,[])),...bytes(2,bytes(2,dense))]);
  await assert.rejects(read(Buffer.concat([HEAD,frame('OSMData',body)])),e=>/ends inside/.test(e.message));
});
