import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** EVERY TABLE STEP'S INSPECTOR POINTS AT ITS QUERY, AND PRINTS NONE.
 *
 *  Was `inspector-shows-the-sql.browser.mjs`, which asserted the query itself in the rail (experiment 248, question 6;
 *  the practitioner, 2026-12-09: *"Show each step's SQL"*). On 2026-12-17 the practitioner asked for Relate's to move
 *  -- *"I think the AS SQL should be in Configure dialog, as a tab"* -- and then *"Let's follow the pattern"* for the
 *  rest, so a rail about 400 wide no longer holds a query with quoted column names wrapping mid-identifier.
 *
 *  What this file asserts now is the thing the move must not break: each step still says it has a query and says where
 *  it is, and NO step prints one here. A query shown in two places is a query that will differ in one of them. The
 *  queries themselves are asserted where they now live -- `every-table-step-runs-its-query.browser.mjs`,
 *  `the-shown-query-runs-in-the-dialog.browser.mjs` and `apply-ruleset-sql.browser.mjs`. */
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

test('Total within groups and Select rows point at the As SQL tab, and print no query in the rail',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await expect(page.locator('#node-library')).toBeVisible({timeout:45000});
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="g"]').click();
  const section=page.locator('[data-standard-section="as sql"]');
  for(const id of ['g','s']){
    await page.locator(`.react-flow__node[data-id="${id}"]`).click();
    await expect(section).toContainText('Configure');
    await expect(section).toContainText('As SQL');
    await expect(section.locator('pre.sql-equivalent')).toHaveCount(0);
  }
  await page.locator('.inspector').screenshot({path:'test-results/inspector-points-at-the-query.png'});
  expect(errors).toEqual([]);
});

// RELATE A COLUMN AND APPEND ROWS (experiment 248, 2026-12-10): two inputs each, both named by their steps.
const zones=[['north','Z1'],['South','Z2']].map(([region,zone])=>({key:{region,zone},value:0}));
const zoneData={kind:'data-table',keys:['region','zone'],valueField:'n',rows:zones,rowCount:2,missingValueCount:0};
const more=[['East',3]].map(([region,v])=>({key:{id:'9',region},value:v}));
const moreData={kind:'data-table',keys:['id','region'],valueField:'cases',rows:more,rowCount:1,missingValueCount:0};
const two={schema:'fieldwork/workflow/1',name:'As SQL, two tables',exampleId:'blank',nodes:[
  {id:'t',type:'table_input',x:40,y:40,params:{label:'Line list',keys:data.keys,valueField:'cases',data}},
  {id:'z',type:'table_input',x:40,y:240,params:{label:'Zones',keys:zoneData.keys,valueField:'n',data:zoneData}},
  {id:'m',type:'table_input',x:40,y:440,params:{label:'Late reports',keys:moreData.keys,valueField:'cases',data:moreData}},
  {id:'r',type:'relate_table',x:340,y:40,params:{label:'Zone of each case',on:'region',bring:'zone'}},
  {id:'a',type:'append_rows',x:340,y:340,params:{label:'All reports'}},
  {id:'o',type:'table_output',x:640,y:40,params:{label:'With zones',inputMode:'table'}},
  {id:'o2',type:'table_output',x:640,y:340,params:{label:'Stacked',inputMode:'table'}}],
  edges:[{id:'e1',from:'t',to:'r',port:'records'},{id:'e2',from:'z',to:'r',port:'related'},{id:'e3',from:'r',to:'o',port:'table'},
    {id:'e4',from:'t',to:'a',port:'records'},{id:'e5',from:'m',to:'a',port:'records_2'},{id:'e6',from:'a',to:'o2',port:'table'}]};

// RELATE AND APPEND ROWS, each with two inputs: both moved to a tab of their own dialog on 2026-12-17, so what each
// Inspector owes is a pointer. Relate's self-join is asserted in `the-shown-query-runs-in-the-dialog.browser.mjs`, and
// Append's UNION ALL, with both inputs named by their steps, in `every-table-step-runs-its-query.browser.mjs`.
test('Relate and Append rows both point at their query, and neither prints one in the rail',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await expect(page.locator('#node-library')).toBeVisible({timeout:45000});
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(two))});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await page.locator('[data-view="workflow"]').click();
  const section=page.locator('[data-standard-section="as sql"]');
  const sql=section.locator('pre.sql-equivalent');
  await page.locator('.react-flow__node[data-id="r"]').click();
  await expect(section).toContainText('Configure');
  await expect(section).toContainText('As SQL');
  // ONE HOME FOR THE QUERY: a query shown in two places is a query that will differ in one of them.
  await expect(sql).toHaveCount(0);
  await page.locator('.inspector').screenshot({path:'test-results/inspector-relate-sql.png'});
  await page.locator('.react-flow__node[data-id="a"]').click();
  await expect(section).toContainText('Configure');
  await expect(sql).toHaveCount(0);
  expect(errors).toEqual([]);
});
