import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';
import {pressRun} from './run-opened.mjs';

/** A REASONER THAT DID NOT LOAD IS HANDLED, NOT THROWN (2026-11-28). The app catches a failed load of
 *  `build/reasoning-worker.js` and says so, but did not mark the error handled, so WebKit also raised it as an uncaught
 *  page error: "…reasoning-worker.js due to access control checks." or "Load failed". On the WebKit nightly at two
 *  workers it failed five tests that navigated away while the first page was still loading the reasoner, and Linux
 *  WebKit in Docker at two CPUs reproduced it 14 times in 60. Here the load is refused outright. */
test.use({serviceWorkers:'block'});

test('a reasoner that cannot be loaded is reported by the app and raises no page error',async({page})=>{
  await page.route(/\/build\/reasoning-worker\.js/,route=>route.abort());
  const errors=collectPageErrors(page);
  const logged=[];page.on('console',m=>{if(m.type()==='error')logged.push(m.text());});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=snow-isochrone');
  // The reasoner is loaded when a run needs it, and nothing runs until Run is pressed (2026-12-03).
  await pressRun(page);
  await expect.poll(()=>logged.some(t=>/The reasoner did not load/.test(t)),{timeout:45000}).toBe(true);
  expect(errors).toEqual([]);
  // NOT A FILE (the practitioner, 2026-11-28: "We need to fix the 'too large' message"). The notice said "A file could
  // not be read. It may be too large for this browser tab." about a reasoner that never loaded. The wording left to the
  // agent: "Just add the most relevant message in plain language."
  const notice=page.locator('.toast').last();
  await expect(notice).toContainText('stopped the workflow');
  await expect(notice).not.toContainText(/file|too large/i);
  await expect(notice).toContainText('The reasoner did not load. Reload the page and run the workflow again.');
});
