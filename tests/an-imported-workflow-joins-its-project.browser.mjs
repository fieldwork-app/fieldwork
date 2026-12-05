import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** A WORKFLOW IMPORTED INTO A PROJECT JOINS IT (found 2026-12-04 while fixing Copilot's review of PR #20; the
 *  practitioner: "Fix in 0.215"). A workflow file carrying a project id but no workflow key was opened under that
 *  project yet was in none of its workflows, so its run never reached the project's Notes board. It now takes a key of
 *  its own in that project, beside the project's other workflows, and replaces none of them. */
const workflow={schema:'fieldwork/workflow/1',name:'Imported question',nodes:[
  {id:'terms',type:'table_input',x:20,y:20,params:{label:'Counts',keys:['place'],valueField:'n',
    data:{kind:'data-table',keys:['place'],valueField:'n',rowCount:1,missingValueCount:0,rows:[{key:{place:'A'},value:3}]}}},
  {id:'out',type:'table_output',x:300,y:20,params:{label:'Counts'}}],
  edges:[{id:'a',from:'terms',to:'out',port:'table'}]};

test.use({serviceWorkers:'block'});
test('a workflow file naming a project but no key joins that project as a workflow of its own',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#new-project').click();
  await page.locator('#project-name-input').fill('Imported review');
  await page.locator('#project-create').click();
  const [projectId,first]=await page.evaluate(()=>{const [p]=JSON.parse(localStorage.getItem('fieldwork-projects-v1'));return [p.id,p.workflows[0]];});
  await page.locator('#workflow-file').setInputFiles({name:'imported.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({...workflow,projectId}))});
  await expect(page.locator('#toast, .toast').last()).toContainText('imported');
  const [workflows,key,owner]=await page.evaluate(()=>{const [p]=JSON.parse(localStorage.getItem('fieldwork-projects-v1'));
    const w=JSON.parse(localStorage.getItem('fieldwork-workflow-v1'));return [p.workflows,w.workflowKey,w.projectId];});
  expect(owner).toBe(projectId);
  expect(key,'the imported workflow has no key').toBeTruthy();
  expect(workflows).toEqual([first,key]);
  // Its run reaches the project's Notes board, which can be written on.
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="notes"]').click();
  await expect(page.locator('.notes-readonly')).toHaveCount(0);
  expect(errors).toEqual([]);
});
