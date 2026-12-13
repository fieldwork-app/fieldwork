/** AN OPENED EXAMPLE IS KEPT AS THE FILE IT WAS VERIFIED AS (0.228, item 5).
 *
 *  Timing the worked examples (2026-12-12): opening the DRC street networks example wrote its 110 MB network to the
 *  device twice, once in the whole published document kept for Reset example (1,077 ms on the page's thread) and once
 *  on its own (553 ms). The document is now kept as the bytes whose digest the catalog pins, 45 MB gzipped for that
 *  example: one copy of memory to write, and read back only when Reset needs it. A size counted for the storage line is
 *  the bytes held, not a byte array written out as text.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {payloadBytes,heldPayloadBytes} from '../build/payload-store.js';
import {readKeptDocument} from '../build/example-document.js';
import {gzipSync} from 'node:zlib';

test('a byte array is as many bytes as it holds',()=>{
  const bytes=new Uint8Array(36451);
  assert.equal(payloadBytes(bytes),36451);
  assert.equal(heldPayloadBytes('d-36451',bytes),36451);
});

test('the kept document reads back from its gzipped bytes, from plain bytes, and from an object kept before 0.228',async()=>{
  const doc={schema:'fieldwork/project-document/1',workflows:[{name:'one'}]};
  const text=JSON.stringify(doc);
  assert.deepEqual(await readKeptDocument(new Uint8Array(gzipSync(text))),doc);
  assert.deepEqual(await readKeptDocument(new TextEncoder().encode(text)),doc);
  assert.deepEqual(await readKeptDocument(doc),doc);
  assert.equal(await readKeptDocument(undefined),undefined);
});
