import {test,expect} from './fixtures.mjs';

/** THE ENLARGED PART CARRIES THE BASEMAP TOO (2026-12-10). The practitioner's sea-level map, OpenStreetMap under it: the
 *  whole map had its streets and the focus circle in the corner a blank ground, because the tiles were fetched for the
 *  whole frame only. Tiles are stubbed, and the service worker blocked so the stub is what answers. */
test.use({serviceWorkers:'block'});
const PNG=Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c6360000002000154a24f7e0000000049454e44ae426082','hex');
const ring=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]];
const build=arrange=>({schema:'fieldwork/workflow/1',id:'g',label:'Ground',exampleId:'blank',nodes:[
  {id:'area',type:'study_area',x:20,y:20,params:{label:'Area',source:'drawn',selectionMode:'polygon',geometry:{type:'Polygon',coordinates:[ring(120,10,124,15)]}}},
  {id:'map',type:'map_output',x:400,y:60,params:{label:'Map',basemap:'osm',inset:{box:[120.9,14.5,121.1,14.7],arrange,size:'third'}}}],
  edges:[{id:'e1',from:'area',to:'map',port:'area'}]});

for(const arrange of ['inset','locator'])test(`the ${arrange==='inset'?'focus':'overview'} inset is drawn over the basemap, as the map is`,async({page})=>{
  await page.route(/tile\.openstreetmap\.org/,route=>route.fulfill({status:200,contentType:'image/png',body:PNG}));
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'g.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(build(arrange)))});
  await expect(page.locator('#workflow-state')).toContainText(/Ready to run|Not ready/,{timeout:60000});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('#map > [data-basemap="osm"] image').first()).toBeAttached({timeout:20000});
  await expect(page.locator('#map [data-inset-frame] [data-basemap="osm"] image').first()).toBeAttached({timeout:20000});
});

/** CENTRED ON THE STUDY AREA (the practitioner, 2026-12-10: "The center of the inset can be the centroid of the study area").
 *  A study area small among points spread far from it, as facilities and the gauges they are matched to are. */
test('Configure centres the inset on the study area: its centroid at the middle, the whole area inside',async({page})=>{
  const w={schema:'fieldwork/workflow/1',id:'c',label:'Centred',exampleId:'blank',nodes:[
    {id:'area',type:'study_area',x:20,y:20,params:{label:'Area',source:'drawn',selectionMode:'polygon',geometry:{type:'Polygon',coordinates:[ring(120.9,14.5,121.1,14.7)]}}},
    {id:'far',type:'point_input',x:20,y:200,params:{label:'Far',fields:[],data:{type:'FeatureCollection',features:[
      {type:'Feature',id:'a',properties:{name:'A'},geometry:{type:'Point',coordinates:[125.5,7.0]}},
      {type:'Feature',id:'b',properties:{name:'B'},geometry:{type:'Point',coordinates:[118.7,9.7]}}]}}},
    {id:'map',type:'map_output',x:400,y:60,params:{label:'Map',presentation:'plot',basemap:'none'}}],
    edges:[{id:'e1',from:'area',to:'map',port:'area'},{id:'e2',from:'far',to:'map',port:'points'}]};
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'c.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(w))});
  await expect(page.locator('#workflow-state')).toContainText(/Ready to run|Not ready/,{timeout:60000});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('.react-flow__node[data-id="map"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('dialog[open]').last();
  await dialog.locator('[data-inset-from-area]').click();
  await expect(dialog.locator('#map-inset-arrange')).toHaveValue('inset');
  await dialog.locator('#config-apply').click();
  const box=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='map').params.inset.box);
  expect((box[0]+box[2])/2).toBeCloseTo(121.0,6);
  expect((box[1]+box[3])/2).toBeCloseTo(14.6,6);
  expect(box[0]).toBeLessThanOrEqual(120.9);expect(box[2]).toBeGreaterThanOrEqual(121.1);
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('#map [data-inset-circle]')).toHaveCount(1,{timeout:20000});
});
