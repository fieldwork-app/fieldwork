import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

// A DATE FORM DECLARED IN DESCRIBE COLUMNS… (fepi-1, 0.237; the practitioner, 2026-12-24: "Agree with plan"). A line list
// written day/month/year, as a district register is: undeclared, only the year-month-day cell is a date; declared, the
// dialog says what the form reads, the steps after read every date that fits, a cell that does not is listed in Data
// quality beside Edit records…, and the step's rows stay as the file wrote them. The file is written here, small.
const onsets=['03/04/2026','05/04/2026','31/02/2026','2026-04-06'];
const data={kind:'data-table',keys:['id','onset'],valueField:'age',primaryKey:['id'],rowCount:onsets.length,missingValueCount:0,
  rows:onsets.map((onset,i)=>({key:{id:`c${i+1}`,onset},value:20+i}))};
const wf={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Line list',nodes:[
  {id:'t',type:'table_input',x:20,y:20,params:{label:'Line list',keys:data.keys,valueField:'age',data}},
  {id:'s',type:'case_series',x:380,y:20,params:{label:'Cases by day',source:'table',rowAsCase:true,dateField:'onset',dateKind:'onset',period:'day'}},
  {id:'out',type:'table_output',x:700,y:20,params:{label:'Cases by day'}}],
  edges:[{id:'e',from:'t',to:'s',port:'cases'},{id:'f',from:'s',to:'out',port:'table'}]};
const previewSays=async(page,text)=>{
  await page.locator('.react-flow__node[data-id="s"]').click();
  await page.locator('#inspector-content #configure-step').click();
  const dialog=page.locator('#series-config');
  await expect(dialog.locator('.standard-result')).toContainText(text);
  await dialog.locator('#config-cancel').click();
};

test('dates written day/month/year are read once the form is declared, and a day that is not is listed',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'l.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wf))});
  await page.locator('[data-view="workflow"]').click();
  // UNDECLARED: only the year-month-day cell is a date.
  await previewSays(page,'1 cases in 1 day');
  await page.locator('.react-flow__node[data-id="t"]').click();
  await page.locator('#describe-columns').click();
  const dialog=page.locator('#columns-dialog'),form=dialog.locator('[data-column="onset"] [data-meaning="dateForm"]');
  await expect(form).toHaveValue('');
  await form.selectOption('day/month/year');
  await expect(dialog.locator('[data-column="onset"] [data-date-read]')).toHaveText('3 read as dates; 1 do not fit, such as "31/02/2026", and are listed in Data quality. The file is not changed.');
  await dialog.locator('#columns-save').click();
  await expect(dialog).toHaveCount(0);
  // DECLARED: the three that fit are read, before any run.
  await previewSays(page,'3 cases in 4 days, 2026-04-03 to 2026-04-06');
  // THE CELL THAT DOES NOT FIT, in Data quality, beside Edit records….
  await page.locator('.react-flow__node[data-id="t"]').click();
  await expect(page.locator('[data-table-findings]')).toContainText('1 date not in its column\u2019s declared form');
  await page.locator('#table-quality').click();
  const quality=page.locator('#data-quality');
  await expect(quality.locator('[data-quality-findings]')).toContainText('"31/02/2026" in onset is not a day written day/month/year: handed on as written, not read as a date.');
  await expect(quality.locator('#data-quality-edit-records')).toBeVisible();
  await quality.locator('#data-quality-close').click();
  // THE FILE IS NOT CHANGED: the step holds the cells as written.
  const held=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='t').params);
  expect(held.columns.onset.dateForm).toBe('day/month/year');
  await page.locator('#quick-look').click();
  const viewer=page.locator('#table-viewer');
  for(const onset of onsets)await expect(viewer.getByText(onset,{exact:true})).toBeVisible();
  await viewer.locator('#table-viewer-close').click();
  // THE RUN READS WHAT THE PREVIEW READ.
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="results"]').click();
  // The run's table: the four days from the first date read to the last, 2026-04-05 among them.
  const shown=page.locator('main table').filter({hasText:'2026-04-03'}).first();
  expect((await shown.innerText()).trim().split('\n')).toEqual(['period\tcases','2026-04-03\t1','2026-04-04\t0','2026-04-05\t1','2026-04-06\t1']);
  expect(errors).toEqual([]);
});
