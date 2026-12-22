import {test,expect} from './fixtures.mjs';
import {readFileSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {collectPageErrors} from './page-errors.mjs';

/** THE CHARTS EXAMPLE OPENS AS A PROJECT (TODO item 13). The practitioner, 2026-12-16: "after loading it does not load as
 *  a project so when I click on notes there is no link to see the draft gallery. This is a regression." And again,
 *  2026-12-19: it "shows up as workflows with No project". Its 51 workflows were over a cap of 50 that refused the stored
 *  project on every read, silently, so the import reported success and the project vanished. Served from the example
 *  checked out beside this repository, at the commit the catalogue pins. */
test.use({serviceWorkers:'block'});
const REPO=new URL('../../example-charts/',import.meta.url);
const skip=existsSync(REPO)?false:'example-charts is not checked out beside this repository.';
/** As many as the example holds, read from it: written as 51, it went stale when the gallery gained its two donut
 *  figures (53 since example-charts e975263). */
const COUNT=skip?0:JSON.parse(gunzipSync(readFileSync(new URL('fieldwork-project.json.gz',REPO))).toString()).workflows.length;

test('the charts example opens in its own project, all its workflows in it, with its Gallery tab',async({page})=>{
  test.skip(!!skip,skip);test.setTimeout(180000);
  const errors=collectPageErrors(page);
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/example-charts\/[0-9a-f]{40}\//,route=>{
    const path=new URL(route.request().url()).pathname.split('/').slice(4).join('/');
    route.fulfill({status:200,body:readFileSync(new URL(path,REPO)),headers:{'access-control-allow-origin':'*'}});});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="project"]').click();
  const id='urn:fieldwork:example:charts-from-the-worked-examples';
  await page.locator(`[data-open-example="${id}"]`).click();
  await expect(page.locator(`[data-example-status="${id}"]`)).toContainText('digest matched',{timeout:120000});
  await expect(page.locator('#project-select')).toHaveValue('vega-lite-s-gallery-from-the-worked-examples');
  await expect(page.locator('#project-select option:checked')).toContainText(`${COUNT} workflows`);
  await expect(page.locator('#project-view-title')).toHaveText('Vega-Lite\u2019s gallery, from the worked examples');
  await page.locator('[data-view="notes"]').click();
  await expect(page.locator('#notes-view [data-notes-tab]')).toHaveText(['Notes','Plan','Gallery']);
  await page.locator('#notes-view [data-notes-tab="gallery"]').click();
  await expect(page.locator('#notes-view [data-notes-panel="gallery"] .pub-kicker')).toHaveText('Gallery');
  expect(errors).toEqual([]);
});

test('a stored project that cannot be read is said, and survives another project being made',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');
  await page.evaluate(()=>{localStorage.clear();
    localStorage.setItem('fieldwork-projects-v1',JSON.stringify([{schema:'fieldwork/project/9',id:'unread',name:'From a later version',subject:'s',workflows:['unread/w1']}]));});
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="project"]').click();
  await expect(page.locator('#project-unreadable')).toContainText('From a later version');
  await page.locator('#new-project').click();
  await page.locator('#project-name-input').fill('A new one');
  await page.locator('#project-create').click();
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-projects-v1')).map(p=>p.id));
  expect(stored).toContain('unread');
  expect(stored.length).toBe(2);
  expect(errors).toEqual([]);
});
