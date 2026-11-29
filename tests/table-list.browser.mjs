import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** A CSV WITH NO NUMBER COLUMN (2026-11-29). A table of search terms is concept and term, both key columns, and Tabular
 *  data refused it with "Choose at least one column holding a value." Not every CSV has numbers: it is read as a list. */
const csv='concept,term\ndisease,Ebola\ndisease,Ebola virus disease\nreservoir,bats\nreservoir,fruit bats\nexposure,mining\n';

test('a CSV of text columns only is imported as a list, and kept by the step',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await page.locator('[data-add="table_input"]').click();
  await page.locator('#configure-step').click();
  await expect(page.locator('#table-dialog')).toBeVisible();
  await page.locator('#table-file').setInputFiles({name:'literature-terms.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});
  for(const key of ['concept','term'])await page.locator(`#table-keys input[value="${key}"]`).check();
  await expect(page.locator('#table-error')).toBeHidden();
  // A list melts nothing: no column of variable names or of values to name.
  await expect(page.locator('#table-wide-names')).toBeHidden();
  await expect(page.locator('#table-status')).toContainText('5 rows, read as a list');
  await expect(page.locator('#table-reconcile')).toContainText('read as a list');
  await expect(page.locator('#table-save')).toBeEnabled();
  await page.locator('#table-save').click();
  await expect(page.locator('#table-dialog')).toBeHidden();
  await expect(page.locator('.inspector .standard-sentence')).toHaveText('Reads literature-terms.csv, a list: one row per concept and term.');
  expect(errors).toEqual([]);
});
