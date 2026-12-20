import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';
import {runOpened} from './run-opened.mjs';

/** A DISPLACEMENT MATRIX, run in the application (TODO item 21's plan, 2026-12-20): five homes moved by the donut, every
 *  home measured to every moved point, and Chart's heat map in the table's order. The donut's Result says how many
 *  lead back to their own; Measure distance's Configure… offers Every candidate and counts its rows first. */
const homes=[[-0.1366,51.5133],[-0.1359,51.5133],[-0.1366,51.5138],[-0.1359,51.5138],[-0.1362,51.5130]];
const points={type:'FeatureCollection',features:homes.map((c,i)=>({type:'Feature',id:`h${i+1}`,properties:{name:`Home ${i+1}`},geometry:{type:'Point',coordinates:c}}))};
const workflow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Displacement matrix',nodes:[
  {id:'homes',type:'point_input',x:20,y:20,params:{label:'Homes',data:points}},
  {id:'move',type:'donut_geomask',x:260,y:20,params:{label:'Move',innerM:20,outerM:80,seed:7,radialDraw:'area'}},
  {id:'matrix',type:'measure_distance',x:500,y:20,params:{label:'Every pair',unit:'metres',every:true}},
  {id:'chart',type:'chart_output',x:740,y:20,params:{label:'Displacement matrix',figure:'heatmap',points:{rows:'point',along:'candidate',listed:true}}}],
  edges:[{id:'a',from:'homes',to:'move',port:'points'},{id:'b',from:'homes',to:'matrix',port:'points'},
    {id:'c',from:'move',to:'matrix',port:'candidates'},{id:'d',from:'matrix',to:'chart',port:'records'}]};

test('a displacement matrix runs, is drawn, and each step says what it measured',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await runOpened(page,{timeout:60000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#toast button').click().catch(()=>{});
  await page.locator('.react-flow__node[data-id="move"]').click();
  const inspector=page.locator('#inspector-content');
  await expect(inspector).toContainText('Nearest original is its own');
  await expect(inspector).toContainText(/of 5 points/);
  await page.locator('.react-flow__node[data-id="matrix"]').click();
  await expect(inspector).toContainText('25 pairs measured, one row each');
  await page.locator('#configure-step').click();
  const dialog=page.locator('dialog[open]');
  await expect(dialog.locator('#distance-which')).toHaveValue('every');
  await expect(dialog).toContainText('come from a step whose points this dialog does not hold');
  await dialog.getByRole('button',{name:'Cancel'}).click();
  await page.locator('[data-view="results"]').click();
  await expect(page.getByRole('figure',{name:/rows and columns in the table\u2019s order/})).toBeVisible({timeout:20000});
  expect(errors).toEqual([]);
});
