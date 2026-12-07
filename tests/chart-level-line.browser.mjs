import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/* A LINE ACROSS THE CHART (experiment 244, the first gap family, 2026-12-07): an alert threshold on an epidemic curve,
 * set in Chart's Configure…, previewed before Apply, kept on Apply and said in the step's summary. */
const dated=(id,day,x)=>({type:'Feature',id,properties:{name:id,onset:`2024-07-0${day}`},geometry:{type:'Point',coordinates:[x,0]}});

test('a line at a stated value, labelled, with the days above it coloured, is previewed and kept',async({page})=>{
  test.setTimeout(120_000);
  const errors=collectPageErrors(page);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.evaluate(f=>{localStorage.clear();localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(f));},
    {schema:'fieldwork/workflow/1',exampleId:'blank',name:'Threshold',nodes:[
      {id:'cases',type:'point_input',x:20,y:20,params:{label:'Cases',data:{type:'FeatureCollection',
        features:[dated('c1',1,0),dated('c2',2,0.01),dated('c3',2,0.02),dated('c4',2,0.03),dated('c5',3,0.04)]}}},
      {id:'series',type:'case_series',x:360,y:20,params:{label:'By day',dateField:'onset',dateKind:'onset',period:'day'}},
      {id:'chart',type:'chart_output',x:700,y:20,params:{label:'Curve'}}],
    edges:[{id:'e0',from:'cases',to:'series',port:'points'},{id:'e1',from:'series',to:'chart',port:'records'}]});
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await expect(page.locator('#run-button')).toBeEnabled({timeout:60_000});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60_000});
  await page.locator('.react-flow__node[data-id="chart"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#chart-config');
  await dialog.locator('#chart-level-at').selectOption('value');
  await dialog.locator('#chart-level-value').fill('2');
  await dialog.locator('#chart-level-value').press('Tab');
  await dialog.locator('#chart-level-label').fill('Alert threshold');
  await dialog.locator('#chart-level-label').press('Tab');
  await dialog.locator('#chart-level-past').check();
  const preview=dialog.locator('#chart-config-preview svg.marks');
  await expect(preview).toContainText('Alert threshold',{timeout:30_000});
  await expect(preview).toContainText('Above Alert threshold');
  await dialog.locator('#config-apply').click();
  await expect(dialog).toBeHidden();
  const level=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='chart').params.level);
  expect(level).toEqual({at:'value',value:2,label:'Alert threshold',markPast:true});
  expect(errors).toEqual([]);
});

test('a moving average on a curve is previewed and kept',async({page})=>{
  test.setTimeout(120_000);
  const errors=collectPageErrors(page);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.evaluate(f=>{localStorage.clear();localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(f));},
    {schema:'fieldwork/workflow/1',exampleId:'blank',name:'Trend',nodes:[
      {id:'cases',type:'point_input',x:20,y:20,params:{label:'Cases',data:{type:'FeatureCollection',
        features:[dated('c1',1,0),dated('c2',2,0.01),dated('c3',3,0.02),dated('c4',4,0.03),dated('c5',5,0.04)]}}},
      {id:'series',type:'case_series',x:360,y:20,params:{label:'By day',dateField:'onset',dateKind:'onset',period:'day'}},
      {id:'chart',type:'chart_output',x:700,y:20,params:{label:'Curve'}}],
    edges:[{id:'e0',from:'cases',to:'series',port:'points'},{id:'e1',from:'series',to:'chart',port:'records'}]});
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await expect(page.locator('#run-button')).toBeEnabled({timeout:60_000});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60_000});
  await page.locator('.react-flow__node[data-id="chart"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#chart-config');
  await dialog.locator('#chart-trend').selectOption('moving');
  await dialog.locator('#chart-trend-periods').fill('3');
  await dialog.locator('#chart-trend-periods').press('Tab');
  await expect(dialog.locator('#chart-config-preview svg.marks')).toContainText('3-day moving average',{timeout:30_000});
  await dialog.locator('#config-apply').click();
  await expect(dialog).toBeHidden();
  const trend=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='chart').params.trend);
  expect(trend).toEqual({kind:'moving',periods:3});
  expect(errors).toEqual([]);
});
