import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';
import {writeArrayBuffer} from 'geotiff';
import {serveRange} from './fixtures/s5p-fixture.mjs';

/** SEVERAL RASTERS, AND LEVELS FROM A TABLE (2026-12-09: the sea-level example's eight tide gauges' cities, each with its
 *  own ground grid, and the sea level's contour "from the workflow"). Two Copernicus-shaped tiles made here, side by side,
 *  each a cone of a different height, each read by its own Raster input. A second raster dropped on Contour lines is
 *  added, not swapped in; both are traced at a level a table gives; and Sample a raster reads each point from the raster
 *  that holds it. */
test.use({serviceWorkers:'block'});
const N=200,CELL=1/N;
const name=lon=>`Copernicus_DSM_COG_30_N00_00_E0${lon}_00_DEM`;
const cone=(lon,top)=>Buffer.from(writeArrayBuffer(Float32Array.from({length:N*N},(_,i)=>Math.max(0,top-(top/100)*Math.hypot(i%N-N/2,Math.floor(i/N)-N/2))),
  {width:N,height:N,BitsPerSample:[32],SampleFormat:[3],SamplesPerPixel:[1],PhotometricInterpretation:1,
    ModelPixelScale:[CELL,CELL,0],ModelTiepoint:[0,0,0,lon,1,0],GTModelTypeGeoKey:2,GTRasterTypeGeoKey:2,GeographicTypeGeoKey:4326}));
const href=lon=>`https://elevationeuwest.blob.core.windows.net/copernicus-dem/COP90_hh/${name(lon)}.tif`;
const square=lon=>({type:'MultiPolygon',coordinates:[[[[lon+0.1,0.1],[lon+0.9,0.1],[lon+0.9,0.9],[lon+0.1,0.9],[lon+0.1,0.1]]]]});
const search=lon=>({label:`DEM ${lon}`,from:'',until:'',search:{catalog:'https://planetarycomputer.microsoft.com/api/stac/v1',
  collection:'cop-dem-glo-90',productType:null,bbox:[lon+0.1,0.1,lon+0.9,0.9],from:'',until:'',returned:1,truncated:false,requests:1,
  searchedAt:'2026-12-09T00:00:00Z',timeless:true,items:[{id:name(lon),datetime:'2021-04-22T00:00:00Z',bbox:[lon,0,lon+1,1],platform:'TanDEM-X',
    stream:null,orbit:null,files:[{key:'data',host:'elevationeuwest.blob.core.windows.net',href:href(lon),
      type:'image/tiff; application=geotiff; profile=cloud-optimized',roles:['data']}]}]}});
const LEVELS={kind:'data-table',keys:['place'],valueField:'level_m',rows:[{key:{place:'west'},value:500},{key:{place:'east'},value:500}],rowCount:2,missingValueCount:0};
// One point on each cone's top, and one between them in neither study area's window.
const PLACES={type:'FeatureCollection',features:[[30.5,0.5,'west'],[31.5,0.5,'east'],[45,0.5,'away']].map(([x,y,id])=>
  ({type:'Feature',id,properties:{name:id},geometry:{type:'Point',coordinates:[x,y]}}))};
const flow=()=>({schema:'fieldwork/workflow/1',exampleId:'blank',name:'Two hills',nodes:[
  {id:'west',type:'study_area',x:20,y:20,params:{label:'West hill',source:'drawn',selectionMode:'polygon',geometry:square(30)}},
  {id:'east',type:'study_area',x:20,y:420,params:{label:'East hill',source:'drawn',selectionMode:'polygon',geometry:square(31)}},
  {id:'product',type:'find_satellite_products',x:20,y:220,params:{label:'Elevation',topic:'elevation',route:'pc-cop-dem-glo-90'}},
  {id:'s30',type:'search_satellite_catalog',x:320,y:120,params:search(30)},
  {id:'s31',type:'search_satellite_catalog',x:320,y:420,params:search(31)},
  {id:'r30',type:'raster_input',x:620,y:120,params:{label:'West DEM',source:'satellite-files',layer:'surface'}},
  {id:'r31',type:'raster_input',x:620,y:420,params:{label:'East DEM',source:'satellite-files',layer:'surface'}},
  {id:'levels',type:'table_input',x:620,y:620,params:{label:'Levels',keys:['place'],valueField:'level_m',data:LEVELS}},
  {id:'places',type:'point_input',x:620,y:820,params:{label:'Places',data:PLACES}},
  {id:'contours',type:'contour_lines',x:920,y:220,params:{label:'Contour lines',interval:100,base:0,majorEvery:5,shape:'traced',toleranceM:0}},
  {id:'sample',type:'sample_raster',x:920,y:720,params:{label:'Heights',attribute:'height_m',valueUnit:'m',rasterCount:2}},
  {id:'map',type:'map_output',x:1220,y:220,params:{label:'Map',basemap:'none'}},
  {id:'table',type:'table_output',x:1220,y:720,params:{label:'Table'}}],
  edges:[{id:'e1',from:'product',to:'s30',port:'product'},{id:'e2',from:'west',to:'s30',port:'area'},
    {id:'e3',from:'product',to:'s31',port:'product'},{id:'e4',from:'east',to:'s31',port:'area'},
    {id:'e5',from:'west',to:'r30',port:'area'},{id:'e6',from:'s30',to:'r30',port:'files'},
    {id:'e7',from:'east',to:'r31',port:'area'},{id:'e8',from:'s31',to:'r31',port:'files'},
    {id:'e9',from:'r30',to:'contours',port:'raster'},
    {id:'e10',from:'places',to:'sample',port:'points'},{id:'e11',from:'r30',to:'sample',port:'raster'},{id:'e12',from:'r31',to:'sample',port:'raster_2'},
    {id:'e13',from:'contours',to:'map',port:'lines'},{id:'e14',from:'sample',to:'table',port:'points'}]});
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));

test('a second raster dropped on Contour lines is added; both are traced at a table’s level; each point is read from the raster that holds it',async({page})=>{
  test.setTimeout(150000);
  const errors=collectPageErrors(page);
  const tiles={30:cone(30,1000),31:cone(31,800)};
  await page.route(/elevationeuwest\.blob\.core\.windows\.net/,route=>serveRange(route,tiles[route.request().url().includes('E031')?31:30]));
  await page.route(/planetarycomputer\.microsoft\.com\/api\/sas\/v1\/token/,route=>route.fulfill({status:200,
    contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({token:'st=fixture&sig=none','msft:expiry':'2099-01-01T00:00:00Z'})}));
  await page.route(/tile\.openstreetmap\.org|basemaps|tiles/,route=>route.abort('failed'));
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.evaluate(f=>{localStorage.clear();localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(f));},flow());
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();

  // THE SECOND RASTER, DROPPED ON THE CANVAS's "+ Add an input" while the first is held: added as raster_2, the first kept.
  const source=page.locator('.react-flow__node[data-id="r31"] [data-handleid="out"]');
  const target=page.locator('.react-flow__node[data-id="contours"] [data-handleid="layer"]');
  await expect(source).toBeVisible();await expect(target).toBeVisible();
  // The canvas fits itself to the view once loaded: measure the handles once they have stopped moving.
  const settled=async l=>{let last='';for(;;){const box=JSON.stringify(await l.boundingBox());if(box===last)return JSON.parse(box);last=box;await page.waitForTimeout(250);}};
  const a=await settled(source),b=await settled(target);
  await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:20});await page.mouse.up();
  await expect.poll(async()=>(await stored(page)).edges.filter(e=>e.to==='contours').map(e=>`${e.from}>${e.port}`).sort())
    .toEqual(['r30>raster','r31>raster_2']);
  expect((await stored(page)).nodes.find(n=>n.id==='contours').params.rasterCount).toBe(2);

  // THE LEVELS FROM A TABLE: connected in the Inspector, its column chosen in Configure….
  await page.locator('.react-flow__node[data-id="contours"]').click();
  await page.locator('#inspector select[data-connect-port="levels"]').selectOption('levels');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:90000});
  await page.locator('.react-flow__node[data-id="contours"]').click();
  await page.locator('#configure-step').click();
  // PR #41's REVIEW, finding 1: with no column chosen, the dialog names the column the run will read, the table's own.
  await expect(page.locator('#contour-dialog')).toContainText('At each level in "level_m" of “Levels”');
  // Finding 3: a negative tolerance is refused with a table on levels, as without one.
  await page.locator('#contour-shape').selectOption('simplified');
  await page.locator('#contour-tolerance').fill('-5');
  await page.locator('#contour-tolerance').dispatchEvent('change');
  await expect(page.locator('#contour-dialog #config-apply')).toBeDisabled();
  await expect(page.locator('#contour-dialog')).toContainText('The tolerance must be 0 or more metres.');
  await page.locator('#contour-shape').selectOption('traced');
  await page.locator('#contour-level-column').selectOption('level_m');
  await expect(page.locator('#contour-dialog')).toContainText('At each level in "level_m" of “Levels”');
  await page.locator('#contour-dialog #config-apply').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:90000});
  await page.locator('.react-flow__node[data-id="contours"]').click();
  // A circle round each cone at 500 m: two closed lines, one from each raster.
  await expect(page.locator('#inspector')).toContainText('at the level in "level_m" of “Levels”, 500 m: 2 lines at 1 level, 2 of them closed');
  await expect(page.locator('#inspector')).toContainText('The rasters, 2 traced at the same levels, run from 0 to 1000 m.');

  // EACH POINT FROM THE RASTER THAT HOLDS IT: the west top from the first, the east top from the second, the third outside.
  await page.locator('.react-flow__node[data-id="sample"]').click();
  await expect(page.locator('#inspector')).toContainText('2 points given a value; 0 on no data, 1 outside the rasters, 0 without a location.');
  await expect(page.locator('#inspector')).toContainText('2 rasters were read in order, each point taking its value from the first that holds one there: 1 from raster 1, 1 from raster 2.');
  expect(errors).toEqual([]);
});

/** ANOTHER RASTER FROM THE INSPECTOR (2026-12-10). Only a drop on the canvas added a second raster; the raster's own list
 *  replaces what it holds. The sea-level example's fifth workflow reads Manila's and Surigao's grids in one step, and is
 *  built from the Inspector, as a person who cannot hit a small port builds it. */
test('a second raster chosen under Add another raster in the Inspector is added beside the first, not swapped in',async({page})=>{
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.evaluate(f=>{localStorage.clear();localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(f));},flow());
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="contours"]').click();
  const another=page.locator('#inspector #connect-another-raster');
  await expect(another).toBeVisible();
  await expect(page.locator('#inspector label[for="connect-another-raster"]')).toHaveText('Add another raster');
  await another.selectOption('r31');
  await expect.poll(async()=>(await stored(page)).edges.filter(e=>e.to==='contours'&&/^raster/.test(e.port)).map(e=>`${e.from}>${e.port}`).sort())
    .toEqual(['r30>raster','r31>raster_2']);
  expect((await stored(page)).nodes.find(n=>n.id==='contours').params.rasterCount).toBe(2);
});
