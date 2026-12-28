import {test,expect} from './fixtures.mjs';
import {readFileSync,existsSync} from 'node:fs';
import {collectPageErrors} from './page-errors.mjs';

/** OPENING THE DRAFT DRAWS IT, NOT NOTES BEHIND IT, AND NOT ONCE PER FIGURE (0.231, 2026-12-14). Found by WebKit's verify
 *  run on PR #51's merge: Draft as… timed out on its click, twice. Each map drawn for the write-up redrew Notes and the
 *  whole draft as it arrived: South London's draft was drawn 7 times and Notes behind it 5, 7.2 s on Chromium. Kept from
 *  draft-products.browser.mjs's opening:
 *  The practitioner: notes' text and images resizable, "so that polished charts, maps and graphs can be inserted side
 *  by side or "inserted" like in Word". On South London, opened from its repository so its write-up can be kept. */
test.use({serviceWorkers:'block'});
const REPO=new URL('../../example-1855-cholera-south-london/',import.meta.url);
const skip=existsSync(REPO)?false:'example-1855-cholera-south-london is not checked out beside this repository.';

test('opening the draft does not draw Notes again behind it, and draws the draft far fewer times than it has figures',async({page})=>{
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
  // NOTES SETTLED FIRST: its own figures drawn, and the redraw they ask for done.
  await expect(page.locator('#notes-view')).not.toContainText('Drawing the map',{timeout:120000});
  await page.waitForTimeout(300);
  await page.evaluate(()=>{window.__draws=0;window.__notes=0;
    new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.classList?.contains('publication-bar'))window.__draws++;}).observe(document.body,{childList:true,subtree:true});
    new MutationObserver(()=>window.__notes++).observe(document.querySelector('#notes-view'),{childList:true});});
  await page.locator('[data-publication-open="publication"]').click();
  await expect(page.locator('#publication-view')).toBeVisible();
  // EVERY MAP DRAWN: no "Drawing the map…" left.
  await expect(page.locator('#publication-view')).not.toContainText('Drawing the map',{timeout:120000});
  await page.waitForTimeout(500);
  const [draws,notes]=await page.evaluate(()=>[window.__draws,window.__notes]);
  expect(notes,'Notes is drawn when the draft closes, not behind it').toBe(0);
  expect(draws,'the draft was drawn 7 times').toBeLessThan(7);
  // CLOSED, Notes is drawn once.
  await page.locator('#publication-view [data-publication-back]').click();
  await expect.poll(()=>page.evaluate(()=>window.__notes)).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});
