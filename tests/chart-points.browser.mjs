import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** EVERY ROW A MARK, inside Fieldwork (Chart 0.27.0, experiment 235; the practitioner, 2026-12-01: "For charts let's try
 *  1-4. All interactive."). Each form chosen in Configure…, its columns filled from the table, drawn in Results with a
 *  list to pick a place from; the heat map with a choice of satellite. Nine places over two or three dates, two
 *  satellites, as tests/chart-points.test.mjs. */
test.use({serviceWorkers:'block'});
const at=(place,date,satellite,value)=>({key:{place,date,satellite},value});
const values={A:[30,32,31],B:[20,22,21],C:[25,26,null]};
const rows=[...Object.entries(values).flatMap(([place,v])=>['2024-01-01','2024-01-09','2024-01-17'].flatMap((date,i)=>[
    at(place,date,'terra',v[i]),at(place,date,'aqua',v[i]===null?null:v[i]+3)])),
  ...['D','E','F','G','H','I'].flatMap(place=>['2024-01-01','2024-01-09'].flatMap(date=>[at(place,date,'terra',10),at(place,date,'aqua',12)]))];
const keys=['place','date','satellite'];
const flow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Every row a mark',nodes:[
  {id:'temps',type:'table_input',x:20,y:100,params:{label:'Ground temperature',keys,valueField:'temperature',unit:'°C',
    data:{kind:'data-table',keys,valueField:'temperature',unit:'°C',primaryKey:keys,rowCount:rows.length,missingValueCount:2,rows}}},
  {id:'chart',type:'chart_output',x:320,y:100,params:{label:'Every row'}}],
  edges:[{id:'e1',from:'temps',to:'chart',port:'records'}]};

const FORMS=[
  ['dots','How spread out are the values at each date? Every value through time','every row a dot, one colour for each satellite'],
  ['strip','How far does each one range? Range of each','ordered by each place\'s median, highest first'],
  ['heatmap','When, and which ones? Heat map','one satellite at a time'],
  ['xy','Do two numbers go together? Two numbers against each other','pairs that agree on place, date'],
];

test('each of the four forms is chosen in Configure…, drawn in Results, and offers a place to pick',async({page})=>{
  test.setTimeout(180_000);
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await page.locator('#workflow-file').setInputFiles({name:'points.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(flow))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:30000});
  for(const [form,option,caption] of FORMS){
    await page.locator('[data-view="workflow"]').click();
    await page.locator('.react-flow__node[data-id="chart"]').click();
    await page.locator('#configure-step').click();
    const dialog=page.locator('#chart-config');
    // Offered under what suits these data, by its question.
    await expect(dialog.locator('#chart-figure optgroup[label="Suits these data"] option',{hasText:option})).toHaveCount(1);
    await dialog.locator('#chart-figure').selectOption(form);
    // ITS COLUMNS FILLED FROM THE TABLE, to change here.
    if(form==='heatmap'){await expect(dialog.locator('#chart-points-rows')).toHaveValue('place');
      await expect(dialog.locator('#chart-points-oneAtATime')).toHaveValue('satellite');}
    if(form==='xy')await expect(dialog.locator('#chart-points-pairBy')).toHaveValue('satellite');
    await expect(dialog.locator('#chart-config-preview svg').first()).toBeVisible({timeout:20000});
    await dialog.getByRole('button',{name:'Apply'}).click();
    await page.locator('#run-button').click();
    await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:30000});
    await page.locator('[data-view="results"]').click();
    const host=page.locator('#vega-chart');
    await expect(host.locator('svg').first()).toContainText(caption.split(',')[0],{timeout:20000});
    // A PLACE PICKED from the list under the chart.
    const pick=host.locator('select').first();
    await expect(pick.locator('option')).toHaveCount(10);
    await pick.selectOption({label:'A'});
    if(form==='heatmap')await expect(host.locator('input[type="radio"]')).toHaveCount(2);
  }
  // BARS AGAIN, AFTER A ROW FORM HAS RUN: the preview is bars, not the last row form the run drew (Copilot's second review
  // of PR #15).
  await page.locator('[data-view="workflow"]').click();
  await page.locator('.react-flow__node[data-id="chart"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#chart-config');
  await dialog.locator('#chart-figure').selectOption('bars');
  const preview=dialog.locator('#chart-config-preview');
  await expect(preview.locator('path[aria-roledescription="bar"]').first()).toBeVisible({timeout:20000});
  await expect(preview.locator('select')).toHaveCount(0);
  expect(errors).toEqual([]);
});

/** THE WRITE-UP DRAWS THE FORM, NOT ITS TABLE (experiment 244, 2026-12-06): the four forms reached Notes, every draft and
 *  the gallery as the table behind them, since the write-up drew a chart only from bars. Found by laying the charts
 *  worked example out as a gallery. */
test('each of the four forms is drawn in Notes as the chart, not as its table',async({page})=>{
  test.setTimeout(180_000);
  const errors=collectPageErrors(page);
  const settings={dots:{along:'date',colourBy:'satellite'},strip:{rows:'place'},heatmap:{rows:'place',along:'date',oneAtATime:'satellite'},
    xy:{pairBy:'satellite',pairX:'terra',pairY:'aqua',matchOn:['place','date']}};
  const four={...flow,name:'Four forms',nodes:[flow.nodes[0],...Object.entries(settings).map(([form,points],i)=>
    ({id:form,type:'chart_output',x:320,y:100+i*120,params:{label:`As ${form}`,figure:form,points}}))],
    edges:Object.keys(settings).map((form,i)=>({id:`e${i}`,from:'temps',to:form,port:'records'}))};
  await page.goto('/?example=blank');
  await page.locator('#workflow-file').setInputFiles({name:'four.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(four))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:30000});
  await page.locator('[data-view="notes"]').click();
  // Each form's description note carries its figure: four charts, and none of them the table.
  await expect(page.locator('#notes-view .notes-figure[data-figure="chart"]')).toHaveCount(4,{timeout:30000});
  await expect(page.locator('#notes-view .notes-figure[data-figure="table"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});
