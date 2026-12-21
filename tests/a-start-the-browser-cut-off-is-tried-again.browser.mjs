import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** A MODULE SCRIPT FAILS AS A WHOLE. `build/app.js` imports its chunks, and one of them failing to arrive means none
 *  of the application runs: the markup is drawn, nothing is bound, and the page sits there with no error, no notice
 *  and nothing to press. Met in the gate as `a-reload-shows-the-last-run`, where the page replaced by
 *  `?forget-datasets` had every one of its imports failed at once with ERR_ABORTED, none of them reaching the network
 *  (Chromium, under the service worker, about 40% of runs). A load cut off that way is recovered by asking again.
 *
 *  The service worker is blocked here so that the chunk is refused by this test and not by a cache, and so the two
 *  cases are the browser's own: one chunk cut off once, and one cut off every time. */
test.use({serviceWorkers:'block'});

/** The chunk is refused on the first start only: the reload finds it and the application comes up. */
test('a chunk the browser cut off is asked for again, and the application starts',async({page})=>{
  const errors=collectPageErrors(page);
  const navigations=[];
  page.on('framenavigated',frame=>{if(frame===page.mainFrame())navigations.push(frame.url());});
  let refused=0;
  await page.route('**/build/chunks/*.js',async route=>{
    if(refused===0){refused++;await route.abort('aborted');return;}
    await route.continue();
  });
  await page.goto('/');
  // Without the recovery this never arrives: the first start is dead and nothing asks again.
  await page.waitForSelector('html[data-ready]',{timeout:45000});
  expect(refused).toBe(1);
  // It took a second start, not the first: the page asked again rather than carrying on half-loaded.
  expect(navigations.length).toBeGreaterThan(1);
  await expect(page.locator('#start-failed')).toHaveCount(0);
  expect(errors).toEqual([]);
});

/** Refused every time: one retry, then said in words, because a page that stays blank tells the practitioner nothing. */
test('a chunk cut off every time is reported in words, after one retry',async({page})=>{
  const errors=collectPageErrors(page);
  let refused=0;
  await page.route('**/build/chunks/*.js',async route=>{refused++;await route.abort('aborted');});
  await page.goto('/');
  const said=page.locator('#start-failed');
  await expect(said).toBeVisible({timeout:45000});
  await expect(said).toContainText('could not finish loading');
  await expect(said).toContainText('Reload this page to try again');
  // Read by a practitioner who cannot read fine print: large enough, and announced.
  expect(await said.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(14);
  expect(await said.getAttribute('role')).toBe('alert');
  // One retry, and no more: the page does not reload itself in a loop.
  await page.waitForTimeout(3000);
  await expect(said).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.dataset.ready??null)).toBe(null);
  expect(errors).toEqual([]);
});
