import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

/** A RELEASE CLEARS ONLY ITS OWN BUILDS (the independent review of 2026-12-02, service-worker-2). The service worker's activation
 *  deleted every cache named `fieldwork-…` but its own, and the street network keeps its Overpass downloads, with their
 *  retrieval dates, in `fieldwork-osm-v1`: every release discarded them. Run here against the built sw.js. */
test('activation deletes earlier builds of the application and nothing else',async()=>{
  const source=await readFile(new URL('../sw.js',import.meta.url),'utf8');
  const current=source.match(/fieldwork-ts-[0-9a-f]{16}/)[0];
  const held=new Set([current,'fieldwork-ts-0123456789abcdef','fieldwork-osm-v1','terrio-0.3.0','someone-else']);
  const listeners={};
  // NO PAGE OPEN, which is when the sweep runs at all (policy B, 2026-12-18): with a page from an earlier build still
  // on screen the worker keeps that build's cache, which is `tests/a-worker-serves-its-own-build.test.mjs`. Here the
  // question is WHICH caches a sweep takes, and the answer must still be its own builds and nothing else.
  const self={addEventListener:(type,f)=>{listeners[type]=f;},skipWaiting:async()=>{},
    clients:{claim:async()=>{},matchAll:async()=>[]}};
  const caches={keys:async()=>[...held],delete:async k=>held.delete(k),open:async()=>({addAll:async()=>{}})};
  vm.runInNewContext(source,{self,caches,fetch:async()=>{throw new Error('no network');},URL,Response,console});
  let done;listeners.activate({waitUntil:p=>{done=p;}});await done;
  assert.deepEqual([...held].sort(),[current,'fieldwork-osm-v1','someone-else','terrio-0.3.0'].sort());
});
