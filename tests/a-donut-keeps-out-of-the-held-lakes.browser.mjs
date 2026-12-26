import {test,expect} from './fixtures.mjs';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {collectPageErrors} from './page-errors.mjs';
import {runOpened} from './run-opened.mjs';
import {importWorkflow} from './import-workflow.mjs';
import {pointRelation} from '../build/spatial-predicates.js';

/** THE LAKES HELD FOR A PICKED STUDY AREA, USED WITHOUT BEING ASKED (TODO item 42; the practitioner, 2026-12-20, "Yes" to
 *  the plan). Rutsiro district, Rwanda, as the picker reads it from the boundaries repository, holds part of Lake Kivu.
 *  Points on its shore, moved 500 to 2,000 m, are drawn again where they land in the lake, and the receipt names
 *  HydroLAKES as the water's source. The repository beside this one stands in for the network. */
test.use({serviceWorkers:'block'});
const REPO=new URL('../../boundaries/',import.meta.url).pathname;
const skip=existsSync(REPO+'RWA/water/hydrolakes')?false:'boundaries is not checked out beside this repository.';
const RUTSIRO='39286606B49553879902836',KIVU=163;

function setup(){
  const parts=dir=>readdirSync(REPO+dir).filter(f=>f.endsWith('.geojson')).flatMap(f=>JSON.parse(readFileSync(REPO+dir+f,'utf8')).features);
  const rutsiro=parts('RWA/ADM2/parts/').find(f=>f.properties.shapeID===RUTSIRO).geometry;
  const kivu=parts('RWA/water/hydrolakes/parts/').find(f=>f.properties.Hylak_id===KIVU).geometry;
  // ON LAND, WITHIN ABOUT 1 KM OF THE LAKE: a point in the district and out of the lake, with the lake 0.009 degrees west.
  const ring=(rutsiro.type==='Polygon'?rutsiro.coordinates[0]:rutsiro.coordinates[0][0]);
  const xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]);
  const points=[];
  for(let y=Math.min(...ys);y<Math.max(...ys)&&points.length<40;y+=0.004)
    for(let x=Math.min(...xs);x<Math.max(...xs);x+=0.002){
      if(pointRelation([x,y],rutsiro)!=='Inside'||pointRelation([x,y],kivu)!=='Outside')continue;
      if(pointRelation([x-0.009,y],kivu)==='Inside'){points.push([x,y]);break;}
    }
  return {rutsiro,kivu,points};
}

test('a donut in a picked district keeps its points out of the lake held for it, and names the source',async({page})=>{test.skip(!!skip,skip);
  test.setTimeout(120_000);
  const errors=collectPageErrors(page);
  const {rutsiro,kivu,points}=setup();
  expect(points.length).toBeGreaterThan(20);
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/boundaries/,route=>{
    const path=new URL(route.request().url()).pathname.split('/').slice(4).join('/');
    route.fulfill({status:200,body:readFileSync(REPO+path)});});
  await page.route(/tile\.openstreetmap\.org/,route=>route.abort('failed'));
  const workflow={schema:'fieldwork/workflow/1',name:'Rutsiro',exampleId:'blank',nodes:[
    {id:'area',type:'study_area',x:20,y:20,params:{label:'Rutsiro',source:'drawn',selectionMode:'polygon',geometry:rutsiro,
      boundary:{boundaryID:'RWA-ADM2-39286606',unitID:RUTSIRO,unitName:'Rutsiro',source:'geoBoundaries',licence:'CC BY 4.0'}}},
    {id:'cases',type:'point_input',x:20,y:200,params:{label:'Cases',fields:[],data:{type:'FeatureCollection',
      features:points.map((p,i)=>({type:'Feature',id:`c${i}`,properties:{name:`c${i}`},geometry:{type:'Point',coordinates:p}}))}}},
    {id:'move',type:'donut_geomask',x:320,y:100,params:{label:'Moved',innerM:500,outerM:2000,seed:7}},
    {id:'map',type:'map_output',x:620,y:100,params:{label:'Map',presentation:'plot'}}],
    edges:[{id:'e1',from:'cases',to:'move',port:'points'},{id:'e2',from:'area',to:'move',port:'area'},
      {id:'e3',from:'move',to:'map',port:'points'},{id:'e4',from:'area',to:'map',port:'area'}]};
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await importWorkflow(page,workflow);
  await runOpened(page,{timeout:90000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="move"]').click();
  const inspector=page.locator('#inspector-content');
  await expect(inspector.locator('.standard-sentence')).toContainText('out of the lakes the boundaries repository holds for the study area');
  await expect(inspector.locator('[data-held-water]')).toContainText('from HydroLAKES 1.0');
  // THE RECEIPT NAMES THE SOURCE, and some draws landed in the lake and were drawn again.
  await page.locator('[data-view="rules"]').click();
  const download=page.waitForEvent('download');await page.locator('#download-evidence').click();
  const evidence=JSON.parse(await readFile(await (await download).path(),'utf8'));
  const facts=evidence.receipts.find(r=>r.nodeId==='move').facts;
  expect(facts).toMatch(/fw:waterSource "HydroLAKES 1\.0"/);
  expect(facts).toMatch(/fw:heldIn "boundaries@[0-9a-f]{40} RWA ADM2"/);
  expect(Number(facts.match(/fw:redrawCount (\d+)/)[1])).toBeGreaterThan(0);
  // NO MOVED POINT IS IN THE LAKE.
  const moved=[...facts.matchAll(/POINT \(([-\d.]+) ([-\d.]+)\)/g)].map(m=>[Number(m[1]),Number(m[2])]);
  expect(moved.length).toBe(points.length);
  expect(moved.filter(p=>pointRelation(p,kivu)!=='Outside')).toEqual([]);
  expect(moved.filter(p=>pointRelation(p,rutsiro)!=='Inside')).toEqual([]);
  // TURNED OFF IN CONFIGURE, the lake is not used.
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="move"]').click();
  await inspector.locator('#configure-step').click();
  const d=page.locator('#donut-dialog');
  await expect(d.locator('#donut-held-water')).toBeChecked();
  await d.locator('#donut-held-water').uncheck();
  await d.locator('#config-apply').click();
  await expect(inspector.locator('.standard-sentence')).not.toContainText('lakes');
  expect(errors).toEqual([]);
});
