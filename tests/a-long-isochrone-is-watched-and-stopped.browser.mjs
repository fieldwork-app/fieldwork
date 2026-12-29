/** A LONG ISOCHRONE IN A RUN SAYS HOW FAR IT HAS GOT, AND STOP ENDS IT (0.238 item 13, 2026-12-29; the practitioner:
 *  "Yes" to removing its 10 sites and 45 s for the whole run). A stand-in worker loads, reports 3 of 40 sites and never
 *  finishes, as a long run looks from the page. */
import {test,expect} from './fixtures.mjs';
import {pressRun} from './run-opened.mjs';
test.use({serviceWorkers:'block'});

test('a long isochrone shows its sites done, and Stop ends it without keeping anything',async({page})=>{
  await page.route('**/build/catchment-worker.js',route=>route.fulfill({contentType:'text/javascript',
    body:"self.postMessage({loaded:true});self.onmessage=()=>{self.postMessage({alive:true});self.postMessage({alive:true,done:3,total:40});};"}));
  await page.goto('/?example=snow-isochrone');
  await pressRun(page);
  const panel=page.locator('#run-progress');
  await expect(panel).toContainText('sites: 3 of 40',{timeout:60000});
  await expect(page.locator('#workflow-state')).toContainText('Running · 3 of 40 sites');
  await panel.getByRole('button',{name:'Stop'}).click();
  await expect(page.locator('#workflow-state')).toContainText(/Run failed|stopped/,{timeout:30000});
  await expect(page.locator('#toast')).toContainText('was stopped after 3 of 40 sites. Nothing it computed was kept.');
});
