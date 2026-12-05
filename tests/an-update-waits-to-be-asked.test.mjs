import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

/** AN UPDATE WAITS TO BE ASKED, AND BUILDS ARE NOT MIXED (the independent review of 2026-12-02, service-worker-1 and service-worker-4). Run against
 *  the built sw.js.
 *  - W4: a new worker called skipWaiting on install and took over open pages at once, deleting the cache their running
 *    code asks for chunks from, before "Reload to use it" could be pressed. It now waits until the page asks.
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

test('installing does not take over the open pages; the page asking does',async()=>{
  const {listeners,calls}=await worker();
  let done;listeners.install({waitUntil:p=>{done=p;}});await done;
  assert.equal(calls.skipWaiting,0,'took over without being asked');
  listeners.message({data:{type:'fieldwork-update'},source:null});
  assert.equal(calls.skipWaiting,1);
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
