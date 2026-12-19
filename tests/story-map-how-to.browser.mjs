import {test,expect} from './fixtures.mjs';
import {readFileSync,existsSync} from 'node:fs';
import {collectPageErrors} from './page-errors.mjs';

/** HOW TO MAKE A STORY MAP, FROM WHERE ONE IS MADE (the practitioner, 2026-12-15: "Do we have a step by step manual for
 *  how to create a story map?"; "Yes to 4"). The sea-level example writes towards a story map: its Notes offer the
 *  page, docs/surfaces/story-map.md, and it opens on the steps. */
test.use({serviceWorkers:'block'});
const SEA=new URL('../../example-2026-sea-level-rise-philippines/',import.meta.url);
const noSea=existsSync(SEA)?false:'example-2026-sea-level-rise-philippines is not checked out beside this repository.';
test('Notes of a project writing a story map open the steps for making one',async({page})=>{
  test.skip(!!noSea,noSea);test.setTimeout(120000);
  const errors=collectPageErrors(page);
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/example-2026-sea-level-rise-philippines\/[0-9a-f]{40}\//,route=>{
    const path=new URL(route.request().url()).pathname.split('/').slice(4).join('/');
    route.fulfill({status:200,body:readFileSync(new URL(path,SEA)),headers:{'access-control-allow-origin':'*'}});});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('[data-view="project"]').click();
  await page.locator('[data-open-example="urn:fieldwork:example:sea-level-rise-philippines"]').click();
  await expect(page.locator('[data-example-status="urn:fieldwork:example:sea-level-rise-philippines"]')).toContainText('digest matched',{timeout:30000});
  await page.locator('[data-view="notes"]').click();
  // IN THE STORY MAP'S TAB since experiment 258 (2026-12-15).
  await page.locator('#notes-tab-story-map').click();
  const howTo=page.getByRole('button',{name:'How to make a story map'});
  await expect(howTo).toBeVisible({timeout:20000});
  await howTo.click();
  const dialog=page.getByRole('dialog').filter({hasText:'Make the chapters'});
  await expect(dialog).toBeVisible();
  // THE CHAPTERS ARE WRITTEN IN A DIALOG since 0.234 item 5 (2026-12-18): the Inspector's Story map section says which
  // chapters the story takes from the step, and Story chapters… opens the form. This assertion read "In the Inspector,
  // tick In the story map" and was the fourth story-map test, the one that reads docs/surfaces/story-map.md rather
  // than driving the interface -- so updating the page and the other three left it behind, and the gate caught it.
  await expect(dialog).toContainText('Press Story chapters… and tick In the story map');
  await expect(dialog).toContainText('Press Apply');
  expect(errors).toEqual([]);
});
