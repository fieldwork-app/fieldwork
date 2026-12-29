import {test,expect} from './fixtures.mjs';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {collectPageErrors} from './page-errors.mjs';
import {runOpened} from './run-opened.mjs';
import {importWorkflow} from './import-workflow.mjs';

/** LAND AREA PER UNIT, THEN A RATE PER KM² OF IT (TODO item 42; the practitioner, 2026-12-26, chose per unit, then Rate).
 *  Rutsiro and Huye districts, Rwanda, picked from the level the boundaries repository holds with its lakes: a Polygon
 *  layer of their units carries each one's area, lakes and land as the held list gives them (Rutsiro is 1,160.852 km², of
 *  which 495.862 km² is Lake Kivu and 0.085 km² river outside it; Huye has neither), and Rate with a denominator divides by land_km2. The repository
 *  beside this one stands in for the network. */
test.use({serviceWorkers:'block'});
const REPO=new URL('../../boundaries/',import.meta.url).pathname;
const skip=existsSync(REPO+'RWA/ADM2/water/hydrolakes')?false:'boundaries is not checked out beside this repository.';
const RUTSIRO='39286606B49553879902836',HUYE='39286606B50862047870193';

test('a layer of held units carries their land, and Rate divides by it per km²',async({page})=>{test.skip(!!skip,skip);
  test.setTimeout(120_000);
  const errors=collectPageErrors(page);
  const parts=readdirSync(REPO+'RWA/ADM2/parts/').filter(f=>f.endsWith('.geojson')).flatMap(f=>JSON.parse(readFileSync(REPO+'RWA/ADM2/parts/'+f,'utf8')).features);
  const shape=id=>parts.find(f=>f.properties.shapeID===id).geometry;
  const polygons=[RUTSIRO,HUYE].flatMap(id=>{const g=shape(id);return g.type==='Polygon'?[g.coordinates]:g.coordinates;});
  const units=[RUTSIRO,HUYE].flatMap(id=>{const g=shape(id),n=g.type==='Polygon'?1:g.coordinates.length;
    return Array.from({length:n},()=>({id,name:id===RUTSIRO?'Rutsiro':'Huye'}));});
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/boundaries/,route=>{
    const path=new URL(route.request().url()).pathname.split('/').slice(4).join('/');
    route.fulfill({status:200,body:readFileSync(REPO+path)});});
  await page.route(/tile\.openstreetmap\.org/,route=>route.abort('failed'));
  const workflow={schema:'fieldwork/workflow/1',name:'Rutsiro and Huye',exampleId:'blank',nodes:[
    {id:'area',type:'study_area',x:20,y:20,params:{label:'Two districts',source:'drawn',selectionMode:'polygon',
      geometry:{type:'MultiPolygon',coordinates:polygons},
      boundary:{boundaryID:'RWA-ADM2-39286606',unitID:`${RUTSIRO} ${HUYE}`,unitName:'Rutsiro, Huye',source:'geoBoundaries',licence:'CC BY 4.0',units}}},
    {id:'units',type:'polygon_input',x:320,y:20,params:{label:'Districts',inputMethod:'areas',data:{features:[]}}},
    {id:'rate',type:'rate',x:620,y:20,params:{label:'Lakes per land',source:'polygons',numeratorField:'lakes',denominatorField:'land_km2',
      groupBy:'name',denominatorUnit:'km²',rateKind:'ratio',multiplier:1000,minimumDenominator:0,numeratorPeriod:'HydroLAKES 1.0',denominatorVintage:'boundaries list'}},
    {id:'out',type:'table_output',x:920,y:20,params:{label:'Table'}}],
    edges:[{id:'e1',from:'area',to:'units',port:'area'},{id:'e2',from:'units',to:'rate',port:'records'},{id:'e3',from:'rate',to:'out',port:'table'}]};
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await importWorkflow(page,workflow);
  await runOpened(page,{timeout:90000});
  await page.locator('[data-view="rules"]').click();
  const download=page.waitForEvent('download');await page.locator('#download-evidence').click();
  const evidence=JSON.parse(await readFile(await (await download).path(),'utf8'));
  const layer=evidence.receipts.find(r=>r.nodeId==='units');
  expect(layer.facts).toMatch(/fw:unitAreasFrom <https:\/\/raw\.githubusercontent\.com\/digital-twin-ph\/boundaries\/[0-9a-f]{40}\/RWA\/ADM2\/water\/hydrolakes\/units\.csv>/);
  expect(layer.facts).toMatch(/fw:landAreaCount 2\b/);
  // RIVER AREAS LEFT OUT TOO, where the level is held with OpenStreetMap's: Rutsiro's 0.085 km² not already Lake Kivu.
  expect(layer.facts).toMatch(/fw:riverAreasFrom <https:\/\/raw\.githubusercontent\.com\/digital-twin-ph\/boundaries\/[0-9a-f]{40}\/RWA\/ADM2\/water\/osm-riverbanks\/units\.csv>/);
  expect(layer.method).toContain('Open Data Commons Open Database License 1.0 (ODbL 1.0), © OpenStreetMap contributors');
  expect(layer.method).toContain('a river mapped only as a line has no area and is not left out');
  // THE RATE, per 1,000 km² of land: Rutsiro's one lake over its 664.905 km² (1,160.852 less 495.862 of lake and 0.085 of
  // river), Huye's none over 581.068.
  const rate=evidence.receipts.find(r=>r.nodeId==='rate');
  expect(rate.method).toContain('per 1,000 km²');
  await page.locator('[data-view="results"]').click();
  const shown=page.locator('main table').filter({hasText:'Rutsiro'}).first();
  const lines=(await shown.innerText()).trim().split('\n').map(l=>l.split('\t'));
  const row=name=>lines.find(l=>l[0]===name);
  expect(lines[0][0]).toBe('name');
  expect(Number(row('Rutsiro')[1])).toBeCloseTo(1000/664.905,6);
  expect(Number(row('Huye')[1])).toBe(0);
  // THE DIALOG OFFERS THE LAYER'S COLUMNS after the run, land_km2 among them, and refuses a proportion per km².
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="rate"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const d=page.locator('#rate-config');
  await expect(d.locator('#rate-denominator option[value="land_km2"]')).toHaveCount(1);
  await expect(d.locator('#rate-denominator')).toHaveValue('land_km2');
  await expect(d.locator('#rate-unit')).toHaveValue('km²');
  await d.locator('#rate-kind').selectOption('proportion');
  await expect(d.locator('.config-message-slot')).toContainText('A count per km² is a ratio');
  expect(errors).toEqual([]);
});

