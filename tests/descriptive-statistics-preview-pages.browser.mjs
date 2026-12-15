import {test,expect} from './fixtures.mjs';

/** DESCRIPTIVE STATISTICS' PREVIEW TURNS ITS PAGES (PR #59's re-review, 2026-12-15). A preview longer than a page showed
 *  Next rows and Previous rows, and neither did anything. 1,100 visits described by visit: a row for each. */
const keys=['id','ward'];
const rows=Array.from({length:1100},(_,i)=>({key:{id:String(i+1).padStart(4,'0'),ward:i%2?'A':'B'},value:i%90}));
const list={id:'list',type:'table_input',x:0,y:0,params:{label:'Visits',keys,valueField:'age',
  data:{kind:'data-table',keys,valueField:'age',primaryKey:['id'],rows,rowCount:rows.length,missingValueCount:0}}};
const nodes=[list,{id:'describe',type:'descriptive_statistics',x:250,y:0,params:{label:'Describe',columns:['age'],by:'id'}},
  {id:'shown',type:'table_output',x:500,y:0,params:{label:'Shown'}}];
const edges=[{id:'e1',from:'list',to:'describe',port:'records'},{id:'e2',from:'describe',to:'shown',port:'table'}];

test('Next rows in the preview shows the next page',async({page})=>{
  test.setTimeout(120000);
  await page.setViewportSize({width:1400,height:900});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('[data-view="workflow"]').click();
  await page.evaluate(({nodes,edges})=>{
    const w=JSON.parse(localStorage.getItem('fieldwork-workflow-v1'));w.nodes=nodes;w.edges=edges;delete w.manifest;
    localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(w));
    const all=JSON.parse(localStorage.getItem('fieldwork-examples-v1')||'{}');all.blank=w;
    localStorage.setItem('fieldwork-examples-v1',JSON.stringify(all));},{nodes,edges});
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  const step=page.locator('.react-flow__node[data-id="describe"]');
  await expect(async()=>{await step.click();await expect(page.locator('#configure-step')).toBeVisible({timeout:3000});}).toPass({timeout:30000});
  await page.locator('#configure-step').click();
  const dialog=page.locator('#describe-dialog');
  await expect(dialog.getByRole('status').filter({hasText:/^Page 1 of \d+$/})).toBeVisible({timeout:30000});
  await dialog.getByRole('button',{name:'Next rows'}).click();
  await expect(dialog.getByRole('status').filter({hasText:/^Page 2 of \d+$/})).toBeVisible();
});
