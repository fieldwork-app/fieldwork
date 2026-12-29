import {test,expect} from './fixtures.mjs';

/** DISSOLVE BY A COLUMN, IN CONFIGURE… (gis-5, 2026-12-26). Combined area offers Combine by the polygons' columns and,
 *  once one is chosen, their number columns to sum; the preview lists one row per value, and Apply saves both. Made up:
 *  three health areas in two districts. */
const sq=(x)=>[[x,4],[x+0.1,4],[x+0.1,4.1],[x,4.1],[x,4]];
const area=(id,x,district,population)=>({id,name:id,geometry:{type:'Polygon',coordinates:[sq(x)]},properties:{name:id,district,population}});
const workflow=()=>({schema:'fieldwork/workflow/1',id:'t',label:'Districts',exampleId:'blank',nodes:[
  {id:'areas',type:'polygon_input',x:20,y:20,params:{label:'Health areas',nameField:'name',data:{features:[
    area('A1',30,'North',1200),area('A2',30.1,'North',800),area('B1',30.5,'South',2000)]}}},
  {id:'join',type:'summarize_combined_area',x:320,y:20,params:{label:'Districts',zone:36,hemisphere:'north'}},
],edges:[{id:'e1',from:'areas',to:'join',port:'polygons'}]});

test('Combine by a column offers the columns, sums the number ones, and Apply saves them',async({page})=>{
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'d.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow()))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="join"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#combined-area-dialog');
  await expect(dialog.locator('#combined-area-group option')).toHaveText(['Nothing: every polygon into one','name','district','population']);
  await expect(dialog.locator('[data-combined-sum]')).toHaveCount(0);
  await dialog.locator('#combined-area-group').selectOption('district');
  // ONLY THE NUMBER COLUMNS are offered to sum.
  await expect(dialog.locator('[data-combined-sum]')).toHaveCount(1);
  await dialog.locator('[data-combined-sum="population"]').check();
  await expect(dialog.locator('[data-combined-groups]')).toContainText('2 polygons, one per district, from 3 polygons');
  await expect(dialog.locator('.table-standard tbody tr').first()).toHaveText(/North\s*2\s*2,000/);
  await dialog.locator('#config-apply').click();
  await expect(dialog).toBeHidden();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='join').params);
  expect(saved.groupBy).toBe('district');
  expect(saved.sum).toEqual(['population']);
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText('combined by district: one polygon per value');
});
