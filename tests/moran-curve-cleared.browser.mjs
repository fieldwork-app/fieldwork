/** MORAN'S CURVE GOES WITH ITS MAP (PR #42's review, 2026-12-11, read from the code: the curve drawn under an interactive
 *  Moran map would stay when another map was shown, or be drawn twice once the map is a static figure). The first
 *  version of this test drew the Moran map as a static figure and so passed before the fix; the second review found
 *  that, and with the map interactive it failed until renderMap removed the curve. */
import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

const Y=[1,2,2,3, 2,3,4,5, 3,5,6,7, 4,6,8,9];
const square=(x,y)=>({type:'Polygon',coordinates:[[[x,y],[x+0.1,y],[x+0.1,y+0.1],[x,y+0.1],[x,y]].map(([a,b])=>[30+a,-1+b])]});
const features=Y.map((y,i)=>({id:`a${i}`,name:`Area ${i}`,geometry:square((i%4)*0.1,Math.floor(i/4)*0.1),properties:{name:`Area ${i}`,heat:y}}));
const workflow={schema:'fieldwork/workflow/1',name:'Heat by area',exampleId:'blank',outputId:'map',
  nodes:[
    {id:'areas',type:'polygon_input',x:40,y:40,params:{label:'Areas',data:{features}}},
    {id:'s',type:'spatial_autocorrelation',x:320,y:40,params:{label:'Spatial autocorrelation',measure:'value',shuffles:99,seed:7,valueField:'heat'}},
    {id:'map',type:'map_output',x:600,y:40,params:{label:'Heat and its clusters',inputMode:'polygons',presentation:'interactive'}},
    {id:'area',type:'study_area',x:40,y:240,params:{label:'Province',source:'drawn',selectionMode:'polygon',geometry:square(0,0)}},
    {id:'pin',type:'point_input',x:40,y:400,params:{label:'Clinics',data:{type:'FeatureCollection',features:[
      {type:'Feature',id:'c',properties:{name:'Clinic'},geometry:{type:'Point',coordinates:[30.05,-0.95]}}]}}},
    {id:'plain',type:'map_output',x:600,y:240,params:{label:'The clinics alone'}}],
  edges:[{id:'e1',from:'areas',to:'s',port:'polygons'},{id:'e2',from:'s',to:'map',port:'polygons'},
    {id:'e3',from:'area',to:'plain',port:'area'},{id:'e4',from:'pin',to:'plain',port:'points'}]};

test('another map shown after a Moran map carries no Moran curve',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'m.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await page.locator('[data-view="results"]').click();
  await page.locator('#result-tabs').getByText('Heat and its clusters').click();
  await expect(page.locator('#map-panel .moran-curve')).toHaveCount(1);
  await page.locator('#result-tabs').getByText('The clinics alone').click();
  await expect(page.locator('#map-panel .catchment-leaflet, #map-panel svg#map').first()).toBeVisible();
  await expect(page.locator('#map-panel .moran-curve')).toHaveCount(0);
  // AND ONE CURVE, NOT TWO, when the Moran map is drawn again as a static figure.
  await page.locator('#result-tabs').getByText('Heat and its clusters').click();
  await expect(page.locator('#map-panel .moran-curve')).toHaveCount(1);
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="map"]').click();
  await page.locator('#inspector-content #configure-step').click();
  await page.locator('#map-config #polygon-presentation').selectOption('plot');
  await page.locator('#map-config #config-apply').click();
  await page.locator('[data-view="results"]').click();
  await page.locator('#result-tabs').getByText('Heat and its clusters').click();
  await expect(page.locator('#map-panel #catchment-map-host .moran-curve')).toHaveCount(1);
  await expect(page.locator('#map-panel .moran-curve')).toHaveCount(1);
  expect(errors).toEqual([]);
});
