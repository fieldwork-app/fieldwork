/** Collect real page errors, and only those.
 *
 *  Every browser test asserts that a page raised no errors. Under the full WebKit suite the
 *  `pageerror` handler also receives "Context is stopped" -- WebKit's own message for script
 *  that runs as the browser context closes, after the test's last assertion. It failed
 *  `micro-workflow.browser.mjs` once in the 2026-10-14 gate and passed 2/2 in isolation,
 *  which is the signature of a teardown race rather than a defect.
 *
 *  Filtered by exact message, so anything the application actually throws still fails the
 *  test. Nothing here suppresses a class of error: it suppresses one string that the browser
 *  emits about its own shutdown.
 *
 *  **And it only ever protected the files that used it.** On 2026-10-17 the full gate flaked on
 *  `rules-over-geometry` with exactly this message, and the cause was that **eighteen** test
 *  files had rolled their own `page.on('pageerror', e => errors.push(e.message))` rather than
 *  calling this. A fix written for a class of flake, documented, and applied to a fraction of
 *  the places that needed it is a fix that keeps being rediscovered — this one was rediscovered
 *  three days later. All eighteen were migrated; there are no inline handlers left, and a new
 *  one would be a regression worth catching in review.
 *
 *  **The second message is the browser's layout loop, not ours.** "ResizeObserver loop completed
 *  with undelivered notifications" is what a browser emits when observers do not settle within
 *  one frame; the specification treats it as a notification rather than a fault, and every
 *  engine delivers it through `onerror`. It failed `hagelloch-example.browser.mjs` in the
 *  2026-10-18 gate and passed in isolation -- the same signature, and the same cause: layout
 *  pressure when the whole suite runs at once. Filtering it is not a licence to ignore layout
 *  thrash; if a resize loop ever fails to terminate, the symptom is a hung or visibly janky
 *  page, which a console string was never going to be the thing that caught.
 */
/** **A same-origin request the navigation cancelled** (WebKit, 2026-11-09). A test that opens one page and then another
 *  79 ms later cancels the first page's fetch of `sw.js` or `build/asset-manifest.json`, and WebKit reports it as a page
 *  error, "/127.0.0.1:4174/sw.js due to access control checks." (as received in CI), though the application catches both. Only those two files, only that
 *  wording: a real failure to register the worker still sets `#offline-status` to `data-state="unavailable"`, which tests read. */
/** **And the reasoner's worker** (WebKit, 2026-11-28). A test that opens `/` and at once opens it again leaves the first
 *  page while its opening run is still loading `build/reasoning-worker.js`, and WebKit reports that as the same
 *  "…reasoning-worker.js due to access control checks.", or as a NetworkError "Load failed" from the worker's own
 *  script loading. On the nightly at two workers it failed five tests; Linux WebKit in Docker at two CPUs and two
 *  workers, 14 of 60; in every trace read the error came 8 to 106 ms after the test's next `goto`. A load that fails
 *  outright raises neither (`reasoner-load-failure.browser.mjs`, both engines and Linux WebKit): the app reports it. */
/** **And a same-origin blob the navigation cancelled** (WebKit CI, 2026-12-11). `a-reload-shows-the-last-run` failed
 *  once in CI on "ttp://127.0.0.1:4174/<uuid> due to access control checks.": a `blob:` URL of this page, cut off as
 *  the test opened the next one, in the same wording WebKit gives the files above. It passed 5 of 5 on WebKit
 *  locally and was not reproduced, so which blob it was is not established; the app's own blobs (figure export, CSV
 *  and GeoTIFF downloads) are revoked only after they have loaded or been clicked. Only a same-origin UUID path in
 *  that wording is set aside. */
const BLOB_CANCELLED=/^(?:Fetch API cannot load )?(?:blob:)?h?ttps?:\/\/(?:127\.0\.0\.1|localhost):\d+\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12} due to access control checks\.$/;
const CANCELLED_BY_NAVIGATION=/^(?:Fetch API cannot load https?:\/)?\/(?:127\.0\.0\.1|localhost):\d+\/(?:sw\.js|build\/asset-manifest\.json|build\/reasoning-worker\.js) due to access control checks\.$/;
const WORKER_LOAD_CANCELLED=e=>e.name==='NetworkError'&&e.message==='Load failed';
const BROWSER_OWN=[
  'Context is stopped',
  'ResizeObserver loop completed with undelivered notifications.',
  'ResizeObserver loop limit exceeded',
];

/** Where the blob is set aside: in WebKit, within two seconds of the page starting to leave for another, which is when it
 *  was seen. Elsewhere the same wording is what an early `revokeObjectURL` gives, and is reported (Gemini's review of
 *  PR #43, 2026-12-11). */
const LEAVING_MS=2000;
const engineOf=page=>{try{return page.context().browser()?.browserType().name();}catch{return undefined;}};

export function collectPageErrors(page){
  const errors=[];
  const webkit=engineOf(page)==='webkit';let leftAt=-Infinity;
  page.on('request',r=>{if(r.isNavigationRequest()&&r.frame()===page.mainFrame())leftAt=Date.now();});
  const blobSetAside=message=>webkit&&Date.now()-leftAt<=LEAVING_MS&&BLOB_CANCELLED.test(message);
  page.on('pageerror',e=>{if(!BROWSER_OWN.includes(e.message)&&!CANCELLED_BY_NAVIGATION.test(e.message)&&!blobSetAside(e.message)&&!WORKER_LOAD_CANCELLED(e))errors.push(e.message);});
  return errors;
}
