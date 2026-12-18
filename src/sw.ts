export {};
declare const self:ServiceWorkerGlobalScope;
// Build-generated manifest includes every emitted JS/CSS chunk and local WASM asset.
declare const __PRECACHE_ASSETS__:string[];
declare const __CACHE_VERSION__:string;
declare const __APP_VERSION__:string;
const CACHE=__CACHE_VERSION__;
const ASSETS=__PRECACHE_ASSETS__;
/** A BUILD WHOSE MODULES HAVE CHANGED TAKES OVER AT ONCE — policy B, the practitioner's decision of 2026-12-18 on
 *  0.234 item 19 ("For item 19, B"), against policy A, where the controlling worker serves its whole build until the
 *  update is accepted. A costs a click per cycle, and the practitioner's own loop is a script that refreshes
 *  http://127.0.0.1:4199 after every commit, so A would show them the previous build until a prompt was pressed.
 *
 *  THE COST B WAS AVOIDED FOR, AND HOW IT IS PAID INSTEAD. Taking over at once is what the independent review of
 *  2026-12-02 fixed as service-worker-4: the new worker activated, deleted the earlier build's cache, and an open
 *  page's running code then asked for a chunk that no longer existed anywhere — the cache had gone and the server
 *  serves only the new build. B without that deletion is coherent, so two things change together here and neither
 *  works alone:
 *    1. install ends in `skipWaiting`, so the next navigation is answered by the new build.
 *    2. activate sweeps earlier builds ONLY WHILE NO PAGE IS OPEN, and a chunk this build's cache does not hold is
 *       looked for in the earlier builds' caches before the network (`chunkFromAnyBuild`).
 *  So an open page keeps its own chunks until it is reloaded, and the caches are swept the next time the application
 *  is started with nothing already open — which is an ordinary start, not a special case.
 *
 *  WHY ONLY A HASHED CHUNK MAY COME FROM ANOTHER BUILD. `build/chunks/` holds content-addressed files and nothing
 *  else: `[name]-[hash]`, so a given name is one byte sequence in every build that has it, and serving it from an
 *  earlier cache cannot mix two builds. Entry outputs are NOT hashed (`entryNames: '[name]'`), so `build/app.js` and
 *  `build/sql-colours.js` keep their names across builds; answering one of those from another cache is exactly the
 *  mixing defect this item began with, and the fallback must never reach them. Held by
 *  `tests/a-worker-serves-its-own-build.test.mjs`.
 *
 *  PAST THE BROWSER'S HTTP CACHE (service-worker-3): `cache: 'reload'` asks the server for every file, so a new worker
 *  cannot store the previous build's index.html or app.js under its own name. */
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE)
  .then(cache=>cache.addAll(ASSETS.map(asset=>new Request(asset,{cache:'reload'}))))
  .then(()=>self.skipWaiting())));
// THIS WORKER'S CACHE ONLY (service-worker-7): `caches.match` searches every cache on the origin, a waiting worker's
// among them, so another build could answer for this one.
const cached=(request:Request|string,options?:CacheQueryOptions)=>caches.open(CACHE).then(cache=>cache.match(request,options));
// EARLIER BUILDS ONLY, by the prefix build.mjs gives every one: other caches on the origin, such as the street network's
// downloads (`fieldwork-osm-v1`), are kept across releases (the independent review of 2026-12-02, service-worker-2).
const BUILDS='fieldwork-ts-';
/** A content-addressed chunk: the one kind of file an earlier build's cache may answer for, because its name states
 *  its bytes. Everything else is this build's or the network's. */
const HASHED_CHUNK=/\/build\/chunks\/[^/]+$/;
async function chunkFromAnyBuild(request:Request):Promise<Response|undefined>{
  if(!HASHED_CHUNK.test(new URL(request.url).pathname))return undefined;
  for(const name of await caches.keys()){
    if(!name.startsWith(BUILDS)||name===CACHE)continue;
    const hit=await (await caches.open(name)).match(request);
    if(hit)return hit;
  }
  return undefined;
}
// ONE BUILD A PAGE (service-worker-5): a page whose navigation this cache answered is given this cache's files; a
// page the network answered waits for the network's, falling back to the cache only when it fails.
const fromThisCache=new Set<string>();
/** SWEEP EARLIER BUILDS ONLY WHILE NO PAGE IS OPEN. Under policy B this worker activates as soon as it has installed,
 *  so a page from the previous build can still be on screen, with its own chunks still to ask for; deleting that
 *  build's cache under it is service-worker-4. A client list that is empty — `includeUncontrolled`, so a page this
 *  worker has not claimed counts too — means nobody can ask, and the sweep is safe. Every ordinary start of the
 *  application reaches that state, so the caches do not accumulate; what is NOT established is a browser kept open on
 *  the application for weeks, which holds one extra build's files for as long as it stays open. */
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim();
  const open=await self.clients.matchAll({includeUncontrolled:true,type:'window'});
  if(open.length)return;
  for(const name of await caches.keys())if(name.startsWith(BUILDS)&&name!==CACHE)await caches.delete(name);
})()));
// The page asks which build is serving it. Answered by the controlling worker, so the answer is
// the build actually in use rather than the build the page was compiled from — which is the whole
// point when a stale cache is the thing under suspicion.
self.addEventListener('message',event=>{
  if((event.data as {type?:string}|null)?.type==='fieldwork-update'){void self.skipWaiting();return;}
  if((event.data as {type?:string}|null)?.type!=='fieldwork-build')return;
  // The application VERSION as well as the cache id. A content hash tells a reader nothing about
  // whether they are looking at last week's build; a version number does, and the number that
  // matters is the one the SERVING worker was compiled from, not the one the page believes.
  (event.source as Client|null)?.postMessage({type:'fieldwork-build',build:CACHE,version:__APP_VERSION__});
});
/** Cache-first served a stale build forever, and said nothing.
 *
 *  `caches.match(...).then(hit=>hit||fetch(...))` never revalidated anything, so once a build was
 *  in the cache it was the build, and a reload could not replace it. The practitioner reported it
 *  twice -- "The local browser still shows the 0.70 version", then "The local fieldwork is still
 *  0.7.0" -- while the repository was at 0.8.1 and every deploy had succeeded. Nothing was broken
 *  except that what they were looking at was months of work out of date, with no way to tell.
 *
 *  Navigations and the documents that decide which build runs are **network-first** now, falling
 *  back to the cache when the network is unavailable, so a reload with a connection always gets
 *  the current build. Everything else stays cache-first, which is what makes this application work
 *  offline, and those assets are content-addressed anyway: a new build gives them new names.
 *
 *  THE STYLESHEET GOES WITH THE MODULES (0.234 item 19). `styles.css` was in this list, and the modules under `build/`
 *  are not: a refresh took the new stylesheet and kept the old code. The practitioner met it on the SQL clause
 *  colours -- the new `--sql-clause` arrived while the cached `sql-colours.js` went on emitting the old class names,
 *  so the query looked LESS coloured than before rather than more. Nothing in the file's own history asked for it to
 *  be fresh: it is precached with `cache: 'reload'` like every other file, so a worker's cache always holds its own
 *  build's stylesheet, and serving it from there is what makes the page's appearance and the page's behaviour the
 *  same build.
 *
 *  THE NAVIGATION IS SETTLED TOO, as of 2026-12-18: this paragraph used to end by saying a page could still be given
 *  a newer build's `index.html` over this build's modules, and that whether a changed build should take over without
 *  being asked was the practitioner's decision. They decided policy B, and the lifecycle above implements it — the
 *  new build takes over at once, and the page that is open keeps its own chunks until it is reloaded.
 */
const ALWAYS_FRESH=/\/(index\.html|sw\.js)$|\/build\/app\.js$|\/$/;

self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
  const url=new URL(event.request.url);
  const fresh=event.request.mode==='navigate'||ALWAYS_FRESH.test(url.pathname);
  if(!fresh){
    // A REJECTED PROMISE HANDED TO `respondWith` IS AN ERROR THE WORKER RAISES, and it surfaces
    // on the controlled PAGE -- which is how a fetch the page catches correctly still produced
    // two page errors. Offline, anything not precached misses the cache, `fetch` rejects, and
    // this handed that rejection straight to `respondWith`.
    //
    // `build/asset-manifest.json` is the one that found it: deliberately NOT precached, so it
    // reports the build on disk rather than the one the worker serves, and therefore the one
    // request guaranteed to miss. Twelve WebKit tests failed on it -- every test that takes the
    // application offline to prove it recomputes there, none of which opens the write-up at all.
    // But the defect was never about that file: EVERY uncached request offline raised this.
    //
    // THE SIBLING BRANCH BELOW ALREADY LEARNED THIS, which is the part worth noticing. Its
    // comment records the same symptom -- "three 'Load failed' page errors in CI WebKit" -- and
    // the fix went to one of the two branches that needed it. The seventh instance today of a
    // repair applied to one of the places it belonged.
    //
    // A 504 AND NOT `Response.error()`, which was the first fix and was still wrong: WebKit
    // raises "Response served by service worker is an error" for a network-error response just
    // as it raises one for a rejection, so that traded two page errors for one. A worker cannot
    // decline after the fact either -- `respondWith` must be called during dispatch, before the
    // cache has been consulted.
    //
    // So the worker answers honestly instead: offline with nothing cached IS a gateway failure,
    // and 504 says so in the one vocabulary a caller already has to handle. The page's fetch
    // RESOLVES with a response whose `ok` is false, which every caller here already branches on
    // -- `app.ts` reads the manifest as `r=>r.ok?r.json():null` and was always prepared for it.
    // AN OPEN PAGE'S OWN CHUNKS, after a new build has taken over (policy B, 2026-12-18): this build's cache first,
    // then the earlier builds' for a content-addressed chunk alone, then the network. Without the middle step the
    // page that was on screen when the worker activated asks for a chunk the new build does not have and the server
    // no longer serves, which is service-worker-4 with the deletion moved rather than removed.
    event.respondWith(cached(event.request)
      .then(hit=>hit??chunkFromAnyBuild(event.request))
      .then(hit=>hit||fetch(event.request))
      .catch(()=>new Response('',{status:504,statusText:'Offline, and not in the cache'})));
    return;
  }
  // NOTHING FETCHED HERE IS WRITTEN TO THE CACHE (the independent review of 2026-12-02, service-worker-1). This worker's cache holds
  // its own build, as installed; a fresh index.html or app.js differs from it only when it is another build's, whose
  // chunks this cache does not hold, so keeping it made an offline start that asked for files nothing held.
  // Network first, but never worse than the cache. The first version of this returned
  // `Response.error()` when the network failed and nothing was cached, which turns a transient
  // local failure into a hard load error -- cache-first had been quietly serving the cache
  // through exactly those. It showed up as three "Load failed" page errors in CI WebKit and in
  // no local run, which is the signature of a flaky server rather than a defect.
  //
  // So a navigation races the network against a short timer: whichever is ready first wins, and a failure falls back
  // to the cache before it falls back to failing. The files of a page then come from where the page came from. Not
  // established: a worker the browser stops between a page and its files forgets which pages the cache answered, and
  // such a page is given the network's files.
  const navigate=event.request.mode==='navigate';
  const fromCache=()=>cached(event.request,{ignoreSearch:navigate});
  const offline=()=>new Response('',{status:504,statusText:'Offline, and not in the cache'});
  event.respondWith((async()=>{
    if(!navigate&&fromThisCache.has(event.clientId)){
      const hit=await fromCache();if(hit)return hit;
    }
    // REVALIDATED (service-worker-3): `no-cache` asks the server whether the HTTP cache's copy is current. A navigation's
    // request cannot be copied with new options, so each is asked for by its address.
    const network=fetch(event.request.url,{cache:'no-cache',credentials:'same-origin'});
    network.catch(()=>{/* handled where it is awaited; this only marks it as seen */});
    try{
      if(!navigate)return await network;
      const slow=new Promise<undefined>(resolve=>setTimeout(()=>resolve(undefined),2000));
      const first=await Promise.race([network,slow]);
      if(first)return first;
      // The network is being slow. Serve what is cached if anything is, and let the fetch finish
      // in the background so the next load has it.
      const hit=await fromCache();
      if(hit){if(event.resultingClientId)fromThisCache.add(event.resultingClientId);return hit;}
      return await network.catch(offline);
    }catch{
      const hit=await fromCache();
      if(hit&&navigate&&event.resultingClientId)fromThisCache.add(event.resultingClientId);
      return hit??offline();
    }
  })());
});
