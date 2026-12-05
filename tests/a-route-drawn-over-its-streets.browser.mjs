import {test,expect} from './fixtures.mjs';
import {blankWorkflow} from '../build/study-area.js';
import {collectPageErrors} from './page-errors.mjs';

/* A ROUTE DRAWN OVER ITS STREETS (0.215). The practitioner, 2026-12-04: routes "superimposed as thick lines over thin
 * faint street networks", with their distance and travel time. Measure distance with a street network connected keeps
 * each route; a Map with the network and that result draws the route over the streets. Run from Juba to Bunia over two
 * joined extracts, the Map listed the route among its sources and did not draw it, keyed Review, No flag and Facility,
 * and counted points it did not have. */

const at=(x,y)=>[31.6+x/110900,4.85+y/110574];
const both=(a,b,lengthM)=>[{from:a,to:b,lengthM},{from:b,to:a,lengthM}];
const NETWORK={source:'a square of streets',nodes:[{id:'s0',coordinates:at(0,0)},{id:'s1',coordinates:at(0,100)},
  {id:'s2',coordinates:at(100,100)},{id:'s3',coordinates:at(100,0)}],
  edges:[...both('s0','s1',100),...both('s1','s2',100),...both('s2','s3',100)]};
const point=(id,c)=>({type:'FeatureCollection',features:[{type:'Feature',id,properties:{name:id},geometry:{type:'Point',coordinates:c}}]});

test.use({serviceWorkers:'block'});

test('a route along the streets is measured, drawn thick over the network, and keyed', async({page})=>{
  const errors=collectPageErrors(page);
  const w=blankWorkflow();
  w.nodes=[{id:'net',type:'network_input',x:60,y:60,params:{label:'Streets',inputMethod:'file',travelMode:'walking',data:NETWORK}},
    {id:'home',type:'point_input',x:60,y:220,params:{label:'Home',data:point('home',at(0,-10))}},
    {id:'clinic',type:'point_input',x:60,y:360,params:{label:'Clinic',data:point('clinic',at(100,-10))}},
    {id:'dist',type:'measure_distance',x:360,y:220,params:{label:'Home to clinic',unit:'metres',speedMPerMin:75}},
    {id:'map',type:'map_output',x:660,y:100,params:{label:'Route'}},
    {id:'tab',type:'table_output',x:660,y:320,params:{label:'Legs'}}];
  w.edges=[{id:'e1',from:'home',to:'dist',port:'points'},{id:'e2',from:'clinic',to:'dist',port:'candidates'},
    {id:'e3',from:'net',to:'dist',port:'network'},{id:'e4',from:'net',to:'map',port:'network'},
    {id:'e5',from:'dist',to:'map',port:'lines'},{id:'e6',from:'dist',to:'tab',port:'table'}];
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await page.locator('#workflow-file').setInputFiles({name:'route.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(w))});
  await page.locator('[data-view="workflow"]').click();
  await expect(page.locator('.react-flow__node[data-id="dist"]')).toContainText('along the streets');
  await page.locator('#run-button').click();
  await page.locator('[data-view="results"]').click();
  await page.locator('[data-output="map"]').click();
  // The route over the streets, thick, and the streets faint under it.
  await expect(page.locator('#map path[data-line-layer="dist"]')).toHaveCount(1);
  await expect(page.locator('#map path[stroke-opacity="0.35"]')).toHaveCount(1);
  // Keyed by what is drawn: no point statuses on a map with no points.
  const key=page.locator('#map-communication-header-key');
  await expect(key).toContainText('Street network');await expect(key).toContainText('Home to clinic (1)');
  await expect(key).not.toContainText('No flag');
  await expect(page.locator('#result-metrics')).toContainText('4 junctions');
  await expect(page.locator('#result-metrics')).not.toContainText('flagged for review');
  // The legs and the minutes, round three sides of the square.
  await page.locator('[data-output="tab"]').click();
  const heads=await page.locator('#table-panel th').allInnerTexts();
  for(const column of ['d1','d2','d3','minutes'])expect(heads.map(h=>h.trim())).toContain(column);
  await expect(page.locator('#table-panel td').filter({hasText:/^300$/})).toHaveCount(1);
  expect(errors).toEqual([]);
});
