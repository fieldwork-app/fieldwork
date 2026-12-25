import {test,expect} from './fixtures.mjs';
import {importWorkflow} from './import-workflow.mjs';
import {collectPageErrors} from './page-errors.mjs';
import {boundaryFingerprint} from '../build/study-area.js';

/** AN INTERACTIVE MAP ACROSS 180° IS ONE PIECE (gis-8's interactive half, 0.237; the antimeridian audit: "The two sides
 *  of an area across 180° are drawn at the two edges of the world, and a fit shows the whole world"). The static map
 *  carries every longitude west of a study area's extent a turn on (0.236); the Leaflet map did not, so Fiji's islands
 *  either side of 180° were drawn at the far left and far right of a world view. A clinic on each island is a marker
 *  the page can measure; the basemap is fetched and its tiles answered here, so the test sees which tiles the view asks
 *  for. Stubbed network, so the service worker is blocked. */
test.use({serviceWorkers:'block'});

const PIXEL=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=','base64');
const clinic=(name,lon,lat)=>({type:'Feature',id:name.replace(/\W+/g,'-'),properties:{name},geometry:{type:'Point',coordinates:[lon,lat]}});
// AS PUBLISHED, as geoBoundaries' Fiji is: an outline that crosses 180° is taken only as published, never as drawn.
const workflowOn=(geometry,clinics,published=false)=>({schema:'fieldwork/workflow/1',id:'w',label:'Across 180',nodes:[
  {id:'area',type:'study_area',x:0,y:200,params:{label:'The area',source:'drawn',selectionMode:'polygon',geometry,...(published?{boundary:{boundaryID:'FJI-ADM0-test',unitID:'FJI-ADM0-test',
    unitName:'Fiji',source:'geoBoundaries',licence:'not stated',licenceSource:'www.openstreetmap.org/copyright',yearRepresented:'2022',
    canonical:'country',retrievedFrom:'https://example.invalid/FJI-ADM0_simplified.geojson',retrievedAt:'2026-12-25T00:00:00.000Z',
    vertices:10,publishedHash:boundaryFingerprint(geometry)}}:{})}},
  {id:'clinics',type:'point_input',x:0,y:0,params:{label:'Clinics',data:{type:'FeatureCollection',features:clinics}}},
  {id:'map',type:'map_output',x:400,y:0,params:{label:'Clinics map',presentation:'interactive',basemap:'osm'}},
],edges:[{id:'e1',from:'area',to:'map',port:'area'},{id:'e2',from:'clinics',to:'map',port:'points'}]});
const fiji={type:'MultiPolygon',coordinates:[
  [[[177.2,-18.3],[178.6,-18.3],[178.6,-17.2],[177.2,-17.2],[177.2,-18.3]]],
  [[[-180,-17.0],[-179.8,-17.0],[-179.8,-16.7],[-180,-16.7],[-180,-17.0]]]]};

/** Runs the workflow and opens the map: the markers' centres on the page, the map's box, and the tiles asked for. */
async function mapOf(page,workflow){
  const errors=collectPageErrors(page);
  const tiles=[];
  await page.route('https://tile.openstreetmap.org/**',route=>{tiles.push(new URL(route.request().url()).pathname);return route.fulfill({contentType:'image/png',body:PIXEL});});
  await page.goto('/?example=blank');
  await importWorkflow(page,workflow,'across.json');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toHaveText('✓ Run complete',{timeout:60000});
  await page.locator('[data-view="results"]').click();
  await page.locator('#result-tab-map').click();
  const map=page.locator('.catchment-leaflet');
  await expect(map.locator('.catchment-point-mark')).toHaveCount(2,{timeout:30000});
  await expect.poll(()=>tiles.length,{message:'basemap tiles were asked for'}).toBeGreaterThan(0);
  const box=await map.boundingBox();
  await map.screenshot({path:`test-results/across-180-${workflow.nodes[0].params.boundary?'fiji':'box'}.png`});
  const marks=Object.fromEntries(await map.locator('.catchment-point-mark').evaluateAll(ms=>ms.map(m=>{
    const r=m.getBoundingClientRect();return [m.getAttribute('title')??m.closest('[title]')?.getAttribute('title'),[r.x+r.width/2,r.y+r.height/2]];})));
  return {box,marks,tiles,errors};
}
const inside=(box,[x,y])=>x>box.x&&x<box.x+box.width&&y>box.y&&y<box.y+box.height;

test('a study area across 180°: both sides on the map, side by side, and tiles fetched either side',async({page})=>{
  const {box,marks,tiles,errors}=await mapOf(page,workflowOn(fiji,[clinic('Lautoka',177.45,-17.6),clinic('Taveuni east',-179.9,-16.85)],true));
  expect(Object.keys(marks).sort()).toEqual(['Lautoka','Taveuni east']);
  for(const [name,at] of Object.entries(marks))expect(inside(box,at),`${name} at ${at.map(Math.round)} is on the map, ${JSON.stringify(box)}`).toBe(true);
  const gap=marks['Taveuni east'][0]-marks.Lautoka[0];
  expect(gap,'the clinic east of 180° is drawn east of the other').toBeGreaterThan(0);
  // Fiji's two islands are 3° apart: on a map fitted to them, much less than its width; on a world view, nearly all of it.
  expect(gap,`${Math.round(gap)} px apart on a map ${Math.round(box.width)} px wide`).toBeLessThan(box.width*0.9);
  // THE TILES EITHER SIDE OF 180°: at zoom z the columns run 0 … 2^z−1; a view across 180° asks for the last and the first.
  const zoom=Math.max(...tiles.map(t=>Number(t.split('/')[1])));
  const columns=new Set(tiles.filter(t=>t.startsWith(`/${zoom}/`)).map(t=>Number(t.split('/')[2])));
  const last=2**zoom-1;
  expect(zoom,'zoomed in on the area, not the world').toBeGreaterThanOrEqual(4);
  expect(columns.has(last)&&columns.has(0),`zoom ${zoom}: the columns asked for, ${[...columns].sort((a,b)=>a-b).join(', ')}, include ${last} and 0`).toBe(true);
  expect([...columns].every(x=>x>=0&&x<=last),'every column asked for is a column of the world').toBe(true);
  expect(errors).toEqual([]);
});

test('an area that does not cross 180° is drawn as before',async({page})=>{
  const {box,marks,errors}=await mapOf(page,workflowOn({type:'Polygon',coordinates:[[[10,0],[12,0],[12,2],[10,2],[10,0]]]},
    [clinic('West',10.2,1),clinic('East',11.8,1)]));
  for(const [name,at] of Object.entries(marks))expect(inside(box,at),`${name} is on the map`).toBe(true);
  expect(marks.East[0]).toBeGreaterThan(marks.West[0]);
  expect(errors).toEqual([]);
});
