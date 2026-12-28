import {test,expect} from './fixtures.mjs';
import {existsSync,readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';

/** SOUTH LONDON'S TENTH WORKFLOW, BUILT THROUGH THE INTERFACE (AGENTS.md: a worked example is built through the UI;
 *  the practitioner, 2026-12-28: "Please do the suggested corrections", item 6 of the South London validation). The
 *  pin of 2026-12-28 added *Where did the two water companies supply houses, and where did their pipes intermingle?*
 *  with no test that builds it. This builds it from an empty canvas with the repository's own files -- the 32
 *  sub-districts as the study area, Map 2's traced supply zones, the tidal limit as a line, the four intakes -- and
 *  compares it with the pinned workflow setting for setting. */
test.use({serviceWorkers:'block'});
const REPO=new URL('../../example-1855-cholera-south-london/',import.meta.url);
const at=p=>fileURLToPath(new URL(p,REPO));
const BUNDLE=at('fieldwork-project.json.gz');
const skip=existsSync(BUNDLE)?false:'The South London worked example is not checked out beside this repository.';
const NAME='Where did the two water companies supply houses, and where did their pipes intermingle?';
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));
const nodes={};
const node=(page,as)=>page.locator(`.react-flow__node[data-id="${nodes[as]}"]`);

async function add(page,type,as,labelId,label){
  await page.locator('[data-view="workflow"]').click();
  const before=new Set((await saved(page)).nodes.map(n=>n.id));
  await page.locator(`#node-library [data-add="${type}"]`).click();
  await expect.poll(async()=>(await saved(page)).nodes.filter(n=>!before.has(n.id)).length,{timeout:60_000}).toBe(1);
  nodes[as]=(await saved(page)).nodes.find(n=>!before.has(n.id)).id;
  await node(page,as).dispatchEvent('click');
  const field=page.locator(`#${labelId}`);
  await expect(field,`${type}: the Inspector's Label field`).toBeVisible({timeout:30_000});
  await field.fill(label);
  await page.locator(`form[data-label-form="${labelId}"] button[type="submit"]`).click();
  await expect.poll(async()=>(await saved(page)).nodes.find(n=>n.id===nodes[as]).params.label).toBe(label);
}
async function connect(page,from,to,port){
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#tidy-button').click();await page.waitForTimeout(300);
  await node(page,to).dispatchEvent('click');
  const own=page.locator(`.inspector [data-map-port="${port}"]`);
  const type=(await saved(page)).nodes.find(n=>n.id===nodes[to]).type;
  const adder=type==='map_output'?'#map-add-layer':type==='table_output'?'#table-add-input':undefined;
  const list=await own.count()?own.first():page.locator(adder??`#connect-${port}`);
  await expect(list,`the list for ${type}'s ${port}`).toBeVisible({timeout:30_000});
  await list.selectOption(nodes[from]);
  await expect.poll(async()=>(await saved(page)).edges.some(e=>e.from===nodes[from]&&e.to===nodes[to]&&e.port===port),
    {message:`${from} reaches ${to}'s ${port}`,timeout:30_000}).toBe(true);
}
async function configure(page,as){
  await node(page,as).dispatchEvent('click');
  await page.locator('#inspector-content #configure-step').click();
}

test('South London\u2019s tenth workflow, the supply zones, is built through the interface as it is pinned',async({page})=>{
  test.skip(!!skip,skip);test.setTimeout(600_000);
  const pinned=JSON.parse(gunzipSync(readFileSync(BUNDLE))).workflows.map(w=>typeof w.document==='string'?JSON.parse(w.document):w.document)
    .find(w=>w.name===NAME);
  expect(pinned,'the pinned bundle holds the workflow').toBeTruthy();
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30_000});

  await add(page,'study_area','area','study-area-label','South London sub-districts');
  await configure(page,'area');
  await page.locator('#area-file-source summary').click();
  await page.locator('#area-file-name-key').fill('subdist');
  await page.locator('#area-file-input').setInputFiles(at('geo/sub-districts-csds.geojson'));
  await expect(page.locator('#area-boundary-pick option')).toHaveCount(32,{timeout:60_000});
  await page.locator('#area-boundary-pick').selectOption(Array.from({length:32},(_,index)=>({index})));
  await page.locator('#area-boundary-use').click();
  await expect(page.locator('#area-boundary-terms')).toContainText('outlines as published',{timeout:60_000});
  await page.locator('#area-dialog #config-apply').click();
  await expect(page.locator('#area-dialog')).toHaveCount(0,{timeout:60_000});

  await add(page,'polygon_input','zones','polygon-label','Water company supply zones (Map 2)');
  await configure(page,'zones');
  await page.locator('#polygon-file').setInputFiles(at('geo/map2-water-supply-zones.geojson'));
  await page.locator('#polygon-name-field').fill('supply');
  await page.locator('#polygon-name-field').press('Tab');
  await page.locator('#config-apply').click();
  await expect(page.locator('#polygon-config')).toHaveCount(0,{timeout:30_000});

  await add(page,'line_input','limit','line-label','Tidal limit of the Thames at Teddington Lock');
  await configure(page,'limit');
  const lines=page.locator('#line-config');
  await lines.locator('#line-method').selectOption('file');
  await lines.locator('#line-file').setInputFiles(at('geo/thames-tidal-limit.geojson'));
  await expect(lines.locator('[data-line-sentence]')).toContainText('thames-tidal-limit.geojson: 1 line',{timeout:30_000});
  await lines.locator('#config-apply').click();
  await expect(lines).toHaveCount(0,{timeout:30_000});

  await add(page,'point_input','intakes','source-label','Water company intakes');
  await configure(page,'intakes');
  await page.locator('#input-mode').selectOption('geojson');
  await page.locator('#input-file').setInputFiles(at('geo/water-intakes.geojson'));
  await page.locator('#config-apply').click();
  await expect(page.locator('#input-dialog')).not.toBeVisible({timeout:30_000});

  await add(page,'map_output','map','map-label','Water company supply zones, intakes and tidal limit');
  await add(page,'table_output','table','table-label','Traced supply zones from Snow\u2019s Map 2');
  await connect(page,'area','map','area');
  await connect(page,'zones','map','polygons');
  await connect(page,'limit','map','lines');
  await connect(page,'intakes','map','points');
  await connect(page,'zones','table','polygons');

  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:120_000});

  // SETTING FOR SETTING against the pin: the steps by type and label, the wiring by type and port, and what each
  // source read. Ids and positions are the canvas's own and are not compared.
  const built=await saved(page);
  const steps=w=>w.nodes.map(n=>`${n.type} · ${n.params.label}`).sort();
  expect(steps(built)).toEqual(steps(pinned));
  const typeOf=(w,id)=>w.nodes.find(n=>n.id===id).type;
  const wiring=w=>w.edges.map(e=>`${typeOf(w,e.from)} -> ${typeOf(w,e.to)} ${e.port}`).sort();
  expect(wiring(built)).toEqual(wiring(pinned));
  const of=(w,type)=>w.nodes.find(n=>n.type===type).params;
  expect(of(built,'polygon_input').nameField).toBe(of(pinned,'polygon_input').nameField);
  expect(of(built,'polygon_input').source).toEqual(of(pinned,'polygon_input').source);
  // The zones as read are kept by their digest on the device, as the pin names them: the same digest is the same layer.
  expect(of(built,'polygon_input').dataRef).toBe(of(pinned,'polygon_input').dataRef);
  expect(of(built,'line_input').inputMethod).toBe(of(pinned,'line_input').inputMethod);
  expect(of(built,'line_input').data.features.map(f=>f.geometry)).toEqual(of(pinned,'line_input').data.features.map(f=>f.geometry));
  expect(of(built,'point_input').data.features.map(f=>f.geometry)).toEqual(of(pinned,'point_input').data.features.map(f=>f.geometry));
  expect(of(built,'point_input').fields).toEqual(of(pinned,'point_input').fields);
  const area=w=>{const p=of(w,'study_area');return {source:p.source,mode:p.selectionMode,id:p.boundary?.boundaryID,units:p.boundary?.unitID};};
  expect(area(built)).toEqual(area(pinned));
  expect(of(built,'map_output').basemap??'osm').toBe(of(pinned,'map_output').basemap);
});
