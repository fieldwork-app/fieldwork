import test from 'node:test';
import assert from 'node:assert/strict';
import {TiffHeader} from '../build/tiff-header.js';

/** A DAMAGED TIFF SAYS SO (the independent review of 2026-12-02, parser-8). A file cut short, or whose directory or a
 *  tag's value points past its end, was reported as a DataView RangeError ("Offset is outside the bounds of the
 *  DataView"), which names neither the file's fault nor what to do. */
const header=(directoryAt,entries,length)=>{
  const b=Buffer.alloc(length);
  b.write('II',0,'latin1');b.writeUInt16LE(42,2);b.writeUInt32LE(directoryAt,4);
  if(directoryAt+2<=length){
    b.writeUInt16LE(entries.length,directoryAt);
    entries.forEach(([tag,type,count,value],i)=>{const at=directoryAt+2+12*i;if(at+12>length)return;
      b.writeUInt16LE(tag,at);b.writeUInt16LE(type,at+2);b.writeUInt32LE(count,at+4);b.writeUInt32LE(value,at+8);});
  }
  return b;
};
const damaged=/damaged/;

test('a directory past the end of the file is named as damage',async()=>{
  await assert.rejects(TiffHeader.open(new Blob([header(5000,[],64)])),damaged);
});

test('a directory cut short is named as damage',async()=>{
  // Says 20 entries; the file ends after two.
  await assert.rejects(TiffHeader.open(new Blob([header(8,Array.from({length:20},()=>[256,3,1,10]),8+2+24)])),damaged);
});

test('a tag whose value lies past the end of the file is named as damage',async()=>{
  // ModelPixelScale, three doubles, at byte 100,000 of a 40-byte file.
  await assert.rejects(TiffHeader.open(new Blob([header(8,[[33550,12,3,100000]],40)])),err=>damaged.test(err.message)&&/ModelPixelScale|33550/.test(err.message));
});

test('a sound header still reads',async()=>{
  const h=await TiffHeader.open(new Blob([header(8,[[256,3,1,7],[257,3,1,9]],8+2+24+4)]));
  assert.equal(h.width,7);assert.equal(h.height,9);
});
