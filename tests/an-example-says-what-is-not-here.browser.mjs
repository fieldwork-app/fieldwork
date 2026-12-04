import {test,expect} from './fixtures.mjs';
import {existsSync,readFileSync} from 'node:fs';

/** AN EXAMPLE OPENED WITHOUT ITS WINDOWS DOES NOT SAY IT OPENS OFFLINE (0.213's load baseline, 2026-12-03). Population
 *  models beside a census carried none of its six raster windows; it said "It is on this device now and opens offline",
 *  and the next run stopped at its first Raster input. It now carries them, fetched the first time a run needs them,
 *  and the open says so. */
test.use({serviceWorkers:'block'});
const REPO=new URL('../../example-population-models-census/',import.meta.url);
const ID='urn:fieldwork:example:population-models-census';

test('opening the census example says its windows come from it when a run needs them, and does not claim to open offline',async({page})=>{
  test.skip(!existsSync(new URL('fieldwork-project.json.gz',REPO)),'Needs the example repository beside this one.');
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/example-population-models-census/,route=>{
    const path=new URL(route.request().url()).pathname.split('/').slice(4).join('/');
    route.fulfill({status:200,body:readFileSync(new URL(path,REPO))});
  });
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('[data-view="project"]').click();
  await page.locator(`[data-open-example="${ID}"]`).click();
  const status=page.locator(`[data-example-status="${ID}"]`);
  await expect(status).toContainText('digest matched',{timeout:60000});
  await expect(status).toContainText('6 raster windows come from the example the first time a workflow needs them');
  await expect(status).not.toContainText('not on this device yet');
  await expect(page.locator('.toast')).not.toContainText('opens offline');
});
