import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

/** A WORKER SERVES ITS OWN BUILD (the independent review of 2026-12-02, service-worker-3, 5 and 7). Run against the
 *  built sw.js.
 *  - service-worker-3: install and the network-first branch went through the browser's HTTP cache, so a new worker
 *    could store, or a reload be given, the previous build's index.html and app.js.
 *  - service-worker-5: a page whose navigation the cache answered (the network slow) could be given a fresh app.js,
 *    and a page the network answered could be given the cache's: one page, two builds.
 *  - service-worker-7: `caches.match` searched every cache on the origin, so a waiting worker's cache, or any other,
 *    could answer for this one. */
// A worker resolves a relative address against its own; Node's Request does not.
class WorkerRequest extends Request{constructor(input,init){super(typeof input==='string'?new URL(input,'https://fw.test/').href:input,init);}}
async function worker({network,caches:named={}}={}){
  const source=await readFile(new URL('../sw.js',import.meta.url),'utf8');
  const listeners={},seen={addAll:[],fetch:[],opened:[]};
  const self={location:{origin:'https://fw.test'},addEventListener:(type,f)=>{listeners[type]=f;},
    skipWaiting:async()=>{},clients:{claim:async()=>{}}};
  const store=name=>({addAll:async requests=>{seen.addAll.push(...requests);},put:async()=>{},
    match:async request=>{const url=typeof request==='string'?request:request.url;const body=named[name]?.[new URL(url).pathname];return body===undefined?undefined:new Response(body);}});
  const caches={keys:async()=>Object.keys(named),delete:async()=>true,
    open:async name=>{seen.opened.push(name);return store(name);},
    match:async request=>{for(const name of Object.keys(named)){const hit=await store(name).match(request);if(hit)return hit;}return undefined;}};
  const fetch=async(request,init)=>{seen.fetch.push({request,init});return network?network(request):new Response('network');};
  // The two-second race is the worker's own; here it is decided at once, so a pending network loses to the cache.
  const timer=(f,ms)=>setTimeout(f,ms===2000?0:ms);
  vm.runInNewContext(source,{self,caches,fetch,URL,Response,Request:WorkerRequest,console,setTimeout:timer,clearTimeout});
  return {listeners,seen};
}
const ask=async(listeners,request)=>{let answer;listeners.fetch({request:{method:'GET',...request},respondWith:p=>{answer=p;},
  clientId:request.clientId??'',resultingClientId:request.resultingClientId??''});return (await answer).text();};
const ownCache=async()=>{const {listeners,seen}=await worker();let done;listeners.install({waitUntil:p=>{done=p;}});await done;return seen.opened[0];};

test('service-worker-3: install asks the server for every file, past the browser\'s HTTP cache',async()=>{
  const {listeners,seen}=await worker();
  let done;listeners.install({waitUntil:p=>{done=p;}});await done;
  assert.ok(seen.addAll.length>10,`${seen.addAll.length} files installed`);
  const cached=seen.addAll.filter(r=>typeof r==='string'||r.cache!=='reload');
  assert.deepEqual(cached.map(r=>typeof r==='string'?r:r.url).slice(0,3),[],'installed through the HTTP cache');
});

test('service-worker-3: a page and its app.js fetched fresh are revalidated, not taken from the HTTP cache',async()=>{
  const {listeners,seen}=await worker();
  await ask(listeners,{url:'https://fw.test/',mode:'navigate'});
  await ask(listeners,{url:'https://fw.test/build/app.js',mode:'no-cors'});
  assert.equal(seen.fetch.length,2);
  for(const {request,init} of seen.fetch)assert.equal(init?.cache??request.cache,'no-cache',`fetched ${request.url??request} through the HTTP cache`);
});

test('service-worker-5: a page the cache answered is given the cache\'s app.js, though the network has another',async()=>{
  const own=await ownCache();
  const {listeners}=await worker({caches:{[own]:{'/':'old page','/build/app.js':'old app'}},
    network:request=>new URL(request.url??request).pathname==='/'?new Promise(()=>{}):new Response('new app')});
  assert.equal(await ask(listeners,{url:'https://fw.test/',mode:'navigate',resultingClientId:'slow'}),'old page');
  assert.equal(await ask(listeners,{url:'https://fw.test/build/app.js',mode:'no-cors',clientId:'slow'}),'old app');
});

test('service-worker-5: a page the network answered waits for the network\'s app.js, though it is slow',async()=>{
  const own=await ownCache();
  const {listeners}=await worker({caches:{[own]:{'/':'old page','/build/app.js':'old app'}},
    network:request=>new URL(request.url??request).pathname==='/'?new Response('new page'):new Promise(r=>setTimeout(()=>r(new Response('new app')),30))});
  assert.equal(await ask(listeners,{url:'https://fw.test/',mode:'navigate',resultingClientId:'fresh'}),'new page');
  assert.equal(await ask(listeners,{url:'https://fw.test/build/app.js',mode:'no-cors',clientId:'fresh'}),'new app');
});

test('service-worker-7: only this worker\'s own cache answers for it',async()=>{
  const own=await ownCache();
  const {listeners}=await worker({caches:{'fieldwork-ts-another':{'/icon.svg':'another build'},[own]:{'/icon.svg':'this build'}},
    network:()=>Promise.reject(new TypeError('offline'))});
  assert.equal(await ask(listeners,{url:'https://fw.test/icon.svg',mode:'no-cors'}),'this build');
});
