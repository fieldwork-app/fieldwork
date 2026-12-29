import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** REGRESSION UNDER THE DECLARED DESIGN (data-2, 2026-12-27). Twelve made-up records in two strata, one of one cluster,
 *  the weight, stratum and cluster said in Describe columns… on Tabular data. The Inspector says the model is fitted
 *  under that design; the run's sentence says how, and the rate ratio is svy's (pinned in
 *  tests/a-regression-under-a-survey-design.test.mjs): exp(0.7746) = 2.17. */
const keys=['id','x','n','w','h','c'];
const X=[0.5,1.2,2.0,0.3,1.8,2.6,0.9,1.4,3.1,0.2,2.2,1.0],N=[1,2,4,0,3,5,1,2,6,0,4,2];
const W=[1.0,2.0,1.5,1.0,2.5,1.0,3.0,1.0,2.0,1.5,1.0,2.0];
const H=[...Array(9).fill('h0'),...Array(3).fill('h1')],C=['c0','c0','c0','c1','c1','c1','c2','c2','c2','c3','c3','c3'];
const said=(extra)=>({confirmed:true,origin:'practitioner',...extra});
const list={id:'list',type:'table_input',x:0,y:0,params:{label:'Records',keys,valueField:'rows',
  columns:{w:said({role:'weight'}),h:said({role:'stratum'}),c:said({role:'cluster'})},
  data:{kind:'data-table',keys,valueField:'rows',primaryKey:['id'],
    rows:X.map((x,i)=>({key:{id:String(i+1),x:String(x),n:String(N[i]),w:String(W[i]),h:H[i],c:C[i]},value:1})),rowCount:12,missingValueCount:0}}};
const model={id:'model',type:'regression',x:250,y:0,params:{label:'Counts on x',family:'poisson',outcome:'n',
  exposure:{column:'x',as:'numeric'},adjust:[],errors:'wald'}};
const shown={id:'shown',type:'table_output',x:500,y:0,params:{label:'shown'}};
const edge=(from,to,port)=>({id:`${from}-${to}-${port}`,from,to,port});

test('Regression is fitted under the design declared on the table, and says how',async({page})=>{
  const errors=collectPageErrors(page);
  await page.setViewportSize({width:1400,height:900});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.evaluate(({nodes,edges})=>{
    const w=JSON.parse(localStorage.getItem('fieldwork-workflow-v1'));w.nodes=nodes;w.edges=edges;delete w.manifest;
    localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(w));
    const all=JSON.parse(localStorage.getItem('fieldwork-examples-v1')||'{}');all.blank=w;
    localStorage.setItem('fieldwork-examples-v1',JSON.stringify(all));},
    {nodes:[list,model,shown],edges:[edge('list','model','records'),edge('model','shown','table')]});
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  const step=page.locator('.react-flow__node[data-id="model"]');
  await expect(async()=>{await step.click();await expect(page.locator('#configure-step')).toBeVisible({timeout:3000});}).toPass({timeout:30000});
  await expect(page.locator('#inspector-content .standard-sentence').first()).toContainText(
    'fitted under the survey’s declared design (weight w, stratum h, cluster c), its intervals the design’s.');

  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('main').getByText(/rate ratio 2\.170 \(95% 0\.909 to 5\.180\) for x, the survey’s design \(Taylor linearization, t on 1 degree of freedom\) intervals/).first()).toBeVisible();
  await expect(page.locator('main').getByText(/4 clusters less 2 strata, less 1 coefficient beside the intercept/).first()).toBeVisible();
  expect(errors).toEqual([]);
});
