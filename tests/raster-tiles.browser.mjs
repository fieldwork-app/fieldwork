import {test,expect} from './fixtures.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {encodeRaster} from '../build/raster.js';
import {scanner,report} from './a11y-scanner.mjs';

/** SEVERAL FILES AS TILES (Raster input 0.19.0, 2026-12-12). The practitioner had DeltaDTM's Asia, 2,594 files of one
 *  degree: *"Hard to choose which to use without a preview."* Seven files here, named as DeltaDTM names them, 64 cells a
 *  side, each written with overviews as DeltaDTM's are; one is not a GeoTIFF. A study area across the meridian at 121
 *  reaches two of them. */
const terrio=await import('terrio-js/core');
await terrio.default({module_or_path:readFileSync(new URL('../node_modules/terrio-js/core/terrio_bg.wasm',import.meta.url))});
const tile=(west,north)=>{
  const n=64,values=new Float32Array(n*n).map((_,i)=>(west-119)*10+(15-north)*5+(i%n)/n+Math.floor(i/n)/n);
  const plain=encodeRaster({metadata:{width:n,height:n,origin:[west,north],resolution:[1/n,-1/n],bytesPerPixel:4},values});
  return Buffer.from(terrio.open(plain,'t.tif').toBytes('t.tif',{overviews:[2,4]}));
};
const name=(west,north)=>`DeltaDTM_v1_1_N${String(north-1).padStart(2,'0')}E${west}.tif`;
const files=[[120,15],[121,15],[119,15],[120,14],[121,14],[140,31]].map(([w,n])=>({name:name(w,n),mimeType:'image/tiff',buffer:tile(w,n)}))
  .concat([{name:'DeltaDTM_v1_1_N99E999.tif',mimeType:'image/tiff',buffer:Buffer.from('not a GeoTIFF')}]);
const AREA={type:'Polygon',coordinates:[[[120.6,14.3],[121.4,14.3],[121.4,14.9],[120.6,14.9],[120.6,14.3]]]};
const workflow={schema:'fieldwork/workflow/1',name:'Tiles',nodes:[
  {id:'area',type:'study_area',x:20,y:40,params:{label:'Manila',source:'drawn',selectionMode:'polygon',geometry:AREA}},
  {id:'ground',type:'raster_input',x:320,y:40,params:{label:'Ground'}},
  {id:'map',type:'map_output',x:620,y:40,params:{label:'Ground map',inputMode:'raster'}}],
  edges:[{id:'e1',from:'area',to:'ground',port:'area'},{id:'e2',from:'ground',to:'map',port:'raster'}]};

/** THE WHOLE WINDOW, THE PREVIEW BESIDE THE SETTINGS (the practitioner, 2026-12-13: "preview the raster file or files
 *  picked [...] side by side so easier to see and full page not a window dialog"), measured as drawn. */
async function fillsTheWindowBeside(page,dialog){
  const [across,wide]=await page.evaluate(()=>[innerWidth,document.getElementById('raster-dialog').getBoundingClientRect().width]);
  assert.ok(Math.abs(across-wide)<=1,`the dialog is ${wide} px wide in a window of ${across}`);
  const settings=await dialog.locator('.config-beside-settings').boundingBox(),preview=await dialog.locator('.config-beside-preview').boundingBox();
  assert.ok(preview.x>=settings.x+settings.width,'the preview is beside the settings, not below them');
  assert.ok(preview.width>=0.5*wide,`the preview takes ${preview.width} of ${wide} px`);
}

test('one file chosen is drawn from its overview beside the settings, in the whole window, with the study area over it',async({page})=>{
  test.setTimeout(120000);
  await page.goto('/?example=blank');await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="ground"]').click();
  await page.locator('#prepare-raster').click();
  const dialog=page.locator('#raster-dialog');
  await fillsTheWindowBeside(page,dialog);
  await dialog.locator('#raster-file').setInputFiles(files[0]);
  const map=dialog.locator('.config-beside-preview #raster-tiles-map');
  await expect(map.locator('image')).toHaveCount(1,{timeout:60000});
  await expect(map.locator('[data-raster-file-box]')).toHaveCount(1);
  await expect(map.locator('[data-raster-tile-box]')).toHaveCount(0);
  await expect(map.locator('path[stroke-dasharray]')).toHaveCount(1);
  await expect(map).toHaveAttribute('aria-label',`Map of ${name(120,15)} and the study area.`);
  // Its names drawn at their own size: the map is no wider than its column.
  const [drawn,column]=await map.evaluate(svg=>[svg.getBoundingClientRect().width,Number(svg.getAttribute('width'))]);
  assert.ok(Math.abs(drawn-column)<=1,`the map is drawn ${drawn} px wide for ${column}`);
});

test('several files are placed on a map around the study area; those reaching it are chosen and laid side by side',async({page},info)=>{
  test.setTimeout(120000);
  const found=[],scan=scanner(page,info,found);
  await page.goto('/?example=blank');await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="ground"]').click();
  await page.locator('#prepare-raster').click();
  const dialog=page.locator('#raster-dialog');
  await dialog.locator('#raster-file').setInputFiles(files);
  const list=dialog.locator('#raster-tiles');
  await expect(list.locator('legend')).toHaveText('Files to read: 2 of 7 reach the study area',{timeout:60000});
  // Chosen: the two reaching it. Listed but not chosen: the three around it. Counted: the one far away; named: the one unread.
  for(const [w,n] of [[120,15],[121,15]])await expect(list.getByLabel(name(w,n))).toBeChecked();
  for(const [w,n] of [[119,15],[120,14],[121,14]])await expect(list.getByLabel(name(w,n)+' (near, does not reach it)')).not.toBeChecked();
  await expect(list.locator('.description')).toHaveText('1 more file lies away from the study area and is not listed.');
  await expect(list.locator('details summary')).toHaveText('1 file could not be read');
  // Each file around the area drawn from its overview, the two chosen outlined heavily, the area over them.
  const map=dialog.locator('#raster-tiles-map');
  await expect(map.locator('image')).toHaveCount(5);
  await expect(map.locator('rect[stroke-width="3"]')).toHaveCount(2);
  await expect(map.locator('[data-scale-key]')).toHaveCount(1);
  // Tiles take the whole window, the preview beside the settings, and each file's box carries its name, or the part of
  // it that is its own. Measured: the class was there in 0.19.0 while an older rule held the dialog at 820 px.
  await fillsTheWindowBeside(page,dialog);
  await expect(map.locator('[data-raster-tile-label]')).toHaveCount(5);
  const labelled=await map.locator('[data-raster-tile-label]').evaluateAll(ts=>ts.map(t=>[t.textContent,
    t.ownerSVGElement.querySelector(`[data-raster-tile-box="${t.dataset.rasterTileLabel}"] title`).textContent.replace(/, chosen$/,'')]));
  for(const [label,title] of labelled)assert.ok(title===label||title===`DeltaDTM_v1_1_${label}.tif`,`${label} labels ${title}`);
  await expect(dialog.locator('#raster-status')).toHaveText('Window over the study area: 52 × 39 cells, from 2 files.');
  await scan('raster-tiles-dialog','light','#raster-dialog');
  // Left out in the list, the window is the one file's; chosen again on the map.
  await list.getByLabel(name(121,15)).uncheck();
  await expect(dialog.locator('#raster-status')).toHaveText('Window over the study area: 26 × 39 cells, from 1 file.');
  await map.locator(`[data-raster-tile-box]`).filter({has:page.locator(`title:text-is("${name(121,15)}")`)}).dispatchEvent('click');
  await expect(dialog.locator('#raster-status')).toHaveText('Window over the study area: 52 × 39 cells, from 2 files.');
  await expect(dialog.locator('#config-apply')).toBeEnabled();
  await dialog.locator('#config-apply').click();
  await expect(dialog).toHaveCount(0,{timeout:60000});
  await expect(page.locator('.standard-sentence')).toHaveText(`Keeps 52 × 39 cells from 2 files laid side by side (${name(120,15)}, ${name(121,15)}), from this device, around the study area.`);
  const asset=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='ground').params.asset);
  assert.deepEqual(asset.source.files.map(f=>f.filename),[name(120,15),name(121,15)]);
  assert.ok(asset.source.files.every(f=>/^[a-f0-9]{64}$/.test(f.sha256)));
  assert.deepEqual(asset.metadata.bounds.map(v=>+v.toFixed(6)),[120.59375,14.296875,121.40625,14.90625]);
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  // The record of the run names each file by its digest.
  await page.locator('[data-view="rules"]').click();
  const evidence=page.waitForEvent('download');await page.locator('#download-evidence').click();
  const facts=JSON.parse(readFileSync(await (await evidence).path(),'utf8')).receipts.find(r=>r.nodeId==='ground').facts;
  for(const f of asset.source.files)expect(facts).toContain(`<urn:sha256:${f.sha256}> a fw:LocalFileDescriptor; dct:title "${f.filename}"`);
  expect(report(info,found,'raster-tiles')).toEqual([]);
});
