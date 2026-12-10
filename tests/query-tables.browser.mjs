import {test,expect} from './fixtures.mjs';

/** QUERY TABLES WITH SQL THROUGH CONFIGURE… (experiment 248, 2026-12-10). Two made-up tables, tasks by district and the
 *  people in each district: the dialog lists both by their steps' names, previews the query's rows on the tables the
 *  steps before it hold, asks a unit for the column the query makes, and the run gives the same rows. */
const table=(id,label,keys,valueField,rows)=>({id,type:'table_input',x:0,y:id==='tasks'?0:200,params:{label,keys,valueField,
  data:{kind:'data-table',keys,valueField,rows:rows.map(([k,v])=>({key:Object.fromEntries(keys.map((c,i)=>[c,k[i]])),value:v})),
    rowCount:rows.length,missingValueCount:0}}});
const tasks=table('tasks','Tasks',['Task','District'],'hours',[[['1','North'],4],[['2','North'],2],[['3','South'],5]]);
const districts=table('districts','Districts',['District'],'people',[[['North'],2000],[['South'],1000]]);
const edge=(from,to,port)=>({id:`${from}-${to}-${port}`,from,to,port});
const QUERY=`SELECT "Tasks"."District", 1000.0 * COUNT(*) / "Districts"."people" AS "Tasks per 1,000"
FROM "Tasks" JOIN "Districts" ON "Tasks"."District" = "Districts"."District"
GROUP BY "Tasks"."District"
ORDER BY "Tasks"."District"`;

test('Configure… lists the tables, previews the query, asks the new column\'s unit, and the run gives the rows',async({page})=>{
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('[data-view="workflow"]').click();
  await page.evaluate(({nodes,edges})=>{
    const w=JSON.parse(localStorage.getItem('fieldwork-workflow-v1'));w.nodes=nodes;w.edges=edges;delete w.manifest;
    localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(w));
    const all=JSON.parse(localStorage.getItem('fieldwork-examples-v1')||'{}');all.blank=w;
    localStorage.setItem('fieldwork-examples-v1',JSON.stringify(all));},
    {nodes:[tasks,districts,{id:'query',type:'query_tables',x:250,y:0,params:{label:'Rates',tableCount:2}},
      {id:'shown',type:'table_output',x:500,y:0,params:{label:'shown'}}],
     edges:[edge('tasks','query','records'),edge('districts','query','records_2'),edge('query','shown','table')]});
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('[data-view="workflow"]').click();

  const step=page.locator('.react-flow__node[data-id="query"]');
  await expect(async()=>{await step.click();await expect(page.locator('#configure-step')).toBeVisible({timeout:3000});}).toPass({timeout:30000});
  await expect(page.locator('#inspector-content').getByText('Not set up yet')).toBeVisible();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#query-dialog');
  await expect(dialog.locator('.query-tables')).toContainText('"Tasks": Task, District, hours (numbers)');
  await expect(dialog.locator('.query-tables')).toContainText('"Districts": District, people (numbers)');
  await page.locator('#query-text').fill(QUERY);
  await page.locator('#query-text').dispatchEvent('change');
  await expect(dialog).toContainText('3 rows of Tasks and 2 rows of Districts read; 2 rows out, in 2 columns; new: Tasks per 1,000.');
  // North 2 tasks over 2,000 people, South 1 over 1,000: one per 1,000 in both.
  await expect(dialog.locator("td",{hasText:/^1(\.0+)?$/})).toHaveCount(2);
  const unit=page.locator('[data-query-unit="Tasks per 1,000"]');
  await unit.fill('tasks per 1,000 people');
  await unit.dispatchEvent('change');
  await page.locator('#config-apply').click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('#inspector-content pre')).toContainText('GROUP BY "Tasks"."District"');

  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await step.click();
  await expect(page.locator('#inspector-content').getByText('2 rows out, in 2 columns')).toBeVisible();

  // A query that would change a table is refused before Apply.
  await page.locator('#configure-step').click();
  await expect(page.locator('#query-text')).toHaveValue(QUERY);
  await page.locator('#query-text').fill('DELETE FROM "Tasks"');
  await page.locator('#query-text').dispatchEvent('change');
  await expect(dialog).toContainText(/SELECT/);
  await expect(page.locator('#config-apply')).toBeDisabled();
});
