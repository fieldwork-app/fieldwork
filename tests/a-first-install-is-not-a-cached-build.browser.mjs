import {test,expect,freshContext} from './fixtures.mjs';

/** A FIRST INSTALL IS NOT A TAKEOVER, so it must not say the page is behind (0.234 item 19, found by the gate of
 *  2026-12-18).
 *
 *  Policy B makes a changed build take over at once, and the page learns of a takeover from `controllerchange`. On a
 *  FIRST install there is no controller at all: the page loads uncontrolled, the worker installs, activates and
 *  claims, and `controllerchange` fires for that. Reading it as a takeover made a perfectly current page say
 *  `v… · cached build` in the header and raise "You are looking at an earlier build of v…; a newer one is installed."
 *
 *  It was `tests/pushpin-save.browser.mjs` that caught it, and only its first case of five: that is the one which
 *  waits for the worker, goes offline and reloads, so it is the only one whose timing put the spurious toast where an
 *  assertion on `#toast` could read it —
 *  `Received string: "You are looking at an earlier build of v0.234.0; a newer one is installed."` against an expected
 *  "Input edits saved". The cost of the proxy being wrong is a false alarm about the practitioner's own work, which is
 *  worse than saying nothing, so it is held here directly rather than left to a test about pushpins.
 *
 *  A CONTEXT OF ITS OWN, because the point is a device that has never held this application: the `page` fixture's
 *  context may already have a worker from an earlier test in the file. */
test('a first install does not tell the practitioner they are looking at an earlier build',async({browser,baseURL})=>{
  const context=await freshContext(browser);
  const page=await context.newPage();
  await page.goto(baseURL);
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  // THE CLAIM IS THE MOMENT UNDER TEST. Waiting for the worker to control the page is what makes this a test of the
  // first install rather than of a page with no worker at all; `#offline-status` is marked once the precache is
  // readable, which is after `clients.claim()`.
  await expect(page.locator('#offline-status')).toHaveAttribute('data-state','ready',{timeout:60000});
  await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller),{timeout:30000}).toBe(true);
  // Both surfaces the notice uses: the header, which stays until it is acted on, and the toast, which does not.
  await expect(page.locator('#app-version')).not.toHaveClass(/stale/);
  await expect(page.locator('#app-version')).not.toContainText('cached');
  await expect(page.locator('#toast')).not.toContainText('earlier build');
  await context.close();
});
