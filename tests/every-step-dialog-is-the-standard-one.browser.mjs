import {test,expect} from './fixtures.mjs';
import assert from 'node:assert/strict';
import {clipExercise} from './fixtures/workflows.mjs';

// cfg-2 (0.237): THE STEP DIALOGS THAT WERE NOT THE STANDARD ONE, MOVED INTO IT. Five dialogs each had a frame of their
// own: a 32 px close beside the standard 44, their own footer, and two of them (Evidence, Edit records) wrote each item
// to the workflow the moment it was saved. The practitioner, 2026-12-24: "Full move so behaviors are consistent". So in
// each: the standard heading and close, Cancel and Apply, nothing written until Apply, and Escape asks before it
// discards. Apply during a run waits for it, as in every standard dialog (tests/config-apply-during-run.browser.mjs).
test.use({serviceWorkers:'block'});
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));

async function isStandard(dialog){
  await expect(dialog).toHaveClass(/config-dialog/);
  await expect(dialog.locator('.config-head #config-close')).toHaveText('×');
  const close=await dialog.locator('#config-close').boundingBox();
  assert.ok(close.width>=44&&close.height>=44,`the close is ${close.width}×${close.height}`);
  expect(await dialog.locator('.config-foot .button').allTextContents()).toEqual(['Cancel','Apply']);
}

test('Evidence references: the standard dialog, and a reference is kept only on Apply',async({page})=>{
  await page.goto('/?example=blank');const w=clipExercise();w.exampleId='blank';
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(w))});
  await page.locator('[data-view="workflow"]').click();
  const refs=async()=>(await saved(page)).nodes.find(n=>n.id==='observations').references||[];
  const open=async()=>{await page.locator('.react-flow__node[data-id="observations"]').click();await page.locator('#manage-references').click();};
  await open();const dialog=page.locator('#evidence-dialog');await isStandard(dialog);
  await dialog.locator('#reference-title').fill('Census 2022');await dialog.locator('#reference-url').fill('https://example.org/census');
  await dialog.locator('#reference-save').click();
  await expect(dialog.locator('#evidence-list')).toContainText('Census 2022');
  assert.deepEqual(await refs(),[],'added to the draft, not yet to the step');
  // ESCAPE ASKS FIRST, and keeping on editing keeps the draft.
  await page.keyboard.press('Escape');await expect(dialog.locator('#config-discard')).toBeVisible();
  await dialog.locator('#config-keep-editing').click();await expect(dialog.locator('#evidence-list')).toContainText('Census 2022');
  await dialog.locator('#config-apply').click();await expect(dialog).toHaveCount(0);
  assert.deepEqual((await refs()).map(r=>r.title),['Census 2022']);
  // REMOVED IN THE DRAFT, AND CANCELLED: the step keeps it.
  await open();await dialog.locator('[data-remove-reference]').click();await expect(dialog.locator('#evidence-list')).toContainText('No references');
  await dialog.locator('#config-cancel').click();await dialog.locator('#config-discard').click();await expect(dialog).toHaveCount(0);
  assert.deepEqual((await refs()).map(r=>r.title),['Census 2022']);
});

test('Edit records: the standard dialog, and edits reach the step only on Apply, as one change',async({page})=>{
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.locator('[data-view="workflow"]').click();
  await page.locator('#node-library [data-add="table_input"]').click();
  const id=(await saved(page)).nodes.find(n=>n.type==='table_input').id;
  const edits=async()=>(await saved(page)).nodes.find(n=>n.id===id).params.edits??[];
  await page.locator(`.react-flow__node[data-id="${id}"]`).click();await page.locator('#configure-step').click();
  await page.locator('#table-file').setInputFiles({name:'d.csv',mimeType:'text/csv',buffer:Buffer.from('district,cases\nBo Distrct,12\nKenema,\n')});
  await page.locator('#table-shape').selectOption('long');await page.locator('#table-value').selectOption('cases');
  await page.locator('#table-keys input[value="district"]').check();await page.locator('#table-dialog #config-apply').click();
  await expect(page.locator('#table-dialog')).toHaveCount(0);
  await page.locator('#table-edit-records').click();
  const dialog=page.locator('#edit-records');await isStandard(dialog);
  const cell=(record,column)=>dialog.locator(`[data-edit-record="${record}"][data-edit-column="${column}"]`);
  await cell('row 1','district').fill('Bo District');await cell('row 1','district').press('Enter');
  await cell('row 2','cases').fill('9');await cell('row 2','cases').press('Enter');
  await expect(cell('row 1','district')).toHaveValue('Bo District');
  await expect(dialog.getByRole('tab',{name:'Edits (2)'})).toBeVisible();
  assert.deepEqual(await edits(),[],'edited in the draft, not yet on the step');
  await page.keyboard.press('Escape');await expect(dialog.locator('#config-discard')).toBeVisible();
  await dialog.locator('#config-keep-editing').click();
  await dialog.locator('#config-apply').click();await expect(dialog).toHaveCount(0);
  assert.deepEqual((await edits()).map(e=>[e.version,e.record,e.column,e.to]),[[1,'row 1','district','Bo District'],[2,'row 2','cases','9']]);
  // ONE CHANGE, SO ONE UNDO TAKES BOTH BACK.
  await page.locator('#undo-button').click();
  await expect.poll(async()=>(await edits()).length).toBe(0);
});

const mapLayers=async page=>{
  await page.goto('/?example=snow-isochrone');await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('[data-view="workflow"]').click();await page.locator('.react-flow__node[data-id="map"]').click();
  return async()=>(await saved(page)).nodes.find(n=>n.id==='map').params.layers??{};
};
test('Manage layers: the standard dialog, and a layer switched off is kept only on Apply',async({page})=>{
  const layers=await mapLayers(page);const before=await layers();
  await page.locator('#inspector-content [data-manage-layers]').click();
  const dialog=page.locator('#layer-dialog');await isStandard(dialog);
  const first=dialog.locator('[data-layer-visible]').first(),id=await first.getAttribute('data-layer-visible');
  await first.uncheck();await expect(dialog.locator('#layer-dialog-note')).toContainText('switched off');
  assert.deepEqual(await layers(),before,'switched off in the draft, not yet on the step');
  await page.keyboard.press('Escape');await expect(dialog.locator('#config-discard')).toBeVisible();
  await dialog.locator('#config-keep-editing').click();
  await dialog.locator('#config-apply').click();await expect(dialog).toHaveCount(0);
  assert.equal((await layers())[id]?.drawn,false);
});
test('a layer switched off from inside Map\'s Configure is not undone by that dialog\'s Apply',async({page})=>{
  const layers=await mapLayers(page);
  await page.locator('#inspector-content #configure-step').click();
  const map=page.locator('#map-config');await expect(map).toBeVisible();
  await map.locator('[data-manage-layers]').click();
  const dialog=page.locator('#layer-dialog');
  const first=dialog.locator('[data-layer-visible]').first(),id=await first.getAttribute('data-layer-visible');
  await first.uncheck();
  await dialog.locator('#config-apply').click();await expect(dialog).toHaveCount(0);
  await map.locator('#config-apply').click();await expect(map).toHaveCount(0);
  assert.equal((await layers())[id]?.drawn,false,'the layer stays switched off');
});

test('Study area: the standard dialog, and a drawn area is discarded only after asking',async({page})=>{
  await page.goto('/?example=blank');await page.locator('[data-view="workflow"]').click();
  await page.locator('#node-library [data-add="study_area"]').click();
  const id=(await saved(page)).nodes.find(n=>n.type==='study_area').id;
  await page.locator(`.react-flow__node[data-id="${id}"]`).click();await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#area-dialog');await isStandard(dialog);
  await expect(dialog.locator('#config-apply')).toBeDisabled();
  const before=JSON.stringify((await saved(page)).nodes.find(n=>n.id===id).params);
  await dialog.getByText('Enter bounding coordinates',{exact:true}).click();
  await dialog.locator('#area-west').fill('-0.15');await dialog.locator('#area-south').fill('51.50');
  await dialog.locator('#area-east').fill('-0.12');await dialog.locator('#area-north').fill('51.52');
  await dialog.locator('#area-use-bounds').click();await expect(dialog.locator('#config-apply')).toBeEnabled();
  await page.keyboard.press('Escape');await expect(dialog.locator('#config-discard')).toBeVisible();
  await dialog.locator('#config-discard').click();await expect(dialog).toHaveCount(0);
  assert.equal(JSON.stringify((await saved(page)).nodes.find(n=>n.id===id).params),before,'discarded: the step is as it was');
});

test('Tabular data: the standard dialog, and a file read is discarded only after asking',async({page})=>{
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.locator('[data-view="workflow"]').click();
  await page.locator('#node-library [data-add="table_input"]').click();
  const id=(await saved(page)).nodes.find(n=>n.type==='table_input').id;
  // THE ROWS ARE KEPT IN INDEXEDDB; the step's own settings say which file and columns it holds.
  const held=async()=>(await saved(page)).nodes.find(n=>n.id===id).params;
  const open=async()=>{await page.locator(`.react-flow__node[data-id="${id}"]`).click();await page.locator('#configure-step').click();};
  await open();const dialog=page.locator('#table-dialog');await isStandard(dialog);
  await expect(dialog.locator('#config-apply')).toBeDisabled();
  await dialog.locator('#table-file').setInputFiles({name:'d.csv',mimeType:'text/csv',buffer:Buffer.from('district,cases\nBo,12\nKenema,3\n')});
  await dialog.locator('#table-shape').selectOption('long');await dialog.locator('#table-value').selectOption('cases');
  await dialog.locator('#table-keys input[value="district"]').check();
  await expect(dialog.locator('#config-apply')).toBeEnabled();
  await page.keyboard.press('Escape');await expect(dialog.locator('#config-discard')).toBeVisible();
  await dialog.locator('#config-discard').click();await expect(dialog).toHaveCount(0);
  assert.deepEqual((await held()).keys??[],[],'discarded: the columns read are not on the step');
  await open();
  await dialog.locator('#table-file').setInputFiles({name:'d.csv',mimeType:'text/csv',buffer:Buffer.from('district,cases\nBo,12\nKenema,3\n')});
  await dialog.locator('#table-shape').selectOption('long');await dialog.locator('#table-value').selectOption('cases');
  await dialog.locator('#table-keys input[value="district"]').check();
  await dialog.locator('#config-apply').click();await expect(dialog).toHaveCount(0);
  assert.deepEqual((await held()).keys,['district']);assert.equal((await held()).valueField,'cases');
});

// THE SATELLITE DIALOGS, MOVED INTO THE STANDARD ONE (0.237, the practitioner, 2026-12-27: "see Done instead of Apply or
// Cancel and no x button"). Each had its own frame, closed by a Done at the top, and wrote each choice to the step at once.
const satelliteWorkflow=async page=>{
  await page.goto('/');
  await page.evaluate(()=>{
    const w={schema:'fieldwork/workflow/1',name:'Satellite dialogs',nodes:[
      {id:'product',type:'find_satellite_products',x:40,y:220,params:{label:'NO₂ product',topic:'no2',route:'pc-s5p-no2'}},
      {id:'search',type:'search_satellite_catalog',x:340,y:120,params:{label:'NO₂ overpasses',from:'',until:''}}],
      edges:[{id:'e1',from:'product',to:'search',port:'product'}]};
    localStorage.clear();localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(w));
    localStorage.setItem('fieldwork-examples-v1',JSON.stringify({blank:w}));});
  await page.goto('/?example=blank');await page.locator('[data-view="workflow"]').click();
};

test('Find satellite products: the standard dialog, and a product chosen is kept only on Apply',async({page})=>{
  await satelliteWorkflow(page);
  const params=async()=>(await saved(page)).nodes.find(n=>n.id==='product').params;
  const open=async()=>{await page.locator('.react-flow__node[data-id="product"]').click();await page.locator('#configure-step').click();};
  await open();const dialog=page.locator('#satellite-products-dialog');await isStandard(dialog);
  await dialog.locator('[data-sat-chip="ozone"]').click();
  const choose=dialog.locator('[data-sat-topic="ozone"] [data-sat-choose]').first();
  const route=await choose.getAttribute('data-sat-choose');await choose.click();
  await expect(dialog.locator(`[data-sat-choose="${route}"]`)).toHaveText('Chosen');
  await dialog.locator('#config-close').click();await dialog.locator('#config-discard').click();await expect(dialog).toHaveCount(0);
  assert.equal((await params()).route,'pc-s5p-no2','discarded: the step keeps its product');
  await open();await dialog.locator('[data-sat-chip="ozone"]').click();
  await dialog.locator(`[data-sat-choose="${route}"]`).click();
  await dialog.locator('#config-apply').click();await expect(dialog).toHaveCount(0);
  assert.equal((await params()).route,route);assert.equal((await params()).topic,'ozone');
});

test('Search a satellite catalog: the standard dialog, and its dates are kept only on Apply',async({page})=>{
  await satelliteWorkflow(page);
  const params=async()=>(await saved(page)).nodes.find(n=>n.id==='search').params;
  const open=async()=>{await page.locator('.react-flow__node[data-id="search"]').click();await page.locator('#configure-step').click();};
  await open();const dialog=page.locator('#satellite-catalog-dialog');await isStandard(dialog);
  await dialog.locator('#cat-from').fill('2023-06-07');await dialog.locator('#cat-from').dispatchEvent('change');
  await page.keyboard.press('Escape');await dialog.locator('#config-discard').click();await expect(dialog).toHaveCount(0);
  assert.equal((await params()).from,'','discarded: the step keeps its dates');
  await open();
  await dialog.locator('#cat-from').fill('2023-06-07');await dialog.locator('#cat-from').dispatchEvent('change');
  await dialog.locator('#config-apply').click();await expect(dialog).toHaveCount(0);
  assert.equal((await params()).from,'2023-06-07');
});
