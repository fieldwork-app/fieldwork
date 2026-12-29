import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** RATE UNDER THE DECLARED DESIGN (data-2, 2026-12-27). Eight made-up households in two strata, one of one cluster, the
 *  weight, stratum and cluster said in Describe columns… on Tabular data; each household's members and how many of them
 *  are vaccinated. Rate says it estimates under that design, its preview shows the survey figure, its interval and its
 *  design effect beside the unweighted rate, and the run's table carries the survey figures, named as such. The figures
 *  are svy's, pinned in tests/a-rate-under-a-survey-design.test.mjs. */
const keys=['id','g','members','w','h','c'];
const homes=[['1','x',2,1,'A','a1',1],['2','y',1,2,'A','a1',0],['3','x',3,1,'A','a2',2],['4','y',1,1,'A','a2',1],
  ['5','x',2,2,'A','a3',0],['6','x',2,1,'A','a3',1],['7','y',4,3,'B','b1',3],['8','x',1,1,'B','b1',0]];
const said=(extra)=>({confirmed:true,origin:'practitioner',...extra});
const list={id:'list',type:'table_input',x:0,y:0,params:{label:'Households',keys,valueField:'vaccinated',
  columns:{w:said({role:'weight'}),h:said({role:'stratum'}),c:said({role:'cluster'})},
  data:{kind:'data-table',keys,valueField:'vaccinated',primaryKey:['id'],
    rows:homes.map(p=>({key:Object.fromEntries(keys.map((c,i)=>[c,p[i]])),value:p[6]})),rowCount:8,missingValueCount:0}}};
const rate={id:'rate',type:'rate',x:250,y:0,params:{label:'Vaccinated among members',source:'table',tableForm:'wide',
  numeratorField:'vaccinated',denominatorField:'members',groupBy:'g',denominatorUnit:'people',rateKind:'proportion',
  multiplier:100,minimumDenominator:0,interval:true,numeratorPeriod:'August 2022',denominatorVintage:'August 2022'}};
const shown={id:'shown',type:'table_output',x:500,y:0,params:{label:'shown'}};
const edge=(from,to,port)=>({id:`${from}-${to}-${port}`,from,to,port});

test('Rate estimates each group under the design declared on the table, and its table carries the survey figures',async({page})=>{
  const errors=collectPageErrors(page);
  await page.setViewportSize({width:1400,height:900});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.evaluate(({nodes,edges})=>{
    const w=JSON.parse(localStorage.getItem('fieldwork-workflow-v1'));w.nodes=nodes;w.edges=edges;delete w.manifest;
    localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(w));
    const all=JSON.parse(localStorage.getItem('fieldwork-examples-v1')||'{}');all.blank=w;
    localStorage.setItem('fieldwork-examples-v1',JSON.stringify(all));},
    {nodes:[list,rate,shown],edges:[edge('list','rate','records'),edge('rate','shown','table')]});
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  const step=page.locator('.react-flow__node[data-id="rate"]');
  await expect(async()=>{await step.click();await expect(page.locator('#configure-step')).toBeVisible({timeout:3000});}).toPass({timeout:30000});
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText(
    'under the survey’s declared design (weight w, stratum h, cluster c).');

  // THE PREVIEW: the survey figure beside the unweighted one. Group x: 4 of 10 unweighted, 33.33 per 100 weighted.
  await page.locator('#configure-step').click();
  const dialog=page.locator('#rate-config');
  await expect(dialog.locator('th').filter({hasText:/^Per 100, survey$/})).toBeVisible({timeout:20000});
  const x=dialog.locator('tbody tr').filter({has:page.locator('th',{hasText:/^x$/})});
  await expect(x.locator('td').nth(2)).toHaveText('40');
  await expect(x.locator('[data-rate-survey]')).toHaveText('33.33');
  await expect(x).toContainText('t on 2 degrees of freedom');
  await expect(dialog).toContainText('h B has one cluster, centred on the overall mean.');
  await page.locator('#config-cancel').click();

  // THE RUN: the table's statistics are the survey's.
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="results"]').click();
  for(const heading of ['survey per 100 people','survey lower 95%','survey upper 95%'])
    await expect(page.locator('main th').filter({hasText:new RegExp(`^${heading}$`)}).first()).toBeAttached();
  expect(errors).toEqual([]);
});
