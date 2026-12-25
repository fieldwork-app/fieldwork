import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** THE WORLD'S COUNTRIES AS A TABLE (2026-12-08). The practitioner: *"a country name spell checker and ISO 2 and ISO 3
 *  country code mapper"*. Tabular data's Countries tab reads Fieldwork's own country table: one row for each name a
 *  source gives a country, with its ISO 3166-1 alpha-3 and alpha-2 codes, so a column of names can be related to it,
 *  allowing for spelling, and given its codes. Nothing is fetched. */
test.use({serviceWorkers:'block'});

test('the Countries tab reads one row per name, with each country\'s two codes and who names it so',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('#node-library [data-add="table_input"]').click();
  await page.locator('#configure-step').click();
  await page.locator('#table-tab-countries').click();
  await page.locator('#table-countries-use').click();
  await expect(page.locator('#table-keys')).toContainText('iso3');
  for(const c of ['name','iso3','iso2','named_by'])await page.locator(`#table-keys input[value="${c}"]`).check();
  await expect(page.locator('#table-after')).toContainText('Ivory Coast');
  await page.locator('#table-dialog #config-apply').click();
  await expect(page.locator('#table-dialog')).toBeHidden();
  const params=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.type==='table_input').params);
  expect(params.keys).toEqual(['name','iso3','iso2','named_by']);
  expect(params.provenance.source).toContain('UN M49');
  expect(errors).toEqual([]);
});
