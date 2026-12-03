import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';

/** A GEOKEY COUNT IS BOUNDED BY THE KEYS THERE (the independent review of 2026-12-02, parser-3). The GeoKey directory's own
 *  count, read from the file, bounded the loop that reads the keys: a tiny .tif saying 4,294,967,280 keys froze the tab.
 *  Run in a worker, so a loop that does not end fails the test rather than stopping it. */
const tiff=()=>{
  const b=Buffer.alloc(8+2+12+4+16);
  b.write('II',0,'latin1');b.writeUInt16LE(42,2);b.writeUInt32LE(8,4);
  b.writeUInt16LE(1,8);// one entry: the GeoKey directory, as four LONGs, kept after the directory
  b.writeUInt16LE(34735,10);b.writeUInt16LE(4,12);b.writeUInt32LE(4,14);b.writeUInt32LE(26,18);
  b.writeUInt32LE(0,22);
  for(const [i,v] of [1,1,0,0xFFFFFFF0].entries())b.writeUInt32LE(v,26+4*i);
  return b;
};

test('a GeoKey directory claiming four billion keys reads the keys it holds, at once',async()=>{
  const url=new URL('../build/tiff-header.js',import.meta.url).href;
  const worker=new Worker(`import {TiffHeader} from ${JSON.stringify(url)};import {workerData,parentPort} from 'node:worker_threads';
    const h=await TiffHeader.open(new Blob([workerData]));parentPort.postMessage(Object.keys(h.geoKeys).length);`,{eval:true,workerData:tiff()});
  const result=await Promise.race([new Promise((resolve,reject)=>{worker.once('message',resolve);worker.once('error',reject);}),
    new Promise(resolve=>setTimeout(()=>resolve('still reading after 3 s'),3000))]);
  await worker.terminate();
  assert.equal(result,0);
});
