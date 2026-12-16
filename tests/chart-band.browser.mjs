import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** MIDDLE LINE AND ITS RANGE (Chart 0.34.0; the practitioner, 2026-12-15, of Kopp et al. 2014's tide-gauge projections:
 *  "We should also include our projections"). A projection's rows as AR6 publishes them, one per quantile: chosen in
 *  Configure…, its three values filled from the quantile column in order, drawn as a shaded range under a line in the
 *  preview and in Results, and in Notes as the chart, not its table. */
test.use({serviceWorkers:'block'});
const keys=['scenario','year','quantile'];
const rise={'SSP1-2.6':[[0.15,0.2,0.25],[0.3,0.45,0.6]],'SSP5-8.5':[[0.18,0.23,0.28],[0.6,0.8,1.0]]};
const rows=Object.entries(rise).flatMap(([scenario,years])=>years.flatMap((q,i)=>
  ['0.17','0.5','0.83'].map((quantile,j)=>({key:{scenario,year:String(2050+50*i),quantile},value:q[j]}))));
const flow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Projections',nodes:[
  {id:'proj',type:'table_input',x:20,y:100,params:{label:'Projected rise',keys,valueField:'rise',unit:'m',
    data:{kind:'data-table',keys,valueField:'rise',unit:'m',primaryKey:keys,rowCount:rows.length,missingValueCount:0,rows}}},
  {id:'chart',type:'chart_output',x:320,y:100,params:{label:'Projections'}}],
  edges:[{id:'e1',from:'proj',to:'chart',port:'records'}]};

test('a middle line and its range is chosen in Configure…, its three values filled in order, and drawn in Results and Notes',async({page})=>{
  test.setTimeout(180_000);
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await page.locator('#workflow-file').setInputFiles({name:'band.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(flow))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:30000});
  await page.locator('.react-flow__node[data-id="chart"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#chart-config');
  await expect(dialog.locator('#chart-figure optgroup[label="Suits these data"] option',{hasText:'Middle line and its range'})).toHaveCount(1);
  await dialog.locator('#chart-figure').selectOption('band');
  await expect(dialog.locator('#chart-points-along')).toHaveValue('year');
  await expect(dialog.locator('#chart-points-bandBy')).toHaveValue('quantile');
  await expect(dialog.locator('#chart-points-colourBy')).toHaveValue('scenario');
  // CHOSEN AGAIN, THE THREE ARE FILLED AGAIN, low to high.
  await dialog.locator('#chart-points-bandBy').selectOption('');
  await dialog.locator('#chart-points-bandBy').selectOption('quantile');
  for(const [key,value] of [['bandLow','0.17'],['bandMid','0.5'],['bandHigh','0.83']])
    await expect(dialog.locator(`#chart-points-${key}`)).toHaveValue(value);
  const preview=dialog.locator('#chart-config-preview');
  await expect(preview.locator('path[aria-roledescription="area mark"]').first()).toBeVisible({timeout:20000});
  await expect(preview.locator('path[aria-roledescription="line mark"]')).toHaveCount(2);
  await dialog.getByRole('button',{name:'Apply'}).click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:30000});
  await page.locator('[data-view="results"]').click();
  const host=page.locator('#vega-chart');
  await expect(host.locator('svg').first()).toContainText('quantile 0.5 as a line, shaded from 0.17 to 0.83',{timeout:20000});
  await expect(host.locator('path[aria-roledescription="area mark"]')).toHaveCount(2);
  await page.locator('[data-view="notes"]').click();
  await expect(page.locator('#notes-view .notes-figure[data-figure="chart"]')).toHaveCount(1,{timeout:30000});
  await expect(page.locator('#notes-view .notes-figure[data-figure="table"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});
