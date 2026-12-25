import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** A WIDE FILE IS SHOWN WIDE IN EVERY VIEW OF ITS STEP (the practitioner, 2026-11-29: "I thought that we already took
 *  care of all the long row views. Let's prioritize that and make sure there are no left overs."). Tabular data stores
 *  the melted table without its wide reading, so Data quality's Records and Quick look, which read the stored table,
 *  showed it long or offered to "always show it wide" as though nobody had said. The file's own columns, every time. */
const csv='county,total,male,female\nAlpha,100,48,52\nBeta,200,99,101\nGamma,50,24,26\n';

test('a wide CSV keeps its own columns in Edit records and in Quick look',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('[data-view="workflow"]').click();
  await page.locator('[data-add="table_input"]').click();
  await page.locator('#configure-step').click();
  await expect(page.locator('#table-dialog')).toBeVisible();
  await page.locator('#table-file').setInputFiles({name:'counties.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});
  await page.locator('#table-keys input[value="county"]').check();
  await expect(page.locator('#table-error')).toBeHidden();
  // THE DIALOG'S STATUS COUNTS THE FILE'S ROWS AND VALUES, not the stored long rows.
  await expect(page.locator('#table-status')).toContainText('3 rows × 3 value columns = 9 values');
  await expect(page.locator('#table-status')).not.toContainText('= 9 rows');
  await page.locator('#table-dialog #config-apply').click();
  await expect(page.locator('#table-dialog')).toBeHidden();
  // THE NODE ON THE CANVAS: the file's subject and columns, its records, nothing about "rows" of the melted table.
  const node=page.locator('.react-flow__node').filter({hasText:'Tabular data'}).first();
  await expect(node).toContainText('One row per county');
  await expect(node).toContainText('3 records');
  await expect(node).not.toContainText('9 rows');
  await expect(node).not.toContainText('key columns');
  // EDIT RECORDS: the file's columns, not measure and value.
  await page.locator('#table-edit-records').click();
  const quality=page.locator('#edit-records');
  await quality.getByRole('tab',{name:/Records/}).click();
  const columns=await quality.locator('[data-edit-record="row 1"]').evaluateAll(cells=>cells.map(c=>c.dataset.editColumn));
  expect(columns).toEqual(['county','total','male','female']);
  await quality.getByRole('button',{name:/^Close/}).first().click();
  // QUICK LOOK: the same columns, and no offer to declare a reading the file already gave.
  await page.locator('#quick-look').click();
  const viewer=page.locator('#table-viewer');
  await expect(viewer).toBeVisible();
  const headers=(await viewer.locator('thead th').allInnerTexts()).map(t=>t.trim().split('\n')[0]);
  expect(headers.filter(h=>h!=='#').slice(0,4)).toEqual(['county','total','male','female']);
  await expect(viewer.locator('[data-declare-wide]')).toHaveCount(0);
  await expect(viewer).not.toContainText('Elsewhere it is shown as it is stored');
  expect(errors).toEqual([]);
});

/** THE BEFORE PANES OF TOTAL WITHIN GROUPS AND APPEND ROWS (2026-11-29): they drew the incoming table as stored, its
 *  keys and one value column, and counted the stored rows. A wide file is shown wide and its records counted. */
// A REGION TO GROUP BY (2026-11-30): grouped by county, its only subject, each county is already its own group once a
// wide file's columns are totalled apart, and the step rightly refuses to total nothing.
const melted=(county,region,values)=>Object.entries(values).map(([measure,value])=>({key:{county,region,measure},value}));
const wideStep=(id,label,y,counties)=>({id,type:'table_input',x:20,y,params:{label,keys:['county','region','measure'],valueField:'value',
  wide:{keys:['county','region'],valueFields:['total','male','female'],measureKey:'measure'},
  data:{kind:'data-table',keys:['county','region','measure'],valueField:'value',rowCount:counties.length*3,missingValueCount:0,
    rows:counties.flatMap(([c,t,m,f])=>melted(c,c==='Gamma'?'South':'North',{total:t,male:m,female:f}))}}});
test('Total within groups and Append rows show a wide table wide before they act on it',async({page})=>{
  const errors=collectPageErrors(page);
  const wf={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Wide befores',nodes:[
    wideStep('a','North',20,[['Alpha',100,48,52],['Beta',200,99,101],['Gamma',50,24,26]]),
    wideStep('b','South',220,[['Delta',80,40,40]]),
    {id:'g',type:'group_table',x:400,y:20,params:{label:'Totals',by:['region'],aggregate:'sum'}},
    {id:'ap',type:'append_rows',x:400,y:220,params:{label:'Both'}}],
    edges:[{id:'e1',from:'a',to:'g',port:'records'},{id:'e2',from:'a',to:'ap',port:'records'},{id:'e3',from:'b',to:'ap',port:'records_2'}]};
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'w.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wf))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await page.locator('.react-flow__node[data-id="g"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const before=page.locator('.group-before');
  await expect(page.locator('h4',{hasText:'Before: North'})).toContainText('3 records');
  const heads=await before.locator('thead th').allInnerTexts();
  expect(heads.join('|')).toMatch(/total/);expect(heads.join('|')).not.toMatch(/\bmeasure\b|\bvalue\b/);
  await page.keyboard.press('Escape');
  await page.locator('.react-flow__node[data-id="ap"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const ab=page.locator('.append-before');
  await expect(ab.locator('summary').first()).toContainText('3 records');
  const aheads=await ab.locator('details').first().locator('thead th').allInnerTexts();
  expect(aheads.join('|')).toMatch(/male/);expect(aheads.join('|')).not.toMatch(/\bmeasure\b/);
  expect(errors).toEqual([]);
});
