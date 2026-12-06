import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** THE CANDIDATE EACH POINT NAMES, chosen in Configure… (0.217; the practitioner, 2026-12-05: pins "for quick
 *  prototyping and exploration ... when local knowledge is available but no dataset exists"). Two landings, each naming
 *  the market across from it; each market is the OTHER landing's nearest, so the nearest and the named differ. */
const point=(id,name,x,y,extra={})=>({type:'Feature',id,properties:{name,...extra},geometry:{type:'Point',coordinates:[x,y]}});
const flow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Named journeys',nodes:[
  {id:'landings',type:'point_input',x:20,y:20,params:{label:'Landings',data:{type:'FeatureCollection',features:[
    point('a','Landing A',30.00,1.5,{pair:'1',role:'origin'}),point('b','Landing B',30.07,1.5,{pair:'2',role:'origin'})]}}},
  {id:'markets',type:'point_input',x:20,y:200,params:{label:'Markets',data:{type:'FeatureCollection',features:[
    point('w','Market West',29.995,1.5,{pair:'2',role:'destination'}),point('e','Market East',30.08,1.5,{pair:'1',role:'destination'})]}}},
  {id:'go',type:'measure_distance',x:360,y:100,params:{label:'Each landing to its market',unit:'kilometres'}},
  {id:'out',type:'table_output',x:660,y:100,params:{label:'Journeys'}}],
  edges:[{id:'e0',from:'landings',to:'go',port:'points'},{id:'e1',from:'markets',to:'go',port:'candidates'},{id:'e2',from:'go',to:'out',port:'table'}]};

test('Measure distance measures each point to the candidate it names, chosen by two columns',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.evaluate(f=>{localStorage.clear();localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(f));},flow);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="go"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#distance-config'),preview=dialog.locator('[data-config-section="preview"]');
  await expect(preview).toContainText('to the nearest of Markets');
  await dialog.getByLabel('Which candidate').selectOption('named');
  // The columns offered are the layers' own.
  await expect(dialog.getByLabel('The point names it in').locator('option')).toHaveText(['Choose a column','name','pair','role']);
  await dialog.getByLabel('The point names it in').selectOption('pair');
  await dialog.getByLabel('The candidate’s name is in').selectOption('pair');
  await expect(preview).toContainText('to the one of Markets it names, its pair matched to their pair');
  await dialog.locator('#config-apply').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  const params=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='go').params);
  expect(params.named).toEqual({pointColumn:'pair',candidateColumn:'pair'});
  // Landing A to Market East and Landing B to Market West: the named, not the nearest.
  await page.locator('.react-flow__node[data-id="go"]').click();
  const said=page.locator('#inspector-content');
  await expect(said).toContainText('the one of Markets it names');
  const rows=await page.evaluate(()=>[...document.querySelectorAll('table tr')].map(r=>r.innerText.replace(/\s+/g,' ')));
  expect(rows.some(r=>/Landing A.*Market East/.test(r)),'Landing A to Market East').toBe(true);
  expect(rows.some(r=>/Landing B.*Market West/.test(r)),'Landing B to Market West').toBe(true);
  expect(errors).toEqual([]);
});
