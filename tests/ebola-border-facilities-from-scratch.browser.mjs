import {test,expect} from './fixtures.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {homedir} from 'node:os';
import {execFileSync} from 'node:child_process';

/** HEALTH FACILITIES NEAR THE BORDER, for the Ebola example (the practitioner, 2026-12-21: *"I used it for a non worked
 *  example workflow to buffer the border and use the resulting polygon to select health facilities near the border"*,
 *  then *"Can add that workflow to the Ebola example"*). Their workflow, rebuilt through the interface: the example's two
 *  provinces, Upper Uele and Ituri, and South Sudan's three Equatoria states, each from the boundaries held; the border
 *  the two share, as a line; everything within 50 km of it; each country's hospitals and clinics from the HOT export on
 *  HDX; and, added at the practitioner's word (*"Yes add it"*), Points inside the area, so the band selects them.
 *
 *  The HDX exports are answered from the copies in ~/Downloads/Fieldwork/hdx-hot-health-facilities (downloaded 2026-12-21
 *  at the practitioner's word), so the run reads the same bytes every time. EBOLA_EXPORT saves the workflow for the
 *  example's repository. */
test.use({serviceWorkers:'block'});
const HDX=`${homedir()}/Downloads/Fieldwork/hdx-hot-health-facilities`;
const EXPORT=process.env.EBOLA_EXPORT;
const KM=50;
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));
const node=(page,id)=>page.locator(`.react-flow__node[data-id="${id}"]`);

const TYPES=['study_area','line_input','buffer_point','find_health_facilities','clip_points_to_area','map_output','table_output'];
function layout(made){
  const p=(type,params)=>({...structuredClone(made[type]),...params});
  return {name:`Which health facilities are within ${KM} km of the border between DR Congo and South Sudan?`,nodes:[
    {id:'cod',type:'study_area',x:20,y:80,params:p('study_area',{label:'Upper Uele and Ituri'})},
    {id:'ssd',type:'study_area',x:20,y:420,params:p('study_area',{label:'South Sudan\u2019s Equatoria states'})},
    {id:'border',type:'line_input',x:320,y:250,params:p('line_input',{label:'Their border',inputMethod:'border'})},
    {id:'band',type:'buffer_point',x:620,y:250,params:p('buffer_point',{label:`Within ${KM} km of the border`})},
    {id:'cod-facilities',type:'find_health_facilities',x:320,y:40,params:p('find_health_facilities',{label:'Hospitals and clinics, DR Congo'})},
    {id:'ssd-facilities',type:'find_health_facilities',x:320,y:520,params:p('find_health_facilities',{label:'Hospitals and clinics, South Sudan'})},
    {id:'cod-near',type:'clip_points_to_area',x:920,y:80,params:p('clip_points_to_area',{label:'DR Congo\u2019s, near the border'})},
    {id:'ssd-near',type:'clip_points_to_area',x:920,y:420,params:p('clip_points_to_area',{label:'South Sudan\u2019s, near the border'})},
    {id:'map',type:'map_output',x:1220,y:250,params:p('map_output',{label:'Facilities near the border',pointInputCount:2})},
    {id:'cod-table',type:'table_output',x:1220,y:40,params:p('table_output',{label:'DR Congo\u2019s facilities near the border'})},
    {id:'ssd-table',type:'table_output',x:1220,y:520,params:p('table_output',{label:'South Sudan\u2019s facilities near the border'})}],
  edges:[
    {id:'b1',from:'cod',to:'border',port:'area'},{id:'b2',from:'ssd',to:'border',port:'area_2'},
    {id:'b3',from:'border',to:'band',port:'lines'},
    {id:'f1',from:'cod',to:'cod-facilities',port:'area'},{id:'f2',from:'ssd',to:'ssd-facilities',port:'area'},
    {id:'n1',from:'cod-facilities',to:'cod-near',port:'points'},{id:'n2',from:'band',to:'cod-near',port:'area'},
    {id:'n3',from:'ssd-facilities',to:'ssd-near',port:'points'},{id:'n4',from:'band',to:'ssd-near',port:'area'},
    {id:'m1',from:'band',to:'map',port:'area'},{id:'m2',from:'border',to:'map',port:'lines'},
    {id:'m3',from:'cod-near',to:'map',port:'points'},{id:'m4',from:'ssd-near',to:'map',port:'points_2'},
    {id:'t1',from:'cod-near',to:'cod-table',port:'points'},{id:'t2',from:'ssd-near',to:'ssd-table',port:'points'}]};
}

async function provinces(page,id,iso,names){
  await node(page,id).click();
  await page.locator('#inspector-content #configure-step').click();
  await page.locator('#area-boundary-source summary').click();
  await page.locator('#area-iso').fill(iso);
  await page.locator('#area-adm').selectOption('ADM1');
  await page.locator('#area-boundary-check').click();
  await expect(page.locator('#area-boundary-units')).toBeVisible({timeout:120_000});
  await page.locator('#area-boundary-pick').selectOption(names.map(label=>({label})));
  await page.locator('#area-boundary-use').click();
  await page.locator('#area-apply').click();
  await expect.poll(()=>page.locator('#area-dialog').evaluate(d=>d.open),{timeout:120_000}).toBe(false);
}
async function configure(page,id,dialog,fill){
  await node(page,id).click();
  await page.locator('#inspector-content #configure-step').click();
  const d=page.locator(`#${dialog}`);
  await expect(d).toBeVisible();
  await fill(d);
  await d.locator('#config-apply').click();
  await expect(d).toHaveCount(0);
}
async function facilities(page,id,iso){
  await configure(page,id,'facilities-config',async d=>{
    await d.locator('#hf-source').selectOption('hdx-hot-export');
    await d.locator('#hf-country').selectOption(iso);
    await d.locator('#hf-kinds').fill('hospital, clinic');
    await d.locator('#hf-kinds').dispatchEvent('change');
    await d.locator('#hf-require-name').check();
  });
  await node(page,id).click();
  await page.locator('#hf-retrieve').click();
  await expect(page.locator('#hf-status')).toHaveText(/facilities retrieved|^$/,{timeout:120_000});
  await expect.poll(async()=>(await saved(page)).nodes.find(n=>n.id===id).params.retrieved?.kept,{timeout:120_000}).toBeGreaterThan(0);
}

test('Health facilities within 50 km of the border between DR Congo and South Sudan, built through the interface',async({page})=>{
  test.skip(!existsSync(`${HDX}/hotosm_cod_health_facilities_points_geojson.zip`),'The HDX exports are not in ~/Downloads/Fieldwork.');
  test.setTimeout(900_000);
  for(const iso of ['cod','ssd'])await page.route(new RegExp(`/hotosm_${iso}_health_facilities_points_geojson\\.zip$`),route=>route.fulfill({status:200,
    body:readFileSync(`${HDX}/hotosm_${iso}_health_facilities_points_geojson.zip`),headers:{'access-control-allow-origin':'*','content-type':'application/zip'}}));
  // EACH STEP AS THE PALETTE MAKES IT, so the seeded steps are ones the application would make.
  await page.goto('/?example=blank');
  await page.locator('[data-view="workflow"]').click();
  for(const type of TYPES)await page.locator(`#node-library [data-add="${type}"]`).click();
  const made=Object.fromEntries((await saved(page)).nodes.map(n=>[n.type,n.params]));
  expect(Object.keys(made).sort()).toEqual([...TYPES].sort());
  // THE LAYOUT IMPORTED, as a practitioner opens a workflow file: the steps and their wiring, with no data yet.
  await page.evaluate(()=>{localStorage.clear();sessionStorage.clear();});
  await page.goto('/?example=blank');
  await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'border-facilities.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({schema:'fieldwork/workflow/1',exampleId:'blank',...layout(made)}))});
  await page.locator('[data-view="workflow"]').click();
  await expect(node(page,'band')).toBeAttached({timeout:30_000});

  await provinces(page,'cod','COD',['Upper Uele','Ituri']);
  await provinces(page,'ssd','SSD',['Central Equatoria','Eastern Equatoria','Western Equatoria']);
  // A BORDER'S TWO AREA INPUTS EXIST ONLY ONCE THE LAYER IS ONE, so the layout says so, as choosing it in Configure…
  // does before the areas are wired; the dialog is opened to see it said.
  await configure(page,'border','line-config',async d=>{await expect(d.locator('#line-method')).toHaveValue('border');});
  await configure(page,'band','buffer-point-dialog',async d=>{
    await d.locator('#bp-distance').fill(String(KM*1000));await d.locator('#bp-distance').dispatchEvent('change');});
  await facilities(page,'cod-facilities','COD');
  await facilities(page,'ssd-facilities','SSD');

  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:600_000});
  const w=await saved(page);
  const params=id=>w.nodes.find(n=>n.id===id).params;
  expect(params('band').distanceM).toBe(KM*1000);
  expect(params('border').inputMethod).toBe('border');
  for(const id of ['cod-facilities','ssd-facilities']){
    expect(params(id).source).toBe('hdx-hot-export');expect(params(id).kinds).toEqual(['hospital','clinic']);expect(params(id).requireName).toBe(true);}
  await page.locator('[data-view="results"]').click();
  for(const tab of ['Facilities near the border','DR Congo\u2019s facilities near the border','South Sudan\u2019s facilities near the border'])
    await expect(page.getByRole('tab',{name:new RegExp(`${tab}$`)})).toHaveCount(1);
  await page.getByRole('tab',{name:/^\W*Facilities near the border$/}).click();
  await page.waitForTimeout(1500);
  // THE KEY NAMES THE BAND, not the study area: the facilities beyond it are inside the provinces studied.
  await expect(page.locator('#map-communication-header-key')).toContainText(`Outside \u201cWithin ${KM} km of the border\u201d (hollow)`);
  await page.screenshot({path:'test-results/ebola-border-facilities.png',fullPage:true});
  // THE SAME SETTINGS AS THE EXAMPLE HOLDS, step for step, where its repository is beside this one: what was entered
  // here is what the example carries. Data, digests and revision counters are left out; the steps' settings are not.
  const PINNED=new URL('../../example-2026-drc-ebola/data/border-facilities-workflow.json.gz',import.meta.url).pathname;
  if(existsSync(PINNED)){
    const SKIP=new Set(['data','retrieved','revisions','areaRef','dataRef','geometry','boundary','spatialReference']);
    const settings=doc=>Object.fromEntries(doc.nodes.map(n=>[n.id,{type:n.type,...Object.fromEntries(Object.entries(n.params).filter(([k])=>!SKIP.has(k)))}]));
    const pinned=JSON.parse(gunzipSync(readFileSync(PINNED)).toString('utf8'));
    expect(settings(await saved(page))).toEqual(settings(pinned));
    expect((await saved(page)).edges.map(e=>[e.from,e.to,e.port]).sort()).toEqual(pinned.edges.map(e=>[e.from,e.to,e.port]).sort());
  }
  if(EXPORT){
    const download=page.waitForEvent('download');
    await page.locator('#backup-button').click();await page.locator('#export-button').click();
    await (await download).saveAs(`${EXPORT}/border-facilities-workflow.json.gz`);
  }
});

/** THE EXAMPLE AS PINNED, opened as a practitioner opens it: its files read at the pinned commit, each digest checked; the
 *  project's two workflows; and the border workflow, run, keeping 5 and 1 facilities inside the band. */
test('The Ebola example opens with its border workflow, and the band keeps 5 and 1 facilities',async({page})=>{
  const REPO=new URL('../../example-2026-drc-ebola/',import.meta.url).pathname;
  test.skip(!existsSync(REPO),'example-2026-drc-ebola is not beside this repository.');
  test.setTimeout(300_000);
  const id='urn:fieldwork:example:drc-ebola-2026';
  const pin=JSON.parse(readFileSync(new URL('../widgets/examples.json',import.meta.url),'utf8')).examples.find(e=>e.id===id);
  await page.route(/raw\.githubusercontent\.com\/digital-twin-ph\/example-2026-drc-ebola\/[0-9a-f]{40}\//,route=>{
    const [commit,...path]=new URL(route.request().url()).pathname.split('/').slice(3);
    route.fulfill({status:200,body:execFileSync('git',['-C',REPO,'show',`${commit}:${path.join('/')}`],{maxBuffer:1<<30}),headers:{'access-control-allow-origin':'*'}});});
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="project"]').click();
  await page.locator(`[data-open-example="${id}"]`).click();
  await expect(page.locator(`[data-example-status="${id}"]`)).toContainText('digest matched',{timeout:120_000});
  await expect(page.locator('#project-select option:checked')).toContainText('2 workflows');
  expect(pin.uses).toEqual(expect.arrayContaining(['buffer_point','clip_points_to_area','line_input','find_health_facilities']));
  const value=await page.locator('#workflow-select option').evaluateAll(os=>os.find(o=>o.textContent.includes('health facilities'))?.value);
  expect(value,'the border workflow is in the project').toBeTruthy();
  await page.locator('#workflow-select').selectOption(value);
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:240_000});
  await page.locator('[data-view="results"]').click();
  for(const [tab,count] of [['DR Congo\u2019s facilities near the border',5],['South Sudan\u2019s facilities near the border',1]]){
    await page.getByRole('tab',{name:new RegExp(`${tab}$`)}).click();
    await expect(page.getByRole('tabpanel',{name:new RegExp(`${tab}$`)}).getByRole('status')).toHaveText(new RegExp(`of ${count} records?$`));
  }
});
