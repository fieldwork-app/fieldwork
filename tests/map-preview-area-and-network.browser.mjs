import {test,expect} from './fixtures.mjs';
import {blankWorkflow} from '../build/study-area.js';
import {collectPageErrors} from './page-errors.mjs';

/* THE PREVIEW OF A MAP WITH A STUDY AREA AND A STREET NETWORK (0.216). The practitioner, 2026-12-05, a box drawn over
 * the DR Congo and South Sudan border provinces, a street network read from an extract, and a Map of both: Configure…'s
 * preview said "The preview could not be drawn: Cannot read properties of undefined (reading 'min')". The preview draws
 * every layer through one SVG renderer; the streets were added before the map had a view, which queued that renderer
 * behind the study area, so the area was drawn by a renderer not yet on the map. */

const box={type:'Polygon',coordinates:[[[27.28,2.18],[34.87,2.18],[34.87,6.07],[27.28,6.07],[27.28,2.18]]]};
const both=(a,b,lengthM)=>[{from:a,to:b,lengthM},{from:b,to:a,lengthM}];
const NETWORK={source:'three streets in the box',nodes:[{id:'a',coordinates:[30.0,3.0]},{id:'b',coordinates:[30.01,3.0]},
  {id:'c',coordinates:[30.01,3.01]},{id:'d',coordinates:[30.0,3.01]}],
  edges:[...both('a','b',1100),...both('b','c',1100),...both('c','d',1100)]};

test.use({serviceWorkers:'block'});

test('Configure…\'s preview draws a study area and a street network together',async({page})=>{
  const errors=collectPageErrors(page);
  const w=blankWorkflow();
  w.nodes=[{id:'area',type:'study_area',x:60,y:60,params:{source:'drawn',label:'COD-SSD',selectionMode:'bbox',
      spatialReference:{datum:'WGS84',geodeticCRS:'EPSG:4326',geometryCRS:'OGC:CRS84',axisOrder:'longitude-latitude',units:'degree'},geometry:box}},
    {id:'net',type:'network_input',x:360,y:60,params:{label:'Streets',inputMethod:'file',travelMode:'driving',data:NETWORK}},
    {id:'map',type:'map_output',x:660,y:100,params:{label:'Map',presentation:'interactive',basemap:'none'}}];
  w.edges=[{id:'e1',from:'area',to:'net',port:'area'},{id:'e2',from:'net',to:'map',port:'network'},{id:'e3',from:'area',to:'map',port:'area'}];
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'box.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(w))});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="map"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const preview=page.locator('#map-config-preview');
  // The area and the streets, each an SVG path, and no word of a failure.
  await expect(preview.locator('path[stroke="#176b59"]')).toHaveCount(1);
  await expect(preview.locator('path[stroke="#55706a"]')).toHaveCount(1);
  await expect(preview).not.toContainText('could not be drawn');
  expect(errors).toEqual([]);
});
