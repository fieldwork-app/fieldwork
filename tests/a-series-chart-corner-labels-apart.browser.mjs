import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** THE CORNER'S TWO LABELS APART (0.237, the WebKit verify run 51503511071 on batch-0.237): series drawn over many days, 240 here,
 *  put the first day's label at the axis's left edge, turned upright, and the vertical axis's 0 centred on the line
 *  where the axes meet, half of it below. Four line charts in the charts example's Draft gallery met there on Safari's
 *  engine; in Chromium the two boxes already overlapped by a pixel, which the gallery test's pixel of slack let pass.
 *  Here no overlap at all is allowed. */
test.use({serviceWorkers:'block'});
const day=i=>new Date(Date.UTC(2026,0,5)+i*864e5).toISOString().slice(0,10);
const rows=Array.from({length:240},(_,i)=>[{key:{date:day(i),measure:'cases'},value:i%7}, {key:{date:day(i),measure:'expected'},value:3}]).flat();
const flow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Corner',nodes:[
  {id:'counts',type:'table_input',x:20,y:100,params:{label:'Cases by day',keys:['date','measure'],valueField:'value',
    data:{kind:'data-table',keys:['date','measure'],valueField:'value',rowCount:rows.length,missingValueCount:0,rows}}},
  {id:'chart',type:'chart_output',x:360,y:100,params:{label:'Cases and expected',figure:'series',renderer:'vega-lite',keyColumn:'date',panelsBy:'measure',
    seriesMarks:{cases:'line',expected:'dashed'}}}],
  edges:[{id:'e1',from:'counts',to:'chart',port:'records'}]};

test('the vertical axis\u2019s 0 and the first day\u2019s label do not touch',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await page.locator('#workflow-file').setInputFiles({name:'corner.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(flow))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:30000});
  await page.locator('[data-view="results"]').click();
  const figure=page.locator('svg').filter({hasText:'2026-01-05'}).first();
  await expect(figure).toBeVisible({timeout:20000});
  const boxes=await figure.evaluate(svg=>{
    const text=[...svg.querySelectorAll('.role-axis-label text')];
    const box=t=>t&&t.getBoundingClientRect().toJSON();
    return {zero:box(text.find(t=>t.textContent.trim()==='0')),first:box(text.find(t=>t.textContent.trim()==='2026-01-05'))};});
  expect(boxes.zero,'the vertical axis has its 0').toBeTruthy();
  expect(boxes.first,'the first day is labelled').toBeTruthy();
  const {zero,first}=boxes;
  const touching=zero.left<first.right&&first.left<zero.right&&zero.top<first.bottom&&first.top<zero.bottom;
  expect(touching,`0 at ${JSON.stringify(zero)}, the first day at ${JSON.stringify(first)}`).toBe(false);
  expect(errors).toEqual([]);
});
