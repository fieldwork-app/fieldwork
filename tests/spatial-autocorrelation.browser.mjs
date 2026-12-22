/** SPATIAL AUTOCORRELATION THROUGH CONFIGURE… (experiment 247). A 4 by 4 grid of made-up areas whose values rise to one
 *  corner: the column chosen, applied, run, and Moran's I with the areas' labels in the result. */
import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

const Y=[1,2,2,3, 2,3,4,5, 3,5,6,7, 4,6,8,9];
const square=(x,y)=>({type:'Polygon',coordinates:[[[x,y],[x+0.1,y],[x+0.1,y+0.1],[x,y+0.1],[x,y]].map(([a,b])=>[30+a,-1+b])]});
const features=Y.map((y,i)=>({id:`a${i}`,name:`Area ${i}`,geometry:square((i%4)*0.1,Math.floor(i/4)*0.1),properties:{name:`Area ${i}`,heat:y}}));
const workflow={schema:'fieldwork/workflow/1',name:'Heat by area',exampleId:'blank',outputId:'shown',
  nodes:[
    {id:'areas',type:'polygon_input',x:40,y:40,params:{label:'Areas',data:{features}}},
    {id:'s',type:'spatial_autocorrelation',x:320,y:40,params:{label:'Spatial autocorrelation',measure:'value',shuffles:999,seed:7}},
    {id:'shown',type:'table_output',x:600,y:40,params:{label:'Areas and their labels',inputMode:'polygons'}}],
  edges:[{id:'e1',from:'areas',to:'s',port:'polygons'},{id:'e2',from:'s',to:'shown',port:'polygons'}]};

test('a layer is tested through Configure…, applied and run, and the result says Moran\'s I and the labels',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'s.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  // A FIRST RUN hands the step its layer, so the dialog can offer its columns.
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toBeVisible();
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="s"]').click();
  await expect(page.locator('#inspector-content .standard-sentence')).toHaveText('Not set up yet: choose the column to test in Configure…');
  await page.locator('#configure-step').click();
  const dialog=page.locator('#autocorrelation-dialog');
  await expect(dialog).toBeVisible();
  await dialog.locator('#ac-value').selectOption('heat');
  await dialog.locator('#config-apply').click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('#inspector-content .standard-sentence')).toHaveText(
    'Tests heat for areas more alike their neighbours than chance: Moran\'s I over the layer and local Moran for each area, 999 shuffles, seed 7.'
    +' An area with no shared border is given its nearest.');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="s"]').click();
  await expect(page.locator('#inspector-content .standard-result')).toContainText('Moran\'s I of heat over 16 areas is 0.614');
  await expect(page.locator('#inspector-content .standard-result')).toContainText('high among high');
  await page.locator('[data-view="results"]').click();
  await expect(page.getByText('High among high').first()).toBeVisible();
  expect(errors).toEqual([]);
});

/* MORAN'S I AGAINST CHANCE, UNDER ITS MAP (the practitioner, 2026-12-10: "We should add this type of diagram for Moran's
 * I"; asked, a bell curve with the shuffles named, beside its map). */
test('a Map of the tested layer shows Moran’s I on a bell curve under it, the shuffles named',async({page})=>{
  const errors=collectPageErrors(page);
  const mapped={...workflow,outputId:'map',nodes:[...workflow.nodes.map(n=>n.id==='s'?{...n,params:{...n.params,valueField:'heat'}}:n),
    {id:'map',type:'map_output',x:600,y:200,params:{label:'Heat and its clusters',inputMode:'polygons'}}],
    edges:[...workflow.edges,{id:'e3',from:'s',to:'map',port:'polygons'}]};
  await page.goto('/?example=blank');
  await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'m.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(mapped))});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await page.locator('[data-view="results"]').click();
  await page.locator('#result-tabs').getByText('Heat and its clusters').click();
  const curve=page.locator('#map-panel .moran-curve');
  await expect(curve).toHaveCount(1);
  await expect(curve.locator('svg[role="img"]')).toHaveAttribute('aria-label',/^Moran's I 0\.614 .*clustered, p < 0\.01 on the curve; p = 0\.\d{3}, two-tailed by formula; p ≤ 0\.001 from 999 shuffles, one-sided\.$/);
  await expect(curve.locator('figcaption')).toContainText('as ArcGIS states them');
  await expect(curve.locator('.moran-key li')).toHaveCount(7);
  // Drawn once, however often the panel is drawn again.
  await page.locator('#result-tabs').getByText('Areas and their labels').click();
  await page.locator('#result-tabs').getByText('Heat and its clusters').click();
  await expect(page.locator('#map-panel .moran-curve')).toHaveCount(1);
  expect(errors).toEqual([]);
});

/* ISLANDS LEFT OUT, WHEN CHOSEN (stat-9; the practitioner, 2026-12-19: "Add"). The grid and one area far to the east. */
test('an island is left out through Configure…, named in the result and drawn as left out for no shared border',async({page})=>{
  const errors=collectPageErrors(page);
  const island={id:'a16',name:'Area 16',geometry:square(1.5,0.1),properties:{name:'Area 16',heat:2}};
  const withIsland={...workflow,nodes:workflow.nodes.map(n=>n.id==='areas'?{...n,params:{...n.params,data:{features:[...features,island]}}}
    :n.id==='s'?{...n,params:{...n.params,valueField:'heat'}}:n)};
  await page.goto('/?example=blank');
  await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'i.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(withIsland))});
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="s"]').click();
  await expect(page.locator('#inspector-content .standard-result')).toContainText('given the nearest by centroid: Area 16');
  await page.locator('#configure-step').click();
  const dialog=page.locator('#autocorrelation-dialog');
  await expect(dialog.locator('input[name="ac-islands"][value="nearest"]')).toBeChecked();
  await dialog.getByLabel('Leave it out of the test').check();
  await dialog.locator('#config-apply').click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText('An area with no shared border is left out.');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="s"]').click();
  const result=page.locator('#inspector-content .standard-result');
  await expect(result).toContainText('over 16 areas is 0.614');
  await expect(result).toContainText('Left out: Area 16 (no shared border, and islands are left out).');
  await expect(result).not.toContainText('given the nearest');
  await page.locator('[data-view="results"]').click();
  await expect(page.getByText('Left out: no shared border').first()).toBeVisible();
  expect(errors).toEqual([]);
});

/** ADJUSTED FOR THE NUMBER OF AREAS THROUGH CONFIGURE… (stat-3, 0.6.0): unadjusted by default; Holm chosen, applied and
 *  run, the settings and the result say so, and each area carries its q. */
test('each area\'s p is adjusted by Holm through Configure…, and the settings, result and layer say so',async({page})=>{
  const errors=collectPageErrors(page);
  const set={...workflow,nodes:workflow.nodes.map(n=>n.id==='s'?{...n,params:{...n.params,valueField:'heat'}}:n)};
  await page.goto('/?example=blank');
  await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'m.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(set))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="s"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#autocorrelation-dialog');
  await expect(dialog.locator('input[name="ac-multiplicity"][value="none"]')).toBeChecked();
  await dialog.getByLabel(/Adjusted by Holm/).check();
  await dialog.locator('#config-apply').click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText("adjusted for the number of areas by Holm's method");
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="s"]').click();
  const result=page.locator('#inspector-content .standard-result');
  await expect(result).toContainText("adjusted over the 16 areas by Holm's method");
  await expect(result).not.toContainText('would be labelled by chance alone');
  await page.locator('[data-view="results"]').click();
  await expect(page.getByRole('columnheader',{name:'local_q',exact:true}).first()).toBeVisible();
  expect(errors).toEqual([]);
});
