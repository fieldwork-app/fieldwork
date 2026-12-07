import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/* DRAW NAMES THE FORM DRAWN (0.219). A chart on a case series drawn as a point form (the charts example's Lasagna Plot,
 * a heat map of a series) showed "Epidemic curve" under Draw: the list for a series held only the curve, the stacked
 * curve and series together, so none was selected and the first was shown. The gallery named it rightly (Chart 0.28.4). */
const dated=(id,day,x)=>({type:'Feature',id,properties:{name:id,onset:`2024-07-0${day}`},geometry:{type:'Point',coordinates:[x,0]}});

test('Draw on a case series drawn as a heat map says Heat map, and keeps it when the dialog is applied',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.evaluate(f=>{localStorage.clear();localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(f));},
    {schema:'fieldwork/workflow/1',exampleId:'blank',name:'Lasagna',nodes:[
      {id:'cases',type:'point_input',x:20,y:20,params:{label:'Cases',data:{type:'FeatureCollection',
        features:[dated('c1',1,0),dated('c2',2,0.01),dated('c3',2,0.02)]}}},
      {id:'series',type:'case_series',x:360,y:20,params:{label:'By day',dateField:'onset',dateKind:'onset',period:'day'}},
      {id:'chart',type:'chart_output',x:700,y:20,params:{label:'Each day',figure:'heatmap'}}],
    edges:[{id:'e0',from:'cases',to:'series',port:'points'},{id:'e1',from:'series',to:'chart',port:'records'}]});
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="chart"]').click();
  await page.locator('#configure-step').click();
  const draw=page.locator('#chart-config #chart-series-figure');
  await expect(draw.locator('option:checked')).toContainText('Heat map');
  await page.locator('#chart-config #config-apply').click();
  await expect(page.locator('#chart-config')).toBeHidden();
  const figure=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='chart').params.figure);
  expect(figure,'applying without a change keeps the form').toBe('heatmap');
  expect(errors).toEqual([]);
});
