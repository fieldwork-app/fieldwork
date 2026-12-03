import {test,expect} from './fixtures.mjs';
import {collectPageErrors} from './page-errors.mjs';

/** STRATIFY BY, IN CONFIGURE… (experiment 237, step 2). A count table with an age column: the stratum chosen, the
 *  preview shows the strata added up, and the run draws each stratum's table, the Mantel-Haenszel ratios and the
 *  Breslow-Day test. */
test.use({serviceWorkers:'block'});
const S=[['young',10,90,5,95],['old',30,70,12,88],['mid',8,40,4,50]];
const rows=S.flatMap(([age,a,b,c,d])=>[['y','ill',a],['y','well',b],['n','ill',c],['n','well',d]].map(([e,o,value])=>({key:{age,e,o},value})));
const keys=['age','e','o'];
const flow={schema:'fieldwork/workflow/1',exampleId:'blank',name:'By age',nodes:[
  {id:'counts',type:'table_input',x:20,y:100,params:{label:'Counts by age',keys,valueField:'n',unit:'people',
    data:{kind:'data-table',keys,valueField:'n',unit:'people',primaryKey:keys,rowCount:rows.length,missingValueCount:0,rows}}},
  {id:'tbt',type:'two_by_two',x:320,y:100,params:{label:'Exposure and illness',exposureColumn:'e',exposed:'y',unexposed:'n',
    outcomeColumn:'o',caseValue:'ill',nonCaseValue:'well',level:95}},
  {id:'out',type:'table_output',x:620,y:100,params:{label:'Exposure and illness'}}],
  edges:[{id:'e1',from:'counts',to:'tbt',port:'records'},{id:'e2',from:'tbt',to:'out',port:'table'}]};

test('stratified by age in Configure…, the run shows each stratum and the Mantel-Haenszel figures across them',async({page})=>{
  const errors=collectPageErrors(page);
  await page.goto('/?example=blank');
  await page.locator('#workflow-file').setInputFiles({name:'strata.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(flow))});
  await page.locator('[data-view="workflow"]').click();
  // UNSTRATIFIED, THIS TABLE IS REFUSED: three rows for each cell, one per age. The run still reads the table the
  // preview needs.
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run failed',{timeout:30000});
  await page.locator('.react-flow__node[data-id="tbt"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#two-by-two-config');
  await dialog.locator('#twobytwo-stratum').selectOption('age');
  // THE STRATA ADDED UP, in the preview.
  await expect(dialog.locator('.mapping-preview .tbt-value').first()).toHaveText('48');
  await expect(dialog).toContainText('The strata of age, added up');
  await dialog.getByRole('button',{name:'Apply'}).click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:30000});
  await page.locator('[data-view="results"]').click();
  const strata=page.locator('table.two-by-two-strata');
  await expect(strata.locator('caption')).toHaveText('By age: 3 strata, 3 informative');
  await expect(strata.locator('tbody th')).toHaveText(['mid','old','young']);
  await expect(page.locator('.two-by-two-estimates tbody th',{hasText:'Mantel-Haenszel'})).toHaveCount(2);
  await expect(page.locator('.two-by-two-tests tbody th',{hasText:'Breslow-Day'})).toHaveCount(2);
  expect(errors).toEqual([]);
});

/** MATCHED SETS, IN CONFIGURE… (experiment 237, step 3): a line list of 30 pairs, one set with two controls. */
test('matched sets in Configure…, the run shows the pairs and the matched odds ratio with McNemar',async({page})=>{
  const errors=collectPageErrors(page);
  const list=[];let s=0;const pair=(ce,ke)=>{s++;list.push({key:{set:`s${s}`,e:ce?'y':'n',o:'case'},value:1},{key:{set:`s${s}`,e:ke?'y':'n',o:'control'},value:1});};
  for(let i=0;i<5;i++)pair(1,1);for(let i=0;i<12;i++)pair(1,0);for(let i=0;i<4;i++)pair(0,1);for(let i=0;i<9;i++)pair(0,0);
  list.push({key:{set:'x',e:'y',o:'case'},value:1},{key:{set:'x',e:'n',o:'control'},value:1},{key:{set:'x',e:'n',o:'control'},value:1});
  const lk=['set','e','o'];
  const matched={schema:'fieldwork/workflow/1',exampleId:'blank',name:'Pairs',nodes:[
    {id:'cases',type:'table_input',x:20,y:100,params:{label:'Cases and controls',keys:lk,valueField:'n',
      data:{kind:'data-table',keys:lk,valueField:'n',rowCount:list.length,missingValueCount:0,rows:list}}},
    {id:'tbt',type:'two_by_two',x:320,y:100,params:{label:'Exposure in pairs',exposureColumn:'e',exposed:'y',unexposed:'n',
      outcomeColumn:'o',caseValue:'case',nonCaseValue:'control',level:95,rowsAreSubjects:true}},
    {id:'out',type:'table_output',x:620,y:100,params:{label:'Exposure in pairs'}}],
    edges:[{id:'e1',from:'cases',to:'tbt',port:'records'},{id:'e2',from:'tbt',to:'out',port:'table'}]};
  await page.goto('/?example=blank');
  await page.locator('#workflow-file').setInputFiles({name:'pairs.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(matched))});
  await page.locator('[data-view="workflow"]').click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:30000});
  await page.locator('.react-flow__node[data-id="tbt"]').click();
  await page.locator('#configure-step').click();
  const dialog=page.locator('#two-by-two-config');
  await dialog.locator('#twobytwo-match').selectOption('set');
  await expect(dialog.locator('#twobytwo-stratum')).toHaveCount(0);
  await dialog.getByRole('button',{name:'Apply'}).click();
  await page.locator('#run-button').click();
  await expect(page.locator('#workflow-state')).toContainText('Run complete',{timeout:30000});
  await page.locator('[data-view="results"]').click();
  const pairs=page.locator('table.two-by-two-pairs');
  await expect(pairs.locator('caption')).toHaveText('Pairs by set: 30 of 31 sets');
  await expect(pairs.locator('tbody td')).toHaveText(['5','12','4','9']);
  // LAID OUT AS TABLES (the practitioner, 2026-12-02, a screenshot: "the left side of the window is eating up the left
  // side of the table, table columns are too wide and the bottom of the table could not be read"). Each count is a
  // cell of its row, not a block on a line of its own; no table is wider than it needs; the figure is inset from the
  // panel's edge.
  const layout=await page.evaluate(()=>{const f=document.querySelector('[data-figure="two-by-two"]'),panel=document.querySelector('.results-panel');
    const pairs=f.querySelector('table.two-by-two-pairs'),row=pairs.querySelector('tbody tr').getBoundingClientRect();
    return {cells:[...f.querySelectorAll('td')].map(td=>getComputedStyle(td).display),
      pairRowCells:[...pairs.querySelector('tbody tr').querySelectorAll('td')].map(td=>Math.round(td.getBoundingClientRect().top-row.top)),
      widest:Math.max(...[...f.querySelectorAll('table')].map(t=>t.getBoundingClientRect().width)),figure:f.getBoundingClientRect().width,
      inset:Math.round(f.querySelector('table').getBoundingClientRect().left-panel.getBoundingClientRect().left)};});
  expect(new Set(layout.cells)).toEqual(new Set(['table-cell']));
  expect(layout.pairRowCells).toEqual([0,0]);
  expect(layout.widest).toBeLessThan(layout.figure*0.9);
  expect(layout.inset).toBeGreaterThanOrEqual(12);
  // No design is connected, so it is named by its arithmetic.
  await expect(page.locator('.two-by-two-estimates tbody th',{hasText:'ratio of discordant pairs'})).toHaveCount(1);
  await expect(page.locator('.two-by-two-tests tbody th',{hasText:'McNemar'})).toHaveCount(2);
  expect(errors).toEqual([]);
});
