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
async function worker({network,caches:named={},windows=[]}={}){
  const source=await readFile(new URL('../sw.js',import.meta.url),'utf8');
  const served=new WeakSet();
  const listeners={},seen={addAll:[],fetch:[],opened:[],deleted:[],skipWaiting:false,claimed:false};
  // `skipWaiting`, `claim` and the open-page list are RECORDED, because the policy of 2026-12-18 is about when each
  // happens: a new build takes over at once, and the sweep waits for a moment when no page can ask for a chunk.
  const self={location:{origin:'https://fw.test'},addEventListener:(type,f)=>{listeners[type]=f;},
    skipWaiting:async()=>{seen.skipWaiting=true;},
    clients:{claim:async()=>{seen.claimed=true;},matchAll:async()=>windows}};
  const store=name=>({addAll:async requests=>{seen.addAll.push(...requests);},put:async()=>{},
    match:async request=>{const url=typeof request==='string'?request:request.url;const body=named[name]?.[new URL(url).pathname];
      if(body===undefined)return undefined;const r=new Response(body,{headers:{'content-type':'text/javascript'}});served.add(r);return r;}});
  const caches={keys:async()=>Object.keys(named),delete:async name=>{seen.deleted.push(name);return true;},
    open:async name=>{seen.opened.push(name);return store(name);},
    match:async request=>{for(const name of Object.keys(named)){const hit=await store(name).match(request);if(hit)return hit;}return undefined;}};
  const fetch=async(request,init)=>{seen.fetch.push({request,init});return network?network(request):new Response('network');};
  // The two-second race is the worker's own; here it is decided at once, so a pending network loses to the cache.
  const timer=(f,ms)=>setTimeout(f,ms===2000?0:ms);
  vm.runInNewContext(source,{self,caches,fetch,URL,Response,Request:WorkerRequest,console,setTimeout:timer,clearTimeout});
  return {listeners,seen,served};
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

/** POLICY B, the practitioner's decision of 2026-12-18 on 0.234 item 19 ("For item 19, B"): a build whose modules
 *  have changed takes over at once, rather than the controlling worker serving its whole build until the update is
 *  accepted. Policy A costs a click per cycle, and their own loop refreshes a local server after every commit.
 *
 *  These four hold B together with the defect it was avoided for. Taking over at once is what the review of
 *  2026-12-02 fixed as service-worker-4: the new worker deleted the earlier build's cache and an open page then asked
 *  for a chunk that existed nowhere. B is only coherent with the deletion moved -- swept when no page is open -- and
 *  with an open page's own chunks still answerable. */
const activate=async options=>{const w=await worker(options);let done;w.listeners.activate({waitUntil:p=>{done=p;}});await done;return w;};

test('item 19 / B: a new build takes over as soon as it has installed, without being asked',async()=>{
  const {listeners,seen}=await worker();
  let done;listeners.install({waitUntil:p=>{done=p;}});await done;
  assert.equal(seen.skipWaiting,true,'the build installed and then waited to be asked, which is policy A');
});

test('item 19 / B: earlier builds are swept when no page is open',async()=>{
  const own=await ownCache();
  const {seen}=await activate({caches:{'fieldwork-ts-earlier':{},[own]:{},'fieldwork-osm-v1':{}},windows:[]});
  assert.equal(seen.claimed,true);
  assert.deepEqual(seen.deleted,['fieldwork-ts-earlier'],'swept the wrong caches');
});

test('item 19 / B: service-worker-4 — an open page\'s build is NOT swept under it',async()=>{
  const own=await ownCache();
  const {seen}=await activate({caches:{'fieldwork-ts-earlier':{},[own]:{}},windows:[{id:'a page still on screen'}]});
  assert.equal(seen.claimed,true,'a page open is no reason not to claim; it is a reason not to delete');
  assert.deepEqual(seen.deleted,[],'deleted an earlier build while a page from it was open');
});

test('item 19 / B: an open page\'s hashed chunk is answered from the build it came from, and nothing else is',async()=>{
  const own=await ownCache();
  const earlier={'/build/chunks/chunk-OLD12345.js':'the chunk that page is running',
    '/build/sql-colours.js':'the previous build\'s entry'};
  const {listeners}=await worker({caches:{'fieldwork-ts-earlier':earlier,[own]:{}},
    network:()=>Promise.reject(new TypeError('the server serves the new build only'))});
  assert.equal(await ask(listeners,{url:'https://fw.test/build/chunks/chunk-OLD12345.js',mode:'no-cors'}),
    'the chunk that page is running');
  // AN ENTRY IS NOT CONTENT-ADDRESSED (`entryNames: '[name]'`), so its name is the same in every build and answering
  // it from another cache is the mixing this whole item began with. Offline with nothing else to serve, the worker
  // says so rather than reaching for the previous build's copy.
  const answer=await ask(listeners,{url:'https://fw.test/build/sql-colours.js',mode:'no-cors'});
  assert.notEqual(answer,'the previous build\'s entry','served an entry output from another build: one page, two builds');
  assert.equal(answer,'');
});

// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// WHAT POLICY B STATED AND DID NOT DO, found by Gemini's review of PR #64, 2026-12-18.

test('the sweep runs with a page open, keeping only the build that page could still be running',async()=>{
  const own=await ownCache();
  // Three builds behind this one, and a page on screen. The guard as written returned here and swept nothing, so the
  // practitioner's loop -- a refresh after every commit -- kept one whole precache per commit.
  const {seen}=await activate({caches:{'fieldwork-ts-oldest':{},'fieldwork-ts-older':{},'fieldwork-ts-earlier':{},
    [own]:{},'fieldwork-osm-v1':{}},windows:[{id:'a page still on screen'}]});
  assert.deepEqual(seen.deleted,['fieldwork-ts-oldest','fieldwork-ts-older'],
    'kept every earlier build, or swept the one the open page came from');
});

test('and with nothing open it still sweeps them all, including the most recent',async()=>{
  const own=await ownCache();
  const {seen}=await activate({caches:{'fieldwork-ts-older':{},'fieldwork-ts-earlier':{},[own]:{}},windows:[]});
  assert.deepEqual(seen.deleted,['fieldwork-ts-older','fieldwork-ts-earlier']);
});

/** A PAGE THE NETWORK ANSWERED IS THE BUILD ON DISK, and its unhashed files must come from there too. `entryNames` is
 *  `'[name]'`, so `build/case-series.js` and the stylesheets are the same address in every build: this worker's cache
 *  held the previous build's copies and answered them to a page running the new `app.js`. */
const mixed={'/':'old page','/styles.css':'old css','/build/case-series.js':'old module',
  '/build/chunks/chunk-KEPT1234.js':'the chunk, same bytes in both builds'};
const serving=body=>request=>new Response(new URL(request.url??request).pathname==='/build/chunks/chunk-KEPT1234.js'
  ?'the network should not have been asked':body);

test('a page the network answered is given the network\'s stylesheet and entry modules, not this cache\'s',async()=>{
  const own=await ownCache();
  const {listeners}=await worker({caches:{[own]:mixed},network:serving('new build')});
  assert.equal(await ask(listeners,{url:'https://fw.test/',mode:'navigate',resultingClientId:'fresh'}),'new build');
  assert.equal(await ask(listeners,{url:'https://fw.test/styles.css',mode:'no-cors',clientId:'fresh'}),'new build',
    'the stylesheet came from an earlier build than the page: item 19 again, on the one refresh that matters');
  assert.equal(await ask(listeners,{url:'https://fw.test/build/case-series.js',mode:'no-cors',clientId:'fresh'}),'new build',
    'an entry module app.js imports by name came from an earlier build than app.js');
});

test('its hashed chunks still come from the cache, since the name states the bytes',async()=>{
  const own=await ownCache();
  const {listeners}=await worker({caches:{[own]:mixed},network:serving('new build')});
  await ask(listeners,{url:'https://fw.test/',mode:'navigate',resultingClientId:'fresh'});
  assert.equal(await ask(listeners,{url:'https://fw.test/build/chunks/chunk-KEPT1234.js',mode:'no-cors',clientId:'fresh'}),
    'the chunk, same bytes in both builds');
});

test('a page the cache answered is still given the cache\'s stylesheet: offline is unchanged',async()=>{
  const own=await ownCache();
  const {listeners}=await worker({caches:{[own]:mixed},network:()=>Promise.reject(new TypeError('offline'))});
  assert.equal(await ask(listeners,{url:'https://fw.test/',mode:'navigate',resultingClientId:'offline'}),'old page');
  assert.equal(await ask(listeners,{url:'https://fw.test/styles.css',mode:'no-cors',clientId:'offline'}),'old css');
});

test('and a page the network answered falls back to this cache when the network then fails',async()=>{
  const own=await ownCache();
  let first=true;
  const {listeners}=await worker({caches:{[own]:mixed},
    network:()=>{if(first){first=false;return new Response('new build');}return Promise.reject(new TypeError('gone offline'));}});
  assert.equal(await ask(listeners,{url:'https://fw.test/',mode:'navigate',resultingClientId:'fresh'}),'new build');
  assert.equal(await ask(listeners,{url:'https://fw.test/styles.css',mode:'no-cors',clientId:'fresh'}),'old css',
    'a page that went offline mid-session was left with no stylesheet at all');
});

/** A CACHE IS OPENED ONCE AND HELD (0.236 item 1, 2026-12-22): one open per cache for the worker's life, where every
 *  request opened it again. Fewer calls only: it seemed to stop the ERR_ABORTED imports in Chromium 156 and did not in
 *  Chrome 159; the test below is the one that holds the repair. */
test('a page\'s chunks are read from a cache opened once, its own and an earlier build\'s alike',async()=>{
  const own=await ownCache();
  const {listeners,seen}=await worker({caches:{'fieldwork-ts-earlier':{'/build/chunks/chunk-OLD.js':'old chunk'},
    [own]:Object.fromEntries(Array.from({length:20},(_,i)=>[`/build/chunks/chunk-${i}.js`,`chunk ${i}`]))}});
  for(let i=0;i<20;i++)assert.equal(await ask(listeners,{url:`https://fw.test/build/chunks/chunk-${i}.js`,mode:'cors'}),`chunk ${i}`);
  for(let i=0;i<5;i++)assert.equal(await ask(listeners,{url:'https://fw.test/build/chunks/chunk-OLD.js',mode:'cors'}),'old chunk');
  assert.equal(seen.opened.filter(name=>name===own).length,1,'its own cache opened once for 25 requests');
  assert.equal(seen.opened.filter(name=>name==='fieldwork-ts-earlier').length,1,'an earlier build\'s cache opened once for 5');
});

/** NOT THE CACHE'S OWN RESPONSE (0.236 item 1, 2026-12-22). One answered straight from Cache Storage carries V8's
 *  cached metadata, and Chromium before commit bba627ef (crbug 587018903) could fail it with ERR_ABORTED after its body
 *  had arrived: 9 of 10 runs in Chrome 159. Each answer from a cache is a fresh Response around the cached body. */
test('a file answered from a cache is a fresh response with the cached body, status and headers',async()=>{
  const own=await ownCache();
  const {listeners,served}=await worker({caches:{[own]:{'/build/chunks/chunk-A.js':'chunk A'},'fieldwork-ts-earlier':{'/build/chunks/chunk-OLD.js':'old chunk'}}});
  for(const [url,body] of [['https://fw.test/build/chunks/chunk-A.js','chunk A'],['https://fw.test/build/chunks/chunk-OLD.js','old chunk']]){
    let answer;listeners.fetch({request:{method:'GET',url,mode:'cors'},respondWith:p=>{answer=p;},clientId:'',resultingClientId:''});
    const r=await answer;
    assert.equal(served.has(r),false,`${url} answered with the cache's own response`);
    assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'text/javascript');assert.equal(await r.text(),body);
  }
});
