import {test,expect} from './fixtures.mjs';

/** EACH CASE TAGGED WITH ITS POLYGON, IN CONFIGURE… (gis-5, 2026-12-26). With a polygon layer connected, Keep points
 *  inside the area lists the layer's columns to copy onto each point, and offers to keep the points outside; Apply
 *  saves both, and the Inspector says so. Made up: two health zones and three cases. */
const ring=(x,y,d)=>[[x,y],[x+d,y],[x+d,y+d],[x,y+d],[x,y]];
const kase=(id,lon)=>({type:'Feature',id,properties:{name:id},geometry:{type:'Point',coordinates:[lon,4.05]}});
const zone=(id,name,x,code)=>({id,name,geometry:{type:'Polygon',coordinates:[ring(x,4,0.1)]},properties:{name,zone_code:code,flood_stratum:'low'}});
const workflow=()=>({schema:'fieldwork/workflow/1',id:'t',label:'Tag',exampleId:'blank',nodes:[
  {id:'cases',type:'point_input',x:20,y:20,params:{label:'Cases',fields:[],data:{type:'FeatureCollection',features:[kase('c1',30.05),kase('c2',30.15),kase('c3',30.5)]}}},
  {id:'zones',type:'polygon_input',x:20,y:200,params:{label:'Health zones',nameField:'name',data:{features:[zone('z1','Alpha',30,'HZ-01'),zone('z2','Beta',30.1,'HZ-02')]}}},
  {id:'tag',type:'clip_points_to_area',x:320,y:80,params:{label:'Cases by zone',keepBoundary:true,showExcluded:true}},
],edges:[{id:'e1',from:'zones',to:'tag',port:'polygons'},{id:'e2',from:'cases',to:'tag',port:'points'}]});

test('the polygon layer’s columns are offered, and the choice and the outside points are saved',async({page})=>{
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'tag.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow()))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="tag"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#clip-points-dialog');
  await expect(dialog.locator('[data-clip-carry]')).toHaveCount(3);
  await dialog.locator('[data-clip-carry="zone_code"]').check();
  await dialog.locator('#clip-points-outside').check();
  await dialog.locator('#config-apply').click();
  await expect(dialog).toBeHidden();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='tag').params);
  expect(saved.carryColumns).toEqual(['zone_code']);
  expect(saved.keepOutside).toBe(true);
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText('copies its zone_code');
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText('Points outside every polygon are kept too');
});
