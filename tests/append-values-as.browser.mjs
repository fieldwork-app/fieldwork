import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** ONE NAME FOR EVERY VALUE COLUMN, chosen in Append rows (2026-11-29). Tabular data names a wide file's value after its
 *  own column, so a census arrives as "total" beside a model's "population". The stack is refused while they differ,
 *  says where to choose, and stacks them under the name chosen in Configure…, under Value column. */
const table=(id,label,valueField,unit,x,rows)=>({id,type:'table_input',x,y:20,params:{label,keys:['name'],valueField,unit,
  data:{kind:'data-table',keys:['name'],valueField,unit,rows:rows.map(([name,value])=>({key:{name},value})),rowCount:rows.length,missingValueCount:0}}});
const workflow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Census beside a model',nodes:[
  table('census','2022 census','total','persons',20,[['Gasabo',530907],['Kicukiro',491731]]),
  table('model','WorldPop 2025','population','people',20,[['Gasabo',512000],['Kicukiro',480100]]),
  {id:'stack',type:'append_rows',x:320,y:20,params:{label:'Census and model'}},
  {id:'out',type:'table_output',x:620,y:20,params:{label:'Stacked'}}],
  edges:[{id:'a',from:'census',to:'stack',port:'records'},{id:'b',from:'model',to:'stack',port:'records_2'},
    {id:'c',from:'stack',to:'out',port:'table'}]};
workflow.nodes[1].y=200;

test('value columns named differently are stacked under the name chosen in Append rows',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/');await page.evaluate(()=>localStorage.clear());
  await page.goto('/?example=blank');await page.waitForSelector('html[data-ready]');
  await page.locator('#workflow-file').setInputFiles({name:'stack.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(workflow))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run failed',{timeout:45000});
  await page.locator('.react-flow__node[data-id="stack"]').click();
  // THE STEP THAT STOPPED THE RUN SAYS WHY, in its Result (2026-11-29). This assertion read the whole Inspector, and
  // passed on 0.7.0's release note, which happened to hold the same words; the Result itself said "Not run yet."
  await expect(page.locator('#inspector-content .standard-result')).toContainText('The last run could not compute this step');
  await expect(page.locator('#inspector-content .standard-result')).toContainText('under Value column');
  // A STOPPED RUN IS NOT A SKIPPED STEP (PR #14 review): nothing here says the run went on without it.
  await expect(page.locator('#inspector-content')).not.toContainText('the run went on without it');
  // UNDO TAKES THE REASON WITH IT (PR #14 review): what is restored was not what stopped.
  // A layout change is recorded for Undo and leaves results alone, so only Undo can be what clears the reason.
  await page.locator('#tidy-button').click();
  await expect(page.locator('#undo-button')).toBeEnabled();
  await page.locator('.react-flow__node[data-id="stack"]').click();
  await expect(page.locator('#inspector-content .standard-result')).toContainText('under Value column');
  await page.locator('#undo-button').click();
  await page.locator('.react-flow__node[data-id="stack"]').click();
  await expect(page.locator('#inspector-content .standard-result')).not.toContainText('under Value column');
  await page.locator('#configure-step').click();
  const dialog=page.locator('#append-config');
  await expect(dialog.locator('#append-values-as')).toBeVisible();
  await expect(dialog).toContainText('"total", "population"');
  await dialog.locator('#append-values-as').selectOption('population');
  await dialog.locator('#config-apply').click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('#inspector-content .standard-sentence')).toContainText('values stacked as "population"');
  const params=await page.evaluate(()=>JSON.parse(localStorage.getItem('fieldwork-workflow-v1')).nodes.find(n=>n.id==='stack').params);
  expect(params.valuesAs).toBe('population');
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:45000});
  await page.locator('.react-flow__node[data-id="stack"]').click();
  await expect(page.locator('#inspector-content')).toContainText('every table\'s values stacked as "population"');
  expect(errors).toEqual([]);
});
