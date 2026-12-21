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

/** EVERY STEP ADDED FROM THE PALETTE, NAMED IN THE INSPECTOR AND WIRED THROUGH ITS INPUT LISTS, as AGENTS.md requires of
 *  a worked example: nothing here assembles workflow JSON. Rewritten 2026-12-21 after the review of PR #65, which found
 *  the first version importing a hand-authored layout. Ports are chosen in the Inspector rather than dragged, as
 *  `manual-runner.mjs` chooses them: a port is three pixels wide and can sit off the canvas on a workflow this size. */
const nodes={};
const node=(page,as)=>page.locator(`.react-flow__node[data-id="${nodes[as]}"]`);

async function add(page,type,as,labelId,label){
  // A STUDY AREA IS NAMED IN ITS OWN DIALOG (`#area-name`), not in the Inspector: `provinces` types it there.
  // Every other step here carries the standard Inspector Label field.
  await page.locator('[data-view="workflow"]').click();
  const before=new Set((await saved(page)).nodes.map(n=>n.id));
  await page.locator(`#node-library [data-add="${type}"]`).click();
  await expect.poll(async()=>(await saved(page)).nodes.filter(n=>!before.has(n.id)).length,
    {message:`the added ${type} is saved`,timeout:60_000}).toBe(1);
  nodes[as]=(await saved(page)).nodes.find(n=>!before.has(n.id)).id;
  // NAMED AS A PRACTITIONER NAMES A STEP: the Inspector's Label field and its Apply label button
  // (the practitioner, 2026-10-20: *"Let's move to standardize the labeling with 'Apply Label' button"*).
  if(!labelId)return;
  await node(page,as).dispatchEvent('click');
  const field=page.locator(`#${labelId}`);
  await expect(field,`${type}: the Inspector's Label field`).toBeVisible({timeout:30_000});
  await field.fill(label);
  // MOST STEPS CARRY THE STANDARD LABEL FORM and its Apply label button; Map and Point table keep a plain field that
  // takes the name on change (`src/app.ts` wires `#map-label` and `#table-label` that way). Either is a practitioner's
  // gesture; which one a widget offers is not this test's subject. [inspector gap, reported 2026-12-21]
  const form=page.locator(`form[data-label-form="${labelId}"] button[type="submit"]`);
  if(await form.count())await form.click();else await field.dispatchEvent('change');
  await expect.poll(async()=>(await saved(page)).nodes.find(n=>n.id===nodes[as]).params.label,
    {message:`${type} is named "${label}"`}).toBe(label);
}

async function connect(page,from,to,port){
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#tidy-button').click();await page.waitForTimeout(300);
  await node(page,to).dispatchEvent('click');
  const own=page.locator(`.inspector [data-map-port="${port}"]`);
  // Map and Point table hold a list per connected input and one to add another, which binds to the port
  // the chosen source's type belongs to (the Inspector audit, 2026-12-04, inspector-6).
  const type=(await saved(page)).nodes.find(n=>n.id===nodes[to]).type;
  const adder=type==='map_output'?'#map-add-layer':type==='table_output'?'#table-add-input':undefined;
  // A PORT SHOWN UNDER ITS GROUP (src/port-names.ts PORT_GROUPS): Geometry buffer takes points, lines or polygons on
  // one row, "Around", and Points inside the area is listed by its own ports.
  const group=type==='buffer_point'?'around':undefined;
  const list=await own.count()?own.first():page.locator(adder??`#connect-${group??port}`);
  await expect(list,`the list for ${type}'s ${port}`).toBeVisible({timeout:30_000});
  await list.selectOption(nodes[from]);
  await expect.poll(async()=>(await saved(page)).edges.some(e=>e.from===nodes[from]&&e.to===nodes[to]&&e.port===port),
    {message:`${from} reaches ${to}'s ${port}`,timeout:30_000}).toBe(true);
}

async function provinces(page,as,iso,names,label){
  await node(page,as).dispatchEvent('click');
  await page.locator('#inspector-content #configure-step').click();
  await page.locator('#area-boundary-source summary').click();
  await page.locator('#area-iso').fill(iso);
  await page.locator('#area-adm').selectOption('ADM1');
  await page.locator('#area-boundary-check').click();
  await expect(page.locator('#area-boundary-units')).toBeVisible({timeout:120_000});
  await page.locator('#area-boundary-pick').selectOption(names.map(label=>({label})));
  await page.locator('#area-boundary-use').click();
  await page.locator('#area-name').fill(label);
  await page.locator('#area-apply').click();
  await expect.poll(()=>page.locator('#area-dialog').evaluate(d=>d.open),{timeout:120_000}).toBe(false);
}
async function configure(page,as,dialog,fill){
  await node(page,as).dispatchEvent('click');
  await page.locator('#inspector-content #configure-step').click();
  const d=page.locator(`#${dialog}`);
  await expect(d).toBeVisible();
  await fill(d);
  await d.locator('#config-apply').click();
  await expect(d).toHaveCount(0);
}
async function facilities(page,as,iso){
  await configure(page,as,'facilities-config',async d=>{
    await d.locator('#hf-source').selectOption('hdx-hot-export');
    await d.locator('#hf-country').selectOption(iso);
    await d.locator('#hf-kinds').fill('hospital, clinic');
    await d.locator('#hf-kinds').dispatchEvent('change');
    await d.locator('#hf-require-name').check();
  });
  await node(page,as).dispatchEvent('click');
  await page.locator('#hf-retrieve').click();
  await expect(page.locator('#hf-status')).toHaveText(/facilities retrieved|^$/,{timeout:120_000});
  await expect.poll(async()=>(await saved(page)).nodes.find(n=>n.id===nodes[as]).params.retrieved?.kept,{timeout:120_000}).toBeGreaterThan(0);
}

test('Health facilities within 50 km of the border between DR Congo and South Sudan, built through the interface',async({page})=>{
  test.skip(!existsSync(`${HDX}/hotosm_cod_health_facilities_points_geojson.zip`),'The HDX exports are not in ~/Downloads/Fieldwork.');
  test.setTimeout(1800_000);
  for(const iso of ['cod','ssd'])await page.route(new RegExp(`/hotosm_${iso}_health_facilities_points_geojson\\.zip$`),route=>route.fulfill({status:200,
    body:readFileSync(`${HDX}/hotosm_${iso}_health_facilities_points_geojson.zip`),headers:{'access-control-allow-origin':'*','content-type':'application/zip'}}));
  await page.goto('/?example=blank');
  await page.waitForSelector('html[data-ready]');
  // A PROJECT FIRST, as the example is one: a workflow is named inside its project, which is where the field lives.
  await page.locator('#new-project').click();
  await page.locator('#project-name-input').fill('Ebola in DR Congo');
  await page.locator('#project-adopt-current').check();
  await page.locator('#project-create').click();
  await page.locator('[data-view="project"]').click();
  await page.locator('#workflow-name-edit').fill(`Which health facilities are within ${KM} km of the border between DR Congo and South Sudan?`);
  await page.locator('#project-apply').click();

  // THE TWO COUNTRIES' AREAS, then the border they share, the band around it, each country's facilities, and what the
  // band keeps: added in the order a reader follows, left to right.
  await add(page,'study_area','cod',null);
  await add(page,'study_area','ssd',null);
  await add(page,'line_input','border','line-label','Their border');
  await add(page,'buffer_point','band','bp-label',`Within ${KM} km of the border`);
  await add(page,'find_health_facilities','cod-facilities','hf-label','Hospitals and clinics, DR Congo');
  await add(page,'find_health_facilities','ssd-facilities','hf-label','Hospitals and clinics, South Sudan');
  await add(page,'clip_points_to_area','cod-near','clip-points-label','DR Congo\u2019s, near the border');
  await add(page,'clip_points_to_area','ssd-near','clip-points-label','South Sudan\u2019s, near the border');
  await add(page,'map_output','map','map-label','Facilities near the border');
  await add(page,'table_output','cod-table','table-label','DR Congo\u2019s facilities near the border');
  await add(page,'table_output','ssd-table','table-label','South Sudan\u2019s facilities near the border');

  await provinces(page,'cod','COD',['Upper Uele','Ituri'],'Upper Uele and Ituri');
  await provinces(page,'ssd','SSD',['Central Equatoria','Eastern Equatoria','Western Equatoria'],'South Sudan\u2019s Equatoria states');
  // THE LINE LAYER IS THE BORDER OF TWO AREAS, chosen before the areas are wired: its two area inputs are its own, and
  // exist only once the layer is one (found 2026-12-21: wiring them first is refused as an incompatible connection).
  await configure(page,'border','line-config',async d=>{await d.locator('#line-method').selectOption('border');});
  await connect(page,'cod','border','area');
  await connect(page,'ssd','border','area_2');
  await connect(page,'border','band','lines');
  await configure(page,'band','buffer-point-dialog',async d=>{
    await d.locator('#bp-distance').fill(String(KM*1000));await d.locator('#bp-distance').dispatchEvent('change');});
  await connect(page,'cod','cod-facilities','area');
  await connect(page,'ssd','ssd-facilities','area');
  await facilities(page,'cod-facilities','COD');
  await facilities(page,'ssd-facilities','SSD');
  await connect(page,'cod-facilities','cod-near','points');
  await connect(page,'band','cod-near','area');
  await connect(page,'ssd-facilities','ssd-near','points');
  await connect(page,'band','ssd-near','area');
  await connect(page,'band','map','area');
  await connect(page,'border','map','lines');
  await connect(page,'cod-near','map','points');
  await connect(page,'ssd-near','map','points_2');
  await connect(page,'cod-near','cod-table','points');
  await connect(page,'ssd-near','ssd-table','points');

  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:600_000});
  const w=await saved(page);
  const params=as=>w.nodes.find(n=>n.id===nodes[as]).params;
  expect(params('band').distanceM).toBe(KM*1000);
  expect(params('border').inputMethod).toBe('border');
  for(const as of ['cod-facilities','ssd-facilities']){
    expect(params(as).source).toBe('hdx-hot-export');expect(params(as).kinds).toEqual(['hospital','clinic']);expect(params(as).requireName).toBe(true);}
  await page.locator('[data-view="results"]').click();
  for(const tab of ['Facilities near the border','DR Congo\u2019s facilities near the border','South Sudan\u2019s facilities near the border'])
    await expect(page.getByRole('tab',{name:new RegExp(`${tab}$`)})).toHaveCount(1);
  await page.getByRole('tab',{name:/^\W*Facilities near the border$/}).click();
  await page.waitForTimeout(1500);
  // THE KEY NAMES THE BAND, not the study area: the facilities beyond it are inside the provinces studied.
  await expect(page.locator('#map-communication-header-key')).toContainText(`Outside \u201cWithin ${KM} km of the border\u201d (hollow)`);
  await page.screenshot({path:'test-results/ebola-border-facilities.png',fullPage:true});
  // THE SAME SETTINGS AS THE EXAMPLE HOLDS, step for step, where its repository is beside this one: what was entered
  // here is what the example carries, its step names included. Data, digests and revision counters are left out.
  const PINNED=new URL('../../example-2026-drc-ebola/data/border-facilities-workflow.json.gz',import.meta.url).pathname;
  if(existsSync(PINNED)){
    const SKIP=new Set(['data','retrieved','revisions','areaRef','dataRef','geometry','boundary','spatialReference']);
    const settings=doc=>Object.values(Object.fromEntries(doc.nodes.map(n=>[n.params.label,
      {type:n.type,...Object.fromEntries(Object.entries(n.params).filter(([k])=>!SKIP.has(k)))}])));
    const pinned=JSON.parse(gunzipSync(readFileSync(PINNED)).toString('utf8'));
    expect(settings(await saved(page))).toEqual(settings(pinned));
    const wiring=doc=>{const name=id=>doc.nodes.find(n=>n.id===id).params.label;
      return doc.edges.map(e=>[name(e.from),name(e.to),e.port]).sort();};
    expect(wiring(await saved(page))).toEqual(wiring(pinned));
  }
  if(EXPORT){
    const download=page.waitForEvent('download');
    await page.locator('#backup-button').click();await page.locator('#export-button').click();
    await (await download).saveAs(`${EXPORT}/border-facilities-workflow.json.gz`);
  }
});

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
