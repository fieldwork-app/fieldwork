import {test,expect} from './fixtures.mjs';
import {readFileSync} from 'node:fs';
import {collectPageErrors} from './page-errors.mjs';

/** THE SEASONAL METHODS IN DETECT UNUSUAL COUNTS (0.212 item 4). Seven years of weekly counts, R's reference series
 *  (tests/fixtures/farrington-reference.json): Farrington flexible chosen in Configure…, its settings sentence, its
 *  signals as R's, and Show me how on six made-up years. */
test.use({serviceWorkers:'block'});
const R=JSON.parse(readFileSync(new URL('./fixtures/farrington-reference.json',import.meta.url),'utf8'));
const flow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Weekly counts',nodes:[
  {id:'counts',type:'table_input',x:20,y:100,params:{label:'Cases by week',keys:['week'],valueField:'cases',
    data:{kind:'data-table',keys:['week'],valueField:'cases',rowCount:R.observed.length,missingValueCount:0,rows:R.observed.map((v,i)=>({key:{week:String(i+1)},value:v}))}}},
  {id:'detect',type:'detect_unusual_counts',x:320,y:100,params:{label:'Unusual weeks',timeField:'week',method:'ears-c1'}},
  {id:'out',type:'table_output',x:620,y:100,params:{label:'Signals'}}],
  edges:[{id:'e1',from:'counts',to:'detect',port:'records'},{id:'e2',from:'detect',to:'out',port:'table'}]};

test('Farrington flexible and historical limits are chosen in Configure…, and signal as R does',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await page.locator('#workflow-file').setInputFiles({name:'weeks.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(flow))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:30000});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="detect"]').click({timeout:45000});
  await page.locator('#configure-step').click();
  const dialog=page.locator('#detect-config');
  await dialog.locator('#detect-method').selectOption('farrington');
  await expect(dialog.locator('#detect-periods-per-year')).toHaveAttribute('placeholder','52');
  const signals=R.delta.alarm.filter(a=>a===1).length;
  await expect(dialog.locator('[data-detect-sentence]')).toContainText(`Farrington flexible over ${R.observed.length} periods: ${signals} of`);
  await expect(dialog.locator('.detect-computation figcaption')).toContainText('1, the score at the upper limit');
  await dialog.locator('#detect-show-me').click();
  await expect(page.locator('#table-walkthrough')).toContainText('six years of weekly counts');
  await page.locator('#table-walkthrough [data-walk-close]').click();
  await dialog.locator('#detect-method').selectOption('historical-limits');
  await expect(dialog.locator('[data-detect-sentence]')).toContainText(`Historical limits (CDC) over ${R.observed.length} periods: ${R.cdc.alarm.filter(a=>a===1).length} of`);
  await dialog.getByRole('button',{name:'Apply'}).click();
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText('Historical limits (CDC): each period\'s last 4 weeks against the 4-week counts around the same weeks of the past 5 years, signal at α 0.025');
  expect(errors).toEqual([]);
});
