import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** STAFF IN POST, FROM A STAFF LIST (2026-12-08). The practitioner: *"Some of the staff from this team have already left
 *  so the output should reflect the decreasing denominator"*, then *"Staff in post"*. Cases by period, each row one
 *  record, is told where each record ends and the date a blank end runs to, and counts each person in every month they
 *  were in post. Three people: A from August to October 2025, B from September 2025 and still in post, C all of 2025. */
test.use({serviceWorkers:'block'});
function workflow(){
  const rows=[['A','2025-08-20','2025-10-29'],['B','2025-09-08',''],['C','2025-01-01','2025-12-31']];
  const data={kind:'data-table',keys:['name','joined','left'],valueField:'value',
    rows:rows.map(([name,joined,left])=>({key:{name,joined,left},value:null})),rowCount:3,missingValueCount:3};
  return {schema:'fieldwork/workflow/1',name:'Staff in post',nodes:[
    {id:'staff',type:'table_input',x:20,y:20,params:{label:'Staff list',keys:data.keys,valueField:'value',data}},
    {id:'in-post',type:'case_series',x:380,y:20,params:{label:'Staff in post by month',source:'table',rowAsCase:true,
      dateField:'joined',dateKind:'other',period:'month'}},
    {id:'chart',type:'chart_output',x:740,y:20,params:{label:'Staff in post'}}],
    edges:[{id:'e1',from:'staff',to:'in-post',port:'cases'},{id:'e2',from:'in-post',to:'chart',port:'records'}]};
}

test('Cases by period counts each person in every month from joined to left, a blank left running to the date stated',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'staff.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow()))});
  await page.locator('.react-flow__node[data-id="in-post"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#series-config');
  await dialog.locator('#series-end').selectOption('left');
  // Without the date a blank end runs to, the preview says so and names B.
  await expect(dialog).toContainText('1 row has no left: B. State the date a blank left runs to');
  await dialog.locator('#series-open').fill('2026-03-27');
  await expect(dialog).toContainText('3 records, each counted in every month from joined to left, in 15 months, 2025-01 to 2026-03');
  await expect(dialog).toContainText('The most in one month is 3, 2025-09');
  await page.locator('#config-apply').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await page.locator('[data-view="results"]').click();
  await expect(page.getByText('Records in each month from joined to left, a blank left running to 2026-03-27 · 3 records')).toBeVisible();
  await page.locator('.react-flow__node[data-id="in-post"]').click({force:true}).catch(()=>{});
  await expect(page.locator('#inspector')).toContainText('Counts each record in every month from joined to left, a blank left running to 2026-03-27.');
  await expect(page.locator('#inspector')).toContainText('Records per month: each record counted in every month from joined to left, a blank left running to 2026-03-27, 2025-01 to 2026-03, 15 months.');
  await expect(page.locator('#inspector')).not.toContainText('2026-03-27..');
  const params=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='in-post').params);
  expect(params.endField).toBe('left');
  expect(params.openUntil).toBe('2026-03-27');
  expect(errors).toEqual([]);
});
