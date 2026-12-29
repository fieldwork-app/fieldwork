import {test,expect} from './fixtures.mjs';
import {readFileSync,existsSync} from 'node:fs';
import {collectPageErrors} from './page-errors.mjs';

/** A DRAFT DOES NOT INLINE THE SCAN (0.218). Opening Draft on South London took 2 to 3 s on a laptop and past 15 s on
 *  Verify on WebKit (draft-products, 2 of 3 runs): Figures 3 and 5 carried the high-resolution scan of Snow's Map 2 as
 *  base64 text, 61 MB each and twice over, and the page parsed 124 MB of HTML on every open and every redraw. The scan
 *  stays at full resolution (it is there to be read when zoomed); the draft shows it from one object URL instead. */
test.use({serviceWorkers:'block'});
const REPO=new URL('../../example-1855-cholera-south-london/',import.meta.url);
const skip=existsSync(REPO)?false:'example-1855-cholera-south-london is not checked out beside this repository.';

test('a draft shows each embedded picture from an object URL, not as text in the page',async({page})=>{
  test.skip(!!skip,skip);test.setTimeout(400000);
  const errors=collectPageErrors(page);
  await page.setViewportSize({width:1300,height:1600});
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/example-1855-cholera-south-london\/[0-9a-f]{40}\//,route=>{
    const path=new URL(route.request().url()).pathname.split('/').slice(4).join('/');
    route.fulfill({status:200,body:readFileSync(new URL(path,REPO)),headers:{'access-control-allow-origin':'*'}});});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('[data-view="project"]').click();
  await page.locator('[data-open-example="urn:fieldwork:example:south-london-1854"]').click();
  await expect(page.locator('[data-example-status="urn:fieldwork:example:south-london-1854"]')).toContainText('digest matched',{timeout:30000});
  await page.locator('[data-view="notes"]').click();
  const pending=page.locator('[data-run-pending]');
  if(await pending.count()){await pending.click();await expect(page.locator('.toast').last()).toContainText('ran',{timeout:300000});}
  await page.locator('[data-view="notes"]').click();
  await page.locator('[data-publication-open="publication"]').click();
  const view=page.locator('#publication-view');
  await expect(view.locator('.publication-page')).toBeVisible();
  const seen=await view.evaluate(v=>({inline:(v.innerHTML.match(/data:image\//g)||[]).length,
    objects:[...v.querySelectorAll('image,img')].map(i=>i.getAttribute('href')??i.getAttribute('src')??'').filter(h=>h.startsWith('blob:')).length,
    bytes:v.innerHTML.length}));
  expect(seen.inline,'no picture held as text in the page').toBe(0);
  expect(seen.objects,'the pictures are still there, from object URLs').toBeGreaterThan(0);
  // THE SAME PICTURE, ONE OBJECT URL: a redraw (Draft as another kind) reuses it rather than making another.
  const before=await view.evaluate(v=>[...new Set([...v.querySelectorAll('image')].map(i=>i.getAttribute('href')))].sort());
  await view.locator('[data-publication-kind]').selectOption('sitrep-who');
  await view.locator('[data-publication-kind]').selectOption('publication');
  const after=await view.evaluate(v=>[...new Set([...v.querySelectorAll('image')].map(i=>i.getAttribute('href')))].sort());
  expect(after).toEqual(before);
  expect(errors).toEqual([]);
});

/* THE NOTES TAB, TOO (review of PR #24, 2026-12-07). Once the run finished, the Notes tab drew Snow's Map 2 as base64
 * text, and on Verify on WebKit the next click waited past 15 s (outline, write-up-is-the-projects, draft-products and
 * this file, on every run). */
test('the Notes tab shows each embedded picture from an object URL, not as text in the page',async({page})=>{
  test.skip(!!skip,skip);test.setTimeout(400000);
  const errors=collectPageErrors(page);
  await page.setViewportSize({width:1300,height:1600});
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/example-1855-cholera-south-london\/[0-9a-f]{40}\//,route=>{
    const path=new URL(route.request().url()).pathname.split('/').slice(4).join('/');
    route.fulfill({status:200,body:readFileSync(new URL(path,REPO)),headers:{'access-control-allow-origin':'*'}});});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('[data-view="project"]').click();
  await page.locator('[data-open-example="urn:fieldwork:example:south-london-1854"]').click();
  await expect(page.locator('[data-example-status="urn:fieldwork:example:south-london-1854"]')).toContainText('digest matched',{timeout:30000});
  await page.locator('[data-view="notes"]').click();
  const pending=page.locator('[data-run-pending]');
  if(await pending.count()){await pending.click();await expect(page.locator('.toast').last()).toContainText('ran',{timeout:300000});}
  await page.locator('[data-view="notes"]').click();
  const view=page.locator('#notes-view');
  await expect(view.locator('svg image').first()).toBeAttached({timeout:60000});
  const seen=await view.evaluate(v=>({inline:(v.innerHTML.match(/data:image\//g)||[]).length,
    objects:[...v.querySelectorAll('image,img')].map(i=>i.getAttribute('href')??i.getAttribute('src')??'').filter(h=>h.startsWith('blob:')).length}));
  expect(seen.inline,'no picture held as text in the page').toBe(0);
  expect(seen.objects,'the pictures are still there, from object URLs').toBeGreaterThan(0);
  // CLOSING THE DRAFT DOES NOT TAKE THEM FROM THE NOTES TAB.
  await page.locator('[data-publication-open="publication"]').click();
  await expect(page.locator('#publication-view .publication-page')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#publication-view')).toBeHidden();
  const live=await view.evaluate(async v=>{const hrefs=[...new Set([...v.querySelectorAll('image')].map(i=>i.getAttribute('href')??'').filter(h=>h.startsWith('blob:')))];
    return (await Promise.all(hrefs.map(h=>fetch(h).then(r=>r.ok,()=>false)))).every(Boolean);});
  expect(live,'every picture on the Notes tab still loads').toBe(true);
  expect(errors).toEqual([]);
});
