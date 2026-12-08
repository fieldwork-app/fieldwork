import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** A CELL THAT LISTS SEVERAL VALUES, IN THE DIALOG (2026-12-08). Told the cells of "assigned" list names separated by a
 *  comma, Select rows offers each name on its own, and ticking one keeps every row that names them. Made-up names. */
test.use({serviceWorkers:'block'});
function workflow(){
  const rows=[['1','Ana'],['2','Ana, Ben'],['3','Ben'],['4',''],['5','Cy,Ana']];
  const data={kind:'data-table',keys:['id','assigned'],valueField:'value',
    rows:rows.map(([id,assigned])=>({key:{id,assigned},value:null})),rowCount:5,missingValueCount:5};
  return {schema:'fieldwork/workflow/1',name:'Tasks',nodes:[
    {id:'tasks',type:'table_input',x:20,y:20,params:{label:'Tasks',keys:data.keys,valueField:'value',data}},
    {id:'one',type:'select_rows',x:380,y:20,params:{label:'One person’s tasks',keyColumn:'assigned',values:[]}}],
    edges:[{id:'e1',from:'tasks',to:'one',port:'records'}]};
}

test('given a separator, each value in a cell is offered on its own and a row listing it is kept',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'tasks.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow()))});
  await page.locator('.react-flow__node[data-id="one"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#select-config');
  await expect(dialog.locator('[data-select-value="Ana, Ben"]')).toHaveCount(1);
  await dialog.locator('#select-separator').fill(',');
  await dialog.locator('#select-separator').press('Tab');
  await expect(dialog.locator('[data-select-value="Ana, Ben"]')).toHaveCount(0);
  await expect(dialog.locator('[data-select-value]')).toHaveCount(3);
  await dialog.locator('[data-select-value="Ana"]').check();
  await expect(dialog).toContainText('Keeps 3 of 5 rows; 2 left out.');
  await page.locator('#config-apply').click();
  await expect(page.locator('#inspector')).toContainText('Keeps the rows whose assigned lists Ana.');
  const params=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='one').params);
  expect(params.separator).toBe(',');
  expect(params.values).toEqual(['Ana']);
  expect(errors).toEqual([]);
});
