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
  await expect(page.locator('#table-dialog #config-apply')).toBeEnabled();
  await page.locator('#table-dialog #config-apply').click();
  await expect(page.locator('#table-dialog')).toBeHidden();
  await expect(page.locator('.inspector .standard-sentence')).toHaveText('Reads literature-terms.csv, a list: one row per concept and term.');
  // EDIT RECORDS SHOWS THE LIST'S OWN COLUMNS: no unnamed column of "not recorded" (2026-11-29).
  await page.locator('#table-edit-records').click();
  const quality=page.locator('#edit-records');
  await quality.getByRole('tab',{name:/Records/}).click();
  await expect(quality.locator('[data-edit-column="term"]').first()).toBeVisible();
  const columns=await quality.locator('[data-edit-record="row 1"]').evaluateAll(cells=>cells.map(c=>c.dataset.editColumn));
  expect(columns).toEqual(['concept','term']);
  await expect(quality.locator('.quality-records').first()).not.toContainText('not recorded');
  expect(errors).toEqual([]);
});

/** RESULTS SHOW A LIST'S OWN COLUMNS (PR #12 review, 2026-11-29): a list ran through Table showed an empty "value" column
 *  it never had. The list is held as the dialog saves one: key columns only, no value field. */
test('a list in Results shows its own columns and no value column',async({page})=>{
  const errors=collectPageErrors(page);
  const rows=[['disease','Ebola'],['exposure','mining']];
  const data={kind:'data-table',keys:['concept','term'],valueField:'',rowCount:2,missingValueCount:0,
    rows:rows.map(([concept,term])=>({key:{concept,term},value:null}))};
  const workflow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'A list',nodes:[
    {id:'terms',type:'table_input',x:20,y:20,params:{label:'Search terms',keys:['concept','term'],valueField:'',data,
      wide:{keys:['concept','term'],valueFields:[],measureKey:'measure'}}},
    {id:'out',type:'table_output',x:320,y:20,params:{label:'The list'}}],
    edges:[{id:'a',from:'terms',to:'out',port:'table'}]};
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'list.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await page.locator('[data-view="results"]').click();
  await page.locator('#result-tab-out').click();
  const heads=page.locator('#data-table-view th').filter({visible:true});
  await expect(heads.first()).toBeVisible({timeout:30000});
  const names=(await heads.allTextContents()).map(t=>t.trim().toLowerCase());
  expect(names).toEqual(expect.arrayContaining(['concept','term']));
  expect(names.some(n=>/^(value|measure)\b/.test(n)),names.join(' | ')).toBe(false);
  await expect(page.locator('#data-table-view')).toContainText('mining');
  expect(errors).toEqual([]);
});
