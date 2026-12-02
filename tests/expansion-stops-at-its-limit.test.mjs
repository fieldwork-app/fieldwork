import test from 'node:test';
import assert from 'node:assert/strict';
import {createGzip} from 'node:zlib';
import {Readable} from 'node:stream';
import {buffer} from 'node:stream/consumers';
import {readBounded,readMaybeGzipped} from '../build/bounded-expand.js';

/** EXPANSION STOPS AT ITS LIMIT (the independent review of 2026-12-02, parser-1). A compressed project was expanded whole,
 *  then measured: 1 MB of gzip became 1 GB and 3.1 GB of memory before the limit refused it. Now the expansion is read
 *  a piece at a time and stops when it passes the limit. */
test('a stream that never ends is refused at the limit, and its source is cancelled',async()=>{
  let pulled=0,cancelled=false;
  const endless=new ReadableStream({pull(c){pulled++;c.enqueue(new Uint8Array(1<<20));},cancel(){cancelled=true;}});
  await assert.rejects(readBounded(endless,10<<20),/expands to more than/);
  assert.ok(pulled<=12,`read ${pulled} pieces of 1 MB for a 10 MB limit`);
  assert.equal(cancelled,true);
});

test('a gzip file expanding past 500 MB is refused before it is expanded whole',async()=>{
  const zeros=Readable.from((function*(){const mb=Buffer.alloc(1<<20);for(let i=0;i<600;i++)yield mb;})());
  const bomb=await buffer(zeros.pipe(createGzip({level:1})));
  assert.ok(bomb.length<4e6,'the file is small');
  const before=process.memoryUsage().arrayBuffers;let peak=before;
  const watch=setInterval(()=>{peak=Math.max(peak,process.memoryUsage().arrayBuffers);},5);
  try{await assert.rejects(readMaybeGzipped(new Blob([bomb])),/expands to more than the 500 MB/);}
  finally{clearInterval(watch);}
  assert.ok(peak-before<560e6,`held ${((peak-before)/1e6).toFixed(0)} MB while expanding`);
});
