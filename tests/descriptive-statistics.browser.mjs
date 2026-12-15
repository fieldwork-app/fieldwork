import {test,expect} from './fixtures.mjs';

/** DESCRIPTIVE STATISTICS THROUGH CONFIGURE… (experiment 257, 2026-12-14). A made-up line list of six people: age, sex,
 *  district written as a code and declared nominal, and outcome. The dialog previews the table on the step before's
 *  table, beside its settings; Apply keeps by and within; the run says what it described and how each column was read. */
const keys=['id','sex','district','outcome'];
const people=[['1','F','1','recovered',30],['2','M','1','died',40],['3','F','2','recovered',50],['4','M','2','recovered',null],
  ['5','F','1','',20],['6','M','2','died',60]];
const list={id:'list',type:'table_input',x:0,y:0,params:{label:'Line list',keys,valueField:'age',
  columns:{district:{scale:'nominal',confirmed:true,origin:'practitioner'}},
  data:{kind:'data-table',keys,valueField:'age',primaryKey:['id'],
    rows:people.map(p=>({key:Object.fromEntries(keys.map((c,i)=>[c,p[i]])),value:p[4]})),rowCount:6,missingValueCount:1}}};
const node=(id,type,x,params)=>({id,type,x,y:0,params:{label:id,...params}});
const edge=(from,to,port)=>({id:`${from}-${to}-${port}`,from,to,port});

test('Configure… previews the description beside its settings, and the run describes by sex within district',async({page})=>{
  await page.setViewportSize({width:1400,height:900});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('[data-view="workflow"]').click();
  await page.evaluate(({nodes,edges})=>{
    const w=JSON.parse(localStorage.getItem('fieldwork-workflow-v1'));w.nodes=nodes;w.edges=edges;delete w.manifest;
    localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(w));
    const all=JSON.parse(localStorage.getItem('fieldwork-examples-v1')||'{}');all.blank=w;
    localStorage.setItem('fieldwork-examples-v1',JSON.stringify(all));},
    {nodes:[list,node('describe','descriptive_statistics',250,{}),node('shown','table_output',500,{})],
     edges:[edge('list','describe','records'),edge('describe','shown','table')]});
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('[data-view="workflow"]').click();

  const step=page.locator('.react-flow__node[data-id="describe"]');
  await expect(async()=>{await step.click();await expect(page.locator('#configure-step')).toBeVisible({timeout:3000});}).toPass({timeout:30000});
  await expect(page.locator('#inspector-content').getByText('Describes every column.')).toBeVisible();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#describe-dialog');
  // Every column, the declared one said as nominal and the rest as undeclared, previewed before any run.
  await expect(dialog.locator('[data-describe-column]')).toHaveCount(5);
  await expect(dialog).toContainText('Described 5 columns of 6 records');
  await expect(dialog).toContainText('no declared scale and were read from their values');
  await dialog.locator('[data-describe-column="id"]').uncheck();
  await page.locator('#describe-by').selectOption('sex');
  await page.locator('#describe-within').selectOption('district');
  await expect(dialog).toContainText('by sex, within district');
  // THE PREVIEW BESIDE ITS SETTINGS, not below them: compared side by side.
  const settings=await dialog.locator('#describe-by').boundingBox(),preview=await dialog.locator('table').first().boundingBox();
  expect(preview.x).toBeGreaterThan(settings.x+settings.width);
  await page.locator('#config-apply').click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('#inspector-content').getByText('Describes outcome, age, by sex, within district.')).toBeVisible();

  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await step.click();
  await expect(page.locator('#inspector-content').getByText(/Described 2 columns of 6 records: 1 column of numbers \(age\) and 1 column of categories \(outcome\), by sex, within district/)).toBeVisible();

  // Opened again, the settings are kept.
  await page.locator('#configure-step').click();
  await expect(page.locator('#describe-by')).toHaveValue('sex');
  await expect(page.locator('#describe-within')).toHaveValue('district');
  await expect(dialog.locator('[data-describe-column="id"]')).not.toBeChecked();

  // PR #59 REVIEW (2026-12-15): unticking every column leaves none ticked and blocks Apply, not every column ticked again.
  await dialog.locator('[data-describe-column="outcome"]').uncheck();
  await dialog.locator('[data-describe-column="age"]').uncheck();
  await expect(dialog.locator('[data-describe-column]:checked')).toHaveCount(0);
  await expect(dialog).toContainText('Choose at least one column');
  await expect(page.locator('#config-apply')).toBeDisabled();
});
