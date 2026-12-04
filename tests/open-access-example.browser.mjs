import {test,expect} from './fixtures.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {collectPageErrors} from './page-errors.mjs';

/** THE OPEN-ACCESS EXAMPLE OPENS, RUNS AND MAPS (0.210, experiment 234): 25,634 works and the world's countries, since
 *  2026-12-04 Natural Earth's 242 at 1:50m (experiment 52), then 248 with France's overseas departments, Gibraltar and Kosovo, a 9.9 MB project, opened from the catalogue with its digest checked, run, and the countries joined by code. */
const REPO='example-2026-open-access-epi-journals';
const BUNDLE=new URL(`../../${REPO}/fieldwork-project.json.gz`,import.meta.url);
const ID='urn:fieldwork:example:open-access-epi-journals-2026';
test.use({serviceWorkers:'block'});
test('the open-access example opens from the catalogue, runs, and joins every author country, 197 of 248 units',async({page})=>{
  test.skip(!existsSync(BUNDLE),`${REPO} is not checked out beside this repository.`);
  test.setTimeout(600000);
  const errors=collectPageErrors(page);
  const bytes=readFileSync(BUNDLE);
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/example-2026-open-access/,route=>route.fulfill({status:200,body:bytes}));
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('[data-view="project"]').click();
  let t=Date.now();
  await page.locator(`[data-open-example="${ID}"]`).click();
  await expect(page.locator(`[data-example-status="${ID}"]`)).toContainText('digest matched',{timeout:300000});
  const opened=Date.now()-t;
  t=Date.now();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:300000});
  console.log(`opened in ${opened} ms, ran in ${Date.now()-t} ms`);
  await page.locator('[data-view="workflow"]').click();
  const join=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.type==='join_table_to_area').id);
  await page.locator(`.react-flow__node[data-id="${join}"]`).click();
  await expect(page.locator('#inspector-content .standard-result')).toContainText('197 of 248 units');
  // THE UNITS GO WITH THE OUTLINE (2026-12-01): opened, the example left 1 MB of local storage; most of it now stays free.
  const used=await page.evaluate(()=>Object.keys(localStorage).reduce((n,k)=>n+k.length+(localStorage.getItem(k)??'').length,0));
  expect(used,`${used} characters in local storage`).toBeLessThan(1_000_000);
  expect(errors).toEqual([]);
});
