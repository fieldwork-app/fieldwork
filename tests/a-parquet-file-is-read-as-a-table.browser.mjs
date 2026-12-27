import {test,expect} from './fixtures.mjs';
import {readFileSync} from 'node:fs';
import {collectPageErrors} from './page-errors.mjs';

/** A PARQUET FILE, AND A CSV SEPARATED BY SEMICOLONS, IMPORTED IN TABULAR DATA (ds-3, 0.237). The Parquet file is the
 *  unit test's (tests/fixtures/make-parquet-table.py): five made-up rows over three row groups; the CSV is written here,
 *  as a spreadsheet set for French saves one. Each is read in its columns, and the dialog says how. */
const parquet=readFileSync(new URL('./fixtures/parquet-table-snappy.parquet',import.meta.url));

const openTable=async page=>{
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await page.locator('[data-add="table_input"]').click();
  await page.locator('#configure-step').click();
  await expect(page.locator('#table-dialog')).toBeVisible();
};

test('a Parquet file is read in its columns, each cell as the file holds it',async({page})=>{
  const errors=collectPageErrors(page);
  await openTable(page);
  await expect(page.locator('#table-file')).toHaveAttribute('accept',/\.parquet/);
  await page.locator('#table-file').setInputFiles({name:'line-list.parquet',mimeType:'application/vnd.apache.parquet',buffer:parquet});
  await expect(page.locator('#table-workbook')).toContainText('Parquet file: 5 rows of 10 columns, in 3 row groups.');
  await expect(page.locator('#table-workbook')).toContainText('tags holds lists or groups of values, written as JSON.');
  for(const column of ['id','name','onset','seen','dose','tags'])
    await expect(page.locator(`#table-keys input[value="${column}"]`)).toHaveCount(1);
  // BEFORE: the file's own cells, as text.
  const before=page.locator('#table-check');
  for(const cell of ['Bénédicte','2024-02-29','2024-01-01T08:15:30.250Z','0.10','9007199254740993'])
    await expect(before.getByText(cell,{exact:true}).first()).toBeVisible();
  await page.locator('#table-dialog #config-apply').click();
  await expect(page.locator('#table-dialog')).toBeHidden();
  expect(errors).toEqual([]);
});

test('a CSV separated by semicolons is read in its columns, and the dialog says so',async({page})=>{
  const errors=collectPageErrors(page);
  await openTable(page);
  await page.locator('#table-file').setInputFiles({name:'cas.csv',mimeType:'text/csv',
    buffer:Buffer.from('district;cases;note\nNord;3;"a;b"\nSud;4;\n')});
  await expect(page.locator('#table-workbook')).toContainText('Semicolon separated');
  for(const column of ['district','cases','note'])
    await expect(page.locator(`#table-keys input[value="${column}"], #table-values input[value="${column}"]`).first()).toHaveCount(1);
  await expect(page.locator('#table-check').getByText('a;b',{exact:true}).first()).toBeVisible();
  expect(errors).toEqual([]);
});
