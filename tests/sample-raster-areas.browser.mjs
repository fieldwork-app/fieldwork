import {test,expect} from './fixtures.mjs';
import {firstRow} from './table-row.mjs';
import {writeArrayBuffer} from 'geotiff';
import {seedWorkflow} from './seed-workflow.mjs';
import {collectPageErrors} from './page-errors.mjs';

// SAMPLE A RASTER OVER AREAS (experiment 205): a Raster input totalled over a study area. The grid is 10 × 10 cells of
// 0.01°, its north-west corner at 120.90 E, 14.70 N, and cell (row r, column c) holds 10r + c + 1. The area runs from
// 120.93 to 120.97 E and 14.62 to 14.66 N, so the cells whose centre is inside are rows 4–7 and columns 3–6: sixteen
// cells, whose values add to 968 by hand (each row gives 40r + 22).
const grid=()=>{
  const values=Array.from({length:100},(_,i)=>i+1);
  return Buffer.from(writeArrayBuffer(values,{width:10,height:10,ModelPixelScale:[0.01,0.01,0],
    ModelTiepoint:[0,0,0,120.9,14.7,0],GeographicTypeGeoKey:4326,GTModelTypeGeoKey:2,GTRasterTypeGeoKey:1}));
};

const seed=page=>seedWorkflow(page,{nodes:[
    {id:'area',type:'study_area',x:20,y:20,params:{label:'A square',source:'drawn',selectionMode:'polygon',
      geometry:{type:'Polygon',coordinates:[[[120.93,14.62],[120.97,14.62],[120.97,14.66],[120.93,14.66],[120.93,14.62]]]}}},
    {id:'grid',type:'raster_input',x:320,y:20,params:{label:'People per cell'}},
    {id:'sample',type:'sample_raster',x:620,y:20,params:{label:'People in the area',attribute:'people',valueUnit:'people',over:'areas'}},
    {id:'shown',type:'table_output',x:920,y:20,params:{label:'People by area'}}],
    edges:[{id:'e1',from:'area',to:'grid',port:'area'},{id:'e2',from:'grid',to:'sample',port:'raster'},
      {id:'e3',from:'area',to:'sample',port:'area'},{id:'e4',from:'sample',to:'shown',port:'polygons'}]});
const prepare=async page=>{
  await seed(page);
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="grid"]').click();
  await page.locator('#prepare-raster').click();
  await page.locator('#raster-file').setInputFiles({name:'people.tif',mimeType:'image/tiff',buffer:grid()});
  await expect(page.locator('#raster-dialog #config-apply')).toBeEnabled({timeout:30000});
  await page.locator('#raster-source-sourceURL').fill('https://example.org/people');
  await page.locator('#raster-source-citation').fill('Synthetic grid made by tests/sample-raster-areas.browser.mjs');
  await page.locator('#raster-source-units').fill('people');
  await page.locator('#raster-dialog #config-apply').click();
  await expect(page.locator('#raster-dialog')).toHaveCount(0,{timeout:30000});
};

test('a raster is totalled over a study area: the cells whose centre is inside, added, and counted',async({page})=>{
  const errors=collectPageErrors(page);
  await prepare(page);

  // TWO PORTS, EACH NAMED FOR WHAT IS CONNECTED (since 0.204.0 the source's own name), and the output (the practitioner, 2026-11-12: "Sample a raster has not
  // standardized its ports yet"; 2026-11-13: "Raster still shows multiple input ports"). Over areas, it gives areas.
  await expect(page.locator('.react-flow__node[data-id="sample"] .node-port-row'))
    .toHaveText(['People per cell','A square']);
  // One output connector, named on hover (0.204.0).
  await expect(page.locator('.react-flow__node[data-id="sample"] .node-output-tip')).toHaveText('Areas');
  // The step says what it does over areas, before it runs.
  await page.locator('.react-flow__node[data-id="sample"]').click();
  await expect(page.locator('.standard-sentence')).toContainText('Totals people');

  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await page.locator('.react-flow__node[data-id="sample"]').click();
  const inspector=page.locator('#inspector-content');
  await expect(inspector).toContainText('people totalled over 1 area: 16 cells whose centre is inside or on an area');
  await expect(inspector).toContainText('not area-weighted');
  // The total itself, as the step hands it on: one polygon carrying 968 people over 16 cells, none missing or outside.
  await page.locator('[data-view="results"]').click();
  // A plain table, one row per area: people, cells, no data, outside, by name and without coordinate columns.
  const row=await firstRow(page);
  expect([row.people,row.cells,row.cells_no_data,row.cells_outside_raster]).toEqual(['968','16','0','0']);
  expect(errors).toEqual([]);
});

test('asked for in Configure, each area also carries its zonal statistics: the cells\u2019 mean, median, spread and size',async({page})=>{
  const errors=collectPageErrors(page);
  await prepare(page);
  await page.locator('.react-flow__node[data-id="sample"]').click();
  await page.locator('#configure-step').click();
  const box=page.locator('#sample-config #sample-cell-statistics');
  await expect(box).not.toBeChecked();
  await box.check();
  await expect(page.locator('#sample-config')).toContainText('Also each area\u2019s cell mean, median, standard deviation');
  await page.locator('#sample-config #config-apply').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await page.locator('[data-view="results"]').click();
  // The sixteen cells hold 44 to 77, rows 4-7 and columns 3-6 of 10r + c + 1: mean 968 / 16, median the mean of 57 and
  // 64, standard deviation sqrt(100 x 1.25 + 1.25) = 11.236, all sixteen above zero. Experiment 209's zonal statistics.
  const row=await firstRow(page);
  expect(['people','cells','cells_no_data','cells_outside_raster','cell_mean','cell_median','cell_sd','cell_min','cell_max','cells_populated','share_populated']
    .map(k=>row[k].slice(0,6))).toEqual(['968','16','0','0','60.5','60.5','11.236','44','77','16','1']);
  // The area and the density, on the same row now that the table is a table.
  const [km2,density]=[Number(row.area_km2),Number(row.density_km2)];
  expect(km2).toBeGreaterThan(18.9);expect(km2).toBeLessThan(19.3);
  expect(Math.abs(density-968/km2)).toBeLessThan(0.01);
  expect(errors).toEqual([]);
});

test('chosen in Configure, each cell counts by the share of it the area covers (gis-4)',async({page})=>{
  const errors=collectPageErrors(page);
  // The square moved half a cell south-east and widened: 120.935 to 120.975 E, 14.625 to 14.665 N. Its edge rows and
  // columns are half covered, so the weights by row and by column are 0.5, 1, 1, 1, 0.5 over rows and columns 3 to 7, and
  // the total of 10r + c + 1 weighed by them is 10 x 4 x 20 + 4 x 20 + 16 = 896 by hand, over 16 cells' worth.
  await seedWorkflow(page,{nodes:[
    {id:'area',type:'study_area',x:20,y:20,params:{label:'A square',source:'drawn',selectionMode:'polygon',
      geometry:{type:'Polygon',coordinates:[[[120.935,14.625],[120.975,14.625],[120.975,14.665],[120.935,14.665],[120.935,14.625]]]}}},
    {id:'grid',type:'raster_input',x:320,y:20,params:{label:'People per cell'}},
    {id:'sample',type:'sample_raster',x:620,y:20,params:{label:'People in the area',attribute:'people',valueUnit:'people',over:'areas'}},
    {id:'shown',type:'table_output',x:920,y:20,params:{label:'People by area'}}],
    edges:[{id:'e1',from:'area',to:'grid',port:'area'},{id:'e2',from:'grid',to:'sample',port:'raster'},
      {id:'e3',from:'area',to:'sample',port:'area'},{id:'e4',from:'sample',to:'shown',port:'polygons'}]});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="grid"]').click();
  await page.locator('#prepare-raster').click();
  await page.locator('#raster-file').setInputFiles({name:'people.tif',mimeType:'image/tiff',buffer:grid()});
  await expect(page.locator('#raster-dialog #config-apply')).toBeEnabled({timeout:30000});
  await page.locator('#raster-source-sourceURL').fill('https://example.org/people');
  await page.locator('#raster-source-citation').fill('Synthetic grid made by tests/sample-raster-areas.browser.mjs');
  await page.locator('#raster-source-units').fill('people');
  await page.locator('#raster-dialog #config-apply').click();
  await expect(page.locator('#raster-dialog')).toHaveCount(0,{timeout:30000});
  await page.locator('.react-flow__node[data-id="sample"]').click();
  await page.locator('#configure-step').click();
  const weight=page.locator('#sample-config #sample-cell-weight');
  await expect(weight).toHaveValue('centre');
  await weight.selectOption('covered');
  await expect(page.locator('#sample-config').getByText('by the share of the cell it covers')).toBeVisible();
  await page.locator('#sample-config #config-apply').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await page.locator('.react-flow__node[data-id="sample"]').click();
  await expect(page.locator('#inspector-content').getByText('each by the share of it the area covers')).toBeVisible();
  await page.locator('[data-view="results"]').click();
  const row=await firstRow(page);
  expect(Math.abs(Number(row.people.replace(/,/g,''))-896)).toBeLessThan(1e-6);
  expect(Math.abs(Number(row.cells_covered)-16)).toBeLessThan(1e-6);
  expect(row.cells).toBe('25');
  expect(errors).toEqual([]);
});

test('named in Configure, the cells of each value are counted in each area, with their share',async({page})=>{
  const errors=collectPageErrors(page);
  await prepare(page);
  await page.locator('.react-flow__node[data-id="sample"]').click();
  await page.locator('#configure-step').click();
  const values=page.locator('#sample-config #sample-count-values');
  await expect(values).toHaveValue('');
  // 44 and 45 are cells (row 4, columns 3 and 4) of the sixteen; no cell holds 1000; "water" is not a number.
  await values.fill('44, 45, 1000, water');
  await values.press('Tab');
  await expect(page.getByText('Not a number, so left out: water.')).toBeVisible();
  await expect(page.locator('#sample-config')).toContainText('counts the cells of value 44, 45, 1000 in each area');
  await page.locator('#sample-config #config-apply').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await page.locator('[data-view="results"]').click();
  const row=await firstRow(page);
  expect([row.people,row.cells,row.cells_44,row.cells_45,row.cells_1000]).toEqual(['968','16','1','1','0']);
  expect([Number(row.share_44),Number(row.share_1000)]).toEqual([1/16,0]);
  expect(errors).toEqual([]);
});
