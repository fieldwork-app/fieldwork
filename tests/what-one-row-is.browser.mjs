import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** WHAT ONE ROW IS, SAID IN DESCRIBE COLUMNS… (0.231 item 7; decided 2026-12-14). Tabular data's rows are said to be
 *  visits, and Group table's count of them is named visits, in the step's table and in its receipt. Said one without the
 *  other, the dialog asks for both and keeps nothing. */
const rows=[['1','2026-01-05','A'],['2','2026-01-05','B'],['3','2026-01-06','A']];
const data={kind:'data-table',keys:['id','date','ward'],valueField:'age',
  rows:rows.map(([id,date,ward],i)=>({key:{id,date,ward},value:[4,30,51][i]})),rowCount:3,missingValueCount:0};
const flow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Visits',nodes:[
  {id:'t',type:'table_input',x:20,y:20,params:{label:'Visits',keys:data.keys,valueField:'age',data}},
  {id:'g',type:'group_table',x:360,y:20,params:{label:'Visits by ward',by:['ward'],aggregate:'count'}},
  {id:'out',type:'table_output',x:660,y:20,params:{label:'By ward'}}],
  edges:[{id:'e0',from:'t',to:'g',port:'records'},{id:'e1',from:'g',to:'out',port:'table'}]};

test('rows said to be visits in Describe columns… are counted as visits',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.evaluate(f=>{localStorage.clear();localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(f));},flow);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="t"]').click();
  await page.locator('#describe-columns').click();
  const dialog=page.locator('#columns-dialog');
  await expect(dialog.getByLabel('One row is one')).toBeVisible();
  // ONE WITHOUT THE OTHER is asked for, and nothing is kept.
  await dialog.getByLabel('One row is one').fill('visit');
  await dialog.locator('#columns-save').click();
  await expect(dialog.locator('#columns-error')).toContainText('Say both what one row is and what many are, or neither.');
  await dialog.getByLabel('Many rows are').fill('visits');
  await dialog.locator('#columns-save').click();
  await expect(dialog).toHaveCount(0);
  const record=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='t').params.record);
  expect(record).toEqual({one:'visit',many:'visits'});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="results"]').click();
  // THE COUNT'S COLUMN is headed visits, not rows.
  await expect(page.locator('main th').filter({hasText:/^visits$/}).first()).toBeVisible();
  await expect(page.locator('main th').filter({hasText:/^rows$/})).toHaveCount(0);
  // Reopened, the dialog shows what was said.
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="t"]').click();
  await page.locator('#describe-columns').click();
  await expect(dialog.getByLabel('Many rows are')).toHaveValue('visits');
  expect(errors).toEqual([]);
});
