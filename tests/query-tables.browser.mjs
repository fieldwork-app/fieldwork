import {test,expect} from './fixtures.mjs';
import AxeBuilder from '@axe-core/playwright';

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

async function open(page,query={}){
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('[data-view="workflow"]').click();
  await page.evaluate(({nodes,edges})=>{
    const w=JSON.parse(localStorage.getItem('fieldwork-workflow-v1'));w.nodes=nodes;w.edges=edges;delete w.manifest;
    localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(w));
    const all=JSON.parse(localStorage.getItem('fieldwork-examples-v1')||'{}');all.blank=w;
    localStorage.setItem('fieldwork-examples-v1',JSON.stringify(all));},
    {nodes:[tasks,districts,{id:'query',type:'query_tables',x:250,y:0,params:{label:'Rates',tableCount:2,...query}},
      {id:'shown',type:'table_output',x:500,y:0,params:{label:'shown'}}],
     edges:[edge('tasks','query','records'),edge('districts','query','records_2'),edge('query','shown','table')]});
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('[data-view="workflow"]').click();
  const step=page.locator('.react-flow__node[data-id="query"]');
  await expect(async()=>{await step.click();await expect(page.locator('#configure-step')).toBeVisible({timeout:3000});}).toPass({timeout:30000});
  return step;
}
const choose=async(page,id,value)=>{await page.locator(id).selectOption(value);};

test('the form writes the query: a join, a group, a count and a rate, and a query changed by hand is kept',async({page})=>{
  const step=await open(page);
  await page.locator('#configure-step').click();
  const dialog=page.locator('#query-dialog'),text=page.locator('#query-text');
  // An empty step starts from the form: every column of the first table.
  await expect(text).toHaveValue('SELECT "Tasks"."Task",\n       "Tasks"."District",\n       "Tasks"."hours"\nFROM "Tasks"');
  await expect(dialog).toContainText('3 rows of Tasks and 2 rows of Districts read; 3 rows out');
  await choose(page,'#qb-join','1');
  await choose(page,'#qb-join-left','District');
  await expect(page.locator('#qb-join-right')).toHaveValue('District');
  await page.locator('#qb-unmatched-drop').check();
  await page.locator('[data-qb-group="0:District"]').check();
  await page.locator('#qb-col-add').click();
  await expect(page.locator('#qb-col-as-0')).toHaveValue('Rows');
  await page.locator('#qb-col-add').click();
  await choose(page,'#qb-col-kind-1','divided by');
  await choose(page,'#qb-col-column-1','0:hours');
  await choose(page,'#qb-col-over-1','1:people');
  await page.locator('#qb-col-times-1').fill('1000');await page.locator('#qb-col-times-1').dispatchEvent('change');
  await page.locator('#qb-col-as-1').fill('Hours per 1,000');await page.locator('#qb-col-as-1').dispatchEvent('change');
  await page.locator('#qb-order-add').click();
  await choose(page,'#qb-order-output-0','Hours per 1,000');
  await choose(page,'#qb-order-direction-0','down');
  await expect(text).toHaveValue(['SELECT "Tasks"."District",','       COUNT(*) AS "Rows",',
    '       1.0 * 1000 * SUM("Tasks"."hours") / SUM("Districts"."people") AS "Hours per 1,000"','FROM "Tasks"',
    'JOIN "Districts" ON "Tasks"."District" = "Districts"."District"','GROUP BY "Tasks"."District"',
    'ORDER BY "Hours per 1,000" DESC NULLS LAST'].join('\n'));
  // South 5 hours over 1,000 people first, then North 6 over 4,000.
  await expect(dialog.locator('tbody tr').first()).toContainText('South');
  await expect(dialog).toContainText('2 rows out, in 3 columns');

  // The form, filled, passes WCAG 2 A and AA: the scan of every dialog opens this one before any run, without the form.
  const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa']).include('#query-dialog').analyze();
  expect(scan.violations.map(v=>`${v.id}: ${v.nodes.map(n=>n.target.join(' ')).join(', ')}`)).toEqual([]);
  // Changed by hand, the query is kept: the form says so and writes nothing until asked.
  const byHand=(await text.inputValue()).replace('DESC','ASC');
  await text.fill(byHand);await text.dispatchEvent('change');
  await expect(page.locator('.qb-hand')).toContainText('changed by hand');
  await choose(page,'#qb-order-direction-0','up');
  await expect(text).toHaveValue(byHand);
  await page.locator('#qb-rewrite').click();
  await expect(page.locator('.qb-hand')).toHaveCount(0);
  await expect(text).toHaveValue(/ORDER BY "Hours per 1,000" NULLS LAST$/);

  await page.locator('#config-apply').click();
  await expect(dialog).toHaveCount(0);
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  // Opened again, the form is where it was left.
  await step.click();await page.locator('#configure-step').click();
  await expect(page.locator('#qb-col-as-1')).toHaveValue('Hours per 1,000');
  await expect(page.locator('.qb-hand')).toHaveCount(0);
});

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

/** THE FORM'S LOOSE ENDS (PR #42 review). A condition on groups left when the grouping goes was hidden and still blocked
 *  Apply; a divisor set back to none was kept; a column chosen as it is stayed chosen for a sum it holds no numbers for;
 *  more than eight tables were named "undefined"; and replacing the query with the form's did nothing, unsaid, while the
 *  form could not write one. */
test('the form never hides what blocks it, and forgets a choice set back to none',async({page})=>{
  await open(page);
  await page.locator('#configure-step').click();
  const dialog=page.locator('#query-dialog'),apply=page.locator('#config-apply');
  await page.locator('[data-qb-group="0:District"]').check();
  await page.locator('#qb-having-add').click();
  await page.locator('[data-qb-group="0:District"]').uncheck();
  await expect(apply).toBeDisabled();
  await expect(dialog).toContainText('Keep groups where: choose what to group by');
  await expect(page.locator('#qb-having-remove-0')).toBeVisible();
  await page.locator('#qb-having-remove-0').click();
  await expect(apply).toBeEnabled();

  await page.locator('#qb-col-add').click();
  await choose(page,'#qb-col-kind-0','divided by');
  await choose(page,'#qb-col-column-0','0:hours');
  await choose(page,'#qb-col-over-0','0:hours');
  await expect(apply).toBeEnabled();
  await choose(page,'#qb-col-over-0','');
  await expect(dialog).toContainText('choose the column to divide by');
  await expect(apply).toBeDisabled();

  await choose(page,'#qb-col-kind-0','as it is');
  await choose(page,'#qb-col-column-0','0:District');
  await choose(page,'#qb-col-kind-0','sum');
  await expect(page.locator('#qb-col-column-0')).toHaveValue('');
  await expect(dialog).toContainText('choose a column of the tables read');

  // Changed by hand while the form cannot write a query: replacing it says why not.
  await page.locator('#query-text').fill('SELECT 1 AS one');await page.locator('#query-text').dispatchEvent('change');
  await page.locator('#qb-rewrite').click();
  await expect(page.locator('.qb-hand')).toHaveCount(0);
  await expect(dialog).toContainText('choose a column of the tables read');

  await page.locator('#query-count').fill('9');await page.locator('#query-count').dispatchEvent('change');
  await expect(dialog.locator('.query-tables li')).toHaveCount(9);
  await expect(dialog.locator('.query-tables')).not.toContainText('undefined');
  await expect(dialog.locator('.query-tables')).toContainText('"table 9"');
});
