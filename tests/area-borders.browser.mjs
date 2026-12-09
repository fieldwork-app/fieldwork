import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** VERY THIN BORDERS, CHOSEN ON THE MAP (2026-12-08). The practitioner, on a world map of tasks by country: *"For whole
 *  world map we can keep the country outlines very thin so we can see the colors on small countries."* Chosen in
 *  Configure…, kept in the Map's params, and drawn on the Results figure. */
const box=(w,e)=>({type:'Polygon',coordinates:[[[w,2.5],[e,2.5],[e,4.5],[w,4.5],[w,2.5]]]});
const workflow={schema:'fieldwork/workflow/1',name:'Borders',exampleId:'blank',
  nodes:[
    {id:'west',type:'study_area',x:20,y:20,params:{label:'West province',source:'drawn',selectionMode:'polygon',geometry:box(28.5,30)}},
    {id:'east',type:'study_area',x:20,y:160,params:{label:'East province',source:'drawn',selectionMode:'polygon',geometry:box(30,31.5)}},
    {id:'parts',type:'polygon_input',x:320,y:20,params:{label:'Provinces',data:{features:[]},inputMethod:'areas',areaInputCount:2}},
    {id:'map',type:'map_output',x:640,y:20,params:{label:'Map',presentation:'plot'}}],
  edges:[{id:'e1',from:'west',to:'parts',port:'area'},{id:'e2',from:'east',to:'parts',port:'area_2'},
    {id:'e3',from:'parts',to:'map',port:'polygons'}]};
const widths=page=>page.locator('#map path[data-catchment]').evaluateAll(ps=>ps.map(p=>Number(p.getAttribute('stroke-width'))));

test('borders between polygons drawn very thin, as chosen in Configure',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="results"]').click();
  const before=await widths(page);
  expect(before).toHaveLength(2);
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="map"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('dialog[open]');
  await expect(dialog.locator('#map-borders')).toHaveValue('thin');
  await dialog.locator('#map-borders').selectOption('very-thin');
  await dialog.locator('#config-apply').click();
  const params=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='map').params);
  expect(params.areaBorders).toBe('very-thin');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="results"]').click();
  const after=await widths(page);
  expect(after).toHaveLength(2);
  for(const [i,w] of after.entries())expect(w).toBeLessThan(before[i]);
  expect(errors).toEqual([]);
});

/** A MAP WITH NO POLYGON LAYER, a study area and a point on it: the Boundaries group is offered and the study area's
 *  outline takes the thickness chosen. */
const pointsWorkflow={schema:'fieldwork/workflow/1',name:'Boundary',exampleId:'blank',
  nodes:[
    {id:'area',type:'study_area',x:20,y:20,params:{label:'Province',source:'drawn',selectionMode:'polygon',geometry:box(28.5,31.5)}},
    {id:'pin',type:'point_input',x:20,y:200,params:{label:'Clinics',data:{type:'FeatureCollection',features:[
      {type:'Feature',id:'c',properties:{name:'Clinic'},geometry:{type:'Point',coordinates:[29.5,3.5]}}]}}},
    {id:'map',type:'map_output',x:400,y:20,params:{label:'Map',presentation:'plot'}}],
  edges:[{id:'e1',from:'area',to:'map',port:'area'},{id:'e2',from:'pin',to:'map',port:'points'}]};
const outline=page=>page.locator('#map path[data-fill-role="context"]').first().evaluate(p=>Number(p.getAttribute('stroke-width')));

test('a map of points on a study area offers the thickness and draws the outline thick',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(pointsWorkflow))});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="results"]').click();
  expect(await outline(page)).toBe(1.5);
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="map"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('dialog[open]');
  await expect(dialog).toContainText('Boundaries');
  await expect(dialog.locator('#map-borders option')).toHaveText(['Very thin','Thin','Medium','Thick']);
  await dialog.locator('#map-borders').selectOption('thick');
  await dialog.locator('#config-apply').click();
  await page.locator('[data-view="results"]').click();
  await expect.poll(()=>outline(page)).toBeGreaterThan(1.5);
  expect(errors).toEqual([]);
});
