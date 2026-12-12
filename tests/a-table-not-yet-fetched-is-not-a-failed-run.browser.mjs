import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** A TABLE NOT YET FETCHED IS NOT A FAILED RUN (0.228, found timing the worked examples, 2026-12-12). On a device that has
 *  not fetched it, five examples' tables are not yet here: Sierra Leone, Brazil, the rulesets, NYC and London's ozone.
 *  Run workflow said "Run failed" and a failure message, where nothing failed: the step waits for the learner to choose
 *  Fetch the table. A map image not yet placed already said so (2026-11-28); every wait `waitsFor` knows is said the
 *  same way, the one Run workflows in Notes reports, and the step is offered. Run makes no request for the table. */
test.use({serviceWorkers:'block'});

test('Run on a fetched table not yet here says what it waits for, and is not a failure',async({page})=>{
  const errors=collectPageErrors(page);
  // The example's project comes from its repository; the table, under data/, is not to be fetched by Run.
  let tableFetched=0;
  await page.route(/raw\.githubusercontent\.com\/.*\/data\/|zenodo\.org/,route=>{tableFetched++;route.abort('failed');});
  await page.route(/tile\.openstreetmap\.org|basemaps\.cartocdn\.com/,route=>route.abort('failed'));
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=sierra-leone-measles');
  await page.waitForSelector('html[data-ready]',{state:'attached'});
  await expect(page.locator('#toast')).toContainText('opened',{timeout:30000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toHaveText('Not ready to run',{timeout:20000});
  const toast=page.locator('#toast');
  await expect(toast).toContainText('Fetch the table');
  await expect(toast).not.toHaveClass(/failure/);
  await toast.getByRole('button',{name:'Show the step'}).click();
  await expect(page.locator('#inspector-content #table-fetch-remote')).toHaveText('Fetch the table');
  expect(tableFetched).toBe(0);
  expect(errors).toEqual([]);
});
