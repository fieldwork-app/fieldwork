import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

/** AN UPDATE NO LONGER WAITS TO BE ASKED, AND BUILDS ARE STILL NOT MIXED (the independent review of 2026-12-02,
 *  service-worker-1 and service-worker-4; the practitioner's decision of 2026-12-18 on 0.234 item 19). Run against the
 *  built sw.js.
 *  - W4, AS IT WAS: a new worker called skipWaiting on install and took over open pages at once, DELETING the cache
 *    their running code asks for chunks from, before "Reload to use it" could be pressed. The fix of 2026-12-02 was
 *    to wait until the page asked -- policy A, which costs a click per cycle and which the practitioner decided
 *    against on 2026-12-18 ("For item 19, B"): a build whose modules have changed takes over at once.
 *  - W4, AS IT IS: taking over at once is safe because the DELETION moved, not because the takeover did. Earlier
 *    builds are swept only while no page is open, and a content-addressed chunk this build's cache lacks is looked
 *    for in theirs. Those two are held by `tests/a-worker-serves-its-own-build.test.mjs`, which is where the policy's
 *    four assertions live; this file keeps W1 and records that the name on it is now the opposite of what it says.
 *  - W1: the network-first branch wrote a new build's index.html and app.js into the old worker's cache, so an offline
 *    start could take a new page whose chunks no cache held. A worker's cache now holds its own build only, as
 *    installed. */
// A worker resolves a relative address against its own; Node's Request does not.
class WorkerRequest extends Request{constructor(input,init){super(typeof input==='string'?new URL(input,'https://fw.test/').href:input,init);}}
async function worker(){
  const source=await readFile(new URL('../sw.js',import.meta.url),'utf8');
  const listeners={},calls={skipWaiting:0,put:[]};
  const self={location:{origin:'https://fw.test'},addEventListener:(type,f)=>{listeners[type]=f;},
    skipWaiting:async()=>{calls.skipWaiting++;},clients:{claim:async()=>{}}};
  const caches={keys:async()=>[],delete:async()=>true,match:async()=>undefined,
    open:async()=>({addAll:async()=>{},put:async request=>{calls.put.push(request.url??String(request));}})};
  vm.runInNewContext(source,{self,caches,fetch:async()=>new Response('<html>new build</html>',{status:200}),
    URL,Response,Request:WorkerRequest,console,setTimeout,clearTimeout});
  return {listeners,calls};
}

test('installing takes over the open pages, and a page that asks is answered too',async()=>{
  const {listeners,calls}=await worker();
  let done;listeners.install({waitUntil:p=>{done=p;}});await done;
  assert.equal(calls.skipWaiting,1,'installed and then waited to be asked, which is policy A');
  // The page's own request still works. It is no longer how a build arrives -- by the time a page could ask, the
  // worker has usually taken over already -- and it is kept because a page that reaches a waiting worker, after an
  // install this one did not see through, has a way to say so.
  listeners.message({data:{type:'fieldwork-update'},source:null});
  assert.equal(calls.skipWaiting,2);
});

test('a page fetched fresh is not written into this worker\'s cache',async()=>{
  const {listeners,calls}=await worker();
  for(const [url,mode] of [['https://fw.test/index.html','navigate'],['https://fw.test/build/app.js','no-cors']]){
    let answer;listeners.fetch({request:{method:'GET',url,mode},respondWith:p=>{answer=p;}});
    assert.equal(await (await answer).text(),'<html>new build</html>');
  }
  await new Promise(r=>setTimeout(r,20));
  assert.deepEqual(calls.put,[]);
});
