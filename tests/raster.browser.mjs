import {test,expect,freshContext} from './fixtures.mjs';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {fromFile,fromArrayBuffer} from 'geotiff';
import {encodeRaster} from '../build/raster.js';
import {runOpened} from './run-opened.mjs';
// OLD NALEDI RETIRED on 2026-11-11 with its raster clipping workflow (docs/audits/old-naledi-audit.md). These tests used
// it as ground to clip; a drawn area over the same ground, inside the synthetic rasters below, stands in for both.
const NALEDI_AREA={type:'Polygon',coordinates:[[[25.900,-24.690],[25.915,-24.690],[25.915,-24.678],[25.900,-24.678],[25.900,-24.690]]]};
const oldNalediWorkflow=()=>({schema:'fieldwork/workflow/1',name:'Raster clipping',nodes:[
  {id:'area',type:'study_area',x:20,y:40,params:{label:'Old Naledi',source:'drawn',selectionMode:'polygon',geometry:NALEDI_AREA}}],edges:[]});
const rasterWorkflow=()=>({schema:'fieldwork/workflow/1',name:'Raster clipping',nodes:[
  ...oldNalediWorkflow().nodes,
  {id:'raster-input',type:'raster_input',x:310,y:190,params:{label:'WorldPop raster'}},
  {id:'raster-clip',type:'clip_raster',x:610,y:40,params:{label:'Clip to Old Naledi',method:'all-touched',marginPixels:0,
    cutline:{geometry:NALEDI_AREA,selectionMode:'polygon'}}},
  {id:'raster-map',type:'map_output',x:920,y:40,params:{label:'Clipped population raster',inputMode:'raster'}}],
  edges:[{id:'area-input',from:'area',to:'raster-input',port:'area'},{id:'area-clip',from:'area',to:'raster-clip',port:'area'},
    {id:'input-clip',from:'raster-input',to:'raster-clip',port:'raster'},{id:'clip-map',from:'raster-clip',to:'raster-map',port:'raster'}]});
import {openWorkflow} from './open-workflow.mjs';
const real=process.env.FIELDWORK_WORLDPOP_FILE;
/** Clip raster's inclusion rule, set where it is set: its Configure… dialog (experiment 186, 0.149.0). */
async function clipMethod(page,method){await page.locator('#configure-step').click();await page.locator('#clip-config #clip-method').selectOption(method);await page.locator('#clip-config #config-apply').click();}

test('all-touched margin is adjustable, saved on Clip raster and masked at display edges',async({page})=>{
 await page.goto('/?example=blank');await page.locator('#workflow-file').setInputFiles({name:'raster.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(rasterWorkflow()))});
 await page.locator('[data-view="workflow"]').click();await page.locator('.react-flow__node[data-id="raster-input"]').click();
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));
 const metadata={width:60,height:60,origin:[25.88,-24.67],resolution:[.001,-.001]},values=Array.from({length:3600},(_,i)=>i%23===0?null:i/10);
 await page.locator('#prepare-raster').click();await page.locator('#raster-padding').selectOption('1');await page.locator('#raster-file').setInputFiles({name:'padded.tif',mimeType:'image/tiff',buffer:Buffer.from(encodeRaster({metadata,values}))});await expect(page.locator('#raster-dialog #config-apply')).toBeEnabled();await page.locator('#raster-dialog #config-apply').click();
 await page.locator('[data-view="workflow"]').click();await page.locator('.react-flow__node[data-id="raster-clip"]').click();await expect(page.locator('.standard-sentence')).toContainText('the boundary touches');const area=(await saved()).nodes.find(n=>n.type==='study_area');
 await page.locator('#preview-raster-clip').click();await page.locator('#clip-preview-margin').fill('1.1');await expect(page.locator('#area-dialog #config-apply')).toBeDisabled();await expect(page.locator('#area-feedback')).toHaveAttribute('role','alert');await page.locator('#clip-preview-margin').fill('0.5');await expect(page.locator('#area-dialog #config-apply')).toBeEnabled();await page.locator('#area-dialog #config-cancel').click();await page.locator('#config-discard').click();assert.equal((await saved()).nodes.find(n=>n.type==='clip_raster').params.marginPixels,0);
 await page.locator('#preview-raster-clip').click();await page.locator('#clip-preview-margin').fill('0.5');const predicted=await page.locator('#raster-preview-status').textContent();await page.locator('#area-dialog #config-apply').click();await expect(page.locator('#area-dialog')).not.toBeVisible();assert.deepEqual((await saved()).nodes.find(n=>n.type==='study_area'),area);
  await page.locator('[data-view="results"]').click();
 await page.locator('#run-button').click();await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});await expect(page.locator('#result-metrics')).toContainText('All-touched polygon mask');await expect(page.locator('#map image')).toHaveAttribute('mask','url(#raster-visible-footprint)');await expect(page.locator('#map mask path')).toHaveAttribute('stroke-width','1');
 await page.locator('[data-view="rules"]').click();const evidence=page.waitForEvent('download');await page.locator('#download-evidence').click();const receipt=JSON.parse(await readFile(await (await evidence).path(),'utf8')),grid=receipt.outputs.find(o=>o.raster).raster;assert.equal(grid.mask.method,'all-touched');assert.equal(grid.mask.marginPixels,.5);assert.ok(predicted.includes(`${grid.mask.valid} with data`));assert.match(receipt.receipts.find(r=>r.nodeId==='raster-clip').facts,/fw:rasterMarginPixels 0\.5/);
 // Rasterize the actual SVG mask: inside remains opaque and distant outside is transparent.
 const sample=await page.locator('#map').evaluate(async svg=>{
  const clone=svg.cloneNode(true);clone.querySelectorAll('text').forEach(el=>el.remove());clone.querySelectorAll(':scope > path').forEach(el=>el.remove());clone.setAttribute('xmlns','http://www.w3.org/2000/svg');clone.setAttribute('width','850');clone.setAttribute('height','295');
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml'}));try{const img=new Image();img.src=url;await img.decode();const c=document.createElement('canvas');c.width=850;c.height=295;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);const a=[...ctx.getImageData(0,0,850,295).data].filter((_,i)=>i%4===3);return {empty:a[0],opaque:a.filter(v=>v===255).length,clear:a.filter(v=>v===0).length};}finally{URL.revokeObjectURL(url);}
 });assert.equal(sample.empty,0);assert.ok(sample.opaque>1000);assert.ok(sample.clear>1000);
 await page.locator('[data-view="workflow"]').click();await page.screenshot({path:'test-results/raster-all-touched-margin.png'});await page.reload();await runOpened(page,{timeout:45000});assert.equal((await saved()).nodes.find(n=>n.type==='clip_raster').params.marginPixels,.5);
});
// The raster worked workspace's own test retired with it on 2026-11-11 (docs/audits/old-naledi-audit.md).
test('clip preview adjusts boundary parameters before running and preserves drafts, Undo and offline pixels',async({page})=>{
 const w=oldNalediWorkflow();w.nodes=w.nodes.filter(n=>n.type==='study_area');w.edges=[];delete w.outputId;
 await page.goto('/?example=blank');await page.locator('#workflow-file').setInputFiles({name:'preview.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(w))});
 const metadata={width:60,height:60,origin:[25.88,-24.67],resolution:[.001,-.001]},values=Array.from({length:3600},(_,i)=>i%23===0?null:i/10);
  await page.locator('[data-view="workflow"]').click();
 await page.locator('[data-add="raster_input"]').click();await page.locator('#prepare-raster').click();await page.locator('#raster-file').setInputFiles({name:'preview.tif',mimeType:'image/tiff',buffer:Buffer.from(encodeRaster({metadata,values}))});await expect(page.locator('#raster-dialog #config-apply')).toBeEnabled();await page.locator('#raster-dialog #config-apply').click();await expect(page.locator('#raster-dialog')).toHaveCount(0);
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1'))),source=(await saved()).nodes.find(n=>n.type==='raster_input');
  await page.locator('[data-view="workflow"]').click();
 await page.locator('[data-add="clip_raster"]').click();await clipMethod(page,'cell-center');await page.locator('#connect-raster').selectOption(source.id);let baseline=await saved();
 await page.locator('#preview-raster-clip').click();await expect(page.locator('#area-dialog')).toBeVisible();await expect(page.locator('.raster-preview-image')).toBeVisible();await expect(page.locator('#area-online')).not.toBeChecked();await expect(page.locator('#raster-preview-status')).toContainText('centers inside');await expect(page.locator('#area-dialog #config-apply')).toBeEnabled();
 await expect(page.locator('.raster-preview-image')).toHaveJSProperty('complete',true);await page.screenshot({path:'test-results/raster-preview-polygon.png'});
 await page.locator('#raster-preview-opacity').fill('30');await expect(page.locator('.raster-preview-image')).toHaveCSS('opacity','0.3');assert.deepEqual(await saved(),baseline);
 await page.locator('#area-dialog #config-apply').click();await expect(page.locator('#area-dialog')).not.toBeVisible();assert.deepEqual((await saved()).nodes.find(n=>n.type==='study_area'),baseline.nodes.find(n=>n.type==='study_area'));assert.ok((await saved()).nodes.find(n=>n.type==='clip_raster').params.cutline);baseline=await saved();await page.locator('#preview-raster-clip').click();await page.locator('#area-dialog #config-apply').click();assert.deepEqual(await saved(),baseline);await page.locator('#preview-raster-clip').click();await expect(page.locator('#area-dialog')).toBeVisible();
 const bounds=source.params.asset.metadata.bounds;
 async function rectangle(b){for(const [i,key] of ['west','south','east','north'].entries())await page.locator('#area-'+key).fill(String(b[i]));await expect(page.locator('#area-dialog #config-apply')).toBeDisabled();await page.locator('#area-use-bounds').click();}
 await rectangle([bounds[0]-.01,bounds[1],bounds[2],bounds[3]]);await expect(page.locator('#area-feedback')).toContainText("reaches past this raster's west edge");await expect(page.locator('#area-dialog #config-apply')).toBeEnabled();
 const b=[bounds[0]+.002,bounds[1]+.002,bounds[2]-.002,bounds[3]-.002];await rectangle(b);await expect(page.locator('#area-dialog #config-apply')).toBeEnabled();await page.locator('#area-dialog #config-cancel').click();await page.locator('#config-discard').click();assert.deepEqual(await saved(),baseline);
 await expect(page.locator('#offline-status')).toHaveAttribute('data-state','ready');await page.context().setOffline(true);
 await page.locator('#preview-raster-clip').click();await expect(page.locator('#area-dialog')).toBeVisible();await rectangle(b);const predicted=(await page.locator('#raster-preview-status').textContent()).match(/Preview: (\d+) × (\d+) cells; (\d+) centers inside, (\d+) with data, (\d+) outside/).slice(1).map(Number);await page.screenshot({path:'test-results/raster-preview-adjust.png'});
 await page.evaluate(()=>{window.originalSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='fieldwork-workflow-v1')throw new DOMException('Test storage quota','QuotaExceededError');return window.originalSetItem.call(this,key,value);};});await page.locator('#area-dialog #config-apply').click();await expect(page.locator('#area-dialog')).toBeVisible();await expect(page.locator('#area-feedback')).toContainText('could not be saved');assert.deepEqual(await saved(),baseline);await page.evaluate(()=>{Storage.prototype.setItem=window.originalSetItem;delete window.originalSetItem;});
 await page.locator('#area-dialog #config-apply').click();await expect(page.locator('#area-dialog')).not.toBeVisible();const edited=await saved();assert.equal(edited.nodes.find(n=>n.type==='clip_raster').params.cutline.selectionMode,'bbox');assert.deepEqual(edited.nodes.find(n=>n.type==='raster_input').params.asset,source.params.asset);assert.deepEqual(edited.nodes.find(n=>n.type==='study_area').params,baseline.nodes.find(n=>n.type==='study_area').params);assert.notDeepEqual(edited.nodes.find(n=>n.type==='clip_raster').params.cutline,baseline.nodes.find(n=>n.type==='clip_raster').params.cutline);
 await page.locator('#undo-button').click();assert.deepEqual((await saved()).nodes,baseline.nodes);await page.locator('#redo-button').click();assert.deepEqual((await saved()).nodes,edited.nodes);
  await page.locator('[data-view="results"]').click();
 await page.locator('#add-raster-map').click();await page.locator('#run-button').click();await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});await expect(page.locator('#map image')).toHaveCount(1);
 await page.locator('[data-view="rules"]').click();const evidence=page.waitForEvent('download');await page.locator('#download-evidence').click();const receipt=JSON.parse(await readFile(await (await evidence).path(),'utf8')),grid=receipt.outputs.find(o=>o.raster).raster;assert.deepEqual([grid.metadata.width,grid.metadata.height,grid.mask.inside,grid.mask.valid,grid.mask.outside],predicted);assert.deepEqual(grid.boundary,edited.nodes.find(n=>n.type==='clip_raster').params.cutline.geometry);
 await page.reload();await runOpened(page,{timeout:45000});assert.deepEqual((await saved()).nodes.find(n=>n.type==='clip_raster').params.cutline,edited.nodes.find(n=>n.type==='clip_raster').params.cutline);
  await page.locator('[data-view="workflow"]').click();
 await page.locator('#fit-button').click();await page.locator('.react-flow__node[data-id^="clip_raster-"]').click();await page.locator('#configure-step').click();await page.locator('#clip-config #reset-clip-boundary').check();await page.locator('#clip-config #config-apply').click();assert.equal((await saved()).nodes.find(n=>n.type==='clip_raster').params.cutline,undefined);await page.locator('#undo-button').click();assert.deepEqual((await saved()).nodes.find(n=>n.type==='clip_raster').params.cutline,edited.nodes.find(n=>n.type==='clip_raster').params.cutline);assert.deepEqual((await saved()).nodes.find(n=>n.type==='study_area'),baseline.nodes.find(n=>n.type==='study_area'));
});
async function exercise(page,file){
 const w=oldNalediWorkflow();w.name='Old Naledi raster clipping';w.nodes=w.nodes.filter(n=>n.type==='study_area');w.edges=[];delete w.outputId;
 await page.goto('/?example=blank');await page.locator('#workflow-file').setInputFiles({name:'raster-workflow.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(w))});
  await page.locator('[data-view="workflow"]').click();
 await page.locator('[data-add="raster_input"]').click();await page.locator('#prepare-raster').click();await page.locator('#raster-file').setInputFiles(file);await expect(page.locator('#raster-dialog #config-apply')).toBeEnabled();if(typeof file==='string'){await page.locator('#raster-worldpop').click();await expect(page.locator('#raster-source-identifier')).toHaveValue('10.5258/SOTON/WP00839');}else{await page.locator('#raster-source-sourceURL').fill('https://example.org/raster');await page.locator('#raster-source-citation').fill('Synthetic raster citation');await page.locator('#raster-source-units').fill('test units');}await page.locator('#raster-dialog #config-apply').click();await expect(page.locator('#raster-dialog')).toHaveCount(0);
 const saved=JSON.parse(await page.evaluate(()=>localStorage.getItem('fieldwork-workflow-v1'))),source=saved.nodes.find(n=>n.type==='raster_input');assert.equal(saved.manifest.inventory.assets.length,1);await page.locator('#prepare-raster').click();await expect(page.locator('#raster-source-citation')).toHaveValue(source.params.asset.provenance.citation);await page.locator('#raster-source-notes').fill('Reviewed source attribution; clipping is a derived product.');await page.screenshot({path:'test-results/raster-source-metadata-editor.png'});await page.locator('#raster-dialog #config-apply').click();await expect(page.locator('#raster-dialog')).toHaveCount(0);
  await page.locator('[data-view="workflow"]').click();
 await page.locator('[data-add="clip_raster"]').click();await clipMethod(page,'cell-center');await page.locator('#connect-raster').selectOption(source.id);await page.locator('#add-raster-map').click();
  await page.locator('[data-view="results"]').click();
 await page.locator('#run-button').click();await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});await expect(page.locator('#map image')).toHaveCount(1);await expect(page.locator('#result-metrics')).toContainText('Cell-center polygon mask');
 const download=page.waitForEvent('download');await page.locator('#raster-download').click();const derivative=await readFile(await (await download).path());assert.ok(derivative.length>100);const tiff=await fromArrayBuffer(derivative.buffer.slice(derivative.byteOffset,derivative.byteOffset+derivative.byteLength)),image=await tiff.getImage(),description=JSON.parse(String(await image.getFileDirectory().loadValue('ImageDescription')).replace(/\x00+$/,''));assert.equal(description.source.citation,source.params.asset.provenance.citation);assert.equal(description.source.notes,'Reviewed source attribution; clipping is a derived product.');assert.equal(description.retainedInputSHA256,source.params.asset.sha256);await tiff.close();
 await page.locator('[data-view="rules"]').click();const evidence=page.waitForEvent('download');await page.locator('#download-evidence').click();const receipt=JSON.parse(await readFile(await (await evidence).path(),'utf8'));assert.match(receipt.receipts.find(r=>r.nodeId.startsWith('clip_raster')).facts,/RasterClipping/);assert.match(receipt.receipts.find(r=>r.nodeId.startsWith('clip_raster')).facts,/dct:bibliographicCitation/);assert.equal(receipt.outputs.find(o=>o.raster).raster.asset.provenance.citation,source.params.asset.provenance.citation);
 const grid=receipt.outputs.find(o=>o.raster).raster;
  // THE AREA'S CELLS AND NO OTHERS, in the made-up file, whose cells' edges the area's edges fall on: the window held a row
  // and a column outside it only because (25.900 - 25.88) / 0.001 is 19.9999999999996 in floating point, floored to 19
  // (Gemini's review of PR #45, 2026-12-13). Masking cells outside the clip is tested above, with a margin.
  if(!real)assert.equal(grid.mask.outside,0);assert.ok(grid.mask.valid>0);assert.equal(grid.values.filter(v=>v!==null).length,grid.mask.valid);
  await page.locator('[data-view="results"]').click();
 await expect(page.locator('#map > rect')).toHaveCount(0);await expect(page.locator('#map [data-raster-nodata-background]')).toHaveAttribute('fill-rule','evenodd');
 const alpha=await page.locator('#map image').evaluate(async el=>{const img=new Image();img.src=el.getAttribute('href');await img.decode();const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);return [...ctx.getImageData(0,0,c.width,c.height).data].filter((_,i)=>i%4===3);});assert.deepEqual(alpha,grid.values.map(v=>v===null?0:255));
 await page.locator('[data-view="workflow"]').click();await page.screenshot({path:'test-results/'+(real?'worldpop':'synthetic')+'-raster.png'});
 return {source,grid,receipt};
}
test('raster input, explicit clip, map, portable assets and offline rerun',async({page,browser,baseURL})=>{
 const metadata={width:60,height:60,origin:[25.88,-24.67],resolution:[0.001,-0.001]},values=Array.from({length:3600},(_,i)=>i%23===0?null:i/10),buffer=Buffer.from(encodeRaster({metadata,values}));
 await exercise(page,{name:'synthetic.tif',mimeType:'image/tiff',buffer});
 await expect(page.locator('#offline-status')).toHaveAttribute('data-state','ready');await page.context().setOffline(true);await page.reload();await runOpened(page,{timeout:45000});
 await page.locator('#backup-button').click();await page.locator('#encrypted-export').click();await expect(page.locator('#package-dialog')).toContainText('1 raster windows');await page.locator('#package-password').fill('raster package passphrase');await page.locator('#package-confirm').fill('raster package passphrase');const exported=page.waitForEvent('download');await page.locator('#package-submit').click();const zip=await readFile(await (await exported).path());
 const context=await freshContext(browser,{baseURL}),fresh=await context.newPage();try{await fresh.goto('/?example=blank');await expect(fresh.locator('#offline-status')).toHaveAttribute('data-state','ready');await context.setOffline(true);await fresh.locator('#workflow-file').setInputFiles({name:'raster.zip',mimeType:'application/zip',buffer:zip});await fresh.locator('#package-password').fill('raster package passphrase');await fresh.locator('#package-submit').click();await expect(fresh.locator('#package-dialog')).toHaveCount(0);await fresh.locator('#run-button').click();await expect(fresh.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});await fresh.locator('[data-view="results"]').click();await expect(fresh.locator('#map image')).toHaveCount(1);const restored=await fresh.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));assert.equal(restored.nodes.find(n=>n.type==='raster_input').params.asset.provenance.citation,'Synthetic raster citation');assert.equal(restored.nodes.find(n=>n.type==='raster_input').params.asset.provenance.notes,'Reviewed source attribution; clipping is a derived product.');}finally{await context.close();}
});
test('local WorldPop file clips to Old Naledi without retaining the national raster',async({page})=>{test.skip(!real,'Set FIELDWORK_WORLDPOP_FILE for the private local-file exercise.');const {source,grid}=await exercise(page,real);await page.locator('#fit-button').click();await page.locator('.react-flow__node[data-id^="clip_raster-"]').click();await page.locator('#preview-raster-clip').click();await expect(page.locator('#area-dialog')).toBeVisible();await expect(page.locator('#raster-preview-status')).toContainText(`${grid.mask.valid} with data`);await expect(page.locator('#area-dialog #config-apply')).toBeEnabled();await page.screenshot({path:'test-results/worldpop-preview-polygon.png'});await page.locator('#area-dialog #config-cancel').click();await page.locator('#config-discard').click();assert.equal(source.params.asset.source.metadata.width,11248);assert.ok(source.params.asset.bytes<100000);const tiff=await fromFile(real);try{const image=await tiff.getImage(),values=await image.readRasters({window:source.params.asset.window,samples:[0],interleave:true});for(let i=0;i<grid.values.length;i++)if(grid.values[i]!==null)assert.equal(grid.values[i],values[i]);}finally{await tiff.close();}await writeFile('test-results/worldpop-raster-validation.json',JSON.stringify({source:source.params.asset,mask:grid.mask,range:[Math.min(...grid.values.filter(v=>v!==null)),Math.max(...grid.values.filter(v=>v!==null))]},null,2));});

 test('default Map accepts clipped raster by visible drag connector and Undo restores prior inputs',async({page})=>{
 const w=oldNalediWorkflow();w.nodes=w.nodes.filter(n=>n.type==='study_area');w.nodes[0].x=0;w.nodes[0].y=0;w.nodes.push({id:'clip',type:'clip_raster',x:300,y:0,params:{label:'Clipped raster',method:'cell-center'}},{id:'map',type:'map_output',x:650,y:0,params:{label:'Map'}});w.edges=[{id:'existing',from:'area',to:'map',port:'area'}];delete w.outputId;
 await page.goto('/?example=blank');await page.locator('#workflow-file').setInputFiles({name:'map-connector.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(w))});
  await page.locator('[data-view="workflow"]').click();
 await page.locator('.react-flow__node[data-id="map"]').click();await expect(page.locator('#output-input-mode')).toHaveCount(0,{timeout:5000});
 // Not yet drawn, so no raster picker: the Inspector offers one picker per layer the map draws,
 // plus the configurable one that can add any result this map could draw.
 await expect(page.locator('#map-raster')).toHaveCount(0);
 await expect(page.locator('#map-add-layer')).toBeVisible();
 const source=page.locator('.react-flow__node[data-id="clip"] [data-handleid="out"]'),target=page.locator('.react-flow__node[data-id="map"] [data-handleid="layer"]');await expect(target).toHaveAttribute('aria-hidden','true');await page.locator('#fit-button').click();await page.waitForTimeout(300);
 const a=await source.boundingBox(),b=await target.boundingBox();await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:20});await page.mouse.up();
 await expect(page.locator('#map-raster')).toHaveValue('clip');const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')));// The other layers stay wired. Connecting a raster used to delete them, which is how a mode
 // change paid for itself with a practitioner's connections.
 assert.deepEqual((await saved()).edges.filter(e=>e.port==='raster').map(e=>[e.from,e.to,e.port]),[['clip','map','raster']]);
 await page.locator('#undo-button').click();await expect(page.locator('#output-input-mode')).toHaveCount(0,{timeout:5000});await expect(page.locator('#map-area')).toHaveValue('area');assert.deepEqual((await saved()).edges,w.edges);
 // Re-added through the configurable picker, which is the Inspector half of the one port on the
 // node: choose a result and it binds to the port its type belongs to.
  await page.locator('[data-view="workflow"]').click();
 await page.locator('#map-add-layer').selectOption('clip');await page.reload();await page.locator('.react-flow__node[data-id="map"]').click();await expect(page.locator('#map-raster')).toHaveValue('clip');
 });


// A MAP WITH NO MODE MUST STILL DRAW THE RASTER. Input mode was removed 2026-10-15 and
// `drawnMode` chooses the renderer from what is wired; network and polygons were converted to
// it and raster and decisions were left reading `node.params.inputMode`, which a map created by
// dragging or by the palette does not have. Every raster test above reaches its map through the
// `#add-raster-map` button, which still writes `inputMode:'raster'`, so all of them passed
// while a practitioner connecting a WorldPop raster to a Map saw nothing drawn and no error.
// The sibling test asserts the WIRING survives the drag; this asserts a PIXEL arrives, which
// is the claim that was never made.
test('a Map with no stored input mode draws a raster wired to it',async({page})=>{
 const metadata={width:40,height:40,origin:[25.88,-24.67],resolution:[0.001,-0.001]},values=Array.from({length:1600},(_,i)=>i%17===0?null:i/10);
 const w=oldNalediWorkflow();w.nodes=w.nodes.filter(n=>n.type==='study_area');w.edges=[];delete w.outputId;
 await page.goto('/?example=blank');await page.locator('#workflow-file').setInputFiles({name:'raster-no-mode.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(w))});
 await page.locator('[data-view="workflow"]').click();
 await page.locator('[data-add="raster_input"]').click();await page.locator('#prepare-raster').click();
 await page.locator('#raster-file').setInputFiles({name:'synthetic.tif',mimeType:'image/tiff',buffer:Buffer.from(encodeRaster({metadata,values}))});
 await expect(page.locator('#raster-dialog #config-apply')).toBeEnabled();
 await page.locator('#raster-source-sourceURL').fill('https://example.org/raster');
 await page.locator('#raster-source-citation').fill('Synthetic raster citation');
 await page.locator('#raster-source-units').fill('test units');
 await page.locator('#raster-dialog #config-apply').click();await expect(page.locator('#raster-dialog')).toHaveCount(0);
 const source=JSON.parse(await page.evaluate(()=>localStorage.getItem('fieldwork-workflow-v1'))).nodes.find(n=>n.type==='raster_input');
 await page.locator('[data-view="workflow"]').click();
 await page.locator('[data-add="clip_raster"]').click();await clipMethod(page,'cell-center');
 await page.locator('#connect-raster').selectOption(source.id);
 const clip=JSON.parse(await page.evaluate(()=>localStorage.getItem('fieldwork-workflow-v1'))).nodes.find(n=>n.type==='clip_raster');
 // The palette's Map, not the Clip raster node's `Add raster map` button: this one carries no
 // inputMode, which is the condition the regression needed.
 await page.locator('[data-add="map_output"]').click();
 const map=JSON.parse(await page.evaluate(()=>localStorage.getItem('fieldwork-workflow-v1'))).nodes.find(n=>n.type==='map_output');
 assert.equal(map.params.inputMode,undefined);
 await page.locator('#map-add-layer').selectOption(clip.id);
 await expect(page.locator('#map-raster')).toHaveValue(clip.id);
 assert.equal(JSON.parse(await page.evaluate(()=>localStorage.getItem('fieldwork-workflow-v1'))).nodes.find(n=>n.type==='map_output').params.inputMode,undefined);
 await page.locator('[data-view="results"]').click();
 await page.locator('#run-button').click();
 await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
 await expect(page.locator('#map image')).toHaveCount(1);
 await expect(page.locator('#result-metrics')).toContainText('Cell-center polygon mask');
});
// THE VALID CELLS ARE COUNTED, NOT COPIED, AND NO DATA IS NOT COUNTED (2026-11-17). The Results line copied every cell to
// count them, which killed the tab on Botswana's WorldPop window, and counted no-data cells as valid, since they are NaN.
test('a raster wired straight to a Map says how many of its cells hold a value',async({page})=>{
 const w=oldNalediWorkflow();w.nodes.push({id:'raster-input',type:'raster_input',x:310,y:190,params:{label:'Raster'}},{id:'raster-map',type:'map_output',x:620,y:40,params:{label:'Map',inputMode:'raster'}});
 w.edges=[{id:'a',from:'area',to:'raster-input',port:'area'},{id:'b',from:'raster-input',to:'raster-map',port:'raster'}];
 await page.goto('/?example=blank');await page.locator('#workflow-file').setInputFiles({name:'raster.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(w))});
 await page.locator('[data-view="workflow"]').click();await page.locator('.react-flow__node[data-id="raster-input"]').click();
 const metadata={width:60,height:60,origin:[25.88,-24.67],resolution:[.001,-.001]},values=Array.from({length:3600},(_,i)=>i%23===0?null:i/10);
 await page.locator('#prepare-raster').click();await page.locator('#raster-file').setInputFiles({name:'gaps.tif',mimeType:'image/tiff',buffer:Buffer.from(encodeRaster({metadata,values}))});
 await expect(page.locator('#raster-dialog #config-apply')).toBeEnabled();await page.locator('#raster-dialog #config-apply').click();await expect(page.locator('#raster-dialog')).toHaveCount(0);
 await page.locator('[data-view="results"]').click();await page.locator('#run-button').click();
 await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
 const [,w0,h0,valid]=(await page.locator('#result-metrics').textContent()).match(/^(\d+) x (\d+) cells \| ([\d,]+) valid/);
 const cells=Number(w0)*Number(h0),n=Number(valid.replaceAll(',',''));
 // Every 23rd cell of the source is no data, so a window of this size holds some.
 expect(n).toBeGreaterThan(0);expect(n).toBeLessThan(cells);
});

// CLIP RASTER ON THE STANDARD INSPECTOR (experiment 186, 0.149.0): Name, Inputs, Settings with Configure…, Result; and
// nothing reaches the step until Apply.
test('Clip raster\'s Inspector is the standard one, and its settings change only on Apply',async({page})=>{
 await page.goto('/?example=blank');await page.locator('#workflow-file').setInputFiles({name:'raster.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(rasterWorkflow()))});
 await page.locator('[data-view="workflow"]').click();await page.locator('.react-flow__node[data-id="raster-clip"]').click();
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='raster-clip').params);
 for(const name of ['label','inputs','settings','result'])await expect(page.locator(`#inspector-content [data-standard-section="${name}"]`)).toHaveCount(1);
 await expect(page.locator('#connect-raster')).toHaveValue('raster-input');await expect(page.locator('#connect-area')).toHaveValue('area');
 await expect(page.locator('.standard-sentence')).toContainText('its own, saved here');
 await expect(page.locator('.standard-result')).toContainText('Not run yet');
 // Cancel leaves the step as it was.
 await page.locator('#configure-step').click();const dialog=page.locator('#clip-config');
 await dialog.locator('#clip-margin').fill('0.5');await dialog.locator('#clip-margin').dispatchEvent('change');
 await expect(dialog).toContainText('and 0.5 cells beyond it');
 await dialog.locator('#config-cancel').click();if(await page.locator('#clip-config').count())await page.getByRole('button',{name:/discard/i}).click();
 expect((await saved()).marginPixels).toBe(0);
 // A margin out of range cannot be applied, and says why.
 await page.locator('#configure-step').click();
 await dialog.locator('#clip-margin').fill('2');await dialog.locator('#clip-margin').dispatchEvent('change');
 await expect(dialog.locator('#config-apply')).toBeDisabled();await expect(dialog).toContainText('from 0 to 1');
 // Apply writes the method, the margin and the boundary choice together.
 await dialog.locator('#clip-margin').fill('0.25');await dialog.locator('#clip-margin').dispatchEvent('change');
 await dialog.locator('#clip-method').selectOption('cell-center');await dialog.locator('#reset-clip-boundary').check();
 await dialog.locator('#config-apply').click();await expect(dialog).toHaveCount(0);
 const p=await saved();expect(p.method).toBe('cell-center');expect(p.marginPixels).toBe(0.25);expect(p.cutline).toBeUndefined();
 await expect(page.locator('.standard-sentence')).toContainText('whose centre is inside the boundary');
 await expect(page.locator('.standard-sentence')).toContainText('the connected study area');
});

/** ONLY THE CELLS BELOW A LEVEL (2026-12-10): typed in Configure…, refused where it is no number, said in the sentence; with
 *  a table on levels, its column is asked for instead. */
test('Clip raster keeps the cells below a level, typed or from a table of levels',async({page})=>{
 await page.goto('/?example=blank');await page.locator('#workflow-file').setInputFiles({name:'raster.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(rasterWorkflow()))});
 await page.locator('[data-view="workflow"]').click();await page.locator('.react-flow__node[data-id="raster-clip"]').click();
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='raster-clip').params);
 await page.locator('#configure-step').click();const dialog=page.locator('#clip-config');
 await expect(dialog.locator('#clip-level')).toHaveCount(0);
 await dialog.locator('#clip-below-on').check();
 await dialog.locator('#clip-level').fill('');await dialog.locator('#clip-level').dispatchEvent('change');
 await expect(dialog.locator('#config-apply')).toBeDisabled();await expect(dialog).toContainText('The level is a number');
 await dialog.locator('#clip-level').fill('1.25');await dialog.locator('#clip-level').dispatchEvent('change');
 await expect(dialog).toContainText('only the cells below 1.25');
 await dialog.locator('#config-apply').click();await expect(dialog).toHaveCount(0);
 expect((await saved()).below).toEqual({level:1.25});
 await expect(page.locator('.standard-sentence')).toContainText('only the cells below 1.25');
 // Unticked, the level goes.
 await page.locator('#configure-step').click();await dialog.locator('#clip-below-on').uncheck();await dialog.locator('#config-apply').click();
 expect((await saved()).below).toBeUndefined();
 // A table on levels: its column is asked for.
 const withTable=rasterWorkflow();
 withTable.nodes.push({id:'levels',type:'table_input',x:310,y:340,params:{label:'Gauge levels',keys:['site'],valueField:'level_2100',unit:'m',
   data:{kind:'data-table',keys:['site'],valueField:'level_2100',unit:'m',rows:[{key:{site:'145'},value:1.25}],rowCount:1,missingValueCount:0}}});
 withTable.edges.push({id:'levels-clip',from:'levels',to:'raster-clip',port:'levels'});
 await page.locator('#workflow-file').setInputFiles({name:'raster-levels.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(withTable))});
 await page.locator('[data-view="workflow"]').click();await page.locator('.react-flow__node[data-id="raster-clip"]').click();
 await expect(page.locator('#connect-levels')).toHaveValue('levels');
 // Its one column of numbers is read without a choice; the gauge's number is a key, not a level.
 await expect(page.locator('.standard-sentence')).toContainText('below the level in “level_2100” of “Gauge levels”');
 await page.locator('#configure-step').click();
 await expect(dialog.locator('#clip-level-column option')).toHaveText(['Choose a column','level_2100']);
 await dialog.locator('#clip-level-column').selectOption('level_2100');
 await dialog.locator('#config-apply').click();
 expect((await saved()).below).toEqual({levelColumn:'level_2100'});
 await expect(page.locator('.standard-sentence')).toContainText('below the level in “level_2100” of “Gauge levels”');
});
