import {test,expect} from './fixtures.mjs';
import {createHash} from 'node:crypto';
import {blankWorkflow,newStudyArea,bboxPolygon} from '../build/study-area.js';
import {block,pbf} from './pbf-fixture.mjs';

/** THE WIDGET HAD NO INSPECTOR, which is why these tests exist at all.
 *
 *  `polygon_input` was addable, implemented and covered by unit tests, and every parameter it
 *  declares could be set only by editing a workflow file: its features reached the canvas because
 *  the worked example's own file carried them. `input-stage-palette.browser.mjs` asserted the
 *  widget was in the palette the whole time, and it was -- addable is not configurable, the same
 *  gap `reachable_nodes` had.
 *
 *  A .osm.pbf is 124 MB and belongs on a practitioner's computer rather than in this repository,
 *  so the acquisition path is tested as far as the browser can go without one: the controls, the
 *  box the read will use, and which extract is offered for it. The read itself is
 *  `osm-areas.test.mjs`, against a .pbf that test writes. */

const place=async(page,type,name)=>{
  await page.locator('[data-view="workflow"]').click();
  await page.locator(`#node-library [data-add="${type}"]`).click();
  await page.locator('.node').filter({hasText:name}).first().click();
};
const blank=async page=>{
  await page.goto('/');
  await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');
  // The import handler is bound only once startup's awaits are over; a file given before that is dropped.
  await expect(page.locator('html[data-ready="true"]')).toHaveCount(1,{timeout:30000});
};
/** A study area already connected, imported as a workflow file.
 *
 *  Writing the geometry straight into localStorage and reloading does NOT work: the application
 *  rewrites that key from its own workspace on load, so the injected geometry is gone by the time
 *  the panel renders -- and the panel then says, correctly, that no area is connected. Importing
 *  the workflow is the device `area-measurement.browser.mjs` already uses.
 *
 *  Soho's box, because its covering extract is the one `street-engine.browser.mjs` pins. */
const SOHO=[-0.155,51.502,-0.119,51.525];
const withStudyArea=async page=>{
  const w=blankWorkflow();
  w.nodes=[{...newStudyArea(),id:'area-test',x:50,y:70},
    {id:'layer-test',type:'polygon_input',x:260,y:70,
     params:{label:'Water',data:{features:[]},inputMethod:'extract',kinds:['water']}}];
  w.nodes[0].params={...w.nodes[0].params,label:'Soho',selectionMode:'bbox',
    geometry:bboxPolygon(...SOHO)};
  w.edges=[{id:'area-edge',from:'area-test',to:'layer-test',port:'area'}];
  await blank(page);
  await page.locator('#workflow-file').setInputFiles(
    {name:'layer.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(w))});
  await page.locator('[data-view="workflow"]').click();
  // The node chosen once the imported workflow is drawn; chosen again where the first click came before its Inspector.
  const layer=page.locator('.react-flow__node[data-id="layer-test"]');
  await expect(layer).toBeVisible({timeout:45000});
  await expect(async()=>{await layer.click();await expect(page.locator('#configure-step')).toBeVisible({timeout:3000});}).toPass({timeout:30000});
  // Its settings are in Configure… since 2026-11-11 (experiment 186).
  await page.locator('#configure-step').click();
};
test('the widget has a panel, and offers both ways in',async({page})=>{
  await blank(page);
  await place(page,'polygon_input','Polygon layer');
  // The standard Inspector: one sentence and Configure…, which holds the steps (2026-11-11).
  await expect(page.locator('#inspector-content')).toContainText('No features yet');
  await expect(page.locator('#inspector-content #polygon-file')).toHaveCount(0);
  await page.locator('#configure-step').click();
  // A file layer is the default, because it is every layer that existed before acquisition did.
  await expect(page.locator('#polygon-input-method')).toHaveValue('file');
  await expect(page.locator('#polygon-file')).toBeVisible();
  await expect(page.locator('#polygon-config')).toContainText('Read as published');
  // The naming property is asked for and never guessed, which is the layer's own rule. The panel
  // was rewritten as guided steps on 2026-10-29 and says it in fewer words; the rule is the same
  // one, and a test that asserts the old sentence is testing the copy rather than the rule.
  await expect(page.locator('#polygon-config'))
    .toContainText('A property the file does not carry is refused rather than left blank');
  await expect(page.locator('#polygon-extract')).toHaveCount(0);
});

test('a file layer is kept in the payload store, not in the workflow',async({page})=>{
  await blank(page);
  await place(page,'polygon_input','Polygon layer');
  await page.locator('#configure-step').click();
  const layer={type:'FeatureCollection',features:[
    {type:'Feature',properties:{name:'First parish'},
     geometry:{type:'Polygon',coordinates:[[[-0.15,51.51],[-0.14,51.51],[-0.14,51.52],[-0.15,51.51]]]}},
    {type:'Feature',properties:{name:'Second parish'},
     geometry:{type:'Polygon',coordinates:[[[-0.13,51.51],[-0.12,51.51],[-0.12,51.52],[-0.13,51.51]]]}},
  ]};
  // NOTHING IS READ UNTIL APPLY, since 2026-10-29: choosing a file used to start the read, so
  // every setting above it had to be right before the file was picked.
  await page.locator('#polygon-file').setInputFiles(
    {name:'parishes.geojson',mimeType:'application/geo+json',buffer:Buffer.from(JSON.stringify(layer))});
  // Apply is the read, and the dialog closes once the layer is kept.
  await page.locator('#config-apply').click();
  await expect(page.locator('#polygon-config')).toHaveCount(0);
  // WHAT LANDED, shown in the panel: an import a practitioner cannot see is an import they
  // cannot check.
  await expect(page.locator('#inspector-content')).toContainText('parishes.geojson');
  await expect(page.locator('#inspector-content')).toContainText('2 features');
  await expect(page.locator('#inspector-content')).toContainText('On this device by digest');

  // WHAT localStorage HOLDS IS A WORKFLOW, not a polygon layer. South London's water at 45
  // vertices minimum is 788 kB of params against a 5,226,496-byte store written twice per save.
  const stored=await page.evaluate(()=>{
    const raw=JSON.parse(localStorage.getItem('fieldwork-workflow-v1'));
    const node=raw.nodes.find(n=>n.type==='polygon_input');
    return {ref:typeof node.params.dataRef,inline:node.params.data!==undefined,
      filename:node.params.source?.filename,features:node.params.source?.features};
  });
  expect(stored.ref).toBe('string');
  expect(stored.inline).toBe(false);
  expect(stored.filename).toBe('parishes.geojson');
  expect(stored.features).toBe(2);

  // And the reference resolves: a payload the store does not hold would reload into a refusal,
  // which is the failure `hydrateWorkflow` records for an imported project.
  await page.reload();
  await page.locator('[data-view="workflow"]').click();
  const back=await page.evaluate(()=>{
    const node=JSON.parse(localStorage.getItem('fieldwork-workflow-v1'))
      .nodes.find(n=>n.type==='polygon_input');
    return node.params.source.features;
  });
  expect(back).toBe(2);
  await expect(page.locator('.node').filter({hasText:'Polygon layer'})).toBeVisible();
});

test('the extract path states its box, and offers the extract that covers it',async({page})=>{
  await withStudyArea(page);
  await expect(page.locator('#polygon-extract')).toBeVisible();
  // The kinds are a closed set, because each is a claim about which tags mean an area.
  await expect(page.locator('[data-area-kind="water"]')).toBeVisible();
  await expect(page.locator('[data-area-kind="building"]')).toBeVisible();
  await expect(page.locator('#polygon-min-vertices')).toHaveValue('');
  await expect(page.locator('#polygon-margin')).toBeVisible();
  // The box is shown BEFORE the read: a margin only means something as the box it makes.
  await expect(page.locator('#polygon-config')).toContainText('-0.1550, 51.5020, -0.1190, 51.5250');
  await expect(page.locator('.extract-links')).toContainText('Greater London');
  // The margin has no ceiling. 2,000 m is where the Overpass path caps its own and where the
  // network extract's control stops; South London needs 5,000, and Teddington Lock is why.
  await page.locator('#polygon-margin').fill('5000');
  await page.locator('#polygon-margin').dispatchEvent('change');
  // Asserted as the BOX rather than as a sentence about it. The guided panel of 2026-10-29 says
  // "Reading <box>" and dropped the prose that named the margin; what matters is that the box a
  // reader is shown actually widened, and per axis -- a degree of longitude is shorter than a
  // degree of latitude at 51.5 north, so the two sides move by different amounts. On the WGS84 ellipsoid: GeographicLib
  // 2.2.0's Direct, 5,000 m south and west of the box's corner, gives 51.4571 and -0.2270.
  await expect(page.locator('#polygon-config')).toContainText('-0.2270, 51.4571');
  await expect(page.locator('#polygon-config')).not.toContainText('-0.1550, 51.5020, -0.1190');
});

/** READ WHERE IT SITS (0.228 item 6): the extract goes to the reader as the file, read a block at a time, and its digest
 *  is taken in slices. The areas and the digest are what reading it whole gave. */
test('an extract is read through the dialog: its water kept, its digest the file\'s',async({page})=>{
  await withStudyArea(page);
  const pond=[[1,-0.140,51.510],[2,-0.135,51.510],[3,-0.135,51.514],[4,-0.140,51.514]];
  const file=pbf([block(['','natural','water','name','The Serpentine'],{dense:pond,
    ways:[{id:10,tags:[['natural','water'],['name','The Serpentine']],refs:[1,2,3,4,1]}]})]);
  await page.locator('#polygon-extract').setInputFiles({name:'soho.osm.pbf',mimeType:'application/octet-stream',buffer:Buffer.from(file)});
  await page.locator('#config-apply').click();
  await expect(page.locator('#polygon-config')).toHaveCount(0,{timeout:30000});
  const source=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1'))
    .nodes.find(n=>n.type==='polygon_input').params.source);
  expect(source.features).toBe(1);
  expect(source.bytes).toBe(file.length);
  expect(source.sha256).toBe(createHash('sha256').update(Buffer.from(file)).digest('hex'));
});

test('the extract offered is the one covering the READ box, not the boundary',async({page})=>{
  await withStudyArea(page);
  await expect(page.locator('.extract-links a').first()).toContainText('Greater London');
  // A margin that reaches past the region is a margin whose extract must cover it. At 60 km the
  // box leaves Greater London, and the panel stops offering a file that would not hold the read.
  await page.locator('#polygon-margin').fill('60000');
  await page.locator('#polygon-margin').dispatchEvent('change');
  await expect(page.locator('.extract-links a').first()).not.toContainText('Greater London');
  await expect(page.locator('.extract-links')).toContainText('England');
});

test('without a study area the panel says the box cannot be worked out',async({page})=>{
  await blank(page);
  await place(page,'polygon_input','Polygon layer');
  await page.locator('#configure-step').click();
  await page.locator('#polygon-input-method').selectOption('extract');
  // Step 2 is the study area, and it says it is required rather than leaving a reader to find
  // out at the read. The sentence changed with the guided panel; the refusal did not.
  await expect(page.locator('#polygon-config'))
    .toContainText('The box to read comes from this area');
  // Offering a download with no box to cover would be a guess, so nothing is offered.
  await expect(page.locator('.extract-links')).toHaveCount(0);
});

test('the panel can connect a study area, which nothing could before',async({page})=>{
  const w=blankWorkflow();
  w.nodes=[{...newStudyArea(),id:'area-test',x:50,y:70},
    {id:'layer-test',type:'polygon_input',x:260,y:70,params:{label:'Water',data:{features:[]}}}];
  w.nodes[0].params={...w.nodes[0].params,label:'Soho',selectionMode:'bbox',
    geometry:bboxPolygon(-0.155,51.502,-0.119,51.525)};
  await blank(page);
  await page.locator('#workflow-file').setInputFiles(
    {name:'unconnected.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(w))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="layer-test"]').click();
  // The port was declared, optional and unreachable: two widgets on a canvas and no control that
  // could join them.
  await expect(page.locator('.react-flow__edge')).toHaveCount(0);
  // THE PICKER MOVED TO THE PATH THAT NEEDS IT, with the guided panel of 2026-10-29: the study
  // area is step 2 of reading an extract, because the box to read comes from it, and a file layer
  // is read as published and scoped to nothing. The port is still optional and still connectable;
  // what changed is that the control is no longer offered on a path where it governs nothing.
  // From 2026-11-11 the standard Inspector's Inputs section connects it, without reading anything.
  await page.locator('#connect-area').selectOption('area-test');
  await page.locator('[data-view="workflow"]').click();
  await expect(page.locator('.react-flow__edge')).toHaveCount(1);
});
