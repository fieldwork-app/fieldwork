import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/* WHAT A PROJECT WRITES TOWARDS COMES WITH IT (2026-12-06). Importing a project, or opening a worked example, kept its
 * notes, authors and members, and dropped what it writes towards and the parts its author had written: the charts
 * example, made to open as a gallery, opened with no target and read as a publication. */
test.use({serviceWorkers:'block'});
const flow={schema:'fieldwork/workflow/1',name:'A chart',nodes:[
  {id:'cases',type:'table_input',x:0,y:0,params:{label:'Cases',keys:['district'],valueField:'cases',
    data:{kind:'data-table',keys:['district'],valueField:'cases',primaryKey:['district'],rowCount:1,missingValueCount:0,rows:[{key:{district:'Bo'},value:3}]}}},
  {id:'chart',type:'chart_output',x:300,y:0,params:{label:'Cases by district'}}],
  edges:[{id:'e1',from:'cases',to:'chart',port:'records'}]};
const document={schema:'fieldwork/project-document/1',exportedAt:'2026-12-06T00:00:00.000Z',
  project:{schema:'fieldwork/project/2',id:'p1',name:'Charts',subject:'A gallery',workflows:['p1/w1'],
    targets:['gallery','publication'],publication:{'title':'A gallery of the charts'},
    gallery:{'p1/w1':[{node:'chart',figure:'chart',label:'Cases by district'}]}},
  workflows:[{key:'p1/w1',document:{...flow,projectId:'p1',workflowKey:'p1/w1'}}]};

test('an imported project keeps its targets and the parts written for it',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('#workflow-file').setInputFiles({name:'charts.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(document))});
  await expect(page.locator('.toast').last()).toContainText('imported with 1 workflow');
  const kept=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-projects-v1')).find(p=>p.name==='Charts'));
  expect(kept.targets).toEqual(['gallery','publication']);
  expect(kept.publication).toEqual({'title':'A gallery of the charts'});
  // AND THE GALLERY'S MARKS, under the key the workflow is given here (review of PR #24, 2026-12-07).
  expect(kept.gallery).toEqual({[kept.workflows[0]]:[{node:'chart',figure:'chart',label:'Cases by district'}]});
  expect(errors).toEqual([]);
});
