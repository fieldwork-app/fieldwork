import {test,expect} from './fixtures.mjs';

/** A NUMBER WRITTEN WITH ITS UNIT, FROM IMPORT TO A TOTAL (2026-12-08). A made-up task list shaped as a team planner's
 *  export: Effort written "4 hours" and "1 hour", Duration in days, hours or minutes. The unit is proposed from the
 *  cells, accepted in Describe columns, and a value in another unit is said, not converted. */
test.use({serviceWorkers:'block'});
const CSV=['Task,Bucket,Effort,Duration','1,Kenya,4 hours,1 day','2,Kenya,1 hour,3 hours','3,Uganda,2 hours,2 days','4,Uganda,,30 minutes'].join('\n');

test('the unit is proposed from the cells, accepted, and a value in another unit is a finding',async({page})=>{
  await page.goto('/');await page.evaluate(()=>localStorage.clear());await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#node-library [data-add="table_input"]').click();
  await page.locator('#configure-step').click();
  await page.locator('#table-file').setInputFiles({name:'tasks.csv',mimeType:'text/csv',buffer:Buffer.from(CSV)});
  await expect(page.locator('#table-keys')).toContainText('Effort');
  for(const box of await page.locator('#table-keys input[type=checkbox]').all())if(!await box.isChecked())await box.check();
  await page.locator('#table-dialog #config-apply').click();
  await expect(page.locator('#table-dialog')).toBeHidden();

  // Proposed from the cells, and not yet accepted: describing a column is the person's step.
  await page.locator('#describe-columns').click();
  const dialog=page.locator('#columns-dialog');
  await expect(dialog.locator('[data-column="Effort"] legend')).toContainText('not yet accepted');
  await expect(dialog.locator('[data-column="Effort"] [data-meaning="unit"]')).toHaveValue('hours');
  await expect(dialog.locator('[data-column="Duration"] [data-meaning="unit"]')).toHaveValue('day');
  await expect(dialog.locator('[data-column="Bucket"] [data-meaning="unit"]')).toHaveValue('');
  // Accepting redraws the column as accepted.
  for(const column of ['Effort','Duration']){
    await dialog.locator(`[data-column="${column}"] [data-accept]`).click();
    await expect(dialog.locator(`[data-column="${column}"] legend`)).not.toContainText('not yet accepted');}
  await dialog.locator('#columns-save').click();
  await expect(dialog).toHaveCount(0);

  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.type==='table_input').params.columns);
  expect(stored.Effort).toMatchObject({unit:'hours',confirmed:true});
  // Said in the step's Data quality line as soon as the unit is accepted.
  await expect(page.locator('[data-table-findings]')).toContainText('2 values in another unit than their column\u2019s');
});
