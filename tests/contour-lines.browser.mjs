import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';
import {writeArrayBuffer} from 'geotiff';
import {serveRange} from './fixtures/s5p-fixture.mjs';

/** CONTOUR LINES (experiment 250). A Copernicus-shaped DEM file made here, a cone 1,000 m high in a 1° square, read by
 *  Raster input from a catalog search's files, traced every 100 m, and drawn by Map: on the figure with its key and
 *  labels, and on the interactive map, where the labels are placed again as the map moves. Configure… states the
 *  settings as they are changed. */
test.use({serviceWorkers:'block'});
const N=200,CELL=1/N,NAME='Copernicus_DSM_COG_30_N00_00_E030_00_DEM';
const cone=()=>Buffer.from(writeArrayBuffer(Float32Array.from({length:N*N},(_,i)=>Math.max(0,1000-10*Math.hypot(i%N-N/2,Math.floor(i/N)-N/2))),
  {width:N,height:N,BitsPerSample:[32],SampleFormat:[3],SamplesPerPixel:[1],PhotometricInterpretation:1,
    ModelPixelScale:[CELL,CELL,0],ModelTiepoint:[0,0,0,30,1,0],GTModelTypeGeoKey:2,GTRasterTypeGeoKey:2,GeographicTypeGeoKey:4326}));
const HREF=`https://elevationeuwest.blob.core.windows.net/copernicus-dem/COP90_hh/${NAME}.tif`;
const square=[[[30.1,0.1],[30.9,0.1],[30.9,0.9],[30.1,0.9],[30.1,0.1]]];
const flow=presentation=>({schema:'fieldwork/workflow/1',exampleId:'blank',name:'A hill',nodes:[
  {id:'area',type:'study_area',x:20,y:20,params:{label:'Hill',source:'drawn',selectionMode:'polygon',geometry:{type:'MultiPolygon',coordinates:[square]}}},
  {id:'product',type:'find_satellite_products',x:20,y:220,params:{label:'Elevation',topic:'elevation',route:'pc-cop-dem-glo-90'}},
  {id:'search',type:'search_satellite_catalog',x:320,y:220,params:{label:'DEM',from:'',until:'',search:{catalog:'https://planetarycomputer.microsoft.com/api/stac/v1',
    collection:'cop-dem-glo-90',productType:null,bbox:[30.1,0.1,30.9,0.9],from:'',until:'',returned:1,truncated:false,requests:1,
    searchedAt:'2026-12-09T00:00:00Z',timeless:true,items:[{id:NAME,datetime:'2021-04-22T00:00:00Z',bbox:[30,0,31,1],platform:'TanDEM-X',
      stream:null,orbit:null,files:[{key:'data',host:'elevationeuwest.blob.core.windows.net',href:HREF,
        type:'image/tiff; application=geotiff; profile=cloud-optimized',roles:['data']}]}]}}},
  {id:'surface',type:'raster_input',x:620,y:220,params:{label:'DEM as a raster',source:'satellite-files',layer:'surface'}},
  {id:'contours',type:'contour_lines',x:920,y:220,params:{label:'Contour lines',interval:100,base:0,majorEvery:5,shape:'smoothed',toleranceM:45}},
  {id:'map',type:'map_output',x:1220,y:220,params:{label:'Map',basemap:'none',...(presentation?{presentation}:{})}}],
  edges:[{id:'e1',from:'product',to:'search',port:'product'},{id:'e2',from:'area',to:'search',port:'area'},
    {id:'e3',from:'area',to:'surface',port:'area'},{id:'e4',from:'search',to:'surface',port:'files'},
    {id:'e5',from:'surface',to:'contours',port:'raster'},{id:'e6',from:'area',to:'map',port:'area'},{id:'e7',from:'contours',to:'map',port:'lines'}]});
const seed=async(page,workflow)=>{
  const bytes=cone();
  await page.route(/elevationeuwest\.blob\.core\.windows\.net/,route=>serveRange(route,bytes));
  await page.route(/planetarycomputer\.microsoft\.com\/api\/sas\/v1\/token/,route=>route.fulfill({status:200,
    contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({token:'st=fixture&sig=none','msft:expiry':'2099-01-01T00:00:00Z'})}));
  await page.route(/tile\.openstreetmap\.org|basemaps|tiles/,route=>route.abort('failed'));
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.evaluate(f=>{localStorage.clear();localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(f));},workflow);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
};

test('a DEM read from satellite files is traced and drawn on the figure, with its key and labels of 14 px or more',async({page})=>{
  test.setTimeout(120000);
  const errors=collectPageErrors(page);
  await seed(page,flow());
  await page.locator('[data-view="results"]').click();
  const map=page.locator('#map');
  // The cone crossed every 100 m; the study area's window cuts the outer rings at its edges, so some lines are open.
  await expect(map.locator('path[data-contour]')).not.toHaveCount(0);
  await expect(page.locator('#map-communication-key')).toContainText('Contour lines every 100 m, thicker every 500 m');
  const label=map.locator('[data-contour-label]').first();
  await expect(label).toHaveText('500');
  expect(Number(await label.evaluate(t=>parseFloat(getComputedStyle(t).fontSize)))).toBeGreaterThanOrEqual(14);
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="contours"]').click();
  await expect(page.locator('#inspector')).toContainText('16 lines at 11 levels, 8 of them closed');
  await map.screenshot({path:'test-results/contour-lines-figure.png'}).catch(()=>{});
  expect(errors).toEqual([]);
});

test('on the interactive map the labels are placed again when the map is zoomed',async({page})=>{
  test.setTimeout(120000);
  const errors=collectPageErrors(page);
  await seed(page,flow('interactive'));
  await page.locator('[data-view="results"]').click();
  const labels=page.locator('.catchment-leaflet .contour-label');
  await expect(labels).not.toHaveCount(0,{timeout:30000});
  await expect(labels.first()).toHaveText('500');
  const where=()=>labels.first().evaluate(e=>e.getBoundingClientRect().left);
  const before=await where();
  await page.locator('.catchment-leaflet .leaflet-control-zoom-in').click();
  await expect.poll(where,{timeout:10000}).not.toBe(before);
  await expect(labels.first()).toHaveText('500');
  expect(Number(await labels.first().locator('span').evaluate(s=>parseFloat(getComputedStyle(s).fontSize)))).toBeGreaterThanOrEqual(14);
  expect(errors).toEqual([]);
});

test('Configure… states the settings as they change, and Apply keeps them',async({page})=>{
  test.setTimeout(120000);
  const errors=collectPageErrors(page);
  await seed(page,flow());
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="contours"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#contour-dialog');
  await expect(dialog).toContainText('Every 100 from 0');
  await expect(dialog).toContainText('The last run:');
  await dialog.locator('#contour-interval').fill('250');await dialog.locator('#contour-interval').dispatchEvent('change');
  await expect(dialog).toContainText('Every 250 from 0');
  await dialog.locator('#contour-shape').selectOption('traced');
  await expect(dialog.locator('#contour-tolerance')).toHaveCount(0);
  await dialog.locator('#contour-levels').fill('100, x');await dialog.locator('#contour-levels').dispatchEvent('change');
  await expect(dialog).toContainText('The levels must be numbers, separated by commas.');
  await dialog.locator('#contour-levels').fill('');await dialog.locator('#contour-levels').dispatchEvent('change');
  await dialog.locator('#config-apply').click();
  await expect(dialog).toHaveCount(0,{timeout:30000});
  await expect.poll(()=>page.evaluate(()=>{const p=JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='contours').params;
    return `${p.interval} ${p.shape} ${p.levels?.length??0}`;})).toBe('250 traced 0');
  expect(errors).toEqual([]);
});

/** THE AREA BELOW EACH LEVEL, AS POLYGONS (2026-12-10): chosen in Configure…, drawn on the map as a polygon layer. The
 *  cone stands above 500 m in its middle only, so below 500 is the window with a hole. */
test('Contour lines gives the area below a level as polygons, drawn on the map, and Configure… offers it',async({page})=>{
  test.setTimeout(120000);
  const errors=collectPageErrors(page);
  const below=flow();
  Object.assign(below.nodes.find(n=>n.id==='contours').params,{yields:'below',levels:[500],majorEvery:0,shape:'traced',toleranceM:0});
  below.edges.find(e=>e.id==='e7').port='polygons';
  await seed(page,below);
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="contours"]').click();
  await expect(page.locator('#inspector .standard-sentence')).toContainText('The area below each level, as polygons');
  await expect(page.locator('#inspector .standard-result')).toContainText('The area below 500');
  await expect(page.locator('#inspector .standard-result')).toContainText('1 polygon');
  await page.locator('[data-view="results"]').click();
  await expect(page.locator('#map path').first()).toBeVisible();
  await expect(page.locator('#map')).toContainText('Below 500');
  // Back to lines in Configure…: the line's own fields return.
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="contours"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#contour-dialog');
  await expect(dialog.locator('#contour-shape')).toHaveCount(0);await expect(dialog.locator('#contour-major')).toHaveCount(0);
  await dialog.locator('#contour-yields').selectOption('lines');
  await expect(dialog.locator('#contour-shape')).toHaveCount(1);
  // The Map takes these as polygons: the dialog says the connection goes, and Apply removes it.
  await expect(dialog).toContainText('The connection to “Map” takes polygons: Apply removes it.');
  await dialog.locator('#config-apply').click();await expect(dialog).toHaveCount(0,{timeout:30000});
  await expect.poll(()=>page.evaluate(()=>{const w=JSON.parse(localStorage.getItem('fieldwork-workflow-v1'));
    return `${w.nodes.find(n=>n.id==='contours').params.yields??'lines'} ${w.edges.some(e=>e.id==='e7')}`;})).toBe('lines false');
  expect(errors).toEqual([]);
});

/** DEPTH IN BANDS, IN BLUES (2026-12-10, the practitioner: "can we shade what's below the 2100 level in shades of blue?",
 *  "Depth, in bands"): a band step set in Configure…, and the map shades each band by its depth in ColorBrewer's Blues,
 *  darker for deeper, its key naming the depth below the level. The cone's slopes give bands every 100 m below 500. */
test('bands below a level are drawn in blues, darker for deeper, and keyed by depth',async({page})=>{
  test.setTimeout(120000);
  const errors=collectPageErrors(page);
  const below=flow();
  Object.assign(below.nodes.find(n=>n.id==='contours').params,{yields:'below',levels:[500],majorEvery:0,shape:'traced',toleranceM:0});
  below.edges.find(e=>e.id==='e7').port='polygons';
  await seed(page,below);
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="contours"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#contour-dialog');
  await dialog.locator('#contour-band-step').fill('-1');await dialog.locator('#contour-band-step').dispatchEvent('change');
  await expect(dialog).toContainText('Bands below each level are a step greater than 0');
  await dialog.locator('#contour-band-step').fill('100');await dialog.locator('#contour-band-step').dispatchEvent('change');
  await expect(dialog).toContainText('with bands every 100 below each level, shaded by depth');
  await dialog.locator('#config-apply').click();await expect(dialog).toHaveCount(0,{timeout:30000});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="results"]').click();
  const fills=await page.locator('#map [data-catchment]').evaluateAll(ps=>ps.map(p=>p.getAttribute('fill')));
  const blues=['#eff3ff','#bdd7e7','#6baed6','#3182bd','#08519c'];
  expect(fills.length).toBeGreaterThan(1);
  for(const f of fills)expect(blues).toContain(f);
  await expect(page.locator('#map')).toContainText(/Depth below the level/);
  await expect(page.locator('#map')).toContainText(/At least 100/);
  expect(errors).toEqual([]);
});

test('contours wired beside the raster they trace are drawn over its cells, not only named in the key',async({page})=>{
  // Reported 2026-12-14 on the sea-level example: the Map over a raster drew its cells and points, and its key named the
  // contours, but the raster renderer never drew a line layer.
  test.setTimeout(120000);
  const errors=collectPageErrors(page);
  const f=flow();f.edges.push({id:'e8',from:'surface',to:'map',port:'raster'});
  await seed(page,f);
  await page.locator('[data-view="results"]').click();
  const map=page.locator('#map');
  await expect(map.locator('image')).not.toHaveCount(0);
  await expect(page.locator('#map-communication-key')).toContainText('Contour lines every 100 m, thicker every 500 m');
  await expect(map.locator('path[data-contour]')).not.toHaveCount(0);
  await expect(map.locator('[data-contour-label]').first()).toHaveText('500');
  expect(errors).toEqual([]);
});

test('contours switched off in Manage layers are not drawn over the raster on the Results tab',async({page})=>{
  // Gemini's review of PR #51, 2026-12-14: the Results tab's static map hid only what its own checkboxes switched off,
  // so a line layer turned off in Manage layers was left out of the key and Notes and still drawn here.
  test.setTimeout(120000);
  const errors=collectPageErrors(page);
  const f=flow();f.edges.push({id:'e8',from:'surface',to:'map',port:'raster'});
  f.nodes.find(n=>n.id==='map').params.layers={lines:{drawn:false}};
  await seed(page,f);
  await page.locator('[data-view="results"]').click();
  const map=page.locator('#map');
  await expect(map.locator('image')).not.toHaveCount(0);
  await expect(map.locator('path[data-contour]').first()).toBeHidden();
  expect(await map.locator('path[data-contour]').evaluateAll(ps=>ps.filter(p=>p.getBoundingClientRect().width>0).length)).toBe(0);
  expect(errors).toEqual([]);
});

test('settings that would take more than three seconds to trace are asked about, in Configure… and in a run',async({page})=>{
  // The practitioner, 2026-12-14: "Ask when above 1 sec", then "up the 1s to 3s". The first level traced is timed, and the rest asked about.
  test.setTimeout(180000);
  const errors=collectPageErrors(page);
  await seed(page,flow());
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="contours"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#contour-dialog');
  await expect(dialog.locator('#contour-preview')).toHaveCount(1);
  // AN INTERVAL OF A HUNDRED-MILLIONTH: ten billion levels, asked about, not traced and not "Invalid array length".
  await dialog.locator('#contour-interval').fill('0.0000001');await dialog.locator('#contour-interval').dispatchEvent('change');
  await expect(dialog.locator('[data-contour-ask]')).toContainText(/^[\d,]+ more levels over [\d,]+ cells: about .* to trace on this device, timed on the first\./);
  await expect(dialog.locator('[data-contour-draw-anyway]')).toHaveText('Draw anyway');
  await expect(dialog.locator('#contour-preview')).toHaveCount(0);
  // Settings back where they trace quickly: drawn, without asking.
  await dialog.locator('#contour-interval').fill('100');await dialog.locator('#contour-interval').dispatchEvent('change');
  await expect(dialog.locator('#contour-preview')).toHaveCount(1);
  await expect(dialog.locator('[data-contour-ask]')).toHaveCount(0);
  // APPLIED AND RUN: the run asks too; declined, the step stops and says why.
  await dialog.locator('#contour-interval').fill('0.0000001');await dialog.locator('#contour-interval').dispatchEvent('change');
  await dialog.locator('#config-apply').click();
  let asked='';page.once('dialog',d=>{asked=d.message();void d.dismiss();});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run failed',{timeout:60000});
  expect(asked).toMatch(/^Contour lines: [\d,]+ more levels .* Trace them\?$/);
  await expect(page.locator('#toast')).toContainText('Not traced, as asked.');
  expect(errors).toEqual([]);
});

test('Configure… draws the lines its settings give over the raster, beside the settings, and draws them again as they change',async({page})=>{
  // The practitioner, 2026-12-14: "I also noticed that there is no preview for contour lines widget".
  test.setTimeout(120000);
  const errors=collectPageErrors(page);
  await page.setViewportSize({width:1400,height:900});
  await seed(page,flow());
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="contours"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#contour-dialog');
  const drawn=dialog.locator('#contour-preview');
  await expect(drawn.locator('image')).toHaveCount(1);
  // The cone every 100 m: 10 levels, 500 the one major line.
  await expect(drawn.locator('path[data-contour="major"]')).toHaveCount(1);
  await expect(drawn.locator('[data-contour-label]').first()).toHaveText('500');
  // BESIDE, NOT BELOW: the drawing starts right of the settings and its top is level with theirs.
  const settings=await dialog.locator('#contour-interval').boundingBox(),picture=await drawn.boundingBox();
  expect(picture.x).toBeGreaterThan(settings.x+settings.width);
  expect(picture.y).toBeLessThan(settings.y+settings.height);
  // AT 14 PX ON THE SCREEN, as on a map: drawn one unit to a pixel, not shrunk into the column.
  const label=drawn.locator('[data-contour-label]').first();
  expect(await label.evaluate(t=>t.getBoundingClientRect().height)).toBeGreaterThanOrEqual(14);
  await expect(dialog.locator('.config-beside-preview')).toContainText('11 levels, 16 lines, 8 of them closed.');
  await dialog.locator('#contour-major').selectOption('0');
  await expect(drawn.locator('path[data-contour="major"]')).toHaveCount(0);
  await dialog.locator('#contour-interval').fill('250');await dialog.locator('#contour-interval').dispatchEvent('change');
  await expect(dialog.locator('.config-beside-preview')).toContainText('5 levels,');
  await expect(drawn.locator('[data-contour-label]',{hasText:'750'})).not.toHaveCount(0);
  await expect(drawn.locator('[data-contour-label]',{hasText:'600'})).toHaveCount(0);
  // THE AREA BELOW, IN BANDS AS THE RUN MAKES THEM (Gemini's review of PR #51: the band step changed nothing drawn).
  await dialog.locator('#contour-yields').selectOption('below');
  const below=dialog.locator('#contour-preview path[data-contour-below]');
  await expect(below).not.toHaveCount(0);
  const levelsOnly=await below.count();
  await dialog.locator('#contour-band-step').fill('100');await dialog.locator('#contour-band-step').dispatchEvent('change');
  await expect.poll(()=>below.count()).toBeGreaterThan(levelsOnly);
  expect(errors).toEqual([]);
});
