import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** A SURVEY'S DESIGN, DECLARED AS ROLES IN DESCRIBE COLUMNS… (stat-1, 0.237; the practitioner, 2026-12-23: the design
 *  declared as roles, weight, stratum and cluster, and carried with the table). Each column says its part, or none; a
 *  role is one column's, and a second column given it is refused with nothing kept. The roles travel with the table's
 *  declarations to every step after it, and are shown where a column's scale is. */
const rows=[['1','S1','G01',12.5],['2','S1','G01',12.5],['3','S1','G02',8],['4','S2','G03',20]];
const data={kind:'data-table',keys:['id','strate','grappe','poids'],valueField:'vaccinated',
  rows:rows.map(([id,strate,grappe,poids],i)=>({key:{id,strate,grappe,poids},value:[1,0,1,1][i]})),rowCount:4,missingValueCount:0,primaryKey:['id']};
const flow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Coverage',nodes:[
  {id:'t',type:'table_input',x:20,y:20,params:{label:'Households',keys:data.keys,valueField:'vaccinated',data}},
  {id:'out',type:'table_output',x:360,y:20,params:{label:'Households'}}],
  edges:[{id:'e0',from:'t',to:'out',port:'table'}]};
const roleOf=(page,column)=>page.locator(`#columns-dialog [data-column="${column}"] [data-meaning="role"]`);

test('weight, stratum and cluster are declared as roles, one column each, and kept with the table',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.evaluate(f=>{localStorage.clear();localStorage.setItem('fieldwork-workflow-v1',JSON.stringify(f));},flow);
  await page.goto('/');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="t"]').click();
  await page.locator('#describe-columns').click();
  const dialog=page.locator('#columns-dialog');
  await expect(roleOf(page,'poids')).toHaveValue('');
  // A ROLE IS ONE COLUMN'S: two strata are refused, and nothing is kept.
  await roleOf(page,'strate').selectOption('stratum');
  await roleOf(page,'grappe').selectOption('stratum');
  await dialog.locator('#columns-save').click();
  await expect(dialog.locator('#columns-error')).toContainText('Only one column can be the stratum: strate and grappe are both.');
  await roleOf(page,'grappe').selectOption('cluster');
  await roleOf(page,'poids').selectOption('weight');
  await dialog.locator('#columns-save').click();
  await expect(dialog).toHaveCount(0);
  const columns=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='t').params.columns);
  expect({strate:columns.strate.role,grappe:columns.grappe.role,poids:columns.poids.role}).toEqual({strate:'stratum',grappe:'cluster',poids:'weight'});
  expect(columns.id).toBeUndefined();
  // Reopened, the dialog shows what was said.
  await page.locator('#describe-columns').click();
  await expect(roleOf(page,'grappe')).toHaveValue('cluster');
  await dialog.locator('#columns-cancel').click();
  // CARRIED WITH THE TABLE: the run's table holds the roles in its declarations.
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  // SHOWN WHERE A COLUMN'S SCALE IS: the table's header says each column's part.
  await page.locator('.react-flow__node[data-id="t"]').click();
  await page.locator('#quick-look').click();
  const viewer=page.locator('#table-viewer');
  await expect(viewer.getByText('the cluster (primary sampling unit)').first()).toBeVisible();
  await expect(viewer.getByText('the sampling weight').first()).toBeVisible();
  await viewer.locator('#table-viewer-close').click();
  expect(errors).toEqual([]);
});
