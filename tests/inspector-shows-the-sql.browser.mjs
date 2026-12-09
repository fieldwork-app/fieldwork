import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** THE SQL A TABLE STEP AMOUNTS TO, IN ITS INSPECTOR (experiment 248, question 6; the practitioner, 2026-12-09: "Show
 *  each step's SQL"). Read only: the query that makes the step's table in SQLite from its input, named by its step. */
test.use({serviceWorkers:'block'});
const rows=[['North',4],['South',7],['North',2],['South',null]].map(([region,v],i)=>({key:{id:String(i+1),region},value:v}));
const data={kind:'data-table',keys:['id','region'],valueField:'cases',rows,rowCount:rows.length,missingValueCount:1};
const workflow={schema:'fieldwork/workflow/1',name:'As SQL',exampleId:'blank',nodes:[
  {id:'t',type:'table_input',x:40,y:40,params:{label:'Line list',keys:data.keys,valueField:'cases',data}},
  {id:'g',type:'group_table',x:340,y:40,params:{label:'Cases by region',by:['region']}},
  {id:'s',type:'select_rows',x:340,y:240,params:{label:'Leave out North',keyColumn:'region',values:['North'],leaveOut:true}},
  {id:'o',type:'table_output',x:640,y:40,params:{label:'By region',inputMode:'table'}},
  {id:'o2',type:'table_output',x:640,y:240,params:{label:'Not North',inputMode:'table'}}],
  edges:[{id:'e1',from:'t',to:'g',port:'records'},{id:'e2',from:'g',to:'o',port:'table'},{id:'e3',from:'t',to:'s',port:'records'},{id:'e4',from:'s',to:'o2',port:'table'}]};

test('Total within groups and Select rows show the SQL each amounts to, named by the input step',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await expect(page.locator('#node-library')).toBeVisible({timeout:45000});
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="g"]').click();
  const sql=page.locator('[data-standard-section="as sql"] pre.sql-equivalent');
  await expect(sql).toContainText('FROM "Line list"');
  await expect(sql).toContainText('GROUP BY "region"');
  await expect(sql).toContainText('CASE WHEN COUNT("cases") = COUNT(*) THEN SUM("cases") END');
  await page.locator('.react-flow__node[data-id="s"]').click();
  await expect(sql).toContainText('WHERE "region" IS NULL OR "region" NOT IN (\'North\')');
  await page.locator('.inspector').screenshot({path:'test-results/inspector-shows-the-sql.png'});
  expect(errors).toEqual([]);
});
