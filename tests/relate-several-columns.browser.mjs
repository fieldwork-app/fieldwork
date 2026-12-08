import {test,expect} from './fixtures.mjs';
import {seedWorkflow} from './seed-workflow.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** SEVERAL COLUMNS BROUGHT BY ONE RELATE (2026-12-08). A made-up task list related to country codes: iso3 is brought,
 *  and iso2 ticked under And also bring; the preview and the run carry both, and the Inspector's sentence names both. */
test.use({serviceWorkers:'block'});
const table=(keys,valueField,rows)=>({kind:'data-table',keys,valueField,rows:rows.map(([key,value])=>({key,value})),rowCount:rows.length,missingValueCount:0});
// The task list declares its key, as a file with a task number does; without one the table view spreads a column.
const tasks={...table(['task','country'],'n',[[{task:'1',country:'Kenya'},1],[{task:'2',country:'Uganda'},1]]),primaryKey:['task']};
const codes=table(['name','iso3','iso2'],'n',[[{name:'Kenya',iso3:'KEN',iso2:'KE'},1],[{name:'Uganda',iso3:'UGA',iso2:'UG'},1]]);

test('Relate brings iso3 and iso2 from the same matched row',async({page})=>{
  const errors=collectPageErrors(page);
  await seedWorkflow(page,{nodes:[
    {id:'tasks',type:'table_input',x:20,y:40,params:{label:'Tasks',keys:tasks.keys,valueField:'n',data:tasks}},
    {id:'codes',type:'table_input',x:20,y:260,params:{label:'Country codes',keys:codes.keys,valueField:'n',data:codes}},
    {id:'relate',type:'relate_table',x:380,y:120,params:{label:'Codes beside the tasks',on:'',bring:''}},
    {id:'out',type:'table_output',x:740,y:120,params:{label:'Table'}}],
    edges:[{id:'a',from:'tasks',to:'relate',port:'records'},{id:'b',from:'codes',to:'relate',port:'related'},{id:'c',from:'relate',to:'out',port:'table'}]});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="relate"]').click({timeout:45000});
  await page.locator('#configure-step').click();
  await page.locator('#relate-on').selectOption('country');
  await page.locator('#relate-right-on').selectOption('name');
  await page.locator('#relate-bring').selectOption('iso3');
  const also=page.locator('#relate-also-bring');
  await expect(also.locator('input')).toHaveCount(1);
  await also.getByLabel('iso2').check();
  const dialog=page.locator('#relate-config');
  await expect(dialog.getByRole('columnheader',{name:'iso2 brought across'})).toHaveCount(1);
  await expect(dialog.locator('td',{hasText:/^KE$/})).toHaveCount(1);
  await page.locator('#config-apply').click();
  await expect(page.locator('#inspector-content').getByText('Brings iso3 and iso2 from')).toBeVisible();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='relate').params.alsoBring);
  expect(stored).toEqual(['iso2']);
  expect(errors).toEqual([]);
});
