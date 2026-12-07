import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/* SHADED PERIODS (experiment 244, the first gap family, 2026-12-07): a period with the practitioner's label, set in Chart's
 * Configure… on an epidemic curve, previewed before Apply and kept on Apply. */
const dated=(id,day,x)=>({type:'Feature',id,properties:{name:id,onset:`2024-07-0${day}`},geometry:{type:'Point',coordinates:[x,0]}});

test('a labelled period on a curve is previewed and kept; one left with neither day is dropped',async({page})=>{
  test.setTimeout(120_000);
  const errors=collectPageErrors(page);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.evaluate(f=>{localStorage.clear();localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(f));},
    {schema:'fieldwork/workflow/1',exampleId:'blank',name:'Periods',nodes:[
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
  await dialog.locator('#chart-period-add').click();
  await dialog.locator('#chart-period-from-0').fill('2024-07-02');
  await dialog.locator('#chart-period-to-0').fill('2024-07-03');
  await dialog.locator('#chart-period-label-0').fill('Market closed');
  await dialog.locator('#chart-period-label-0').press('Tab');
  await expect(dialog.locator('#chart-config-preview svg.marks')).toContainText('Market closed',{timeout:30_000});
  await dialog.locator('#chart-period-add').click();
  await dialog.locator('#config-apply').click();
  await expect(dialog).toBeHidden();
  const periods=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='chart').params.periods);
  expect(periods).toEqual([{from:'2024-07-02',to:'2024-07-03',label:'Market closed'}]);
  expect(errors).toEqual([]);
});
