import {test,expect} from './fixtures.mjs';
import {readFileSync} from 'node:fs';
import {collectPageErrors} from './page-errors.mjs';

/** EDIT RECORDS…, OUT OF DATA QUALITY, WITH RECORDS ADDED AND REMOVED (experiment 214; the practitioner, 2026-11-29: "is
 *  there a way to add rows to the table and export the updated table as CSV to persist the changes in a new CSV?" and
 *  "For edit records move edit out of data quality"). On a wide file: a county added and one removed, each a version on
 *  the step; the run hands on the table so changed; Download as CSV writes it wide, as shown. Data quality keeps its
 *  findings and opens Edit records. */
test.use({serviceWorkers:'block'});
const csv='county,total,male,female\nAlpha,100,48,52\nBeta,200,99,101\nGamma,50,24,26\n';

test('a record added and one removed in Edit records: versioned, handed on, and downloaded as CSV',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#node-library [data-add="table_input"]').click();
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));
  const id=(await saved()).nodes.find(n=>n.type==='table_input').id;
  await page.locator(`.react-flow__node[data-id="${id}"]`).click();
  await page.locator('#configure-step').click();
  await page.locator('#table-file').setInputFiles({name:'counties.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});
  await page.locator('#table-keys input[value="county"]').check();
  await page.locator('#table-dialog #config-apply').click();
  await expect(page.locator('#table-dialog')).toBeHidden();

  // DATA QUALITY NO LONGER EDITS; IT OPENS EDIT RECORDS.
  await page.locator('#table-quality').click();
  const quality=page.locator('#data-quality');
  await expect(quality.getByRole('tab',{name:/Records|Edits/})).toHaveCount(0);
  await quality.locator('#data-quality-edit-records').click();
  const records=page.locator('#edit-records');
  await expect(records).toBeVisible();
  await expect(quality).toHaveCount(0);

  // ADDED: one county, one stored row for each of its three columns, in one change.
  await records.locator('[data-add-column="county"]').fill('Delta');
  for(const [c,v] of [['total','80'],['male','39'],['female','41']])await records.locator(`[data-add-column="${c}"]`).fill(v);
  await records.locator('#edit-records-add').click();
  await expect(records.locator('[data-edit-record="row 4"][data-edit-column="county"]')).toHaveValue('Delta');
  // IN THE DRAFT UNTIL APPLY (cfg-2, 0.237): nothing reaches the step yet.
  expect((await saved()).nodes.find(n=>n.id===id).params.edits).toBeUndefined();

  // REMOVED: Beta, each stored row behind it with the values it held.
  await records.locator('[data-remove-record="row 2"]').click();
  await expect(records.locator('[data-edit-record][data-edit-column="county"]')).toHaveCount(3);
  await records.getByRole('tab',{name:'Edits (6)'}).click();
  await expect(records.locator('[data-quality-edits]')).toContainText('added 1');
  await expect(records.locator('[data-quality-edits]')).toContainText('row 4');

  // DOWNLOADED AS SHOWN: wide, Beta gone, Delta at the end.
  const download=page.waitForEvent('download');
  await records.locator('#edit-records-csv').click();
  const file=await download;
  expect(file.suggestedFilename()).toMatch(/-edited\.csv$/);
  expect(readFileSync(await file.path(),'utf8')).toBe('county,total,male,female\r\nAlpha,100,48,52\r\nGamma,50,24,26\r\nDelta,80,39,41\r\n');
  await records.locator('#config-apply').click();await expect(records).toHaveCount(0);
  const log=(await saved()).nodes.find(n=>n.id===id).params.edits;
  expect(log.map(e=>[e.version,e.record])).toEqual([[1,'added 1'],[2,'added 2'],[3,'added 3'],[4,'row 4'],[5,'row 5'],[6,'row 6']]);
  expect(log.slice(0,3).map((e,i)=>Object.values(e.added).includes(['total','male','female'][i])&&Object.values(e.added).includes('Delta'))).toEqual([true,true,true]);
  expect(log.slice(3).every(e=>e.removed&&Object.values(e.removed).includes('Beta'))).toBe(true);

  // HANDED ON, AND SAID.
  await page.locator('#node-library [data-add="table_output"]').click();
  const out=(await saved()).nodes.find(n=>n.type==='table_output').id;
  await page.locator(`.react-flow__node[data-id="${out}"]`).click();
  await page.locator('[data-map-port="table"],#table-add-input,#map-add-layer').first().selectOption(id);
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:30000});
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('#data-table-view')).toContainText('Delta');
  await expect(page.locator('#data-table-view')).not.toContainText('Beta');
  await page.locator('[data-view="rules"]').click();
  const n3=page.locator('#n3-preview');
  await expect(n3).toContainText('fw:RecordAdded');
  await expect(n3).toContainText('fw:RecordRemoved');
  await expect(n3).toContainText('fw:editVersion "6"');
  expect(errors).toEqual([]);
});
