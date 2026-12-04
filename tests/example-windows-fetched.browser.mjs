import {test,expect} from './fixtures.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {collectPageErrors} from './page-errors.mjs';

/** THE WINDOWS GO IN THE EXAMPLE (the practitioner, 2026-12-03: "include the windows in the example", fetched "When a
 *  workflow first needs them"). Rwanda's workflow runs with no download on the machine: its three windows come from the
 *  example's windows/ at the first run, checked, and kept; after a reload it runs again and fetches none. Experiment 209. */
test.use({serviceWorkers:'block'});
const REPO=new URL('../../example-population-models-census/',import.meta.url);
const ID='urn:fieldwork:example:population-models-census';

test('Rwanda’s workflow runs with its windows fetched from the example, and runs again without fetching them',async({page})=>{
  test.skip(!existsSync(new URL('windows',REPO)),'Needs the example repository, with its windows, beside this one.');
  test.setTimeout(600_000);
  const errors=collectPageErrors(page),fetched=[];
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/example-population-models-census/,route=>{
    const path=new URL(route.request().url()).pathname.split('/').slice(4).join('/');
    if(path.startsWith('windows/'))fetched.push(path);
    route.fulfill({status:200,body:readFileSync(new URL(path,REPO))});
  });
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('[data-view="project"]').click();
  await page.locator(`[data-open-example="${ID}"]`).click();
  await expect(page.locator(`[data-example-status="${ID}"]`)).toContainText('digest matched',{timeout:60000});
  expect(fetched).toEqual([]);
  const value=await page.locator('#workflow-select option').filter({hasText:'Rwanda'}).getAttribute('value');
  await page.locator('#workflow-select').selectOption(value);
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="worldpop"]').click();
  await expect(page.locator('[data-raster-not-here]')).toContainText('it comes from the example the first time a run needs it',{timeout:30000});
  const run=async()=>{
    await page.locator('#run-button').click();
    await expect(page.locator('#workflow-state')).toContainText(/Run complete|Run failed/,{timeout:300000});
    if((await page.locator('#workflow-state').innerText()).includes('failed'))console.log('FAILED:',(await page.locator('.toast').allInnerTexts()).join(' | '));
    await expect(page.locator('#workflow-state')).toContainText('Run complete');
    await page.locator('[data-view="results"]').click();
    await page.getByRole('tab',{name:'Shares by district and source'}).click();
    await page.locator('#result-search').fill('Gasabo');
    const rows=await page.locator('#data-table-view tbody tr').evaluateAll(trs=>trs.map(tr=>[...tr.children].map(td=>td.textContent.trim())));
    // Gasabo: 6.6 % of the census, and of WorldPop's and GRID3's, by construction.
    expect(rows.filter(r=>r[0]!=='GHS-POP 2025').map(r=>r.at(-1))).toEqual(['6.6','6.6','6.6']);
    await page.locator('#result-search').fill('');
  };
  await run();
  expect(fetched.length).toBe(3);
  await page.reload();
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="worldpop"]').click();
  await expect(page.locator('#inspector-content')).toBeVisible();
  await expect(page.locator('[data-raster-not-here]')).toHaveCount(0);
  await page.locator('[data-view="workflow"]').click();
  await run();
  expect(fetched.length).toBe(3);
  expect(errors).toEqual([]);
});
