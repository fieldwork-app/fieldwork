import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** DESCRIPTIVE STATISTICS UNDER THE DECLARED DESIGN (stat-1, 0.237). Eight made-up households in two strata, the
 *  weight, stratum and cluster said in Describe columns… on Tabular data. Descriptive statistics says it estimates
 *  under that design, leaves the design's columns out of what it describes unless ticked, and its result holds the
 *  survey figures beside the plain ones, with the design said in the run's sentence. The figures themselves are
 *  pinned to svy in tests/a-survey-is-described-under-its-design.test.mjs. */
const keys=['id','vaccinated','w','h','c'];
const homes=[['1','1',1,'A','a1',30],['2','0',2,'A','a1',40],['3','1',1,'A','a2',55],['4','1',1,'A','a2',20],
  ['5','0',2,'A','a3',61],['6','0',1,'A','a3',33],['7','1',3,'B','b1',47],['8','0',1,'B','b1',29]];
const said=(extra)=>({confirmed:true,origin:'practitioner',...extra});
const list={id:'list',type:'table_input',x:0,y:0,params:{label:'Households',keys,valueField:'age',
  columns:{w:said({role:'weight'}),h:said({role:'stratum'}),c:said({role:'cluster'}),vaccinated:said({scale:'nominal'})},
  data:{kind:'data-table',keys,valueField:'age',primaryKey:['id'],
    rows:homes.map(p=>({key:Object.fromEntries(keys.map((c,i)=>[c,p[i]])),value:p[5]})),rowCount:8,missingValueCount:0}}};
const node=(id,type,x,params)=>({id,type,x,y:0,params:{label:id,...params}});
const edge=(from,to,port)=>({id:`${from}-${to}-${port}`,from,to,port});

test('the design declared on the table is used, said, and kept out of what is described',async({page})=>{
  const errors=collectPageErrors(page);
  await page.setViewportSize({width:1400,height:900});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.evaluate(({nodes,edges})=>{
    const w=JSON.parse(localStorage.getItem('fieldwork-workflow-v1'));w.nodes=nodes;w.edges=edges;delete w.manifest;
    localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(w));
    const all=JSON.parse(localStorage.getItem('fieldwork-examples-v1')||'{}');all.blank=w;
    localStorage.setItem('fieldwork-examples-v1',JSON.stringify(all));},
    {nodes:[list,node('describe','descriptive_statistics',250,{}),node('shown','table_output',500,{})],
     edges:[edge('list','describe','records'),edge('describe','shown','table')]});
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  const step=page.locator('.react-flow__node[data-id="describe"]');
  await expect(async()=>{await step.click();await expect(page.locator('#configure-step')).toBeVisible({timeout:3000});}).toPass({timeout:30000});
  await expect(page.locator('#inspector-content').getByText(
    'Describes every column but the design’s, and estimates each under the survey’s design (weight w, stratum h, cluster c).')).toBeVisible();

  // THE DIALOG: the design's columns listed with their part and not ticked; the design said.
  await page.locator('#configure-step').click();
  const dialog=page.locator('#describe-dialog');
  await expect(dialog.locator('[data-describe-column="c"]')).not.toBeChecked();
  await expect(dialog.locator('[data-describe-column="w"]')).not.toBeChecked();
  await expect(dialog.locator('[data-describe-column="vaccinated"]')).toBeChecked();
  await expect(dialog).toContainText('the cluster (primary sampling unit)');
  await expect(dialog).toContainText('Each column is also estimated under the survey’s design, as Describe columns… declares it: w the sampling weight, h the stratum, c the cluster.');
  await expect(dialog).toContainText('h B has one cluster, centred on the overall mean');
  await page.locator('#config-cancel').click();

  // THE RUN: the survey figures in the table, the design in the sentence.
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await step.click();
  await expect(page.locator('#inspector-content').getByText(/estimated under the declared design \(weight w, stratum h and cluster c\)/)).toBeVisible();
  await page.locator('[data-view="results"]').click();
  // Headed in the table, beside the plain figures (the table is wider than the window, so these are found, not seen).
  for(const heading of ['mean','survey mean','survey percent','survey lower 95% limit','survey degrees of freedom','design effect'])
    await expect(page.locator('main th').filter({hasText:new RegExp(`^${heading}$`)}).first()).toBeAttached();
  // The design's own columns are not described.
  await expect(page.locator('main td').filter({hasText:/^c$/})).toHaveCount(0);
  expect(errors).toEqual([]);
});
