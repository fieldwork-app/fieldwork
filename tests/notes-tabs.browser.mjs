import {test,expect} from './fixtures.mjs';
import {readFileSync,existsSync} from 'node:fs';
import {collectPageErrors} from './page-errors.mjs';

/** NOTES IN TABS (experiment 258; the practitioner, 2026-12-15: "Agree with Notes suggestions"): the notes, the plan, and
 *  one tab for each target, each target's tab with its own outline and audit. On the sea-level example, which writes
 *  towards a publication and a story map. */
test.use({serviceWorkers:'block'});
const SEA=new URL('../../example-2026-sea-level-rise-philippines/',import.meta.url);
const noSea=existsSync(SEA)?false:'example-2026-sea-level-rise-philippines is not checked out beside this repository.';
test('Notes opens on the notes, with the plan and a tab for each target, each holding its own outline and audit',async({page})=>{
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
  const view=page.locator('#notes-view'),tabs=view.getByRole('tablist',{name:'Notes'}).getByRole('tab');
  await expect(tabs).toHaveText(['Notes','Plan','Publication','Story map'],{timeout:20000});
  // OPENS ON THE NOTES, where writing happens: the plan and the outline are not on it.
  await expect(tabs.first()).toHaveAttribute('aria-selected','true');
  const shown=view.locator('[role="tabpanel"]:not([hidden])');
  await expect(shown).toHaveCount(1);
  await expect(shown.locator('[data-drop="Methods"]')).toHaveCount(1);
  await expect(shown.locator('.notes-plan, .notes-outline, .notes-audit')).toHaveCount(0);
  // THE PLAN, shared by the targets.
  await tabs.nth(1).click();
  await expect(shown.locator('.notes-plan')).toHaveCount(1);
  // A TARGET'S OWN OUTLINE AND AUDIT, and not another's.
  await tabs.nth(2).click();
  await expect(shown.locator('.notes-outline .outline-coverage li')).toHaveText([/^Publication:/]);
  await expect(shown.locator('.notes-audit')).toHaveAttribute('data-audit-target','publication');
  // NOT THE PARTS TWICE (the practitioner, 2026-12-15, of the outline and the audit: "it may look like repetition
  // indeed"): the outline lists the parts, and the audit's one fact more, a written part's length against what is
  // asked, is on the outline's row.
  await expect(shown.locator('.notes-audit .audit-slots')).toHaveCount(0);
  await expect(shown.locator('.notes-audit .audit-summary')).toHaveCount(1);
  await expect(shown.locator('.notes-outline .outline-fit').first()).toHaveText(/\d+ (words|sentences?), (shorter than asked|within the length|longer than asked)/);
  await expect(shown.getByRole('button',{name:'How to make a story map'})).toHaveCount(0);
  await tabs.nth(3).click();
  await expect(shown.locator('.notes-outline .outline-coverage li')).toHaveText([/^Story map:/]);
  await expect(shown.locator('.notes-audit')).toHaveAttribute('data-audit-target','story-map');
  await expect(shown.getByRole('button',{name:'How to make a story map'})).toBeVisible();
  // THE AUDIT IS IN ITS TAB, not behind a button in the top bar.
  await expect(view.locator('[data-notes-audit]')).toHaveCount(0);
  // KEPT WHILE THE PROJECT IS OPEN: away to the canvas and back, the story map's tab is still the one shown.
  await page.locator('[data-view="workflow"]').click();
  await page.locator('[data-view="notes"]').click();
  await expect(tabs.nth(3)).toHaveAttribute('aria-selected','true');
  // THE DRAFT OPENS FROM ANY TAB.
  await expect(view.locator('[data-publication-open="story-map"]')).toBeVisible();
  expect(errors).toEqual([]);
});
