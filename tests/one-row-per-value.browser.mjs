import {test,expect} from './fixtures.mjs';

/** ONE ROW PER VALUE THROUGH CONFIGURE… (experiment 246, 2026-12-08). A made-up task list whose "Assigned to" cell names
 *  one or two people: the dialog previews the rows it makes on the last run's table, Apply keeps the settings, and the
 *  run hands on one row for each person with its share. */
const keys=['Task','Assigned to'];
const tasks={id:'tasks',type:'table_input',x:0,y:0,params:{label:'Tasks',keys,valueField:'n',
  data:{kind:'data-table',keys,valueField:'n',primaryKey:['Task'],
    rows:[[['1','Ana, Ben'],1],[['2','Ben'],1],[['3','Ana, Cy'],1]].map(([k,v])=>({key:Object.fromEntries(keys.map((c,i)=>[c,k[i]])),value:v})),
    rowCount:3,missingValueCount:0}}};
const node=(id,type,x,params)=>({id,type,x,y:0,params:{label:id,...params}});
const edge=(from,to,port)=>({id:`${from}-${to}-${port}`,from,to,port});

test('Configure… previews the rows, and the run gives one row for each person with its share',async({page})=>{
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('[data-view="workflow"]').click();
  await page.evaluate(({nodes,edges})=>{
    const w=JSON.parse(localStorage.getItem('fieldwork-workflow-v1'));w.nodes=nodes;w.edges=edges;delete w.manifest;
    localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(w));
    const all=JSON.parse(localStorage.getItem('fieldwork-examples-v1')||'{}');all.blank=w;
    localStorage.setItem('fieldwork-examples-v1',JSON.stringify(all));},
    {nodes:[tasks,node('split','one_row_per_value',250,{}),node('shown','table_output',500,{})],
     edges:[edge('tasks','split','records'),edge('split','shown','table')]});
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('[data-view="workflow"]').click();

  const step=page.locator('.react-flow__node[data-id="split"]');
  await expect(async()=>{await step.click();await expect(page.locator('#configure-step')).toBeVisible({timeout:3000});}).toPass({timeout:30000});
  await expect(page.locator('#inspector-content').getByText('Not set up yet')).toBeVisible();
  await page.locator('#configure-step').click();
  await page.locator('#one-row-column').selectOption('Assigned to');
  await page.locator('#one-row-separator').fill(',');
  await page.locator('#one-row-separator').dispatchEvent('change');
  // The table is held by the step before it, so the rows are previewed before any run: one row for each person, the
  // people in their column rather than spread into columns of their own.
  await expect(page.locator('#one-row-dialog')).toContainText('3 rows became 5');
  await expect(page.locator('#one-row-dialog th',{hasText:'Assigned to'})).toHaveCount(1);
  await expect(page.locator('#one-row-dialog th',{hasText:/^Ana$/})).toHaveCount(0);
  await page.locator('#config-apply').click();
  await expect(page.locator('#one-row-dialog')).toHaveCount(0);
  await expect(page.locator('#inspector-content').getByText('One row for each value of Assigned to')).toBeVisible();

  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await step.click();
  await expect(page.locator('#inspector-content').getByText('3 rows became 5')).toBeVisible();

  // Opened again, the settings are kept.
  await page.locator('#configure-step').click();
  await expect(page.locator('#one-row-column')).toHaveValue('Assigned to');
  await expect(page.locator('#one-row-separator')).toHaveValue(',');
});
