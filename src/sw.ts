export {};
declare const self:ServiceWorkerGlobalScope;
// Build-generated manifest includes every emitted JS/CSS chunk and local WASM asset.
declare const __PRECACHE_ASSETS__:string[];
declare const __CACHE_VERSION__:string;
declare const __APP_VERSION__:string;
const CACHE=__CACHE_VERSION__;
const ASSETS=__PRECACHE_ASSETS__;
// A NEW BUILD WAITS TO BE ASKED (the independent review of 2026-12-02, service-worker-4): taking over at once deleted the cache that
// open pages' running code asks for chunks from, before "Reload to use it" could be pressed. The page asks, with
// `fieldwork-update`, when the person presses Reload; a first install has no page to wait for and activates at once.
// PAST THE BROWSER'S HTTP CACHE (service-worker-3): `cache: 'reload'` asks the server for every file, so a new worker
// cannot store the previous build's index.html or app.js under its own name.
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(asset=>new Request(asset,{cache:'reload'}))))));
// THIS WORKER'S CACHE ONLY (service-worker-7): `caches.match` searches every cache on the origin, a waiting worker's
// among them, so another build could answer for this one.
const cached=(request:Request|string,options?:CacheQueryOptions)=>caches.open(CACHE).then(cache=>cache.match(request,options));
// ONE BUILD A PAGE (service-worker-5): a page whose navigation this cache answered is given this cache's files; a
// page the network answered waits for the network's, falling back to the cache only when it fails.
const fromThisCache=new Set<string>();
// EARLIER BUILDS ONLY, by the prefix build.mjs gives every one: other caches on the origin, such as the street network's
// downloads (`fieldwork-osm-v1`), are kept across releases (the independent review of 2026-12-02, service-worker-2).
const BUILDS='fieldwork-ts-';
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(BUILDS)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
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
 *  same build. What this does NOT settle is the navigation, which is still answered network-first: a page can still
 *  be given a newer build's `index.html` over this build's modules. Whether a build whose modules have changed should
 *  take over without being asked is the practitioner's decision, recorded in TODO item 19, and not made here.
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
    event.respondWith(cached(event.request)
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
