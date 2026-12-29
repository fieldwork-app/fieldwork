import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

// POINT DATA'S DATES IN THEIR DECLARED FORM (fepi-1 follow-up, 0.237), as Tabular data's: Describe columns… offers "Its
// dates are written" for a point's attributes; declared, Cases by period reads every date that fits, a value that does
// not is listed in Data quality beside Edit records…, and the step's records stay as the file wrote them. Written
// here, small, with its months in French, as a line list from Kinshasa writes them.
const onsets=['3 avril 2026','5 avril 2026','31 février 2026','2026-04-06'];
const feature=(onset,i)=>({type:'Feature',id:`c${i+1}`,geometry:{type:'Point',coordinates:[15.3+i/100,-4.3]},properties:{name:`c${i+1}`,onset}});
const wf={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Cas',nodes:[
  {id:'p',type:'point_input',x:20,y:20,params:{label:'Cas',data:{type:'FeatureCollection',features:onsets.map(feature)}}},
  {id:'s',type:'case_series',x:380,y:20,params:{label:'Cas par jour',dateField:'onset',dateKind:'onset',period:'day'}},
  {id:'out',type:'table_output',x:700,y:20,params:{label:'Cas par jour'}}],
  edges:[{id:'e',from:'p',to:'s',port:'points'},{id:'f',from:'s',to:'out',port:'table'}]};

test('a point\u2019s dates are read once their form is declared, and a day that is not is listed',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'c.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wf))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="p"]').click();
  await page.locator('#describe-columns').click();
  const dialog=page.locator('#columns-dialog'),form=dialog.locator('[data-column="onset"] [data-meaning="dateForm"]');
  await expect(form).toHaveValue('');
  await form.selectOption('day month-name year');
  await expect(dialog.locator('[data-column="onset"] [data-date-read]')).toHaveText('3 read as dates; 1 do not fit, such as "31 février 2026", and are listed in Data quality. The file is not changed.');
  await dialog.locator('#columns-save').click();
  await expect(dialog).toHaveCount(0);
  // THE VALUE THAT DOES NOT FIT, in Data quality, beside Edit records….
  await page.locator('.react-flow__node[data-id="p"]').click();
  await page.locator('#inspector-content [data-records-quality]').first().click();
  const quality=page.locator('#data-quality');
  await expect(quality.locator('[data-quality-findings]')).toContainText('"31 février 2026" in onset is not a day written day month-name year: handed on as written, not read as a date.');
  await expect(quality.locator('#data-quality-edit-records')).toBeVisible();
  await quality.locator('#data-quality-close').click();
  // THE RECORDS ARE NOT CHANGED: the step holds the values as written.
  const held=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='p').params);
  expect(held.columns.onset.dateForm).toBe('day month-name year');
  expect(held.data.features.map(f=>f.properties.onset)).toEqual(onsets);
  // THE RUN READS THE DECLARED FORM: four days from the first date read to the last, 2026-04-04 empty.
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:60000});
  await page.locator('[data-view="results"]').click();
  const shown=page.locator('main table').filter({hasText:'2026-04-03'}).first();
  expect((await shown.innerText()).trim().split('\n')).toEqual(['period\tcases','2026-04-03\t1','2026-04-04\t0','2026-04-05\t1','2026-04-06\t1']);
  expect(errors).toEqual([]);
});
