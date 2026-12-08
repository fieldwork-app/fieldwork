import test from 'node:test';
import assert from 'node:assert/strict';

/** A NEW RASTER ENGINE LETS GO OF THE OLD (0.220, terrio-js 0.9.0 to 0.11.0): the engine's 16 MB is kept in a cache named
 *  by its version, which the service worker does not clear, so each update would leave the last one on the device. */
test('storing a new engine names the older engines’ caches to delete, and nothing else',async()=>{
  const {staleEngineCaches,TERRIO_VERSION}=await import('../build/terrio.js');
  assert.equal(TERRIO_VERSION,'0.11.0');
  assert.deepEqual(staleEngineCaches(['terrio-0.9.0','fieldwork-ts-abc','terrio-0.11.0','terrio-0.8.1','tiles'],'terrio-0.11.0'),
    ['terrio-0.9.0','terrio-0.8.1']);
});
