import {test,expect} from './fixtures.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {collectPageErrors} from './page-errors.mjs';

/** FROM A QUESTION TO THE FILES (experiment 179): Find satellite products, then Search a satellite catalog over the NYC
 *  example's own study area, the five boroughs. Planetary Computer is stubbed here so the test needs no network;
 *  SATELLITE_LIVE=1 lets it reach the real catalog, which is how the live search was checked. */
test.use({serviceWorkers:'block'});

const BUNDLE=new URL('../../example-2025-nyc-ozone/fieldwork-project.json.gz',import.meta.url);
const skip=existsSync(BUNDLE)?false:'example-2025-nyc-ozone is not checked out beside this repository.';
const item=(id,type,dt,bbox)=>({type:'Feature',stac_version:'1.0.0',id,bbox,geometry:null,
  properties:{datetime:dt,platform:'Sentinel-5P','s5p:product_type':type},
  assets:{product:{href:`https://sentinel5euwest.blob.core.windows.net/sentinel-5p/${id}.nc`,type:'application/x-netcdf',roles:['data']}}});

test('a NO2 product, the five boroughs, and the overpasses of 7 June 2023, each with its access facts',async({page})=>{test.skip(!!skip,skip);
  const errors=collectPageErrors(page);
  const project=JSON.parse(gunzipSync(readFileSync(BUNDLE)));
  const city=project.workflows.find(w=>w.document.name==='Where was the air measured?').document.nodes.find(n=>n.type==='study_area');
  if(!process.env.SATELLITE_LIVE)
    await page.route(/planetarycomputer\.microsoft\.com\/api\/stac\/v1\/collections\/sentinel-5p-l2-netcdf\/items/,route=>route.fulfill({
      status:200,contentType:'application/geo+json',headers:{'access-control-allow-origin':'*'},
      body:JSON.stringify({type:'FeatureCollection',links:[],features:[
        item('S5P_NRTI_L2__NO2____20230607T172349','L2__NO2___','2023-06-07T17:23:49Z',[-90,30,-65,50]),
        item('S5P_NRTI_L2__NO2____20230607T162845','L2__NO2___','2023-06-07T16:28:45Z',[-80,35,-60,48]),
        item('S5P_NRTI_L2__O3_____20230607T172349','L2__O3____','2023-06-07T17:23:49Z',[-90,30,-65,50])]})}));
  await page.goto('/');
  await page.evaluate(({city})=>{
    const w={schema:'fieldwork/workflow/1',name:'Where was the air measured, from space?',nodes:[
      {id:'city',type:'study_area',x:40,y:40,params:city.params},
      {id:'product',type:'find_satellite_products',x:40,y:220,params:{label:'NO₂ product',topic:'no2',route:'pc-s5p-no2'}},
      {id:'search',type:'search_satellite_catalog',x:340,y:120,params:{label:'NO₂ overpasses',from:'',until:''}}],
      edges:[{id:'e1',from:'product',to:'search',port:'product'},{id:'e2',from:'city',to:'search',port:'area'}]};
    localStorage.clear();localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(w));
    localStorage.setItem('fieldwork-examples-v1',JSON.stringify({blank:w}));},{city});
  await page.goto('/?example=blank');
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="search"]').click();
  await expect(page.locator('#inspector-content')).toContainText('Not searched yet');
  await page.locator('#configure-step').click();
  const dialog=page.locator('#satellite-catalog-dialog');
  await expect(dialog).toContainText('Sentinel-5P · TROPOMI NO₂ (Planetary Computer)');
  await expect(dialog).toContainText('Study area extent: W -74.2');
  await dialog.locator('#cat-from').fill('2023-06-07');await dialog.locator('#cat-from').dispatchEvent('change');
  await dialog.locator('#cat-until').fill('2023-06-07');await dialog.locator('#cat-until').dispatchEvent('change');
  await dialog.locator('#cat-search').click();
  await expect(dialog.locator('.satellite-items li')).toHaveCount(2,{timeout:30000});
  await expect(dialog.locator('.satellite-coverage .footprint')).toHaveCount(2);
  await expect(dialog).toContainText('2 L2__NO2___ items in sentinel-5p-l2-netcdf over the study area from 2023-06-07 to 2023-06-07');
  // Inspect: access facts from the product, attribution with the year, and what is not known.
  await expect(dialog).toContainText('No account (anonymous token)');
  await expect(dialog).toContainText('Contains modified Copernicus Sentinel data 2023');
  await expect(dialog).toContainText('not known until a reader opens the file');
  await expect(dialog.locator('a[href="https://doi.org/10.5270/S5P-9bnp8q8"]')).toBeVisible();
  await page.screenshot({path:'test-results/search-satellite-catalog.png'});
  await dialog.locator('[data-cat-keep]').nth(1).uncheck();
  await dialog.locator('#config-apply').click();
  await expect(page.locator('#inspector-content')).toContainText('2 found, 1 kept');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));
  expect(saved.nodes.find(n=>n.id==='search').params.kept).toHaveLength(1);
  expect(errors).toEqual([]);
});

test('with no Study area, the area is typed in the dialog, checked as typed, drawn, and searched',async({page})=>{
  const errors=collectPageErrors(page);
  const requested=[];
  await page.route(/planetarycomputer\.microsoft\.com\/api\/stac\/v1\/collections\/sentinel-5p-l2-netcdf\/items/,route=>{requested.push(route.request().url());
    return route.fulfill({status:200,contentType:'application/geo+json',headers:{'access-control-allow-origin':'*'},
      body:JSON.stringify({type:'FeatureCollection',links:[],features:[item('S5P_OFFL_L2__NO2____20230607T172349','L2__NO2___','2023-06-07T17:23:49Z',[-90,30,-65,50])]})});});
  await page.goto('/');
  await page.evaluate(()=>{
    const w={schema:'fieldwork/workflow/1',name:'Typed extent',nodes:[
      {id:'product',type:'find_satellite_products',x:40,y:220,params:{label:'NO₂ product',topic:'no2',route:'pc-s5p-no2'}},
      {id:'search',type:'search_satellite_catalog',x:340,y:120,params:{label:'NO₂ overpasses',from:'',until:''}}],
      edges:[{id:'e1',from:'product',to:'search',port:'product'}]};
    localStorage.clear();localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(w));
    localStorage.setItem('fieldwork-examples-v1',JSON.stringify({blank:w}));});
  await page.goto('/?example=blank');
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="search"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#satellite-catalog-dialog');
  const search=dialog.locator('#cat-search');
  await expect(dialog.locator('.satellite-box [role="status"]')).toContainText('Type all four edges');
  await expect(search).toBeDisabled();
  await dialog.locator('#cat-west').fill('-74.26');await dialog.locator('#cat-south').fill('40.49');
  await dialog.locator('#cat-north').fill('40.92');await dialog.locator('#cat-east').fill('-75');
  await expect(dialog.locator('.satellite-box [role="status"]')).toContainText('West must be less than east');
  await expect(search).toBeDisabled();
  await dialog.locator('#cat-east').fill('-73.70');await dialog.locator('#cat-east').dispatchEvent('change');
  await expect(dialog.locator('.satellite-coverage .study-area')).toHaveCount(1);
  await dialog.locator('#cat-from').fill('2023-06-07');await dialog.locator('#cat-from').dispatchEvent('change');
  await dialog.locator('#cat-until').fill('2023-06-07');await dialog.locator('#cat-until').dispatchEvent('change');
  await expect(search).toBeEnabled();
  await search.click();
  await expect(dialog).toContainText('1 L2__NO2___ item in sentinel-5p-l2-netcdf over the typed extent');
  expect(requested[0]).toContain('bbox=-74.26%2C40.49%2C-73.7%2C40.92');
  await dialog.locator('#config-apply').click();
  await expect(page.locator('#inspector-content')).toContainText('typed extent: W -74.26, S 40.49, E -73.7, N 40.92');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));
  expect(saved.nodes.find(n=>n.id==='search').params.box).toEqual([-74.26,40.49,-73.7,40.92]);
  expect(errors).toEqual([]);
});

/** ONE SATELLITE KEPT, ALL ITS FILES AT ONCE (the practitioner, 2026-12-01, on the sixteen-year Rio workflow: "This
 *  workflow is still slow"). It read 2,891 MODIS files and kept Terra's rows only; a file at a time, nobody could drop
 *  Aqua's 1,443. Where a search finds more than one platform, a box for each keeps or drops all its files. */
test('a search finding Terra and Aqua keeps or drops each satellite\'s files at once',async({page})=>{
  const errors=collectPageErrors(page);
  const modis=(id,platform,dt)=>({type:'Feature',stac_version:'1.0.0',id,bbox:[-44,-23,-42,-21],geometry:null,
    properties:{datetime:dt,platform},assets:{LST_Day_1km:{href:`https://modiseuwest.blob.core.windows.net/modis-061/${id}_LST_Day_1km.tif`,type:'image/tiff',roles:['data']}}});
  await page.route(/planetarycomputer\.microsoft\.com\/api\/stac\/v1\/collections\/modis-11A2-061\/items/,route=>route.fulfill({
    status:200,contentType:'application/geo+json',headers:{'access-control-allow-origin':'*'},
    body:JSON.stringify({type:'FeatureCollection',links:[],features:[
      modis('MOD11A2.A2024001.h13v11.061','terra','2024-01-01T00:00:00Z'),modis('MOD11A2.A2024009.h13v11.061','terra','2024-01-09T00:00:00Z'),
      modis('MOD11A2.A2024017.h13v11.061','terra','2024-01-17T00:00:00Z'),
      modis('MYD11A2.A2024001.h13v11.061','aqua','2024-01-01T00:00:00Z'),modis('MYD11A2.A2024009.h13v11.061','aqua','2024-01-09T00:00:00Z')]})}));
  await page.goto('/');
  await page.evaluate(()=>{
    const w={schema:'fieldwork/workflow/1',name:'Ground temperature, one satellite',nodes:[
      {id:'product',type:'find_satellite_products',x:40,y:220,params:{label:'Land surface temperature',topic:'heat',route:'pc-modis-lst-8day'}},
      {id:'search',type:'search_satellite_catalog',x:340,y:120,params:{label:'MODIS over Rio',from:'',until:'',box:[-44,-23,-42,-21]}}],
      edges:[{id:'e1',from:'product',to:'search',port:'product'}]};
    localStorage.clear();localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(w));
    localStorage.setItem('fieldwork-examples-v1',JSON.stringify({blank:w}));});
  await page.goto('/?example=blank');
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="search"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#satellite-catalog-dialog');
  await dialog.locator('#cat-from').fill('2024-01-01');await dialog.locator('#cat-from').dispatchEvent('change');
  await dialog.locator('#cat-until').fill('2024-01-31');await dialog.locator('#cat-until').dispatchEvent('change');
  await dialog.locator('#cat-search').click();
  await expect(dialog.locator('.satellite-items li')).toHaveCount(5,{timeout:30000});
  const satellites=dialog.locator('.satellite-platforms');
  await expect(satellites).toContainText('terra · 3 of 3 files kept');
  await expect(satellites).toContainText('aqua · 2 of 2 files kept');
  // FILE BY FILE, THE SATELLITE'S BOX FOLLOWS (Copilot's review of PR #16): Aqua's two files unticked one at a time
  // untick its box, and toggling Terra then does not bring Aqua's back.
  for(const id of ['MYD11A2.A2024001.h13v11.061','MYD11A2.A2024009.h13v11.061'])
    await dialog.locator(`[data-cat-keep="${id}"]`).uncheck();
  await expect(satellites.locator('[data-cat-platform="aqua"]')).not.toBeChecked();
  await expect(satellites).toContainText('aqua · 0 of 2 files kept');
  await satellites.locator('[data-cat-platform="terra"]').uncheck();
  await satellites.locator('[data-cat-platform="terra"]').check();
  await expect(satellites).toContainText('aqua · 0 of 2 files kept');
  await expect(dialog.locator('[data-cat-keep]:checked')).toHaveCount(3);
  // BY KEYBOARD, THE PLACE IS KEPT (Copilot's review of PR #16): Space on a box redraws the dialog, and focus returns to
  // the same box, a satellite's or a file's.
  await satellites.locator('[data-cat-platform="aqua"]').focus();await page.keyboard.press('Space');
  await expect(satellites.locator('[data-cat-platform="aqua"]')).toBeFocused();
  await expect(satellites).toContainText('aqua · 2 of 2 files kept');
  await dialog.locator('[data-cat-keep="MYD11A2.A2024001.h13v11.061"]').focus();await page.keyboard.press('Space');
  await expect(dialog.locator('[data-cat-keep="MYD11A2.A2024001.h13v11.061"]')).toBeFocused();
  await satellites.locator('[data-cat-platform="aqua"]').uncheck();
  await dialog.locator('#config-apply').click();
  await expect(page.locator('#inspector-content .detail-row',{hasText:'Items'})).toContainText('5 found, 3 kept');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));
  expect(saved.nodes.find(n=>n.id==='search').params.kept.every(id=>id.startsWith('MOD11A2'))).toBe(true);
  expect(errors).toEqual([]);
});
